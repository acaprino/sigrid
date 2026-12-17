// The rows of a navigation (R1 and R6 of the owner's rules): a list of places, each a row with an icon slot, a name
// and, at the end, whatever the caller adds (a `Count`). The row of the place the user is in carries
// `aria-current="page"`, the selection tint, stronger text and a short accent bar at its left edge (R1). The icon slot is always there,
// 16px wide, so a row without an icon stays aligned with the others (R6). A row is as tall as the density's row, and
// at least 44px with a coarse pointer.
// A row may have a second line under its name (`description`) and, beside it, controls of its own (`actions`: a button
// that adds to the place, a menu). The controls sit outside the row, which is itself a button or a link; the rail shows
// neither.
// Two tones: `page` (the default) for a list on the page or on a raised sheet, `sidebar` for a list on the app's
// sidebar, where the theme has its own ink and its own selection (`sidebar-*`, the solid sidebar among them).
// With motion on (`animated` on the `NavList` or the `Sidebar`, or `MotionProvider`) the tint and the bar of the chosen
// row are one mark for the whole navigation, which slides from the row the user left to the row they chose, as the
// tint of `Tabs` does (`Highlight` in `motion-impl`): one place is current, so there is one mark, and it crosses the
// groups. It moves only when the current row changes; a row that is not shown (a closed group, a search) has no mark,
// so the mark never comes from, or goes to, a place that is not seen.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { useMotion, type MotionImpl } from "../internal/motion"
import { HoverFollow } from "../primitives/hover-follow"
import { Icon } from "../icons"
import { useWords } from "../words"
import { Tooltip } from "../primitives/tooltip"

type Tone = "page" | "sidebar"
/** The tone of the rows below: a `NavList` sets it, and so does a `Sidebar` (its rows are on the sidebar). */
export const ToneContext = React.createContext<Tone>("page")

/**
 * What a `Sidebar` tells its rows: `rail` when it is shrunk to its icons (a row then shows its icon alone, with its
 * name as a hint), and what is typed in its search box, in lower case (a row whose name does not hold it is hidden).
 */
export const NavContext = React.createContext<NavRows>({ rail: false, query: "" })

/**
 * The mark of the chosen row, where motion is on: the part that slides (`Highlight`) and the name the rows of one
 * navigation share, so it goes from one of them to another. Absent or `null`: the chosen row draws its own tint.
 */
export type NavMark = { Highlight: MotionImpl["Highlight"]; id: string }
type NavRows = { onItemSelect?: (() => void) | undefined; rail: boolean; query: string; mark?: NavMark | null | undefined; followed?: boolean | undefined; Turn?: MotionImpl["Turn"] | undefined }

