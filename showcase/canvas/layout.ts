// Geometry, notes, history and the agent snapshot of a Canvas board. Pure: no component and no browser API.
// An imported layout changes positions and sizes only; an agent's answers only resolve open notes. Neither provides a
// preview URL.
export type Screen = { id: string; name: string }
/** `reply` is what an agent wrote when it resolved the note. */
export type Note = { id: string; text: string; resolved?: boolean; reply?: string }
export type Scheme = 'light' | 'dark'
export type BoardFrame = {
  id: string
  screen: string
  x: number
  y: number
  width: number
  height: number
  comments: Note[]
  /** A theme id for this frame. Absent: the look of the source. */
  theme?: string
  /** Absent: the scheme of the system. */
  scheme?: Scheme
}
/** What a board shows: a written example, a test app or a UX flow, and the file to read for it. */
export type SourceRef = { kind: 'example' | 'app' | 'flow'; id: string; name: string; file: string }

/** What a preview posts to the board when Escape should end Interact. */
export const ESCAPE_MESSAGE = 'sigrid-canvas:escape'
export const MIN_WIDTH = 320
export const MIN_HEIGHT = 320
export const MAX_SIZE = 4096
export const MAX_NOTE = 2000
export const MAX_REPLY = 500
const MAX_FRAMES = 200
const MAX_NOTES = 200
const FRAME_GAP = 64
// Wide is the Desktop size of an Antidraw canvas.
export const PRESETS = { Phone: [390, 844], Tablet: [768, 1024], Laptop: [1280, 800], Desktop: [1440, 900], Wide: [1920, 1080] } as const
const dimension = (value: unknown, fallback: number, min: number, max = MAX_SIZE) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export function defaultFrames(screens: Screen[], device: 'phone' | 'desktop' = 'phone'): BoardFrame[] {
  const [width, height] = device === 'desktop' ? PRESETS.Laptop : PRESETS.Phone
  return screens.map(({ id }, index) => ({
    id: 'frame-' + (index + 1), screen: id, x: index * (width + FRAME_GAP), y: 0, width, height, comments: [],
  }))
}

export function arrangeFrames(frames: BoardFrame[]): BoardFrame[] {
  let x = 0
  return frames.map(frame => {
    const placed = { ...frame, x, y: 0 }
    x += frame.width + FRAME_GAP
    return placed
  })
}

export function duplicateFrame(frames: BoardFrame[], frame: BoardFrame): BoardFrame {
  const ids = new Set(frames.map(f => f.id))
  let serial = 1
  while (ids.has('frame-' + serial)) serial++
  const x = frames.reduce((right, f) => Math.max(right, f.x + f.width + FRAME_GAP), 0)
  return { ...frame, id: 'frame-' + serial, x, comments: [] }
}

/** A note with an id no other note of the board has, so a list of notes keeps its rows when one goes. */
export function addNote(frames: BoardFrame[], text: string): Note {
  const ids = new Set(frames.flatMap(f => f.comments.map(note => note.id)))
  let serial = 1
  while (ids.has('note-' + serial)) serial++
  return { id: 'note-' + serial, text }
}

export type SkipReason = 'unlisted' | 'listed-twice' | 'no-screen' | 'ambiguous' | 'repeated' | 'size'
export const SKIP_REASONS: Record<SkipReason, string> = {
  unlisted: 'not among the file’s components',
  'listed-twice': 'listed twice among the file’s components',
  'no-screen': 'no screen has this name',
  ambiguous: 'several screens have this name',
  repeated: 'several layouts point at this screen',
  size: 'no usable position or size',
}
export type LayoutEntry = {
  component: string
  /** The screen it goes to, by name or by the person's choice. */
  screen?: string
  /** The 1-based position of the frame that receives the layout. Present only when the entry applies. */
  frame?: number
  box?: { x: number; y: number; width: number; height: number }
  /** The published size, when the limits of a frame changed it. */
  from?: { width: number; height: number }
  reason?: SkipReason
  /** The person can point this entry at a screen. */
  pickable: boolean
}

/**
 * Antidraw canvas.json v1 describes named components and their geometry at publish time. A component is named after
 * its file, so a real file rarely names a screen: `picks` carries the screens the person chose, by component name.
 * Keep notes, duplicate views and the whole app intact.
 */
