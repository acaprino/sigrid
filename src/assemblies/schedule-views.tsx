// Month, Year, Week/Day time-grid (with optional Day details side panel) and Agenda view implementations for `Schedule`.
// Each view is pure over `schedule-model` placements, preserves ARIA grid and keyboard semantics,
// uses logical sides only, and adapts cleanly down to 390px viewports.
// With `onEventDoneChange` the rows and bars these views draw carry the done checkbox of their event primitive: Month
// chips and bars, the compact day list and the `+N more` list, Agenda rows and bars, and the all-day band of Week and
// Day. The hourly blocks of Week and Day do not: a block can be a quarter hour tall and a share of a day column wide.
import * as React from 'react'
import { Icon } from '../icons'
import type { WeekDay } from '../internal/week-start'
import { FOCUS_RING, FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Avatar } from '../primitives/avatar'
import { Button } from '../primitives/button'
import { Dot } from '../primitives/dot'
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '../primitives/popover'
import { AvatarGroup } from '../components/avatar-group'
import { Empty } from '../components/empty'
import type { Words } from '../words'
import {
  addDays,
  addMonths,
  buildAgendaDays,
  dayOfWeek,
  diffDays,
  formatISODate,
  formatMinutes,
  layoutDayTimedEvents,
  layoutMonthWeek,
  layoutWeekSpans,
  monthWeeks,
  normalizeScheduleEvent,
  parseScheduleDate,
  type ScheduleEvent,
  type ScheduleNormalizedEvent,
  type ScheduleTimedPlacement,
  type ScheduleView,
} from './schedule-model'
import {
  SCHEDULE_EVENT_TYPE,
  ScheduleEventItem,
  ScheduleJoinControl,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  dateToLocalDate,
  hasScheduleDragType,
  renderCustomOrDefault,
  safeScheduleHref,
  scheduleDetail,
  startScheduleDrag,
  type ScheduleFormatters,
  type ScheduleRenderContext,
  type ScheduleSlot,
} from './schedule-events'

const HOUR_HEIGHT_PX = 56
// The type of an hour in the gutter, on one line: the labels and the gutter's unseen sizer share it.
const HOUR_LABEL = 'whitespace-nowrap text-2xs tabular-nums'

/** What ticking an event's checkbox calls, or nothing when the app does not mark events done. */
function doneChangeOf<T extends ScheduleEvent>(
  onEventDoneChange: ((event: T, done: boolean) => void) | undefined,
  event: T,
): ((done: boolean) => void) | undefined {
  return onEventDoneChange ? (done) => onEventDoneChange(event, done) : undefined
}

// The least width of an hourly block that shares its time with others, when the titles allow it (`blockBoxes`).
const MIN_BLOCK_WIDTH = '8rem'
// The height of a block's title line, in minutes of the grid: a block that starts this much after another does not
// cover its title.
const TITLE_BAND_MINUTES = 25

/**
 * Where each hourly block of a day stands across its column (CSS lengths for `inset-inline-start` and `width`). Side by
 * side, blocks that share their time split the column; a share narrower than `MIN_BLOCK_WIDTH` grows to it, laid over
 * its neighbours, wherever no block it touches starts within a title line of it: the later block lies over the lower
 * part of the earlier, both titles in sight (the earlier above the later). Blocks that start together keep their share.
 */
function blockBoxes<T extends ScheduleEvent>(placements: readonly ScheduleTimedPlacement<T>[]): Map<string, { start: string; width: string }> {
  const boxes = new Map<string, { start: string; width: string }>()
  for (const p of placements) {
    const share = 100 / p.columns
    const at = p.column * share
    const meets = placements.filter((q) => q !== p && q.startMinutes < p.endMinutes && p.startMinutes < q.endMinutes)
    const clear = meets.every((q) => Math.abs(q.startMinutes - p.startMinutes) >= TITLE_BAND_MINUTES)
    if (p.columns > 1 && clear) {
      const width = `min(100%, max(${share}%, ${MIN_BLOCK_WIDTH}))`
      boxes.set(p.event.id, { start: `max(0%, min(${at}%, 100% - ${width}))`, width })
    } else {
      boxes.set(p.event.id, { start: `${at}%`, width: `${share}%` })
    }
  }
  return boxes
}

function snapMinutes(rawMinutes: number, step: number, min: number, max: number): number {
  const snapped = Math.round(rawMinutes / step) * step
  return Math.max(min, Math.min(max, snapped))
}

/* ———— Month View ———— */

export type MonthViewProps<T extends ScheduleEvent> = {
  anchor: string
  today: string
  weeks: readonly (readonly string[])[]
  events: readonly T[]
  selectedEventId: string | null | undefined
  maxMonthRows: number
  compact: boolean
  canDrag: boolean
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  onDayPress: (date: string) => void
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  onDropOnDate: (eventId: string, date: string) => void
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
}

