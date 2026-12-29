// Timeline view of `Schedule`: one row for each value of the axis the app chose (a calendar, a room, a person, a
// project) and one column for each date, with every event a continuous bar on its row.
// - The row names stay at the start and the dates at the top while the grid scrolls both ways; a month fits a wide
//   frame, and a narrow one keeps columns a finger wide and scrolls sideways, with today in sight when it opens.
// - Weekend columns are a shade quieter, the months have a band of their own when the dates cross one, and a line
//   in the spot colour stands at the present time of today (R2).
// - Bars sit on half-day columns: an event that ends in the morning and one that starts in the afternoon of the same
//   day share one lane, and events that overlap on a row stack in lanes that make the row taller. A bar too narrow
//   for its title keeps only its dot; it, and a bar whose title is cut short, say the title in a hint on hover and on
//   focus. Every bar is named by its title (and detail).
// - A bar shows the answer to an invitation and the event's `meta` after its title, quieter, in the room the title
//   leaves; its name says them all.
// - With `onEventDoneChange` a bar has the done checkbox at its start, but not a bar too narrow for its title.
// - Rows that share a `group` are listed under its heading. Events that name no row go on one trailing row.
// - A click on an empty cell reports its date and row (`onSlotSelect`); on a wide screen without touch a bar is
//   dragged to another date or row (`onEventMove`).
import * as React from 'react'
import { Icon } from '../icons'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Dot } from '../primitives/dot'
import { Tooltip } from '../primitives/tooltip'
import { Empty } from '../components/empty'
import type { Words } from '../words'
import {
  addDays,
  chooseTimelineRange,
  type ScheduleRange,
  type ScheduleRangeOptions,
  dayOfWeek,
  layoutTimelineRows,
  parseScheduleDate,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleTimelineRow,
} from './schedule-model'
import {
  SCHEDULE_EVENT_TYPE,
  ScheduleSpanBar,
  dateToLocalDate,
  hasScheduleDragType,
  renderCustomOrDefault,
  scheduleDetail,
  startScheduleDrag,
  type ScheduleFormatters,
  type ScheduleRenderContext,
  type ScheduleSlot,
} from './schedule-events'

// Widths in rem: the column of row names (`w-36`, `w-28` when narrow, as `nameWidth` writes them) and the least
// width of one day.
const LABEL_REM = 9
const LABEL_REM_COMPACT = 7
const DAY_REM = 2.25
const DAY_REM_TOUCH = 2.75
// More dates than this and a weekday is one letter.
const SHORT_WEEKDAY_DAYS = 14
const DAY_MINUTES = 24 * 60

/** The key of the trailing row, the one of events that name no row: not an id an app writes. */
const NO_ROW = '\u0000'

export type TimelineViewProps<T extends ScheduleEvent> = ScheduleRangeOptions & {
  /** Accessible name of the grid: the period shown. */
  label: string
  today: string
  /** The present time in minutes from midnight: where the line stands in today's column. */
  nowMinutes: number
  dates: readonly string[]
  rows: readonly ScheduleRow[]
  rowOf?: ((event: T) => string | null | undefined) | undefined
  rowsLabel?: string | undefined
  events: readonly T[]
  selectedEventId: string | null | undefined
  compact: boolean
  /** True with a finger: the day columns keep a touch target's width. */
  touch: boolean
  canDrag: boolean
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  /** Absent: the date headers are not buttons. */
  onDayPress?: ((date: string) => void) | undefined
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  onDropOnRow: (eventId: string, date: string, row: string | null) => void
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
}

type TimelineGroup<T extends ScheduleEvent> = {
  readonly group: string | undefined
  readonly rows: ScheduleTimelineRow<T>[]
}

/** Free half-day columns a title needs after a bar too narrow for it: two days. With less the bar keeps its hint. */
const MIN_TITLE_ROOM = 4

/**
 * A bar's place on its row, with its name as a hint (on pointer hover and on focus) while the bar does not show its
 * title whole: cut short, or a bar too narrow for it that keeps only its dot. A bar the app draws (`renderEvent`) has
 * the hint when it is a day wide or less.
 */
function TimelineBar({
  name,
  narrow,
  style,
  children,
}: {
  name: string
  /** A day wide or less. */
  narrow: boolean
  style: React.CSSProperties
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [cut, setCut] = React.useState(narrow)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const beside = el.querySelector<HTMLElement>('[data-slot="schedule-span-bar-beside"] > span')
      if (beside && beside.offsetWidth > 0) {
        setCut(beside.scrollWidth > beside.clientWidth + 1)
        return
      }
      const texts = [...el.querySelectorAll<HTMLElement>('[data-slot="schedule-span-bar-title"], [data-slot="schedule-span-bar-meta"]')]
      setCut(texts.length === 0 ? narrow : texts.some((text) => text.offsetWidth === 0 || text.scrollWidth > text.clientWidth + 1))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [narrow, name])
  return (
    <Tooltip label={cut ? name : ''} side="top">
      <div ref={ref} style={style} className="@container pointer-events-auto min-w-0 px-0.5">
        {children}
      </div>
    </Tooltip>
  )
}

