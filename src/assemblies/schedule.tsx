// A full-screen event calendar in the style of Google Calendar: month, week, day and agenda views with single-day
// timed events, all-day events and multi-day spanning bars. Composable event primitives (`ScheduleEventItem`,
// `ScheduleSpanBar`, `ScheduleTimeBlock`) are exported alongside `Schedule` so apps can customize cells or build
// companion lists while keeping Sigrid's calm neutral surfaces, 8px data-colour dots (R10), spot markers for today and
// the current time (R2), and single-action toolbar hygiene (R3).
// - Month view packs multi-day and all-day events into continuous horizontal lanes across each week row, lists
//   single-day timed events underneath per column, and opens a `Popover` for overflowing days (`+N more`).
// - Week and Day views pair a sticky all-day / multi-day spanning band with a scrollable hourly grid that resolves
//   overlapping timed events into side-by-side columns, draws a spot-coloured current-time indicator on today, and
//   supports desktop drag-to-move (`onEventMove`) and pointer/keyboard bottom-edge resize (`onEventResize`).
// - Narrow frames (< 640px) adapt without horizontal squeezing: Month pairs a compact dot grid with the chosen day's
//   event list; Week pairs an interactive 7-day strip with the chosen day's hourly timeline.
import * as React from 'react'
import { Icon } from '../icons'
import { COARSE, NARROW, useMedia } from '../internal/media'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { useWords } from '../words'
import {
  monthWeeks,
  normalizeScheduleEvent,
  resizeEventEnd,
  shiftDateByView,
  shiftEventToDate,
  todayISODate,
  weekDays,
  type ScheduleEvent,
  type ScheduleView,
} from './schedule-model'
import {
  SCHEDULE_EVENT_TYPE,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  makeScheduleFormatters,
  type ScheduleEventItemProps,
  type ScheduleRenderContext,
  type ScheduleSlot,
  type ScheduleSpanBarProps,
  type ScheduleTimeBlockProps,
} from './schedule-events'
import { AgendaView, MonthView, TimeGridView } from './schedule-views'

const DEFAULT_VIEWS: readonly ScheduleView[] = ['month', 'week', 'day', 'agenda']
const COMPACT_SCHEDULE_WIDTH = 640

export type ScheduleProps<T extends ScheduleEvent = ScheduleEvent> = {
  /** Accessible name of the calendar region («Team schedule»). */
  'aria-label': string
  /** All events to display (single-day timed, all-day and multi-day). */
  events: readonly T[]
  /** Controlled active view (`month`, `week`, `day`, `agenda`). */
  view?: ScheduleView | undefined
  /** Initial view when uncontrolled. Default `week`. */
  defaultView?: ScheduleView | undefined
  /** Called when the user switches view. */
  onViewChange?: ((view: ScheduleView) => void) | undefined
  /** Views offered in the view switcher. Default `['month', 'week', 'day', 'agenda']`. */
  views?: readonly ScheduleView[] | undefined
  /** Controlled anchor date (`YYYY-MM-DD`). */
  date?: string | undefined
  /** Initial anchor date (`YYYY-MM-DD`) when uncontrolled. Default: today. */
  defaultDate?: string | undefined
  /** Called when navigating to another date or period. */
  onDateChange?: ((date: string) => void) | undefined
  /** Override for today's date (`YYYY-MM-DD`), useful for fixed snapshots and tests. */
  today?: string | undefined
  /** Override for the current time in minutes from midnight (`0..1439`). Absent: live local clock. */
  nowMinutes?: number | undefined
  /** Currently selected event id (highlighted with R1 selection tint). */
  selectedEventId?: string | null | undefined
  /** Called when an event is clicked or activated with the keyboard. */
  onEventSelect?: ((event: T) => void) | undefined
  /** Called when a day number header is pressed. Absent: switches to Day view when available. */
  onDaySelect?: ((date: string) => void) | undefined
  /** Called when an empty day cell or hourly slot is clicked. */
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  /** Called when an event is dragged onto a new day or time slot (wide non-touch screens). */
  onEventMove?: ((event: T, next: { start: string; end: string; allDay: boolean }) => void) | undefined
  /** Called when a timed event's bottom edge is dragged or resized with ArrowUp/ArrowDown. */
  onEventResize?: ((event: T, next: { start: string; end: string }) => void) | undefined
  /** Optional custom event renderer receiving the default Sigrid event component and layout context. */
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
  /** Optional trailing toolbar actions (for example, the screen's single solid `+ New event` button, R3). */
  actions?: React.ReactNode
  /** First day of the week: `1` Monday (default) or `0` Sunday. */
  weekStart?: 0 | 1 | undefined
  /** BCP 47 locale for month, weekday and time labels. Absent: browser locale. */
  locale?: string | undefined
  /** First visible hour in Week and Day views (`0..23`). Default `0`. */
  startHour?: number | undefined
  /** Last visible hour in Week and Day views (`1..24`). Default `24`. */
  endHour?: number | undefined
  /** Initial hour scrolled into view when opening Week or Day view. Default `8`. */
  scrollToHour?: number | undefined
  /** Snap increment in minutes for slot clicks, drag moves and resize. Default `30`. */
  stepMinutes?: 15 | 30 | 60 | undefined
  /** Maximum event rows shown inline per Month cell before `+N more`. Default `3`. */
  maxMonthRows?: number | undefined
  /** Number of days covered by Agenda view from the anchor date. Default `14`. */
  agendaDays?: number | undefined
  /** Enables calm sliding-pill motion on the view switcher (off by default). */
  animated?: boolean | undefined
  className?: string | undefined
}

