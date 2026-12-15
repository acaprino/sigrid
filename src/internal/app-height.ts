// The height of what the person sees, whatever hosts the page: a browser tab with its bars showing or gone, a Custom
// Tab, an installed app, a web view, a window half-snapped, with the keyboard open or shut. `100vh` is the height with
// the browser's bars gone, so a page that fits it still scrolls; `100dvh` follows the bars in most hosts but not in
// all, and never the keyboard. `visualViewport` is what the browser itself says it shows: its height, taken back to
// layout pixels with its scale (a page pinched in would otherwise read shorter). Where there is no `visualViewport`,
// the window's height.
// `useAppHeight` writes it in px as `--app-height` on the root (theme.css: `100dvh` until a script writes it, and where
// none does), and again when the visible area changes (the bars sliding, the keyboard, a rotation, a window resized):
// many events in one frame are one write. `AppShell` runs it by itself. Any number of parts may run it: they share one
// listener, and the property goes when the last of them stops. On a server it does nothing.
import { useInsertionEffect } from 'react'

/** The custom property, on the root, that holds the height of what the person sees, in px. */
export const APP_HEIGHT_VAR = '--app-height'
/** The custom property, on the root, that holds the visual viewport's top pan offset (iOS keyboard pan), in px. */
export const APP_OFFSET_TOP_VAR = '--app-offset-top'

/** Minimum layout-px shrinkage below `window.innerHeight` that indicates a soft keyboard is covering part of the viewport. */
const KEYBOARD_MIN_SHRINK = 120

/** The height of what the person sees now, in layout px: `visualViewport`'s, or the window's where there is none. */
export function visibleHeight(): number {
  if (typeof window === 'undefined') return 0
  const view = window.visualViewport
  if (view && Number.isFinite(view.height) && view.height > 0) {
    const scale = Number.isFinite(view.scale) && view.scale > 0 ? view.scale : 1
    return view.height * scale
  }
  return window.innerHeight
}

let users = 0
let stop: (() => void) | null = null

function listen(): () => void {
  const root = document.documentElement
  const view = window.visualViewport
  let frame = 0
  let lastPx = -1
  // What the stylesheet and the page say until a script writes: no offset, no keyboard. Nothing is written for them.
  let lastOffset = 0
  let lastKeyboard = false
  const write = () => {
    frame = 0
    // Every reading first, then the writes: `visualViewport` and `innerHeight` make the browser lay the page out again
    // when something was written since, and a property written on the root is a change to every element under it.
    const raw = visibleHeight()
    const px = raw > 0 ? Math.round(raw) : 0
    const offsetTop = view && Number.isFinite(view.offsetTop) ? Math.max(0, Math.round(view.offsetTop)) : 0
    const keyboard = view !== null && view !== undefined && px > 0 && window.innerHeight - px >= KEYBOARD_MIN_SHRINK
    if (px > 0 && px !== lastPx) {
      lastPx = px
      root.style.setProperty(APP_HEIGHT_VAR, `${px}px`)
    }
    if (offsetTop !== lastOffset) {
      lastOffset = offsetTop
      root.style.setProperty(APP_OFFSET_TOP_VAR, `${offsetTop}px`)
    }
    if (keyboard !== lastKeyboard) {
      lastKeyboard = keyboard
      root.toggleAttribute('data-keyboard-open', keyboard)
    }
  }
  // A bar that slides fires a stream of events: one write a frame.
  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(write)
  }
  write()
  view?.addEventListener('resize', schedule)
  view?.addEventListener('scroll', schedule)
  window.addEventListener('resize', schedule)
  window.addEventListener('orientationchange', schedule)
  return () => {
    view?.removeEventListener('resize', schedule)
    view?.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('orientationchange', schedule)
    if (frame !== 0) window.cancelAnimationFrame(frame)
    root.style.removeProperty(APP_HEIGHT_VAR)
    root.style.removeProperty(APP_OFFSET_TOP_VAR)
    root.removeAttribute('data-keyboard-open')
  }
}

/** Keeps `--app-height` on the root as the height of what the person sees, while `on` (the default) holds. */
export function useAppHeight(on = true): void {
  // Before the layout effects of the parts (a toolbar measuring its tools, the frame its foot): the height is on the
  // root when they read the page, so the page is laid out once with it and not again after the first paint.
  useInsertionEffect(() => {
    if (!on || typeof window === 'undefined') return
    users += 1
    if (users === 1) stop = listen()
    return () => {
      users -= 1
      if (users === 0) {
        stop?.()
        stop = null
      }
    }
  }, [on])
}
