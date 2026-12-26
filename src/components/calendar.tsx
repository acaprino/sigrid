// Month, year and day calendar grid on Ark UI's DatePicker (`@ark-ui/react/date-picker`): title between two plain
// arrows, weekday row in semibold muted text, days as 36px plain buttons with l2 corners and a quiet fill under the
// pointer, the chosen day solid in the accent, today marked by a short spot dash under the number, 16px of padding.
// With large text on a narrow place the title takes the lines it needs and the days that do not fit scroll sideways.
// The grid itself is not written here: it is the day, month and year views of Ark UI's DatePicker. It lives inside a `DatePicker.Root` (see
// `components/DateField.tsx`), which holds the value. In an `inline` root the calendar is also the picker's content (Zag
// looks there for the day to focus): it stands bare in the root, with no `DatePicker.Content` around it.
// Ark gives the grid and its keyboard (arrows between days, PageUp and PageDown for the month, with Shift for the year,
// Home and End for the week, Enter chooses; one day only has `tabIndex` 0), the days outside the month, today, the
// title that opens the months and then the years, and the announcement of the month when it changes.
// Ours: the sizes (a day is the density token `--control-sm`, 2.25rem at `normal`, 2.75rem with a finger, or less where
// the calendar's own width is less: it is measured in container units, never from the window; the days outside the month softer), the names in English (see `CALENDAR_WORDS`), a real `<button>` for each day (Space
// chooses too), the weekday headers left readable by screen readers, with the full name in `abbr`, and Home and End
// for the start and the end of the week, as in the APG date grid (Ark's go to the start and the end of the month).
import * as React from 'react'
import { DatePicker, useDatePickerContext, type DatePickerRootProps } from '@ark-ui/react/date-picker'
import { Icon } from "../icons"
import { cn } from '../lib/utils'
import { useChangedSinceMount } from '../internal/reveal'
import { useMotionAllowed } from '../internal/motion'
import { DEFAULT_WORDS, useWords, type Words as ToolkitWords } from '../words'
import { FOCUS_RING } from '../lib/focus'

type Words = NonNullable<DatePickerRootProps['translations']>
type View = 'day' | 'month' | 'year'

const SPAN = { day: 'month', month: 'year', year: 'decade' } as const satisfies Record<View, string>

/** The names Ark's parts take, from the toolkit's words. A day is named by its full date («Saturday, November 7, 2026»), in the field's locale. */
export function calendarWords(words: ToolkitWords): Words {
  return {
    dayCell: (state) => state.valueText,
    prevTrigger: (view) => words.date.previous(SPAN[view]),
    nextTrigger: (view) => words.date.next(SPAN[view]),
    content: words.date.calendar,
  }
}

/** The names in English: the toolkit's placeholders (`calendarWords` gives an app's). */
export const CALENDAR_WORDS: Words = calendarWords(DEFAULT_WORDS)

const NAV_CLASS = cn(
  'inline-flex size-(--cell-size) shrink-0 select-none items-center justify-center rounded-md p-0 text-ink-soft hover:bg-ink/6 hover:text-foreground active:bg-ink/10 active:text-foreground disabled:pointer-events-none disabled:opacity-50',
  FOCUS_RING,
)

const CELL_CLASS = cn(
  // With a finger a day is never shorter than 36px, even where the calendar's width makes it narrower than that.
  'relative flex size-full min-h-(--cell-size) min-w-0 select-none items-center justify-center rounded-md p-0 font-normal text-sm leading-none pointer-coarse:min-h-9',
  'hover:bg-ink/6 active:bg-ink/10',
  FOCUS_RING,
  'focus-visible:z-10',
  // Today: short dash under the number, in the spot mark (in the chosen day's text color when it is chosen).
  "data-today:font-semibold data-today:after:absolute data-today:after:bottom-1 data-today:after:left-1/2 data-today:after:h-0.5 data-today:after:w-2 data-today:after:-translate-x-1/2 data-today:after:rounded-full data-today:after:bg-spot-mark data-today:after:content-['']",
  // Days outside the month: `text-ink-soft` (not a half-transparent ink) to keep the text at 4.5:1.
  'data-outside-range:text-ink-soft',
  // A range: the days between the two ends take the selection tint (R1), the ends are chosen days; while the last day
  // is being chosen, the days the pointer would take in have the hover fill.
  '[&[data-in-range]:not([data-selected])]:bg-selected [&[data-in-range]:not([data-selected])]:text-selected-ink [&[data-in-hover-range]:not([data-selected])]:bg-ink/6',
  'data-selected:bg-primary data-selected:font-semibold data-selected:text-primary-foreground data-selected:hover:bg-accent-hover data-selected:active:bg-accent-active data-selected:after:bg-primary-foreground',
  'aria-disabled:pointer-events-none aria-disabled:text-ink-mute',
)

