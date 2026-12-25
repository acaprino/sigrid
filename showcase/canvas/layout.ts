// Geometry, notes, history and the agent snapshot of a Canvas board. Pure: no component and no browser API.
// An imported layout changes positions and sizes only; an agent's answers only close open notes. Neither provides a
// preview URL. What the file for an agent may hold is defined once, in bin/canvas-selection.mjs.
import {
  FRAME_ID, MAX_CONTEXT, MAX_FIELD, MAX_FRAMES, MAX_NOTE, MAX_NOTES, MAX_REFS, MAX_REPLY, NOTE_ID, THEME_ID, noteRev, readPin, record,
  type Answer, type Selection, type SelectionElement, type SelectionNote,
} from '../../bin/canvas-selection.mjs'
import type { ElementInfo } from './antidraw/agent/protocol'

export { MAX_CONTEXT, MAX_FRAMES, MAX_NOTE, MAX_NOTES, MAX_REPLY, noteRev, previewAddress, readAnswers, selectionText } from '../../bin/canvas-selection.mjs'
export type { Answer, Selection } from '../../bin/canvas-selection.mjs'

export type Screen = { id: string; name: string }
/** Where a note points, in CSS pixels of its frame. */
export type NotePin = { x: number; y: number }
/** The element a note is about, as its frame described it then. `context` is the text an agent reads about it. */
export type NoteElement = ElementInfo & { context?: string }
/** `state` and `reply` are an agent's: whether it made the change or closed the note without one, and what it wrote. */
export type Note = {
  id: string; text: string; resolved?: boolean; state?: 'done' | 'dismissed'; reply?: string; pin?: NotePin; element?: NoteElement
}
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
const FRAME_GAP = 64
/** The room a board is seen in, a laptop window beside the inspector: its usual shape, and its height in pixels in a small one. */
const VIEW_SHAPE = 1.5
const VIEW_HEIGHT = 460
/** What a frame's name takes above it, in pixels on screen at any zoom (toolbarTransform in Canvas.tsx). */
const NAME_ROOM = 44
// Wide is the Desktop size of an Antidraw canvas.
export const PRESETS = { Phone: [390, 844], Tablet: [768, 1024], Laptop: [1280, 800], Desktop: [1440, 900], Wide: [1920, 1080] } as const
const dimension = (value: unknown, fallback: number, min: number, max = MAX_SIZE) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback

/** Equal as data. A field that is undefined counts as absent. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => same(item, b[i]))
  if (!record(a) || !record(b)) return false
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(key => same(a[key], b[key]))
}

/** The next free numbers of a board. They only go up, so an id never names a second frame or note. */
export type Counters = { nextFrame: number; nextNote: number }
const LAST_ID = 999999
const serial = (id: string) => Number(id.slice(id.indexOf('-') + 1))

/** Counters past every id in use, and never behind the ones the board already reached. */
export function countIds(frames: BoardFrame[], reached: Counters = { nextFrame: 1, nextNote: 1 }): Counters {
  return {
    nextFrame: frames.reduce((next, frame) => Math.max(next, serial(frame.id) + 1), reached.nextFrame),
    nextNote: frames.reduce((next, frame) => frame.comments.reduce((n, note) => Math.max(n, serial(note.id) + 1), next), reached.nextNote),
  }
}

/** One frame per screen. With the counters of a board that is reset, the new frames take new ids. */
export function defaultFrames(screens: Screen[], device: 'phone' | 'desktop' = 'phone', counters?: Counters): BoardFrame[] {
  const [width, height] = device === 'desktop' ? PRESETS.Laptop : PRESETS.Phone
  const first = counters?.nextFrame ?? 1
  return arrangeFrames(screens.map(({ id }, index) => ({ id: 'frame-' + (first + index), screen: id, x: 0, y: 0, width, height, comments: [] })))
}

/**
 * Between two rows of a board of this size, seen whole. Its frames get smaller as a board grows and their names do
 * not: the gap grows, so that the names of a row stay clear of the frames above it.
 */
const ROW_GAP = 128
const MAX_ROW_GAP = 800
const rowGap = (size: number) => Math.min(MAX_ROW_GAP, Math.max(ROW_GAP, Math.round(size * NAME_ROOM / VIEW_HEIGHT)))

