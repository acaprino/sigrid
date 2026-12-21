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
// With motion on (`animated` on the `NavList` or the `Sidebar`, or `MotionProvider`) one hover background glides
// between the rows under the pointer. The tint and the bar of the chosen row never travel and never fade: the row
// chosen has them in the frame it becomes current, and the row left loses them in that frame, however far apart the
// two are and whatever the list does around them (the owner's choice of 2026-12-18: a mark that slid from row to row
// crossed the rows between and lagged behind the click).
import * as React from "react"
import { cn } from "../lib/utils"
import { rowActionAttrs } from "../lib/rows"
import { FOCUS_RING_INSET } from "../lib/focus"
import { useMotion, type MotionImpl } from "../internal/motion"
import { HoverFollow } from "../primitives/hover-follow"
import { Icon } from "../icons"
import { useWords } from "../words"
import { Tooltip } from "../primitives/tooltip"
import { Count, type CountProps } from "../primitives/count"

type Tone = "page" | "sidebar"
/** The tone of the rows below: a `NavList` sets it, and so does a `Sidebar` (its rows are on the sidebar). */
export const ToneContext = React.createContext<Tone>("page")

/**
 * What a `Sidebar` tells its rows: `rail` when it is shrunk to its icons (a row then shows its icon alone, with its
 * name as a hint), and what is typed in its search box, in lower case (a row whose name does not hold it is hidden).
 */
export const NavContext = React.createContext<NavRows>({ rail: false, query: "" })

type NavRows = { onItemSelect?: (() => void) | undefined; rail: boolean; query: string; results?: boolean; followed?: boolean | undefined; Turn?: MotionImpl["Turn"] | undefined }

