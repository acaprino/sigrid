// A table of data, ready to use: columns that sort when their heading is pressed, one row that can be chosen, and,
// for thousands of rows, only the ones in sight in the page. The behaviour is TanStack's (`@tanstack/react-table` for
// the columns and the sorting, `@tanstack/react-virtual` for the rows in sight: npm dependencies, pinned, see
// THIRD_PARTY.md); the form is the toolkit's `Table` parts. It lives in its own entry of the package (`./table`), so
// an app without a table does not load either library.
// - A column says its heading, what a cell shows, and the value it sorts by. Without that value the heading is a
//   word and not a button. A press sorts up, a second down, a third puts the rows back as they were given. The
//   heading says how it is sorted with `aria-sort`, and with an arrow for the eye.
// - With `onRowPress` a row is pressed with the pointer or with Enter and Space; the arrows, Home and End move among
//   the rows, which are one Tab stop, as in a list: the row that had the focus last, or the chosen one, or the first
//   in sight (the check and the caret of a row are not Tab stops of their own, and give the focus back to the row
//   when pressed). A press on a control inside a cell (a button, a link, a field) is that control's and not the row's.
//   The chosen row (`current`) has the selection tint (R1).
// - With `virtual` the box needs a height (`className="h-96"`): the rows outside it are not in the page, two spacer
//   rows keep the scrollbar honest, and each row is measured as it is drawn, so any density and a finger's 44px hold.
//   Home and End go to the first and the last row of the data. A row scrolled far out of sight is no longer in the
//   page, except the one that has the focus, which stays while the focus is in the table (so the keys do not fall to
//   the page after a turn of the wheel); once the focus leaves, Tab comes back to a row in sight. The box keeps clear of
//   the headings that stay in sight (and of a group's) when it scrolls to a row, whether the browser or the library does.
// - `columns` is best made once (outside the component, or with `useMemo`): a new array at every paint sorts the
//   rows again at every paint.
// - A tree and a choice (the list of things to clean up, a folder with what is in it): `rowLevel` gives a row its level
//   (1 is the first) and indents its first cell by it, `rowOpen` says of a row that holds others whether it is open
//   (`undefined`: it holds none) and puts a caret before its first cell, `onRowOpenChange` hears the caret and the keys
//   (Right opens a closed row and, on an open one, goes to its first row; Left closes an open row and, on any other, goes
//   to the row that holds it; they swap in a language written from the right); the app puts in `rows` only the rows in
//   sight, the children of an open row, in the order it wants them.
//   `isGroupRow` makes a row a group: one cell across every column, which stays in sight under the headings while its
//   rows scroll (`groupCell` is what it says: a name, a count, a size), foldable like any row that holds others; with
//   `virtual` the heading of the group in sight stays in the page even when its own row is far above. With any of them
//   the table is a `treegrid`: each row says its level, its place among its siblings (`aria-posinset`, `aria-setsize`),
//   whether it is open and, with `selection`, whether it is chosen (a row of which only some are chosen says nothing
//   of it, and its check says «mixed»).
// - A tree is ordered by the app, not by the table: with levels, folds or groups (or with `manualSort`) a press on a
//   heading still says how the app is asked to sort (the button, `aria-sort`, `onSortChange`) but the rows are shown as
//   given, so a child never leaves its parent.
// - `selection` adds a column of checks, one for each row, and in the heading one for all: `isSelected` says `true`,
//   `false` or `'mixed'` (a group of which some rows are chosen, shown as a dash), `onSelectedChange` hears the check, and
//   `selectAll` and `onSelectAll` are the heading's (the check that chooses all goes there, never in the `header` of a
//   column, where it would sit inside the sort button). It is the app that holds what is chosen.
//   With `selection.onRangeChange`, drag from a check or hold Shift while moving up or down. Retrace the range to
//   restore earlier choices. Release to apply it once, or press Escape to cancel.
// - Except for Escape cancelling a range, `onRowKeyDown` gets the first chance at row keys (Enter opens a folder).
//   `preventDefault()` keeps the table from taking it too; for every key the app leaves, the table does what it did
//   (Enter presses the row, Space too, or ticks it when there is a `selection`; the arrows, Home, End, PageUp and PageDown
//   move; none of them with Alt, Ctrl or Meta held). `containerRef` is the box that scrolls, for an app that reads its
//   scrolling.
// - A row may have no check (`isSelected` gives `null`: a sub-heading that cannot be chosen) or a check that cannot be
//   pressed now (`isDisabled`, `selectAllDisabled`: a blocked row, a job that holds the list). `fill` makes the box as tall
//   as the place that holds it, so that the table is the content of a panel and its headings stay in sight.
// - The columns a person sets (`data-table-columns.tsx`). `resizable` puts a handle at the end of each heading: it is
//   dragged, moved with the arrows (16px, 64px with Shift; Home and End for the least and the most) and pressed twice
//   to fit the column to what it holds (a column that grows goes back to taking the rest). The first width set makes
//   the table one laid out by its columns: each keeps its px, a cell cuts what does not fit on one line, and a table
//   wider than its box scrolls sideways. `columnWidths` holds them when the app keeps them (to store them); an empty
//   record is the table laid out by its content again. `hiddenColumns` takes columns out of sight (the rows are still
//   sorted by one of them, if they were), and `DataTableColumnsMenu` is the menu of checks an app puts in its own bar.
//   `pinFirst` keeps the first column, and the checks before it, in sight while the table scrolls sideways.
// - A table laid out by its content keeps its first column (the names) on one line, so every row is one row tall: a
//   box too narrow for it scrolls sideways, as a region the keyboard reaches, faded on the edge where it goes on. A
//   first column that grows (`grow`, its text cut there) or says its least width (`minWidth`) is left to wrap.
// An app that needs more of a table (filters, columns the person moves, cells that are edited) drives TanStack Table
// itself and draws it with `Table`, `TableRow` and `TableCell`: this component is the common case, not a wall around
// the library.
import * as React from 'react'
import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable, type RowData, type SortingState } from '@tanstack/react-table'
import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual'
import { ArrowDown, ArrowUp } from '../internal/chrome-glyphs'
import { captureSwipe, usePinchCancel } from '../internal/gesture-target'
import { useInteractionBridge } from '../internal/interaction'
import { Icon } from '../icons'
import { motionCurve, moveMs, onMotionChange, springEasing, useMotionAllowed } from '../internal/motion'
import { ResizeHandle, type ResizableWidthState } from '../internal/resize-handle'
import { FOCUS_RING, FOCUS_RING_INSET } from '../lib/focus'
import { useMergedRef } from '../lib/refs'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { Checkbox } from '../primitives/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type TableCellAlign } from '../primitives/table'
import { clampWidth, columnLayout, columnName, releaseColumn, resizeColumn, sameWidths, widestOf, type ColumnWidths } from './data-table-columns'

