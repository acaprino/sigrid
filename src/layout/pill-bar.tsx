// A floating row of pills at the foot of a narrow screen: two to four steps of one flow, with a solid pill under the
// open step (sliding on the toolkit's spring when motion is on) and an optional round trailing action (such as a More
// menu). Each item holds an icon, a short word and an optional rolling count; when space gets tight the items stack
// their icon over the label inside the same pill height so icons stay visible and labels do not truncate.
import * as React from "react"

import { visibleHeight } from "../internal/app-height"
import { ShellBottomBarContext, ShellScrollContext } from "../internal/frame"
import { useMotion } from "../internal/motion"
import { BOTTOM_BAR_ROOM_VAR } from "../internal/overlay"
import { useNoticePortalContainer } from "../internal/portal-container"
import type { SwipePages } from "../internal/swipe-pages"
import { FOCUS_RING } from "../lib/focus"
import { cn } from "../lib/utils"
import { Count } from "../primitives/count"

export type PillBarItem = {
  value: string
  /** Short name of the step. */
  label: React.ReactNode
  /** An icon before the label. */
  icon?: React.ReactNode
  /** How many items wait in this step; nothing is drawn at zero. */
  count?: number | undefined
}

export type PillBarAction = {
  /** Accessible name of the trailing button (e.g. «More»). */
  label: string
  /** The icon shown inside the round button. */
  icon: React.ReactNode
  /** True when the page open is reached through this button: lights it with the selection tint. */
  active?: boolean | undefined
  /** Type of popup opened by the button, when it opens one. */
  hasPopup?: React.AriaAttributes["aria-haspopup"]
  onClick: () => void
}

export type PillBarProps = {
  /** Name of the navigation bar for screen readers. */
  "aria-label": string
  /** The steps, in order. */
  items: readonly PillBarItem[]
  /** The open step (or a value outside `items` when viewing a page reached via `action`). */
  value: string
  onValueChange: (value: string) => void
  /** Called when the user taps the step that is already active. Inside an `AppShell`, the active view also scrolls back to top. */
  onReselect?: ((value: string) => void) | undefined
  /** Scroll the active `AppShell` view to top when tapping the active step. Default `true`. */
  scrollTopOnReselect?: boolean | undefined
  /** Optional round icon-only button at the end of the floating row (for secondary destinations or layout choices). */
  action?: PillBarAction | undefined
  /** The solid pill slides to the chosen step on the toolkit's spring (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /**
   * The sideways swipe of the pages these steps open (`useSwipePages(…).area`, the same one spread on the page): a
   * finger that swipes across the pills turns the page as it does on the page itself, the bar stays put, a tap stays a tap.
   */
  swipe?: SwipePages["area"] | undefined
  className?: string | undefined
}

