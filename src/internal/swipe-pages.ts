// Moving between a few pages of one flow with a sideways swipe: the hook behind the pages of a `PillBar`. It draws
// nothing; the app gives it the element of the page and the area a finger swipes on.
import { useLayoutEffect, useRef, type CSSProperties, type RefObject, type TouchEvent } from 'react'
import { moveMs, moves, useMotionAllowed } from './motion'
import { MOTION_RESIST, MOTION_TRAVEL, rubberBand } from './motion-registry'

/** What a finger that starts here keeps for itself: a strip that scrolls sideways, a row that swipes, a field. */
const OWN_GESTURE = '[data-scroll-x], [data-scroll-shade="x"], [data-slot="item-row-swipe"], [data-swipe-own], textarea, input, select, [contenteditable="true"]'
/** How far the finger moves before the gesture is read as sideways or as the page's own scroll. */
const SLOP = 10
/** A page with no neighbour on that side gives a little and comes back: the registry's resistance at the end of a path. */
const RESISTANCE = MOTION_RESIST.edge
/** How far the next page comes in from, once the finger is up. */
const ENTER_FROM = MOTION_TRAVEL.swipe

export type SwipePagesOptions<Id extends string> = {
  /** The pages in their order (the steps of a `PillBar`). */
  ids: readonly Id[]
  /** The open page, or a value that is none of them (a page outside the flow): then nothing swipes. */
  value: string
  onValueChange: (id: Id) => void
  /**
   * The page settles and the next one glides in (off by default, never with prefers-reduced-motion); off, both happen
   * at once. The page follows the finger either way: that is the gesture, not an animation.
   */
  animated?: boolean | undefined
  /** No swipe for now (a wide window, a page that is not one of the flow's). */
  disabled?: boolean | undefined
}

export type SwipePages = {
  /** The `ref` of the element that holds the open page: it is what moves. */
  page: RefObject<HTMLDivElement | null>
  /**
   * Spread on the element a finger swipes on (the page's scrolling region, as large as the screen): its touch handlers,
   * and `touch-action: pan-y` so a sideways finger is the swipe and never the browser's own pan. Empty when nothing swipes.
   * Pass it as well to the bar that names the pages (`PillBar swipe`, `BottomTabs swipe`): a swipe across the bar moves
   * the page the same way, and the bar stays where it is.
   */
  area: {
    onTouchStart?: (e: TouchEvent<HTMLElement>) => void
    onTouchMove?: (e: TouchEvent<HTMLElement>) => void
    onTouchEnd?: (e: TouchEvent<HTMLElement>) => void
    onTouchCancel?: () => void
    style?: CSSProperties
  }
}

/**
 * A sideways swipe on the page moves to the page beside it, and the page follows the finger from the first sideways
 * pixel (a page that jumps when the finger lifts feels stiff). Let go past a quarter of the width, or flicked, it is
 * the next page, which glides in from that side; let go before, it comes back; a side with no page only gives a
 * little. A page chosen another way (a press on the bar) glides in from its side too. Only `transform` and `opacity`
 * move, written on the element and taken off at rest, so what is `fixed` or `sticky` inside the page is laid out as
 * always. A finger that starts on a strip that scrolls sideways (`data-scroll-x`), on a row that swipes, in a field or
 * on anything marked `data-swipe-own` keeps its gesture: the page does not move.
 */
