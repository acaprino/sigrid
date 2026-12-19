// A row that scrolls sideways by itself while something is dragged near its left or right edge.
import { useEffect, type RefObject } from 'react'

const EDGE = 48
const STEP = 24
/** The fastest a held card scrolls, at the very edge: 16px a frame at 60 frames a second. */
const FASTEST_PX_PER_MS = 0.96
const SLOWEST_PX_PER_MS = 0.12

/**
 * While the browser's own drag (a column taken by its heading, a file from outside) passes within 48px of the left or
 * right edge of the element, it scrolls horizontally: a row with many columns can be reached all the way to the end.
 */
export function useEdgeAutoScroll(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const over = (e: DragEvent) => {
      const box = el.getBoundingClientRect()
      if (e.clientX < box.left + EDGE) el.scrollLeft -= STEP
      else if (e.clientX > box.right - EDGE) el.scrollLeft += STEP
    }
    el.addEventListener('dragover', over)
    return () => el.removeEventListener('dragover', over)
  }, [ref])
}

/**
 * How fast a pointer at `at` scrolls what lies between `start` and `end`, in px a millisecond: negative towards the
 * start, 0 away from both edges, faster the nearer the pointer is to the edge. The edge is 48px deep, or a quarter of
 * a short box, so the middle of the box never scrolls.
 */
export function edgeScrollSpeed(at: number, start: number, end: number): number {
  const edge = Math.min(EDGE, (end - start) / 4)
  if (!(edge > 0)) return 0
  const depth = at < start + edge ? (at - (start + edge)) / edge : at > end - edge ? (at - (end - edge)) / edge : 0
  if (depth === 0) return 0
  return Math.sign(depth) * (SLOWEST_PX_PER_MS + (FASTEST_PX_PER_MS - SLOWEST_PX_PER_MS) * Math.min(1, Math.abs(depth)))
}

/**
 * Scrolls on every frame while the pointer holds a card near an edge: the row sideways near its left or right edge,
 * and the list `list` names (the one under the pointer) up or down near its top or bottom. The browser sends no event
 * for a pointer that stays still, so they move by the frame, as far as the time since the last one asks: the same
 * speed on a 60Hz and on a 144Hz screen. It is not an animation: it follows the hand, with motion on or off.
 * `pointer` says where the pointer is now, or null to wait. Returns what stops it.
 */
export function followEdges(
  row: HTMLElement,
  pointer: () => { x: number; y: number } | null,
  list: (at: { x: number; y: number }) => HTMLElement | null,
): () => void {
  const view = row.ownerDocument.defaultView
  if (!view?.requestAnimationFrame) return () => {}
  let frame = 0
  let last = 0
  // A browser scrolls by whole pixels: what a frame leaves over is kept for the next one, or a slow scroll never starts.
  let across = 0
  let along = 0
  const tick = (now: number) => {
    const at = pointer()
    // A frame after a pause (a hidden tab) counts as two frames at most, so nothing jumps.
    const time = last === 0 ? 0 : Math.min(now - last, 32)
    last = now
    if (at && time > 0) {
      const box = row.getBoundingClientRect()
      const sideways = at.y >= box.top && at.y <= box.bottom ? edgeScrollSpeed(at.x, box.left, box.right) : 0
      across = sideways === 0 ? 0 : across + sideways * time
      if (Math.trunc(across) !== 0) {
        row.scrollLeft += Math.trunc(across)
        across -= Math.trunc(across)
      }
      const lane = list(at)
      const inner = lane?.getBoundingClientRect()
      const down = inner ? edgeScrollSpeed(at.y, inner.top, inner.bottom) : 0
      along = down === 0 ? 0 : along + down * time
      if (lane && Math.trunc(along) !== 0) {
        lane.scrollTop += Math.trunc(along)
        along -= Math.trunc(along)
      }
    }
    frame = view.requestAnimationFrame(tick)
  }
  frame = view.requestAnimationFrame(tick)
  return () => view.cancelAnimationFrame(frame)
}