export function MonthView<T extends ScheduleEvent>({
  anchor,
  today,
  weeks,
  events,
  selectedEventId,
  maxMonthRows,
  compact,
  canDrag,
  fmt,
  words,
  onEventSelect,
  onDayPress,
  onSlotSelect,
  onDropOnDate,
  onEventDoneChange,
  renderEvent,
}: MonthViewProps<T>) {
  const [dropDate, setDropDate] = React.useState<string | null>(null)
  const anchorMonth = parseScheduleDate(anchor)?.month ?? 1
  const headerDays = weeks[0] ?? []
  const monthLabel = fmt.monthYear.format(dateToLocalDate(anchor))

  const layouts = React.useMemo(
    () => weeks.map((week) => layoutMonthWeek(week, events, maxMonthRows)),
    [weeks, events, maxMonthRows],
  )

  if (compact) {
    const selectedBucket = layouts.flatMap((w) => w.days).find((d) => d.date === anchor)
    const dayEvents = selectedBucket?.allEvents ?? []
    return (
      // Never pressed under the dot grid and the least height of the day's list: the calendar around it scrolls instead.
      <div data-slot="schedule-month" data-compact="" className="flex flex-1 flex-col">
        <div role="grid" aria-label={monthLabel} className="shrink-0 border-b border-line bg-paper">
          <div role="row" className="grid grid-cols-7 border-b border-line bg-paper-2">
            {headerDays.map((date) => (
              <div key={date} role="columnheader" className="py-2 text-center text-2xs font-medium text-ink-mute">
                {fmt.weekdayShort.format(dateToLocalDate(date))}
              </div>
            ))}
          </div>
          {layouts.map((week) => (
            <div key={week.dates[0]} role="row" className="grid grid-cols-7">
              {week.days.map((bucket) => {
                const parts = parseScheduleDate(bucket.date)
                const outside = parts?.month !== anchorMonth
                const isToday = bucket.date === today
                const isSelected = bucket.date === anchor
                const dots = bucket.allEvents.slice(0, 3)
                return (
                  <div
                    key={bucket.date}
                    role="gridcell"
                    data-date={bucket.date}
                    data-today={isToday || undefined}
                    data-outside={outside || undefined}
                    className="p-0.5"
                  >
                    <button
                      type="button"
                      aria-label={fmt.fullDay.format(dateToLocalDate(bucket.date))}
                      aria-pressed={isSelected}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => onDayPress(bucket.date)}
                      className={cn(
                        'flex min-h-11 w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-md py-1 text-xs tabular-nums',
                        isSelected ? 'bg-selected text-selected-ink font-semibold' : 'hover:bg-ink/6 active:bg-ink/10',
                        outside && !isSelected && 'text-ink-mute',
                        FOCUS_RING_INSET,
                      )}
                    >
                      <span className={cn('inline-flex size-6 items-center justify-center rounded-full', isToday && 'bg-spot font-semibold text-spot-foreground')}>
                        {parts?.day}
                      </span>
                      <span className="flex h-2 items-center gap-0.5">
                        {dots.map((item) => (
                          <Dot key={item.event.id} color={item.event.color} tone={item.event.tone ?? 'accent'} />
                        ))}
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div data-slot="schedule-month-agenda" className="min-h-40 flex-1 overflow-y-auto overscroll-held p-3 contain-size">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-sm font-heading text-ink">{fmt.fullDay.format(dateToLocalDate(anchor))}</h3>
            {onSlotSelect ? (
              <Button size="xs" variant="outline" onClick={() => onSlotSelect({ date: anchor, allDay: true })}>
                <Icon name="plus" className="size-3.5" />
                {words.addAt(fmt.monthDay.format(dateToLocalDate(anchor)))}
              </Button>
            ) : null}
          </div>
          {dayEvents.length === 0 ? (
            <Empty title={words.empty} className="py-6" />
          ) : (
            <div className="flex flex-col gap-2">
              {dayEvents.map((item) =>
                renderNormalizedListItem(item, 'month', selectedEventId, fmt, words, onEventSelect, renderEvent, undefined, onEventDoneChange),
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      data-slot="schedule-month"
      role="grid"
      aria-label={monthLabel}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* The header reserves the scrollbar gutter of the weeks under it (a classic scrollbar takes width), so its
          columns stay on theirs. */}
      <div role="row" className="grid shrink-0 grid-cols-7 overflow-hidden border-b border-line bg-paper-2 [scrollbar-gutter:stable]">
        {headerDays.map((date) => (
          <div key={date} role="columnheader" className="border-e border-line px-2 py-2 text-start text-xs font-medium text-ink-mute last:border-e-0">
            {fmt.weekdayShort.format(dateToLocalDate(date))}
          </div>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-held [scrollbar-gutter:stable]">
        {layouts.map((week) => (
          <div
            key={week.dates[0]}
            role="row"
            data-slot="schedule-month-week"
            className="relative flex min-h-28 shrink-0 grow basis-auto flex-col border-b border-line last:border-b-0"
          >
            {/* Background day columns: borders, drop targets, click-to-add slots */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-7">
              {week.days.map((bucket) => {
                const outside = parseScheduleDate(bucket.date)?.month !== anchorMonth
                const isToday = bucket.date === today
                const isDropTarget = dropDate === bucket.date
                return (
                  <div
                    key={bucket.date}
                    role="gridcell"
                    data-slot="schedule-month-day"
                    data-date={bucket.date}
                    data-today={isToday || undefined}
                    data-outside={outside || undefined}
                    data-drop-target={isDropTarget || undefined}
                    onDragOver={(e) => {
                      if (!canDrag || !hasScheduleDragType(e)) return
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      if (dropDate !== bucket.date) setDropDate(bucket.date)
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropDate(null)
                    }}
                    onDrop={(e) => {
                      if (!canDrag) return
                      const id = e.dataTransfer.getData(SCHEDULE_EVENT_TYPE)
                      setDropDate(null)
                      if (!id) return
                      e.preventDefault()
                      onDropOnDate(id, bucket.date)
                    }}
                    onClick={onSlotSelect ? () => onSlotSelect({ date: bucket.date, allDay: true }) : undefined}
                    className={cn(
                      'pointer-events-auto border-e border-line last:border-e-0',
                      outside ? 'bg-paper-2/60' : fmt.weekend.has(dayOfWeek(bucket.date)) && 'bg-paper-2/35',
                      isDropTarget && 'bg-selected/60',
                    )}
                  />
                )
              })}
            </div>

            {/* Day header numbers + quick add buttons */}
            <div className="pointer-events-none relative z-10 grid grid-cols-7">
              {week.days.map((bucket) => {
                const parts = parseScheduleDate(bucket.date)
                const outside = parts?.month !== anchorMonth
                const isToday = bucket.date === today
                const isFirstOfMonth = parts?.day === 1
                const dayLabel = bucket.allEvents.length > 0 && words.dayEvents
                  ? words.dayEvents(fmt.fullDay.format(dateToLocalDate(bucket.date)), bucket.allEvents.length)
                  : fmt.fullDay.format(dateToLocalDate(bucket.date))
                return (
                  <div key={bucket.date} className="group/day flex items-center justify-between gap-1 px-2 py-1">
                    <button
                      type="button"
                      aria-label={dayLabel}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={(e) => {
                        e.stopPropagation()
                        onDayPress(bucket.date)
                      }}
                      className={cn(
                        'pointer-events-auto inline-flex touch-manipulation items-center justify-center rounded-full text-xs tabular-nums',
                        isFirstOfMonth ? 'h-6 min-w-6 px-2 whitespace-nowrap' : 'size-6',
                        isToday
                          ? 'bg-spot font-semibold text-spot-foreground hover:bg-spot-hover active:bg-spot-active'
                          : outside
                            ? 'text-ink-mute hover:bg-ink/6 hover:text-ink active:bg-ink/10'
                            : 'font-medium text-ink hover:bg-ink/6 active:bg-ink/10',
                        FOCUS_RING,
                      )}
                    >
                      {isFirstOfMonth ? fmt.monthDay.format(dateToLocalDate(bucket.date)) : parts?.day}
                    </button>
                    {onSlotSelect ? (
                      <button
                        type="button"
                        aria-label={words.addAt(dayLabel)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSlotSelect({ date: bucket.date, allDay: true })
                        }}
                        className={cn(
                          'pointer-events-auto inline-flex size-5 items-center justify-center rounded-sm text-ink-mute opacity-0 hover:bg-ink/6 hover:text-ink focus-visible:opacity-100 group-hover/day:opacity-100',
                          FOCUS_RING,
                        )}
                      >
                        <Icon name="plus" className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                )
              })}
            </div>

            {/* Unified 7-column events grid: spanning bars + per-day single events + overflow without fixed pixel spacers */}
            <div
              data-slot="schedule-month-events"
              className="pointer-events-none relative z-10 grid grid-cols-7 gap-x-1 gap-y-0.5 px-1 pb-1"
            >
              {week.spans.map((placement) => {
                const selected = placement.event.id === selectedEventId
                const detail = !placement.allDay && !placement.continuesBefore && placement.startMinutes !== null
                  ? fmt.formatTime(placement.startMinutes)
                  : undefined
                const defaultNode = (
                  <ScheduleSpanBar
                    title={placement.event.title}
                    detail={detail}
                    meta={placement.event.meta}
                    response={placement.event.response}
                    color={placement.event.color}
                    tone={placement.event.tone}
                    done={placement.event.done}
                    selected={selected}
                    continuesBefore={placement.continuesBefore}
                    continuesAfter={placement.continuesAfter}
                    onDoneChange={doneChangeOf(onEventDoneChange, placement.event)}
                    draggable={canDrag}
                    onDragStart={(e) => startScheduleDrag(e, placement.event, canDrag)}
                    onDragEnd={() => setDropDate(null)}
                    onClick={(e) => {
                      e.stopPropagation()
                      onEventSelect?.(placement.event)
                    }}
                  />
                )
                return (
                  <div
                    key={`${placement.event.id}-${placement.startCol}`}
                    style={{
                      gridColumn: `${placement.startCol + 1} / span ${placement.span}`,
                      gridRow: placement.lane + 1,
                    }}
                    className="pointer-events-auto min-w-0"
                  >
                    {renderCustomOrDefault(renderEvent, {
                      view: 'month',
                      kind: 'span',
                      selected,
                      compact: true,
                      continuesBefore: placement.continuesBefore,
                      continuesAfter: placement.continuesAfter,
                      defaultNode,
                      event: placement.event,
                    })}
                  </div>
                )
              })}

              {week.days.map((bucket, col) => (
                <React.Fragment key={bucket.date}>
                  {bucket.visibleSingles.map((item, idx) => {
                    const selected = item.event.id === selectedEventId
                    const time = item.startMinutes !== null ? fmt.formatTime(item.startMinutes) : undefined
                    const defaultNode = (
                      <ScheduleEventItem
                        title={item.event.title}
                        time={time}
                        color={item.event.color}
                        tone={item.event.tone}
                        meta={item.event.meta}
                        response={item.event.response}
                        done={item.event.done}
                        selected={selected}
                        onDoneChange={doneChangeOf(onEventDoneChange, item.event)}
                        draggable={canDrag}
                        onDragStart={(e) => startScheduleDrag(e, item.event, canDrag)}
                        onDragEnd={() => setDropDate(null)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onEventSelect?.(item.event)
                        }}
                      />
                    )
                    return (
                      <div
                        key={item.event.id}
                        style={{
                          gridColumn: `${col + 1} / span 1`,
                          gridRow: bucket.occupiedLanes + idx + 1,
                        }}
                        className="pointer-events-auto min-w-0"
                      >
                        {renderCustomOrDefault(renderEvent, {
                          view: 'month',
                          kind: 'single',
                          selected,
                          compact: true,
                          continuesBefore: false,
                          continuesAfter: false,
                          defaultNode,
                          event: item.event,
                        })}
                      </div>
                    )
                  })}

                  {bucket.hiddenCount > 0 ? (
                    <div
                      style={{
                        gridColumn: `${col + 1} / span 1`,
                        gridRow: bucket.occupiedLanes + bucket.visibleSingles.length + 1,
                      }}
                      className="pointer-events-auto min-w-0"
                    >
                      <DayOverflowPopover
                        date={bucket.date}
                        hiddenCount={bucket.hiddenCount}
                        allEvents={bucket.allEvents}
                        selectedEventId={selectedEventId}
                        fmt={fmt}
                        words={words}
                        onEventSelect={onEventSelect}
                        onEventDoneChange={onEventDoneChange}
                        renderEvent={renderEvent}
                      />
                    </div>
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function renderNormalizedListItem<T extends ScheduleEvent>(
  item: ScheduleNormalizedEvent<T>,
  view: ScheduleView,
  selectedEventId: string | null | undefined,
  fmt: ScheduleFormatters,
  words: Words['schedule'],
  onEventSelect?: (event: T) => void,
  renderEvent?: (event: T, context: ScheduleRenderContext<T>) => React.ReactNode,
  afterSelect?: () => void,
  onEventDoneChange?: (event: T, done: boolean) => void,
) {
  const selected = item.event.id === selectedEventId
  const handleSelect = () => {
    onEventSelect?.(item.event)
    afterSelect?.()
  }
  if (item.span) {
    const detail = item.allDay
      ? words.allDay
      : item.startMinutes !== null
        ? fmt.formatTime(item.startMinutes)
        : undefined
    const defaultNode = (
      <ScheduleSpanBar
        title={item.event.title}
        detail={detail}
        meta={item.event.meta}
        response={item.event.response}
        color={item.event.color}
        tone={item.event.tone}
        done={item.event.done}
        selected={selected}
        onDoneChange={doneChangeOf(onEventDoneChange, item.event)}
        onClick={handleSelect}
      />
    )
    return (
      <React.Fragment key={item.event.id}>
        {renderCustomOrDefault(renderEvent, {
          view,
          kind: 'span',
          selected,
          compact: false,
          continuesBefore: false,
          continuesAfter: false,
          defaultNode,
          event: item.event,
        })}
      </React.Fragment>
    )
  }
  const time = item.startMinutes !== null
    ? fmt.formatTimeRange(item.startMinutes, item.endMinutes ?? item.startMinutes + 60)
    : undefined
  const defaultNode = (
    <ScheduleEventItem
      title={item.event.title}
      time={time}
      color={item.event.color}
      tone={item.event.tone}
      meta={item.event.meta}
      response={item.event.response}
      done={item.event.done}
      selected={selected}
      size="comfortable"
      onDoneChange={doneChangeOf(onEventDoneChange, item.event)}
      onClick={handleSelect}
    />
  )
  return (
    <React.Fragment key={item.event.id}>
      {renderCustomOrDefault(renderEvent, {
        view,
        kind: 'single',
        selected,
        compact: false,
        continuesBefore: false,
        continuesAfter: false,
        defaultNode,
        event: item.event,
      })}
    </React.Fragment>
  )
}

function DayOverflowPopover<T extends ScheduleEvent>({
  date,
  hiddenCount,
  allEvents,
  selectedEventId,
  fmt,
  words,
  onEventSelect,
  onEventDoneChange,
  renderEvent,
}: {
  date: string
  hiddenCount: number
  allEvents: readonly ScheduleNormalizedEvent<T>[]
  selectedEventId: string | null | undefined
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="schedule-more-trigger"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'h-6 w-full truncate rounded-md px-2 text-start text-2xs font-medium text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/10',
            FOCUS_RING_INSET,
          )}
        >
          {words.more(hiddenCount)}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={4}>
        <PopoverHeader>
          <PopoverTitle>{fmt.fullDay.format(dateToLocalDate(date))}</PopoverTitle>
        </PopoverHeader>
        <div className="mt-2 flex max-h-64 flex-col gap-1 overflow-y-auto overscroll-held">
          {allEvents.map((item) =>
            renderNormalizedListItem(item, 'month', selectedEventId, fmt, words, onEventSelect, renderEvent, () => setOpen(false), onEventDoneChange),
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ———— Year View ———— */

export type YearViewProps<T extends ScheduleEvent> = {
  anchor: string
  today: string
  weekStart: WeekDay
  events: readonly T[]
  fmt: ScheduleFormatters
  words: Words['schedule']
  onMonthPress: (firstOfMonth: string) => void
  onDayPress: (date: string) => void
}

export function YearView<T extends ScheduleEvent>({
  anchor,
  today,
  weekStart,
  events,
  fmt,
  words,
  onMonthPress,
  onDayPress,
}: YearViewProps<T>) {
  const year = parseScheduleDate(anchor)?.year ?? 2026
  const todayParts = parseScheduleDate(today)
  const yearStart = formatISODate(year, 1, 1)
  const yearEnd = formatISODate(year, 12, 31)

  const countsByDate = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const raw of events) {
      const item = normalizeScheduleEvent(raw)
      if (!item || item.endDate < yearStart || item.startDate > yearEnd) continue
      const from = item.startDate < yearStart ? yearStart : item.startDate
      const to = item.endDate > yearEnd ? yearEnd : item.endDate
      const days = diffDays(from, to) + 1
      for (let i = 0; i < days; i++) {
        const d = addDays(from, i)
        counts.set(d, (counts.get(d) ?? 0) + 1)
      }
    }
    return counts
  }, [events, yearStart, yearEnd])

  const months = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const month = idx + 1
        const firstIso = formatISODate(year, month, 1)
        return { month, firstIso, weeks: monthWeeks(firstIso, weekStart) }
      }),
    [year, weekStart],
  )

  return (
    <div data-slot="schedule-year" className="min-h-0 flex-1 overflow-y-auto overscroll-held bg-paper p-2 @[40rem]/schedule:p-4">
      <div className="grid grid-cols-1 gap-3 @[34rem]/schedule:grid-cols-2 @[52rem]/schedule:grid-cols-3 @[68rem]/schedule:grid-cols-4 pointer-coarse:grid-cols-1 @[44rem]/schedule:pointer-coarse:grid-cols-2">
        {months.map(({ month, firstIso, weeks }) => {
          const isCurrentMonth = todayParts?.year === year && todayParts.month === month
          const monthDate = dateToLocalDate(firstIso)
          const monthName = fmt.monthOnly.format(monthDate)
          const monthLabel = fmt.monthYear.format(monthDate)
          const headerDays = weeks[0] ?? []
          return (
            <section
              key={month}
              data-slot="schedule-year-month"
              data-month={month}
              aria-label={monthLabel}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-paper p-2 @[40rem]/schedule:p-3"
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  data-slot="schedule-year-month-trigger"
                  onClick={() => onMonthPress(firstIso)}
                  className={cn(
                    '-ms-2 inline-flex min-h-7 touch-manipulation items-center rounded-md px-2 text-xs font-semibold hover:bg-ink/6 active:bg-ink/10 pointer-coarse:min-h-11',
                    isCurrentMonth ? 'text-spot-ink' : 'text-ink',
                    FOCUS_RING,
                  )}
                >
                  {monthName}
                </button>
              </div>
              <div aria-hidden="true" className="grid grid-cols-7 text-center text-2xs font-medium text-ink-mute">
                {headerDays.map((d) => (
                  <span key={d} className="py-0.5">
                    {fmt.weekdayNarrow.format(dateToLocalDate(d))}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5 pointer-coarse:gap-0">
                {weeks.flatMap((week) =>
                  week.map((date) => {
                    const parts = parseScheduleDate(date)
                    if (!parts || parts.month !== month) {
                      return <span key={date} aria-hidden="true" className="min-h-7 pointer-coarse:min-h-11" />
                    }
                    const count = countsByDate.get(date) ?? 0
                    const isToday = date === today
                    const isSelected = date === anchor
                    const isWeekend = fmt.weekend.has(dayOfWeek(date))
                    const fullLabel = fmt.fullDay.format(dateToLocalDate(date))
                    const ariaLabel = count > 0 && words.dayEvents ? words.dayEvents(fullLabel, count) : fullLabel
                    return (
                      <button
                        key={date}
                        type="button"
                        data-slot="schedule-year-day"
                        data-date={date}
                        data-today={isToday || undefined}
                        aria-label={ariaLabel}
                        aria-current={isToday ? 'date' : undefined}
                        aria-pressed={isSelected}
                        onClick={() => onDayPress(date)}
                        className={cn(
                          'flex min-h-7 w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md py-0.5 text-2xs tabular-nums pointer-coarse:min-h-11',
                          isToday
                            ? 'bg-spot font-semibold text-spot-foreground hover:bg-spot-hover active:bg-spot-active'
                            : isSelected
                              ? 'bg-selected font-semibold text-selected-ink'
                              : cn(isWeekend ? 'text-ink-soft' : 'text-ink', 'hover:bg-ink/6 active:bg-ink/10'),
                          FOCUS_RING_INSET,
                        )}
                      >
                        <span className="leading-none">{parts.day}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-1 rounded-full',
                            count > 0 ? (isToday ? 'bg-spot-foreground' : 'bg-accent-mark') : 'bg-transparent',
                          )}
                        />
                      </button>
                    )
                  }),
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/* ———— Day Details Companion Panel ———— */

function DayDetailsPanel<T extends ScheduleEvent>({
  anchor,
  today,
  nowMinutes,
  weekStart,
  events,
  selectedEventId,
  compact,
  fmt,
  words,
  onDayPress,
  onEventJoin,
}: {
  anchor: string
  today: string
  nowMinutes: number
  weekStart: WeekDay
  events: readonly T[]
  selectedEventId: string | null | undefined
  compact: boolean
  fmt: ScheduleFormatters
  words: Words['schedule']
  onDayPress: (date: string) => void
  onEventJoin?: ((event: T) => void) | undefined
}) {
  const [miniState, setMiniState] = React.useState<{ base: string; offset: number }>({ base: anchor, offset: 0 })
  const miniOffset = miniState.base === anchor ? miniState.offset : 0
  if (miniState.base !== anchor) setMiniState({ base: anchor, offset: 0 })

  const miniAnchor = React.useMemo(() => addMonths(anchor, miniOffset), [anchor, miniOffset])
  const miniParts = parseScheduleDate(miniAnchor)
  const miniWeeks = React.useMemo(() => monthWeeks(miniAnchor, weekStart), [miniAnchor, weekStart])
  const headerDays = miniWeeks[0] ?? []

  const normalized = React.useMemo(
    () => events.map(normalizeScheduleEvent).filter((n): n is ScheduleNormalizedEvent<T> => n !== null),
    [events],
  )
  const datesWithEvents = React.useMemo(() => {
    const set = new Set<string>()
    for (const week of miniWeeks) {
      for (const d of week) {
        if (normalized.some((item) => item.startDate <= d && item.endDate >= d)) set.add(d)
      }
    }
    return set
  }, [miniWeeks, normalized])

  const dayItems = React.useMemo(
    () =>
      normalized
        .filter((item) => item.startDate <= anchor && item.endDate >= anchor)
        .sort((a, b) => {
          if (a.span !== b.span) return a.span ? -1 : 1
          return (a.startMinutes ?? 0) - (b.startMinutes ?? 0) || a.event.title.localeCompare(b.event.title)
        }),
    [normalized, anchor],
  )

  const defaultPicked = React.useMemo(() => {
    if (dayItems.length === 0) return null
    if (selectedEventId) {
      const explicit = dayItems.find((item) => item.event.id === selectedEventId)
      if (explicit) return explicit
    }
    if (anchor === today) {
      const upcoming = dayItems.find((item) => !item.span && (item.endMinutes ?? 0) >= nowMinutes)
      if (upcoming) return upcoming
    }
    return dayItems[0]!
  }, [dayItems, selectedEventId, anchor, today, nowMinutes])

  const pickedDetail = defaultPicked ? scheduleDetail(words, defaultPicked.event.response, defaultPicked.event.meta) : ''

  const isUpcoming = Boolean(
    defaultPicked &&
    anchor === today &&
    !defaultPicked.span &&
    (defaultPicked.startMinutes ?? 0) > nowMinutes,
  )

  const prevMonthLabel = words.previousOf ? words.previousOf('month') : words.previous
  const nextMonthLabel = words.nextOf ? words.nextOf('month') : words.next

  return (
    <aside
      aria-label={words.dayDetails ?? 'Day details'}
      data-slot="schedule-day-panel"
      className={cn(
        'flex shrink-0 flex-col gap-3 border-line bg-paper',
        compact ? 'w-full border-t p-2 @[40rem]/schedule:p-3' : 'w-64 overflow-y-auto overscroll-held border-s p-3 pointer-coarse:w-84',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-1">
          <span className="truncate text-xs font-semibold text-ink">
            {fmt.monthYear.format(dateToLocalDate(miniAnchor))}
          </span>
          <div className="inline-flex shrink-0 items-center">
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label={prevMonthLabel}
              className="pointer-coarse:min-h-(--touch-target) pointer-coarse:min-w-(--touch-target)"
              onClick={() => setMiniState({ base: anchor, offset: miniOffset - 1 })}
            >
              <Icon name="back" className="size-3.5" />
            </Button>
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label={nextMonthLabel}
              className="pointer-coarse:min-h-(--touch-target) pointer-coarse:min-w-(--touch-target)"
              onClick={() => setMiniState({ base: anchor, offset: miniOffset + 1 })}
            >
              <Icon name="chevron" className="size-3.5 rtl:-scale-x-100" />
            </Button>
          </div>
        </div>
        <div aria-hidden="true" className="grid grid-cols-7 text-center text-2xs font-medium text-ink-mute">
          {headerDays.map((d) => (
            <span key={d}>{fmt.weekdayNarrow.format(dateToLocalDate(d))}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5 pointer-coarse:gap-0">
          {miniWeeks.flatMap((week) =>
            week.map((d) => {
              const p = parseScheduleDate(d)
              const outside = p?.month !== miniParts?.month
              const isToday = d === today
              const isSelected = d === anchor
              const hasEvents = datesWithEvents.has(d)
              return (
                <button
                  key={d}
                  type="button"
                  data-slot="schedule-mini-day"
                  data-date={d}
                  aria-label={fmt.fullDay.format(dateToLocalDate(d))}
                  aria-current={isToday ? 'date' : undefined}
                  aria-pressed={isSelected}
                  onClick={() => onDayPress(d)}
                  className={cn(
                    'flex min-h-7 w-full touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md py-0.5 text-2xs tabular-nums pointer-coarse:min-h-11',
                    isSelected && isToday
                      ? 'bg-spot font-semibold text-spot-foreground'
                      : isSelected
                        ? 'bg-selected font-semibold text-selected-ink'
                        : outside
                          ? 'text-ink-mute hover:bg-ink/6 hover:text-ink'
                          : cn(isToday ? 'font-semibold text-spot-ink' : 'text-ink', 'hover:bg-ink/6 active:bg-ink/10'),
                    FOCUS_RING_INSET,
                  )}
                >
                  <span className="leading-none">{p?.day}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-1 rounded-full',
                      hasEvents ? (isSelected && isToday ? 'bg-spot-foreground' : isToday ? 'bg-spot-mark' : 'bg-ink-mute') : 'bg-transparent',
                    )}
                  />
                </button>
              )
            }),
          )}
        </div>
      </div>

      <div data-slot="schedule-day-detail" aria-live="polite" className="flex min-w-0 flex-col gap-3 border-t border-line pt-3">
        {!defaultPicked ? (
          <Empty title={words.empty} className="py-4" />
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2 text-2xs text-ink-mute">
                <Dot color={defaultPicked.event.color} tone={defaultPicked.event.tone ?? 'accent'} />
                <span className="tabular-nums">
                  {defaultPicked.span
                    ? words.allDay
                    : fmt.formatTimeRange(
                        defaultPicked.startMinutes ?? 0,
                        defaultPicked.endMinutes ?? (defaultPicked.startMinutes ?? 0) + 60,
                      )}
                </span>
                {isUpcoming ? (
                  <span className="ms-auto rounded-sm bg-paper-2 px-2 py-0.5 text-2xs font-medium text-ink">
                    {words.upcoming ?? 'Up next'}
                  </span>
                ) : null}
              </div>
              <h3 className="text-sm font-semibold wrap-break-word text-ink">{defaultPicked.event.title}</h3>
              {pickedDetail ? (
                <p className="truncate text-xs text-ink-mute">{pickedDetail}</p>
              ) : null}
            </div>

            {defaultPicked.event.people && defaultPicked.event.people.length > 0 ? (
              <div className="flex min-w-0 flex-col gap-2 border-t border-line pt-2">
                <span className="text-2xs font-medium text-ink-mute">
                  {words.participants ?? 'Participants'} ({defaultPicked.event.people.length})
                </span>
                <ul className="flex flex-col gap-2">
                  {defaultPicked.event.people.slice(0, 4).map((person, index) => (
                    <li key={`${person.name}-${index}`} className="flex min-w-0 items-center gap-2 text-xs text-ink">
                      <Avatar name={person.name} src={person.src} color={person.color} size="xs" decorative />
                      <span className="truncate">{person.name}</span>
                    </li>
                  ))}
                  {defaultPicked.event.people.length > 4 ? (
                    <li className="ps-8 text-2xs text-ink-mute">
                      {words.more(defaultPicked.event.people.length - 4)}
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            {defaultPicked.event.join && (safeScheduleHref(defaultPicked.event.join.href) || onEventJoin) ? (
              <div className="border-t border-line pt-2">
                <ScheduleJoinControl
                  join={defaultPicked.event.join}
                  onJoin={onEventJoin ? () => onEventJoin(defaultPicked.event) : undefined}
                  words={words}
                  mode="panel"
                />
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  )
}

/* ———— Week & Day Time Grid View ———— */

export type TimeGridViewProps<T extends ScheduleEvent> = {
  view: 'week' | 'day'
  anchor: string
  today: string
  nowMinutes: number
  dates: readonly string[]
  allWeekDates: readonly string[]
  events: readonly T[]
  selectedEventId: string | null | undefined
  startHour: number
  endHour: number
  scrollToHour: number
  stepMinutes: 15 | 30 | 60
  compact: boolean
  canDrag: boolean
  canResize: boolean
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  onDayPress: (date: string) => void
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  onDropTimed: (eventId: string, date: string, minutes: number) => void
  onDropAllDay: (eventId: string, date: string) => void
  onResizeCommit?: ((event: T, endMinutes: number) => void) | undefined
  /** Ticks an event done from the bars of the all-day band; the hourly blocks draw no checkbox. */
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  onEventJoin?: ((event: T) => void) | undefined
  weekStart: WeekDay
  dayPanel?: boolean | undefined
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
  /** The row of the days' heads over the hours. Absent in Day view when the app's own head says the day. */
  dayHeader?: boolean | undefined
}

export function TimeGridView<T extends ScheduleEvent>({
  view,
  anchor,
  today,
  nowMinutes,
  dates,
  allWeekDates,
  events,
  selectedEventId,
  startHour,
  endHour,
  scrollToHour,
  stepMinutes,
  compact,
  canDrag,
  canResize,
  fmt,
  words,
  onEventSelect,
  onDayPress,
  onSlotSelect,
  onDropTimed,
  onDropAllDay,
  onResizeCommit,
  onEventDoneChange,
  onEventJoin,
  weekStart,
  dayPanel = false,
  renderEvent,
  dayHeader = true,
}: TimeGridViewProps<T>) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const resizeCleanupRef = React.useRef<(() => void) | null>(null)
  const [dropCell, setDropCell] = React.useState<{ date: string; minutes: number | null } | null>(null)
  const [resizing, setResizing] = React.useState<{ id: string; endMinutes: number } | null>(null)

  React.useEffect(() => () => {
    resizeCleanupRef.current?.()
  }, [])

  const minHour = Math.max(0, Math.min(23, startHour))
  const maxHour = Math.max(minHour + 1, Math.min(24, endHour))
  const hours = React.useMemo(
    () => Array.from({ length: maxHour - minHour }, (_, i) => minHour + i),
    [minHour, maxHour],
  )
  const totalMinutes = (maxHour - minHour) * 60
  const gridHeightPx = hours.length * HOUR_HEIGHT_PX

  // Position scroll before paint so working hours appear without a 00:00 flash.
  React.useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const targetHour = Math.max(minHour, Math.min(maxHour - 1, scrollToHour))
    el.scrollTop = Math.max(0, (targetHour - minHour) * HOUR_HEIGHT_PX - 12)
  }, [view, minHour, maxHour, scrollToHour])

  const spans = React.useMemo(() => layoutWeekSpans(dates, events), [dates, events])
  const spanLanes = spans.reduce((m, s) => Math.max(m, s.lane + 1), 0)

  const timedByDate = React.useMemo(() => {
    const map = new Map<string, ScheduleTimedPlacement<T>[]>()
    for (const date of dates) {
      map.set(date, layoutDayTimedEvents(date, events, minHour, maxHour))
    }
    return map
  }, [dates, events, minHour, maxHour])

  const minutesFromClientY = (clientY: number, rect: DOMRect): number => {
    const rel = Math.max(0, Math.min(rect.height, clientY - rect.top))
    const raw = minHour * 60 + (rel / Math.max(1, rect.height)) * totalMinutes
    return snapMinutes(raw, stepMinutes, minHour * 60, maxHour * 60 - stepMinutes)
  }

  const beginResize = (
    e: React.PointerEvent<HTMLDivElement>,
    placement: ScheduleTimedPlacement<T>,
    colElement: HTMLElement | null,
  ) => {
    if (!canResize || !onResizeCommit || !colElement || e.button !== 0 || e.isPrimary === false) return
    const pointer = e.pointerId
    e.preventDefault()
    resizeCleanupRef.current?.()
    let latestEnd = placement.endMinutes
    setResizing({ id: placement.event.id, endMinutes: latestEnd })

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointer) return
      // Re-read rect on each move so scrolling the container mid-drag stays accurate.
      const rect = colElement.getBoundingClientRect()
      const rel = Math.max(0, Math.min(rect.height, moveEvent.clientY - rect.top))
      const raw = minHour * 60 + (rel / Math.max(1, rect.height)) * totalMinutes
      latestEnd = snapMinutes(raw, stepMinutes, placement.startMinutes + stepMinutes, maxHour * 60)
      setResizing({ id: placement.event.id, endMinutes: latestEnd })
    }
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('pointerdown', onContact, true)
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', onEscape, true)
      resizeCleanupRef.current = null
    }
    const cancel = () => {
      cleanup()
      setResizing(null)
    }
    const onEscape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape') return
      key.preventDefault()
      key.stopPropagation()
      cancel()
    }
    const onContact = (other: PointerEvent) => {
      if (other.pointerType === 'touch' && other.pointerId !== pointer) cancel()
    }
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return
      cancel()
      if (event.type === 'pointerup' && latestEnd !== placement.endMinutes) onResizeCommit(placement.event, latestEnd)
    }
    resizeCleanupRef.current = cleanup
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('pointerdown', onContact, true)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', onEscape, true)
  }

  const nowInRange = nowMinutes >= minHour * 60 && nowMinutes <= maxHour * 60
  const nowTopPct = nowInRange ? ((nowMinutes - minHour * 60) / totalMinutes) * 100 : null
  const colStyle = { gridTemplateColumns: `repeat(${dates.length}, minmax(0, 1fr))` } as React.CSSProperties
  // The hours' gutter is as wide as its longest hour on one line in the locale («10:00 AM»), and never narrower than
  // 56px narrow or 64px wide. The day header and the all-day band hold the same unseen sizer, so their columns stay on
  // the hours' columns.
  const widestHour = hours.reduce((widest, hour) => {
    const label = fmt.formatTime(hour * 60)
    return label.length > widest.length ? label : widest
  }, '')
  const gutter = cn('flex shrink-0 flex-col border-e border-line', compact ? 'min-w-14' : 'min-w-16')
  const gutterSizer = <span aria-hidden="true" className={cn('invisible block h-0 overflow-hidden ps-2 pe-2', HOUR_LABEL)}>{widestHour}</span>
  // Narrow, the chosen day is said once: by the strip in Week view, by the header's title in Day view.
  const strip = compact && view === 'week'
  const showDayHeader = dayHeader && !compact
  const showDayPanel = view === 'day' && dayPanel

  const gridNode = (
    <div
      data-slot={view === 'week' ? 'schedule-week' : 'schedule-day'}
      data-compact={compact || undefined}
      // Narrow, the view is never pressed under the least height of its hours: the calendar around it scrolls instead.
      className={cn('flex min-w-0 flex-1 flex-col', !compact && 'min-h-0 overflow-hidden')}
    >
      {/* Compact mobile week strip when Week view is on a narrow screen. */}
      {strip ? (
        <div role="group" aria-label={words.week} className="grid shrink-0 grid-cols-7 border-b border-line bg-paper-2 p-1">
          {allWeekDates.map((d) => {
            const parts = parseScheduleDate(d)
            const isToday = d === today
            const isActive = d === anchor
            return (
              <button
                key={d}
                type="button"
                aria-label={fmt.fullDay.format(dateToLocalDate(d))}
                aria-pressed={isActive}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => onDayPress(d)}
                className={cn(
                  'flex min-h-11 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-md py-1 text-2xs',
                  isActive ? 'bg-selected text-selected-ink font-semibold' : 'text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/10',
                  FOCUS_RING_INSET,
                )}
              >
                <span>{fmt.weekdayShort.format(dateToLocalDate(d))}</span>
                <span className={cn('inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums', isToday && 'bg-spot font-semibold text-spot-foreground')}>
                  {parts?.day}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}

      {/* Sticky day-header row. It and the all-day band reserve the scrollbar gutter of the hours under them (a classic
          scrollbar takes width), so their columns stay on the hours' columns. */}
      {showDayHeader ? <div className="flex shrink-0 overflow-hidden border-b border-line bg-paper-2 [scrollbar-gutter:stable]">
        <div className={gutter}>{gutterSizer}</div>
        <div style={colStyle} className="grid min-w-0 flex-1">
          {dates.map((date) => {
            const parts = parseScheduleDate(date)
            const isToday = date === today
            const isWeekend = fmt.weekend.has(dayOfWeek(date))
            return (
              <div
                key={date}
                data-slot="schedule-day-header"
                data-date={date}
                data-today={isToday || undefined}
                className={cn(
                  'flex min-w-0 flex-col items-center justify-center gap-1 border-e border-line py-2 last:border-e-0',
                  isWeekend && 'bg-paper-2/35',
                )}
              >
                <span className={cn('text-2xs font-medium uppercase tracking-wide', isToday ? 'text-spot-ink' : 'text-ink-mute')}>
                  {fmt.weekdayShort.format(dateToLocalDate(date))}
                </span>
                <button
                  type="button"
                  aria-label={fmt.fullDay.format(dateToLocalDate(date))}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => onDayPress(date)}
                  className={cn(
                    'touch-area inline-flex size-8 touch-manipulation items-center justify-center rounded-full text-base font-semibold tabular-nums',
                    isToday ? 'bg-spot text-spot-foreground' : 'text-ink hover:bg-ink/6 active:bg-ink/10',
                    FOCUS_RING,
                  )}
                >
                  {parts?.day}
                </button>
              </div>
            )
          })}
        </div>
      </div> : null}

      {/* Sticky all-day & multi-day spanning banner */}
      <div data-slot="schedule-all-day" className={cn('flex shrink-0 overflow-hidden border-b border-line bg-paper [scrollbar-gutter:stable]', !dayHeader && !strip && 'border-t')}>
        {/* A label longer than the gutter wraps (it does not widen it), its lines on the end edge like the hours under it. */}
        <div className={cn(gutter, 'justify-center py-2')}>
          {gutterSizer}
          <span className="ps-2 pe-2 text-end text-2xs leading-tight text-ink-mute contain-inline-size">{words.allDay}</span>
        </div>
        <div className={cn('relative min-h-8 min-w-0 flex-1 pt-1', onSlotSelect ? 'pb-8 pointer-coarse:pb-11' : 'pb-1')}>
          <div style={colStyle} className="absolute inset-0 grid">
            {dates.map((date) => {
              const isDropTarget = dropCell?.date === date && dropCell.minutes === null
              return (
                <div
                  key={date}
                  data-slot="schedule-all-day-cell"
                  data-date={date}
                  data-drop-target={isDropTarget || undefined}
                  onDragOver={(e) => {
                    if (!canDrag || !hasScheduleDragType(e)) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    if (dropCell?.date !== date || dropCell.minutes !== null) setDropCell({ date, minutes: null })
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
                    onDropAllDay(id, date)
                  }}
                  className={cn('flex flex-col justify-end border-e border-line last:border-e-0', isDropTarget && 'bg-selected/60')}
                >
                  {onSlotSelect ? (
                    <button
                      type="button"
                      aria-label={words.addAt(fmt.fullDay.format(dateToLocalDate(date)))}
                      onClick={() => onSlotSelect({ date, allDay: true })}
                      className={cn(
                        'grid min-h-8 place-items-center text-ink-mute hover:bg-ink/6 hover:text-ink active:bg-ink/10 pointer-coarse:min-h-11',
                        spanLanes === 0 && 'grow',
                        FOCUS_RING_INSET,
                      )}
                    >
                      <Icon name="plus" className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              )
            })}
          </div>
          {spanLanes > 0 ? (
            <div style={colStyle} className="pointer-events-none relative z-10 grid gap-y-1 px-0.5">
              {spans.map((placement) => {
                const selected = placement.event.id === selectedEventId
                const detail = !placement.allDay && !placement.continuesBefore && placement.startMinutes !== null
                  ? fmt.formatTime(placement.startMinutes)
                  : undefined
                const defaultNode = (
                  <ScheduleSpanBar
                    title={placement.event.title}
                    detail={detail}
                    meta={placement.event.meta}
                    response={placement.event.response}
                    color={placement.event.color}
                    tone={placement.event.tone}
                    done={placement.event.done}
                    selected={selected}
                    continuesBefore={placement.continuesBefore}
                    continuesAfter={placement.continuesAfter}
                    onDoneChange={doneChangeOf(onEventDoneChange, placement.event)}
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
                  <div
                    key={`${placement.event.id}-${placement.startCol}`}
                    style={{
                      gridColumn: `${placement.startCol + 1} / span ${placement.span}`,
                      gridRow: placement.lane + 1,
                    }}
                    className="pointer-events-auto min-w-0 px-0.5"
                  >
                    {renderCustomOrDefault(renderEvent, {
                      view,
                      kind: 'span',
                      selected,
                      compact: false,
                      continuesBefore: placement.continuesBefore,
                      continuesAfter: placement.continuesAfter,
                      defaultNode,
                      event: placement.event,
                    })}
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>

      {/* Scrollable hourly timeline */}
      {/* Narrow, the hours keep a least height and say none of their own to what is around them (`contain-size`), so
          the view's least height is the strip, the band and that. */}
      <div
        ref={scrollRef}
        data-slot="schedule-time-scroll"
        className={cn(
          'flex-1 overflow-y-auto overscroll-held bg-paper [scrollbar-gutter:stable]',
          compact ? 'min-h-40 contain-size' : 'min-h-0',
        )}
      >
        <div className="flex" style={{ height: `${gridHeightPx}px` }}>
          <div aria-hidden="true" className={cn(gutter, 'relative select-none bg-paper')}>
            {gutterSizer}
            {hours.map((hour, index) => (
              <div key={hour} className="relative h-14">
                {index > 0 ? (
                  <span className={cn('absolute top-0 end-2 -translate-y-1/2 text-ink-mute', HOUR_LABEL, 'leading-none')}>
                    {fmt.formatTime(hour * 60)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>

          <div style={colStyle} className="grid min-w-0 flex-1">
            {dates.map((date) => {
              const dayPlacements = timedByDate.get(date) ?? []
              const boxes = blockBoxes(dayPlacements)
              const isToday = date === today
              const isDropDay = dropCell?.date === date && dropCell.minutes !== null
              const dropTopPct = isDropDay && dropCell?.minutes !== null
                ? ((dropCell.minutes - minHour * 60) / totalMinutes) * 100
                : null

              return (
                <div
                  key={date}
                  data-slot="schedule-day-column"
                  data-date={date}
                  data-today={isToday || undefined}
                  onDragOver={(e) => {
                    if (!canDrag || !hasScheduleDragType(e)) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    const minutes = minutesFromClientY(e.clientY, e.currentTarget.getBoundingClientRect())
                    if (dropCell?.date !== date || dropCell.minutes !== minutes) setDropCell({ date, minutes })
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropCell(null)
                  }}
                  onDrop={(e) => {
                    if (!canDrag) return
                    const id = e.dataTransfer.getData(SCHEDULE_EVENT_TYPE)
                    const minutes = minutesFromClientY(e.clientY, e.currentTarget.getBoundingClientRect())
                    setDropCell(null)
                    if (!id) return
                    e.preventDefault()
                    onDropTimed(id, date, minutes)
                  }}
                  className={cn(
                    'relative min-w-0 border-e border-line last:border-e-0',
                    fmt.weekend.has(dayOfWeek(date)) && 'bg-paper-2/25',
                  )}
                >
                  {hours.map((hour, index) => {
                    const startTime = formatMinutes(hour * 60)
                    const endTime = formatMinutes(Math.min(24 * 60, hour * 60 + Math.max(stepMinutes, 60)))
                    const whenLabel = `${fmt.monthDay.format(dateToLocalDate(date))} ${fmt.formatTime(hour * 60)}`
                    return (
                      <div key={hour} data-slot="schedule-hour-slot" className={cn('h-14', index < hours.length - 1 && 'border-b border-line')}>
                        {onSlotSelect ? (
                          <button
                            type="button"
                            aria-label={words.addAt(whenLabel)}
                            onClick={() => onSlotSelect({ date, startTime, endTime, allDay: false })}
                            className={cn(
                              'block size-full touch-manipulation hover:bg-ink/3 active:bg-ink/6',
                              FOCUS_RING_INSET,
                            )}
                          />
                        ) : null}
                      </div>
                    )
                  })}

                  {dropTopPct !== null ? (
                    <div
                      aria-hidden="true"
                      style={{ '--sch-drop': `${dropTopPct}%` } as React.CSSProperties}
                      className="pointer-events-none absolute inset-x-1 top-(--sch-drop) z-20 h-0.5 rounded-full bg-accent-mark"
                    />
                  ) : null}

                  {/* The present time: its line passes under the events, so it never runs through their titles, and its
                      dot at the column's start stays over them. */}
                  {isToday && nowTopPct !== null ? (
                    <div
                      aria-hidden="true"
                      data-slot="schedule-now-line"
                      style={{ '--sch-now': `${nowTopPct}%` } as React.CSSProperties}
                      className="pointer-events-none absolute inset-x-0 top-(--sch-now) z-5 flex -translate-y-1/2 items-center"
                    >
                      <span className="h-0.5 flex-1 bg-spot-mark" />
                    </div>
                  ) : null}
                  {isToday && nowTopPct !== null ? (
                    <span
                      aria-hidden="true"
                      style={{ '--sch-now': `${nowTopPct}%` } as React.CSSProperties}
                      className="pointer-events-none absolute start-0 top-(--sch-now) z-20 -ms-1 size-2 -translate-y-1/2 rounded-full bg-spot-mark"
                    />
                  ) : null}

                  {dayPlacements.map((placement) => {
                    const selected = placement.event.id === selectedEventId
                    const liveEnd = resizing?.id === placement.event.id ? resizing.endMinutes : placement.endMinutes
                    const liveStart = Math.max(minHour * 60, placement.startMinutes)
                    const liveMinutes = Math.max(0, liveEnd - liveStart)
                    const blockLines: 1 | 2 | 3 = liveMinutes <= 35 ? 1 : liveMinutes < 75 ? 2 : 3
                    const liveHeightPct = resizing?.id === placement.event.id
                      ? Math.min(100 - placement.topPct, Math.max(2, ((liveEnd - liveStart) / totalMinutes) * 100))
                      : placement.heightPct
                    const startText = fmt.formatTime(placement.startMinutes)
                    const timeRange = fmt.formatTimeRange(placement.startMinutes, liveEnd)
                    const handleResizeStep = onResizeCommit
                      ? (delta: -1 | 1) => {
                          const next = Math.max(
                            placement.startMinutes + stepMinutes,
                            Math.min(maxHour * 60, placement.endMinutes + delta * stepMinutes),
                          )
                          if (next !== placement.endMinutes) onResizeCommit(placement.event, next)
                        }
                      : undefined
                    const defaultNode = (
                      <ScheduleTimeBlock
                        title={placement.event.title}
                        startTime={startText}
                        timeRange={timeRange}
                        color={placement.event.color}
                        tone={placement.event.tone}
                        meta={placement.event.meta}
                        response={placement.event.response}
                        people={liveMinutes >= 75 ? placement.event.people : undefined}
                        join={liveMinutes >= 60 ? placement.event.join : undefined}
                        onJoin={onEventJoin ? () => onEventJoin(placement.event) : undefined}
                        done={placement.event.done}
                        selected={selected}
                        compact={blockLines === 1}
                        lines={blockLines}
                        draggable={canDrag}
                        onDragStart={(e) => startScheduleDrag(e, placement.event, canDrag)}
                        onDragEnd={() => setDropCell(null)}
                        onResizeStart={canResize ? (e) => beginResize(e, placement, e.currentTarget.closest<HTMLElement>('[data-slot="schedule-day-column"]')) : undefined}
                        onResizeStep={onResizeCommit ? handleResizeStep : undefined}
                        duration={{
                          minutes: liveEnd - placement.startMinutes,
                          min: Math.min(stepMinutes, liveEnd - placement.startMinutes),
                          max: Math.max(liveEnd, maxHour * 60) - placement.startMinutes,
                        }}
                        resizeLabel={words.resize(placement.event.title)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onEventSelect?.(placement.event)
                        }}
                      />
                    )
                    const box = boxes.get(placement.event.id)
                    return (
                      <div
                        key={placement.event.id}
                        style={{
                          '--sch-top': `${placement.topPct}%`,
                          '--sch-h': `${liveHeightPct}%`,
                          '--sch-start': box?.start,
                          '--sch-w': box?.width,
                        } as React.CSSProperties}
                        className="absolute start-(--sch-start) top-(--sch-top) z-10 h-(--sch-h) min-h-6 w-(--sch-w) p-0.5"
                      >
                        {renderCustomOrDefault(renderEvent, {
                          view,
                          kind: 'timed',
                          selected,
                          compact: placement.compact,
                          continuesBefore: false,
                          continuesAfter: false,
                          defaultNode,
                          event: placement.event,
                        })}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )

  if (!showDayPanel) return gridNode
  return (
    <div
      data-slot="schedule-day-split"
      className={cn('flex min-w-0 flex-1', compact ? 'flex-col' : 'min-h-0 flex-row overflow-hidden')}
    >
      {gridNode}
      <DayDetailsPanel
        anchor={anchor}
        today={today}
        nowMinutes={nowMinutes}
        weekStart={weekStart}
        events={events}
        selectedEventId={selectedEventId}
        compact={compact}
        fmt={fmt}
        words={words}
        onDayPress={onDayPress}
        onEventJoin={onEventJoin}
      />
    </div>
  )
}

/* ———— Agenda View ———— */

export type AgendaViewProps<T extends ScheduleEvent> = {
  anchor: string
  today: string
  agendaDays: number
  events: readonly T[]
  selectedEventId: string | null | undefined
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  onDayPress: (date: string) => void
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  onEventJoin?: ((event: T) => void) | undefined
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
}

export function AgendaView<T extends ScheduleEvent>({
  anchor,
  today,
  agendaDays,
  events,
  selectedEventId,
  fmt,
  words,
  onEventSelect,
  onDayPress,
  onEventDoneChange,
  onEventJoin,
  renderEvent,
}: AgendaViewProps<T>) {
  const days = React.useMemo(() => buildAgendaDays(anchor, agendaDays, events), [anchor, agendaDays, events])

  if (days.length === 0) {
    return (
      <div data-slot="schedule-agenda" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-held">
        <Empty fill icon={<Icon name="date" />} title={words.empty} />
      </div>
    )
  }

  return (
    <div data-slot="schedule-agenda" className="min-h-0 flex-1 overflow-y-auto overscroll-held bg-paper">
      <div className="mx-auto flex max-w-4xl flex-col divide-y divide-line px-4 py-2">
        {days.map((day) => {
          const parts = parseScheduleDate(day.date)
          const isToday = day.date === today
          const local = dateToLocalDate(day.date)
          return (
            <section
              key={day.date}
              data-slot="schedule-agenda-day"
              data-date={day.date}
              data-today={isToday || undefined}
              aria-label={fmt.fullDay.format(local)}
              className="flex flex-col gap-2 py-3 @[40rem]/schedule:flex-row @[40rem]/schedule:items-start @[40rem]/schedule:gap-6"
            >
              <button
                type="button"
                aria-current={isToday ? 'date' : undefined}
                onClick={() => onDayPress(day.date)}
                className={cn(
                  'flex w-36 shrink-0 touch-manipulation items-center gap-3 rounded-md p-1 text-start hover:bg-ink/6 active:bg-ink/10',
                  FOCUS_RING,
                )}
              >
                <span
                  className={cn(
                    'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-base font-semibold tabular-nums',
                    isToday ? 'bg-spot text-spot-foreground' : 'bg-paper-2 text-ink',
                  )}
                >
                  {parts?.day}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={cn('truncate text-xs font-medium', isToday ? 'text-spot-ink' : 'text-ink')}>
                    {fmt.weekdayLong.format(local)}
                  </span>
                  <span className="truncate text-2xs text-ink-mute">
                    {fmt.monthShort.format(local)} {parts?.year}
                  </span>
                </span>
              </button>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                {day.items.map((item) => {
                  const selected = item.event.id === selectedEventId
                  if (item.allDay || item.multiDay) {
                    const detail = item.multiDay ? words.dayOf(item.dayIndex, item.totalDays) : words.allDay
                    const defaultNode = (
                      <ScheduleSpanBar
                        title={item.event.title}
                        detail={detail}
                        meta={item.event.meta}
                        response={item.event.response}
                        color={item.event.color}
                        tone={item.event.tone}
                        done={item.event.done}
                        selected={selected}
                        continuesBefore={item.multiDay && item.dayIndex > 1}
                        continuesAfter={item.multiDay && item.dayIndex < item.totalDays}
                        onDoneChange={doneChangeOf(onEventDoneChange, item.event)}
                        onClick={() => onEventSelect?.(item.event)}
                      />
                    )
                    return (
                      <React.Fragment key={`${day.date}-${item.event.id}`}>
                        {renderCustomOrDefault(renderEvent, {
                          view: 'agenda',
                          kind: 'span',
                          selected,
                          compact: false,
                          continuesBefore: item.multiDay && item.dayIndex > 1,
                          continuesAfter: item.multiDay && item.dayIndex < item.totalDays,
                          dayIndex: item.dayIndex,
                          totalDays: item.totalDays,
                          defaultNode,
                          event: item.event,
                        })}
                      </React.Fragment>
                    )
                  }
                  const timeRange = item.startMinutes !== null
                    ? fmt.formatTimeRange(item.startMinutes, item.endMinutes ?? item.startMinutes + 60)
                    : undefined
                  const hasPeople = Boolean(item.event.people && item.event.people.length > 0)
                  const hasJoin = Boolean(item.event.join && (safeScheduleHref(item.event.join.href) || onEventJoin))
                  const defaultNode = (
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <ScheduleEventItem
                          title={item.event.title}
                          time={timeRange}
                          color={item.event.color}
                          tone={item.event.tone}
                          meta={item.event.meta}
                          response={item.event.response}
                          trailing={
                            hasPeople ? (
                              <AvatarGroup
                                items={item.event.people!}
                                max={3}
                                size="xs"
                                surface={selected ? 'quiet' : 'paper'}
                                label={words.participants ?? 'Participants'}
                              />
                            ) : undefined
                          }
                          done={item.event.done}
                          selected={selected}
                          size="comfortable"
                          onDoneChange={doneChangeOf(onEventDoneChange, item.event)}
                          onClick={() => onEventSelect?.(item.event)}
                        />
                      </div>
                      {hasJoin ? (
                        <ScheduleJoinControl
                          join={item.event.join!}
                          onJoin={onEventJoin ? () => onEventJoin(item.event) : undefined}
                          words={words}
                          mode="row"
                        />
                      ) : null}
                    </div>
                  )
                  return (
                    <React.Fragment key={`${day.date}-${item.event.id}`}>
                      {renderCustomOrDefault(renderEvent, {
                        view: 'agenda',
                        kind: 'single',
                        selected,
                        compact: false,
                        continuesBefore: false,
                        continuesAfter: false,
                        defaultNode,
                        event: item.event,
                      })}
                    </React.Fragment>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/* ———— Tray of events without a date ———— */

export type UnscheduledTrayProps<T extends ScheduleEvent> = {
  /** Visible name of the tray, which also names its group. */
  label: string
  /** The events without a date, in the order the app gave them. */
  events: readonly T[]
  selectedEventId: string | null | undefined
  compact: boolean
  /** True where events are dragged (a wide screen without touch, with `onEventMove`). */
  canDrag: boolean
  onEventSelect?: ((event: T) => void) | undefined
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  /** An event dragged from the view and dropped on the tray, by id. Absent: the tray takes no drop. */
  onDropEvent?: ((eventId: string) => void) | undefined
}

/**
 * The events that have no date yet, under the view in every view: a quiet sunken band with its name and the events
 * as rows of their own. It keeps one place and one look whether it holds events or none; it grows with them up to a
 * few rows and then scrolls. Its events are dragged onto a date or a slot of the view, and a dated event dropped on it
 * loses its date; while one is over it, it takes the tint of the other drop targets. On a narrow frame it is folded:
 * its name and how many it holds are a button that opens the rows, so the hours above keep their room.
 */
export function UnscheduledTray<T extends ScheduleEvent>({
  label,
  events,
  selectedEventId,
  compact,
  canDrag,
  onEventSelect,
  onEventDoneChange,
  onDropEvent,
}: UnscheduledTrayProps<T>) {
  const labelId = React.useId()
  const listId = React.useId()
  const [dropping, setDropping] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const accepts = canDrag && Boolean(onDropEvent)
  const inset = compact ? 'px-(--pad-xs)' : 'px-4'
  const shown = !compact || open

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      data-slot="schedule-unscheduled"
      data-drop-target={dropping || undefined}
      onDragOver={(e) => {
        if (!accepts || !hasScheduleDragType(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        if (!dropping) setDropping(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
      }}
      onDrop={(e) => {
        // An event of the tray itself dropped back on it is let through: `onDropEvent` leaves it as it is.
        if (!accepts) return
        const id = e.dataTransfer.getData(SCHEDULE_EVENT_TYPE)
        setDropping(false)
        if (!id) return
        e.preventDefault()
        onDropEvent?.(id)
      }}
      className={cn('flex max-h-40 shrink-0 flex-col border-t border-line', dropping ? 'bg-selected/60' : 'bg-paper-2')}
    >
      {compact ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            'flex min-h-8 w-full touch-manipulation items-center gap-2 text-start text-2xs font-medium text-ink-mute hover:bg-ink/6 hover:text-ink active:bg-ink/9 pointer-coarse:min-h-11',
            inset,
            FOCUS_RING_INSET,
          )}
        >
          {/* The arrow of every row that opens in place (`Disclosure`): a quarter turn when open. */}
          <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
            <Icon name="chevron" className={cn('size-3.5', open ? 'rotate-90' : 'rtl:-scale-x-100')} />
          </span>
          <span id={labelId} className="min-w-0 truncate uppercase tracking-wide">{label}</span>
          <span className="ms-auto shrink-0 font-normal tabular-nums">{events.length}</span>
        </button>
      ) : (
        <div id={labelId} className={cn('truncate py-2 text-2xs font-medium uppercase tracking-wide text-ink-mute', inset)}>
          {label}
        </div>
      )}
      <ul id={listId} hidden={!shown} className={cn('flex min-h-0 flex-wrap gap-1 overflow-y-auto overscroll-held pb-2', inset)}>
        {events.map((event) => (
          <li key={event.id} className="w-full min-w-0 @[40rem]/schedule:w-64">
            <ScheduleEventItem
              title={event.title}
              color={event.color}
              tone={event.tone}
              meta={event.meta}
              response={event.response}
              done={event.done}
              selected={event.id === selectedEventId}
              size="comfortable"
              onDoneChange={doneChangeOf(onEventDoneChange, event)}
              draggable={canDrag}
              onDragStart={(e) => startScheduleDrag(e, event, canDrag)}
              onDragEnd={() => setDropping(false)}
              onClick={() => onEventSelect?.(event)}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
