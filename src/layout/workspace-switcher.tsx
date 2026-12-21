// A controlled workspace choice shared by a sidebar, a drawer and a toolbar. Changing the workspace is
// a radio choice, independent of the current destination. The app owns the documents and drafts in each space.
import * as React from "react"
import { Icon } from "../icons"
import { FOCUS_RING_INSET } from "../lib/focus"
import { cn } from "../lib/utils"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "../primitives/dropdown-menu"
import { NAV_ROW_ON_SIDEBAR } from "./nav-list"
import { SidebarEdgeContext } from "./sidebar-row"
import { ToolbarSizeContext } from "./toolbar"

export type WorkspaceOption = {
  id: string
  label: string
  /** A small identifying mark such as the app's icon. */
  icon?: React.ReactNode
  description?: string | undefined
  disabled?: boolean | undefined
}

export type WorkspaceSwitcherProps = {
  "aria-label": string
  workspaces: readonly WorkspaceOption[]
  value: string
  onValueChange: (id: string) => void
  /** Show the current workspace mark alone. Automatic in a rail header or footer. */
  compact?: boolean | undefined
  /** Defaults to the sidebar surface, or page ink inside a toolbar. */
  tone?: "page" | "sidebar" | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

/** Switch workspace from the same labelled control in the full column and its rail. */
export function WorkspaceSwitcher({ workspaces, value, onValueChange, compact, tone, animated, className, "aria-label": label }: WorkspaceSwitcherProps) {
  const rail = React.useContext(SidebarEdgeContext)
  const toolbar = React.useContext(ToolbarSizeContext)
  const small = compact ?? rail
  const sidebar = tone ? tone === "sidebar" : !toolbar
  const active = workspaces.find(space => space.id === value)
  const name = active ? `${label} · ${active.label}` : label
  return (
    <DropdownMenu loopFocus>
      <DropdownMenuTrigger asChild hint={small ? name : undefined} animated={animated} disabled={!workspaces.length}>
        <button type="button" aria-label={name} data-slot="workspace-switcher" data-toolbar-nav={toolbar ? "" : undefined}
          tabIndex={toolbar ? -1 : undefined}
          className={cn(
            FOCUS_RING_INSET, "min-w-0 font-medium disabled:opacity-50",
            sidebar ? cn(NAV_ROW_ON_SIDEBAR, "data-[state=open]:bg-sidebar-selected data-[state=open]:text-sidebar-selected-ink")
              : "flex min-h-(--control-sm) max-w-56 items-center gap-2 rounded-md px-(--row-pad) text-sm text-ink hover:bg-selected/60 active:bg-selected data-[state=open]:bg-selected pointer-coarse:min-h-11",
            small && "w-(--row-height) shrink-0 justify-center px-0 pointer-coarse:min-w-11",
            className,
          )}>
          <span data-slot="workspace-switcher-icon" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
            {active?.icon ?? <Icon name="layers" />}
          </span>
          {!small && (
            <>
              <span className="flex min-w-0 flex-1 flex-col text-start">
                <span className="truncate">{active?.label ?? label}</span>
                {active?.description && !toolbar ? <span className="truncate text-xs font-normal">{active.description}</span> : null}
              </span>
              <Icon name="chevron" className="size-3.5 shrink-0 rotate-90" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" animated={animated}>
        <DropdownMenuRadioGroup aria-label={label} value={value} onValueChange={onValueChange}>
          {workspaces.map(space => (
            <DropdownMenuRadioItem key={space.id} value={space.id} disabled={!!space.disabled} valueText={space.label}>
              {space.icon}
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{space.label}</span>
                {space.description ? <span className="truncate text-xs font-normal">{space.description}</span> : null}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
