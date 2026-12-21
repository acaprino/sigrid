// Geometry for comparison views of existing local examples. Imported data cannot provide a preview URL.
export type Screen = { id: string; name: string }
export type BoardFrame = {
  id: string
  screen: string
  x: number
  y: number
  width: number
  height: number
  comments: string[]
}

export const MIN_WIDTH = 320
export const MIN_HEIGHT = 320
export const MAX_SIZE = 4096
const FRAME_GAP = 64
export const PRESETS = { Phone: [390, 844], Tablet: [768, 1024], Laptop: [1280, 800], Desktop: [1440, 900] } as const
const dimension = (value: unknown, fallback: number, min: number, max = MAX_SIZE) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback

export function defaultFrames(screens: Screen[]): BoardFrame[] {
  const [width, height] = PRESETS.Phone
  return screens.map(({ id }, index) => ({
    id: 'frame-' + (index + 1), screen: id, x: index * (width + FRAME_GAP), y: 0, width, height, comments: [],
  }))
}

const list = (items: unknown[]) => items.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')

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

export function handoff(name: string, frames: BoardFrame[], frame: BoardFrame) {
  return {
    format: 'sigrid-review-v1',
    workspace: { name, frames: frames.map(({ id, screen, x, y, width, height }) => ({ id, screen, x, y, width, height })) },
    selection: { frame: frame.id, screen: frame.screen },
    comments: frame.comments,
  }
}
