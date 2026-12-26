// Pure tree flattening, recursive cost/token roll-up, slowest-call detection, and auto-scaling timeline axis math for
// `TraceWaterfall`. Zero React dependencies so every calculation stays deterministic and directly testable.

export type TraceSpanKind = 'agent' | 'subagent' | 'llm' | 'tool'

/** `pending` (not begun) and `skipped` (left out, or reused from an earlier run) take no time: they draw no bar. */
export type TraceSpanStatus = 'running' | 'done' | 'failed' | 'pending' | 'skipped'

/** A span that took no time: it waits, or it was left out. */
export const isTimelessSpan = (span: { readonly status: TraceSpanStatus }): boolean =>
  span.status === 'pending' || span.status === 'skipped'

export type TraceSpanBase = {
  readonly id: string
  readonly name: string
  readonly kind: TraceSpanKind
  readonly status: TraceSpanStatus
  readonly start: number
  readonly end?: number | undefined
  readonly tokensIn?: number | undefined
  readonly tokensOut?: number | undefined
  readonly cost?: number | undefined
  readonly children?: readonly TraceSpanBase[] | undefined
}

export type TraceRollup = {
  readonly cost: number
  readonly tokensIn: number
  readonly tokensOut: number
  readonly hasCost: boolean
  readonly hasTokens: boolean
}

export type FlatTraceRow<T extends TraceSpanBase> = {
  readonly span: T
  readonly parentId: string | null
  readonly level: number
  readonly hasChildren: boolean
  readonly collapsed: boolean
  readonly childCount: number
  readonly rollup: TraceRollup
}

/** Recursively roll up cost and token counts for every span (parent spans add up their children). */
export function computeTraceRollups<T extends TraceSpanBase>(root: T): Map<string, TraceRollup> {
  const map = new Map<string, TraceRollup>()
  const visit = (node: TraceSpanBase): TraceRollup => {
    let cost = node.cost ?? 0
    let tokensIn = node.tokensIn ?? 0
    let tokensOut = node.tokensOut ?? 0
    let hasCost = node.cost !== undefined
    let hasTokens = node.tokensIn !== undefined || node.tokensOut !== undefined
    for (const child of node.children ?? []) {
      const sub = visit(child)
      cost += sub.cost
      tokensIn += sub.tokensIn
      tokensOut += sub.tokensOut
      hasCost = hasCost || sub.hasCost
      hasTokens = hasTokens || sub.hasTokens
    }
    const totals: TraceRollup = { cost, tokensIn, tokensOut, hasCost, hasTokens }
    map.set(node.id, totals)
    return totals
  }
  visit(root)
  return map
}

/** Flatten visible spans in pre-order respecting collapsed span ids. */
export function flattenTrace<T extends TraceSpanBase>(
  root: T,
  collapsedIds: ReadonlySet<string>,
  rollups: ReadonlyMap<string, TraceRollup>,
): readonly FlatTraceRow<T>[] {
  const rows: FlatTraceRow<T>[] = []
  const walk = (node: T, parentId: string | null, level: number) => {
    const children = (node.children ?? []) as readonly T[]
    const hasChildren = children.length > 0
    const collapsed = hasChildren && collapsedIds.has(node.id)
    rows.push({
      span: node,
      parentId,
      level,
      hasChildren,
      collapsed,
      childCount: children.length,
      rollup: rollups.get(node.id) ?? { cost: 0, tokensIn: 0, tokensOut: 0, hasCost: false, hasTokens: false },
    })
    if (hasChildren && !collapsed) {
      for (const child of children) walk(child, node.id, level + 1)
    }
  }
  walk(root, null, 1)
  return rows
}

/** Collect every descendant span (used to draw child markers inside a collapsed parent bar). */
export function collectDescendants<T extends TraceSpanBase>(node: T): readonly T[] {
  const out: T[] = []
  const visit = (current: T) => {
    for (const child of (current.children ?? []) as readonly T[]) {
      out.push(child)
      visit(child)
    }
  }
  visit(node)
  return out
}

