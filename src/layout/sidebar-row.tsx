// A line of the sidebar that is not a place: what sits in its `header` or its `footer`, as the account (an avatar and a
// name), a switch of what the rows show (a check box and its words) or the state of the app (no network). It lines up
// with the rows of the navigation (their padding, at every density) and keeps their height, 44px with a finger; its
// words take the sidebar's ink and stay on one line. Words that do not fit are cut with an ellipsis and open in place
// on a tap or with the focus, as a `Text truncate` does, so that a state is always read whole; a `Text pre` inside
// wraps at rest. The actions on the whole sidebar (a new folder, close all) sit at its end. It is not a
// button: what can be pressed in it is the controls it holds. The account as one button across the row, which opens its
// menu, is a `SidebarAccount` (sidebar-account.tsx). The rail shows its avatar and any explicit compact
// controls supplied by SidebarRow.
import * as React from "react"
import { watchEllipsis } from "../internal/typography"
import { cn } from "../lib/utils"

/**
 * Ghost buttons an app puts in the bar (a row's `end`, a group's actions, the account's end) read in the bar's own
 * inks: on a sidebar of its own colours the page's ink is as dark as the bar. Where the bar shares the page's ground
 * `sidebar-ink` is the page's `ink-soft`, so nothing changes there.
 */
export const SIDEBAR_GHOST_CLASS =
  "[&_[data-slot=button][data-variant=ghost]]:text-sidebar-ink [&_[data-slot=button][data-variant=ghost]]:hover:bg-sidebar-ink/10 [&_[data-slot=button][data-variant=ghost]]:hover:text-sidebar-ink [&_[data-slot=button][data-variant=ghost]]:active:bg-sidebar-ink/14 [&_[data-slot=button][data-variant=ghost]]:active:text-sidebar-ink [&_[data-slot=button][data-variant=ghost]]:aria-pressed:bg-sidebar-selected [&_[data-slot=button][data-variant=ghost]]:aria-pressed:text-sidebar-selected-ink"

/**
 * Said by a `Sidebar` to what is in its foot, and by a `Rail` to its own: the sidebar is shrunk to its rail, as wide as
 * an icon. A `SidebarRow` shows only its optional rail control, and a `SidebarAccount` is its avatar alone.
 */
export const SidebarEdgeContext = React.createContext<boolean>(false)

export type SidebarRowProps = {
  /** One compact, accessible control to keep at the foot of the rail. Omit to hide the row there. */
  rail?: React.ReactNode
  /** Before the words: an avatar, a check box, an icon. */
  leading?: React.ReactNode
  /** At the end: the actions on the whole sidebar, small quiet buttons with their name. */
  end?: React.ReactNode
  /** The words, on one line: when they do not fit, a tap or the focus opens them in place. A `Text pre` wraps them at rest. */
  children?: React.ReactNode
}

/** A row of the sidebar's head or foot: a switch of the view, the name of the list with its actions. */
function SidebarRow({ leading, end, rail: compact, children }: SidebarRowProps) {
  const rail = React.useContext(SidebarEdgeContext)
  if (rail) return compact ? <div data-slot="sidebar-row-compact" className="flex items-center justify-center">{compact}</div> : null
  return (
    <div
      data-slot="sidebar-row"
      className={cn(
        "flex min-h-(--control-xs) min-w-0 items-center gap-2 px-(--row-pad) py-1 text-sm text-sidebar-ink pointer-coarse:min-h-11",
        !leading && "has-[>[data-slot=sidebar-row-body]>[data-slot=workspace-switcher]]:gap-1 has-[>[data-slot=sidebar-row-body]>[data-slot=workspace-switcher]]:px-0 has-[>[data-slot=sidebar-row-body]>[data-slot=workspace-switcher]]:py-0",
      )}
    >
      {leading ? <span className="flex shrink-0 items-center">{leading}</span> : null}
      <span ref={watchEllipsis} data-slot="sidebar-row-body" title={typeof children === "string" ? children : undefined} className="min-w-0 flex-1 [&:not(:has(>[data-slot=workspace-switcher]))]:truncate [&>[data-slot=workspace-switcher]]:w-full">{children}</span>
      {end ? <span data-slot="sidebar-row-end" className="flex shrink-0 items-center gap-1">{end}</span> : null}
    </div>
  )
}

export { SidebarRow }