/** The board in rows, in its own order, as many frames to a row as shows them largest when all are in view. */
export function arrangeFrames(frames: BoardFrame[]): BoardFrame[] {
  const inRows = (columns: number, gap: number) => {
    let x = 0
    let y = 0
    let right = 0
    let tallest = 0
    const placed = frames.map((frame, index) => {
      if (index && index % columns === 0) {
        x = 0
        y += tallest + gap
        tallest = 0
      }
      const at = { ...frame, x, y }
      right = Math.max(right, x + frame.width)
      tallest = Math.max(tallest, frame.height)
      x += frame.width + FRAME_GAP
      return at
    })
    return { placed, size: Math.max(right / VIEW_SHAPE, y + tallest) }
  }
  let columns = Math.max(1, frames.length)
  let best = inRows(columns, ROW_GAP)
  for (let fewer = columns - 1; fewer > 0; fewer--) {
    const rows = inRows(fewer, ROW_GAP)
    if (rows.size < best.size) [best, columns] = [rows, fewer]
  }
  // A larger gap makes the board larger too: a few rounds settle it.
  for (let round = 0; round < 5; round++) best = inRows(columns, rowGap(best.size))
  return best.placed
}

/** A copy without comments, just after its original. `insertFrame` puts it on the board. */
export function duplicateFrame(frames: BoardFrame[], frame: BoardFrame, counters?: Counters): BoardFrame {
  return { ...frame, id: 'frame-' + countIds(frames, counters).nextFrame, x: frame.x + frame.width + FRAME_GAP, comments: [] }
}

type Box = Pick<BoardFrame, 'x' | 'y' | 'width' | 'height'>
const inRowOf = (a: Box, b: Box) => a.y < b.y + b.height && b.y < a.y + a.height

/** Moves along the frames of `box`'s row that start from `edge` on, each only as far as it takes to stand clear of the one before. */
function clearRow(frames: BoardFrame[], box: Box, edge: number, stays: string): BoardFrame[] {
  const moved = new Map<string, number>()
  let free = box.x + box.width + FRAME_GAP
  for (const f of frames.filter(f => f.id !== stays && f.x >= edge && inRowOf(f, box)).sort((a, b) => a.x - b.x)) {
    if (f.x >= free) break
    moved.set(f.id, free)
    free += f.width + FRAME_GAP
  }
  return moved.size ? frames.map(f => moved.has(f.id) ? { ...f, x: moved.get(f.id)! } : f) : frames
}

/** Adds a frame after `beside`. When it would cover a frame of that row, the later ones of the row move along. */
export function insertFrame(frames: BoardFrame[], frame: BoardFrame, beside: BoardFrame): BoardFrame[] {
  return clearRow(frames, frame, beside.x + 1, beside.id).flatMap(f => f.id === beside.id ? [f, frame] : [f])
}

/** The size of a board as arrangeFrames measures it. */
const extent = (frames: Box[]) => Math.max(
  (Math.max(...frames.map(f => f.x + f.width)) - Math.min(...frames.map(f => f.x))) / VIEW_SHAPE,
  Math.max(...frames.map(f => f.y + f.height)) - Math.min(...frames.map(f => f.y)),
)

/**
 * Gives a frame another size where it stands. One that grows covers no frame that stood clear of it: the later ones of
 * its row move along, and the rows under it move down. Nothing else moves, also when it shrinks.
 */
export function resizeFrame(frames: BoardFrame[], id: string, size: { width?: number; height?: number }): BoardFrame[] {
  const was = frames.find(f => f.id === id)
  if (!was) return frames
  const now = { ...was, ...size }
  const resized = frames.map(f => f.id === id ? now : f)
  const wider = now.width > was.width ? clearRow(resized, { ...now, height: was.height }, was.x + was.width, id) : resized
  const under = (f: BoardFrame) => f.id !== id && f.y >= was.y + was.height
  const covered = wider.filter(f => under(f) && f.x < now.x + now.width && now.x < f.x + f.width)
  const need = now.height > was.height ? now.y + now.height + rowGap(extent(resized)) - Math.min(...covered.map(f => f.y)) : 0
  return need > 0 ? wider.map(f => under(f) ? { ...f, y: f.y + need } : f) : wider
}

/** A new frame of a screen, just after `beside`, with its size and look. */
export function addScreen(frames: BoardFrame[], screen: string, beside: BoardFrame, counters?: Counters): { frames: BoardFrame[]; id: string } {
  const frame = { ...duplicateFrame(frames, beside, counters), screen }
  return { frames: insertFrame(frames, frame, beside), id: frame.id }
}

