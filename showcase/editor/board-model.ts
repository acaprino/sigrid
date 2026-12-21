// The editor's views of one app. Two frames can show the same screen without copying any part of it.
import { CATALOG, isKind, type FieldSpec } from './catalog'
import { list } from './ir'
import type { AppModel, Node, Screen } from './model'

export type Comment = { part: string | null; text: string }
export type BoardFrame = {
  id: string
  screen: string
  x: number
  y: number
  width: number
  height: number
  comments: Comment[]
}

export const MIN_WIDTH = 320
export const MIN_HEIGHT = 320
export const MAX_SIZE = 4096
export const PRESETS = { Phone: [390, 844], Tablet: [768, 1024], Laptop: [1280, 800], Desktop: [1440, 900] } as const
const dimension = (value: unknown, fallback: number, min: number, max = MAX_SIZE) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback

/** Import only geometry and notes. Frame URLs always come from the local run page. */
export function readBoard(value: unknown, screens: readonly Screen[]): BoardFrame[] {
  const valid = new Set(screens.map(s => s.id))
  const seen = new Set<string>()
  const placed = new Set<string>()
  const frames: BoardFrame[] = []
  let right = 0
  for (const raw of list(value)) {
    const { id, screen } = raw
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,120}$/.test(id) || seen.has(id) || typeof screen !== 'string' || !valid.has(screen)) continue
    const width = dimension(raw.width, 390, MIN_WIDTH)
    const x = dimension(raw.x, right, -1000000, 1000000)
    const comments: Comment[] = []
    for (const note of list(raw.comments)) {
      if (typeof note.text !== 'string' || !note.text.trim()) continue
      comments.push({ part: typeof note.part === 'string' ? note.part : null, text: note.text.trim().slice(0, 2000) })
    }
    frames.push({ id, screen, x, y: dimension(raw.y, 0, -1000000, 1000000), width, height: dimension(raw.height, 844, MIN_HEIGHT), comments })
    right = Math.max(right, x + width + 64)
    placed.add(screen)
    seen.add(id)
  }
  let serial = 1
  for (const screen of screens) {
    if (placed.has(screen.id)) continue
    while (seen.has('frame-' + serial)) serial++
    frames.push({ id: 'frame-' + serial++, screen: screen.id, x: right, y: 0, width: 390, height: 844, comments: [] })
    right += 454
  }
  return frames
}

export function arrangeFrames(frames: BoardFrame[]): BoardFrame[] {
  let x = 0
  return frames.map(frame => {
    const placed = { ...frame, x, y: 0 }
    x += frame.width + 64
    return placed
  })
}

export function duplicateFrame(frames: BoardFrame[], frame: BoardFrame): BoardFrame {
  const ids = new Set(frames.map(f => f.id))
  let serial = 1
  while (ids.has('frame-' + serial)) serial++
  const x = frames.reduce((right, f) => Math.max(right, f.x + f.width + 64), 0)
  return { ...frame, id: 'frame-' + serial, x, comments: [] }
}

/**
 * Antidraw canvas.json v1 describes named components and their geometry at publish time.
 * Match only unambiguous existing screens. Keep notes, duplicate views and the whole app intact.
 */
