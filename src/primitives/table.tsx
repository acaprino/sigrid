// A table: rows of the same things, each with the same facts in columns. These are the parts of its form and nothing
// more: a `<table>` in a box that scrolls, a heading row, rows and cells, drawn with the toolkit's tokens so every
// table of an app reads as the others do.
// - A row is as tall as the density's row (44px with a finger), with a line under it and no other frame (R4).
// - A heading is small muted text (the label size); a column of numbers is set at the end, in tabular figures (R5).
// - The row chosen has the selection tint, stronger text and a short accent bar at its start (R1), as in every list;
//   under the pointer a row takes a share of that tint. The row of the headings takes none: it is not a row to choose.
// - A column of numbers (`align="end"`) never wraps: a size is read on one line.
// - A cell that takes the room the other columns leave (`grow`) cuts a one-line text in it instead of widening the table.
// What a table does (sorting, filtering, setting its columns, drawing only the rows in sight) is not here: `DataTable`
// (the `./table` entry of the package) sorts on TanStack Table, lets a person resize, hide and pin columns, and draws
// only the rows in sight; an app with a table of its own drives it with the library it likes and draws it with these parts.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { ROW_HOVER } from "../lib/rows"
import { useMergedRef } from "../lib/refs"
import { motionMs, moveMs, useMotionAllowed } from "../internal/motion"
import { MOTION_TIMING } from "../internal/motion-registry"
import { useStagedItems } from "../internal/staged-list"
import { useWords } from "../words"

export type TableProps = React.ComponentProps<"table"> & {
  /** The classes of the box around the table, which scrolls: its height, where the rows are many. */
  containerClassName?: string | undefined
  /** The box around the table, for what has to read its scrolling. */
  containerRef?: React.Ref<HTMLDivElement> | undefined
  /** A hairline between the columns, as in a grid of figures a person compares across: every cell but the last of its row. */
  columnLines?: boolean | undefined
  /**
   * While the table scrolls sideways, its box fades out on each edge where it goes on (`data-shade-start`,
   * `data-shade-end`), so a column cut by the edge reads as more to come. The fade follows the scroll and does not
   * move by itself: it is there with motion off too. Default true; `"end"` for a table whose first column stays in
   * place while the others scroll, which a fade at the start would cover; `false` for none.
   */
  shade?: boolean | "end" | undefined
}

const COLUMN_LINES = "[&_:is(td,th):not(:last-child)]:border-e [&_:is(td,th):not(:last-child)]:border-e-line"

/** Whether the box scrolls sideways, and whether it goes on past its start and past its end. */
type SidewaysScroll = { readonly scrolls: boolean; readonly before: boolean; readonly after: boolean }

const STILL: SidewaysScroll = { scrolls: false, before: false, after: false }

/**
 * Whether the box scrolls sideways, followed as its size, its content or its scroll changes. A box that scrolls is a
 * region with a name that the keyboard reaches, so that the columns past its edge can be read without a pointer (WCAG
 * 2.1.1), and fades on each edge where it goes on; one that fits is left out of the tab order. Its focus ring, 2px inside
 * its edge, is whole: the fade leaves that band alone (theme.css), and the table is laid under the box's own drawing.
 */
function useScrollsSideways(box: React.RefObject<HTMLDivElement | null>): SidewaysScroll {
  const [state, setState] = React.useState<SidewaysScroll>(STILL)
  React.useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === "undefined") return
    const measure = () => {
      const scrolls = el.scrollWidth > el.clientWidth + 1
      // From the start whatever the direction: in a language written from the right `scrollLeft` runs below zero.
      const from = Math.abs(el.scrollLeft)
      const next = { scrolls, before: scrolls && from > 1, after: scrolls && from + el.clientWidth < el.scrollWidth - 1 }
      setState((now) => (now.scrolls === next.scrolls && now.before === next.before && now.after === next.after ? now : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    el.addEventListener("scroll", measure, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener("scroll", measure)
    }
  }, [box])
  return state
}