/** Why no frame can be added, to show beside the control. Null while there is room. */
export const frameLimit = (frames: BoardFrame[]) =>
  frames.length >= MAX_FRAMES ? `A board holds up to ${MAX_FRAMES} frames. Remove one to add another.` : null

/** Why no comment can be added to a frame, to show beside the control. Null while there is room. */
export const noteLimit = (frame: BoardFrame) =>
  frame.comments.length >= MAX_NOTES ? `A frame holds up to ${MAX_NOTES} comments, resolved ones included. Remove one or duplicate the frame.` : null

const fits = (frames: BoardFrame[]) => frames.length <= MAX_FRAMES && frames.every(frame => frame.comments.length <= MAX_NOTES)

const clip = (value: unknown, max = MAX_FIELD) => typeof value === 'string' ? value.slice(0, max) : ''
const located = (value: unknown) => typeof value === 'string' && value ? value.slice(0, MAX_FIELD) : null
const numbers = (value: unknown, length: number): value is number[] => Array.isArray(value) && value.length === length && value.every(Number.isFinite)
const whole = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= LAST_ID

/** The element of a note, read as data: it comes from a page inside a frame, or from storage. Null when it is not one. */
export function readNoteElement(value: unknown): NoteElement | null {
  if (!record(value) || typeof value.tag !== 'string' || !value.tag || !record(value.ref) || !record(value.rect)) return null
  const { ref, rect, margin, border, padding } = value
  const box = [rect.x, rect.y, rect.width, rect.height]
  if (typeof ref.tag !== 'string' || !whole(ref.index) || !Array.isArray(ref.path) || ref.path.length > 200 || !ref.path.every(whole)) return null
  if (!numbers(box, 4) || !numbers(margin, 4) || !numbers(border, 4) || !numbers(padding, 4)) return null
  const sides = (list: number[]) => list.slice() as ElementInfo['margin']
  const context = clip(value.context, MAX_CONTEXT)
  return {
    ref: { loc: located(ref.loc), index: ref.index, path: ref.path.slice(), tag: clip(ref.tag), ...(typeof ref.text === 'string' ? { text: clip(ref.text) } : {}) },
    callsite: located(value.callsite), tag: clip(value.tag), id: clip(value.id),
    classes: Array.isArray(value.classes) ? value.classes.filter(name => typeof name === 'string').slice(0, 12).map(name => clip(name)) : [],
    text: clip(value.text), rect: { x: box[0]!, y: box[1]!, width: box[2]!, height: box[3]! },
    margin: sides(margin), border: sides(border), padding: sides(padding),
    ...(context ? { context } : {}),
  }
}

/**
 * A note with an id no other note of the board has or had. `on` is where it points; what cannot be read of it is left
 * out. Ask `noteLimit` first: a board refuses more notes than it can keep.
 */
export function addNote(frames: BoardFrame[], text: string, counters?: Counters, on: { pin?: unknown; element?: unknown } = {}): Note {
  const pin = readPin(on.pin)
  const element = readNoteElement(on.element)
  return { id: 'note-' + countIds(frames, counters).nextNote, text: text.slice(0, MAX_NOTE), ...(pin ? { pin } : {}), ...(element ? { element } : {}) }
}

/** A note closed by the person, or by an agent with its words. Where it points stays. */
export const closeNote = (note: Note, answer?: Pick<Answer, 'state' | 'reply'>): Note =>
  ({ ...reopenNote(note), resolved: true, ...(answer ? { state: answer.state, reply: answer.reply } : {}) })

/** The note as it was before it was closed: an agent's answer goes. */
export function reopenNote({ id, text, pin, element }: Note): Note {
  return { id, text, ...(pin ? { pin } : {}), ...(element ? { element } : {}) }
}

