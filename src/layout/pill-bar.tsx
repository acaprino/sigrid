// A floating row of pills at the foot of a narrow screen: two to four steps of one flow, with a solid pill under the
// open step (sliding on the toolkit's spring when motion is on), an optional round trailing action (such as a More
// menu) and an optional detached round primary action button beside the track (tap for the primary action; optional
// long-press or context-menu to reveal 2–5 secondary pill actions directly above it). Each item holds an icon, a short
// word and an optional rolling count; when space gets tight the items stack their icon over the label inside the same
// pill height so icons stay visible and labels do not truncate.
import * as React from "react"

import { Icon } from "../icons"
import { visibleHeight } from "../internal/app-height"
import { ShellBottomBarContext, ShellScrollContext } from "../internal/frame"
import { useMotion } from "../internal/motion"
import { BACKDROP, BOTTOM_BAR_ROOM_VAR, inToasts } from "../internal/overlay"
import { useNoticePortalContainer } from "../internal/portal-container"
import { trackPrimary } from "../internal/primary-actions"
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

/** One secondary action revealed above the detached round primary button on long-press. */
export type PillBarMenuItem = {
  readonly id: string
  /** Short visible label («Write task», «New note», «Photo or file»). */
  readonly label: string
  /** Optional leading icon beside the label. */
  readonly icon?: React.ReactNode
  /** Called when the user chooses this action (closes the menu automatically). */
  readonly onSelect: () => void
  readonly disabled?: boolean | undefined
  readonly tone?: "default" | "destructive" | undefined
}

/** Detached round primary action button placed beside the floating pill track (e.g. voice capture or quick add). */
export type PillBarPrimaryAction = {
  /** Accessible name of the round primary button at rest. */
  label: string
  /** Icon shown inside the round primary button at rest. */
  icon: React.ReactNode
  /** Icon shown while `menu` is open (defaults to close icon). */
  closeIcon?: React.ReactNode
  /** Accessible name while `menu` is open. */
  closeLabel?: string | undefined
  /** Primary short-tap activation. */
  onClick: () => void
  /**
   * Optional secondary actions (2–5) revealed above the round button on long-press, right-click, or ArrowUp / ArrowDown / Shift+F10.
   */
  menu?: readonly PillBarMenuItem[] | undefined
  /** Accessible name of the popup menu when `menu` is provided. */
  menuLabel?: string | undefined
  /** Long-press hold duration in ms before opening `menu`. Default `380`. */
  holdMs?: number | undefined
  disabled?: boolean | undefined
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
  /** Optional round icon-only button at the end of the floating track (for secondary destinations or layout choices). */
  action?: PillBarAction | undefined
  /**
   * Optional detached round primary button beside the floating track. When present, active steps use the soft selection
   * tint so this button remains the single solid primary control at the foot of the screen (R3).
   */
  primaryAction?: PillBarPrimaryAction | undefined
  /** The solid pill slides to the chosen step on the toolkit's spring (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /**
   * The sideways swipe of the pages these steps open (`useSwipePages(…).area`, the same one spread on the page): a
   * finger that swipes across the pills turns the page as it does on the page itself, the bar stays put, a tap stays a tap.
   */
  swipe?: SwipePages["area"] | undefined
  className?: string | undefined
}

const LONG_PRESS_MOVE_SLOP_PX = 8
const DEFAULT_HOLD_MS = 380
const SUPPRESS_CLICK_MS = 80

