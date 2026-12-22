// A bottom navigation bar of two to five equal-weight places: icon over word, each tab taking an equal share of the
// bar with either a short accent bar along its top edge (`line`, default) or a pill behind the active icon with a
// stronger label (`pill`, the default under `kinetic`), single-Tab-stop roving arrow navigation, optional protruding
// center primary action (`action`, the screen's one solid action under R3 unless its `emphasis` is `quiet`), and automatic horizontal
// collapse on short landscape phones (`short:`). Works standalone or inside `AppShell`'s `bottomBar` slot without
// duplicating its outer hairline or padding.
import * as React from "react"
import { Icon } from "../icons"
import type { SigridCommandId } from "../internal/interaction"
import type { SwipePages } from "../internal/swipe-pages"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { cn } from "../lib/utils"
import { Button } from "../primitives/button"
import { TabsContext, ToolbarTab, useToolbarRoving, type ToolbarTabProps } from "./toolbar"

/** Primary center action rendered in the middle of `BottomTabs` (the screen's one solid action under R3, unless its `emphasis` is `quiet`). */
export type BottomTabsAction = {
  /** Accessible name of the action («Add entry», «New note»). */
  label: string
  /** Optional glyph drawn inside the round action button; defaults to `<Icon name="plus" />`. */
  icon?: React.ReactNode
  /** Click handler when not using `command` or `onAction`. */
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined
  /** Async/interaction-bridge action handler (alternative to `onClick`). */
  onAction?: ((event: React.MouseEvent<HTMLButtonElement>) => unknown) | undefined
  /** Declared command id bound via `CommandsProvider` (alternative to `onClick`/`onAction`). */
  command?: SigridCommandId | undefined
  /** Whether the quick-add sheet or flow opened by this action is open (`aria-expanded`). */
  expanded?: boolean | undefined
  /** ID of the sheet or panel controlled by this action (`aria-controls`). */
  controls?: string | undefined
  disabled?: boolean | undefined
  /**
   * `quiet`: the same button on the raised surface, in the ink, for an app whose screens have a solid action of their
   * own (a `MediaHero`). Then it is not counted as the screen's solid action (R3). Keep it the same in every place, so
   * the bar never changes as the person moves. Default `primary`.
   */
  emphasis?: "primary" | "quiet" | undefined
}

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
  /**
   * How the active destination is marked: `line` (top hairline bar, base default) or `pill` (pill behind the active
   * icon with stronger label, automatic under `kinetic`). Omit to follow the active theme.
   */
  mark?: "line" | "pill" | undefined
  /**
   * Optional protruding round accent action placed at the center of the bar (e.g. quick-add `+` opening a `Sheet`).
   * Counted as the screen's single solid primary action (R3), unless its `emphasis` is `quiet`.
   */
  action?: BottomTabsAction | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  /**
   * The sideways swipe of the pages these places open (`useSwipePages(…).area`, the same one spread on the page): a
   * finger that swipes across the tabs turns the page as it does on the page itself, the bar stays put, a tap stays a tap.
   */
  swipe?: SwipePages["area"] | undefined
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
function BottomTabs({ "aria-label": label, value, onValueChange, onReselect, scrollTopOnReselect = true, mark, action, tint, swipe, className, children }: BottomTabsProps) {
  const root = React.useRef<HTMLElement>(null)
  const roving = useToolbarRoving(root)
  const markId = React.useId()
  const context = React.useMemo(
    () => ({ value, onValueChange, onReselect, scrollTopOnReselect, edge: "top" as const, size: "md" as const, layout: "stacked" as const, mark: markId }),
    [value, onValueChange, onReselect, scrollTopOnReselect, markId],
  )

  const items = React.Children.toArray(children)
  const splitAt = Math.ceil(items.length / 2)
  const actionTrigger = action
    ? action.command !== undefined
      ? { command: action.command }
      : action.onAction !== undefined
        ? { onAction: action.onAction }
        : { onClick: action.onClick }
    : undefined

  const centerAction = action ? (
    <span data-slot="bottom-tabs-action" data-emphasis={action.emphasis === "quiet" ? "quiet" : undefined} className="flex min-w-0 flex-1 basis-0 items-center justify-center">
      <Button
        variant={action.emphasis === "quiet" ? "outline" : "default"}
        size="icon"
        data-toolbar-nav=""
        tabIndex={-1}
        aria-label={action.label}
        aria-expanded={action.expanded}
        aria-controls={action.controls}
        disabled={action.disabled}
        {...actionTrigger}
        className="-mt-4 size-12 rounded-full shadow-md short:mt-0 short:size-10 [&_svg]:size-5"
      >
        {action.icon ?? <Icon name="plus" />}
      </Button>
    </span>
  ) : null

  return (
    <nav
      ref={root}
      aria-label={label}
      data-slot="bottom-tabs"
      data-edge="top"
      data-tabs-mark={mark}
      data-has-action={action ? "" : undefined}
      {...roving}
      {...swipe}
      {...tintAttrs(tint, { region: "toolbar" })}
      className={cn(
        "isolate flex min-h-12 w-full shrink-0 items-stretch border-t border-line bg-paper px-2 select-none short:min-h-11",
        "[[data-slot=app-shell-bottom]_&]:border-t-0 [[data-slot=app-shell-bottom]_&]:bg-transparent [[data-slot=app-shell-bottom]_&]:px-0",
        className,
      )}
    >
      <TabsContext.Provider value={context}>
        {centerAction ? (
          <>
            {items.slice(0, splitAt)}
            {centerAction}
            {items.slice(splitAt)}
          </>
        ) : (
          children
        )}
      </TabsContext.Provider>
    </nav>
  )
}

export { BottomTab, BottomTabs }