/** The title between the arrows: it opens the months, and from there the years. */
function Header({ view }: { view: View }) {
  const picker = useDatePickerContext()
  const range = picker.visibleRangeText.formatted
  const changed = useChangedSinceMount(range)
  const words = useWords().date
  // Its name says what it shows and what pressing it does (the visible text is part of the name).
  const next = view === 'year' ? range : words.chooseView(range, view === 'day' ? 'month' : 'year')
  return (
    <DatePicker.ViewControl className="flex w-full items-center justify-between gap-1">
      <DatePicker.PrevTrigger className={NAV_CLASS}>
        <Icon name="back" className="size-4" />
      </DatePicker.PrevTrigger>
      <DatePicker.ViewTrigger
        aria-label={next}
        className={cn('min-h-(--cell-size) min-w-0 flex-1 select-none rounded-md px-1 wrap-anywhere font-semibold text-sm hover:bg-ink/6 active:bg-ink/10 disabled:hover:bg-transparent', FOCUS_RING)}
      >
        <DatePicker.RangeText key={range} data-reveal={changed ? 'label' : undefined} />
      </DatePicker.ViewTrigger>
      <DatePicker.NextTrigger className={NAV_CLASS}>
        <Icon name="chevron" className="size-4 rtl:-scale-x-100" />
      </DatePicker.NextTrigger>
    </DatePicker.ViewControl>
  )
}

/** Zag focuses a day without scrolling: where the days scroll sideways, the focused one is brought in with its ring. */
function revealDay({ currentTarget: box, target }: React.FocusEvent<HTMLDivElement>) {
  if (box.scrollWidth <= box.clientWidth) return
  const day = target.getBoundingClientRect()
  const { left, right } = box.getBoundingClientRect()
  box.scrollLeft += Math.min(0, day.left - 4 - left) + Math.max(0, day.right + 4 - right)
}

/** The twelve months, or the years of a decade: four per row. */
function Choices({ view }: { view: 'month' | 'year' }) {
  const picker = useDatePickerContext()
  const rows = view === 'month' ? picker.getMonthsGrid({ columns: 4, format: 'short' }) : picker.getYearsGrid({ columns: 4 })
  return (
    <DatePicker.View view={view} className="flex w-(--month-width) max-w-full flex-col gap-3">
      <Header view={view} />
      <DatePicker.Table className="w-full border-collapse">
        <DatePicker.TableBody>
          {rows.map((row, index) => (
            <DatePicker.TableRow key={index} className="mt-1 flex w-full gap-1 first:mt-0">
              {row.map((cell) => (
                <DatePicker.TableCell key={cell.value} value={cell.value} className="flex-1 p-0 text-center">
                  <DatePicker.TableCellTrigger asChild>
                    <button type="button" className={cn(CELL_CLASS, 'h-(--cell-size)')}>
                      {cell.label}
                    </button>
                  </DatePicker.TableCellTrigger>
                </DatePicker.TableCell>
              ))}
            </DatePicker.TableRow>
          ))}
        </DatePicker.TableBody>
      </DatePicker.Table>
    </DatePicker.View>
  )
}

export type CalendarProps = {
  /** Ease a changed month or year label in place. Inherits MotionProvider. */
  animated?: boolean | undefined
  /**
   * A click, Enter or Space on the day that is already chosen calls this instead of choosing it again (the reminder
   * uses it to remove the day).
   */
  syncRangeFocus?: boolean | undefined
  onPressSelected?: (() => void) | undefined
  className?: string | undefined
}

