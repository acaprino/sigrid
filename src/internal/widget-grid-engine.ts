// Pure spring physics and layout geometry for WidgetGrid.
// Adapted from Kokonut UI Widget Grid 3.0.0 (MIT, https://kokonutui.com/r/bento-grid.json), credited in THIRD_PARTY.md.
// Owns every cell's spring state and writes transforms directly to DOM nodes so React never re-renders per frame.

export type WidgetSize = 'small' | 'medium' | 'large'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface SpringConfig {
  k: number
  c: number
}

export interface Body {
  ox: number
  oy: number
  vx: number
  vy: number
  sx: number
  sy: number
  vsx: number
  vsy: number
  lift: number
  vlift: number
  liftTarget: number
  rx: number
  ry: number
  vrx: number
  vry: number
  /** Smoothed pointer velocity (px/ms) while pinned to the pointer. */
  pvx: number
  pvy: number
  /** Seconds to wait before springing home (distance stagger). */
  hold: number
  /** Follows the pointer directly instead of springing home. */
  pinned: boolean
}

export const COLUMNS = 6
export const NARROW_COLUMNS = 2
export const MIN_SPAN = 2
export const GAP = 12
/** Matches the `@xl/wg` container query (36rem). */
export const NARROW_BELOW = 576
export const LONG_PRESS_MS = 350
export const PRESS_SLOP = 8
export const LIFT_Z = 18
export const MAX_TILT = 7
export const DEFAULT_ROW_HEIGHT = 176
export const MIN_ROW_HEIGHT = 48
export const MAX_SLOT_ROWS = 100

const SPAN_FOR_SIZE: Readonly<Record<WidgetSize, number>> = {
  small: 2,
  medium: 4,
  large: 6,
}

const spring = (k: number, zeta: number): SpringConfig => ({
  k,
  c: 2 * Math.sqrt(k) * zeta,
})

const MOVE_SPRING = spring(420, 0.76)
const LIFT_SPRING = spring(520, 0.82)
const TILT_SPRING = spring(260, 0.6)
const STEP = 1 / 120

/** Clamps a column span to the supported 6-column range (2 to 6). */
export function clampSpan(span: number): number {
  return Math.min(COLUMNS, Math.max(MIN_SPAN, Math.round(span)))
}

/** Clamps a row height in pixels to a safe finite minimum so slot calculations never diverge. */
export function clampRowHeight(rowHeight?: number): number {
  if (typeof rowHeight !== 'number' || !Number.isFinite(rowHeight)) {
    return DEFAULT_ROW_HEIGHT
  }
  return Math.max(MIN_ROW_HEIGHT, Math.round(rowHeight))
}

/** Maps a column span (2 to 6) to the widget detail level (`small`, `medium` or `large`). */
export function sizeForSpan(span: number, narrow = false): WidgetSize {
  if (narrow) {
    return span <= MIN_SPAN ? 'small' : 'medium'
  }
  if (span <= 2) {
    return 'small'
  }
  return span <= 4 ? 'medium' : 'large'
}

/** Maps a detail level to its default column span on the 6-column grid. */
export function spanForSize(size: WidgetSize): number {
  return SPAN_FOR_SIZE[size]
}

/** In the 2-column narrow layout, small widgets take one column, the rest both. */
export function narrowSpan(span: number): 1 | 2 {
  return span <= MIN_SPAN ? 1 : 2
}

/** Resolves a valid column span (2 to 6) from optional `span` and `size` fields. */
export function resolveWidgetSpan(item: { span?: number | undefined; size?: WidgetSize | undefined }): number {
  if (typeof item.span === 'number' && Number.isFinite(item.span)) {
    return clampSpan(item.span)
  }
  if (item.size !== undefined) {
    return spanForSize(item.size)
  }
  return MIN_SPAN
}

/** Deduplicates widgets by `id` (keeping the first entry) and resolves each item's clamped column span. */
export function normalizeWidgets<Item extends { id: string; span?: number | undefined; size?: WidgetSize | undefined }>(
  items: readonly Item[],
): { item: Item; span: number }[] {
  const seen = new Set<string>()
  const out: { item: Item; span: number }[] = []
  for (const item of items) {
    if (seen.has(item.id)) {
      continue
    }
    seen.add(item.id)
    out.push({ item, span: resolveWidgetSpan(item) })
  }
  return out
}

/** Returns a new array with the item at `from` moved to `to`. */
export function moveWidgetItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [moved] = next.splice(from, 1)
  if (moved !== undefined) {
    next.splice(to, 0, moved)
  }
  return next
}

/** True when point `(x, y)` lies within `rect`. */
export function containsRect(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}

export function createBody(): Body {
  return {
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    sx: 1,
    sy: 1,
    vsx: 0,
    vsy: 0,
    lift: 0,
    vlift: 0,
    liftTarget: 0,
    rx: 0,
    ry: 0,
    vrx: 0,
    vry: 0,
    pvx: 0,
    pvy: 0,
    hold: 0,
    pinned: false,
  }
}

/** One semi-implicit Euler step; returns `[position, velocity]`. */
function integrate(x: number, v: number, target: number, cfg: SpringConfig, dt: number): [number, number] {
  const a = -cfg.k * (x - target) - cfg.c * v
  const nv = v + a * dt
  return [x + nv * dt, nv]
}

const clampTilt = (v: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v))

