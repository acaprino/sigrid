// Moving between a few pages of one flow with a sideways swipe: the hook behind the pages of a `PillBar`. It draws
// nothing; the app gives it the element of the page and the area a finger swipes on.
import { useLayoutEffect, useRef, type CSSProperties, type RefObject, type TouchEvent } from 'react'
import { moves, useMotion } from './motion'
import { MOTION_RESIST, MOTION_TRAVEL, rubberBand } from './motion-registry'

/** What a finger that starts here keeps for itself: a strip that scrolls sideways, a row that swipes, a field. */
const OWN_GESTURE = '[data-scroll-x], [data-scroll-shade="x"], [data-slot="item-row-swipe"], [data-swipe-own], textarea, input, select, [role="slider"], [contenteditable="true"]'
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
   * and `touch-action: pan-y pinch-zoom` so a sideways finger swipes while scrolling and zoom stay available. Empty when nothing swipes.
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
  const gesture = useRef<{ id: number; x: number; y: number; at: number; sideways: boolean | null; dx: number; watch: AbortController } | null>(null)
  const index = disabled ? -1 : ids.findIndex((id) => id === value)
  const before = useRef(index)
  // What stops the page's movement (coming in, settling back): a finger that takes the page has it at once.
  const moving = useRef<() => void>(() => {})
  const motion = useMotion(animated ?? false)

  const clearGesture = () => {
    gesture.current?.watch.abort()
    gesture.current = null
  }
  useLayoutEffect(() => clearGesture, [index])

  // The page that opens comes in from its side: from the end when it is later in the flow, from the start when earlier.
  useLayoutEffect(() => {
    const from = before.current
    before.current = index
    const el = page.current
    if (!el || from === index) return
    // What a swipe left on the page (it stays under the finger until the next page is drawn) goes with the old page.
    moving.current()
    el.style.transform = ''
    if (!motion || !moves('swipe-page') || from < 0 || index < 0) return
    moving.current = motion.enterPage(el, index > from ? ENTER_FROM : -ENTER_FROM)
    return moving.current
  }, [index, motion])

  if (index < 0) return { page, area: {} }

  const rest = () => {
    const el = page.current
    if (!el) return
    // What the finger let go of settles on the calm spring (the chunk's `settle`), or at once without it.
    moving.current()
    if (motion) moving.current = motion.settle(el)
    else el.style.transform = ''
  }
  const cancel = () => {
    if (gesture.current?.sideways) rest()
    clearGesture()
  }
  const neighbour = (dx: number): Id | undefined => {
    const rtl = page.current ? getComputedStyle(page.current).direction === 'rtl' : false
    const step = (rtl ? dx > 0 : dx < 0) ? 1 : -1
    return ids[index + step]
  }

  return {
    page,
    area: {
      style: { touchAction: 'pan-y pinch-zoom' },
      onTouchStart: (e) => {
        cancel()
        if (e.touches.length !== 1) return
        const target = e.target instanceof Element ? e.target : null
        if (target?.closest(OWN_GESTURE)) return
        const touch = e.touches[0]!
        // A second finger can land outside both the page and the bar.
        const watch = new AbortController()
        e.currentTarget.ownerDocument.addEventListener('touchstart', cancel, { capture: true, passive: true, signal: watch.signal })
        gesture.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY, at: e.timeStamp, sideways: null, dx: 0, watch }
      },
      onTouchMove: (e) => {
        const g = gesture.current
        const touch = e.touches[0]
        if (!g) return
        if (e.touches.length !== 1 || touch?.identifier !== g.id) return cancel()
        const dx = touch.clientX - g.x
        const dy = touch.clientY - g.y
        if (g.sideways === null) {
          if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return
          g.sideways = Math.abs(dx) > Math.abs(dy)
          // The page's own scroll: the gesture is no longer ours.
          if (!g.sideways) return clearGesture()
        }
        g.dx = neighbour(dx) ? dx : rubberBand(dx, 0, Number.POSITIVE_INFINITY, RESISTANCE)
        const el = page.current
        if (!el) return
        moving.current()
        el.style.transform = `translate3d(${Math.round(g.dx)}px,0,0)`
      },
      onTouchEnd: (e) => {
        const g = gesture.current
        if (!g) return
        if (e.touches.length || e.changedTouches[0]?.identifier !== g.id) return cancel()
        clearGesture()
        if (!g.sideways) return
        const el = page.current
        const width = el?.offsetWidth || 360
        const speed = Math.abs(g.dx) / Math.max(1, e.timeStamp - g.at)
        const next = neighbour(g.dx)
        if (next !== undefined && (Math.abs(g.dx) > width / 4 || (speed > 0.5 && Math.abs(g.dx) > 32))) {
          // The page stays where the finger left it until the next one is drawn (the effect above takes it from there):
          // put back first, it would be seen at rest for a frame. If the app does not change the page, it comes back.
          onValueChange(next)
          setTimeout(() => {
            if (gesture.current === null && el && el.style.transform !== '') rest()
          }, 400)
        } else rest()
      },
      onTouchCancel: cancel,
    },
  }
}