export type DataColumn<Row> = {
  id: string
  /**
   * The heading of the column: a word, or a part that says something (an icon with a word). Not a control: in a column that
   * sorts the heading sits inside the sort button, and a control inside a button is not valid. The check that chooses all the
   * rows is `selection.onSelectAll`, in the column of checks.
   */
  header: React.ReactNode
  /** The name of the column as a text, when `header` is not one: what the sort button and screen readers say. Absent: the words inside `header`, else the `id`. */
  label?: string | undefined
  /** What a cell of the column shows. */
  cell: (row: Row) => React.ReactNode
  /** For secondary actions only. Reveal on row hover or focus, always on touch. Excludes the tree label. */
  contextualActions?: boolean | undefined
  /** The value the column sorts by: a text, a number, a date. Without it the column does not sort. */
  sortValue?: ((row: Row) => string | number | Date | null | undefined) | undefined
  /** `end`: a column of numbers, set at the end in tabular figures. */
  align?: TableCellAlign | undefined
  /** The column takes the width the others leave, and no more: a one-line text in it that is too long (`Text truncate`) is cut there instead of widening the table. For the column of the names. */
  grow?: boolean | undefined
  /** Classes for the heading and the cells of the column: its width (`w-24`), no wrapping. */
  className?: string | undefined
  /** The least the column is wide, in px: a table too narrow for it scrolls sideways. Absent: what it holds, and 64 once it has a width (`resizable`, `columnWidths`). */
  minWidth?: number | undefined
  /** The most the column is wide once it has a width, in px. Absent: 640, and for a column that grows the width of the table's box when that is more. */
  maxWidth?: number | undefined
  /** `false`: the column has no handle in a table that is `resizable`. */
  resizable?: boolean | undefined
  /** `false`: the column cannot be taken out of sight in `DataTableColumnsMenu`. For the column of the names. */
  hideable?: boolean | undefined
}

/** The column the rows are sorted by, and the direction. Null: as they were given. */
export type DataSort = { column: string; descending: boolean } | null

/** The choice of rows: a column of checks, and the one in the heading that chooses all. */
export type DataSelection<Row> = {
  /** Whether a row is chosen: `'mixed'` for a group of which some rows are, `null` for a row that has no check (a sub-heading that cannot be chosen). */
  isSelected: (row: Row) => boolean | 'mixed' | null
  /** The check of a row cannot be pressed now (a row that is blocked, a job that holds the list). It stays in sight, dimmed. Absent: every check can. */
  isDisabled?: ((row: Row) => boolean) | undefined
  /** The check of a row was pressed (or Space on the row): the state it asks for. */
  onSelectedChange: (row: Row, checked: boolean) => void
  /** Enables drag from a check and Shift + vertical navigation. Release asks once for the enabled checks in display order, using the opposite of the first check. Escape cancels. */
  onRangeChange?: ((rows: readonly Row[], checked: boolean) => void) | undefined
  /** Whether all the rows are chosen, for the check in the heading. */
  selectAll?: boolean | 'mixed' | undefined
  /** The check in the heading was pressed. Absent: the heading has no check. */
  onSelectAll?: ((checked: boolean) => void) | undefined
  /** The check in the heading cannot be pressed now. */
  selectAllDisabled?: boolean | undefined
  /** The name of the check of a row for screen readers («Select report.pdf»). Absent: the toolkit's words. */
  label?: ((row: Row) => string) | undefined
}

export type DataTableProps<Row> = {
  /** The name of the table for screen readers («Files»). */
  'aria-label': string
  columns: readonly DataColumn<Row>[]
  rows: readonly Row[]
  /** What tells a row from the others, and stays the same when the rows are sorted. */
  rowId: (row: Row) => string
  /** The sorting, when the app keeps it; otherwise the table keeps its own, starting from `defaultSort`. */
  sort?: DataSort | undefined
  defaultSort?: DataSort | undefined
  onSortChange?: ((sort: DataSort) => void) | undefined
  /**
   * The app puts the rows in order, whatever the headings say: a press on a heading still asks `onSortChange` and `sort` still marks
   * the column (`aria-sort`, the arrow), but the rows are shown as given. A tree is this always (sorting its rows flat would part a
   * child from its parent).
   */
  manualSort?: boolean | undefined
  /**
   * The table is the content of its place: the box takes the height of the place that holds it (a `Panel`, a pane) and scrolls
   * inside it, the headings and the groups staying in sight. The place gives it its height; with `virtual` it is the box's height.
   */
  fill?: boolean | undefined
  /** The id of the row chosen: the one shown in the details. */
  current?: string | null | undefined
  /** With it, a row is pressed: with the pointer, or with Enter and Space. */
  onRowPress?: ((row: Row) => void) | undefined
  /** Only the rows in sight are in the page: for thousands of rows. The box needs a height (`className`). With groups, the heading of the group in sight stays in the page and under the headings, whatever the rows above. */
  virtual?: boolean | undefined
  /** The level of a row, 1 for the first: it indents the first cell and the row says it (`aria-level`, with its place among its siblings). */
  rowLevel?: ((row: Row) => number) | undefined
  /** Whether a row that holds others is open; `undefined` for a row that holds none. A row that holds others has a caret and says `aria-expanded`. */
  rowOpen?: ((row: Row) => boolean | undefined) | undefined
  /** The caret of a row, or Right or Left on it, asks to open or close it: the state it asks for. The app puts the rows in or takes them out of `rows`. */
  onRowOpenChange?: ((row: Row, open: boolean) => void) | undefined
  /** A row is a group (a category): one cell across all the columns that stays under the headings while its rows scroll. */
  isGroupRow?: ((row: Row) => boolean) | undefined
  /** What a group says in its cell: a name, a count, a size. Absent: what the first column shows for it. */
  groupCell?: ((row: Row) => React.ReactNode) | undefined
  /** A column of checks, to choose rows. */
  selection?: DataSelection<Row> | undefined
  /** Each heading has a handle at its end that sets the width of its column: dragged, moved with the arrows, pressed twice to fit. */
  resizable?: boolean | undefined
  /** The widths of the columns in px, when the app keeps them; otherwise the table keeps its own, starting from `defaultColumnWidths`. An empty record: the table laid out by its content. */
  columnWidths?: ColumnWidths | undefined
  defaultColumnWidths?: ColumnWidths | undefined
  onColumnWidthsChange?: ((widths: ColumnWidths) => void) | undefined
  /** The ids of the columns out of sight. The app holds them (`DataTableColumnsMenu` changes them). */
  hiddenColumns?: readonly string[] | undefined
  /** The first column, and the checks before it, stay in sight while the table scrolls sideways; what a group says stays at the start of its row. */
  pinFirst?: boolean | undefined
  /** Receives keys on a focused row, except Escape during range selection. Call `event.preventDefault()` to skip the table's handling of the key. */
  onRowKeyDown?: ((row: Row, event: React.KeyboardEvent<HTMLTableRowElement>) => void) | undefined
  /** The box that scrolls, for an app that reads its scrolling. */
  containerRef?: React.Ref<HTMLDivElement> | undefined
  /** The surface the table is on, for the headings that stay in sight, which must cover the rows under them in its colour: the page (default), a raised card or the quiet fill. */
  surface?: 'paper' | 'raised' | 'quiet' | undefined
  /** A hairline between the columns (`Table`'s `columnLines`). */
  columnLines?: boolean | undefined
  /** Animate visible rows to their new positions when sorting changes (ignored with `virtual` and reduced motion). Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /** In place of the rows when there are none. Absent: the toolkit's words («Nothing to show»). */
  empty?: React.ReactNode
  /** Classes of the box that scrolls: its height. */
  className?: string | undefined
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })

// One collator for every comparison: making one at each of them is what makes sorting ten thousand names slow.
const TEXT = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** Texts by the rules of the user's language, with the numbers inside them as numbers. */
function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return TEXT.compare(String(a), String(b))
}

/** What a press on a heading asks for: up, then down, then the rows as they were given. */
export function nextSort(now: DataSort, column: string): DataSort {
  if (!now || now.column !== column) return { column, descending: false }
  return now.descending ? null : { column, descending: true }
}