/** Consecutive rows under the same heading, in the order given. */
function groupRows<T extends ScheduleEvent>(layout: readonly ScheduleTimelineRow<T>[]): TimelineGroup<T>[] {
  const groups: TimelineGroup<T>[] = []
  for (const item of layout) {
    const group = item.row?.group || undefined
    const last = groups[groups.length - 1]
    if (last && last.group === group) last.rows.push(item)
    else groups.push({ group, rows: [item] })
  }
  return groups
}

export function TimelineView<T extends ScheduleEvent>({
  label,
  today,
  nowMinutes,
  dates,
  rows,
  rowOf,
  rowsLabel,
  events,
  selectedEventId,
  compact,
  touch,
  canDrag,
  fmt,
  words,
  onEventSelect,
  onDayPress,
  onSlotSelect,
  range, onRangeSelect, onRangeCancel, isUnavailable, rangeUnit,
  onDropOnRow,
  onEventDoneChange,
  renderEvent,
}: TimelineViewProps<T>) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const cornerRef = React.useRef<HTMLDivElement>(null)
  const todayRef = React.useRef<HTMLDivElement>(null)
  const [cursor, setCursor] = React.useState<{ row: string; date: string } | null>(null)
  const [dropCell, setDropCell] = React.useState<{ row: string; date: string } | null>(null)

  const [ownRange, setOwnRange] = React.useState<ScheduleRange | null>(null)
  const [anchor, setAnchor] = React.useState<ScheduleRange | null>(null)
  const [notice, setNotice] = React.useState('')
  const selection = range === undefined ? ownRange : range
  const interactive = Boolean(onRangeSelect || onSlotSelect)

  function pick(date: string, row: string | null, label: string) {
    if (!onRangeSelect) {
      onSlotSelect?.({ date, allDay: true, row })
      return
    }
    const current = anchor && selection?.row === anchor.row && selection.start === anchor.start && selection.end === anchor.end
    const next = chooseTimelineRange(current ? anchor : null, row, date, isUnavailable)
    const format = (day: string) => fmt.rangeFmt.format(dateToLocalDate(day))
    const barrier = next.blocked ? words.occupied(label, format(next.blocked)) : ''
    if (!next.range) {
      setNotice(barrier)
      return
    }
    const { start, end } = next.range
    setNotice([barrier, words.selectedRange(label, format(start), format(end)),
      rangeUnit === 'nights' && words.departure(format(addDays(end, 1)))].filter(Boolean).join(' · '))
    if (range === undefined) setOwnRange(next.range)
    setAnchor(next.complete ? null : next.range)
    onRangeSelect(next.range)
  }

  const layout = React.useMemo(() => layoutTimelineRows(dates, rows, events, rowOf), [dates, rows, events, rowOf])
  const groups = React.useMemo(() => groupRows(layout), [layout])
  const firstDate = dates[0]
  const dayCount = dates.length

  // The months the dates fall in, each with the columns it covers: a band over the dates when there is more than one.
  const months = React.useMemo(() => {
    const spans: { key: string; date: string; start: number; span: number }[] = []
    dates.forEach((date, index) => {
      const key = date.slice(0, 7)
      const last = spans[spans.length - 1]
      if (last && last.key === key) last.span += 1
      else spans.push({ key, date, start: index, span: 1 })
    })
    return spans
  }, [dates])

  // Before paint, bring today in sight when the dates shown hold it out of the frame: the day before it comes first
  // after the row names. Dates that already show today stay where they are.
  React.useLayoutEffect(() => {
    const scroll = scrollRef.current
    const cell = todayRef.current
    if (!scroll || !cell) return
    const frame = scroll.getBoundingClientRect()
    const box = cell.getBoundingClientRect()
    const names = cornerRef.current?.getBoundingClientRect().width ?? 0
    const rtl = getComputedStyle(scroll).direction === 'rtl'
    if (rtl) {
      const edge = frame.right - names
      if (box.right <= edge + 1 && box.left >= frame.left - 1) return
      scroll.scrollLeft += box.right + box.width - edge
    } else {
      const edge = frame.left + names
      if (box.left >= edge - 1 && box.right <= frame.right + 1) return
      scroll.scrollLeft += box.left - box.width - edge
    }
  }, [firstDate, dayCount, today, compact, touch])

  const isEmpty = rows.length === 0 && layout.every((item) => item.placements.length === 0)
  if (dayCount === 0 || isEmpty) {
    return (
      <div data-slot="schedule-timeline" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-held">
        <Empty fill icon={<Icon name="date" />} title={words.empty} />
      </div>
    )
  }

  const labelRem = compact ? LABEL_REM_COMPACT : LABEL_REM
  const dayRem = compact || touch ? DAY_REM_TOUCH : DAY_REM
  const frameStyle = { minWidth: `${labelRem + dayCount * dayRem}rem` } as React.CSSProperties
  const dayCols = { gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` } as React.CSSProperties
  const halfCols = { gridTemplateColumns: `repeat(${dayCount * 2}, minmax(0, 1fr))` } as React.CSSProperties
  const nameWidth = compact ? 'w-28 gap-2 px-(--pad-xs)' : 'w-36 gap-2 px-(--pad-sm)'
  const afterNames = compact ? 'start-28' : 'start-36'
  const weekday = dayCount > SHORT_WEEKDAY_DAYS ? fmt.weekdayNarrow : fmt.weekdayShort
  const todayIndex = dates.indexOf(today)
  // One stop for the date grid, even for a whole month of resources.
  const cursorRow = layout.find((item) => (item.row?.id ?? NO_ROW) === cursor?.row) ?? layout[0]
  const cursorDate = cursor && dates.includes(cursor.date) ? cursor.date : dates[Math.max(todayIndex, 0)]
  const moveCell = (event: React.KeyboardEvent<HTMLDivElement>, column: number) => {
    const grid = scrollRef.current
    if (!grid || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
    const cell = event.currentTarget
    const rtl = getComputedStyle(cell).direction === 'rtl'
    const delta: Record<string, number> = {
      ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1,
      ArrowUp: -dayCount, ArrowDown: dayCount,
      Home: -column, End: dayCount - 1 - column,
    }
    const step = delta[event.key]
    if (step === undefined) return
    event.preventDefault()
    if (Math.abs(step) < dayCount && (column + step < 0 || column + step >= dayCount)) return
    const cells = [...grid.querySelectorAll<HTMLElement>('[data-slot="schedule-timeline-cell"]')]
    cells[cells.indexOf(cell) + step]?.focus()
  }
  const nowAt = todayIndex < 0
    ? null
    : (todayIndex + Math.max(0, Math.min(DAY_MINUTES, nowMinutes)) / DAY_MINUTES) / dayCount

  return (
    <div data-slot="schedule-timeline" data-compact={compact || undefined} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {onRangeSelect && (
        <div role="status" aria-atomic="true" data-slot="schedule-range-status"
          className="shrink-0 px-3 text-sm text-ink-soft wrap-anywhere not-empty:py-2">{notice}</div>
      )}
      <div
        ref={scrollRef}
        role="grid"
        aria-label={label}
        aria-rowcount={layout.length + 1}
        aria-colcount={dayCount + 1}
        data-slot="schedule-timeline-scroll"
        className="min-h-0 flex-1 overflow-auto overscroll-x-contain overscroll-held bg-paper"
      >
        <div style={frameStyle} className="flex w-full flex-col">
          <div role="row" className="sticky top-0 z-30 flex border-b border-line bg-paper-2">
            <div
              ref={cornerRef}
              role="columnheader"
              className={cn(
                'sticky start-0 z-10 flex shrink-0 items-end border-e border-line bg-paper-2 py-2 text-2xs font-medium text-ink-mute',
                nameWidth,
              )}
            >
              <span className="truncate">{rowsLabel}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              {months.length > 1 ? (
                <div aria-hidden="true" style={dayCols} data-slot="schedule-timeline-months" className="grid border-b border-line">
                  {months.map((month) => (
                    <div
                      key={month.key}
                      style={{ gridColumn: `${month.start + 1} / span ${month.span}` }}
                      className="min-w-0 border-e border-line py-1 last:border-e-0"
                    >
                      <span className={cn('sticky inline-block max-w-full truncate px-2 align-top text-xs font-medium text-ink', afterNames)}>
                        {(month.span > 2 ? fmt.monthYear : fmt.monthShort).format(dateToLocalDate(month.date))}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
              <div style={dayCols} className="grid min-w-0 flex-1">
                {dates.map((date) => {
                  const parts = parseScheduleDate(date)
                  const isToday = date === today
                  const local = dateToLocalDate(date)
                  const face = (
                    <>
                      <span className={cn('text-2xs font-medium uppercase tracking-wide', isToday ? 'text-spot-ink' : 'text-ink-mute')}>
                        {weekday.format(local)}
                      </span>
                      <span
                        className={cn(
                          'inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                          isToday ? 'bg-spot font-semibold text-spot-foreground' : 'font-medium text-ink',
                        )}
                      >
                        {parts?.day}
                      </span>
                    </>
                  )
                  return (
                    <div
                      key={date}
                      ref={isToday ? todayRef : undefined}
                      role="columnheader"
                      data-slot="schedule-timeline-day"
                      data-date={date}
                      data-today={isToday || undefined}
                      aria-current={isToday ? 'date' : undefined}
                      className="min-w-0 border-e border-line last:border-e-0"
                    >
                      {onDayPress ? (
                        <button
                          type="button"
                          aria-label={fmt.fullDay.format(local)}
                          onClick={() => onDayPress(date)}
                          className={cn(
                            'flex w-full touch-manipulation flex-col items-center justify-center gap-0.5 py-2 hover:bg-ink/6 active:bg-ink/10 pointer-coarse:min-h-11',
                            FOCUS_RING_INSET,
                          )}
                        >
                          {face}
                        </button>
                      ) : (
                        <div className="flex w-full flex-col items-center justify-center gap-0.5 py-2">
                          {face}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="relative">
            {groups.map((section, index) => (
              <div key={`${section.group ?? ''}-${index}`} role="rowgroup" aria-label={section.group} data-slot="schedule-timeline-group">
                {section.group ? (
                  <div aria-hidden="true" className="flex border-b border-line bg-paper-2">
                    <span className={cn('sticky start-0 z-10 max-w-full truncate py-1 text-2xs font-medium uppercase tracking-wide text-ink-mute', compact ? 'px-(--pad-xs)' : 'px-(--pad-sm)')}>
                      {section.group}
                    </span>
                  </div>
                ) : null}
                {section.rows.map((item) => {
                  const rowId = item.row?.id ?? null
                  const rowKey = rowId ?? NO_ROW
                  const rowLabel = item.row?.label ?? words.noRow
                  return (
                    <div
                      key={rowKey}
                      role="row"
                      data-slot="schedule-timeline-row"
                      data-row={rowId ?? undefined}
                      className="flex"
                    >
                      <div
                        role="rowheader"
                        className={cn(
                          'sticky start-0 z-20 flex shrink-0 items-center border-b border-e border-line bg-paper py-2',
                          nameWidth,
                        )}
                      >
                        {item.row?.color ? <Dot color={item.row.color} /> : null}
                        <span className="flex min-w-0 flex-col">
                          <span className={cn('truncate text-xs font-medium', item.row ? 'text-ink' : 'text-ink-soft')}>{rowLabel}</span>
                          {item.row?.meta ? <span className="truncate text-2xs text-ink-mute">{item.row.meta}</span> : null}
                        </span>
                      </div>

                      <div className="relative min-w-0 flex-1 border-b border-line">
                        {/* Background day cells: borders, today, drop targets, click-to-add slots */}
                        <div style={dayCols} className="absolute inset-0 grid">
                          {dates.map((date, column) => {
                            const isToday = date === today
                            const isWeekend = fmt.weekend.has(dayOfWeek(date))
                            const occupied = Boolean(onRangeSelect && isUnavailable?.(date, rowId))
                            const selected = !occupied && selection?.row === rowId && selection.start <= date && selection.end >= date
                            const dayLabel = interactive ? fmt.fullDay.format(dateToLocalDate(date)) : ''
                            const isDropTarget = dropCell?.row === rowKey && dropCell.date === date
                            return (
                              <div
                                key={date}
                                role="gridcell"
                                data-slot="schedule-timeline-cell"
                                tabIndex={interactive ? (cursorRow === item && date === cursorDate ? 0 : -1) : undefined}
                                aria-selected={onRangeSelect || range ? selected : undefined}
                                aria-disabled={occupied || undefined}
                                aria-label={onRangeSelect
                                  ? occupied ? words.occupied(rowLabel, dayLabel) : `${rowLabel}, ${dayLabel}, ${words.available}`
                                  : onSlotSelect ? words.addAt(`${rowLabel}, ${dayLabel}`) : undefined}
                                onFocus={() => setCursor({ row: rowKey, date })}
                                onKeyDown={(e) => {
                                  if (!interactive || e.nativeEvent.isComposing) return
                                  if (onRangeSelect && e.key === 'Escape' && (selection || anchor)) {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    setAnchor(null)
                                    setOwnRange(null)
                                    setNotice(words.cancelled)
                                    onRangeCancel?.()
                                    return
                                  }
                                  if (e.key !== 'Enter' && e.key !== ' ') return moveCell(e, column)
                                  e.preventDefault()
                                  if (!e.repeat) pick(date, rowId, rowLabel)
                                }}
                                data-date={date}
                                data-today={isToday || undefined}
                                data-weekend={isWeekend || undefined}
                                data-drop-target={isDropTarget || undefined}
                                onClick={interactive ? () => pick(date, rowId, rowLabel) : undefined}
                                onDragOver={(e) => {
                                  if (!canDrag || !hasScheduleDragType(e)) return
                                  e.preventDefault()
                                  e.dataTransfer.dropEffect = 'move'
                                  if (!isDropTarget) setDropCell({ row: rowKey, date })
                                }}
                                onDragLeave={(e) => {
                                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropCell(null)
                                }}
                                onDrop={(e) => {
                                  if (!canDrag) return
                                  const id = e.dataTransfer.getData(SCHEDULE_EVENT_TYPE)
                                  setDropCell(null)
                                  if (!id) return
                                  e.preventDefault()
                                  onDropOnRow(id, date, rowId)
                                }}
                                className={cn(
                                  'border-e border-line last:border-e-0 scroll-mt-24 focus-visible:z-10',
                                  compact ? 'scroll-ms-28' : 'scroll-ms-36',
                                  FOCUS_RING_INSET,
                                  isWeekend && 'bg-paper-2/60',
                                  isDropTarget && 'bg-selected/60',
                                  onRangeSelect && (occupied ? 'cursor-not-allowed bg-paper-2' : 'cursor-pointer'),
                                  selected && 'border-y-2 border-ink bg-selected',

                                )}
                              >
                                {occupied && <span aria-hidden="true" className="absolute ps-1 text-xs text-ink-mute">×</span>}
                              </div>
                            )
                          })}
                        </div>

                        {/* Bars on half-day columns, one grid row for each lane */}
                        <div
                          style={halfCols}
                          inert={onRangeSelect ? true : undefined}
                          className="pointer-events-none relative z-10 grid min-h-(--row-height) content-center gap-y-1 py-2"
                        >
                          {item.placements.map((placement) => {
                            const selected = placement.event.id === selectedEventId
                            const { title, meta, response } = placement.event
                            const detail = scheduleDetail(words, response, meta)
                            const name = detail ? words.titleWithMeta(title, detail) : title
                            const defaultNode = (
                              <ScheduleSpanBar
                                title={title}
                                meta={meta}
                                response={response}
                                aria-label={name}
                                markWhenNarrow
                                roomAfter={placement.continuesAfter || placement.free < MIN_TITLE_ROOM ? 0 : placement.free / placement.halves}
                                color={placement.event.color}
                                tone={placement.event.tone}
                                done={placement.event.done}
                                selected={selected}
                                continuesBefore={placement.continuesBefore}
                                continuesAfter={placement.continuesAfter}
                                onDoneChange={onEventDoneChange ? (done) => onEventDoneChange(placement.event, done) : undefined}
                                draggable={canDrag}
                                onDragStart={(e) => startScheduleDrag(e, placement.event, canDrag)}
                                onDragEnd={() => setDropCell(null)}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onEventSelect?.(placement.event)
                                }}
                              />
                            )
                            return (
                              <TimelineBar
                                key={placement.event.id}
                                name={name}
                                narrow={placement.halves <= 2}
                                style={{
                                  gridColumn: `${placement.startHalf + 1} / span ${placement.halves}`,
                                  gridRow: placement.lane + 1,
                                }}
                              >
                                {renderCustomOrDefault(renderEvent, {
                                  view: 'timeline',
                                  kind: 'span',
                                  selected,
                                  compact: true,
                                  continuesBefore: placement.continuesBefore,
                                  continuesAfter: placement.continuesAfter,
                                  defaultNode,
                                  event: placement.event,
                                })}
                              </TimelineBar>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
            {nowAt !== null ? (
              <div
                aria-hidden="true"
                data-slot="schedule-now-line"
                style={{ '--sch-now': `calc(${labelRem}rem + (100% - ${labelRem}rem) * ${nowAt.toFixed(5)})` } as React.CSSProperties}
                className="pointer-events-none absolute inset-y-0 start-(--sch-now) flex w-2 -translate-x-1/2 flex-col items-center rtl:translate-x-1/2"
              >
                <span className="size-2 shrink-0 rounded-full bg-spot-mark" />
                <span className="w-0.5 flex-1 bg-spot-mark" />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
