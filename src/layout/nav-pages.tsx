// A stack of pages: one goes a level deeper, then steps back (the settings of a phone, a mailbox and its message, a
// folder and what is in it). One page is shown at a time, the last of `pages`; the app holds the stack and pushes a
// page when a row is pressed (a `SettingRow`, an `ItemRow`), and takes pages off when `onBack` names the page to
// return to. The head never moves (R14): the way back at the start, with the name of the page it leads to as its
// name; over the title the trail of the pages above, each a way back to its level; the title of the page shown.
// Three ways back, all the same one: the button, Alt and the arrow that points to the start (as in a browser), and on
// a touch screen a swipe from the start edge. The button is always there, so nothing depends on a gesture or a key.
// When the page changes the focus goes to its title, so the new page is read from its head and Tab starts in it.
// The page comes in from the side it lies on (deeper from the end, back from the start), only where motion is on.
import * as React from "react"

import { useMergedRef } from "../lib/refs"
import { watchHeading } from "../internal/typography"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { GROUP_LABEL } from "../lib/rows"
import { FOCUS_RING } from "../lib/focus"
import { useInteraction } from "../internal/interaction"
import { captureSwipe, ownsSwipe, releaseSwipe, usePinchCancel } from "../internal/gesture-target"
import { moveMs, useMotionAllowed } from "../internal/motion"
import { useContainerExpand } from "../internal/container-expand"
import { Icon } from "../icons"
import { useWords } from "../words"
import { Button } from "../primitives/button"

/** A page of the stack: what tells it from the others, and its title. */
export type NavPage = {
  id: string
  /** The title of the page: shown at its head, and in the name of the way back to it. */
  title: string
  /** Optional tapped card or button element this page grows from (`screen-expand`). */
  origin?: HTMLElement | null | undefined
}

