// A narrow vertical rail of navigation icons on the sidebar surface: the standalone rail form for apps whose primary
// navigation stays compact at every width. Each row (`NavItem`, passed directly as children) shows its icon alone with
// its name as a tooltip beside it and kept for screen readers (R6); the current place carries the selection tint and
// short accent bar (R1). Unlike `Sidebar`, `Rail` never expands into a full column and never turns into a drawer on
// narrow windows; when placed inside `AppShell frame="sheet"`, pass `steps={{ rail: 0, sidebar: 0 }}` so the sheet
// keeps its start border at every width.
import * as React from "react"
import { cn } from "../lib/utils"
import { useMotion } from "../internal/motion"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { HoverFollow } from "../primitives/hover-follow"
import { NAV_HOVER_ROWS, NavContext, ToneContext } from "./nav-list"
import { SidebarEdgeContext } from "./sidebar-row"

export type RailProps = {
  /** Name of the navigation for screen readers («Main»). */
  "aria-label": string
  /** Optional compact control or mark at the top of the rail. */
  header?: React.ReactNode
  /** Optional compact control or avatar at the foot of the rail: a `SidebarAccount` is its avatar here, with the name as its hint. */
  footer?: React.ReactNode
  /** The tint of the chosen row slides to the row chosen next and one hover background glides between rows (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  /** Navigation rows (`NavItem`), each with an icon (R6) and a text label used for its tooltip and accessible name. */
  children?: React.ReactNode
}

/** A standalone icon rail on the sidebar surface: compact navigation that stays a rail at every width. */
function Rail({ "aria-label": label, header, footer, animated, tint, className, children }: RailProps) {
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  const motion = useMotion(animated)
  const followed = motion !== null
  const markId = React.useId()
  const rows = React.useMemo(
    () => ({ rail: true, query: "", mark: motion ? { Highlight: motion.Highlight, id: markId } : null, followed }),
    [motion, markId, followed],
  )

  return (
    <aside
      data-slot="rail"
      {...tintAttrs(tint, { region: "sidebar" })}
      // design-check-ignore-next-line dimension-value: the rail is one row wide plus its own 8px of padding on each side
      className={cn("flex h-full w-[calc(var(--row-height)_+_1rem)] shrink-0 flex-col items-center gap-2 bg-sidebar-paper p-2 text-sm text-sidebar-ink", className)}
    >
      {header ? (
        <div data-slot="rail-header" className="flex shrink-0 flex-col items-center">
          {header}
        </div>
      ) : null}
      <nav aria-label={label} data-slot="rail-nav" className="relative -mx-2 flex min-h-0 flex-1 flex-col self-stretch overflow-y-auto overscroll-held px-2 [scrollbar-width:none]">
        <ul ref={setList} role="list" className="group/nav isolate relative flex flex-col gap-0.5">
          <NavContext.Provider value={rows}>
            <ToneContext.Provider value="sidebar">{children}</ToneContext.Provider>
          </NavContext.Provider>
          {followed ? <HoverFollow container={list} rows={NAV_HOVER_ROWS} as="li" animated={animated} className="group-active/nav:invisible bg-sidebar-selected/70" /> : null}
        </ul>
      </nav>
      {footer ? (
        <div data-slot="rail-footer" className="flex shrink-0 flex-col items-center">
          <SidebarEdgeContext.Provider value={true}>{footer}</SidebarEdgeContext.Provider>
        </div>
      ) : null}
    </aside>
  )
}

export { Rail }