export function stepBody(b: Body, dt: number): void {
  // Lean toward the drag direction: right edge dips when moving right.
  const tiltY = b.pinned ? clampTilt(b.pvx * 9) : 0
  const tiltX = b.pinned ? clampTilt(-b.pvy * 9) : 0
  ;[b.ry, b.vry] = integrate(b.ry, b.vry, tiltY, TILT_SPRING, dt)
  ;[b.rx, b.vrx] = integrate(b.rx, b.vrx, tiltX, TILT_SPRING, dt)
  ;[b.lift, b.vlift] = integrate(b.lift, b.vlift, b.liftTarget, LIFT_SPRING, dt)
  // Pointer velocity decays when the pointer rests, so the tilt settles.
  const decay = Math.exp(-dt * 10)
  b.pvx *= decay
  b.pvy *= decay
  if (b.hold > 0) {
    b.hold -= dt
    return
  }
  if (!b.pinned) {
    ;[b.ox, b.vx] = integrate(b.ox, b.vx, 0, MOVE_SPRING, dt)
    ;[b.oy, b.vy] = integrate(b.oy, b.vy, 0, MOVE_SPRING, dt)
  }
  ;[b.sx, b.vsx] = integrate(b.sx, b.vsx, 1, MOVE_SPRING, dt)
  ;[b.sy, b.vsy] = integrate(b.sy, b.vsy, 1, MOVE_SPRING, dt)
}

const near = (x: number, v: number, target: number, eps: number) =>
  Math.abs(x - target) < eps && Math.abs(v) < eps * 10

export function isSettled(b: Body): boolean {
  if (b.pinned || b.hold > 0) {
    return false
  }
  return (
    near(b.ox, b.vx, 0, 0.2) &&
    near(b.oy, b.vy, 0, 0.2) &&
    near(b.sx, b.vsx, 1, 0.001) &&
    near(b.sy, b.vsy, 1, 0.001) &&
    near(b.lift, b.vlift, b.liftTarget, 0.002) &&
    near(b.rx, b.vrx, 0, 0.02) &&
    near(b.ry, b.vry, 0, 0.02)
  )
}

export function snapBody(b: Body): void {
  if (!b.pinned) {
    b.ox = 0
    b.oy = 0
  }
  b.vx = 0
  b.vy = 0
  b.sx = 1
  b.sy = 1
  b.vsx = 0
  b.vsy = 0
  b.lift = b.liftTarget
  b.vlift = 0
  b.rx = 0
  b.ry = 0
  b.vrx = 0
  b.vry = 0
  b.hold = 0
}

const r2 = (n: number) => Math.round(n * 100) / 100
const r3 = (n: number) => Math.round(n * 1000) / 1000

/**
 * Owns every cell's spring state and writes transforms straight to the DOM,
 * so React never re-renders per frame. The loop sleeps once all bodies settle.
 */
export class GridEngine {
  bodies = new Map<string, Body>()
  els = new Map<string, HTMLElement>()
  reduced = false
  /** Global motion pace multiplier (>1 slows down, <1 speeds up). */
  pace = 1
  private raf = 0
  private last = 0

  body(id: string): Body {
    let b = this.bodies.get(id)
    if (!b) {
      b = createBody()
      this.bodies.set(id, b)
    }
    return b
  }

  prune(activeIds: ReadonlySet<string>): void {
    for (const id of this.bodies.keys()) {
      if (!activeIds.has(id)) {
        this.bodies.delete(id)
      }
    }
  }

  /** Immediately releases any pin/lift and snaps a single cell back to its resting slot. */
  resetBody(id: string): void {
    const b = this.bodies.get(id)
    if (!b) {
      return
    }
    b.pinned = false
    b.liftTarget = 0
    b.pvx = 0
    b.pvy = 0
    snapBody(b)
    this.write(id, b)
  }

  /** Snaps every body to rest and stops the animation loop (e.g. when reduced motion turns on). */
  snapAll(): void {
    this.stop()
    for (const [id, b] of this.bodies) {
      snapBody(b)
      this.write(id, b)
    }
  }

  kick(): void {
    if (this.raf || typeof window === 'undefined') {
      return
    }
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  stop(): void {
    if (this.raf && typeof window !== 'undefined') {
      cancelAnimationFrame(this.raf)
    }
    this.raf = 0
  }

  write(id: string, b: Body): void {
    const el = this.els.get(id)
    if (!el) {
      return
    }
    const surface = el.firstElementChild as HTMLElement | null
    const shadow = surface?.firstElementChild as HTMLElement | null
    const atRest = b.ox === 0 && b.oy === 0 && b.lift === 0 && b.rx === 0 && b.ry === 0
    el.style.transform = atRest
      ? ''
      : `translate3d(${r2(b.ox)}px, ${r2(b.oy)}px, ${r2(b.lift * LIFT_Z)}px) rotateX(${r2(b.rx)}deg) rotateY(${r2(b.ry)}deg)`
    if (surface) {
      surface.style.transform = b.sx === 1 && b.sy === 1 ? '' : `scale(${r3(b.sx)}, ${r3(b.sy)})`
    }
    if (shadow) {
      shadow.style.opacity = String(r2(Math.max(0, Math.min(1, b.lift))))
    }
  }

  /** Advances every tracked body by `elapsed` real seconds (scaled by `pace`). Returns true if still animating. */
  stepAll(elapsed: number): boolean {
    const scale = Number.isFinite(this.pace) && this.pace > 0 ? this.pace : 1
    const scaled = elapsed / scale
    let active = false
    for (const [id, b] of this.bodies) {
      active = this.advance(b, scaled) || active
      this.write(id, b)
    }
    return active
  }

  private advance(b: Body, elapsed: number): boolean {
    if (this.reduced) {
      snapBody(b)
      return false
    }
    let t = elapsed
    while (t > 0) {
      const dt = Math.min(STEP, t)
      stepBody(b, dt)
      t -= dt
    }
    if (isSettled(b)) {
      snapBody(b)
      return false
    }
    return true
  }

  private readonly tick = (now: number) => {
    const frame = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    const active = this.stepAll(frame)
    this.raf = active ? requestAnimationFrame(this.tick) : 0
  }
}
