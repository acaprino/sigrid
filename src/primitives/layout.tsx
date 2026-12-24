// The layout of a screen with no class of the app's own: a pile, a wrapping row, two groups at the two ends of a row, an
// automatic grid, a spacer, a part's own place among the others, a named section, an area that scrolls, the body of a
// page (or a page of exactly one screen, `Page fit`), and the weight of a line of text.
// Every space is a step of the scale (`Space`: xs 4, sm 8, md 12, lg 16, xl 24px for a screen that is worked in; 2xl 32,
// 3xl 48, 4xl 64px for a page of a few large parts, such as a welcome). No part takes a class or a style, and
// one passed in spite of the types is dropped: an app that lays out a screen with these writes no class (the owner's
// rule of 2026-11-23: an app has no interface code of its own).
// After Imago's helpers (`im-stack`, `im-cluster`, `im-split`, `im-auto-grid`, `im-spacer`, `im-section`, `im-scroll`,
// `im-page-content`, `im-muted`, `im-caption`, `im-kicker`, `im-readout`). The pile is `Column`: «Stack» names a view
// of an app, which the toolkit does not carry (test/build.test.ts).
// `Column fill` is a pile as tall as the region that holds it, so that one of its parts (a `GraphCanvas fill`, a
// `VirtualList fill`, an `Empty fill`) takes the height the others leave, with no class of the app's. With a canvas in
// it, it is never shorter than what its parts need, so the canvas at its floor covers nothing that follows the pile.
// `Column width` keeps a pile to the width of a column of text or of content, centred; `Cluster wrap={false}` keeps a
// row on one line (an avatar and its words); `Text` also has the soft ink of running text, the strong words of a line
// and the 13px note beside a title; it is cut to one line with its whole as a hint (`truncate`), set in the monospace
// face and selectable (`mono`: a path, an id), in a status colour beside its word (`tone`), or for screen readers only
// (`srOnly`). `TextList` is a list of lines with bullets or numbers.
// `Cell` is one part's own place where the pile, the row or the grid decides for all: it lines up by itself (`align`),
// takes the room the others leave (`grow`), or is two columns wide or a whole row of a `Grid` (`span`).
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { AppShellContext } from "../internal/frame"
import { lockDocumentOverscroll } from "../internal/overscroll"
import { useInteraction } from "../internal/interaction"
import { moves, useMotionAllowed } from "../internal/motion"
import { MOTION_RESIST, rubberBand } from "../internal/motion-registry"
import { watchEllipsis, watchHeading } from "../internal/typography"
import { Icon } from "../icons"
import { useWords } from "../words"
import type { BadgeTone } from "./badge"

/**
 * A step of the spacing scale: 4, 8, 12, 16 or 24px (`xs` to `xl`) between the parts of a screen that is worked in, and
 * 32, 48 or 64px (`2xl`, `3xl`, `4xl`) between the few large parts of a page that is read once (a welcome, a first
 * run), where the room is what tells them apart. A list, a form or a panel stays within `xl`, and a region with
 * nothing in it yet is an `Empty`, which has its own room.
 */
export type Space = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl"
// Whole class names, so that Tailwind finds them in this file.
const GAP: Record<Space, string> = { xs: "gap-1", sm: "gap-2", md: "gap-3", lg: "gap-4", xl: "gap-6", "2xl": "gap-8", "3xl": "gap-12", "4xl": "gap-16" }
const PAD: Record<Space, string> = { xs: "p-1", sm: "p-2", md: "p-3", lg: "p-4", xl: "p-6", "2xl": "p-8", "3xl": "p-12", "4xl": "p-16" }
// How far a quiet row or button may reach into the space of an area that scrolls, which cuts what goes past it.
const REACH: Partial<Record<Space, string>> = { xs: "[--edge-reach:0.25rem]", sm: "[--edge-reach:0.5rem]", md: "[--edge-reach:0.75rem]" }

/** What a part of the layout hands to its element: its id, its role, its `aria-*` and `data-*`; never a class or a style. */
export type LayoutAttributes = Omit<React.HTMLAttributes<HTMLElement>, "className" | "style" | "children">
/** The element a pile or a row is: a `div`, or the element its content asks for (a list, a list item, a section, an aside). */
export type LayoutElement = "div" | "section" | "aside" | "nav" | "ul" | "ol" | "li"

/** The attributes passed on, without a class or a style an app passed in spite of the types (from JavaScript, or a cast). */
function own(props: LayoutAttributes): LayoutAttributes {
  const { className: _class, style: _style, ...rest } = props as LayoutAttributes & { className?: unknown; style?: unknown }
  return rest
}

// A list keeps its role: Tailwind takes the bullets away, and some screen readers then stop calling it a list.
const listRole = (as: LayoutElement) => (as === "ul" || as === "ol" ? "list" : undefined)

