// The account of the person signed in, at the foot (or the head) of the sidebar: one button across the row, with the
// avatar, the name and, if given, a second line under it in the muted ink (an address), as wide as the row up to the
// actions that stay beside it (`end`: a bell, a button of their own). In form and inks it is a row of the navigation
// (`NAV_ROW_ON_SIDEBAR`): the row's height and padding, the tint under the pointer and when pressed, the focus ring inside;
// while the menu or the popover it opens is open, it keeps the tint under the pointer. Every prop it does not know goes
// to the button, with its `ref`, so it is the child of a `DropdownMenuTrigger asChild` (or a `PopoverTrigger asChild`)
// as a `Button` is, and the menu is anchored to the button (the row up to `end`). It is not a `SidebarRow`, which is not
// a button. The avatar takes the sidebar's inks, as the row does: on a dark or solid sidebar the page's ink is not read.
// `end` takes buttons and popovers, not a `DropdownMenu`: beside the button, it is still drawn in the account's
// `DropdownMenu` tree, and Ark would make that menu a submenu of the account's.
// On the rail of a `Sidebar`, and in the foot of a `Rail`, it is the avatar alone, centred, with the name as its hint and
// still its name for screen readers; the second line and `end` are not shown there.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { SharedTriggerIdContext } from "../internal/trigger-id"
import { Avatar } from "../primitives/avatar"
import { Tooltip } from "../primitives/tooltip"
import { NAV_ROW_ON_SIDEBAR } from "./nav-list"
import { SidebarEdgeContext } from "./sidebar-row"

// While what it opens is open (`data-state="open"`, written by the menu's and the popover's trigger) the row keeps the
// tint it has under the pointer: the person sees which row the menu belongs to.
const OPEN = "group/account data-[state=open]:bg-sidebar-selected/70 data-[state=open]:text-sidebar-selected-ink"
// On that tint the second line is the row's ink a step quieter, as on `NavItem`'s chosen row: the muted ink is held only
// against the sidebar's surface.
const OPEN_DESCRIPTION = "group-data-[state=open]/account:text-current group-data-[state=open]/account:opacity-80"

type SidebarAccountOwnProps = {
  /** The person's name: the words of the row, the initials of the avatar, its hint and its name on the rail. */
  name: string
  /** The avatar's picture. Without one, or while it loads: the initials. */
  src?: string | undefined
  /** The avatar's identity fill, `#rrggbb` (`Avatar color`), for an app that tells its accounts apart by colour. */
  color?: string | undefined
  /** A second line under the name, in the muted ink, cut with an ellipsis: the address, the workspace. Not on the rail. */
  description?: React.ReactNode
  /**
   * At the end of the row, beside the button and outside it: actions of their own, small quiet buttons with their name
   * (a bell that opens the notifications, a popover). Not a `DropdownMenu`: beside the button, `end` is still drawn in the
   * account's `DropdownMenu` tree, and Ark would make that menu a submenu of the account's. Not on the rail.
   */
  end?: React.ReactNode
  /** The hint on the rail fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/** The button's own attributes and handlers (`onClick`, `aria-*`, `ref`) go to the button, not to the row around it. */
export type SidebarAccountProps = SidebarAccountOwnProps & Omit<React.ComponentPropsWithRef<"button">, keyof SidebarAccountOwnProps | "children">

/** The account in the sidebar's foot or head: one button across the row (avatar, name, a second line), then `end`. */
function SidebarAccount({ name, src, color, description, end, animated, className, type = "button", ref, ...props }: SidebarAccountProps) {
  const rail = React.useContext(SidebarEdgeContext)
  const twoLines = description !== undefined && description !== null && description !== false && description !== "" && !rail
  // The button is named by the name alone; the second line describes it, so it is not read as part of the name.
  const descriptionId = React.useId()
  const button = (
    <button
      type={type}
      aria-describedby={twoLines ? descriptionId : undefined}
      {...props}
      ref={ref}
      className={cn(NAV_ROW_ON_SIDEBAR, FOCUS_RING_INSET, OPEN, "min-w-0 flex-1 disabled:pointer-events-none disabled:opacity-50", twoLines && "gap-2.5 py-1.5", rail && "min-w-(--row-height) justify-center px-0", className)}
    >
      <Avatar name={name} src={src} color={color} size={twoLines ? "sm" : "xs"} decorative className="bg-sidebar-ink/12 text-sidebar-ink" />
      {twoLines ? (
        <span className="flex min-w-0 flex-1 flex-col">
          <span data-slot="sidebar-account-name" className="truncate">
            {name}
          </span>
          <span id={descriptionId} data-slot="sidebar-account-description" aria-hidden="true" className={cn("truncate text-xs text-sidebar-mute", OPEN_DESCRIPTION)}>
            {description}
          </span>
        </span>
      ) : (
        // On the rail the name stays for screen readers: the button is still named by it.
        <span data-slot="sidebar-account-name" className={rail ? "sr-only" : "min-w-0 flex-1 truncate"}>
          {name}
        </span>
      )}
    </button>
  )
  return (
    <div data-slot="sidebar-account" className="flex min-w-0 items-center gap-1">
      {rail ? (
        // Inside the trigger of a menu the hint takes the menu's id for the button (`SharedTriggerIdContext`): both find it.
        <Tooltip label={name} side="right" animated={animated}>
          {button}
        </Tooltip>
      ) : (
        button
      )}
      {end !== undefined && end !== null && end !== false && !rail ? (
        // The actions are beside the button, not in it, and are not the menu's button: a hint of theirs keeps its own id.
        <SharedTriggerIdContext.Provider value={undefined}>
          <div data-slot="sidebar-account-end" className="flex shrink-0 items-center gap-0.5">
            {end}
          </div>
        </SharedTriggerIdContext.Provider>
      ) : null}
    </div>
  )
}

export { SidebarAccount }
