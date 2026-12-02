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

type RecordEntry<T> = {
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
  const entriesRef = React.useRef<RecordEntry<T>[]>([])
  const [, tick] = React.useReducer((n: number) => n + 1, 0)

  const finish = React.useCallback((key: string) => {
    const before = entriesRef.current
    const after = before.filter((e) => !(e.key === key && e.exiting))
    if (after.length !== before.length) {
      entriesRef.current = after
      tick()
    }
  }, [])

  if (!enabled) {
    entriesRef.current = []
    return {
      entries: items.map((item) => ({ key: getKey(item), item, exiting: false })),
      finish,
    }
  }

  const prev = entriesRef.current
  const nextKeys = items.map(getKey)
  const nextMap = new Map(items.map((item, i) => [nextKeys[i]!, item]))
  const next: RecordEntry<T>[] = []
  const placed = new Set<string>()
  let idx = 0

  for (const entry of prev) {
    const live = nextMap.get(entry.key)
    if (live !== undefined) {
      while (idx < items.length && nextKeys[idx] !== entry.key) {
        const k = nextKeys[idx]!
        if (!placed.has(k)) {
          placed.add(k)
          next.push({ key: k, item: items[idx]!, exiting: false })
        }
        idx += 1
      }
      if (idx < items.length && nextKeys[idx] === entry.key) idx += 1
      if (!placed.has(entry.key)) {
        placed.add(entry.key)
        next.push({ key: entry.key, item: live, exiting: false })
      }
    } else if (!entry.exiting) {
      next.push({ key: entry.key, item: entry.item, exiting: true })
    } else {
      next.push(entry)
    }
  }
  while (idx < items.length) {
    const k = nextKeys[idx]!
    if (!placed.has(k)) {
      placed.add(k)
      next.push({ key: k, item: items[idx]!, exiting: false })
    }
    idx += 1
  }
  entriesRef.current = next
  return { entries: next, finish }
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
  doneRef.current = onDone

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