const ALIGN = { stretch: "items-stretch", start: "items-start", center: "items-center", end: "items-end" } as const
// The widest a pile grows, centred in its place: a compact form (384px), a column of text (65 characters) or a column of content that reads as
// one (a list with a field over it, a message), 768px.
const WIDTH = { form: "mx-auto w-full max-w-sm", prose: "mx-auto w-full max-w-prose", page: "mx-auto w-full max-w-3xl" } as const
// A pile that fills: the whole height of a region that is a block (`h-full`), what the other parts leave of one that is
// a pile (`flex-1`), and it gives way (`min-h-0`), so a list in it scrolls instead of pushing.
const FILL = "h-full min-h-0 flex-1"
// With a canvas that fills in it, however deep, it gives way only down to what its parts need (`min-h-min`), and the
// region scrolls. With `min-h-0` alone a pile in a pile (or in the body of a `Page fit`) shrinks below the canvas's floor:
// the canvas overflows it and is painted over what follows the pile, which is laid out from the pile's own end, so no
// scrolling uncovers it; and in a block the pile ends before its parts do, so its padding at the foot is lost. `:has`
// reads every depth because each pile around the canvas must hold it.
// Not on every pile that fills, nor beside a part that scrolls by itself: a min-content counts that part whole, so the
// pile would be as tall as the list, and the list would draw every row and never scroll. Such a pile gives way as ever.
const HOLDS_CANVAS =
  "[&:has([data-slot=graph][data-fill]):not(:has([data-slot=virtual-list],[data-slot=scroll-area],[data-slot=content-split],[data-slot=tree],[data-slot=panel]))]:min-h-min"
// A field that is a part of the pile itself keeps its height: a height that is set is one a pile short of room takes from.
const FIELDS_KEEP = "[&>:is([data-slot=input],[data-slot=input-group],[data-slot=select-trigger],[data-slot=date-field])]:shrink-0"
const JUSTIFY = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between" } as const

export type ColumnProps = LayoutAttributes & {
  /** The space between its parts (default `sm`). */
  gap?: Space | undefined
  /** The space inside its edges. Absent: none. */
  pad?: Space | undefined
  /** How its parts sit across it: stretched to its width (the default), or at its start, centre or end. */
  align?: keyof typeof ALIGN | undefined
  /** The element it is: a `div` (the default), or a list, a list item, a section, an aside, a navigation. A list keeps `role="list"`. */
  as?: LayoutElement | undefined
  /** The widest it grows, centred in its place: `form` a compact form (384px), `prose` a column of text (about 65 characters), `page` a column of content that reads as one (768px). Absent: as wide as its place. */
  width?: keyof typeof WIDTH | undefined
  /**
   * As tall as the region that holds it, which gives it its height (the content of the frame, a pane, the body of a
   * `Page fit`, another `Column fill`): a part of it that fills (`GraphCanvas`, `VirtualList`, `Empty`, a `Column`)
   * takes the height its other parts leave. With a `GraphCanvas` that fills in it, it is never shorter than what its
   * parts need: the region scrolls, and the canvas covers nothing that follows. Absent: as tall as its parts.
   */
  fill?: boolean | undefined
  /**
   * Override text selection inside this column (`data-selectable`): `true` enables selecting and copying even inside a
   * desktop or native `AppShell`, `false` disables selection even on the web or inside a selectable container, and
   * omitted inherits from the surrounding region.
   */
  selectable?: boolean | undefined
  children?: React.ReactNode
}

/** A pile of parts, one under the other. */
function Column({ gap = "sm", pad, align = "stretch", as = "div", width, fill = false, selectable, children, ...props }: ColumnProps) {
  const Tag = as
  const selectableAttr = selectable === false ? "false" : selectable ? "" : undefined
  return (
    <Tag role={listRole(as)} {...own(props)} data-slot="column" data-fill={fill || undefined} {...(selectableAttr !== undefined && { "data-selectable": selectableAttr })} className={cn("flex min-w-0 flex-col", GAP[gap], pad && PAD[pad], ALIGN[align], width && WIDTH[width], fill && [FILL, HOLDS_CANVAS, FIELDS_KEEP])}>
      {children}
    </Tag>
  )
}