export type SkipReason = 'unlisted' | 'listed-twice' | 'no-screen' | 'ambiguous' | 'repeated' | 'no-frame' | 'size' | 'left-out'
export const SKIP_REASONS: Record<SkipReason, string> = {
  unlisted: 'not among the file’s components',
  'listed-twice': 'listed twice among the file’s components',
  'no-screen': 'no screen has this name',
  ambiguous: 'several screens have this name',
  repeated: 'several layouts point at this screen',
  'no-frame': 'no frame shows this screen. Add it under Board',
  size: 'no usable position or size',
  'left-out': 'left out by you',
}
/** The pick of a component the person wants to leave out, also when its name matches a screen. */
export const NO_SCREEN = 'none'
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
    if (picks[component] === NO_SCREEN) { entries.push({ component, reason: 'left-out', pickable: true }); continue }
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
    if (aimed.get(entry.screen) !== 1) { entry.reason = 'repeated'; continue }
    if (index === undefined) { entry.reason = 'no-frame'; continue }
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
/** `counters` outlive Undo: an id given to something that was undone is not given again. */
export type History = { current: View; past: View[]; future: View[]; counters?: Counters }
/** Each change of frames is one step for Undo. A drag or a run of arrow keys comes as one (Canvas.tsx, commitGesture). */
export type Change = { select: string } | { frames: BoardFrame[]; selected?: string } | 'undo' | 'redo'
const HISTORY = 40

export const reachedBy = ({ current, past, future, counters }: History): Counters =>
  counters ?? [...past, ...future, current].reduce<Counters | undefined>((reached, view) => countIds(view.frames, reached), undefined)!

/** The board after a change. A change that changes nothing, or that goes past the limits, gives the same history back. */
export function revise(history: History, action: Change): History {
  const { current, past, future } = history
  const counters = reachedBy(history)
  if ((action === 'undo' && !past.length) || (action === 'redo' && !future.length)) return history
  if (action === 'undo') return { counters, current: past[past.length - 1]!, past: past.slice(0, -1), future: [current, ...future] }
  if (action === 'redo') return { counters, current: future[0]!, past: [...past, current], future: future.slice(1) }
  const selected = 'select' in action ? action.select : action.selected ?? current.selected
  if ('select' in action || same(action.frames, current.frames)) return selected === current.selected ? history : { ...history, current: { ...current, selected } }
  if (!fits(action.frames)) return history
  return {
    counters: countIds(action.frames, counters),
    current: { frames: action.frames, selected },
    past: [...past.slice(1 - HISTORY), current],
    future: [],
  }
}

/**
 * A board as it is kept. `taken` names the answers of agents it has used (`answerKey`), so none is used twice.
 * `writes` names this version, last, and the ones it holds the work of: two tabs that wrote at once find what both
 * started from in it.
 */
export type Saved = View & { drafts: Record<string, string>; counters: Counters; revision: number; taken: string[]; writes: string[] }
/** How many versions a board names. Two tabs miss each other for a moment, never for this many changes. */
export const MAX_WRITES = 20

/**
 * A board kept between visits is read back as data: every field is checked again, a frame of a screen the source no
 * longer has is dropped, and nothing but geometry, notes, a theme id of the source (`themes`) and a scheme comes through.
 */