function Calendar({ syncRangeFocus, onPressSelected, animated, className }: CalendarProps) {
  const motion = useMotionAllowed(animated)
  const picker = useDatePickerContext()
  const grid = React.useRef<HTMLTableElement>(null)
  const root = React.useRef<HTMLDivElement>(null)
  // From days to months to years the view that had focus is hidden: before the browser drops that focus on nothing
  // (see the note on the day cells), it is parked on the card; Ark then moves it to the active cell of the new view.
  const { view } = picker
  React.useLayoutEffect(() => {
    const focused = root.current?.ownerDocument.activeElement
    if (focused instanceof HTMLElement && root.current?.contains(focused) && focused.closest('[data-part="view"][hidden]')) {
      root.current.closest<HTMLElement>('[data-part="content"]')?.focus({ preventScroll: true })
    }
  }, [view])
  // Home and End: the first and the last day of the focused day's week, in the order the header shows.
  const weekEdge = (e: React.KeyboardEvent) => {
    if (e.key !== 'Home' && e.key !== 'End') return
    const first = picker.weekDays[0]
    if (!first) return
    e.preventDefault()
    const from = picker.focusedValue
    const along = (((from.toDate('UTC').getUTCDay() - first.value.toDate('UTC').getUTCDay()) % 7) + 7) % 7
    picker.setFocusedValue(e.key === 'Home' ? from.subtract({ days: along }) : from.add({ days: 6 - along }))
    // Ark moves its roving `tabIndex` to that day; focus follows it once the grid has rendered it, skipping outside-range cells.
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLElement>('[data-part="table-cell-trigger"][data-view="day"][data-focus]:not([data-outside-range])')?.focus({ preventScroll: true }),
    )
  }
  const firstHeadingId = React.useId()
  const secondHeadingId = React.useId()
  const second = picker.numOfMonths > 1 ? picker.getOffset({ months: 1 }) : null
  const hasSecond = second !== null
  const [sideBySide, setSideBySide] = React.useState(false)
  React.useLayoutEffect(() => {
    const el = root.current
    const host = el?.parentElement
    if (!hasSecond || !el || !host || typeof ResizeObserver === 'undefined') {
      setSideBySide(false)
      return
    }
    const read = () => {
      const view = el.ownerDocument.defaultView
      const style = view?.getComputedStyle(host)
      const maxW = style ? Number.parseFloat(style.maxWidth) : Number.NaN
      const pad = style ? (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0) : 0
      const width = Number.isFinite(maxW) && maxW > 0 ? maxW : host.clientWidth
      const available = width - pad
      const cell = view?.matchMedia?.('(pointer: coarse)').matches ? 44 : 32
      // Two 7-column grids (plus 6×4px gaps each), 16px between months and 32px calendar padding.
      setSideBySide(available >= 2 * (7 * cell + 24) + 16 + 32)
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(host)
    return () => observer.disconnect()
  }, [hasSecond])
  const renderGrid = (
    weeks: typeof picker.weeks,
    visibleRange: typeof picker.visibleRange,
    ref?: React.RefObject<HTMLTableElement | null>,
    heading?: string,
    headingId?: string,
  ) => (
    // The 4px around the days, taken back by the margin, is the room of a focus ring at the edge of a box that scrolls.
    <div
      onFocus={revealDay}
      // design-check-ignore-next-line dimension-value: the month's width and the 4px of room on each side
      className="-m-1 flex w-[calc(var(--month-width)+0.5rem)] max-w-[calc(100%+0.5rem)] flex-col gap-2 overflow-x-auto overscroll-x-contain p-1"
    >
      {heading ? (
        <p id={headingId} className="text-center text-xs font-medium text-ink-soft">
          {heading}
        </p>
      ) : null}
      <DatePicker.Table ref={ref} aria-labelledby={heading ? headingId : undefined} onKeyDown={weekEdge} className="w-full border-collapse">
        {/* Ark hides the header row from screen readers (each day says its weekday): here it stays, as in a table. */}
        <DatePicker.TableHead aria-hidden={false}>
          <DatePicker.TableRow className="flex gap-1">
            {picker.weekDays.map((day) => (
              <DatePicker.TableHeader key={day.long} scope="col" abbr={day.long} className="flex h-(--cell-size) min-w-0 flex-1 select-none items-center justify-center pointer-coarse:h-9 font-semibold text-sm text-ink-mute">
                {/* A day narrower than its short name (31px with a mouse, 36px with a finger, where the calendar is
                    narrower than its days at their size) is headed by its one letter, so the row keeps to the days. */}
                <span className={sideBySide ? '@max-[31rem]:hidden pointer-coarse:@max-[35.5rem]:hidden' : '@max-[15rem]:hidden pointer-coarse:@max-[17.25rem]:hidden'}>{day.short}</span>
                <span className={sideBySide ? 'hidden @max-[31rem]:inline pointer-coarse:@max-[35.5rem]:inline' : 'hidden @max-[15rem]:inline pointer-coarse:@max-[17.25rem]:inline'}>{day.narrow}</span>
              </DatePicker.TableHeader>
            ))}
          </DatePicker.TableRow>
        </DatePicker.TableHead>
        <DatePicker.TableBody>
          {weeks.map((week, index) => (
            <DatePicker.TableRow key={index} className="mt-1 flex w-full gap-1">
              {week.map((day, column) => {
                const cellState = picker.getDayTableCellState({ value: day, visibleRange })
                // In two-month view, leave outside-range slots empty so adjacent months never mount duplicate date IDs or double tab stops.
                if (second && cellState.outsideRange) {
                  return <td key={column} aria-hidden="true" className="relative aspect-square flex-1 select-none p-0" />
                }
                const again = onPressSelected && cellState.selected ? onPressSelected : undefined
                return (
                  // Keyed by its place, not by its date: when the month changes the buttons stay (with other days),
                  // so the focused one is not removed from under the keyboard. Inside a modal sheet a focus that
                  // falls on nothing is taken back by the sheet, and Ark would close the card as "focus outside".
                  <DatePicker.TableCell key={column} value={day} visibleRange={visibleRange} className="relative aspect-square flex-1 select-none p-0 text-center">
                    <DatePicker.TableCellTrigger
                      asChild
                      // Before Ark's own handlers: a prevented event is one they leave alone.
                      onClick={(e: React.MouseEvent) => {
                        // Zag resets a completed range on click without moving its keyboard cursor.
                        // Keep the next arrow relative to the day just chosen, even on touch.
                        if (syncRangeFocus && picker.value.length === 2 && cellState.selectable) picker.setFocusedValue(day)
                        if (!again) return
                        e.preventDefault()
                        again()
                      }}
                      onKeyDown={(e: React.KeyboardEvent) => {
                        if (!again || e.nativeEvent.isComposing || e.key !== 'Enter') return
                        e.preventDefault()
                        again()
                      }}
                    >
                      <button type="button" className={CELL_CLASS}>
                        {day.day}
                      </button>
                    </DatePicker.TableCellTrigger>
                  </DatePicker.TableCell>
                )
              })}
            </DatePicker.TableRow>
          ))}
        </DatePicker.TableBody>
      </DatePicker.Table>
    </div>
  )
  return (
    <div
      {...(picker.inline ? picker.getContentProps() : {})}
      ref={root}
      data-slot="calendar"
      data-label-motion={motion ? '' : undefined}
      data-months={picker.numOfMonths}
      className={cn(
        // The calendar is as wide as its days at their size (`--cell-base`), and never wider than its place: it is the
        // container its days are measured in (`cqi`), so where the place is narrower (a phone of 320px, a narrow card)
        // each day is a seventh of what is left, still square, and the arrows and Sunday stay inside.
        // design-check-ignore-next-line dimension-value: 16px whatever the size of the text, whose growth the days need
        '@container w-(--calendar-width) max-w-full p-[16px] outline-hidden [--cell-base:var(--control-sm)] pointer-coarse:[--cell-base:2.75rem]',
        // One month (or two, one under the other): seven days, the six 4px gaps between them, 16px of padding each side.
        // Two side by side: twice that, and 16px between the months.
        sideBySide
          ? '[--calendar-width:calc(14*var(--cell-base)+4rem+32px)] [--cell-size:min(var(--cell-base),calc(((100cqi-1rem)/2-1.5rem)/7))]'
          : '[--calendar-width:calc(7*var(--cell-base)+1.5rem+32px)] [--cell-size:min(var(--cell-base),calc((100cqi-1.5rem)/7))]',
        '[--month-width:calc(7*var(--cell-size)+1.5rem)]',
        className,
      )}
    >
      <DatePicker.View view="day" className="flex max-w-full flex-col gap-3">
        <Header view="day" />
        {second ? (
          <div className={cn('flex max-w-full gap-4', sideBySide ? 'flex-row' : 'flex-col')}>
            {renderGrid(picker.weeks, picker.visibleRange, grid, picker.visibleRangeText.start, firstHeadingId)}
            {renderGrid(second.weeks, second.visibleRange, undefined, second.visibleRangeText.start, secondHeadingId)}
          </div>
        ) : (
          renderGrid(picker.weeks, picker.visibleRange, grid)
        )}
      </DatePicker.View>
      <Choices view="month" />
      <Choices view="year" />
    </div>
  )
}

export { Calendar }