export type NavListProps = {
  /** Name of the navigation for screen readers («Mail folders»). */
  "aria-label": string
  tone?: Tone | undefined
  /** The tint of the chosen row slides to the row chosen next and one hover background glides between rows (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  className?: string | undefined
  children?: React.ReactNode
}

// Only unselected rows need a hover tint. A row with actions shares the tint across its entire surface.
export const NAV_HOVER_ROWS = '[data-slot="nav-item-surface"]:not([data-current]), [data-slot="nav-item"]:not([data-in-surface], [aria-current="page"])'

function NavList({ tone = "page", animated, className, children, ...props }: NavListProps) {
  const motion = useMotion(animated)
  const followed = motion !== null
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  const id = React.useId()
  const around = React.useContext(NavContext)
  const rows = React.useMemo(() => ({ ...around, mark: motion ? { Highlight: motion.Highlight, id } : null, followed, Turn: motion?.Turn }), [around, motion, id, followed])
  return (
    <nav data-slot="nav-list" data-tone={tone} {...props}>
      <ul ref={setList} role="list" className={cn("group/nav isolate relative flex flex-col gap-0.5", className)}>
        <NavContext.Provider value={rows}>
          <ToneContext.Provider value={tone}>{children}</ToneContext.Provider>
        </NavContext.Provider>
        {followed ? <HoverFollow container={list} rows={NAV_HOVER_ROWS} as="li" animated={animated} className={cn("group-active/nav:invisible", tone === "sidebar" ? "bg-sidebar-selected/70" : "bg-selected/60")} /> : null}
      </ul>
    </nav>
  )
}

// Under the pointer a row takes a lighter share of the selection tint and the stronger text: it is seen as the row
// about to be chosen, and stays below the chosen one, which has the whole tint and the semibold. (The page's `paper-2`
// was a fill one step from the page: in the dark it was darker than the page, and next to invisible.)
// On the current row a count takes the row's own ink: the muted ink is not checked against the selection tint.
// The chosen row has, with the tint, a short bar in the accent at its left edge; a count at the end of a row is a pill,
// in the accent on the chosen row and neutral on the others (the owner's design of 2026-11-22: before it, no bar and
// plain numbers).
/** A `Count` inside is a pill: its form. Its colours are the tone's (`COUNT_PILL_ON_SIDEBAR` on the sidebar). */
export const COUNT_PILL =
  "[&_[data-slot=count]]:min-w-5 [&_[data-slot=count]]:rounded-full [&_[data-slot=count]]:px-1.5 [&_[data-slot=count]]:py-0.5 [&_[data-slot=count]]:text-center [&_[data-slot=count]]:font-medium"
/** The colours of that pill on the sidebar's surface, where the row is not the chosen one. */
export const COUNT_PILL_ON_SIDEBAR = "[&_[data-slot=count]]:bg-sidebar-ink/12 [&_[data-slot=count]]:text-sidebar-ink"

const ROW = cn(
  "relative flex min-h-(--control-md) w-full items-center gap-(--nav-icon-gap,0.5rem) rounded-md px-(--row-pad) text-start text-sm pointer-coarse:min-h-11",
  "aria-[current=page]:before:absolute aria-[current=page]:before:top-1/2 aria-[current=page]:before:start-0 aria-[current=page]:before:h-3.5 aria-[current=page]:before:w-0.5 aria-[current=page]:before:-translate-y-1/2 aria-[current=page]:before:rounded-full aria-[current=page]:before:content-['']",
  COUNT_PILL,
)
/** Unified pill wrapper when a row also carries trailing expand/action controls, so hover and selection span the full row. */
const SURFACE = cn(
  "relative flex min-h-(--control-md) w-full items-center rounded-md pointer-coarse:min-h-11",
  "data-[current]:before:absolute data-[current]:before:top-1/2 data-[current]:before:start-0 data-[current]:before:h-3.5 data-[current]:before:w-0.5 data-[current]:before:-translate-y-1/2 data-[current]:before:rounded-full data-[current]:before:content-['']",
)
const SURFACE_TONES: Record<Tone, string> = {
  page: "text-ink-soft hover:bg-selected/60 hover:text-ink data-[current]:bg-selected data-[current]:text-selected-ink data-[current]:before:bg-place-mark",
  sidebar: "text-sidebar-ink hover:bg-sidebar-selected/70 hover:text-sidebar-selected-ink data-[current]:bg-sidebar-selected data-[current]:text-sidebar-selected-ink data-[current]:before:bg-sidebar-place-mark",
}
const SURFACE_TONES_FOLLOWED: Record<Tone, string> = {
  page: "text-ink-soft hover:text-ink not-data-[current]:active:bg-selected/80 not-data-[current]:active:text-ink data-[current]:bg-selected data-[current]:text-selected-ink data-[current]:before:bg-place-mark",
  sidebar: "text-sidebar-ink hover:text-sidebar-selected-ink not-data-[current]:active:bg-sidebar-selected/80 not-data-[current]:active:text-sidebar-selected-ink data-[current]:bg-sidebar-selected data-[current]:text-sidebar-selected-ink data-[current]:before:bg-sidebar-place-mark",
}
const SURFACE_MARKED = "data-[current]:bg-transparent data-[current]:before:content-none"
const IN_SURFACE = "bg-transparent! hover:bg-transparent! active:bg-transparent! aria-[current=page]:bg-transparent! aria-[current=page]:before:content-none!"
const TONES: Record<Tone, string> = {
  page: "text-ink-soft hover:bg-selected/60 hover:text-ink active:bg-selected active:text-selected-ink aria-[current=page]:bg-selected aria-[current=page]:font-medium aria-[current=page]:text-selected-ink aria-[current=page]:before:bg-place-mark [&_[data-slot=count]]:bg-ink/9 [&_[data-slot=count]]:text-ink-soft aria-[current=page]:[&_[data-slot=count]]:bg-spot aria-[current=page]:[&_[data-slot=count]]:text-spot-foreground",
  sidebar: `text-sidebar-ink hover:bg-sidebar-selected/70 hover:text-sidebar-selected-ink active:bg-sidebar-selected active:text-sidebar-selected-ink aria-[current=page]:bg-sidebar-selected aria-[current=page]:font-medium aria-[current=page]:text-sidebar-selected-ink aria-[current=page]:before:bg-sidebar-place-mark ${COUNT_PILL_ON_SIDEBAR} aria-[current=page]:[&_[data-slot=count]]:bg-sidebar-place-count aria-[current=page]:[&_[data-slot=count]]:text-sidebar-place-count-ink`,
}
const TONES_FOLLOWED: Record<Tone, string> = {
  page: "text-ink-soft hover:text-ink active:transition-none! active:bg-selected/80 active:text-ink aria-[current=page]:bg-selected aria-[current=page]:font-medium aria-[current=page]:text-selected-ink aria-[current=page]:before:bg-place-mark [&_[data-slot=count]]:bg-ink/9 [&_[data-slot=count]]:text-ink-soft aria-[current=page]:[&_[data-slot=count]]:bg-spot aria-[current=page]:[&_[data-slot=count]]:text-spot-foreground",
  sidebar: `text-sidebar-ink hover:text-sidebar-selected-ink active:transition-none! active:bg-sidebar-selected/80 active:text-sidebar-selected-ink aria-[current=page]:bg-sidebar-selected aria-[current=page]:font-medium aria-[current=page]:text-sidebar-selected-ink aria-[current=page]:before:bg-sidebar-place-mark ${COUNT_PILL_ON_SIDEBAR} aria-[current=page]:[&_[data-slot=count]]:bg-sidebar-place-count aria-[current=page]:[&_[data-slot=count]]:text-sidebar-place-count-ink`,
}
/**
 * A row of the navigation on the sidebar, in form and inks: its height, its padding, its corners, the tint under the
 * pointer and when pressed. The account's row (`SidebarAccount`) is drawn with it, so it is a row like the others.
 */
export const NAV_ROW_ON_SIDEBAR = cn(ROW, TONES.sidebar)
// With the mark that slides, the chosen row leaves its tint and its bar to it: the list container owns the stacking
// context (`isolate`) so the `-z-10` mark glides under every row's icon and words.
const MARKED = "aria-[current=page]:bg-transparent aria-[current=page]:active:bg-transparent aria-[current=page]:before:content-none"
// The mark: the row's tint and corners, and the slim bar in the accent at its start, in the tone of the row.
const MARK = "pointer-events-none absolute inset-0 -z-10 rounded-[inherit] before:absolute before:top-1/2 before:start-0 before:h-3.5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:content-['']"
// The depth of a place: one icon slot (16px) and its gap (8px) further in at each step.
// design-check-ignore-next-line dimension-value: the row's own padding and one or two icon slots with their gap (16px + 8px each)
const LEVEL = { 0: "", 1: "ps-[calc(var(--row-pad)+1.5rem)]", 2: "ps-[calc(var(--row-pad)+3rem)]" } as const
// Where a dragged thing would land: a 2px line in the ink at the top or the bottom edge of the row, or the row lit.
const DROP = cn(
  "relative data-drop:before:pointer-events-none data-drop:before:absolute data-drop:before:inset-x-0 data-drop:before:z-10 data-drop:before:content-['']",
  "data-[drop=before]:before:-top-px data-[drop=before]:before:h-0.5 data-[drop=before]:before:rounded-full data-[drop=before]:before:bg-ink",
  "data-[drop=after]:before:-bottom-px data-[drop=after]:before:h-0.5 data-[drop=after]:before:rounded-full data-[drop=after]:before:bg-ink",
  "data-[drop=inside]:before:inset-y-0 data-[drop=inside]:before:rounded-md data-[drop=inside]:before:ring-2 data-[drop=inside]:before:ring-ink data-[drop=inside]:before:ring-inset",
)
const MARKS: Record<Tone, string> = {
  page: cn(MARK, "bg-selected before:bg-place-mark"),
  sidebar: cn(MARK, "bg-sidebar-selected before:bg-sidebar-place-mark"),
}
// The second line of a row: the muted ink of its tone; on the chosen row, the row's own ink a step quieter (as in `ItemRow`).
const MUTE: Record<Tone, string> = { page: "text-ink-mute", sidebar: "text-sidebar-mute" }

type NavItemOwnProps = {
  /** This row is the place the user is in. */
  current?: boolean | undefined
  /** The icon (an `Icon`): without one the slot stays, empty. */
  icon?: React.ReactNode
  /** What follows the name, at the end of the row: a `Count`. */
  end?: React.ReactNode
  /** A second line under the name, in the muted ink: what the place holds, its state («4 sessions · 4 running»). Not on the rail. */
  description?: React.ReactNode
  /** Controls of the place (a button that adds to it, a menu), beside the row and outside it: the row is itself a button or a link. Not on the rail. */
  actions?: React.ReactNode
  /**
   * How deep the place is: 0 (the default) a place of the navigation, 1 a place inside one (a project in an area), 2 a
   * place inside that (a project in a folder of an area). Each step moves the row in by one icon slot and its gap, so the
   * icons of one level line up under the name of the place that holds them.
   */
  level?: 0 | 1 | 2 | undefined
  /**
   * A place that holds places (an area and its projects): open (`true`) or closed (`false`). The row then has the arrow
   * that opens and closes it, beside it before the other controls, with `aria-expanded`; the app draws the places inside
   * (one `level` deeper) while it is open. Absent: the row holds nothing. Not on the rail.
   */
  expanded?: boolean | undefined
  onExpandedChange?: ((expanded: boolean) => void) | undefined
  /** The name of that arrow, in place of the toolkit's words (`nav.open`, `nav.close` with the row's name). */
  expandLabel?: string | undefined
  /**
   * Where a thing being dragged over the row would land, drawn by the row: `before` a line at its top edge, `after` a line
   * at its bottom edge, `inside` the row lit (dropped into the place). The app follows the drag (its own `onDragOver`,
   * `onDrop` on the row) and says where; absent, nothing is drawn.
   */
  drop?: "before" | "after" | "inside" | undefined
  className?: string | undefined
  children?: React.ReactNode
}

/** A row that acts in the page (`onClick`), or, with `href`, a link. */
export type NavItemProps = NavItemOwnProps &
  (
    | ({ href?: undefined } & Omit<React.ComponentPropsWithRef<"button">, keyof NavItemOwnProps | "type">)
    | ({ href: string } & Omit<React.ComponentPropsWithRef<"a">, keyof NavItemOwnProps>)
  )

function NavItem({ current = false, icon, end, description, actions, level = 0, expanded, onExpandedChange, expandLabel, drop, className, children, ...props }: NavItemProps) {
  const words = useWords()
  const tone = React.useContext(ToneContext)
  const { rail, query, mark, followed, onItemSelect, Turn } = React.useContext(NavContext)
  // The name of the row as text, for the search and for the hint of the rail: a row whose name is not plain text is
  // never hidden by a search, and has no hint.
  const name = typeof children === "string" ? children : undefined
  const twoLines = description !== undefined && !rail
  const holds = expanded !== undefined && !rail
  const withActions = (actions !== undefined || holds) && !rail
  const hidden = query !== "" && name !== undefined && !name.toLowerCase().includes(query)
  // The mark is in the chosen row alone, and only while that row is shown.
  const marked = current && !hidden ? (mark ?? null) : null
  const shared = {
    "data-slot": "nav-item",
    "data-in-surface": withActions ? "" : undefined,
    "aria-current": current ? ("page" as const) : undefined,
    className: cn(ROW, (followed ? TONES_FOLLOWED : TONES)[tone], FOCUS_RING_INSET, "disabled:pointer-events-none disabled:opacity-50", rail && "justify-center px-0", !rail && LEVEL[level], twoLines && "py-1", withActions && cn("min-w-0 flex-1 pe-1", IN_SURFACE), !withActions && marked && MARKED, className),
  }
  const content = (
    <>
      {!withActions && marked ? <marked.Highlight key={marked.id} id={marked.id} className={MARKS[tone]} /> : null}
      <span data-slot="nav-item-icon" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      {twoLines ? (
        <span className="flex min-w-0 flex-1 flex-col">
          <span data-slot="nav-item-label" className="truncate">
            {children}
          </span>
          <span data-slot="nav-item-description" className={cn("truncate text-xs font-normal", current ? "opacity-80" : MUTE[tone])}>
            {description}
          </span>
        </span>
      ) : (
        // On the rail the name stays for screen readers: the row is still named by it.
        <span data-slot="nav-item-label" className={rail ? "sr-only" : "min-w-0 flex-1 truncate"}>
          {children}
        </span>
      )}
      {rail ? null : end}
    </>
  )
  // Follow the native control's activation, including Enter/Space. A row action or
  // a cancelled navigation must leave the drawer open.
  const selected = (event: React.MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.isPropagationStopped() || event.currentTarget.getAttribute("aria-disabled") === "true") return
    onItemSelect?.()
  }
  const row =
    props.href !== undefined ? (
      <a {...props} {...shared} href={props.href} onClick={(event) => { props.onClick?.(event); selected(event) }}>
        {content}
      </a>
    ) : (
      <button type="button" {...props} {...shared} onClick={(event) => { props.onClick?.(event); selected(event) }}>
        {content}
      </button>
    )
  return (
    <li data-slot="nav-item-row" data-drop={drop} hidden={hidden} className={DROP}>
      {withActions ? (
        // Controls sit beside the row button (never nested inside it), inside one unified surface pill so hover and selection never split.
        <div
          data-slot="nav-item-surface"
          data-current={current ? "" : undefined}
          className={cn(SURFACE, (followed ? SURFACE_TONES_FOLLOWED : SURFACE_TONES)[tone], marked && SURFACE_MARKED)}
        >
          {marked ? <marked.Highlight key={marked.id} id={marked.id} className={MARKS[tone]} /> : null}
          {row}
          <div data-slot="nav-item-actions" className="flex shrink-0 items-center gap-0.5 pe-1">
            {holds ? (
              <button
                type="button"
                data-slot="nav-item-expand"
                aria-expanded={expanded}
                aria-label={expandLabel ?? (expanded ? words.nav.close(name ?? "") : words.nav.open(name ?? ""))}
                onClick={() => onExpandedChange?.(!expanded)}
                className={cn("grid size-6 shrink-0 cursor-default place-items-center rounded-md pointer-coarse:size-11", tone === "sidebar" ? "text-sidebar-mute hover:bg-sidebar-ink/10 hover:text-sidebar-ink active:bg-sidebar-ink/15" : "text-ink-mute hover:bg-ink/8 hover:text-ink active:bg-ink/12", FOCUS_RING_INSET)}
              >
                {Turn ? <Turn open={expanded}><Icon name="chevron" className="size-3.5" /></Turn> : <Icon name="chevron" className={cn("size-3.5", expanded && "rotate-90")} />}
              </button>
            ) : null}
            {actions}
          </div>
        </div>
      ) : rail && name !== undefined ? (
        <Tooltip label={name} side="right">
          {row}
        </Tooltip>
      ) : (
        row
      )}
    </li>
  )
}

export { NavItem, NavList }