export function restoreBoard(value: unknown, screens: Screen[], themes?: readonly string[]): Saved | null {
  if (!record(value) || !Array.isArray(value.frames)) return null
  const known = new Set(screens.map(s => s.id))
  const ids = new Set<string>()
  const notes = new Set<string>()
  const frames: BoardFrame[] = []
  for (const item of value.frames.slice(0, MAX_FRAMES)) {
    if (!record(item) || typeof item.id !== 'string' || !FRAME_ID.test(item.id) || ids.has(item.id)) continue
    if (typeof item.screen !== 'string' || !known.has(item.screen)) continue
    if (![item.x, item.y, item.width, item.height].every(Number.isFinite)) continue
    ids.add(item.id)
    const comments: Note[] = []
    for (const note of Array.isArray(item.comments) ? item.comments.slice(0, MAX_NOTES) : []) {
      if (!record(note) || typeof note.id !== 'string' || !NOTE_ID.test(note.id) || notes.has(note.id)) continue
      if (typeof note.text !== 'string' || !note.text.trim() || note.text.length > MAX_NOTE) continue
      notes.add(note.id)
      const pin = readPin(note.pin)
      const element = readNoteElement(note.element)
      const closed = note.resolved === true
      const reply = closed && typeof note.reply === 'string' && note.reply.trim() && note.reply.length <= MAX_REPLY ? note.reply : ''
      comments.push({
        id: note.id, text: note.text, ...(closed ? { resolved: true } : {}),
        // Only an agent writes a reply. A board from before states has the reply alone.
        ...(closed && (note.state === 'done' || note.state === 'dismissed') ? { state: note.state } : reply ? { state: 'done' as const } : {}),
        ...(reply ? { reply } : {}), ...(pin ? { pin } : {}), ...(element ? { element } : {}),
      })
    }
    frames.push({
      id: item.id, screen: item.screen, comments,
      x: dimension(item.x, 0, -1000000, 1000000), y: dimension(item.y, 0, -1000000, 1000000),
      width: dimension(item.width, MIN_WIDTH, MIN_WIDTH), height: dimension(item.height, MIN_HEIGHT, MIN_HEIGHT),
      ...(typeof item.theme === 'string' && THEME_ID.test(item.theme) && (themes?.includes(item.theme) ?? true) ? { theme: item.theme } : {}),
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
  const kept = record(value.counters) ? value.counters : {}
  const reached = (next: unknown) => whole(next) && next > 0 ? next : 1
  return {
    frames, selected, drafts,
    counters: countIds(frames, { nextFrame: reached(kept.nextFrame), nextNote: reached(kept.nextNote) }),
    revision: Number.isSafeInteger(value.revision) && (value.revision as number) > 0 ? value.revision as number : 0,
    taken: Array.isArray(value.taken) ? value.taken.filter(key => typeof key === 'string' && key.length <= 200).slice(-MAX_NOTES) : [],
    writes: Array.isArray(value.writes) ? value.writes.filter(name => typeof name === 'string' && name.length <= 40).slice(-MAX_WRITES) : [],
  }
}

/** An element's name as Antidraw's inspector writes it: "button#buy.primary". */
const elementName = ({ tag, id, classes }: ElementInfo) => tag + (id ? `#${id}` : '') + classes.map(name => `.${name}`).join('')
/** What a person knows an element by: its text, or else its name. */
export const elementLabel = (element: ElementInfo) => element.text ? `${element.tag} “${element.text}”` : elementName(element)
const round = (n: number) => Math.round(n * 10) / 10

/** An open note as an agent reads it. */
function exportNote(source: string, frame: string, { id, text, pin, element }: Note): SelectionNote {
  const on = (e: NoteElement): SelectionElement => ({
    name: elementName(e).slice(0, MAX_FIELD), loc: e.ref.loc, callsite: e.callsite, tag: e.tag, text: e.text, ...(e.context ? { context: e.context } : {}),
  })
  return {
    id, rev: noteRev(source, frame, id, text), text,
    ...(pin ? { pin: { x: round(pin.x), y: round(pin.y) } } : {}), ...(element ? { element: on(element) } : {}),
  }
}

/**
 * What an agent receives. Only open notes leave the tab, and only those of the selected frame unless the person asks
 * for every frame (`all`). The others are named by id and rev, without their text, so an agent can still close a note
 * it read before the person selected another frame. `taken` are the answers the board has used.
 */
export function handoff(source: SourceRef, frames: BoardFrame[], frame: BoardFrame, { all = false, exportedAt = new Date().toISOString(), toolkit, taken = [] }: {
  all?: boolean; exportedAt?: string; toolkit?: string; taken?: readonly string[]
} = {}): Selection {
  const open = (f: BoardFrame) => f.comments.filter(note => !note.resolved).map(note => exportNote(source.id, f.id, note))
  const others = frames.filter(f => f.id !== frame.id).map(f => ({ frame: f.id, screen: f.screen, comments: open(f) })).filter(f => f.comments.length)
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
    ...(others.length ? all ? { otherFrames: others } : {
      openNotes: others.flatMap(other => other.comments.map(note => ({ frame: other.frame, note: note.id, rev: note.rev }))).slice(0, MAX_REFS),
    } : {}),
    taken: [...taken],
  }
}

/** Closes each open note an answer names, only while its board, its frame and its text are still the ones the agent read. */
export function applyAnswers(frames: BoardFrame[], answers: readonly Answer[]): { frames: BoardFrame[]; count: number; dismissed: number } {
  let count = 0
  let dismissed = 0
  const next = frames.map(frame => {
    let changed = false
    const comments = frame.comments.map(note => {
      const answer = !note.resolved && answers.find(a => a.frame === frame.id && a.note === note.id && a.rev === noteRev(a.source, frame.id, note.id, note.text))
      if (!answer) return note
      changed = true
      count++
      if (answer.state === 'dismissed') dismissed++
      return closeNote(note, answer)
    })
    return changed ? { ...frame, comments } : frame
  })
  return { frames: count ? next : frames, count, dismissed }
}
