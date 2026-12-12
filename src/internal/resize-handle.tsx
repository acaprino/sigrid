// Shared resize handle and width state for docked panels (`Sidebar` and `Inspector`) and for the columns of a
// `DataTable` (the handle alone, with the table's own state), matching `SplitPane`'s window
// splitter behaviour: pointer drag with capture, keyboard arrows (16px; Shift 64px; Home/End; RTL-aware), double-click
// reset to default, controlled or `localStorage`-persisted width, and a zero-layout-width overlay hit strip.
import * as React from "react"
import { FOCUS_RING_INSET } from "../lib/focus"
import { cn } from "../lib/utils"
import { useWords } from "../words"

/** A key moves the handle this far, in px; with Shift, four times. */
const STEP = 16

function readKept(key: string | undefined): number | null {
  if (!key) return null
  try {
    const stored = Number(window.localStorage.getItem(key))
    return Number.isFinite(stored) && stored > 0 ? stored : null
  } catch {
    return null
  }
}

function writeKept(key: string | undefined, size: number | null): void {
  if (!key) return
  try {
    if (size === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, String(Math.round(size)))
  } catch {
    // A store that fails keeps nothing: resizing works all the same.
  }
}

export type ResizableWidthOptions = {
  readonly width?: number | null | undefined
  readonly defaultWidth: number | "auto"
  /** Fallback width in px before an `"auto"` panel has been measured (e.g. SSR or headless tests). */
  readonly fallbackWidth?: number | undefined
  readonly minWidth: number
  readonly maxWidth: number
  readonly onWidthChange?: ((width: number | null) => void) | undefined
  readonly storageKey?: string | undefined
  /** Observed panel element when `defaultWidth="auto"` so live width tracks content changes. */
  readonly targetRef?: React.RefObject<HTMLElement | null> | undefined
  /** Whether the panel is currently rendered as a docked column (false when collapsed, hidden or drawer). */
  readonly active?: boolean | undefined
}

export type ResizableWidthState = {
  readonly current: number
  readonly min: number
  readonly max: number
  /** True while sized automatically to content (`defaultWidth="auto"`, no explicit/persisted width, not dragging). */
  readonly auto: boolean
  /** Last observed rendered width in px while `auto` is active (`null` until measured). */
  readonly measured: number | null
  readonly dragging: boolean
  readonly clamp: (value: number) => number
  readonly startDrag: () => number
  readonly moveDrag: (next: number) => void
  readonly endDrag: (origin: number) => void
  /** The drag was taken away (`pointercancel`): the width goes back to the one it began from, and nothing is kept. */
  readonly cancelDrag: () => void
  readonly stepTo: (next: number) => void
  readonly reset: () => void
}

/** Manages controlled, persisted, auto-fit, or internal panel width with live drag state and single-commit on release. */
export function useResizableWidth({ width, defaultWidth, fallbackWidth, minWidth, maxWidth, onWidthChange, storageKey, targetRef, active = true }: ResizableWidthOptions): ResizableWidthState {
  const [own, setOwn] = React.useState<number | null>(() => readKept(storageKey))
  const [drag, setDrag] = React.useState<number | null>(null)
  const [measured, setMeasured] = React.useState<number | null>(null)
  const dragRef = React.useRef<number | null>(null)

  const min = Math.max(0, minWidth)
  const max = Math.max(min, maxWidth)
  const clamp = (value: number) => Math.min(Math.max(value, min), max)
  const kept = width === undefined ? own : width
  const auto = defaultWidth === "auto" && kept === null && drag === null

  React.useLayoutEffect(() => {
    if (!auto || !active) return
    const el = targetRef?.current
    if (!el) return
    const read = (entry?: ResizeObserverEntry) => {
      const box = entry?.borderBoxSize?.[0]?.inlineSize
      const raw = box && box > 0 ? box : el.getBoundingClientRect().width || entry?.contentRect.width || 0
      if (raw > 0) {
        const next = Math.round(raw)
        setMeasured((prev) => (prev === next ? prev : next))
      }
    }
    read()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => read(entries[0]))
    observer.observe(el)
    return () => observer.disconnect()
  }, [auto, active, targetRef])

  const base = defaultWidth === "auto" ? (measured ?? fallbackWidth ?? min) : defaultWidth
  const current = clamp(drag ?? kept ?? base)

  const commit = (next: number | null) => {
    const rounded = next === null ? null : Math.round(next)
    if (width === undefined) setOwn(rounded)
    writeKept(storageKey, rounded)
    onWidthChange?.(rounded)
  }

  const startDrag = () => {
    const live = auto && targetRef?.current ? targetRef.current.getBoundingClientRect().width : 0
    const origin = Math.round(clamp(live > 0 ? live : current))
    dragRef.current = origin
    setDrag(origin)
    return origin
  }

  const moveDrag = (next: number) => {
    const clamped = Math.round(clamp(next))
    dragRef.current = clamped
    setDrag(clamped)
  }

  const endDrag = (origin: number) => {
    const final = dragRef.current
    dragRef.current = null
    setDrag(null)
    if (final !== null && final !== origin) commit(final)
  }

  const cancelDrag = () => {
    dragRef.current = null
    setDrag(null)
  }

  const stepTo = (next: number) => {
    const clamped = Math.round(clamp(next))
    if (clamped !== current) commit(clamped)
  }

  const reset = () => {
    if (kept === null && dragRef.current === null) return
    dragRef.current = null
    setDrag(null)
    commit(null)
  }

  return { current, min, max, auto, measured, dragging: drag !== null, clamp, startDrag, moveDrag, endDrag, cancelDrag, stepTo, reset }
}