export function intakeLayout(value: unknown, frames: BoardFrame[], screens: Screen[]) {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (data.version !== 1 || typeof data.name !== 'string' || !Array.isArray(data.components) || !Array.isArray(data.layouts)) return null
  const names = new Map<string, number>()
  for (const { name } of list(data.components)) {
    if (typeof name === 'string') names.set(name, (names.get(name) ?? 0) + 1)
  }
  const byName = new Map<string, string | null>()
  for (const screen of screens) {
    for (const name of new Set([screen.id, screen.name])) {
      if (name) byName.set(name, byName.has(name) ? null : screen.id)
    }
  }
  const layouts = list(data.layouts)
  const counts = new Map<string, number>()
  for (const { componentName } of layouts) {
    if (typeof componentName !== 'string' || !names.has(componentName)) continue
    const id = byName.get(componentName)
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const first = new Map<string, number>()
  frames.forEach((f, index) => { if (!first.has(f.screen)) first.set(f.screen, index) })
  const placed = frames.slice()
  const changes: string[] = []
  const skippedNames: string[] = []
  for (const { componentName, x, y, width, height } of layouts) {
    if (typeof componentName !== 'string') continue
    const id = byName.get(componentName)
    const index = id ? first.get(id) : undefined
    if (!id || index === undefined || names.get(componentName) !== 1 || counts.get(id) !== 1 ||
        typeof width !== 'number' || typeof height !== 'number' || ![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
      skippedNames.push(componentName)
      continue
    }
    const box = {
      x: dimension(x, 0, -1000000, 1000000), y: dimension(y, 0, -1000000, 1000000),
      width: dimension(width, MIN_WIDTH, MIN_WIDTH), height: dimension(height, MIN_HEIGHT, MIN_HEIGHT),
    }
    placed[index] = { ...frames[index]!, ...box }
    changes.push(`${componentName} → #${index + 1} · ${box.width} × ${box.height} at ${box.x}, ${box.y}`)
  }
  return { frames: placed, changes, skippedNames, matched: changes.length, skipped: data.layouts.length - changes.length }
}

export type BoardPart = { id: string; type: string; region: string; label: string; field: 'label' | 'text' | null; value: string }

/** Walk actual catalogue slots only. Row data, actions and generated programs are never agent-editable. */
function collect(app: AppModel, screen: Screen) {
  const parts: { part: BoardPart; props: Node['props'] }[] = []
  function visit(nodes: Node[], region: string) {
    for (const { type, props } of nodes) {
      if (!isKind(type) || typeof props.id !== 'string') continue
      const def = CATALOG[type]
      const fields: Readonly<Record<string, FieldSpec>> = def.fields
      const field = (['label', 'text'] as const).find(key => (fields[key]?.kind === 'text' || (type === 'Text' && key === 'text')) && typeof props[key] === 'string' && (fields[key]?.only?.(props) ?? true)) ?? null
      const value = field ? props[field] as string : ''
      parts.push({ props, part: { id: props.id, type, region, field, value, label: def.label + (value ? ' · ' + value.slice(0, 64) : '') } })
      for (const [key, spec] of Object.entries(fields)) {
        if (spec.kind === 'slot' && Array.isArray(props[key])) visit(props[key] as Node[], region)
      }
    }
  }
  visit(screen.content, 'Content')
  if (screen.details === 'on') visit(screen.detailsItems, 'Details')
  if (screen.statusOn) visit(screen.statusItems, 'Status')
  if (screen.actionsOn) visit(screen.actions, 'Actions')
  visit(app.shared.bar, 'Shared bar')
  if (app.settings.sidebar !== 'off') visit(app.shared.nav, 'Shared sidebar')
  for (const slot of ['tabs', 'foot', 'bottom'] as const) if (app.settings[slot] !== 'off') visit(app.shared[slot], 'Shared ' + slot)
  return parts
}

export function partsOf(app: AppModel, screen: Screen): BoardPart[] {
  return collect(app, screen).map(item => item.part)
}

export function handoff(app: AppModel, frames: BoardFrame[], frame: BoardFrame, part: BoardPart | undefined) {
  return {
    format: 'sigrid-canvas-v1',
    workspace: { name: app.name, frames: frames.map(({ comments: _comments, ...layout }) => layout) },
    selection: { frame: frame.id, screen: frame.screen, part: part ?? null },
    comments: frame.comments,
  }
}

/** A proposal is data. Check it against the current selection on every render, including after Undo. */
export function proposedText(raw: string, app: AppModel, frame: BoardFrame, part: BoardPart | undefined): string | null {
  if (!part?.field || raw.length > 20000) return null
  try {
    const change = JSON.parse(raw)
    if (change?.format === 'sigrid-text-v1' && change.app === app.name && change.frame === frame.id && change.screen === frame.screen &&
        change.part === part.id && change.field === part.field && change.before === part.value &&
        typeof change.after === 'string' && change.after.trim() && change.after.length <= 2000 && change.after !== part.value) return change.after
  } catch {
    // An incomplete paste has no effect.
  }
  return null
}

export function replaceText(app: AppModel, screenId: string, selected: BoardPart, next: string): AppModel {
  const copy = structuredClone(app)
  const screen = copy.screens.find(s => s.id === screenId)
  if (!screen || !selected.field) return app
  const match = collect(copy, screen).find(({ part }) => part.id === selected.id)
  if (!match || match.part.field !== selected.field || match.part.value !== selected.value) return app
  match.props[selected.field] = next
  return copy
}
