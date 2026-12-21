// Pages turned one at a time, up and down: the swipe itself is the way on (a feed of things looked at whole, one a
// screen: a video, a card to read, a step of a walk-through). The pages are a real scrolling list that stops on each
// page, so the finger, the wheel, the keyboard and a screen reader all turn them the way the system does. Three ways
// to turn, all the same one: swipe; the arrows, Page Up and Down, Home and End with the pages in focus; and the two
// buttons at the end side, which are always there and never move (R14), so nothing depends on a gesture. A page keeps
// their column free, so they never cover its words.
// Not the sideways swipe between the steps of one flow: that is `useSwipePages`, behind a `PillBar`.
// The app holds what the pages are and may hold which one is open (`index`); the pager keeps nothing else. A page is
// as tall as the pager, which is as tall as its place: give it one (`Page fit`, a `Column fill`).
// Turning with a button or a key glides only where motion is on; with it off the next page is simply there.
import * as React from "react"

import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { ArrowDown, ArrowUp } from "../internal/chrome-glyphs"
import { useWords } from "../words"
import { useMotionAllowed } from "../internal/motion"
import { Button } from "../primitives/button"

export type SwipePagerProps<T> = {
  /** The name of the pages, for screen readers («Clips»). */
  "aria-label": string
  /** The pages, in order. */
  items: readonly T[]
  /** What tells a page from the others. */
  getKey: (item: T) => string
  /** What a page shows; `current` is true for the page open. */
  renderPage: (item: T, state: { index: number; current: boolean }) => React.ReactNode
  /** The page open, from 0, when the app holds it. */
  index?: number | undefined
  /** The page open at first, when the app does not hold it (default 0). */
  defaultIndex?: number | undefined
  /** Another page is open: by a swipe, a key or a button. */
  onIndexChange?: ((index: number) => void) | undefined
  /** Turning with a button or a key glides (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  className?: string | undefined
}

/** Pages turned one at a time, up and down, by a swipe, a key or its two buttons. */
function SwipePager<T>({ "aria-label": label, items, getKey, renderPage, index: held, defaultIndex = 0, onIndexChange, animated, className }: SwipePagerProps<T>) {
  const words = useWords()
  const glide = useMotionAllowed(animated)
  const pages = React.useRef<HTMLDivElement>(null)
  const last = Math.max(0, items.length - 1)
  const clamp = (i: number) => Math.min(last, Math.max(0, i))
  const [own, setOwn] = React.useState(() => clamp(defaultIndex))
  const index = clamp(held ?? own)
  // Where a turn by button or key is going: until the scroll gets there, the pages it passes are not «open».
  const target = React.useRef<number | null>(null)

  const scrollTo = React.useCallback((i: number, smooth: boolean) => {
    const el = pages.current
    if (!el || typeof el.scrollTo !== "function") return
    const top = i * el.clientHeight
    // End followed by Home can cancel a glide before its first frame. A no-op emits no scroll event.
    target.current = smooth && top !== el.scrollTop ? i : null
    el.scrollTo({ top, behavior: target.current === null ? "instant" : "smooth" })
  }, [])

  const open = (next: number) => {
    const i = clamp(next)
    if (i === index) return
    if (held === undefined) setOwn(i)
    onIndexChange?.(i)
    scrollTo(i, glide)
  }

  // The page the app names, and the first one, are brought into view without a glide: nobody turned them.
  const placed = React.useRef(-1)
  React.useLayoutEffect(() => {
    const el = pages.current
    if (!el || placed.current === index) return
    const at = el.clientHeight > 0 ? Math.round(el.scrollTop / el.clientHeight) : index
    if ((target.current ?? at) !== index) scrollTo(index, false)
    placed.current = index
  }, [index, scrollTo])

  const syncPosition = (el: HTMLDivElement) => {
    if (el.clientHeight <= 0) return
    const at = clamp(Math.round(el.scrollTop / el.clientHeight))
    if (target.current !== null) {
      if (at === target.current) target.current = null
      return
    }
    if (at === index) return
    placed.current = at
    if (held === undefined) setOwn(at)
    onIndexChange?.(at)
  }

  const interrupt = (event: React.SyntheticEvent<HTMLDivElement>) => {
    if (target.current === null) return
    target.current = null
    syncPosition(event.currentTarget)
  }

  return (
    <section data-slot="swipe-pager" aria-roledescription={words.pager.roleDescription} aria-label={label} className={cn("relative h-full min-h-0", className)}>
      <div
        ref={pages}
        data-slot="swipe-pager-pages"
        tabIndex={0}
        className={cn("h-full snap-y snap-mandatory overflow-y-auto overscroll-held", FOCUS_RING_INSET)}
        onPointerDown={interrupt}
        onWheel={interrupt}
        onScroll={(event) => syncPosition(event.currentTarget)}
        onScrollEnd={interrupt}
        onKeyDown={(event) => {
          if (event.defaultPrevented || event.target !== event.currentTarget) return
          const next = event.key === "ArrowDown" || event.key === "PageDown" ? index + 1 : event.key === "ArrowUp" || event.key === "PageUp" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? last : null
          if (next === null) return
          event.preventDefault()
          open(next)
        }}
      >
        {/* Each page keeps the room of the button column free at its end side (the column, and its gap on either side),
            so the buttons never lie over what a page says, on a narrow frame too. */}
        {items.map((item, i) => (
          <div key={getKey(item)} role="group" aria-roledescription={words.pager.pageRoleDescription} aria-label={words.pager.page(i + 1, items.length)} data-slot="swipe-pager-page" data-current={i === index ? "" : undefined} className="h-full snap-start snap-always overflow-hidden pe-[calc(var(--control-md)_+_1rem)]">
            {renderPage(item, { index: i, current: i === index })}
          </div>
        ))}
      </div>
      <div data-slot="swipe-pager-buttons" className="absolute end-2 top-1/2 flex -translate-y-1/2 flex-col gap-2">
        <Button variant="secondary" size="icon" aria-label={words.pager.previous} disabled={index === 0} onClick={() => open(index - 1)} className="bg-popover shadow-sm">
          <ArrowUp />
        </Button>
        <Button variant="secondary" size="icon" aria-label={words.pager.next} disabled={index === last} onClick={() => open(index + 1)} className="bg-popover shadow-sm">
          <ArrowDown />
        </Button>
      </div>
    </section>
  )
}

export { SwipePager }