/** Detached round primary button with tap + optional long-press/context-menu fan of pill actions. */
function PillBarPrimary({ config }: { config: PillBarPrimaryAction }) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const holdTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef = React.useRef<number | null>(null)
  const startPoint = React.useRef<{ x: number; y: number } | null>(null)
  const heldRef = React.useRef(false)
  const suppressClickRef = React.useRef(false)
  const menuId = React.useId()
  const menuItems = config.menu ?? []
  const hasMenu = menuItems.length > 0
  const holdMs = config.holdMs ?? DEFAULT_HOLD_MS

  itemRefs.current.length = menuItems.length

  const clearHold = React.useCallback(() => {
    if (holdTimer.current !== null) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
    startPoint.current = null
  }, [])

  const clearSuppress = React.useCallback(() => {
    if (suppressTimer.current !== null) {
      clearTimeout(suppressTimer.current)
      suppressTimer.current = null
    }
    heldRef.current = false
    suppressClickRef.current = false
  }, [])

  const cancelFocusFrame = React.useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  React.useEffect(() => {
    const el = buttonRef.current
    if (!el || config.disabled) return
    return trackPrimary(el)
  }, [config.disabled])

  React.useEffect(
    () => () => {
      clearHold()
      clearSuppress()
      cancelFocusFrame()
    },
    [clearHold, clearSuppress, cancelFocusFrame],
  )

  React.useEffect(() => {
    if (!menuOpen) {
      clearSuppress()
      cancelFocusFrame()
      return
    }
    const doc = wrapRef.current?.ownerDocument ?? document
    const onPointerDown = (event: PointerEvent) => {
      if (inToasts(event.target)) return
      if (wrapRef.current && event.target instanceof Node && !wrapRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        setMenuOpen(false)
        buttonRef.current?.focus({ preventScroll: true })
      }
    }
    doc.addEventListener("pointerdown", onPointerDown)
    doc.addEventListener("keydown", onKeyDown, true)
    return () => {
      doc.removeEventListener("pointerdown", onPointerDown)
      doc.removeEventListener("keydown", onKeyDown, true)
    }
  }, [menuOpen, clearSuppress, cancelFocusFrame])

  const focusEdge = React.useCallback(
    (edge: "first" | "last") => {
      const index =
        edge === "first"
          ? menuItems.findIndex((item) => !item.disabled)
          : menuItems.reduce((found, item, i) => (item.disabled ? found : i), -1)
      if (index >= 0) itemRefs.current[index]?.focus({ preventScroll: true })
    },
    [menuItems],
  )

  const openMenuAndFocus = React.useCallback(
    (edge: "first" | "last" = "last") => {
      setMenuOpen(true)
      cancelFocusFrame()
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        focusEdge(edge)
      })
    },
    [cancelFocusFrame, focusEdge],
  )

  const moveFocus = (fromIndex: number, step: 1 | -1) => {
    const count = menuItems.length
    for (let offset = 1; offset <= count; offset++) {
      const next = (fromIndex + step * offset + count) % count
      if (!menuItems[next]?.disabled) {
        itemRefs.current[next]?.focus({ preventScroll: true })
        return
      }
    }
  }

  return (
    <div ref={wrapRef} data-slot="pill-bar-primary-wrap" className="pointer-events-auto relative shrink-0">
      {menuOpen && hasMenu ? (
        <>
          <div
            aria-hidden="true"
            data-slot="pill-bar-menu-backdrop"
            className={cn(BACKDROP, "pointer-events-auto fixed inset-0 z-10")}
            onClick={() => setMenuOpen(false)}
          />
          <div
            id={menuId}
            role="menu"
            aria-label={config.menuLabel ?? config.label}
            data-slot="pill-bar-menu"
            className="absolute end-0 bottom-full z-20 mb-2 flex flex-col items-end gap-2"
          >
            {menuItems.map((item, index) => (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[index] = el
                }}
                type="button"
                role="menuitem"
                data-slot="pill-bar-menu-item"
                disabled={item.disabled}
                onClick={() => {
                  setMenuOpen(false)
                  item.onSelect()
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault()
                    moveFocus(index, 1)
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault()
                    moveFocus(index, -1)
                  } else if (event.key === "Home") {
                    event.preventDefault()
                    focusEdge("first")
                  } else if (event.key === "End") {
                    event.preventDefault()
                    focusEdge("last")
                  } else if (event.key === "Tab") {
                    setMenuOpen(false)
                  }
                }}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full bg-popover px-4 text-sm font-medium whitespace-nowrap shadow-lg hover:bg-selected active:bg-ink/8 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
                  item.tone === "destructive" ? "text-destructive" : "text-ink",
                  FOCUS_RING,
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        data-slot="pill-bar-primary"
        aria-label={menuOpen ? (config.closeLabel ?? config.label) : config.label}
        aria-haspopup={hasMenu ? "menu" : undefined}
        aria-expanded={hasMenu ? menuOpen : undefined}
        aria-controls={hasMenu && menuOpen ? menuId : undefined}
        disabled={config.disabled}
        onPointerDown={(event) => {
          if (!hasMenu || config.disabled || event.button !== 0 || menuOpen) return
          clearSuppress()
          startPoint.current = { x: event.clientX, y: event.clientY }
          holdTimer.current = setTimeout(() => {
            holdTimer.current = null
            heldRef.current = true
            suppressClickRef.current = true
            setMenuOpen(true)
          }, holdMs)
        }}
        onPointerMove={(event) => {
          if (!startPoint.current) return
          if (
            Math.hypot(event.clientX - startPoint.current.x, event.clientY - startPoint.current.y) >
            LONG_PRESS_MOVE_SLOP_PX
          ) {
            clearHold()
          }
        }}
        onPointerUp={() => {
          clearHold()
          // On touch browsers where native contextmenu suppresses the trailing click, clear the guard automatically so the next tap works.
          if (suppressClickRef.current) {
            if (suppressTimer.current !== null) clearTimeout(suppressTimer.current)
            suppressTimer.current = setTimeout(() => {
              suppressTimer.current = null
              suppressClickRef.current = false
              heldRef.current = false
            }, SUPPRESS_CLICK_MS)
          }
        }}
        onPointerCancel={() => {
          clearHold()
          clearSuppress()
        }}
        onPointerLeave={() => {
          clearHold()
          clearSuppress()
        }}
        onContextMenu={(event) => {
          if (!hasMenu || config.disabled) return
          event.preventDefault()
          clearHold()
          // Native touch contextmenu often fires right after long-press opened the menu; keep it open instead of toggling closed.
          if (heldRef.current) return
          setMenuOpen((prev) => !prev)
        }}
        onKeyDown={(event) => {
          if (!hasMenu || config.disabled) return
          if (event.key === "ArrowUp" || (event.shiftKey && event.key === "F10")) {
            event.preventDefault()
            openMenuAndFocus("last")
          } else if (event.key === "ArrowDown") {
            event.preventDefault()
            openMenuAndFocus("first")
          }
        }}
        onClick={() => {
          if (suppressClickRef.current) {
            clearSuppress()
            return
          }
          if (menuOpen) {
            setMenuOpen(false)
            return
          }
          config.onClick()
        }}
        className={cn(
          "relative z-20 flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-accent-hover active:bg-accent-active disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
          FOCUS_RING,
        )}
      >
        {menuOpen ? (config.closeIcon ?? <Icon name="close" />) : config.icon}
      </button>
    </div>
  )
}

/** Floating pill navigator at the foot of a phone screen. */
function PillBar({ "aria-label": label, items, value, onValueChange, onReselect, scrollTopOnReselect = true, action, primaryAction, animated, swipe, className }: PillBarProps) {
  const motion = useMotion(animated)
  const scrollTop = React.useContext(ShellScrollContext)
  const inBottomBar = React.useContext(ShellBottomBarContext)
  const noticeContainer = useNoticePortalContainer()
  const navRef = React.useRef<HTMLElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  const hasPrimary = primaryAction !== undefined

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

  const track = (
    <div
      ref={trackRef}
      data-slot="pill-bar-track"
      {...swipe}
      className={cn(
        "pointer-events-auto isolate flex items-center gap-1 rounded-full bg-popover p-1 shadow-lg",
        hasPrimary && "min-w-0 flex-1",
      )}
    >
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
              "relative flex h-12 min-w-0 flex-auto items-center justify-center gap-1 rounded-full px-1.5 text-xs font-semibold whitespace-nowrap [&_svg]:size-4 [&_svg]:shrink-0",
              FOCUS_RING,
              active
                ? hasPrimary
                  ? "text-selected-ink"
                  : "text-primary-foreground"
                : "text-ink-soft hover:text-ink active:bg-ink/8 active:text-ink",
            )}
          >
            {active && motion ? (
              <motion.Highlight
                id={id}
                className={cn("absolute inset-0 -z-10 rounded-full", hasPrimary ? "bg-selected" : "bg-primary")}
              />
            ) : null}
            {item.icon}
            <span data-slot="pill-bar-text" className="inline-flex max-w-full min-w-0 items-center justify-center gap-1">
              <span data-slot="pill-bar-label" className="truncate" title={typeof item.label === "string" ? item.label : undefined}>{item.label}</span>
              {item.count ? (
                <Count
                  value={item.count}
                  rolling
                  animated={animated}
                  className={cn(
                    "text-xs font-medium",
                    active ? (hasPrimary ? "text-selected-ink" : "text-primary-foreground") : "text-ink-mute",
                  )}
                />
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
  )

  return (
    <nav
      ref={navRef}
      aria-label={label}
      data-slot="pill-bar"
      data-in-shell={inBottomBar || undefined}
      data-has-primary={hasPrimary || undefined}
      className={cn("pointer-events-none", inBottomBar ? "w-full" : "fixed inset-x-0 bottom-0 z-30", className)}
    >
      {hasPrimary ? (
        <div data-slot="pill-bar-row" className="flex items-center justify-center gap-2">
          {track}
          <PillBarPrimary config={primaryAction} />
        </div>
      ) : (
        track
      )}
    </nav>
  )
}

export { PillBar }
