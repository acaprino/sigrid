// The slide of a frame's work area when its sidebar shrinks to its rail or widens again (`AppShell`, `Sidebar`).
// The sidebar takes its new width at once and the page beside it is laid out once: easing the width instead had the
// browser lay out and paint the whole page at each frame of the movement (maintainers/performance.md). What moves is
// drawn by the compositor: the work area starts where it was and slides to its new place. While it does, the sidebar's
// own surface fills the room a sidebar that shrank leaves, and the sheet beside one that widened reaches the frame's
// edge (theme/motion.css: `data-sidebar-slide`, `--sidebar-slide-room`).
import { motionCurve, moveMs } from "./motion"

/** A slide under way. */
export type SidebarSlide = {
  /** Ends the slide where it is. Returns how far, in px along x, the work area still was from its place. */
  readonly stop: () => number
}

const SLIDING = "data-sidebar-slide"
const ROOM = "--sidebar-slide-room"

/**
 * Slides `work` to the place the layout already gave it, beside a `sidebar` that just got `shrank` px narrower (wider,
 * if negative). `carried` is what a slide stopped a moment ago had left to travel. Call it with the new layout read
 * (it reads two boxes, then writes). Null where nothing moves: the movement is off, or there is no distance.
 */
export function slideBesideSidebar(work: HTMLElement, sidebar: HTMLElement, shrank: number, carried: number, done: () => void): SidebarSlide | null {
  const duration = moveMs("sidebar")
  if (duration === 0 || typeof work.animate !== "function") return null
  // The work area follows the sidebar: on its right, or on its left where the page is written from the right.
  const after = work.getBoundingClientRect().left >= sidebar.getBoundingClientRect().left ? 1 : -1
  const shift = shrank * after + carried
  if (Math.abs(shift) < 1) return null
  // Away from the sidebar, a strip of the sidebar's surface fills the room between them; over it, the room is at the
  // work area's far edge.
  const away = shift * after > 0
  const filled = away ? sidebar : work
  filled.style.setProperty(ROOM, `${Math.round(away ? shift * after : -shift)}px`)
  filled.setAttribute(SLIDING, "")
  const animation = work.animate({ translate: [`${shift}px 0px`, "0px 0px"] }, { duration, easing: `cubic-bezier(${motionCurve("move").join(",")})` })
  let over = false
  const end = () => {
    if (over) return
    over = true
    filled.style.removeProperty(ROOM)
    filled.removeAttribute(SLIDING)
    done()
  }
  animation.onfinish = end
  animation.oncancel = end
  return {
    stop: () => {
      // The effect's own easing is in its progress: what is left of the way, with no question to the style engine.
      const left = over ? 0 : shift * (1 - (animation.effect?.getComputedTiming().progress ?? 1))
      animation.cancel()
      end()
      return left
    },
  }
}