export type ClusterProps = LayoutAttributes & {
  /** The space between its parts, across and down when they wrap (default `sm`). */
  gap?: Space | undefined
  /** The space inside its edges. Absent: none. */
  pad?: Space | undefined
  /** Where the parts gather along the row (default `start`). */
  justify?: keyof typeof JUSTIFY | undefined
  /** How they line up across the row (default `center`). */
  align?: keyof typeof ALIGN | undefined
  /** The element it is: a `div` (the default), or a list, a list item, a section, an aside, a navigation. A list keeps `role="list"`. */
  as?: LayoutElement | undefined
  /** False: one line whatever the width (an avatar and the words beside it); a part that can give way (a `Column`, a `Text`) narrows and wraps its own words. Default true. */
  wrap?: boolean | undefined
  /** As tall as the region that holds it, which gives it its height (the content of the frame, a pane, a `Column fill`): a row of a part that
   *  fills (a `Terminal`) and what stands beside it (an `OverviewStrip`), in a `Column fill` with other parts, takes the height they leave.
   *  The parts line up across it as `align` says, `stretch` for a part that is as tall as the row. Absent: as tall as its parts. */
  fill?: boolean | undefined
  children?: React.ReactNode
}

/** A row of parts side by side that wraps to the next line when the room runs out: buttons, fields, chips. */
function Cluster({ gap = "sm", pad, justify = "start", align = "center", as = "div", wrap = true, fill = false, children, ...props }: ClusterProps) {
  const Tag = as
  return (
    <Tag role={listRole(as)} {...own(props)} data-slot="cluster" data-fill={fill || undefined} data-wrap={wrap ? "" : undefined} className={cn("flex min-w-0", wrap ? "flex-wrap" : "flex-nowrap", GAP[gap], pad && PAD[pad], JUSTIFY[justify], ALIGN[align], fill && FILL)}>
      {children}
    </Tag>
  )
}

export type SplitProps = LayoutAttributes & {
  /** The space kept between the two groups, and between the lines when they wrap (default `md`). */
  gap?: Space | undefined
  /** The space inside its edges. Absent: none. */
  pad?: Space | undefined
  /** The element it is: a `div` (the default), or a list, a list item, a section, an aside, a navigation. A list keeps `role="list"`. */
  as?: LayoutElement | undefined
  /** Two parts: the first at the start of the row, the second at its end (a title and its action). */
  children?: React.ReactNode
}

/** Two groups at the two ends of one row, such as a heading and its action; on a narrow width the second goes under. */
function Split({ gap = "md", pad, as = "div", children, ...props }: SplitProps) {
  const Tag = as
  return (
    <Tag role={listRole(as)} {...own(props)} data-slot="split" className={cn("flex min-w-0 flex-wrap items-center justify-between", GAP[gap], pad && PAD[pad])}>
      {children}
    </Tag>
  )
}

// The column tracks are custom properties of theme.css: `repeat(auto-fit, minmax(min(<width>, 100%), 1fr))` by default,
// or `auto-fill` with `stretch={false}` so a sparse row keeps empty tracks instead of widening its items across the page.
const COLUMNS = { xs: "grid-cols-(--grid-columns-xs)", sm: "grid-cols-(--grid-columns-sm)", md: "grid-cols-(--grid-columns-md)", lg: "grid-cols-(--grid-columns-lg)" } as const
const COLUMNS_FILL = { xs: "grid-cols-(--grid-columns-xs-fill)", sm: "grid-cols-(--grid-columns-sm-fill)", md: "grid-cols-(--grid-columns-md-fill)", lg: "grid-cols-(--grid-columns-lg-fill)" } as const
// A cell two columns wide (`Cell span={2}`). A span wider than the grid would make a column of its own and push the
// grid out of its place, so the cell is two columns wide only where the grid has two: the grid measures itself (a
// container, and only when it holds such a cell, so every other grid is as it was) and the cell reads that width. The
// widths are two columns of the grid's minimum and the widest gap of the scale (4rem): with a narrower gap the grid
// has its second column a little before the cell takes it, never after.
const MEASURED = "has-[>[data-span]]:@container"
const SPAN_TWO = {
  xs: "@[20rem]:[&>[data-span='2']]:col-span-2",
  sm: "@[28rem]:[&>[data-span='2']]:col-span-2",
  md: "@[38rem]:[&>[data-span='2']]:col-span-2",
  lg: "@[52rem]:[&>[data-span='2']]:col-span-2",
} as const

export type GridProps = LayoutAttributes & {
  /** The narrowest a column may be before the grid takes one column fewer: `xs` 8rem, `sm` 12rem, `md` 17rem (the default), `lg` 24rem. */
  min?: keyof typeof COLUMNS | undefined
  /** Cap a row even on wide screens. The minimum still wins on a phone. */
  maxColumns?: number | undefined
  /** The space between the cells (default `md`). */
  gap?: Space | undefined
  /** False: keep empty column tracks (`auto-fill`) so a row with fewer items than columns keeps the same column width instead of stretching across the page. Default true. */
  stretch?: boolean | undefined
  /** The element it is: a `div` (the default), or a list, a list item, a section, an aside, a navigation. A list keeps `role="list"`. */
  as?: LayoutElement | undefined
  children?: React.ReactNode
}