const ROW = '[data-slot="table-row"]'
const TABLE_SORT_SPRING = springEasing().linear
const TABLE_SORT_MAX_ANIMATED = 80

type AnimatedTableBodyProps = {
  active: boolean
  orderKey: string
  children: React.ReactNode
}

/**
 * Interruptible FLIP row reordering on sort: captures live visual Y positions right before React commits the new row
 * order, then glides each moved row from its prior position to its new slot on the calm spring.
 */
class AnimatedTableBody extends React.Component<AnimatedTableBodyProps, never, Map<string, number> | null> {
  private bodyRef = React.createRef<HTMLTableSectionElement>()
  private running = new Set<Animation>()
  private unsubscribe: (() => void) | null = null

  private stopAll() {
    for (const animation of this.running) {
      animation.onfinish = null
      animation.oncancel = null
      animation.cancel()
    }
    this.running.clear()
    this.unsubscribe?.()
    this.unsubscribe = null
  }

  getSnapshotBeforeUpdate(previous: AnimatedTableBodyProps): Map<string, number> | null {
    if (!this.props.active || previous.orderKey === this.props.orderKey) return null
    const body = this.bodyRef.current
    if (!body) return null
    const snapshot = new Map<string, number>()
    const rows = body.querySelectorAll<HTMLTableRowElement>(`${ROW}[data-row-id]`)
    if (rows.length === 0) return null
    const winHeight = body.ownerDocument.defaultView?.innerHeight ?? 1000
    for (const row of rows) {
      const id = row.dataset['rowId']
      if (!id) continue
      const rect = row.getBoundingClientRect()
      // Animate visible rows (with a small buffer) so large non-virtual tables stay responsive.
      if (rect.bottom < -120 || rect.top > winHeight + 120) continue
      snapshot.set(id, rect.top)
      if (snapshot.size >= TABLE_SORT_MAX_ANIMATED) break
    }
    return snapshot.size > 0 ? snapshot : null
  }

  componentDidUpdate(_previous: AnimatedTableBodyProps, _state: never, snapshot: Map<string, number> | null) {
    if (!snapshot || !this.props.active) return
    const body = this.bodyRef.current
    if (!body) return
    this.stopAll()
    const duration = moveMs('table-sort')
    if (duration <= 0) return
    const easing = globalThis.CSS?.supports?.('animation-timing-function', TABLE_SORT_SPRING)
      ? TABLE_SORT_SPRING
      : `cubic-bezier(${motionCurve('move').join(',')})`
    const rows = body.querySelectorAll<HTMLTableRowElement>(`${ROW}[data-row-id]`)
    for (const row of rows) {
      const id = row.dataset['rowId']
      if (!id) continue
      const fromTop = snapshot.get(id)
      if (fromTop === undefined || typeof row.animate !== 'function') continue
      const deltaY = fromTop - row.getBoundingClientRect().top
      if (Math.abs(deltaY) < 1) continue
      const animation = row.animate(
        [{ transform: `translateY(${deltaY}px)` }, { transform: 'translateY(0px)' }],
        { duration, easing },
      )
      this.running.add(animation)
      const done = () => {
        this.running.delete(animation)
        if (this.running.size === 0) {
          this.unsubscribe?.()
          this.unsubscribe = null
        }
      }
      animation.onfinish = done
      animation.oncancel = done
    }
    if (this.running.size > 0) {
      this.unsubscribe = onMotionChange(() => {
        if (moveMs('table-sort') === 0) this.stopAll()
      })
    }
  }

  componentWillUnmount() {
    this.stopAll()
  }

  render() {
    return <TableBody ref={this.bodyRef}>{this.props.children}</TableBody>
  }
}

/** One level in is 20px: the 16px of the caret's slot and its 4px gap, after the cell's own padding (as the tree's). */
// design-check-ignore-next-line dimension-value: one level in is 20px, after the cell's own padding
const INDENT = 'ps-[calc(0.75rem_+_(var(--depth)_-_1)_*_1.25rem)]'

/**
 * The share of its row's focus ring that a cell which covers the row draws itself (R8): the ring is the row's outline,
 * 2px inside its edge, and a cell with a colour of its own (a group's, the column that stays) is drawn over it. The
 * cell draws the same 2px at its bottom, 1px at its top (the other is the line of the row above, which the cell does not
 * cover and the outline is drawn on), and 2px at the row's start or end where it is the first or the last cell
 * (`RING_START`, `RING_END`). Where the colours are forced a shadow is not drawn: the cell has an outline there.
 */
const RING =
  '[tr:focus-visible>&]:shadow-[inset_0_1px_var(--color-ring),inset_0_-2px_var(--color-ring),inset_var(--ring-start,0)_0_var(--color-ring),inset_var(--ring-end,0)_0_var(--color-ring)] forced-colors:[tr:focus-visible>&]:outline-solid forced-colors:[tr:focus-visible>&]:outline-2 forced-colors:[tr:focus-visible>&]:-outline-offset-2'
const RING_START = '[--ring-start:2px] rtl:[--ring-start:-2px]'
const RING_END = '[--ring-end:-2px] rtl:[--ring-end:2px]'

/**
 * A group's cells stay in sight under the headings (which are one row tall) while the rows scroll under them; their line
 * is their own, like the headings' (and the last px of the ring while the row has the keyboard's focus). They cover the rows in the colour of the surface the table is on (`--ground`, the page's
 * by default) and take the tints of the row, which a solid colour would hide: the pointer's one is the surface with a
 * share of the selection tint (what the tint, which lets the surface show, looks like on it), the chosen row's is whole.
 * The pointer's tint is the row's own only where a pointer hovers, as the row's (`ROW_HOVER`): a tap leaves none.
 */
const STICKY =
  "sticky top-(--row-height) z-9 bg-[var(--ground,var(--color-paper))] [@media(hover:hover)]:[tr:hover>&]:bg-[color-mix(in_oklab,var(--color-selected)_60%,var(--ground,var(--color-paper)))] [tr[aria-current=true]>&]:bg-selected after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-line after:content-[''] [tr:focus-visible>&]:after:bg-ring"

/**
 * A cell of the column that stays in sight while the table scrolls sideways: it covers the cells that go under it in
 * the colour of the surface, with the tints of its row (as a group's cells do), above them and under the headings.
 */
const PINNED =
  'sticky z-1 bg-[var(--ground,var(--color-paper))] [@media(hover:hover)]:[tr:hover>&]:bg-[color-mix(in_oklab,var(--color-selected)_60%,var(--ground,var(--color-paper)))] [tr:active>&]:bg-selected [tr[aria-current=true]>&]:bg-selected'

/**
 * The line at the end of the column that stays, only while the table is scrolled sideways (`data-aside`): at rest the
 * table has no line between its columns. A line and no shadow (R4). A cell draws it after itself; a heading, whose own
 * line under it is drawn there, before.
 */
const EDGE_CELL = "[[data-aside]_&]:after:absolute [[data-aside]_&]:after:inset-y-0 [[data-aside]_&]:after:end-0 [[data-aside]_&]:after:w-px [[data-aside]_&]:after:bg-line [[data-aside]_&]:after:content-['']"
const EDGE_HEAD = "[[data-aside]_&]:before:absolute [[data-aside]_&]:before:inset-y-0 [[data-aside]_&]:before:end-0 [[data-aside]_&]:before:w-px [[data-aside]_&]:before:bg-line [[data-aside]_&]:before:content-['']"

/**
 * The box keeps a padding as wide as the part that stays (`--pinned`), so what the keyboard reaches in a column that
 * scrolls is brought in sight clear of it, not under it. The controls of the part that stays reach back over that
 * padding, or each of them would scroll the box back to its start when it had the focus.
 */