export function useSwipePages<Id extends string>({ ids, value, onValueChange, animated, disabled = false }: SwipePagesOptions<Id>): SwipePages {
  const page = useRef<HTMLDivElement | null>(null)
  const gesture = useRef<{ x: number; y: number; at: number; sideways: boolean | null; dx: number } | null>(null)
  const index = disabled ? -1 : ids.findIndex((id) => id === value)
  const before = useRef(index)
  const glide = useMotionAllowed(animated ?? false)

  // The page that opens comes in from its side: from the end when it is later in the flow, from the start when earlier.
  useLayoutEffect(() => {
    const from = before.current
    before.current = index
    const el = page.current
    if (!el || from === index) return
    // What a swipe left on the page (it stays under the finger until the next page is drawn) goes with the old page.
    el.style.transition = ''
    el.style.transform = ''
    if (!glide || !moves('swipe-page') || from < 0 || index < 0) return
    el.style.transition = 'none'
    el.style.transform = `translate3d(${index > from ? ENTER_FROM : -ENTER_FROM}px,0,0)`
    el.style.opacity = '0'
    const frame = requestAnimationFrame(() => {
      el.style.transition = 'transform var(--motion-t-nav-page) var(--motion-ease-enter), opacity var(--motion-t-nav-page) var(--motion-ease-enter)'
      el.style.transform = ''
      el.style.opacity = ''
    })
    const done = setTimeout(() => {
      el.style.transition = ''
    }, moveMs('nav-page') + 80)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(done)
      el.style.transition = ''
      el.style.transform = ''
      el.style.opacity = ''
    }
  }, [index, glide])

  if (index < 0) return { page, area: {} }

  const rest = (moving: boolean) => {
    const el = page.current
    if (!el) return
    // What the finger let go of settles on the calm spring: it goes on from where it was left, without a jolt.
    el.style.transition = moving && moves('swipe-page') ? 'transform var(--motion-t-swipe-page) var(--motion-spring)' : ''
    el.style.transform = ''
    if (moving)
      setTimeout(() => {
        if (gesture.current === null) el.style.transition = ''
      }, moveMs('swipe-page') + 80)
  }
  const neighbour = (dx: number): Id | undefined => {
    const rtl = page.current ? getComputedStyle(page.current).direction === 'rtl' : false
    const step = (rtl ? dx > 0 : dx < 0) ? 1 : -1
    return ids[index + step]
  }

  return {
    page,
    area: {
      style: { touchAction: 'pan-y' },
      onTouchStart: (e) => {
        gesture.current = null
        if (e.touches.length !== 1) return
        const target = e.target instanceof Element ? e.target : null
        if (target?.closest(OWN_GESTURE)) return
        const touch = e.touches[0]!
        gesture.current = { x: touch.clientX, y: touch.clientY, at: e.timeStamp, sideways: null, dx: 0 }
      },
      onTouchMove: (e) => {
        const g = gesture.current
        const touch = e.touches[0]
        if (!g || !touch) return
        const dx = touch.clientX - g.x
        const dy = touch.clientY - g.y
        if (g.sideways === null) {
          if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return
          g.sideways = Math.abs(dx) > Math.abs(dy)
          // The page's own scroll: the gesture is no longer ours.
          if (!g.sideways) {
            gesture.current = null
            return
          }
        }
        g.dx = neighbour(dx) ? dx : rubberBand(dx, 0, Number.POSITIVE_INFINITY, RESISTANCE)
        const el = page.current
        if (!el) return
        el.style.transition = 'none'
        el.style.transform = `translate3d(${Math.round(g.dx)}px,0,0)`
      },
      onTouchEnd: (e) => {
        const g = gesture.current
        gesture.current = null
        if (!g || !g.sideways) return
        const el = page.current
        const width = el?.offsetWidth || 360
        const speed = Math.abs(g.dx) / Math.max(1, e.timeStamp - g.at)
        const next = neighbour(g.dx)
        if (next !== undefined && (Math.abs(g.dx) > width / 4 || (speed > 0.5 && Math.abs(g.dx) > 32))) {
          // The page stays where the finger left it until the next one is drawn (the effect above takes it from there):
          // put back first, it would be seen at rest for a frame. If the app does not change the page, it comes back.
          onValueChange(next)
          setTimeout(() => {
            if (gesture.current === null && el && el.style.transform !== '' && el.style.transition === 'none') rest(glide)
          }, 400)
        } else rest(glide)
      },
      onTouchCancel: () => {
        if (gesture.current?.sideways) rest(glide)
        gesture.current = null
      },
    },
  }
}