/**
 * Cells in as many columns as the width holds, each at least `min` wide: tiles and panels that reflow with the window.
 * Every part is one cell; one that asks for more room than the others (a chart among numbers) is a `Cell` with `span`.
 */
function Grid({ min = "md", maxColumns, gap = "md", stretch = true, as = "div", children, ...props }: GridProps) {
  const Tag = as
  const limit = maxColumns && Number.isFinite(maxColumns) ? Math.max(1, Math.floor(maxColumns)) : undefined
  const width = { xs: 8, sm: 12, md: 17, lg: 24 }[min]
  const space = { xs: 1, sm: 2, md: 3, lg: 4, xl: 6, "2xl": 8, "3xl": 12, "4xl": 16 }[gap]
  const tracks = limit && `repeat(${stretch ? "auto-fit" : "auto-fill"}, minmax(min(100%, max(${width}rem, (100% - var(--spacing) * ${space * (limit - 1)}) / ${limit})), 1fr))`
  return (
    <Tag role={listRole(as)} {...own(props)} data-slot="grid" style={tracks ? { gridTemplateColumns: tracks } : undefined}
      className={cn("grid min-w-0", stretch ? COLUMNS[min] : COLUMNS_FILL[min], GAP[gap], MEASURED, limit !== 1 && SPAN_TWO[min])}>
      {children}
    </Tag>
  )
}

/** The empty room that pushes what follows it to the end of a row. */
function Spacer() {
  return <span aria-hidden="true" data-slot="spacer" className="flex-auto" />
}

const SELF = { stretch: "self-stretch", start: "self-start", center: "self-center", end: "self-end" } as const
// It takes the room the others leave, along the row or down the pile, and gives way (a long word in it wraps, a list
// in it scrolls) instead of pushing the others out.
const GROW = "min-h-0 flex-1"
// In a `Cluster` that wraps it first asks for a width of its own (its flex basis), so the row breaks before it when
// less is left, instead of squeezing it to nothing; on a line of its own narrower than that it still gives way. A pile,
// a grid, a `Split` and a row that keeps to one line are as they were: there it starts from nothing and takes what is
// left. The widths are the narrowest columns of a `Grid` (12, 17 and 24rem).
const GROW_MIN = {
  sm: "[[data-slot=cluster][data-wrap]>&]:basis-48",
  md: "[[data-slot=cluster][data-wrap]>&]:basis-68",
  lg: "[[data-slot=cluster][data-wrap]>&]:basis-96",
} as const

export type CellProps = LayoutAttributes & {
  /**
   * How this part alone lines up across its row or pile, whatever the others do: at the start, the centre or the end, or
   * stretched. In a `Cluster` that is up and down (an avatar at the top of a message that runs to four lines); in a
   * `Column`, side to side; in a `Grid`, up and down in its cell. Absent: as the row, the pile or the grid says.
   */
  align?: keyof typeof SELF | undefined
  /**
   * It takes the room the other parts leave: the width in a `Cluster`, the height in a `Column fill`. `Spacer` leaves
   * that room empty; this fills it with a part. With two in one row they share it evenly. In a `Cluster` that wraps
   * it keeps at least `min` beside the others, and goes to a line of its own when the row has less left.
   */
  grow?: boolean | undefined
  /**
   * With `grow`, in a `Cluster` that wraps: the width it asks for before the row breaks, `sm` 12rem (the default), `md`
   * 17rem, `lg` 24rem (the narrowest columns of a `Grid`). A row that keeps to one line, a pile and a grid ignore it.
   */
  min?: keyof typeof GROW_MIN | undefined
  /**
   * In a `Grid`: `2`, two columns wide where the grid has two, and one where it has one (a chart among numbers);
   * `"full"`, the whole row at any width (a heading or a note between the rows of cells). Absent: one column.
   */
  span?: 2 | "full" | undefined
  /** The element it is: a `div` (the default), or a list item, a section, an aside, a navigation, a list. A list keeps `role="list"`. */
  as?: LayoutElement | undefined
  children?: React.ReactNode
}

/**
 * One part's own place in a `Cluster`, a `Column` or a `Grid`, where the row, the pile or the grid decides for all
 * its parts: it lines up by itself, takes the room the others leave, or is wider than a column of the grid. A part
 * that sits as the others do needs none.
 */
function Cell({ align, grow = false, min = "sm", span, as = "div", children, ...props }: CellProps) {
  const Tag = as
  return (
    <Tag role={listRole(as)} {...own(props)} data-slot="cell" data-span={span} className={cn("min-w-0", align && SELF[align], grow && [GROW, GROW_MIN[min]], span === "full" && "col-span-full")}>
      {children}
    </Tag>
  )
}