export type ResizeHandleProps = {
  /** Logical edge of the panel this handle sits on: `end` (Sidebar, Inspector beside sidebar) or `start` (Inspector at end). */
  edge: "start" | "end"
  /** Accessible name for screen readers. */
  label: string
  /** Id of the panel element whose width this separator controls. */
  controls: string
  /** `data-slot` attribute (`sidebar-resize` or `inspector-resize`). */
  slot: string
  state: ResizableWidthState
  /** Classes over the handle's own: its place, where it is not the edge of a panel (the end of a table's heading, inside it). */
  className?: string | undefined
}

/** Window splitter overlay strip along a panel's inner edge: invisible at rest, hairline on hover, accent while active. */
export function ResizeHandle({ edge, label, controls, slot, state, className }: ResizeHandleProps) {
  const words = useWords()
  const handle = React.useRef<HTMLDivElement>(null)
  const press = React.useRef<{ x: number; size: number; id: number } | null>(null)

  const sign = () => {
    const rtl = handle.current ? window.getComputedStyle(handle.current).direction === "rtl" : false
    return (edge === "end" ? 1 : -1) * (rtl ? -1 : 1)
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || press.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const origin = state.startDrag()
    press.current = { x: event.clientX, size: origin, id: event.pointerId }
    event.currentTarget.focus()
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const from = press.current
    if (!from || from.id !== event.pointerId) return
    const delta = (event.clientX - from.x) * sign()
    state.moveDrag(from.size + delta)
  }

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    const from = press.current
    if (!from || from.id !== event.pointerId) return
    press.current = null
    if (event.type === "pointerup") {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
      state.endDrag(from.size)
    } else state.cancelDrag()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const by = event.shiftKey ? STEP * 4 : STEP
    let next: number | null = null
    if (event.key === "ArrowRight") next = state.current + by * sign()
    else if (event.key === "ArrowLeft") next = state.current - by * sign()
    else if (event.key === "Home") next = state.min
    else if (event.key === "End") next = state.max
    if (next === null) return
    event.preventDefault()
    state.stepTo(next)
  }

  return (
    <div
      ref={handle}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={label}
      aria-controls={controls}
      aria-valuemin={state.min}
      aria-valuemax={state.max}
      aria-valuenow={Math.round(state.current)}
      title={words.splitPane.hint}
      data-slot={slot}
      data-dragging={state.dragging ? "" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={onKeyDown}
      onDoubleClick={state.reset}
      className={cn(
        "group absolute inset-y-0 z-20 w-2 cursor-col-resize touch-none select-none pointer-coarse:w-4",
        edge === "end" ? "end-0 translate-x-1/2 rtl:-translate-x-1/2" : "start-0 -translate-x-1/2 rtl:translate-x-1/2",
        FOCUS_RING_INSET,
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 start-1/2 w-0.5 -translate-x-1/2 bg-transparent group-hover:bg-ink-mute group-focus-visible:bg-accent group-data-dragging:bg-accent rtl:translate-x-1/2"
      />
    </div>
  )
}
