// The rows of a list that leave in three stages (`leave -> hold -> collapse`): `useStagedItems` keeps a removed row of
// `TableBody` in its slot until its exit ends; the lists that leave with Motion (`ListRow` in `AttachmentsSection` and
// `FilterPopover`) take their pause from here and stay drawn while their last row leaves (`useHeldList`).
import * as React from "react"
import { MOTION_TIMING } from "./motion-registry"

/** Quick empty-slot pause (ms, at pace 1) for compact lists (attachments, filter rules). */
export const QUICK_EXIT_HOLD_MS = MOTION_TIMING.gap.quick

export type StagedItem<T> = {
  key: string
  item: T
  exiting: boolean
}

/**
 * Reconciles live items with removed items that stay mounted briefly in their original slot until their 3-stage exit
 * finishes. When `enabled` is false (motion off or reduced motion), returns live items directly with zero overhead.
 */
export function useStagedItems<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  enabled: boolean,
): { entries: StagedItem<T>[]; finish: (key: string) => void } {
  const [committed, setCommitted] = React.useState<StagedItem<T>[]>([])
  const finish = React.useCallback((key: string) => {
    setCommitted((entries) => entries.some((entry) => entry.key === key && entry.exiting)
      ? entries.filter((entry) => entry.key !== key || !entry.exiting)
      : entries)
  }, [])
  const live = React.useMemo(() => items.map((item) => ({ key: getKey(item), item, exiting: false })), [items, getKey])
  const entries = enabled ? mergeStagedItems(committed, live) : live
  React.useLayoutEffect(() => {
    setCommitted((previous) => {
      if (!enabled) return previous.length === 0 ? previous : []
      const next = mergeStagedItems(previous, live)
      return next.length === previous.length && next.every((entry, index) => {
        const before = previous[index]!
        return before.key === entry.key && before.item === entry.item && before.exiting === entry.exiting
      }) ? previous : next
    })
  }, [enabled, live])
  return { entries, finish }
}

function mergeStagedItems<T>(prev: readonly StagedItem<T>[], live: readonly StagedItem<T>[]): StagedItem<T>[] {
  const nextKeys = live.map((item) => item.key)
  const nextMap = new Map(live.map((item) => [item.key, item]))
  const next: StagedItem<T>[] = []
  const placed = new Set<string>()
  let idx = 0

  for (const entry of prev) {
    const item = nextMap.get(entry.key)
    if (item !== undefined) {
      while (idx < live.length && nextKeys[idx] !== entry.key) {
        const k = nextKeys[idx]!
        if (!placed.has(k)) {
          placed.add(k)
          next.push(live[idx]!)
        }
        idx += 1
      }
      if (idx < live.length && nextKeys[idx] === entry.key) idx += 1
      if (!placed.has(entry.key)) {
        placed.add(entry.key)
        next.push(item)
      }
    } else if (!entry.exiting) {
      next.push({ key: entry.key, item: entry.item, exiting: true })
    } else {
      next.push(entry)
    }
  }
  while (idx < live.length) {
    const k = nextKeys[idx]!
    if (!placed.has(k)) {
      placed.add(k)
      next.push(live[idx]!)
    }
    idx += 1
  }
  return next
}

/**
 * Whether a list of rows that leave with Motion (`Presence` and `ListRow`) is drawn: while it `has` rows, and while
 * the last of them leaves (`moving`), until the second value is called (`Presence onExitComplete`).
 */
export function useHeldList(has: boolean, moving: boolean): [boolean, () => void] {
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)
  // A ref, not state: a state update from an exit that ended earlier could undo the hold set while drawing.
  const last = React.useRef({ has, moving, held: false })
  const was = last.current
  if (was.has !== has || was.moving !== moving) last.current = { has, moving, held: !has && was.has && was.moving && moving }
  const emptied = React.useCallback(() => {
    if (!last.current.held) return
    last.current = { ...last.current, held: false }
    redraw()
  }, [])
  return [has || last.current.held, emptied]
}
