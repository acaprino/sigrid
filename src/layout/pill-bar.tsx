// A floating row of pills at the foot of a narrow screen: two to four steps of one flow, with a solid pill under the
// open step (sliding on the toolkit's spring when motion is on) and an optional round trailing action (such as a More
// menu). Each item holds an icon, a short word and an optional rolling count; on very narrow screens the item icons
// step aside so the labels never clip.
import * as React from "react"

import { ShellBottomBarContext, ShellScrollContext } from "../internal/frame"
import { useMotion } from "../internal/motion"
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
  className?: string | undefined
}

/** Floating pill navigator at the foot of a phone screen. */
function PillBar({ "aria-label": label, items, value, onValueChange, onReselect, scrollTopOnReselect = true, action, animated, className }: PillBarProps) {
  const motion = useMotion(animated)
  const scrollTop = React.useContext(ShellScrollContext)
  const inBottomBar = React.useContext(ShellBottomBarContext)
  const id = React.useId()

  return (
    <nav aria-label={label} data-slot="pill-bar" data-in-shell={inBottomBar || undefined} className={cn("pointer-events-none", inBottomBar ? "w-full" : "fixed inset-x-0 bottom-0 z-30", className)}>
      <div data-slot="pill-bar-track" className="pointer-events-auto flex items-center gap-1 rounded-full bg-popover p-1 shadow-lg">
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
              <span className="truncate" title={typeof item.label === "string" ? item.label : undefined}>{item.label}</span>
              {item.count ? (
                <Count value={item.count} rolling animated={animated} className={cn("text-xs font-medium", active ? "text-primary-foreground" : "text-ink-mute")} />
              ) : null}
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