const PINNED_FOCUS = '**:scroll-ms-[calc(var(--pinned)*-1)]'
/** The column of the checks is as wide as a check (18px) and the cell's padding, when its width has to be known: 42px. */
const CHECKS = 'w-10.5 min-w-10.5'

const NO_WIDTHS: ColumnWidths = {}

/** The ground of the sticky headings, by the surface the table is on. */
const GROUND = { paper: undefined, raised: '[--ground:var(--color-raised)]', quiet: '[--ground:var(--color-paper-2)]' } as const

/** The row of a part of the table, to give the focus back to once a control in it was pressed. */
const rowOf = (el: Element) => el.closest<HTMLElement>(ROW)

/** Keep the app's selection untouched until release. Only the two bounds change as the pointer crosses rows. */
function useCheckRange<Row>(model: readonly { original: RowData }[], selection: DataSelection<Row> | undefined, label: string, box: React.RefObject<HTMLDivElement | null>, goTo: (index: number) => void) {
  const bridge = useInteractionBridge()
  const watchPinch = usePinchCancel()
  const held = React.useRef<{ from: number; to: number | null; checked: boolean; pointer: number | null; cleanup?: () => void } | null>(null)
  const [preview, setPreview] = React.useState<{ first: number; last: number; checked: boolean } | null>(null)
  const suppressClick = React.useRef(false)
  const enabled = !!selection?.onRangeChange

  const cancel = React.useCallback((tap = false) => {
    if (!held.current) return
    // Pointer capture sends the click after a drag back to the original label.
    if (held.current.pointer !== null) suppressClick.current = !tap
    held.current.cleanup?.()
    held.current = null
    setPreview(null)
  }, [])
  // An old interval must never apply to newly sorted or filtered rows.
  React.useLayoutEffect(() => cancel, [model, enabled, cancel])

  function escape(event: KeyboardEvent | React.KeyboardEvent) {
    if (!held.current || event.key !== 'Escape' || event.defaultPrevented) return false
    event.preventDefault()
    event.stopPropagation()
    const from = held.current.from
    cancel()
    goTo(from)
    return true
  }

  function start(index: number, pointer: number | null) {
    const item = model[index]
    if (!item || !selection?.onRangeChange || held.current) return false
    const row = item.original as Row
    const state = selection.isSelected(row)
    if (state === null || selection.isDisabled?.(row)) return false
    held.current = { from: index, to: null, checked: state !== true, pointer }
    // Inside a layer, catch Escape before Zag's document capture listener dismisses the layer.
    const table = box.current
    const view = table?.ownerDocument.defaultView
    if (view && table?.closest('[data-sigrid-portal="overlay"]')) {
      const onKey = (event: KeyboardEvent) => {
        if (!event.isComposing && event.target instanceof Node && table.contains(event.target)) escape(event)
      }
      table.setAttribute('data-escape-own', '')
      view.addEventListener('keydown', onKey, true)
      held.current.cleanup = () => {
        table.removeAttribute('data-escape-own')
        view.removeEventListener('keydown', onKey, true)
      }
    }
    return true
  }
  function extend(to: number | null) {
    const range = held.current
    if (!range || to === range.to) return
    range.to = to
    setPreview(to === null ? null : { first: Math.min(range.from, to), last: Math.max(range.from, to), checked: range.checked })
  }
  function commit() {
    const range = held.current
    cancel()
    if (!range || range.to === null || !selection?.onRangeChange) return
    const rows: Row[] = []
    const last = Math.max(range.from, range.to)
    for (let i = Math.min(range.from, range.to); i <= last; i++) {
      const row = model[i]!.original as Row
      if (selection.isSelected(row) !== null && !selection.isDisabled?.(row)) rows.push(row)
    }
    if (!rows.length) return
    selection.onRangeChange(rows, range.checked)
    bridge?.emit({ kind: 'commit', tone: 'toggle', source: range.pointer === null ? 'keyboard' : 'pointer', label })
  }
  function track(event: React.PointerEvent<HTMLTableCellElement>) {
    const range = held.current
    if (range?.pointer !== event.pointerId) return
    const cell = event.currentTarget
    const target = cell.ownerDocument.elementFromPoint(event.clientX, event.clientY)
    const hit = target?.closest<HTMLElement>(ROW)
    const index = hit && hit.parentElement === rowOf(cell)?.parentElement ? Number(hit.dataset['index']) : null
    if (index !== range.from || suppressClick.current) {
      suppressClick.current = true
      extend(index)
    }
    if (event.type === 'pointerup') {
      if (suppressClick.current) commit()
      else cancel(!!target?.closest('label')) // A tap belongs to the native checkbox.
    }
  }
  function lost(event: React.PointerEvent) {
    if (held.current?.pointer === event.pointerId) cancel()
  }
  return {
    preview, cancel, escape,
    resetClick(event: React.PointerEvent) {
      if (event.button === 0 && event.isPrimary) suppressClick.current = false
    },
    move(from: number, to: number) {
      if (held.current?.pointer === null || start(from, null)) extend(to)
    },
    release(event: React.KeyboardEvent) {
      if (event.key === 'Shift' && held.current?.pointer === null) commit()
    },
    focusCheck(event: React.MouseEvent<HTMLTableCellElement>) {
      if (suppressClick.current && event.detail) {
        event.preventDefault()
        event.stopPropagation()
      } else rowOf(event.currentTarget)?.focus()
    },
    pointer: enabled ? {
      'data-swipe-own': '',
      onPointerDown(event: React.PointerEvent<HTMLTableCellElement>) {
        if (event.button !== 0 || !event.isPrimary) return
        const check = (event.target as Element).closest('label')
        const row = rowOf(event.currentTarget)
        if (!check || !row || !start(Number(row.dataset['index']), event.pointerId)) return
        event.preventDefault()
        row.focus({ preventScroll: true })
        watchPinch(event, cancel)
        captureSwipe(check, event.pointerId)
      },
      onPointerMove: track,
      onPointerUp: track,
      onPointerCancel: lost,
      onLostPointerCapture: lost,
    } : undefined,
  }
}

/**
 * The caret of a row that holds others, or its slot kept empty so the first cells line up. Both are 16px, as an indent
 * level (the hit area of the caret is larger: 24px, and 44px with a finger). It is not a Tab stop (the rows are), and gives
 * the focus back to its row when pressed, so the arrows go on working.
 */
function Caret({ open, onToggle, label }: { open: boolean | undefined; onToggle: () => void; label: string }) {
  if (open === undefined) return <span aria-hidden="true" data-slot="table-caret-slot" className="inline-flex size-4 shrink-0" />
  return (
    <button
      type="button"
      tabIndex={-1}
      data-slot="table-caret"
      aria-label={label}
      aria-expanded={open}
      onClick={(event) => {
        onToggle()
        rowOf(event.currentTarget)?.focus()
      }}
      className={cn(
        "relative inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-ink-mute hover:text-ink active:bg-ink/9 active:text-ink after:absolute after:-inset-1 after:content-[''] pointer-coarse:after:-inset-y-3.5 pointer-coarse:after:-start-5 pointer-coarse:after:-end-3 [&_svg]:size-3.5",
        FOCUS_RING,
      )}
    >
      <Icon name="chevron" className={cn(open ? 'rotate-90' : 'rtl:-scale-x-100')} />
    </button>
  )
}