// `title` is the heading here, not the HTML attribute of a hint.
export type SectionProps = Omit<LayoutAttributes, "title"> & {
  /** The heading: the name of the section, and of its region for a screen reader. */
  title: React.ReactNode
  /** The level of the heading: 2 (the default) for a part of a page, 3 or 4 for a part inside one. */
  level?: 2 | 3 | 4 | undefined
  /** Optional icon before the heading (an `Icon`). Omit so the heading aligns flush at 0px with the content below it. */
  icon?: React.ReactNode
  /** At the end of the heading's row: an action on the whole section, a count. */
  end?: React.ReactNode
  /** Draws a quiet top hairline above the section (for flat sections on reading/log pages). */
  hairline?: boolean | undefined
  /** The space under the heading and between the parts (default `sm`). */
  gap?: Space | undefined
  children?: React.ReactNode
}

/** A named part of a page: a heading with its icon, and under it the parts. It is a region named by its heading. */
function Section({ title, level = 2, icon, end, hairline = false, gap = "sm", children, ...props }: SectionProps) {
  const id = React.useId()
  const Heading = `h${level}` as "h2" | "h3" | "h4"
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  return (
    <section aria-labelledby={id} {...own(props)} data-slot="section" data-hairline={hairline ? "" : undefined} className={cn("flex min-w-0 flex-col", hairline && "border-t border-line pt-4", GAP[gap])}>
      <div data-slot="section-heading" className="flex min-w-0 items-center gap-2">
        {hasIcon ? (
          <span aria-hidden="true" data-slot="section-icon" className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
        <Heading ref={watchHeading} id={id} className={cn("min-w-0 flex-1 text-balance text-ink", level === 2 ? "type-subheading" : "type-headline")}>
          {title}
        </Heading>
        {end}
      </div>
      {children}
    </section>
  )
}

/** Default vertical pull distance (px) required to arm `ScrollArea onRefresh`. */
const REFRESH_THRESHOLD_DEFAULT = 72
/** Minimum finger travel (px) before locking pull-to-refresh against horizontal swipes. */
const REFRESH_AXIS_SLOP = 8
const REFRESH_ERROR_MS = 4000

export type ScrollAreaProps = LayoutAttributes & {
  /** Its name for a screen reader: an area that scrolls is a stop of the keyboard, so it is named. */
  "aria-label": string
  /** Never taller than about half the window, so a long list does not push the rest of the page away. */
  bounded?: boolean | undefined
  /** Fill the full height of its parent region (e.g. inside `AppShell` content). */
  fill?: boolean | undefined
  /** The space inside its edges. Absent: none. */
  pad?: Space | undefined
  /**
   * Optional pull-to-refresh callback for touch screens: dragging downward past `refreshThreshold` while scrolled to
   * the top arms the gesture, emits a `detent` cue, and runs `onRefresh` on release. Return the request's promise.
   * A throw or rejection reports the failure and allows another pull immediately.
   */
  onRefresh?: (() => void | Promise<void>) | undefined
  /** Damped pull distance (px) required to arm refresh (default `72`). */
  refreshThreshold?: number | undefined
  /** Custom status label announced while refreshing; defaults to `WordsProvider` refresh words. */
  refreshLabel?: string | undefined
  children?: React.ReactNode
}

/** An area that scrolls by itself: reached with Tab and scrolled with the arrows, as a region named for screen readers. */
function ScrollArea({ bounded = false, fill = false, pad, onRefresh, refreshThreshold = REFRESH_THRESHOLD_DEFAULT, refreshLabel, children, ...props }: ScrollAreaProps) {
  const words = useWords()
  const { emit } = useInteraction()
  const motion = useMotionAllowed()
  const bodyRef = React.useRef<HTMLDivElement | null>(null)
  const gesture = React.useRef<{ x: number; y: number; axis: "x" | "y" | null; pulled: number; armed: boolean } | null>(null)
  const [pull, setPull] = React.useState(0)
  const [refresh, setRefresh] = React.useState<"idle" | "pending" | "failed">("idle")
  const refreshing = refresh === "pending"
  const failed = refresh === "failed"
  const [settling, setSettling] = React.useState(false)
  const mounted = React.useRef(true)

  React.useEffect(() => {
    if (!failed) return
    const timer = setTimeout(() => setRefresh("idle"), REFRESH_ERROR_MS)
    return () => clearTimeout(timer)
  }, [failed])

  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // `scroll-p-1` keeps the ring of a control reached with Tab whole at the edge (2px, 2px outside the control), as in the
  // toolkit's other scrolling bodies.
  if (!onRefresh) {
    return (
      <div role="region" tabIndex={0} {...own(props)} data-slot="scroll-area" className={cn("relative min-h-0 min-w-0 overflow-auto overscroll-x-contain overscroll-held scroll-p-1", fill && "h-full flex-1", bounded && "max-h-(--scroll-bounded)", pad && PAD[pad], pad && REACH[pad], FOCUS_RING_INSET)}>
        {children}
      </div>
    )
  }

  const threshold = Math.max(32, refreshThreshold)
  const maxPull = Math.round(threshold * 1.4)
  const progress = Math.min(1, pull / threshold)
  const armed = pull >= threshold

  const resetBody = (withSpring: boolean) => {
    const body = bodyRef.current
    if (body) body.style.transform = ""
    setSettling(withSpring && motion && moves("rubber"))
    setPull(0)
  }

  const handleTouchCancel = () => {
    const hadPull = (gesture.current?.pulled ?? 0) > 0
    gesture.current = null
    if (hadPull) resetBody(true)
  }

  const handleTouchStart: React.TouchEventHandler<HTMLDivElement> = (e) => {
    if (e.touches.length !== 1) return handleTouchCancel()
    if (refreshing || e.currentTarget.scrollTop > 0) return
    if (e.target instanceof Element && e.target.closest("[data-swipe-own]")) return
    const t = e.touches[0]!
    setSettling(false)
    gesture.current = { x: t.clientX, y: t.clientY, axis: null, pulled: 0, armed: false }
  }

  const handleTouchMove: React.TouchEventHandler<HTMLDivElement> = (e) => {
    const g = gesture.current
    const t = e.touches[0]
    if (!g || !t || refreshing) return
    const dx = Math.abs(t.clientX - g.x)
    const dy = t.clientY - g.y
    if (g.axis === null) {
      if (dx < REFRESH_AXIS_SLOP && Math.abs(dy) < REFRESH_AXIS_SLOP) return
      g.axis = dx > Math.abs(dy) ? "x" : "y"
    }
    if (g.axis === "x") return
    if (e.currentTarget.scrollTop > 0 || dy <= 0) {
      if (g.pulled > 0) {
        g.pulled = 0
        g.armed = false
        if (bodyRef.current) bodyRef.current.style.transform = ""
        setPull(0)
      }
      return
    }
    const damped = Math.round(rubberBand(dy, 0, maxPull, MOTION_RESIST.rubber))
    if (failed) setRefresh("idle")
    g.pulled = damped
    if (bodyRef.current) bodyRef.current.style.transform = `translate3d(0,${damped}px,0)`
    const nowArmed = damped >= threshold
    if (nowArmed && !g.armed) {
      g.armed = true
      emit({ kind: "detent", source: "pointer", tone: "detent", label: refreshLabel ?? words.shell.releaseToRefresh })
    } else if (!nowArmed && g.armed) {
      g.armed = false
    }
    setPull(damped)
  }

  const handleTouchEnd: React.TouchEventHandler<HTMLDivElement> = async () => {
    const g = gesture.current
    gesture.current = null
    if (!g || g.axis !== "y") return
    if (g.pulled >= threshold && !refreshing) {
      resetBody(true)
      setRefresh("pending")
      try {
        await onRefresh()
        if (mounted.current) setRefresh("idle")
      } catch (error) {
          if (!mounted.current) return
          setRefresh("failed")
        emit({ kind: "reject", source: "pointer", tone: "reject", label: props["aria-label"], error })
      }
      return
    }
    if (g.pulled > 0) resetBody(true)
  }

  const statusText = failed ? (words.shell.refreshFailed ?? "Could not refresh") : refreshing
    ? (refreshLabel ?? words.shell.refreshing ?? "Refreshing…")
    : armed
      ? (words.shell.releaseToRefresh ?? "Release to refresh")
      : (words.shell.pullToRefresh ?? "Pull to refresh")
  const showIndicator = pull > REFRESH_AXIS_SLOP || refreshing || failed

  return (
    <div
      role="region"
      tabIndex={0}
      {...own(props)}
      data-slot="scroll-area"
      data-refreshing={refreshing ? "" : undefined}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      className={cn("relative min-h-0 min-w-0 overflow-auto overscroll-x-contain overscroll-held scroll-p-1", fill && "h-full flex-1", bounded && "max-h-(--scroll-bounded)", pad && PAD[pad], pad && REACH[pad], FOCUS_RING_INSET)}
    >
      <div
        role="status"
        aria-atomic="true"
        data-slot="scroll-area-refresh"
        data-state={!showIndicator ? "idle" : failed ? "failed" : refreshing ? "refreshing" : armed ? "armed" : "pulling"}
        className={showIndicator ? cn("pointer-events-none z-20 mx-auto flex w-fit items-center gap-2 rounded-full bg-raised px-3 py-2 text-xs font-medium text-ink shadow-sm",
          !failed && "sticky top-2 -mb-8") : "sr-only"}
      >
        {showIndicator && <>
          <span
            aria-hidden="true"
            data-slot="scroll-area-refresh-icon"
            style={{ transform: pull && motion && moves("detent") ? `rotate(${Math.round(progress * 180)}deg)` : undefined }}
            className="inline-flex size-3.5 items-center justify-center text-ink-soft"
          >
            <Icon name={failed ? "error" : "refresh"} />
          </span>
          <span>{statusText}</span>
        </>}
      </div>
      <div ref={bodyRef} data-slot="scroll-area-body" data-settling={settling ? "" : undefined} className="min-h-full min-w-0">
        {children}
      </div>
    </div>
  )
}

export type PageProps = LayoutAttributes & {
  /**
   * One screen and no more (a screen worked through one item at a time: sort, triage, a step). The page is as tall as
   * what the person sees: in an `AppShell` its content, elsewhere `--fit-height` (the visible height less the bottom
   * bar's room). `header` and `footer` keep their height and the body between them is the part that gives way: a large
   * text, a small phone, the keyboard or a phone lying down make the body scroll, never the document, which does not
   * bounce or pull to refresh while the page is shown.
   */
  fit?: boolean | undefined
  /** At the head: the title, a switch, a count. In a `fit` page it never gives way. */
  header?: React.ReactNode
  /** At the foot: the answers, the solid one last (R3). In a `fit` page it never gives way and stays in sight. */
  footer?: React.ReactNode
  /**
   * As wide as the region, with the same margins: a dashboard, a board, a table of many columns, which use a large
   * screen instead of leaving it empty. Absent: the body stops at `--content-max`, the width a page is read at.
   */
  wide?: boolean | undefined
  children?: React.ReactNode
}

// The margins of a page and the space between its sections follow the active theme's room dial (`--page-pad`,
// `--page-gap` in theme.css; 24px each by default).
const PAGE = "mx-auto flex w-full min-w-0 flex-col p-(--page-pad)"

/**
 * The body of a page in the content region: as wide as the content may be (`--content-max`), centred, with its margins
 * and the sections spaced `xl` apart. With `wide`, as wide as the region (a dashboard). With `fit`, one screen exactly, the body giving way between its head and its foot.
 * The margins are the same with or without `fit`, so what is at the head stays where it is when a page turns to fit.
 */
function Page({ fit = false, wide = false, header, footer, children, ...props }: PageProps) {
  const framed = React.useContext(AppShellContext) !== undefined
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (!fit || !ref.current) return
    return lockDocumentOverscroll(ref.current.ownerDocument, "y")
  }, [fit])
  const base = cn(PAGE, wide ? "@container/content" : "max-w-(--content-max)")
  if (!fit) {
    return (
      <div {...own(props)} data-slot="page" data-wide={wide ? "" : undefined} className={cn(base, "gap-(--page-gap)")}>
        {header}
        {children}
        {footer}
      </div>
    )
  }
  return (
    <div ref={ref} {...own(props)} data-slot="page" data-fit="" data-wide={wide ? "" : undefined} className={cn(base, "gap-4", framed ? "h-full" : "h-(--fit-height)")}>
      {header ? (
        <div data-slot="page-header" className="flex shrink-0 flex-col gap-3">
          {header}
        </div>
      ) : null}
      <div data-slot="page-body" className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-held">
        {children}
      </div>
      {footer ? (
        <div data-slot="page-footer" className="flex shrink-0 flex-col gap-3">
          {footer}
        </div>
      ) : null}
    </div>
  )
}