/** Floating pill navigator at the foot of a phone screen. */
function PillBar({ "aria-label": label, items, value, onValueChange, onReselect, scrollTopOnReselect = true, action, animated, swipe, className }: PillBarProps) {
  const motion = useMotion(animated)
  const scrollTop = React.useContext(ShellScrollContext)
  const inBottomBar = React.useContext(ShellBottomBarContext)
  const noticeContainer = useNoticePortalContainer()
  const navRef = React.useRef<HTMLElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const id = React.useId()

  // Standalone PillBar floats fixed at the foot: publish its height to `--bottom-bar-room` so Toasts sit above it.
  React.useLayoutEffect(() => {
    const nav = navRef.current
    if (inBottomBar || !nav || typeof ResizeObserver === "undefined") return
    const doc = nav.ownerDocument
    const view = doc.defaultView
    let wroteOn: HTMLElement | null = null
    const clear = () => {
      if (!wroteOn) return
      wroteOn.style.removeProperty(BOTTOM_BAR_ROOM_VAR)
      wroteOn = null
    }
    const read = () => {
      const rect = nav.getBoundingClientRect()
      const winHeight = view && view !== window ? (view.visualViewport?.height ?? view.innerHeight) : visibleHeight()
      const atViewportFoot = Math.abs(rect.bottom - winHeight) <= 2 && Math.abs(rect.width - (view?.innerWidth ?? 0)) <= 2
      const hosted = noticeContainer !== undefined && noticeContainer.isConnected && Math.abs(rect.bottom - noticeContainer.getBoundingClientRect().bottom) <= 2
      const target = hosted ? noticeContainer : atViewportFoot ? doc.documentElement : null
      const room = target ? Math.round(rect.height) : 0
      if (target && room > 0) {
        if (wroteOn && wroteOn !== target) clear()
        target.style.setProperty(BOTTOM_BAR_ROOM_VAR, `${room}px`)
        wroteOn = target
      } else {
        clear()
      }
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(nav)
    if (noticeContainer) observer.observe(noticeContainer)
    return () => {
      observer.disconnect()
      clear()
    }
  }, [inBottomBar, noticeContainer])

  React.useLayoutEffect(() => {
    const nav = navRef.current
    const track = trackRef.current
    if (!nav || !track || typeof ResizeObserver === "undefined") return
    let frame = 0
    const measure = () => {
      frame = 0
      if (track.clientWidth === 0) return
      // Test inline layout first; switch to icon-over-label stacking before any label truncates.
      nav.removeAttribute("data-stacked")
      let tight = track.scrollWidth > track.clientWidth + 0.5
      if (!tight) {
        for (const text of track.querySelectorAll<HTMLElement>('[data-slot="pill-bar-label"]')) {
          if (text.scrollWidth > text.clientWidth + 0.5) {
            tight = true
            break
          }
        }
      }
      nav.toggleAttribute("data-stacked", tight)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(nav)
    observer.observe(track)
    const mutations = new MutationObserver(schedule)
    mutations.observe(track, { childList: true, subtree: true, characterData: true })
    measure()
    document.fonts?.ready.then(schedule).catch(() => {})
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mutations.disconnect()
    }
  }, [])

  return (
    <nav ref={navRef} aria-label={label} data-slot="pill-bar" data-in-shell={inBottomBar || undefined} className={cn("pointer-events-none", inBottomBar ? "w-full" : "fixed inset-x-0 bottom-0 z-30", className)}>
      <div ref={trackRef} data-slot="pill-bar-track" {...swipe} className="pointer-events-auto flex items-center gap-1 rounded-full bg-popover p-1 shadow-lg">
        {items.map((item) => {
          const active = item.value === value
          return (
            <button
              key={item.value}
              type="button"
              data-slot="pill-bar-item"
              aria-current={active ? "page" : undefined}
              onClick={() => {
                if (active) {
                  if (onReselect) onReselect(item.value)
                  else onValueChange(item.value)
                  if (scrollTopOnReselect) scrollTop?.()
                  return
                }
                onValueChange(item.value)
              }}
              className={cn(
                "relative isolate flex h-12 min-w-0 flex-auto items-center justify-center gap-1 rounded-full px-1.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-4 [&_svg]:shrink-0",
                FOCUS_RING,
                active ? "text-primary-foreground" : "text-ink-soft hover:text-ink active:bg-ink/8 active:text-ink",
              )}
            >
              {active && motion ? <motion.Highlight id={id} className="absolute inset-0 -z-10 rounded-full bg-primary" /> : null}
              {item.icon}
              <span data-slot="pill-bar-text" className="inline-flex max-w-full min-w-0 items-center justify-center gap-1">
                <span data-slot="pill-bar-label" className="truncate" title={typeof item.label === "string" ? item.label : undefined}>{item.label}</span>
                {item.count ? (
                  <Count value={item.count} rolling animated={animated} className={cn("text-xs font-medium", active ? "text-primary-foreground" : "text-ink-mute")} />
                ) : null}
              </span>
            </button>
          )
        })}
        {action ? (
          <button
            type="button"
            data-slot="pill-bar-action"
            aria-label={action.label}
            aria-haspopup={action.hasPopup}
            aria-current={action.active ? "page" : undefined}
            onClick={action.onClick}
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-full [&_svg]:size-4 [&_svg]:shrink-0",
              FOCUS_RING,
              action.active ? "bg-selected text-selected-ink active:bg-selected" : "text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/10 active:text-ink",
            )}
          >
            {action.icon}
          </button>
        ) : null}
      </div>
    </nav>
  )
}

export { PillBar }
