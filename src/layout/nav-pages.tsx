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

import { cn } from "../lib/utils"
import { GROUP_LABEL } from "../lib/rows"
import { FOCUS_RING } from "../lib/focus"
import { Icon } from "../icons"
import { useWords } from "../words"
import { Button } from "../primitives/button"

/** A page of the stack: what tells it from the others, and its title. */
export type NavPage = {
  id: string
  /** The title of the page: shown at its head, and in the name of the way back to it. */
  title: string
}

export type NavPagesProps = {
  /** The pages open, the first at the bottom of the stack; the last is the one shown. */
  pages: readonly NavPage[]
  /** Asked to go back to this page: the app takes off the pages above it. */
  onBack: (to: NavPage) => void
  /** The page shown. */
  children?: React.ReactNode
  /** What the page shown offers, at the end of the head (a button or two, never the way back). */
  actions?: React.ReactNode
  className?: string | undefined
}

/** How near the start edge a swipe back begins, and how far it travels before it counts, in px. */
export const NAV_PAGES_SWIPE = { edge: 24, distance: 72 } as const

/** A stack of pages: go a level deeper, then step back. */
function NavPages({ pages, onBack, children, actions, className }: NavPagesProps) {
  const words = useWords()
  const titleId = React.useId()
  const title = React.useRef<HTMLHeadingElement>(null)
  const top = pages[pages.length - 1]
  const parent = pages.length > 1 ? pages[pages.length - 2] : undefined
  // Which way the page came: deeper (from the end) or back (from the start). The first page comes from nowhere.
  const depth = React.useRef(pages.length)
  const shown = React.useRef(top?.id)
  const [from, setFrom] = React.useState<"start" | "end" | undefined>(undefined)
  React.useLayoutEffect(() => {
    if (shown.current === top?.id) return
    setFrom(pages.length >= depth.current ? "end" : "start")
    depth.current = pages.length
    shown.current = top?.id
    // The new page is read from its title, and Tab starts in it.
    title.current?.focus({ preventScroll: true })
  }, [top?.id, pages.length])
  const swipe = React.useRef<{ x: number; y: number } | null>(null)
  if (!top) return null
  const back = () => {
    if (parent) onBack(parent)
  }
  return (
    <section
      data-slot="nav-pages"
      data-depth={pages.length}
      aria-labelledby={titleId}
      className={cn("flex h-full min-h-0 touch-pan-y flex-col", className)}
      onKeyDown={(event) => {
        if (!parent || !event.altKey || event.defaultPrevented) return
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
          event.preventDefault()
          back()
        }
      }}
      onPointerDown={(event) => {
        swipe.current = null
        if (!parent || event.pointerType !== "touch") return
        const box = event.currentTarget.getBoundingClientRect()
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        const fromEdge = rtl ? box.right - event.clientX : event.clientX - box.left
        if (fromEdge <= NAV_PAGES_SWIPE.edge) swipe.current = { x: event.clientX, y: event.clientY }
      }}
      onPointerUp={(event) => {
        const start = swipe.current
        swipe.current = null
        if (!start) return
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        const along = (event.clientX - start.x) * (rtl ? -1 : 1)
        if (along >= NAV_PAGES_SWIPE.distance && Math.abs(event.clientY - start.y) < along / 2) back()
      }}
      onPointerCancel={() => {
        swipe.current = null
      }}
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
          {actions}
        </div>
        {pages.length > 1 ? (
          <nav aria-label={words.navPages.trail} data-slot="nav-pages-trail">
            <ol className={cn("flex min-w-0 flex-wrap items-center gap-x-1.5 text-ink-mute", GROUP_LABEL)}>
              {pages.slice(0, -1).map((page, i) => (
                <li key={page.id} className="flex min-w-0 items-center gap-x-1.5">
                  {i > 0 ? <span aria-hidden="true">/</span> : null}
                  <button type="button" onClick={() => onBack(page)} className={cn("touch-area min-w-0 truncate rounded-sm uppercase hover:text-ink", GROUP_LABEL, FOCUS_RING)}>
                    {page.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
        <h1 ref={title} id={titleId} tabIndex={-1} data-slot="nav-pages-title" className="text-2xl font-heading text-balance text-ink outline-none">
          {top.title}
        </h1>
      </header>
      {/* A new element for each page, so it comes in (theme.css, `data-reveal="fade"`) and its scroll starts at the top. */}
      <div key={top.id} data-slot="nav-pages-page" data-reveal={from ? "fade" : undefined} data-from={from} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">
        {children}
      </div>
    </section>
  )
}

export { NavPages }