export type NavListProps = {
  /** Name of the navigation for screen readers («Mail folders»). */
  "aria-label": string
  tone?: Tone | undefined
  /** One hover background glides between the rows under the pointer (off by default, never with prefers-reduced-motion). The tint of the chosen row never moves: it is on the row chosen at once. */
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
  const around = React.useContext(NavContext)
  const rows = React.useMemo(() => ({ ...around, followed, Turn: motion?.Turn }), [around, motion, followed])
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
const IN_SURFACE = "bg-transparent! hover:bg-transparent! active:bg-transparent! aria-[current=page]:bg-transparent! aria-[current=page]:before:content-none!"
const TONES: Record<Tone, string> = {
  page: "text-ink-soft hover:bg-selected/60 hover:text-ink active:bg-selected active:text-selected-ink aria-[current=page]:bg-selected aria-[current=page]:font-medium aria-[current=page]:text-selected-ink aria-[current=page]:before:bg-place-mark [&_[data-slot=count]]:bg-ink/9 [&_[data-slot=count]]:text-ink-soft aria-[current=page]:[&_[data-slot=count]]:bg-spot aria-[current=page]:[&_[data-slot=count]]:text-spot-foreground",
  sidebar: `text-sidebar-ink hover:bg-sidebar-selected/70 hover:text-sidebar-selected-ink active:bg-sidebar-selected active:text-sidebar-selected-ink aria-[current=page]:bg-sidebar-selected aria-[current=page]:font-medium aria-[current=page]:text-sidebar-selected-ink aria-[current=page]:before:bg-sidebar-place-mark ${COUNT_PILL_ON_SIDEBAR} aria-[current=page]:[&_[data-slot=count]]:bg-sidebar-place-count aria-[current=page]:[&_[data-slot=count]]:text-sidebar-place-count-ink`,
}
// With the hover glide a row draws no hover tint of its own, and its press and its selection change at once: no
// colour easing (motion.css eases the colours of every button and link while motion is on), so the tint is on the row
// chosen in the frame it becomes current and gone from the row left in that frame. Pressed, the chosen row keeps its tint.
const TONES_FOLLOWED: Record<Tone, string> = {
  page: "text-ink-soft hover:text-ink transition-none! not-aria-[current=page]:active:bg-selected/80 not-aria-[current=page]:active:text-ink aria-[current=page]:bg-selected aria-[current=page]:font-medium aria-[current=page]:text-selected-ink aria-[current=page]:before:bg-place-mark [&_[data-slot=count]]:bg-ink/9 [&_[data-slot=count]]:text-ink-soft aria-[current=page]:[&_[data-slot=count]]:bg-spot aria-[current=page]:[&_[data-slot=count]]:text-spot-foreground",
  sidebar: `text-sidebar-ink hover:text-sidebar-selected-ink transition-none! not-aria-[current=page]:active:bg-sidebar-selected/80 not-aria-[current=page]:active:text-sidebar-selected-ink aria-[current=page]:bg-sidebar-selected aria-[current=page]:font-medium aria-[current=page]:text-sidebar-selected-ink aria-[current=page]:before:bg-sidebar-place-mark ${COUNT_PILL_ON_SIDEBAR} aria-[current=page]:[&_[data-slot=count]]:bg-sidebar-place-count aria-[current=page]:[&_[data-slot=count]]:text-sidebar-place-count-ink`,
}
/**
 * A row of the navigation on the sidebar, in form and inks: its height, its padding, its corners, the tint under the
 * pointer and when pressed. The account's row (`SidebarAccount`) is drawn with it, so it is a row like the others.
 */
export const NAV_ROW_ON_SIDEBAR = cn(ROW, TONES.sidebar)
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
  /** Overrides look.rowActions. True reveals secondary actions on hover or focus, false keeps them visible. Touch always shows them. */
  contextualActions?: boolean | undefined
  /** Represent a nonzero trailing Count with a dot and its accessible description on the rail. */
  railIndicator?: boolean | undefined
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
  /** Child NavItems available to search even while this branch is shut. Give each child its normal level. */
  items?: React.ReactNode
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

function NavItem({ current = false, icon, end, description, actions, contextualActions, railIndicator, level = 0, expanded, items, onExpandedChange, expandLabel, drop, className, children, ...props }: NavItemProps) {
  const words = useWords()
  const tone = React.useContext(ToneContext)
  const rows = React.useContext(NavContext)
  const { rail, query, results, followed, onItemSelect, Turn } = rows
  // The name of the row as text, for the search and for the hint of the rail: a row whose name is not plain text is
  // never hidden by a search, and has no hint.
  const name = typeof children === "string" ? children : undefined
  const twoLines = description !== undefined && !rail
  const holds = expanded !== undefined && !rail && !results && !(items && query)
  const withActions = (actions !== undefined || holds) && !rail && !results
  const hidden = query !== "" && name !== undefined && !name.toLowerCase().includes(query)
  // Keep the destination's name stable when a live count changes. The dot is its description on the rail.
  const countId = React.useId()
  const count = rail && railIndicator && React.isValidElement<CountProps>(end) && end.type === Count ? end.props : null
  const amount = count?.value
  const counted = amount != null && amount !== "" && (amount !== 0 || count?.showZero)
  const unit = counted && typeof count?.label === "function" ? count.label(amount) : count?.label
  const value = typeof amount === "number" && counted && count?.format ? count.format(amount) : amount
  const countDescription = counted ? [value, unit].filter(part => part != null).join(" ") : undefined
  const hint = countDescription && name ? name + " · " + countDescription : name
  const shared = {
    "aria-describedby": counted ? [props["aria-describedby"], countId].filter(Boolean).join(" ") : props["aria-describedby"],
    // The result is a second link to a place. A ref or an explicit DOM id belongs to the original row alone.
    ...(results ? { id: undefined, ref: undefined } : {}),
    "data-slot": "nav-item",
    "data-level": level > 0 ? level : undefined,
    "data-in-surface": withActions ? "" : undefined,
    "aria-current": current ? ("page" as const) : undefined,
    className: cn(ROW, (followed ? TONES_FOLLOWED : TONES)[tone], FOCUS_RING_INSET, "disabled:pointer-events-none disabled:opacity-50", rail && "justify-center px-0", !rail && LEVEL[level], twoLines && "py-1", withActions && cn("min-w-0 flex-1 pe-1", IN_SURFACE), className),
  }
  const content = (
    <>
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
      {rail ? counted && (
        <span id={countId} aria-hidden="true" data-slot="nav-item-indicator" className="absolute end-1 top-1 size-1.5 rounded-full bg-sidebar-place-mark forced-colors:bg-[CanvasText]">
          <span className="sr-only">{countDescription}</span>
        </span>
      ) : end}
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
  const line = (
    <li data-slot="nav-item-row" data-drop={drop} hidden={hidden} className={DROP}>
      {withActions ? (
        // Controls sit beside the row button (never nested inside it), inside one unified surface pill so hover and selection never split.
        <div
          data-slot="nav-item-surface"
          data-current={current ? "" : undefined}
          className={cn(SURFACE, (followed ? SURFACE_TONES_FOLLOWED : SURFACE_TONES)[tone])}
        >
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
            {contextualActions !== false && actions ? <span {...rowActionAttrs(contextualActions, "group")} className="flex items-center gap-0.5">{actions}</span> : actions}
          </div>
        </div>
      ) : rail && hint !== undefined ? (
        <Tooltip label={hint} side="right">
          {row}
        </Tooltip>
      ) : (
        row
      )}
    </li>
  )
  if (!items || !(expanded || query || results)) return line
  // Revealing search hits never mutates the saved expansion. Choosing a hit opens only its own ancestors.
  const nested = !expanded && onExpandedChange ? {
    ...rows,
    onItemSelect: () => { onExpandedChange(true); onItemSelect?.() },
  } : rows
  return <>{line}<NavContext.Provider value={nested}>{items}</NavContext.Provider></>
}

export { NavItem, NavList }