function Table({ className, containerClassName, containerRef, columnLines = false, shade = true, ...props }: TableProps) {
  const words = useWords().table
  const box = React.useRef<HTMLDivElement | null>(null)
  const ref = useMergedRef(box, containerRef)
  const { scrolls, before, after } = useScrollsSideways(box)
  return (
    <div
      ref={ref}
      data-slot="table-container"
      {...(scrolls ? { role: "region", tabIndex: 0, "aria-label": props["aria-label"] ?? words.region } : {})}
      data-shade-start={before && shade === true ? "" : undefined}
      data-shade-end={after && shade !== false ? "" : undefined}
      className={cn("relative w-full overflow-auto overscroll-contain", scrolls && cn("isolate", FOCUS_RING_INSET), containerClassName)}
    >
      <table data-slot="table" data-column-lines={columnLines ? "" : undefined} className={cn("w-full border-collapse text-sm text-ink-soft", scrolls && "relative -z-1", columnLines && COLUMN_LINES, className)} {...props} />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={className} {...props} />
}

export type TableBodyProps = React.ComponentProps<"tbody"> & {
  /** Removed keyed `TableRow` and native `tr` elements run a staged exit. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /** Pause (ms, scaled by motion pace) an exiting table row holds its empty slot before collapsing. Default `220`. */
  exitHoldMs?: number | undefined
}

const TABLE_EXIT_HOLD_MS = MOTION_TIMING.gap.table

function collectTableRows(children: React.ReactNode): { key: string; element: React.ReactElement<Record<string, unknown>> }[] | null {
  const out: { key: string; element: React.ReactElement<Record<string, unknown>> }[] = []
  let unkeyed = false
  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (child === null || child === undefined || typeof child === "boolean") return
      if (React.isValidElement<Record<string, unknown>>(child)) {
        if (child.type === React.Fragment) {
          walk(child.props.children as React.ReactNode)
          return
        }
        if (child.key === null || (child.type !== 'tr' && child.type !== TableRow)) {
          unkeyed = true
          return
        }
        out.push({ key: String(child.key), element: child })
      } else {
        unkeyed = true
      }
    })
  }
  walk(children)
  return unkeyed ? null : out
}

function ExitingTableRow({
  element,
  holdMs,
  onDone,
}: {
  element: React.ReactElement<Record<string, unknown>>
  holdMs: number
  onDone: () => void
}) {
  const [phase, setPhase] = React.useState<"leave" | "hold" | "collapse">("leave")
  const doneRef = React.useRef(onDone)
  React.useLayoutEffect(() => { doneRef.current = onDone }, [onDone])

  React.useEffect(() => {
    // The row leaves in the time of `row-exit` and the gap closes in the time of `row-close` (the registry's, 0 for one the person turned off); the place stays empty in between only where the gap is seen closing.
    const leaveMs = moveMs("row-exit")
    const collapseMs = moveMs("row-close")
    const pauseMs = holdMs > 0 && collapseMs > 0 ? motionMs(holdMs) : 0
    let t2: ReturnType<typeof setTimeout> | null = null
    let t3: ReturnType<typeof setTimeout> | null = null
    const t1 = setTimeout(() => {
      if (pauseMs > 0) {
        setPhase("hold")
        t2 = setTimeout(() => {
          setPhase("collapse")
          t3 = setTimeout(() => doneRef.current(), collapseMs)
        }, pauseMs)
      } else {
        setPhase("collapse")
        t3 = setTimeout(() => doneRef.current(), collapseMs)
      }
    }, leaveMs)
    return () => {
      clearTimeout(t1)
      if (t2 !== null) clearTimeout(t2)
      if (t3 !== null) clearTimeout(t3)
    }
  }, [holdMs])

  return React.cloneElement(element, {
    "data-slot": "table-row-exit",
    "data-phase": phase,
    "aria-hidden": "true",
    inert: true,
  })
}