function useLiveMinutes(override: number | undefined): number {
  const [minutes, setMinutes] = React.useState(() => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  })
  React.useEffect(() => {
    if (override !== undefined) return
    const tick = () => {
      const now = new Date()
      setMinutes(now.getHours() * 60 + now.getMinutes())
    }
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [override])
  return override ?? minutes
}

/** Full-screen Google Calendar-style schedule with Month, Week, Day and Agenda views. */
function Schedule<T extends ScheduleEvent = ScheduleEvent>({
  'aria-label': ariaLabel,
  events,
  view: viewProp,
  defaultView = 'week',
  onViewChange,
  views = DEFAULT_VIEWS,
  date: dateProp,
  defaultDate,
  onDateChange,
  today: todayProp,
  nowMinutes: nowProp,
  selectedEventId,
  onEventSelect,
  onDaySelect,
  onSlotSelect,
  onEventMove,
  onEventResize,
  renderEvent,
  actions,
  weekStart = 1,
  locale,
  startHour = 0,
  endHour = 24,
  scrollToHour = 8,
  stepMinutes = 30,
  maxMonthRows = 3,
  agendaDays = 14,
  animated,
  className,
}: ScheduleProps<T>) {
  const words = useWords().schedule
  const narrowWindow = useMedia(NARROW)
  const coarse = useMedia(COARSE)
  const rootRef = React.useRef<HTMLElement>(null)
  const [narrowBox, setNarrowBox] = React.useState(false)
  const compact = narrowWindow || narrowBox

  React.useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => {
      if (el.clientWidth > 0) setNarrowBox(el.clientWidth < COMPACT_SCHEDULE_WIDTH)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const today = todayProp ?? todayISODate()
  const nowMinutes = useLiveMinutes(nowProp)

  const activeViews = views.length > 0 ? views : DEFAULT_VIEWS
  const [innerView, setInnerView] = React.useState<ScheduleView>(() =>
    activeViews.includes(defaultView) ? defaultView : activeViews[0]!,
  )
  const view = viewProp ?? innerView
  const setView = React.useCallback((next: ScheduleView) => {
    if (viewProp === undefined) setInnerView(next)
    onViewChange?.(next)
  }, [viewProp, onViewChange])

  const [innerDate, setInnerDate] = React.useState<string>(() => defaultDate ?? today)
  const anchor = dateProp ?? innerDate
  const setDate = React.useCallback((next: string) => {
    if (dateProp === undefined) setInnerDate(next)
    onDateChange?.(next)
  }, [dateProp, onDateChange])

  const fmt = React.useMemo(() => makeScheduleFormatters(locale), [locale])
  const title = React.useMemo(
    () => fmt.formatPeriodTitle(anchor, view, weekStart, agendaDays),
    [anchor, view, weekStart, agendaDays, fmt],
  )

  const eventById = React.useMemo(() => new Map(events.map((e) => [e.id, e])), [events])
  const canDrag = Boolean(onEventMove) && !compact && !coarse
  const canResize = Boolean(onEventResize) && !compact && !coarse

  const handleDayPress = React.useCallback((clickedDate: string) => {
    setDate(clickedDate)
    if (onDaySelect) {
      onDaySelect(clickedDate)
    } else if (!compact && view === 'month' && activeViews.includes('day')) {
      setView('day')
    }
  }, [setDate, onDaySelect, compact, view, activeViews, setView])

  const handleDropOnDate = React.useCallback((eventId: string, targetDate: string) => {
    if (!onEventMove) return
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    const next = shiftEventToDate(event, targetDate)
    onEventMove(event, { ...next, allDay: norm?.allDay ?? true })
  }, [onEventMove, eventById])

  const handleDropTimed = React.useCallback((eventId: string, targetDate: string, minutes: number) => {
    if (!onEventMove) return
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    if (norm?.allDay || norm?.multiDay) {
      const next = shiftEventToDate(event, targetDate)
      onEventMove(event, { ...next, allDay: norm.allDay })
      return
    }
    const next = shiftEventToDate(event, targetDate, minutes)
    onEventMove(event, { ...next, allDay: false })
  }, [onEventMove, eventById])

  const handleDropAllDay = React.useCallback((eventId: string, targetDate: string) => {
    if (!onEventMove) return
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    if (norm?.allDay || norm?.multiDay) {
      const next = shiftEventToDate(event, targetDate)
      onEventMove(event, { ...next, allDay: norm.allDay })
      return
    }
    onEventMove(event, { start: targetDate, end: targetDate, allDay: true })
  }, [onEventMove, eventById])

  const handleResizeCommit = React.useCallback((event: T, newEndMinutes: number) => {
    if (!onEventResize) return
    onEventResize(event, resizeEventEnd(event, newEndMinutes, stepMinutes))
  }, [onEventResize, stepMinutes])

  const viewLabels: Record<ScheduleView, string> = {
    month: words.month,
    week: words.week,
    day: words.day,
    agenda: words.agenda,
  }

  const weeks = React.useMemo(() => monthWeeks(anchor, weekStart), [anchor, weekStart])
  const currentWeekDates = React.useMemo(() => weekDays(anchor, weekStart), [anchor, weekStart])
  const visibleTimeDates = view === 'day' || compact ? [anchor] : currentWeekDates

  return (
    <section
      ref={rootRef}
      aria-label={ariaLabel}
      data-slot="schedule"
      data-view={view}
      data-compact={compact || undefined}
      className={cn('flex h-full min-h-0 w-full flex-col overflow-hidden bg-paper text-ink', className)}
    >
      <header
        data-slot="schedule-header"
        className={cn('flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-paper py-2', compact ? 'px-(--pad-xs)' : 'px-4')}
      >
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
          <div className="flex max-w-full flex-wrap items-center gap-1.5 pointer-coarse:gap-2">
            <Button size="sm" variant="outline" className="h-auto min-h-(--control-sm) max-w-full whitespace-normal wrap-anywhere" onClick={() => setDate(today)}>
              {words.today}
            </Button>
            <div className="inline-flex items-center">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={words.previous}
                className="pointer-coarse:min-w-(--touch-target)"
                onClick={() => setDate(shiftDateByView(anchor, view, -1, agendaDays))}
              >
                <Icon name="back" className="size-4 rtl:rotate-180" />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={words.next}
                className="pointer-coarse:min-w-(--touch-target)"
                onClick={() => setDate(shiftDateByView(anchor, view, 1, agendaDays))}
              >
                <Icon name="chevron" className="size-4 rtl:rotate-180" />
              </Button>
            </div>
          </div>
          <h2 data-slot="schedule-title" className={cn('min-w-0 wrap-anywhere font-semibold text-ink', compact ? 'text-base' : 'text-lg')}>
            {title}
          </h2>
        </div>

        <div className={cn('flex max-w-full min-w-0 flex-wrap items-center gap-2', compact && 'w-full justify-between')}>
          {activeViews.length > 1 ? (
            <ToggleGroup
              aria-label={words.views}
              value={view}
              onValueChange={setView}
              animated={animated}
              fill={compact && !actions}
              className="max-w-full flex-wrap pointer-coarse:gap-y-2"
            >
              {activeViews.map((v) => (
                <ToggleGroupItem
                  key={v}
                  value={v}
                  className={cn(
                    'h-auto min-h-(--segment-size) max-w-full wrap-anywhere text-center',
                    compact && 'px-(--pad-xs) pointer-coarse:min-h-[max(var(--segment-size),var(--touch-target))]',
                  )}
                >
                  {viewLabels[v]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : null}
          {actions ? (
            <div className="ms-auto flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      </header>

      {view === 'month' ? (
        <MonthView
          anchor={anchor}
          today={today}
          weeks={weeks}
          events={events}
          selectedEventId={selectedEventId}
          maxMonthRows={maxMonthRows}
          compact={compact}
          canDrag={canDrag}
          fmt={fmt}
          words={words}
          onEventSelect={onEventSelect}
          onDayPress={handleDayPress}
          onSlotSelect={onSlotSelect}
          onDropOnDate={handleDropOnDate}
          renderEvent={renderEvent}
        />
      ) : null}

      {view === 'week' || view === 'day' ? (
        <TimeGridView
          view={view}
          anchor={anchor}
          today={today}
          nowMinutes={nowMinutes}
          dates={visibleTimeDates}
          allWeekDates={currentWeekDates}
          events={events}
          selectedEventId={selectedEventId}
          startHour={startHour}
          endHour={endHour}
          scrollToHour={scrollToHour}
          stepMinutes={stepMinutes}
          compact={compact}
          canDrag={canDrag}
          canResize={canResize}
          fmt={fmt}
          words={words}
          onEventSelect={onEventSelect}
          onDayPress={handleDayPress}
          onSlotSelect={onSlotSelect}
          onDropTimed={handleDropTimed}
          onDropAllDay={handleDropAllDay}
          onResizeCommit={onEventResize ? handleResizeCommit : undefined}
          renderEvent={renderEvent}
        />
      ) : null}

      {view === 'agenda' ? (
        <AgendaView
          anchor={anchor}
          today={today}
          agendaDays={agendaDays}
          events={events}
          selectedEventId={selectedEventId}
          fmt={fmt}
          words={words}
          onEventSelect={onEventSelect}
          onDayPress={handleDayPress}
          renderEvent={renderEvent}
        />
      ) : null}
    </section>
  )
}

export {
  SCHEDULE_EVENT_TYPE,
  Schedule,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  type ScheduleEventItemProps,
  type ScheduleRenderContext,
  type ScheduleSlot,
  type ScheduleSpanBarProps,
  type ScheduleTimeBlockProps,
}
