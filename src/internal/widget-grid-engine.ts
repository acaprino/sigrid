// Pure layout geometry and gesture constants for WidgetGrid: spans, sizes, rows, hit rectangles and list moves.
// Adapted from Kokonut UI Widget Grid 3.0.0 (MIT, https://kokonutui.com/r/bento-grid.json), credited in THIRD_PARTY.md.
// The cells' springs are Motion's, on the registry's `grid`, `lift` and `tilt` profiles (widget-grid-controller.ts).

export type WidgetSize = 'small' | 'medium' | 'large'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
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
