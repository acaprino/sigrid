// A standalone slide-over navigation drawer on the sidebar surface: opens as a modal sheet from the edge of the window
// at any width, holding groups of navigation rows (`SidebarGroup`, `NavItem`), an optional search box, header and
// footer. Choosing a place closes the drawer automatically and resets any active search filter. Unlike `Sidebar`,
// `Drawer` never docks as a column or rail; when paired with `AppShell`, render it beside or inside the shell rather
// than in the `sidebar` prop (which reserves a docked column on wide viewports).
import * as React from "react"
import { cn } from "../lib/utils"
import { COARSE, useMedia } from "../internal/media"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { useWords } from "../words"
import { SearchField } from "../components/search-field"
import { Sheet, SheetContent, SheetTitle } from "../primitives/sheet"
import { SIDEBAR_HEADER_CLASS, SIDEBAR_SEARCH_CLASS, SidebarNav, useSidebarFilter } from "./sidebar"
import { SIDEBAR_GHOST_CLASS } from "./sidebar-row"

export type DrawerProps = {
  /** Name of the navigation for screen readers («Main»); also the accessible title of the drawer. */
  "aria-label": string
  /** Whether the drawer is open. */
  open: boolean
  /** Called when the drawer opens or closes (including choosing a place, pressing Esc, or swiping it shut). */
  onOpenChange: (open: boolean) => void
  /** Edge the drawer slides from (default `"left"`, which mirrors in RTL). */
  side?: "left" | "right" | undefined
  /** Above the groups: a `SidebarRow`, `ToolbarBrand` or `WorkspaceSwitcher` sharing the column's 0px icon axis. */
  header?: React.ReactNode
  /** Below the groups: the account, a link to settings. */
  footer?: React.ReactNode
  /** A search box at the top that filters the rows as the user types. */
  search?: boolean | undefined
  /** The drawer slides in and group arrows turn (off by default, never with prefers-reduced-motion). Row hover and selection change at once. */
  animated?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  /** Navigation groups (`SidebarGroup` with `NavItem` rows). */
  children?: React.ReactNode
}

/** A slide-over navigation drawer on the sidebar surface, always a drawer at every window width. */
function Drawer({ "aria-label": label, open, onOpenChange, side = "left", header, footer, search = false, animated, tint, className, children }: DrawerProps) {
  const words = useWords()
  const coarse = useMedia(COARSE)
  const touchFocus = React.useRef<HTMLElement | null>(null)
  const [typed, setTyped, memory] = useSidebarFilter(search, open)
  const query = typed.trim().toLowerCase()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={side} showCloseButton={false} initialFocus={coarse ? touchFocus : undefined} animated={animated} {...tintAttrs(tint, { region: "sidebar" })} className="gap-0 bg-sidebar-paper">
        <SheetTitle className="sr-only">{label}</SheetTitle>
        <div data-slot="drawer" className={cn("flex h-full w-full shrink-0 flex-col gap-(--sidebar-gap) p-(--sidebar-pad) text-sm text-sidebar-ink [--search-pad:var(--row-pad)]", SIDEBAR_GHOST_CLASS, className)}>
          {header ? (
            <div data-slot="drawer-header" className={cn("shrink-0", SIDEBAR_HEADER_CLASS)}>
              {header}
            </div>
          ) : null}
          {search ? (
            <SearchField
              variant="inset"
              value={typed}
              onValueChange={setTyped}
              aria-label={words.sidebar.search}
              placeholder={words.sidebar.search}
              className={SIDEBAR_SEARCH_CLASS}
            />
          ) : null}
          <SidebarNav aria-label={label} memory={memory} rail={false} query={query} animated={animated} navSlot="drawer-nav" emptySlot="drawer-empty" touchFocusRef={touchFocus} onItemSelect={() => {
            if (typed) setTyped("")
            onOpenChange(false)
          }}>
            {children}
          </SidebarNav>
          {footer ? (
            <div data-slot="drawer-footer" className="shrink-0">
              {footer}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export { Drawer }