export type NavPagesProps = {
  /** The pages open, the first at the bottom of the stack; the last is the one shown. */
  pages: readonly NavPage[]
  /** Asked to go back to this page: the app takes off the pages above it. */
  onBack: (to: NavPage) => void
  /** Optional tapped card or button element that the top pushed page expands from (`screen-expand`). */
  origin?: HTMLElement | null | undefined
  /** Override page/expand motion for this stack. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  /** The page shown. */
  children?: React.ReactNode
  /** What the page shown offers, at the end of the head (a button or two, never the way back). */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /**
   * The level of the title's heading: 1 (the default) where the stack is the screen, 2 or deeper where it is drawn
   * inside a page that already has its own first heading, so the page keeps one `h1`.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  className?: string | undefined
}

/** How near the start edge a swipe back begins, how far it travels before it commits (px), and the flick velocity (px/ms). */
export const NAV_PAGES_SWIPE = { edge: 24, distance: 72, velocity: 0.45 } as const

type EdgeSwipe = {
  id: number
  x: number
  y: number
  lastX: number
  lastT: number
  speed: number
  rtl: boolean
  locked: boolean
  armed: boolean
}

/** A stack of pages: go a level deeper, then step back with 1:1 edge-swipe tracking and spring settle. */
function NavPages({ pages, onBack, origin, animated, children, actions, contextualActions, headingLevel = 1, className }: NavPagesProps) {
  const Title = `h${headingLevel}` as const
  const words = useWords()
  const interaction = useInteraction()
  const allowed = useMotionAllowed(animated)
  const titleId = React.useId()
  const title = React.useRef<HTMLHeadingElement>(null)
  const headingRef = useMergedRef<HTMLHeadingElement>(title, watchHeading)
  const surface = React.useRef<HTMLDivElement>(null)
  const settleTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const swipe = React.useRef<EdgeSwipe | null>(null)
  const top = pages[pages.length - 1]
  const parent = pages.length > 1 ? pages[pages.length - 2] : undefined
  const watchPinch = usePinchCancel()
  // Which way the page came: deeper (from the end) or back (from the start). The first page comes from nowhere.
  const depth = React.useRef(pages.length)
  const shown = React.useRef(top?.id)
  const [from, setFrom] = React.useState<"start" | "end" | undefined>(undefined)
  const pageOrigin = top?.origin ?? origin
  const expandedOrigin = useContainerExpand(surface, pageOrigin, from === "end" && Boolean(pageOrigin), animated, top?.id)

  const clearSwipeVisual = React.useCallback(() => {
    if (settleTimer.current !== null) {
      clearTimeout(settleTimer.current)
      settleTimer.current = null
    }
    const el = surface.current
    if (!el) return
    el.removeAttribute("data-swiping")
    el.removeAttribute("data-armed")
    el.style.transform = ""
  }, [])

  React.useEffect(() => () => clearSwipeVisual(), [clearSwipeVisual])
  React.useLayoutEffect(() => {
    if (!allowed && surface.current?.getAttribute("data-swiping") === "settle") clearSwipeVisual()
  }, [allowed, clearSwipeVisual])

  React.useLayoutEffect(() => {
    if (shown.current === top?.id) return
    const pointer = swipe.current
    swipe.current = null
    if (pointer?.locked && surface.current?.parentElement) releaseSwipe(surface.current.parentElement, pointer.id)
    clearSwipeVisual()
    setFrom(pages.length >= depth.current ? "end" : "start")
    depth.current = pages.length
    shown.current = top?.id
    // The new page is read from its title, and Tab starts in it.
    title.current?.focus({ preventScroll: true })
  }, [top?.id, pages.length, clearSwipeVisual])

  if (!top) return null
  const back = () => {
    if (parent) onBack(parent)
  }

  const settleBack = () => {
    const el = surface.current
    if (!el) return
    const duration = allowed ? moveMs("swipe-page") : 0
    if (!duration) return clearSwipeVisual()
    el.setAttribute("data-swiping", "settle")
    el.removeAttribute("data-armed")
    el.style.transform = "translate3d(0px, 0, 0)"
    if (settleTimer.current !== null) clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(clearSwipeVisual, duration)
  }
  const cancelSwipe = (target: HTMLElement, pointerId: number) => {
    const start = swipe.current
    if (!start || pointerId !== start.id) return
    swipe.current = null
    releaseSwipe(target, start.id)
    if (start.locked) settleBack()
  }

  return (
    <section
      data-slot="nav-pages"
      data-depth={pages.length}
      aria-labelledby={titleId}
      className={cn("relative flex h-full min-h-0 flex-col overflow-x-clip", parent && "touch-pan-y touch-pinch-zoom", className)}
      onKeyDown={(event) => {
        if (!parent || !event.altKey || event.defaultPrevented) return
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
          event.preventDefault()
          back()
        }
      }}
      onPointerDown={(event) => {
        if (!parent || (event.pointerType !== "touch" && event.pointerType !== "pen")) return
        const start = swipe.current
        if (start) {
          if (start.id !== event.pointerId) cancelSwipe(event.currentTarget, start.id)
          return
        }
        if (event.isPrimary === false || ownsSwipe(event.target)) return
        const box = event.currentTarget.getBoundingClientRect()
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        const fromEdge = rtl ? box.right - event.clientX : event.clientX - box.left
        if (fromEdge <= NAV_PAGES_SWIPE.edge) {
          clearSwipeVisual()
          const { currentTarget, pointerId } = event
          watchPinch(event, () => cancelSwipe(currentTarget, pointerId))
          swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastT: event.timeStamp, speed: 0, rtl, locked: false, armed: false }
        }
      }}
      onPointerMove={(event) => {
        const start = swipe.current
        if (!start || event.pointerId !== start.id) return
        const along = (event.clientX - start.x) * (start.rtl ? -1 : 1)
        const dy = Math.abs(event.clientY - start.y)
        const dt = event.timeStamp - start.lastT
        if (dt >= 4) {
          start.speed = ((event.clientX - start.lastX) * (start.rtl ? -1 : 1)) / dt
          start.lastX = event.clientX
          start.lastT = event.timeStamp
        }
        if (!start.locked) {
          if (Math.abs(along) < 8 && dy < 8) return
          if (dy > Math.abs(along) || along <= 0) {
            swipe.current = null
            return
          }
          start.locked = true
          captureSwipe(event.currentTarget, start.id)
          surface.current?.setAttribute("data-swiping", "drag")
        }
        const offset = Math.max(0, along)
        const el = surface.current
        if (el) {
          el.style.transform = `translate3d(${start.rtl ? -offset : offset}px, 0, 0)`
          const armed = offset >= NAV_PAGES_SWIPE.distance && dy < offset / 2
          if (armed !== start.armed) {
            start.armed = armed
            el.toggleAttribute("data-armed", armed)
            if (armed) interaction.emit({ kind: "detent", source: "pointer", tone: "detent", label: "nav-pages.back" })
          }
        }
      }}
      onPointerUp={(event) => {
        const start = swipe.current
        if (!start || event.pointerId !== start.id) return
        swipe.current = null
        releaseSwipe(event.currentTarget, start.id)
        const along = (event.clientX - start.x) * (start.rtl ? -1 : 1)
        const flick = along >= 32 && event.timeStamp - start.lastT <= 100 && start.speed >= NAV_PAGES_SWIPE.velocity
        const committed = start.locked && Math.abs(event.clientY - start.y) < along / 2 && (along >= NAV_PAGES_SWIPE.distance || flick)
        if (committed) {
          clearSwipeVisual()
          back()
        } else if (start.locked) {
          settleBack()
        }
      }}
      onPointerCancel={(event) => cancelSwipe(event.currentTarget, event.pointerId)}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) cancelSwipe(event.currentTarget, event.pointerId)
      }}
    >
      <div
        ref={surface}
        data-slot="nav-pages-surface"
        data-expand-origin={expandedOrigin ? "" : undefined}
        onTransitionEnd={(event) => {
          if (event.target === surface.current && event.propertyName === "transform" && surface.current?.getAttribute("data-swiping") === "settle") {
            clearSwipeVisual()
          }
        }}
        className="flex min-h-0 flex-1 flex-col bg-paper data-[swiping=drag]:shadow-lg data-[swiping=drag]:select-none data-[swiping=settle]:shadow-lg"
      >
        <header data-slot="nav-pages-head" className="flex shrink-0 flex-col gap-1 px-4 pt-2 pb-3">
          {/* The row of the way back keeps its height on the first page too, so the title never moves (R14). */}
          <div className="flex min-h-(--control-md) items-center gap-2 pointer-coarse:min-h-11">
            {parent ? (
              <Button variant="ghost" size="icon" data-slot="nav-pages-back" aria-label={words.navPages.back(parent.title)} onClick={back} className="-ms-2">
                <Icon name="back" />
              </Button>
            ) : null}
            <span className="min-w-0 flex-1" />
            {parent && contextualActions && actions ? <span data-contextual-actions="parent" className="flex items-center gap-2">{actions}</span> : actions}
          </div>
          {pages.length > 1 ? (
            <nav aria-label={words.navPages.trail} data-slot="nav-pages-trail">
              <ol className={cn("flex min-w-0 flex-wrap items-center gap-x-2 text-ink-mute", GROUP_LABEL)}>
                {pages.slice(0, -1).map((page, i) => (
                  <li key={page.id} className="flex min-w-0 items-center gap-x-2">
                    {i > 0 ? <span aria-hidden="true">/</span> : null}
                    <button type="button" onClick={() => onBack(page)} className={cn("touch-area min-w-0 truncate rounded-sm uppercase hover:text-ink active:text-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11", GROUP_LABEL, FOCUS_RING)}>
                      {page.title}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <Title ref={headingRef} id={titleId} tabIndex={-1} data-slot="nav-pages-title" className={cn("type-title text-balance text-ink", FOCUS_TARGET)}>
            {top.title}
          </Title>
        </header>
        {/* A new element for each page, so it comes in and its scroll starts at the top. */}
        <div key={top.id} data-slot="nav-pages-page" data-reveal={allowed && from && !expandedOrigin ? "page" : undefined} data-from={from} className={cn("relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-held px-4 pt-1 pb-4 scroll-py-1", parent && "touch-pan-y touch-pinch-zoom")}>
          {children}
        </div>
      </div>
    </section>
  )
}

export { NavPages }