export function intakeLayout(value: unknown, frames: BoardFrame[], screens: Screen[], picks: Record<string, string> = {}) {
  if (!record(value)) return null
  if (value.version !== 1 || typeof value.name !== 'string' || !Array.isArray(value.components) || !Array.isArray(value.layouts)) return null
  const listed = new Map<string, number>()
  for (const item of value.components) {
    if (record(item) && typeof item.name === 'string') listed.set(item.name, (listed.get(item.name) ?? 0) + 1)
  }
  // An exact name or ID comes first. Ignoring case is a second try, and only when it still names one screen.
  const exact = new Map<string, string | null>()
  const loose = new Map<string, string | null>()
  for (const screen of screens) {
    for (const name of new Set([screen.id, screen.name])) {
      if (name) exact.set(name, exact.has(name) ? null : screen.id)
    }
    for (const name of new Set([screen.id.toLowerCase(), screen.name.toLowerCase()])) {
      if (name) loose.set(name, loose.has(name) ? null : screen.id)
    }
  }
  const known = new Set(screens.map(s => s.id))
  const target = (name: string) => {
    const picked = picks[name]
    if (picked && known.has(picked)) return picked
    return exact.has(name) ? exact.get(name) : loose.get(name.toLowerCase())
  }
  const first = new Map<string, number>()
  frames.forEach((f, index) => { if (!first.has(f.screen)) first.set(f.screen, index) })

  let invalid = 0
  const entries: LayoutEntry[] = []
  for (const item of value.layouts) {
    if (!record(item) || typeof item.componentName !== 'string' || !item.componentName) { invalid++; continue }
    const component = item.componentName
    const count = listed.get(component)
    if (count !== 1) { entries.push({ component, reason: count ? 'listed-twice' : 'unlisted', pickable: false }); continue }
    const { x, y, width, height } = item
    if (typeof width !== 'number' || typeof height !== 'number' || ![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
      entries.push({ component, reason: 'size', pickable: false })
      continue
    }
    const screen = target(component)
    if (!screen) { entries.push({ component, reason: screen === null ? 'ambiguous' : 'no-screen', pickable: true }); continue }
    const box = {
      x: dimension(x, 0, -1000000, 1000000), y: dimension(y, 0, -1000000, 1000000),
      width: dimension(width, MIN_WIDTH, MIN_WIDTH), height: dimension(height, MIN_HEIGHT, MIN_HEIGHT),
    }
    const from = box.width !== Math.round(width) || box.height !== Math.round(height) ? { from: { width: Math.round(width), height: Math.round(height) } } : {}
    entries.push({ component, screen, box, ...from, pickable: true })
  }
  const aimed = new Map<string, number>()
  for (const { screen } of entries) if (screen) aimed.set(screen, (aimed.get(screen) ?? 0) + 1)
  const placed = frames.slice()
  for (const entry of entries) {
    if (!entry.screen || !entry.box) continue
    const index = first.get(entry.screen)
    if (index === undefined || aimed.get(entry.screen) !== 1) { entry.reason = 'repeated'; continue }
    entry.frame = index + 1
    placed[index] = { ...frames[index]!, ...entry.box }
  }
  const matched = entries.filter(entry => entry.frame).length
  return { frames: placed, entries, matched, skipped: entries.length - matched, invalid }
}

/** One line for an entry of an imported layout: where it goes, or why it stays out. */
export function describeEntry({ component, frame, box, from, reason }: LayoutEntry) {
  if (!frame || !box) return `${component} · ${SKIP_REASONS[reason ?? 'no-screen']}`
  return `${component} → #${frame} · ${box.width} × ${box.height} at ${box.x}, ${box.y}` + (from ? ` (from ${from.width} × ${from.height})` : '')
}

export type View = { frames: BoardFrame[]; selected: string }
export type History = { current: View; past: View[]; future: View[] }
export type Change = { select: string } | { frames: BoardFrame[]; selected?: string } | 'undo' | 'redo'
const HISTORY = 40

export function revise(history: History, action: Change): History {
  const { current, past, future } = history
  if ((action === 'undo' && !past.length) || (action === 'redo' && !future.length)) return history
  if (action === 'undo') return { current: past[past.length - 1]!, past: past.slice(0, -1), future: [current, ...future] }
  if (action === 'redo') return { current: future[0]!, past: [...past, current], future: future.slice(1) }
  if ('select' in action) return { past, future, current: { ...current, selected: action.select } }
  return { current: { ...current, ...action }, past: [...past.slice(1 - HISTORY), current], future: [] }
}

export type Saved = View & { drafts: Record<string, string> }

/**
 * A board kept between visits is read back as data: every field is checked again, a frame of a screen the source no
 * longer has is dropped, and nothing but geometry, notes, a theme id and a scheme comes through.
 */
export function restoreBoard(value: unknown, screens: Screen[]): Saved | null {
  if (!record(value) || !Array.isArray(value.frames)) return null
  const known = new Set(screens.map(s => s.id))
  const ids = new Set<string>()
  const notes = new Set<string>()
  const frames: BoardFrame[] = []
  for (const item of value.frames.slice(0, MAX_FRAMES)) {
    if (!record(item) || typeof item.id !== 'string' || !/^frame-\d{1,6}$/.test(item.id) || ids.has(item.id)) continue
    if (typeof item.screen !== 'string' || !known.has(item.screen)) continue
    if (![item.x, item.y, item.width, item.height].every(Number.isFinite)) continue
    ids.add(item.id)
    const comments: Note[] = []
    for (const note of Array.isArray(item.comments) ? item.comments.slice(0, MAX_NOTES) : []) {
      if (!record(note) || typeof note.id !== 'string' || !/^note-\d{1,6}$/.test(note.id) || notes.has(note.id)) continue
      if (typeof note.text !== 'string' || !note.text.trim() || note.text.length > MAX_NOTE) continue
      notes.add(note.id)
      const reply = note.resolved === true && typeof note.reply === 'string' && note.reply.trim() && note.reply.length <= MAX_REPLY ? note.reply : ''
      comments.push({ id: note.id, text: note.text, ...(note.resolved === true ? { resolved: true } : {}), ...(reply ? { reply } : {}) })
    }
    frames.push({
      id: item.id, screen: item.screen, comments,
      x: dimension(item.x, 0, -1000000, 1000000), y: dimension(item.y, 0, -1000000, 1000000),
      width: dimension(item.width, MIN_WIDTH, MIN_WIDTH), height: dimension(item.height, MIN_HEIGHT, MIN_HEIGHT),
      ...(typeof item.theme === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(item.theme) ? { theme: item.theme } : {}),
      ...(item.scheme === 'light' || item.scheme === 'dark' ? { scheme: item.scheme } : {}),
    })
  }
  if (!frames.length) return null
  const drafts: Record<string, string> = {}
  if (record(value.drafts)) {
    for (const [id, text] of Object.entries(value.drafts)) {
      if (ids.has(id) && typeof text === 'string' && text && text.length <= MAX_NOTE) drafts[id] = text
    }
  }
  const selected = typeof value.selected === 'string' && ids.has(value.selected) ? value.selected : frames[0]!.id
  return { frames, selected, drafts }
}

/** The address of a frame's preview, from fields that were checked. The MCP server builds the same one. */
export function previewAddress(source: string, { screen, theme, scheme }: Pick<BoardFrame, 'screen' | 'theme' | 'scheme'>) {
  const params = new URLSearchParams({ source, screen })
  if (theme) params.set('theme', theme)
  if (scheme) params.set('scheme', scheme)
  return 'canvas.html?' + params
}

/**
 * What an agent receives. Only open notes leave the tab, and only those of the selected frame unless the person asks
 * for every frame (`all`).
 */
export function handoff(source: SourceRef, frames: BoardFrame[], frame: BoardFrame, { all = false, exportedAt = new Date().toISOString(), toolkit }: {
  all?: boolean; exportedAt?: string; toolkit?: string
} = {}) {
  const open = (f: BoardFrame) => f.comments.filter(note => !note.resolved).map(({ id, text }) => ({ id, text }))
  const others = frames.filter(f => f.id !== frame.id && open(f).length).map(f => ({ frame: f.id, screen: f.screen, comments: open(f) }))
  return {
    format: 'sigrid-review-v1',
    exportedAt,
    ...(toolkit ? { toolkit } : {}),
    workspace: {
      name: source.name,
      source: { kind: source.kind, id: source.id, file: source.file },
      frames: frames.map(({ id, screen, x, y, width, height, theme, scheme }) => ({
        id, screen, x, y, width, height, ...(theme ? { theme } : {}), ...(scheme ? { scheme } : {}),
      })),
    },
    selection: { frame: frame.id, screen: frame.screen },
    comments: open(frame),
    ...(all && others.length ? { otherFrames: others } : {}),
  }
}

/** A note an agent resolved in a selection file, through the MCP server's `resolve_comment`. */
export type Answer = { frame: string; note: string; text: string; reply: string; at: string }

/**
 * The answers of a selection file, read as data: nothing else of the file comes through. `source` names the board they
 * belong to. Null when the file is not a selection.
 */
export function readAnswers(value: unknown): { source: string; answers: Answer[] } | null {
  if (!record(value) || value.format !== 'sigrid-review-v1' || !record(value.workspace) || !record(value.workspace.source)) return null
  const source = value.workspace.source.id
  if (typeof source !== 'string') return null
  const answers: Answer[] = []
  for (const item of Array.isArray(value.resolutions) ? value.resolutions.slice(-MAX_NOTES) : []) {
    if (!record(item)) continue
    const { frame, note, text, reply, resolvedAt } = item
    if (typeof frame !== 'string' || !/^frame-\d{1,6}$/.test(frame) || typeof note !== 'string' || !/^note-\d{1,6}$/.test(note)) continue
    if (typeof text !== 'string' || typeof reply !== 'string' || !reply.trim() || reply.length > MAX_REPLY || typeof resolvedAt !== 'string') continue
    answers.push({ frame, note, text, reply, at: resolvedAt })
  }
  return { source, answers }
}

/** Resolves each open note an answer names, only while its frame and its text are still the ones the agent read. */
export function applyAnswers(frames: BoardFrame[], answers: Answer[]): { frames: BoardFrame[]; count: number } {
  let count = 0
  const next = frames.map(frame => {
    let changed = false
    const comments = frame.comments.map(note => {
      const answer = !note.resolved && answers.find(a => a.frame === frame.id && a.note === note.id && a.text === note.text)
      if (!answer) return note
      changed = true
      count++
      return { id: note.id, text: note.text, resolved: true, reply: answer.reply }
    })
    return changed ? { ...frame, comments } : frame
  })
  return { frames: count ? next : frames, count }
}
