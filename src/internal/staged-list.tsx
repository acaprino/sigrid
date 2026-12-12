// Shared lightweight 3-stage vertical exit (`leave -> hold -> collapse`) for lists of keyed items
// (AttachmentsSection, FilterPopover): fades the removed row while holding its exact height for a brief calm beat,
// then smoothly collapses height + gap so surviving rows glide up together. Zero DOM change when motion is off.
import * as React from "react"
import { motionMs, moveMs } from "./motion"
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
 * Inert wrapper that holds a removed row's measured height through `leave` -> `hold` -> `collapse`, then calls `onDone`.
 */
export function StagedExitBox({
  as = "div",
  holdMs = QUICK_EXIT_HOLD_MS,
  gapPx = 8,
  onDone,
  children,
}: {
  as?: "div" | "li"
  holdMs?: number
  gapPx?: number
  onDone: () => void
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLElement | null>(null)
  const [phase, setPhase] = React.useState<"leave" | "hold" | "collapse">("leave")
  const [height, setHeight] = React.useState<number | undefined>(undefined)
  const doneRef = React.useRef(onDone)
  React.useLayoutEffect(() => { doneRef.current = onDone }, [onDone])

  React.useLayoutEffect(() => {
    const h = ref.current?.getBoundingClientRect().height ?? 0
    if (h > 0) setHeight(h)
  }, [])

  React.useEffect(() => {
    // The row leaves in the time of `row-exit` and the gap closes in the time of `row-close` (the registry's, 0 for one the person turned off); the place stays empty in between only where the gap is seen closing.
    const leaveMs = moveMs("row-exit")
    const collapseMs = moveMs("row-close")
    const pauseMs = holdMs > 0 && collapseMs > 0 ? motionMs(holdMs) : 0
    let t2: ReturnType<typeof setTimeout> | null = null
    let t3: ReturnType<typeof setTimeout> | null = null
    const t1 = setTimeout(() => {
      if (pauseMs > 0) {
        setPhase("hold")
        t2 = setTimeout(() => {
          setPhase("collapse")
          t3 = setTimeout(() => doneRef.current(), collapseMs)
        }, pauseMs)
      } else {
        setPhase("collapse")
        t3 = setTimeout(() => doneRef.current(), collapseMs)
      }
    }, leaveMs)
    return () => {
      clearTimeout(t1)
      if (t2 !== null) clearTimeout(t2)
      if (t3 !== null) clearTimeout(t3)
    }
  }, [holdMs])

  const Tag = as
  const style: React.CSSProperties & Record<string, string | number | undefined> = {
    height: phase === "collapse" ? 0 : height,
    marginBlockEnd: phase === "collapse" && gapPx > 0 ? -gapPx : undefined,
  }

  return (
    <Tag
      ref={ref as React.Ref<never>}
      data-slot="staged-exit"
      data-phase={phase}
      aria-hidden="true"
      inert
      style={style}
    >
      <div data-slot="staged-exit-inner">{children}</div>
    </Tag>
  )
}