/** True when any span in the tree is still running. */
export function traceHasRunning(root: TraceSpanBase): boolean {
  if (root.status === 'running') return true
  for (const child of root.children ?? []) {
    if (traceHasRunning(child)) return true
  }
  return false
}

/** True when any span in the tree failed. */
export function traceHasFailed(root: TraceSpanBase): boolean {
  if (root.status === 'failed') return true
  for (const child of root.children ?? []) {
    if (traceHasFailed(child)) return true
  }
  return false
}

/** Latest finished or running end time across the tree, in ms from start. */
export function maxSpanEnd(root: TraceSpanBase, nowMs: number): number {
  let max = isTimelessSpan(root) ? 0 : root.status === 'running' ? Math.max(root.start, nowMs) : (root.end ?? root.start)
  for (const child of root.children ?? []) {
    max = Math.max(max, maxSpanEnd(child, nowMs))
  }
  return max
}

/** Find the id of the slowest finished `llm` or `tool` span in the tree (returns `null` if fewer than 2 finished leaf calls or none). */
export function findSlowestSpanId(root: TraceSpanBase): string | null {
  let slowestId: string | null = null
  let slowestDuration = -1
  let candidates = 0
  const visit = (node: TraceSpanBase) => {
    if ((node.kind === 'llm' || node.kind === 'tool') && node.status !== 'running' && !isTimelessSpan(node) && node.end !== undefined) {
      const duration = Math.max(0, node.end - node.start)
      candidates += 1
      if (duration > slowestDuration) {
        slowestDuration = duration
        slowestId = node.id
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  visit(root)
  return candidates > 0 && slowestDuration > 0 ? slowestId : null
}

/** Pick a clean round axis range (>= `minRange`) and 5 evenly spaced tick values in ms. */
export function computeAxisScale(maxEndMs: number, minRange = 10_000): { readonly range: number; readonly ticks: readonly number[] } {
  const target = Math.max(minRange, maxEndMs, 1000)
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const normalized = target / magnitude
  const niceFactor = normalized <= 1 ? 1 : normalized <= 1.2 ? 1.2 : normalized <= 1.5 ? 1.5 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 3 ? 3 : normalized <= 4 ? 4 : normalized <= 5 ? 5 : normalized <= 6 ? 6 : normalized <= 8 ? 8 : 10
  const range = niceFactor * magnitude
  const ticks = [0, range * 0.25, range * 0.5, range * 0.75, range]
  return { range, ticks }
}

/** Compute start% and width% clamped safely inside [0, 100] with a minimum visible sliver width. */
export function spanBarGeometry(start: number, end: number, range: number): { readonly startPct: number; readonly widthPct: number } {
  if (range <= 0) return { startPct: 0, widthPct: 0 }
  const clampedStart = Math.max(0, Math.min(start, range))
  const clampedEnd = Math.max(clampedStart, Math.min(end, range))
  const startPct = (clampedStart / range) * 100
  const rawWidthPct = ((clampedEnd - clampedStart) / range) * 100
  const widthPct = Math.min(100 - startPct, Math.max(1.2, rawWidthPct))
  return { startPct, widthPct }
}

/** Compact trace duration formatting: `420ms`, `2.4s`, `1m 12s`. */
export function formatTraceDuration(ms: number, locale = 'en'): string {
  const safe = Math.max(0, Number.isFinite(ms) ? ms : 0)
  if (safe < 1000) return `${Math.round(safe)}ms`
  if (safe < 60_000) {
    const secs = safe / 1000
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(secs)}s`
  }
  const totalSec = Math.floor(safe / 1000)
  const minutes = Math.floor(totalSec / 60)
  const seconds = totalSec % 60
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`
}

/** Compact default USD formatter: `$0.004`, `$0.115`, `$1.24`. */
export function formatTraceCost(amount: number, locale = 'en'): string {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0
  const digits = safe === 0 || safe >= 1 ? 2 : safe < 0.01 ? 4 : 3
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safe)
}
