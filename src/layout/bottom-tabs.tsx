// A bottom navigation bar of two to five equal-weight places: icon over word, each tab taking an equal share of the
// bar with a short accent bar along its top edge, single-Tab-stop roving arrow navigation, and automatic horizontal
// collapse on short landscape phones (`short:`). Works standalone or inside `AppShell`'s `bottomBar` slot without
// duplicating its outer hairline or padding.
import * as React from "react"
import { cn } from "../lib/utils"
import { TabsContext, ToolbarTab, useToolbarRoving, type ToolbarTabProps } from "./toolbar"

export type BottomTabsProps = {
  /** Name of the navigation bar for screen readers («Places»). */
  "aria-label": string
  /** The place currently open. */
  value: string
  /** Called when the user selects another place. */
  onValueChange: (value: string) => void
  /** Called when the user taps the tab that is already active. Inside an `AppShell`, the active view also scrolls back to top. */
  onReselect?: ((value: string) => void) | undefined
  /** Scroll the active `AppShell` view to top when tapping the active tab. Default `true`. */
  scrollTopOnReselect?: boolean | undefined
  className?: string | undefined
  /** Two to five `BottomTab` (or `ToolbarTab`) entries, each with an icon and short label. */
  children?: React.ReactNode
}

export type BottomTabProps = ToolbarTabProps

/** A single destination inside `BottomTabs`: an icon above its short label, marked with `aria-current="page"` when open. */
function BottomTab(props: BottomTabProps) {
  return <ToolbarTab {...props} />
}

/** Bottom navigation bar for two to five primary places on narrow windows and phones. */
function BottomTabs({ "aria-label": label, value, onValueChange, onReselect, scrollTopOnReselect = true, className, children }: BottomTabsProps) {
  const root = React.useRef<HTMLElement>(null)
  const { onFocusCapture, onKeyDown } = useToolbarRoving(root)
  const context = React.useMemo(
    () => ({ value, onValueChange, onReselect, scrollTopOnReselect, edge: "top" as const, size: "md" as const, layout: "stacked" as const }),
    [value, onValueChange, onReselect, scrollTopOnReselect],
  )

  return (
    <nav
      ref={root}
      aria-label={label}
      data-slot="bottom-tabs"
      data-edge="top"
      onFocusCapture={onFocusCapture}
      onKeyDown={onKeyDown}
      className={cn(
        "flex min-h-12 w-full shrink-0 items-stretch border-t border-line bg-paper px-2 select-none short:min-h-11",
        "[[data-slot=app-shell-bottom]_&]:border-t-0 [[data-slot=app-shell-bottom]_&]:bg-transparent [[data-slot=app-shell-bottom]_&]:px-0",
        className,
      )}
    >
      <TabsContext.Provider value={context}>{children}</TabsContext.Provider>
    </nav>
  )
}

export { BottomTab, BottomTabs }