function TableBody({ animated, exitHoldMs = TABLE_EXIT_HOLD_MS, className, children, ...props }: TableBodyProps) {
  const allowed = useMotionAllowed(animated)
  const keyed = React.useMemo(() => allowed ? collectTableRows(children) : null, [allowed, children])
  const staged = useStagedItems(keyed ?? [], (r) => r.key, allowed && keyed !== null)

  if (!allowed || keyed === null) {
    return (
      <tbody data-slot="table-body" className={className} {...props}>
        {children}
      </tbody>
    )
  }

  return (
    <tbody data-slot="table-body" className={className} {...props}>
      {staged.entries.map((entry) =>
        entry.exiting ? (
          <ExitingTableRow key={`__exit__${entry.key}`} element={entry.item.element} holdMs={exitHoldMs} onDone={() => staged.finish(entry.key)} />
        ) : (
          entry.item.element
        ),
      )}
    </tbody>
  )
}

export type TableRowProps = React.ComponentProps<"tr"> & {
  /** This row is the one chosen: the selection tint, stronger text and the accent bar. One for each table (R1). */
  current?: boolean | undefined
}

function TableRow({ className, current, ...props }: TableRowProps) {
  return (
    <tr
      data-slot="table-row"
      aria-current={current ? "true" : undefined}
      className={cn(
        "border-b border-line aria-[current=true]:bg-selected aria-[current=true]:font-medium aria-[current=true]:text-selected-ink",
        ROW_HOVER,
        // The row of the headings (a `TableRow` in the `TableHeader`) is not a row to choose: no tint under the pointer.
        "[thead>&]:hover:bg-transparent [thead>&]:active:bg-transparent [thead>&]:active:text-ink-soft",
        // The accent bar is drawn at the start of the row's first cell.
        "aria-[current=true]:[&>td:first-child]:before:absolute aria-[current=true]:[&>td:first-child]:before:top-1/2 aria-[current=true]:[&>td:first-child]:before:start-0 aria-[current=true]:[&>td:first-child]:before:h-3.5 aria-[current=true]:[&>td:first-child]:before:w-0.5 aria-[current=true]:[&>td:first-child]:before:-translate-y-1/2 aria-[current=true]:[&>td:first-child]:before:rounded-full aria-[current=true]:[&>td:first-child]:before:bg-accent-mark aria-[current=true]:[&>td:first-child]:before:content-['']",
        FOCUS_RING_INSET,
        className,
      )}
      {...props}
    />
  )
}

export type TableCellAlign = "start" | "end"

export type TableHeadProps = Omit<React.ComponentProps<"th">, "align"> & {
  /** `end`: over a column of numbers. */
  align?: TableCellAlign | undefined
  /** The heading stays in sight while the rows scroll under it. */
  sticky?: boolean | undefined
}

function TableHead({ className, align = "start", sticky, scope = "col", ...props }: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        // A cell of a table takes no `min-height`: its `height` is the floor, and the heading is one row tall, as the rows
        // that stay in sight under it count on (`DataTable`'s groups stick one row down).
        "h-(--row-height) border-b border-line px-3 py-1.5 text-2xs font-medium whitespace-nowrap text-ink-mute",
        align === "end" ? "text-end" : "text-start",
        // The line of a heading that stays in sight is its own: the table's collapsed border scrolls away with the rows.
        sticky && "sticky top-0 z-10 bg-[var(--ground,var(--color-paper))] after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line after:content-['']",
        className,
      )}
      {...props}
    />
  )
}

export type TableCellProps = Omit<React.ComponentProps<"td">, "align"> & {
  /** `end`: a number, in tabular figures. */
  align?: TableCellAlign | undefined
  /**
   * The cell takes the width the other columns leave, and no more: a one-line text in it that is too long (a
   * `Text truncate`) is cut there instead of widening the table. For the column of the names.
   */
  grow?: boolean | undefined
}

function TableCell({ className, align = "start", grow = false, ...props }: TableCellProps) {
  return <td data-slot="table-cell" className={cn("relative h-(--row-height) px-3 py-1.5 align-middle", align === "end" ? "text-end font-numeric whitespace-nowrap" : "text-start", grow && "w-full max-w-0", className)} {...props} />
}

/** The name of the table, for everyone: above it, small and muted. A table can be named with `aria-label` instead. */
function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn("px-3 py-2 text-start text-2xs text-ink-mute", className)} {...props} />
}

export { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow }
