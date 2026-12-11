// A pile of sheets: a few pages of one flow (the steps of a sequence, the sides of a thing) of which one is open and
// the others wait at the foot as their heads, each with its name, a line of what is in it and a count. A press on a
// head brings that sheet up: it rises from its place at the foot and becomes the page, the page that was open fades
// where it is and its head takes a place at the foot. For two to four pages a person moves between many times a
// session, on a phone above all; more pages, or pages people rarely visit, are a `NavList` or `Tabs`.
//
// The app keeps which page is open (`value`) and draws it as the children. The rise is a view transition of the
// browser on the toolkit's spring (theme.css, «SheetPile»): only with motion on and not reduced, and only where the
// browser has view transitions; otherwise the page changes at once. The heads are buttons of a `nav`; the page is a
// region named by its head. With `swipe` a horizontal touch swipe on the page moves to the adjacent sheet.
import * as React from "react"
import { flushSync } from "react-dom"

import { useInteraction } from "../internal/interaction"
import { ownsSwipe } from "../internal/gesture-target"
import { moveMs, useMotionAllowed } from "../internal/motion"
import { MOTION_RESIST, MOTION_TRAVEL, rubberBand } from "../internal/motion-registry"
import { FOCUS_RING_INSET } from "../lib/focus"
import { FOCUS_TARGET } from "../internal/focus-target"
import { cn } from "../lib/utils"
import { Count } from "../primitives/count"

/** Surface tone of a sheet head at the foot: the page, a soft tint of the accent, or the accent's selection tint. */
export type SheetPileTone = "paper" | "soft" | "accent"

export type SheetPileItem = {
  value: string
  /** The page's name: one or two words. */
  title: React.ReactNode
  /** One line of what waits in it («3 thoughts wait for a place»): cut with an ellipsis. */
  description?: React.ReactNode
  /** An icon before the name. */
  icon?: React.ReactNode
  /** How many things wait in it; nothing is drawn at zero. */
  count?: number | undefined
  /** Surface tone of the head at the foot, so stacked sheets read apart at a glance. Default `paper`. */
  tone?: SheetPileTone | undefined
}

export type SheetPileProps = {
  /** Name of the heads for screen readers («Steps»). */
  "aria-label": string
  /** The pages, in their order: the heads at the foot keep it. */
  items: readonly SheetPileItem[]
  /** The open page. A value that is none of the items' (a page outside the flow) leaves every head at the foot. */
  value: string
  onValueChange: (value: string) => void
  /** The open page. */
  children: React.ReactNode
  /** The sheet pressed rises on the toolkit's spring (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** Allow a horizontal touch swipe on the page to move to the adjacent sheet. */
  swipe?: boolean | undefined
  className?: string | undefined
}

/** The marks of a rise, on the document root while it runs: theme.css reads them. */
const MOVING = "data-sheet-pile"

type Rise = { rise: string; sink: string | null; covered: boolean }

function SheetPile({ "aria-label": label, items, value, onValueChange, children, animated, swipe = false, className }: SheetPileProps) {
  const allowed = useMotionAllowed(animated)
  const interaction = useInteraction()
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const [move, setMove] = React.useState<Rise | null>(null)
  const flight = React.useRef<Rise | null>(null)
  const pageRef = React.useRef<HTMLDivElement>(null)
  const settleTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const touchStart = React.useRef<{ id: number; x: number; y: number; rtl: boolean; locked: boolean; armed: boolean } | null>(null)
  const focusNext = React.useRef<string | null>(null)
  const movingRoot = React.useRef<HTMLElement | null>(null)

  const clearDrag = React.useCallback(() => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current)
      settleTimer.current = null
    }
    const el = pageRef.current
    if (!el) return
    el.removeAttribute("data-swiping")
    el.style.transform = ""
  }, [])

  React.useLayoutEffect(() => {
    touchStart.current = null
    clearDrag()
  }, [value, swipe, clearDrag])

  React.useLayoutEffect(() => {
    if (focusNext.current !== value) return
    focusNext.current = null
    pageRef.current?.focus({ preventScroll: true })
  }, [value])

  React.useEffect(
    () => () => {
      clearDrag()
      if (flight.current !== null) {
        flight.current = null
        movingRoot.current?.removeAttribute(MOVING)
        movingRoot.current = null
      }
    },
    [clearDrag],
  )
  const heads = items.filter((item) => item.value !== value)
  const open = items.find((item) => item.value === value)
  const name = (of: string) => `sheet-${id}-${items.findIndex((item) => item.value === of)}`

  const pick = (next: string, trigger?: HTMLButtonElement) => {
    focusNext.current = trigger && trigger.ownerDocument.activeElement === trigger ? next : null
    touchStart.current = null
    clearDrag()
    const doc = trigger?.ownerDocument ?? pageRef.current?.ownerDocument ?? (typeof document === "undefined" ? undefined : document)
    const start = doc?.startViewTransition?.bind(doc)
    if (!allowed || !start || !doc) {
      onValueChange(next)
      return
    }
    // A head that is not the last one at the foot is partly under the next: it rises from behind it.
    const rise: Rise = { rise: next, sink: open ? value : null, covered: heads[heads.length - 1]?.value !== next }
    flight.current = rise
    const root = doc.documentElement
    movingRoot.current = root
    const done = () => {
      if (flight.current === rise) {
        flight.current = null
        root.removeAttribute(MOVING)
        if (movingRoot.current === root) movingRoot.current = null
      }
      setMove((now) => (now === rise ? null : now))
    }
    // The names are on the old page before the browser takes its picture.
    flushSync(() => setMove(rise))
    root.setAttribute(MOVING, "")
    try {
      const transition = start(() => flushSync(() => onValueChange(next)))
      // Rapid taps abort the previous transition (rejecting `finished` with AbortError): settle quietly without unhandled rejection.
      void transition.finished.then(done, done)
    } catch {
      done()
    }
  }

  const settleDrag = () => {
    const el = pageRef.current
    if (!el) return
    const duration = allowed && el.ownerDocument.documentElement.hasAttribute("data-motion") ? moveMs("rubber") : 0
    if (!duration) return clearDrag()
    el.setAttribute("data-swiping", "settle")
    el.style.transform = "translate3d(0px, 0, 0)"
    if (settleTimer.current !== null) clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(clearDrag, duration)
  }

  const cancelTouch = () => {
    const start = touchStart.current
    touchStart.current = null
    if (start?.locked) settleDrag()
  }
  const at = items.findIndex((item) => item.value === value)
  const neighbor = (dx: number, rtl: boolean) => at < 0 ? undefined : items[at + ((rtl ? -dx : dx) < 0 ? 1 : -1)]
  const canCommit = (dx: number, dy: number) => Math.abs(dx) >= MOTION_TRAVEL.swipe && Math.abs(dx) >= Math.abs(dy) * 1.8

  const onTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) return cancelTouch()
    if (ownsSwipe(event.target)) return
    clearDrag()
    const touch = event.touches[0]!
    touchStart.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY, rtl: getComputedStyle(event.currentTarget).direction === "rtl", locked: false, armed: false }
  }

  const onTouchMove = (event: TouchEvent) => {
    const start = touchStart.current
    if (!start) return
    if (event.touches.length !== 1) return cancelTouch()
    const touch = event.touches[0]!
    if (touch.identifier !== start.id) return
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (!start.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      if (Math.abs(dy) >= Math.abs(dx)) {
        touchStart.current = null
        return
      }
      start.locked = true
      pageRef.current?.setAttribute("data-swiping", "drag")
    }
    if (event.cancelable) event.preventDefault()
    const hasNeighbor = neighbor(dx, start.rtl) !== undefined
    const offset = hasNeighbor ? rubberBand(dx, MOTION_TRAVEL.swipe * 2) : dx * MOTION_RESIST.edge
    if (pageRef.current) pageRef.current.style.transform = `translate3d(${offset}px, 0, 0)`
    const armed = hasNeighbor && canCommit(dx, dy)
    if (armed !== start.armed) {
      start.armed = armed
      if (armed) interaction.emit({ kind: "detent", source: "pointer", tone: "detent", label: "sheet-pile.swipe" })
    }
  }

  // React's delegated touchmove is passive. Cancel native vertical scroll only after a horizontal lock.
  const touchMove = React.useRef(onTouchMove)
  React.useLayoutEffect(() => { touchMove.current = onTouchMove })
  React.useEffect(() => {
    const page = pageRef.current
    if (!swipe || !page) return
    const move = (event: TouchEvent) => touchMove.current(event)
    page.addEventListener("touchmove", move, { passive: false })
    return () => page.removeEventListener("touchmove", move)
  }, [swipe])

  const onTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current
    if (!start) return
    const touch = Array.from(event.changedTouches).find((changed) => changed.identifier === start.id)
    if (!touch) return
    touchStart.current = null
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    const next = neighbor(dx, start.rtl)
    if (start.locked && next && canCommit(dx, dy)) {
      pick(next.value)
      return
    }
    if (start.locked) settleDrag()
  }

  // While a sheet rises: the page pressed is the rising sheet, the page left fades, every head keeps its own name.
  const pageMark: React.CSSProperties | undefined =
    move === null ? undefined : value === move.rise ? mark(name(value), cn("sigrid-sheet sigrid-sheet-rising", !move.covered && "sigrid-sheet-front")) : value === move.sink ? mark(`sheet-${id}-left`, "sigrid-sheet-left") : undefined

  return (
    <div data-slot="sheet-pile" className={cn("flex min-h-0 flex-1 flex-col overflow-x-clip bg-paper", className)}>
      <div
        ref={pageRef}
        role={open ? "region" : undefined}
        aria-labelledby={open ? `${id}-active-title` : undefined}
        tabIndex={-1}
        data-slot="sheet-pile-page"
        style={pageMark}
        onTouchStart={swipe ? onTouchStart : undefined}
        onTouchEnd={swipe ? onTouchEnd : undefined}
        onTouchCancel={swipe ? cancelTouch : undefined}
        onTransitionEnd={(event) => {
          if (event.target === pageRef.current && event.propertyName === "transform" && pageRef.current?.getAttribute("data-swiping") === "settle") clearDrag()
        }}
        // It takes the focus when a head is chosen from the keyboard, as a page's place, not as a control: no ring.
        className={cn("relative min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper", FOCUS_TARGET, swipe && "touch-pan-y touch-pinch-zoom")}
      >
        {open ? <span id={`${id}-active-title`} hidden>{open.title}</span> : null}
        {children}
      </div>
      <nav aria-label={label} data-slot="sheet-pile-heads" className="relative z-10 flex shrink-0 flex-col">
        {heads.map((item, index) => (
          <button
            key={item.value}
            type="button"
            data-slot="sheet-pile-head"
            data-tone={item.tone ?? "paper"}
            data-last={index === heads.length - 1 ? "" : undefined}
            style={move === null ? undefined : mark(name(item.value), cn("sigrid-sheet", move.rise === item.value && "sigrid-sheet-rising", move.rise === item.value && (move.covered ? "sigrid-sheet-covered" : "sigrid-sheet-front")))}
            onClick={(event) => pick(item.value, event.currentTarget)}
            className={cn(
              "relative flex items-center gap-3 px-4 text-start text-ink focus-visible:z-10 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-soft",
              FOCUS_RING_INSET,
            )}
          >
            {item.icon}
            <span className="min-w-0 flex-1">
              <span data-slot="sheet-pile-title" className="block truncate font-heading text-lg leading-tight">{item.title}</span>
              {item.description ? <span className="block truncate text-xs text-ink-soft">{item.description}</span> : null}
            </span>
            {item.count ? (
              <span data-slot="sheet-pile-count" className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-2">
                <Count value={item.count} rolling animated={animated} className="text-xs font-semibold text-primary-foreground" />
              </span>
            ) : null}
          </button>
        ))}
      </nav>
    </div>
  )
}

/** A part's name and classes for the view transition (`view-transition-class` is not in React's CSS types yet). */
function mark(name: string, classes: string): React.CSSProperties {
  return { viewTransitionName: name, viewTransitionClass: classes } as React.CSSProperties
}

export { SheetPile }