const TEXT = {
  body: "",
  soft: "text-ink-soft",
  strong: "font-medium",
  muted: "text-ink-mute",
  note: "text-xs text-ink-mute",
  caption: "text-2xs text-ink-mute",
  kicker: "text-2xs font-medium text-ink-mute",
} as const

export type TextProps = LayoutAttributes & {
  /**
   * `body` (the default) is the text around it; `soft`: running text, the body of a message or a paragraph under a title;
   * `strong`: the words that carry a line (a name, a subject), at medium weight in the colour of the line; `muted`: words of less
   * weight, in the muted ink; `note`: a 13px muted line beside or under a title (a date, an address); `caption`: a small
   * line under a thing; `kicker`: the small label above a title.
   */
  variant?: keyof typeof TEXT | undefined
  /** The element: a `span` (the default), a paragraph or a block. */
  as?: "span" | "p" | "div" | undefined
  /** Keep the text's line breaks and spaces and wrap its long words: the output of a tool, a path, a message as it came. */
  pre?: boolean | undefined
  /**
   * One line with an ellipsis. Focus or tap a clipped standalone value to read it in place. Inside a control,
   * expose the full value through the control. The whole
   * text is its hint (`title`) when it is plain words; give a `title` for another hint (the path of a file shown by
   * its name) or when it holds parts. It is a block that gives way: in a row beside other parts, in a `Cell grow` or
   * in a `TableCell grow`.
   */
  truncate?: boolean | undefined
  /**
   * A path, an id, a command: the monospace face at 13px (DESIGN.md `code-sm`), and it can be selected and copied
   * wherever it is (in a desktop or native frame too). A long one breaks anywhere instead of widening its place,
   * unless it is cut (`truncate`) or keeps its breaks (`pre`).
   */
  mono?: boolean | undefined
  /**
   * A figure, metric, count, macro, pace or price: renders with `font-numeric` (`--font-numeric` falling back to
   * `--font-sans`, with `tabular-nums` and optional width stretch set by `applyNumericFont`).
   */
  numeric?: boolean | undefined
  /**
   * Override text selection (`data-selectable`): `true` enables selecting and copying even inside a desktop or native
   * `AppShell`, `false` disables selection even on the web or inside a selectable container, and omitted inherits from
   * the surrounding region (defaulting to `true` when `mono` is set).
   */
  selectable?: boolean | undefined
  /**
   * A status in its colour: `success`, `warning`, `danger` (the destructive red) or `info`, the tones of a `Badge`.
   * Always with its word: the text says the status, the colour only repeats it (an `Icon` in it takes the colour, the
   * word stays beside it). In the chosen row of a list or a table, and in a row under the pointer, it takes the row's ink.
   */
  tone?: BadgeTone | undefined
  /** For screen readers only: read where it is in the page, never drawn (the words of a mark that says them by its form, as a dash for «none»). */
  srOnly?: boolean | undefined
  children?: React.ReactNode
}

