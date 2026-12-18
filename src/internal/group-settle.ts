// The magnet of a list's groups (`ItemGroup settle`): where a touch scroll comes to rest near the start of a group it
// settles on it, so the top of the list is a whole heading; far from one, and at either end of the list, it rests
// where the finger left it. One
// listener per scroller, shared by its groups. The browser's own `scroll-snap-type: proximity` is not used: Chromium
// pulls from a third of the box away, which catches nearly every rest in a list of short groups.
import { COARSE } from "./media"

/** How near the start of a group (px) a resting scroll settles on it: about half a row. */
export const SETTLE_RANGE = 24

/** The toolkit's own scrollers a list can be in. */
const SCROLLERS = '[data-slot="app-shell-content"], [data-slot="page-body"], [data-slot="scroll-area"]'
/** Without `scrollend`, how long (ms) a scroll must be still to count as at rest. */
const REST_AFTER = 140

type Box = { groups: Map<HTMLElement, boolean>; stop: () => void }
const boxes = new WeakMap<HTMLElement, Box>()

function listen(scroller: HTMLElement): Box {
  const groups = new Map<HTMLElement, boolean>()
  const abort = new AbortController()
  const options = { signal: abort.signal, passive: true }
  const view = scroller.ownerDocument.defaultView
  let held = false
  let timer = 0
  const rest = () => {
    if (held || !view?.matchMedia(COARSE).matches) return
    const top = scroller.getBoundingClientRect().top
    const room = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop
    // At either end the list stays where it is: what is above the first group, and the last row, stay in sight.
    if (room < 1 || scroller.scrollTop < 1) return
    for (const [group, smooth] of groups) {
      const by = Math.round(group.getBoundingClientRect().top - top)
      if (by === 0 || Math.abs(by) > SETTLE_RANGE || by > room) continue
      scroller.scrollTo({ top: scroller.scrollTop + by, behavior: smooth ? "smooth" : "instant" })
      return
    }
  }
  if (view && "onscrollend" in view) {
    scroller.addEventListener("scrollend", rest, options)
  } else {
    // An engine without `scrollend`: the scroll is at rest when it has been still with no finger on it.
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(rest, REST_AFTER) as unknown as number
    }
    const lift = () => {
      held = false
      wait()
    }
    scroller.addEventListener("scroll", wait, options)
    scroller.addEventListener("touchstart", () => { held = true }, options)
    scroller.addEventListener("touchend", lift, options)
    scroller.addEventListener("touchcancel", lift, options)
  }
  return {
    groups,
    stop: () => {
      clearTimeout(timer)
      abort.abort()
    },
  }
}

/** Makes the scroller of `group` settle on its start. `smooth`: glide there, or jump with motion off. Returns the undo. */
export function settleGroup(group: HTMLElement, smooth: boolean): (() => void) | undefined {
  const scroller = group.closest<HTMLElement>(SCROLLERS)
  if (!scroller) return undefined
  let box = boxes.get(scroller)
  if (!box) {
    box = listen(scroller)
    boxes.set(scroller, box)
  }
  const { groups, stop } = box
  groups.set(group, smooth)
  return () => {
    groups.delete(group)
    if (groups.size > 0) return
    stop()
    boxes.delete(scroller)
  }
}