/** Where each row stands among its siblings (the rows of its level between two rows of a lesser one), for a tree. */
function siblings(levels: readonly number[]): { pos: number[]; size: number[] } {
  const pos: number[] = []
  const size: number[] = []
  const runs: { level: number; members: number[] }[] = []
  const close = (run: { members: number[] }) =>
    run.members.forEach((index, at) => {
      pos[index] = at + 1
      size[index] = run.members.length
    })
  levels.forEach((level, index) => {
    while (runs.length > 0 && runs[runs.length - 1]!.level > level) close(runs.pop()!)
    const top = runs[runs.length - 1]
    if (top && top.level === level) top.members.push(index)
    else runs.push({ level, members: [index] })
  })
  runs.forEach(close)
  return { pos, size }
}

function DataTable<Row>({ columns, rows, rowId, sort, defaultSort = null, onSortChange, manualSort, current, onRowPress, virtual = false, rowLevel, rowOpen, onRowOpenChange, isGroupRow, groupCell, selection, resizable = false, columnWidths, defaultColumnWidths, onColumnWidthsChange, hiddenColumns, pinFirst = false, onRowKeyDown, containerRef, fill = false, surface = 'paper', columnLines = false, animated, empty, className, ...props }: DataTableProps<Row>) {
  const words = useWords()
  const motionAllowed = useMotionAllowed(animated)
  const uid = React.useId()
  const [own, setOwn] = React.useState<DataSort>(defaultSort)
  const sorted = sort === undefined ? own : sort
  const setSort = (next: DataSort) => {
    if (sort === undefined) setOwn(next)
    onSortChange?.(next)
  }

  const defs = React.useMemo(
    () =>
      columns.map((column) => ({
        id: column.id,
        // A row without a value has none for the library either, which then keeps it last, up and down.
        accessorFn: (row: RowData) => column.sortValue?.(row as Row) ?? undefined,
        enableSorting: column.sortValue !== undefined,
        sortUndefined: 'last' as const,
        sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) => compare(a.getValue(id), b.getValue(id)),
      })),
    [columns],
  )
  // The library takes any row as data; what it gives back is read here as the app's own rows. New columns are new
  // data too: the library keeps what a row sorts by, and a column that sorts by something else must be read again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = React.useMemo(() => [...rows] as RowData[], [rows, columns])
  const sorting: SortingState = React.useMemo(() => (sorted ? [{ id: sorted.column, desc: sorted.descending }] : []), [sorted])
  // A table with levels, folds or groups is a tree of rows; with only a column of checks it stays a table.
  const tree = rowLevel !== undefined || rowOpen !== undefined || isGroupRow !== undefined
  // A tree is ordered by the app (so is a table that says so): the library keeps the sort in the state and leaves the rows where they are.
  const manual = manualSort === true || tree
  const table = useTable({ features, columns: defs, data, getRowId: (row) => rowId(row as Row), state: { sorting }, manualSorting: manual })
  const model = table.getRowModel().rows

  const box = React.useRef<HTMLDivElement>(null)
  const boxRef = useMergedRef<HTMLDivElement>(box, containerRef)

  // The columns in sight, and their widths once one is set (`data-table-columns.tsx`).
  const shown = React.useMemo(() => (hiddenColumns && hiddenColumns.length > 0 ? columns.filter((column) => !hiddenColumns.includes(column.id)) : columns), [columns, hiddenColumns])
  const [ownWidths, setOwnWidths] = React.useState<ColumnWidths>(defaultColumnWidths ?? NO_WIDTHS)
  const widths = columnWidths ?? ownWidths
  const setWidths = (next: ColumnWidths) => {
    if (sameWidths(next, widths)) return
    if (columnWidths === undefined) setOwnWidths(next)
    onColumnWidthsChange?.(next)
  }
  const layout = React.useMemo(() => (Object.keys(widths).length > 0 ? columnLayout(shown, widths) : null), [shown, widths])
  /** The least width of the table laid out by its columns: the columns', and the checks'. Under it the box scrolls sideways. */
  const tableWidth = (total: number) => `max(100%, ${total}px${selection ? ' + var(--spacing) * 10.5' : ''})`
  const heads = React.useCallback(() => Array.from(box.current?.querySelectorAll<HTMLElement>('th[data-column]') ?? []), [])
  const headOf = (id: string) => heads().find((el) => el.dataset['column'] === id)
  /** The width each column in sight is drawn with now, in whole px: the next one up, so that a column kept at it still holds what it held. */
  const drawnNow = React.useCallback((): ColumnWidths => Object.fromEntries(heads().map((el) => [el.dataset['column'] ?? '', Math.ceil(el.getBoundingClientRect().width)])), [heads])
  // What a handle says of a column that has no width of its own (`aria-valuenow`): the one it was drawn with; and the
  // width of the box, which a column that grows may take. Read when a heading or the box changes size, not at each render.
  const [seen, setSeen] = React.useState<ColumnWidths>(NO_WIDTHS)
  const [room, setRoom] = React.useState(0)
  const checks = selection !== undefined
  // The headings watched change with the ids of the columns in sight, not with each new array of columns an app passes.
  const shownIds = JSON.stringify(shown.map((column) => column.id))
  React.useLayoutEffect(() => {
    const el = box.current
    if (!el || (!resizable && !pinFirst)) return
    const ths = Array.from(el.querySelectorAll<HTMLElement>('thead tr > th'))
    const read = () => {
      if (resizable) {
        const now = drawnNow()
        setSeen((was) => (sameWidths(now, was) ? was : now))
        setRoom(el.clientWidth)
      }
      // How wide the part that stays is: what the keyboard reaches past it is scrolled clear of it (WCAG 2.4.11, `PINNED_FOCUS`).
      if (pinFirst) {
        el.style.setProperty('--pinned', `${Math.ceil(ths.slice(0, checks ? 2 : 1).reduce((sum, th) => sum + th.getBoundingClientRect().width, 0))}px`)
        el.style.scrollPaddingInlineStart = 'var(--pinned)'
      }
    }
    read()
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    watch?.observe(el)
    for (const th of ths) watch?.observe(th)
    return () => {
      watch?.disconnect()
      el.style.removeProperty('--pinned')
      el.style.scrollPaddingInlineStart = ''
    }
  }, [resizable, pinFirst, checks, shownIds, layout?.filler, drawnNow])
  const [dragging, setDragging] = React.useState<string | null>(null)
  // A drag: the width it began from, and the one it is at once the handle has moved (null: pressed and not moved); the
  // widths and the styles of the page before it, to put back if it is taken away.
  const from = React.useRef(0)
  const live = React.useRef<number | null>(null)
  const before = React.useRef<{ widths: ColumnWidths; page: { col: string; table: string } | null } | null>(null)
  /** A column is fitted to what it holds; one that grows goes back to taking what the others leave. */
  const fit = (column: DataColumn<Row>) => {
    if (column.grow) {
      setWidths(releaseColumn(widths, column.id))
      return
    }
    const table = box.current?.querySelector('table')
    const head = headOf(column.id)
    if (!table || !head) return
    const before = drawnNow()
    const col = Array.from(table.querySelectorAll('col')).find((el) => el.dataset['column'] === column.id)
    // The browser says how wide the content is: for the time of one reading the table is laid out by its content, with
    // this column free, and nothing is painted in between.
    // shortcut: only the rows in the page are read, so with `virtual` a longer cell far away is not counted; measure the text of every row if that is asked.
    const kept = { layout: table.style.tableLayout, width: table.style.width, col: col?.style.width ?? '' }
    table.style.tableLayout = 'auto'
    table.style.width = 'max-content'
    if (col) col.style.width = 'auto'
    const wide = Math.ceil(head.getBoundingClientRect().width)
    table.style.tableLayout = kept.layout
    table.style.width = kept.width
    if (col) col.style.width = kept.col
    setWidths(resizeColumn(shown, widths, before, column.id, wide))
  }
  /** What the handle of a column needs: the width it has, and what a drag, a key and a double press do to it. */
  const sizer = (column: DataColumn<Row>, at: number): ResizableWidthState => {
    const min = clampWidth(column, 0)
    const current = layout?.widths[at] ?? seen[column.id] ?? min
    // A column that grows is never held narrower than the box, or than it is drawn: its first touch keeps its width.
    const wide = Math.max(room, current)
    const max = widestOf(column, wide)
    const clamp = (value: number) => clampWidth(column, value, wide)
    const now = () => headOf(column.id)?.getBoundingClientRect().width ?? current
    const give = (width: number) => setWidths(resizeColumn(shown, widths, drawnNow(), column.id, width))
    return {
      current,
      min,
      max,
      auto: false,
      measured: null,
      dragging: dragging === column.id,
      clamp,
      // A press alone sets nothing: a handle pressed and let go leaves the table as it was.
      startDrag: () => {
        from.current = clamp(now())
        live.current = null
        before.current = { widths, page: null }
        setDragging(column.id)
        return from.current
      },
      // The moves of a drag set the column in the page and not in the state: a table of many rows is not drawn again at each.
      moveDrag: (next) => {
        const width = clamp(next)
        if (live.current === null && width === from.current) return
        live.current = width
        const table = box.current?.querySelector('table')
        const col = Array.from(table?.querySelectorAll('col') ?? []).find((el) => el.dataset['column'] === column.id)
        // The first move of a column with no width of its own: every column takes the one it is drawn with, so that the next moves have columns to set.
        if (!table || !col || widths[column.id] === undefined) {
          give(width)
          return
        }
        if (before.current && !before.current.page) before.current = { ...before.current, page: { col: col.style.width, table: table.style.width } }
        col.style.width = `${width}px`
        table.style.width = tableWidth(columnLayout(shown, { ...widths, [column.id]: width }).total)
      },
      endDrag: () => {
        const final = live.current
        live.current = null
        before.current = null
        setDragging(null)
        if (final !== null) give(final)
      },
      cancelDrag: () => {
        const was = before.current
        live.current = null
        before.current = null
        setDragging(null)
        if (!was) return
        // The page is put back where the drag set it by hand, and the widths to what they were before it.
        const table = box.current?.querySelector('table')
        const col = Array.from(table?.querySelectorAll('col') ?? []).find((el) => el.dataset['column'] === column.id)
        if (col && was.page) col.style.width = was.page.col
        if (table && was.page) table.style.width = was.page.table
        setWidths(was.widths)
      },
      // The handle counts from the width it was told; a column that takes the rest is as wide as it is drawn now.
      stepTo: (next) => give(clamp(next === min || next === max ? next : now() + (next - current))),
      reset: () => fit(column),
    }
  }
  // Whether the table is scrolled sideways: the column that stays draws its line only then.
  const [aside, setAside] = React.useState(false)
  React.useEffect(() => {
    const el = box.current
    if (!pinFirst || !el) return
    const read = () => setAside(el.scrollLeft !== 0)
    read()
    el.addEventListener('scroll', read, { passive: true })
    return () => el.removeEventListener('scroll', read)
  }, [pinFirst])
  // The rows are one Tab stop when something can be done with one.
  const navigable = onRowPress !== undefined || onRowKeyDown !== undefined || selection !== undefined || tree
  const groups = isGroupRow !== undefined
  const levels = React.useMemo(() => (tree ? model.map((item) => rowLevel?.(item.original as Row) ?? 1) : []), [tree, model, rowLevel])
  const place = React.useMemo(() => (tree ? siblings(levels) : null), [tree, levels])

  // The focus: the row that had it last (the Tab stop), and whether it is in the table now.
  const [focused, setFocused] = React.useState<string | null>(null)
  const [inside, setInside] = React.useState(false)
  // `virtual`: the headings that stay in sight are as tall as the row of the headings, and the rows scroll under them.
  const [head, setHead] = React.useState(0)
  React.useLayoutEffect(() => {
    if (!virtual) return
    const header = box.current?.querySelector('thead')
    const measure = () => setHead(header?.offsetHeight ?? 0)
    measure()
    if (!header || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [virtual, shownIds, checks])
  const shelf = virtual ? head : 0
  // The places that stay in the page whatever the scroll: the row with the focus, and the group in sight, whose heading
  // is under the table's own.
  const places = React.useMemo(() => (virtual ? new Map(model.map((item, index) => [item.id, index])) : null), [virtual, model])
  const held = virtual && inside && focused !== null ? places?.get(focused) : undefined
  const grouped = React.useMemo(() => (virtual && groups ? model.flatMap((item, index) => (isGroupRow(item.original as Row) ? [index] : [])) : []), [virtual, groups, model, isGroupRow])
  const keep = React.useCallback(
    (range: Range) => {
      const base = defaultRangeExtractor(range)
      const extra: number[] = []
      if (held !== undefined && held < model.length) extra.push(held)
      // The last group at or before the first row in sight.
      let low = 0
      let high = grouped.length - 1
      let found = -1
      while (low <= high) {
        const mid = (low + high) >> 1
        if (grouped[mid]! <= range.startIndex) {
          found = grouped[mid]!
          low = mid + 1
        } else high = mid - 1
      }
      if (found >= 0) extra.push(found)
      if (extra.length === 0) return base
      return [...new Set([...base, ...extra])].sort((a, b) => a - b)
    },
    [held, grouped, model.length],
  )
  const virtualizer = useVirtualizer({
    count: model.length,
    getScrollElement: () => box.current,
    estimateSize: () => 40,
    overscan: 12,
    enabled: virtual,
    rangeExtractor: keep,
    // The rows are under the headings in the box: their places begin there, and a row scrolled to is put under them (and
    // under a group's heading).
    scrollMargin: shelf,
    scrollPaddingStart: shelf * (groups ? 2 : 1),
  })
  const drawn = virtual ? virtualizer.getVirtualItems() : null
  const indexes = drawn ? drawn.map((item) => item.index) : model.map((_, index) => index)

  // One Tab stop for the rows: the row that had the focus last, else the chosen one, else the first one in sight
  // (with `virtual` the first rows drawn are above the box, kept ready for a scroll up).
  const drawnIds = indexes.map((index) => model[index]?.id)
  const offset = virtual ? (virtualizer.scrollOffset ?? 0) : 0
  const inSight = drawn?.find((item) => item.start >= offset)?.index ?? indexes[0] ?? 0
  const stop = focused != null && drawnIds.includes(focused) ? focused : current != null && drawnIds.includes(current) ? current : model[inSight]?.id
  // The row to give the focus to once it is drawn: the first or the last of the data, reached with Home or End.
  const wanted = React.useRef<string | null>(null)
  const rowEl = (id: string | null | undefined) => Array.from(box.current?.querySelectorAll<HTMLTableRowElement>(ROW) ?? []).find((el) => el.dataset['rowId'] === id)
  React.useLayoutEffect(() => {
    if (wanted.current === null) return
    const row = rowEl(wanted.current)
    if (!row) return
    wanted.current = null
    row.focus()
  })
  const toggle = (row: Row, open: boolean) => onRowOpenChange?.(row, open)
  /** The row at a place of the data gets the focus: now if it is in the page, else when it is drawn. */
  const goTo = (at: number) => {
    const target = model[at]
    if (!target) return
    const there = rowEl(target.id)
    if (there) {
      wanted.current = null
      there.focus()
      return
    }
    if (!virtual) return
    wanted.current = target.id
    virtualizer.scrollToIndex(at)
  }
  const range = useCheckRange(model, selection, props['aria-label'], box, goTo)
  const keys = (event: React.KeyboardEvent<HTMLTableRowElement>, row: Row) => {
    if (event.target !== event.currentTarget) return
    if (range.escape(event)) return
    onRowKeyDown?.(row, event)
    if (event.defaultPrevented) return
    // A key with a command held is the browser's or the system's.
    if (event.altKey || event.ctrlKey || event.metaKey) return
    move(event, row)
  }
  const move = (event: React.KeyboardEvent<HTMLTableRowElement>, row: Row) => {
    const from = event.currentTarget
    const index = Number(from.dataset['index'] ?? 0)
    const key = event.key
    const take = () => event.preventDefault()
    const navigate = (to: number) => {
      if (event.shiftKey && selection?.onRangeChange) range.move(index, to)
      goTo(to)
    }
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      if (event.shiftKey) return
      // The key that goes in is the one that points to the end of the line: Left in a language written from the right.
      const goesIn = (key === 'ArrowRight') !== (getComputedStyle(from).direction === 'rtl')
      const state = rowOpen?.(row)
      if (goesIn) {
        // Right opens a row that holds others and, on one that is open, goes to the first row it holds.
        if (state === false && onRowOpenChange) {
          take()
          toggle(row, true)
        } else if (state === true && (levels[index + 1] ?? 0) > (levels[index] ?? 1)) {
          take()
          goTo(index + 1)
        }
        return
      }
      // Left closes a row that is open and, on any other, goes to the row that holds it.
      if (state === true && onRowOpenChange) {
        take()
        toggle(row, false)
        return
      }
      let parent = index - 1
      while (parent >= 0 && (levels[parent] ?? 1) >= (levels[index] ?? 1)) parent--
      if (parent >= 0 && levels.length > 0) {
        take()
        goTo(parent)
      }
      return
    }
    if (key === 'PageDown' || key === 'PageUp') {
      // A page is the rows that fit in the box, less one, so the one the eye was on stays in sight.
      take()
      const height = from.offsetHeight
      const fit = box.current && height > 0 ? Math.floor(box.current.clientHeight / height) - 1 : 10
      const by = Math.max(1, fit) * (key === 'PageDown' ? 1 : -1)
      navigate(Math.min(model.length - 1, Math.max(0, index + by)))
      return
    }
    const to = key === 'ArrowDown' ? index + 1 : key === 'ArrowUp' ? index - 1 : key === 'Home' ? 0 : key === 'End' ? model.length - 1 : null
    if (to !== null) {
      // The ends of the data may not be in the page: goTo scrolls there and takes the focus when the row is drawn.
      if (to >= 0 && to < model.length) {
        take()
        navigate(to)
      }
      return
    }
    if ((key === 'Enter' || key === ' ') && !event.shiftKey) {
      take()
      // With a choice, Space ticks the row (the app's keys came first); Enter is the row's press.
      if (key === ' ' && selection) {
        // The same guards as the check: a row with no check, or a blocked one, is not ticked from the keyboard either.
        const state = selection.isSelected(row)
        if (state !== null && selection.isDisabled?.(row) !== true) selection.onSelectedChange(row, state !== true)
      } else onRowPress?.(row)
    }
  }
  /** A press on a control inside a cell is that control's. */
  const press = (event: React.MouseEvent<HTMLTableRowElement>, row: Row) => {
    const inner = (event.target as HTMLElement).closest('button, a, input, select, textarea, label, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="menuitem"], [contenteditable="true"]')
    if (inner && inner !== event.currentTarget && event.currentTarget.contains(inner)) return
    onRowPress?.(row)
  }

  const check = (state: boolean | 'mixed' | null | undefined) => (state === 'mixed' ? ('indeterminate' as const) : state === true)
  const filler = layout?.filler === true
  const span = shown.length + (selection ? 1 : 0) + (filler ? 1 : 0)
  const spacer = (key: string, height: number) =>
    height > 0 ? (
      <tr key={key} aria-hidden="true" data-slot="table-spacer" style={{ height }}>
        <td colSpan={span} />
      </tr>
    ) : null

  const rowAt = (index: number) => {
    const item = model[index]
    if (!item) return null
    const row = item.original as Row
    const group = isGroupRow?.(row) === true
    const open = rowOpen?.(row)
    const selected = selection?.isSelected(row)
    const disabled = selected !== null && selection?.isDisabled?.(row) === true
    const { preview } = range
    const state = preview && selected !== null && !disabled && index >= preview.first && index <= preview.last ? preview.checked : selected
    const level = levels[index] ?? 1
    const caret = <Caret open={open} onToggle={() => toggle(row, !open)} label={open ? words.table.fold : words.table.unfold} />
    const mark = selection ? (
      // A press on the check, or near it, leaves the focus on the row, which is the Tab stop (the check is not).
      <TableCell key="select" onPointerDownCapture={range.resetClick} onClickCapture={range.focusCheck} {...range.pointer} className={cn(pinFirst ? cn(CHECKS, PINNED_FOCUS, 'start-0', !group && PINNED) : 'w-0', group && STICKY, group && pinFirst && 'z-10', (group || pinFirst) && cn(RING, RING_START))}>
        {state === null ? null : (
          <Checkbox tabIndex={-1} checked={check(state)} onCheckedChange={(next) => selection.onSelectedChange(row, next === true)} disabled={disabled} className={range.pointer && !disabled ? 'touch-pinch-zoom select-none' : undefined} aria-label={selection.label?.(row) ?? words.table.selectRow} />
        )}
      </TableCell>
    ) : null
    return (
      <TableRow
        key={item.id}
        ref={virtual ? virtualizer.measureElement : undefined}
        data-index={index}
        data-row-id={item.id}
        data-group={group || undefined}
        aria-rowindex={virtual ? index + 2 : undefined}
        aria-level={tree ? level : undefined}
        aria-posinset={place?.pos[index]}
        aria-setsize={place?.size[index]}
        aria-expanded={tree ? open : undefined}
        // A row of which some are chosen is neither: its check says «mixed», and `aria-selected` has no such value. A row with no check says nothing.
        aria-selected={tree && selection && state !== 'mixed' && state !== null ? state === true : undefined}
        current={current != null && item.id === current}
        tabIndex={navigable ? (item.id === stop ? 0 : -1) : undefined}
        onClick={onRowPress ? (event) => press(event, row) : undefined}
        onFocus={navigable ? (event) => (event.target === event.currentTarget ? setFocused(item.id) : undefined) : undefined}
        onKeyDown={navigable ? (event) => keys(event, row) : undefined}
        onKeyUp={range.pointer ? range.release : undefined}
        className={cn(navigable && 'cursor-default', group && 'font-medium text-ink')}
      >
        {mark}
        {group ? (
          <TableCell colSpan={shown.length + (filler ? 1 : 0)} grow className={cn(STICKY, RING, RING_END, !selection && RING_START)}>
            {/* With a column that stays, what the group says stays too: at the start of the row, after the checks. */}
            <div className={cn('flex min-w-0 items-center gap-1', pinFirst && 'sticky w-fit max-w-full', pinFirst && (selection ? 'start-13.5' : 'start-3'))}>
              {caret}
              {groupCell ? groupCell(row) : shown[0]?.cell(row)}
            </div>
          </TableCell>
        ) : (
          shown.map((column, at) => (
            <TableCell
              key={column.id}
              align={column.align}
              // A table laid out by its columns gives each its width: a cell cuts what does not fit on one line.
              grow={layout ? false : column.grow}
              style={tree && at === 0 ? ({ '--depth': level } as React.CSSProperties) : undefined}
              className={cn(layout && 'truncate', !layout && at === 0 && !column.grow && column.minWidth === undefined && 'whitespace-nowrap', tree && at === 0 && INDENT, column.className, pinFirst && at === 0 && cn(PINNED, PINNED_FOCUS, EDGE_CELL, RING, selection ? 'start-10.5' : cn('start-0', RING_START), shown.length === 1 && !filler && RING_END))}
            >
              {tree && at === 0 ? (
                <div className="flex min-w-0 items-center gap-1">
                  {caret}
                  {layout ? <span className="min-w-0 truncate">{column.cell(row)}</span> : column.cell(row)}
                </div>
              ) : column.contextualActions ? (
                <div data-contextual-actions="group">{column.cell(row)}</div>
              ) : (
                column.cell(row)
              )}
            </TableCell>
          ))
        )}
        {filler && !group ? <td aria-hidden="true" data-slot="table-filler" /> : null}
      </TableRow>
    )
  }

  // The rows in the page, with the room of those that are not: before the first, between two that are not neighbours (the
  // row with the focus, a group's heading) and after the last.
  const lines: React.ReactNode[] = []
  if (drawn) {
    let reach = shelf
    drawn.forEach((item) => {
      lines.push(spacer(`room-${item.index}`, item.start - reach), rowAt(item.index))
      reach = item.end
    })
    lines.push(spacer('room-end', drawn.length > 0 ? virtualizer.getTotalSize() + shelf - reach : 0))
  } else {
    indexes.forEach((index) => lines.push(rowAt(index)))
  }

  return (
    <Table
      containerRef={boxRef}
      columnLines={columnLines}
      // A first column that stays in place is not faded at the start while the others scroll under it; the end still is.
      shade={pinFirst ? 'end' : true}
      // The box keeps a row it scrolls to (focus, a key) clear of the headings that stay in sight, and of a group's.
      containerClassName={cn(groups ? 'scroll-pt-[calc(var(--row-height)*2)]' : 'scroll-pt-(--row-height)', GROUND[surface], fill && 'h-full min-h-0', className)}
      role={tree ? 'treegrid' : undefined}
      aria-multiselectable={tree && selection ? true : undefined}
      aria-rowcount={virtual ? model.length + 1 : undefined}
      data-aside={pinFirst && aside ? '' : undefined}
      className={layout ? 'table-fixed' : undefined}
      style={layout ? { width: tableWidth(layout.total) } : undefined}
      onFocus={() => setInside(true)}
      onBlur={(event) => {
        const next = event.relatedTarget
        const outside = !event.currentTarget.contains(next as Node | null)
        if (outside || !(next instanceof Element && next.matches(ROW))) range.cancel()
        if (outside) setInside(false)
      }}
      {...props}
    >
      {layout ? (
        <colgroup>
          {selection ? <col className="w-10.5" /> : null}
          {shown.map((column, at) => (
            <col key={column.id} data-column={column.id} style={{ width: layout.widths[at] ?? undefined }} />
          ))}
          {filler ? <col /> : null}
        </colgroup>
      ) : null}
      <TableHeader>
        <tr aria-rowindex={virtual ? 1 : undefined}>
          {selection ? (
            <TableHead key="select" sticky className={pinFirst ? cn(CHECKS, PINNED_FOCUS, 'start-0 z-11') : 'w-0'}>
              {selection.onSelectAll ? (
                <Checkbox checked={check(selection.selectAll ?? false)} onCheckedChange={(next) => selection.onSelectAll?.(next === true)} disabled={selection.selectAllDisabled} aria-label={words.table.selectAll} />
              ) : (
                <span className="sr-only">{words.table.select}</span>
              )}
            </TableHead>
          ) : null}
          {shown.map((column, at) => {
            const direction = sorted?.column === column.id ? (sorted.descending ? 'descending' : 'ascending') : 'none'
            const handle = resizable && column.resizable !== false
            return (
              <TableHead
                key={column.id}
                id={handle ? `${uid}-${at}` : undefined}
                data-column={column.id}
                align={column.align}
                sticky
                aria-sort={column.sortValue ? direction : undefined}
                // The name of the column, and not its controls: a heading with a handle in it would be read as both.
                aria-label={handle ? columnName(column) : typeof column.header === 'string' ? undefined : column.label}
                // A table laid out by its content still keeps a column that says its least width at it (the name, on a phone).
                style={!layout && column.minWidth !== undefined ? { minWidth: column.minWidth } : undefined}
                className={cn(layout && 'overflow-hidden text-ellipsis', column.className, pinFirst && at === 0 && cn('z-11', PINNED_FOCUS, EDGE_HEAD, selection ? 'start-10.5' : 'start-0'))}
              >
                {column.sortValue ? (
                  <button
                    type="button"
                    data-slot="table-sort"
                    aria-label={words.table.sortBy(columnName(column))}
                    onClick={() => setSort(nextSort(sorted, column.id))}
                    className={cn(
                      'group/sort -mx-1 inline-flex min-h-6 items-center gap-1 rounded-md px-1 py-0.5 text-2xs font-medium pointer-coarse:min-h-11 hover:bg-ink/4 hover:text-ink active:bg-ink/6 active:text-ink',
                      direction !== 'none' && 'text-ink',
                      column.align === 'end' && 'flex-row-reverse',
                      // Cut at the width of the heading, with the 4px the button stands out of it at each side.
                      layout && 'box-content max-w-full',
                      FOCUS_RING_INSET,
                    )}
                  >
                    {layout ? <span className="min-w-0 truncate">{column.header}</span> : column.header}
                    {/* The arrow keeps its room when the column is not the one sorted by, so the headings do not shift. Quiet, it
                        shows under the pointer and with the keyboard's focus: this heading sorts. */}
                    <span aria-hidden="true" className={cn('inline-flex [&_svg]:size-3.5', direction === 'none' && 'invisible text-ink-mute group-hover/sort:visible group-focus-visible/sort:visible')}>
                      {direction === 'descending' ? <ArrowDown /> : <ArrowUp />}
                    </span>
                  </button>
                ) : (
                  column.header
                )}
                {/* The handle is at the end of the heading and inside it: the next heading would cover the half that stood out. */}
                {handle ? <ResizeHandle edge="end" slot="table-resize" label={words.table.resizeColumn(columnName(column))} controls={`${uid}-${at}`} state={sizer(column, at)} className="translate-x-0 rtl:translate-x-0" /> : null}
              </TableHead>
            )
          })}
          {filler ? <TableHead sticky aria-hidden="true" data-slot="table-filler" className="p-0" /> : null}
        </tr>
      </TableHeader>
      <AnimatedTableBody active={motionAllowed && !virtual} orderKey={virtual ? '' : model.map((item) => item.id).join('\0')}>
        {model.length === 0 ? (
          <tr data-slot="table-empty">
            <td colSpan={Math.max(1, span)} className="px-3 py-10 text-center text-sm text-ink-mute">
              {empty ?? words.table.empty}
            </td>
          </tr>
        ) : null}
        {lines}
      </AnimatedTableBody>
    </Table>
  )
}

export { DataTable }
