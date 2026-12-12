// The width calculation is independent of the renderer. A divider reserves 6px, a rail only a hairline.
import type { MultiPaneColumn, MultiPaneColumnForm, MultiPaneSolution } from "./multi-pane"

const HANDLE = 6
const HAIRLINE = 1
const DEFAULT_COLUMN_WIDTH = 280
const DEFAULT_MIN_WIDTH = 200
const DEFAULT_GROW_MIN_WIDTH = 280
const DEFAULT_MAX_WIDTH = 640
const DEFAULT_RAIL_WIDTH = 60

export function minOf(column: MultiPaneColumn): number {
  return Math.max(80, column.minWidth ?? (column.grow ? DEFAULT_GROW_MIN_WIDTH : DEFAULT_MIN_WIDTH))
}

function maxOf(column: MultiPaneColumn, minWidth: number): number {
  return Math.max(minWidth, column.maxWidth ?? DEFAULT_MAX_WIDTH)
}

export function railOf(column: MultiPaneColumn): number {
  return Math.max(36, column.railWidth ?? DEFAULT_RAIL_WIDTH)
}

function wantedOf(column: MultiPaneColumn, kept: Readonly<Record<string, number | null | undefined>>): number {
  const min = minOf(column)
  const max = maxOf(column, min)
  const raw = kept[column.id]
  const base = typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? raw : (column.defaultWidth ?? DEFAULT_COLUMN_WIDTH)
  return Math.min(Math.max(Math.round(base), min), max)
}

/** Fit the active pane first, then higher priorities. A zero width is the unmeasured (wide) form. */
export function solveMultiPane(
  columns: readonly MultiPaneColumn[],
  containerWidth: number,
  active?: string,
  keptWidths: Readonly<Record<string, number | null | undefined>> = {},
): MultiPaneSolution {
  const forms: Record<string, MultiPaneColumnForm> = Object.create(null)
  const effectiveWidths: Record<string, number> = Object.create(null)
  const maxWidths: Record<string, number> = Object.create(null)
  const growIds = new Set<string>()
  const primary = columns.find(c => c.id === active && !c.collapsed) ??
    columns.find(c => c.grow && !c.collapsed) ?? columns.find(c => !c.collapsed) ?? columns[0]
  if (!primary) return { forms, visibleIds: [], growIds, effectiveWidths, maxWidths }

  const width = containerWidth > 0 ? Math.floor(containerWidth) : Infinity
  forms[primary.id] = "full"
  let remaining = width - minOf(primary)
  const ranked = columns.map((col, i) => ({ col, priority: col.priority ?? (col.grow ? 100 : 50 - i) }))
  for (const { col } of ranked.sort((a, b) => b.priority - a.priority)) {
    if (col === primary) continue
    if (!col.collapsed && minOf(col) + HANDLE <= remaining) {
      forms[col.id] = "full"
      remaining -= minOf(col) + HANDLE
    } else if (col.rail != null && railOf(col) + HAIRLINE <= remaining) {
      forms[col.id] = "rail"
      remaining -= railOf(col) + HAIRLINE
    } else {
      forms[col.id] = "hidden"
    }
  }

  const visible = columns.filter(c => forms[c.id] !== "hidden")
  const full = visible.filter(c => forms[c.id] === "full")
  for (const col of full) if (col.grow) growIds.add(col.id)
  if (growIds.size === 0) growIds.add(full[full.length - 1]!.id)
  const fixed = full.filter(c => !growIds.has(c.id))
  // Subtract the actual borders and minima, then share only the extra pixels. Rounding each width
  // separately can consume more than the available room across many columns.
  let room = width
  for (const [i, col] of visible.entries()) {
    const rail = forms[col.id] === "rail"
    room -= rail ? railOf(col) : minOf(col)
    if (i > 0) room -= rail || forms[visible[i - 1]!.id] === "rail" ? HAIRLINE : HANDLE
  }
  let wanted = fixed.reduce((sum, c) => sum + wantedOf(c, keptWidths) - minOf(c), 0)
  for (const col of fixed) {
    const min = minOf(col)
    const extra = wantedOf(col, keptWidths) - min
    const share = wanted > room && wanted > 0 ? Math.round(extra * room / wanted) : extra
    effectiveWidths[col.id] = min + share
    wanted -= extra
    room -= share
  }
  for (const col of fixed) {
    maxWidths[col.id] = Math.min(maxOf(col, minOf(col)), effectiveWidths[col.id]! + room)
  }
  return { forms, visibleIds: visible.map(c => c.id), growIds, effectiveWidths, maxWidths }
}