const TONE: Record<BadgeTone, string> = { success: "text-success", warning: "text-warning", danger: "text-destructive", info: "text-info", spot: "text-spot-ink" }
// On the selection tint the status colours do not all hold 4.5:1 (success under the pointer in seven light themes, run
// 45617020632): in the chosen row and in a row under the pointer (a table's, an `ItemRow`, a `Tree`'s) the word takes
// the row's ink, which is measured there. The word still says the status.
const TONE_ROW = "[:is([aria-current=true],[data-current],[data-slot=table-row]:hover,[data-slot=item-row]:hover,[data-slot=tree-row]:hover)_&]:text-inherit"
// Fit the words up to the available width, even in a start-aligned column.
// A cached font swap then resizes a line that starts or stops overflowing (watchEllipsis).
const TRUNCATE = "block w-fit max-w-full min-w-0 truncate"

/** A line of text at the weight it carries: the text around it, muted, a caption or a kicker. */
function Text({ variant = "body", as = "span", pre = false, truncate = false, mono = false, numeric = false, selectable, tone, srOnly = false, children, ...props }: TextProps) {
  const Tag = as
  const rest = own(props)
  const selectableAttr = selectable === false ? "false" : (selectable ?? mono) ? "" : undefined
  const whole = truncate && (typeof children === "string" || typeof children === "number") ? String(children) : undefined
  return (
    <Tag
      {...rest}
      {...(truncate && !srOnly && { ref: watchEllipsis })}
      title={rest.title ?? whole}
      data-slot="text"
      data-variant={variant}
      data-tone={tone}
      {...(selectableAttr !== undefined && { "data-selectable": selectableAttr })}
      className={
        cn(
          // Before the variant: a caption or a kicker in the monospace face keeps its own size.
          mono && "font-mono text-xs",
          !mono && numeric && "font-numeric",
          TEXT[variant],
          tone && [TONE[tone], TONE_ROW],
          pre && "break-words whitespace-pre-wrap",
          truncate ? TRUNCATE : mono && !pre && "break-all",
          srOnly && "sr-only",
        ) || undefined
      }
    >
      {children}
    </Tag>
  )
}

export type TextListProps = LayoutAttributes & {
  /** The lines, in the order they are read. One may be left out with `null` or `false`; with none, nothing is drawn. */
  items: readonly React.ReactNode[]
  /** Numbers in place of bullets: the lines are steps, or their order counts. */
  ordered?: boolean | undefined
}

/**
 * A list of lines of text, each with a bullet, or a number with `ordered`: reasons, questions, steps to read. It takes
 * the size and the ink of the text around it (in a `Text as="div"`, that text's). A list of things to choose or to act
 * on is an `ItemList`; names with their values a `DescriptionList`.
 */
function TextList({ items, ordered = false, ...props }: TextListProps) {
  const lines = items.filter((item) => item !== null && item !== undefined && item !== false && item !== "")
  if (lines.length === 0) return null
  const Tag = ordered ? "ol" : "ul"
  return (
    <Tag {...own(props)} data-slot="text-list" className={cn("min-w-0 space-y-1 ps-6", ordered ? "list-decimal" : "list-disc")}>
      {lines.map((item, at) => (
        <li key={at}>{item}</li>
      ))}
    </Tag>
  )
}

export { Cell, Cluster, Column, Grid, Page, ScrollArea, Section, Spacer, Split, Text, TextList }
