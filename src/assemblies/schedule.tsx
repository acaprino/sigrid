// A full-screen event calendar in the style of Google Calendar: month, week, day, year, agenda and timeline views with
// single-day timed events, all-day events and multi-day spanning bars. Composable event primitives (`ScheduleEventItem`,
// `ScheduleSpanBar`, `ScheduleTimeBlock`) are exported alongside `Schedule` so apps can customize cells or build
// companion lists while keeping Sigrid's calm neutral surfaces, 8px data-colour dots (R10), spot markers for today and
// the current time (R2), and single-action toolbar hygiene (R3).
// - Month view packs multi-day and all-day events into continuous horizontal lanes across each week row, labels month
//   boundaries (`Dec 1`), lists single-day timed events underneath per column, and opens a `Popover` for overflowing
//   days (`+N more`).
// - Year view lays out all twelve months in a container-responsive grid (`4×3` → `3×4` → `2×6` → `1×12`) with month
//   headers that drill into Month view, day cells that drill into Day view, and event presence marks.
// - Week and Day views pair a sticky all-day / multi-day spanning band with a scrollable hourly grid (supporting both
//   7-day weeks and 5-day workweeks via `weekDays={5}`), resolve overlapping timed events into side-by-side columns,
//   show optional participant avatar stacks and sibling join controls on roomy blocks, draw a spot-coloured
//   current-time indicator on today, offer an optional `dayPanel` inspector in Day view, and support desktop
//   drag-to-move (`onEventMove`) and pointer/keyboard bottom-edge resize (`onEventResize`).
// - Timeline view (offered when `rows` is given) lays the same events on one row for each value of an axis the app
//   chooses (a calendar, a room, a person) against one column for each date: the month of the anchor date, or
//   `timelineDays` dates from it. A bar is dragged to another date or row (`onEventMove`).
// - Narrow frames (< 640px) adapt without horizontal squeezing: Month pairs a compact dot grid with the chosen day's
//   event list; Week pairs an interactive 7-day strip with the chosen day's hourly timeline. The chosen day is said
//   once (by the strip, or by the title in Day view, which is short there), more than three views are a menu, the tray
//   of events without a date is folded under its name and count, and the hours or the day's list keep a least height:
//   where the frame is shorter than that, the whole calendar scrolls instead.
// - With `onNavigate` the Today button and the two arrows tell the app which way to go and leave the date to it: for
//   an app whose periods and events come from a server, page by page, and which answers with the date it loaded.
// - With `unscheduled` a tray under the view, in every view, holds the events that have no date yet. They are dragged
//   onto a date or an hourly slot (`onEventMove`), and with `onEventUnschedule` a dated event dropped on the tray
//   loses its date.
// - With `onEventDoneChange` the events have a checkbox that marks them done, beside their button and never inside
//   it: in Month, Agenda, Timeline, the compact day list, the all-day band of Week and Day, and the tray. The hourly
//   blocks of Week and Day have none.
// - The event's `meta` is drawn after its title where there is room, and is always said to a screen reader: a half-hour
//   block, a Month row and a narrow Agenda row keep it in their text and in the title's hint.
// - An invitation the person has not accepted says so (`response`): a mark with a shape of its own after the title in
//   every view, the word before `meta`, and a struck title once declined. Never a colour, an edge or a fill. A Timeline
//   bar that keeps only its dot says the answer in its hint and its name.
import { watchHeading } from '../internal/typography'
import * as React from 'react'
import { Icon } from '../icons'
import { COARSE, NARROW, useMedia } from '../internal/media'
import { weekStartOf, type WeekDay } from '../internal/week-start'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Select } from '../primitives/select'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { useLocale, useWords } from '../words'
import {
  dayOfWeek,
  monthWeeks,
  normalizeScheduleEvent,
  placeAtTime,
  resizeEventEnd,
  shiftDateByView,
  shiftEventToDate,
  timelineDates,
  todayISODate,
  weekDays,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleRangeOptions,
  type ScheduleView,
  type ScheduleWeekDays,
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
import { TimelineView } from './schedule-timeline'
import { AgendaView, MonthView, TimeGridView, UnscheduledTray, YearView } from './schedule-views'

/** A step of the Today button and the two arrows of the header, for `Schedule.onNavigate`. */
export type ScheduleStep = 'previous' | 'today' | 'next'

const DEFAULT_VIEWS: readonly ScheduleView[] = ['month', 'week', 'day', 'year', 'agenda']
const DEFAULT_VIEWS_WITH_ROWS: readonly ScheduleView[] = [...DEFAULT_VIEWS, 'timeline']
const NO_ROWS: readonly ScheduleRow[] = []
const COMPACT_SCHEDULE_WIDTH = 640
// On a narrow frame, more views than this are offered in a menu instead of a row of segments.
const COMPACT_VIEW_SEGMENTS = 3

export type ScheduleProps<T extends ScheduleEvent = ScheduleEvent> = ScheduleRangeOptions & {
  /** Accessible name of the calendar region («Team schedule»). */
  'aria-label': string
  /** All events to display (single-day timed, all-day and multi-day). */
  events: readonly T[]
  /** Controlled active view (`month`, `week`, `day`, `year`, `agenda`, `timeline`). */
  view?: ScheduleView | undefined
  /** Initial view when uncontrolled. Default `week`. */
  defaultView?: ScheduleView | undefined
  /** Called when the user switches view. */
  onViewChange?: ((view: ScheduleView) => void) | undefined
  /** Views offered in the view switcher. Default `['month', 'week', 'day', 'year', 'agenda']`, and `timeline` after them when `rows` is given. */
  views?: readonly ScheduleView[] | undefined
  /**
   * Number of days shown per week in Week view: `7` for the full week (default) or `5` for the workweek (skipping
   * locale weekend days, or taking the first five days from `weekStart` when the locale defines more or fewer than two).
   */
  weekDays?: ScheduleWeekDays | undefined
  /**
   * When `true`, Day view pairs its hourly column with a companion `Day details` side panel containing a mini month
   * navigator and the active event's details (auto-selecting the current or next upcoming event on `today`, or the
   * first event on other dates), participants list and join action. Leave `false` (default) when the screen already
   * mounts an `AppShell inspector`.
   */
  dayPanel?: boolean | undefined
  /**
   * The rows of Timeline view, in order: the values of the axis the app chose (calendars, rooms, people, projects).
   * Events that name none of them go on one trailing row («Unassigned»).
   */
  rows?: readonly ScheduleRow[] | undefined
  /** The row id of an event in Timeline view, to read the axis from a field of the app's own. Absent: `event.row`. */
  rowOf?: ((event: T) => string | null | undefined) | undefined
  /** Heading over the row names in Timeline view («Rooms», «Calendars»). */
  rowsLabel?: string | undefined
  /** Number of dates Timeline view shows, from the anchor date. Absent: the calendar month of the anchor date. */
  timelineDays?: number | undefined
  /** Controlled anchor date (`YYYY-MM-DD`). */
  date?: string | undefined
  /** Initial anchor date (`YYYY-MM-DD`) when uncontrolled. Default: today. */
  defaultDate?: string | undefined
  /** Called when navigating to another date or period. */
  onDateChange?: ((date: string) => void) | undefined
  /**
   * Navigation as an intent: when given, the Today button and the two arrows call it with their step and do not
   * change the date themselves (neither the inner date nor `onDateChange`); the app answers with another `date`, for
   * example once it has loaded that period from its server. A press on a day, the compact strip and everything else
   * still change the date as without it. Absent: the buttons move the date by the period of the view.
   */
  onNavigate?: ((step: ScheduleStep) => void) | undefined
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
  /** Called when an empty day cell, hourly slot or Timeline cell (with its `row`) is clicked. */
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  /**
   * Called when an event is dragged onto a new day or time slot (wide non-touch screens). In Timeline view `row` is
   * the id of the row it was dropped on, `null` on the row of events that name none; it is absent in the other views.
   */
  onEventMove?: ((event: T, next: { start: string; end: string; allDay: boolean; row?: string | null | undefined }) => void) | undefined
  /**
   * Events that have no date yet, shown in a tray under the view in every view, in the order given; their `start` and
   * `end` are not read (the type still asks for a `start`: `''` will do). Each is drawn as an event row and selected
   * with `onEventSelect`. With `onEventMove`, on a wide screen without touch, one is dragged onto a date of Month or
   * Timeline view or of the all-day band (`{ start: date, end: date, allDay: true }`, with `row` in Timeline), or onto
   * an hourly slot of Week or Day (`start` at the slot, `end` 60 minutes later and at midnight at the latest,
   * `allDay: false`). Given, even empty, the tray is drawn; absent, there is none. On a narrow frame the tray is
   * folded: its name and the number of its events are a button that opens it.
   */
  unscheduled?: readonly T[] | undefined
  /** Name of the tray of `unscheduled` events. Absent: «No date» (`words.schedule.unscheduled`). */
  unscheduledLabel?: string | undefined
  /**
   * Called when a dated event is dragged onto the tray of `unscheduled` events, to take its date away. When given, the
   * tray is a drop target (where events are dragged: with `onEventMove`, on a wide screen without touch); an event of
   * the tray dropped back on it does nothing.
   */
  onEventUnschedule?: ((event: T) => void) | undefined
  /**
   * Called when the person ticks the checkbox of an event, with the event and its new state (checked when
   * `event.done`). When given, the events the toolkit draws have that checkbox before their title, beside their button
   * and never inside it, named «Complete …» (`words.schedule.complete`); ticking it calls only this, it neither
   * selects the event nor starts a drag. It is drawn on Month chips and bars, in the compact day list and the
   * `+N more` list, on Agenda rows and bars, on Timeline bars (not on a bar too narrow for its title, which keeps only
   * its dot), on the bars of the all-day band of Week and Day, and in the tray of `unscheduled` events. The hourly
   * blocks of Week and Day do not draw it: a block can be a quarter hour tall and a share of a day column wide, with
   * no room beside its title. Events drawn by `renderEvent` draw what the app gives. Absent: no checkbox anywhere.
   */
  onEventDoneChange?: ((event: T, done: boolean) => void) | undefined
  /** Called when a timed event's bottom edge is dragged or resized with ArrowUp/ArrowDown. */
  onEventResize?: ((event: T, next: { start: string; end: string }) => void) | undefined
  /** Called when an event's sibling join action (`event.join`) is activated. */
  onEventJoin?: ((event: T) => void) | undefined
  /** Optional custom event renderer receiving the default Sigrid event component and layout context. */
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
  /** Optional trailing toolbar actions (for example, the screen's single solid `+ New event` button, R3). */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /**
   * `false`: no toolbar of its own (Today, the arrows, the title of the period, the views), and in Day view no head
   * of the day's column. For a screen whose own head already says the date and moves it: a `PageHead` with a
   * `DayStrip` over the hours of one day, on a phone. The app then shows one view and drives `date`. Default `true`.
   */
  header?: boolean | undefined
  /**
   * The level of the title of the period in its toolbar («March 2026»), in the page's outline. Default 2: the schedule
   * sits under the page's title; 3 or lower where it is a section of a page, 1 where it is the page itself.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  /** First day of the week, `0` Sunday … `6` Saturday. Absent: the locale's (Monday in Italy, Sunday in the United States), Monday when no locale is given or the browser cannot say. */
  weekStart?: WeekDay | undefined
  /** BCP 47 locale for month, weekday and time labels. Absent: the app's (`WordsProvider locale`), else the browser's. */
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

/** Full-screen Google Calendar-style schedule with Month, Week, Day, Year and Agenda views, and a Timeline of rows by date. */
function Schedule<T extends ScheduleEvent = ScheduleEvent>({
  'aria-label': ariaLabel,
  events,
  view: viewProp,
  defaultView = 'week',
  onViewChange,
  views: viewsProp,
  weekDays: weekDaysCount = 7,
  dayPanel = false,
  rows,
  rowOf,
  rowsLabel,
  timelineDays,
  range, onRangeSelect, onRangeCancel, isUnavailable, rangeUnit,
  date: dateProp,
  defaultDate,
  onDateChange,
  onNavigate,
  today: todayProp,
  nowMinutes: nowProp,
  selectedEventId,
  onEventSelect,
  onDaySelect,
  onSlotSelect,
  onEventMove,
  onEventResize,
  onEventJoin,
  unscheduled,
  unscheduledLabel,
  onEventUnschedule,
  onEventDoneChange,
  renderEvent,
  actions,
  contextualActions,
  header = true,
  headingLevel = 2,
  weekStart: ownWeekStart,
  locale: ownLocale,
  startHour = 0,
  endHour = 24,
  scrollToHour = 8,
  stepMinutes = 30,
  maxMonthRows = 3,
  agendaDays = 14,
  animated,
  className,
}: ScheduleProps<T>) {
  const locale = useLocale(ownLocale)
  const Title = `h${headingLevel}` as const
  const weekStart = ownWeekStart ?? weekStartOf(locale)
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

  const defaultViews = rows ? DEFAULT_VIEWS_WITH_ROWS : DEFAULT_VIEWS
  const activeViews = viewsProp && viewsProp.length > 0 ? viewsProp : defaultViews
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

  // The header's buttons: a step told to the app when it pages its own periods, else a new date here.
  const navigate = (step: ScheduleStep) => {
    if (onNavigate) {
      onNavigate(step)
      return
    }
    setDate(step === 'today' ? today : shiftDateByView(anchor, view, step === 'next' ? 1 : -1, agendaDays, timelineDays))
  }

  const fmt = React.useMemo(() => makeScheduleFormatters(locale), [locale])
  const weeks = React.useMemo(() => monthWeeks(anchor, weekStart), [anchor, weekStart])
  const currentWeekDates = React.useMemo(() => weekDays(anchor, weekStart), [anchor, weekStart])
  const activeWeekDates = React.useMemo(() => {
    if (weekDaysCount !== 5) return currentWeekDates
    const workdays = currentWeekDates.filter((d) => !fmt.weekend.has(dayOfWeek(d)))
    return workdays.length === 5 ? workdays : currentWeekDates.slice(0, 5)
  }, [currentWeekDates, weekDaysCount, fmt])
  const visibleTimeDates = view === 'day' || compact ? [anchor] : activeWeekDates
  const timelineRange = React.useMemo(() => timelineDates(anchor, timelineDays), [anchor, timelineDays])

  const title = React.useMemo(
    () => fmt.formatPeriodTitle(anchor, view, weekStart, agendaDays, timelineDays, compact, activeWeekDates),
    [anchor, view, weekStart, agendaDays, timelineDays, fmt, compact, activeWeekDates],
  )
  // On a narrow frame more views than fit beside the actions are a menu, so the header keeps one row for them.
  const viewMenu = compact && activeViews.length > COMPACT_VIEW_SEGMENTS
  const prevLabel = words.previousOf ? words.previousOf(view) : words.previous
  const nextLabel = words.nextOf ? words.nextOf(view) : words.next
  const todayDisabled = !onNavigate && (
    compact || view === 'day' || view === 'agenda'
      ? anchor === today
      : view === 'week'
        ? visibleTimeDates.includes(today)
        : view === 'month'
          ? anchor.slice(0, 7) === today.slice(0, 7)
          : view === 'year'
            ? anchor.slice(0, 4) === today.slice(0, 4)
            : timelineDays === undefined
              ? anchor.slice(0, 7) === today.slice(0, 7)
              : anchor === today
  )

  const eventById = React.useMemo(() => new Map(events.map((e) => [e.id, e])), [events])
  // The events without a date, looked up first by every drop: they have no start to shift.
  const unscheduledById = React.useMemo(() => new Map((unscheduled ?? []).map((e) => [e.id, e])), [unscheduled])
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

  // A date of Timeline view opens Day view, or tells the app; the dates shown stay where they are.
  const handleTimelineDayPress = React.useCallback((clickedDate: string) => {
    if (onDaySelect) {
      onDaySelect(clickedDate)
    } else {
      setDate(clickedDate)
      setView('day')
    }
  }, [onDaySelect, setDate, setView])

  const handleYearMonthPress = React.useCallback((firstOfMonth: string) => {
    setDate(firstOfMonth)
    if (activeViews.includes('month')) setView('month')
  }, [setDate, activeViews, setView])

  const handleYearDayPress = React.useCallback((clickedDate: string) => {
    setDate(clickedDate)
    if (onDaySelect) {
      onDaySelect(clickedDate)
    } else if (activeViews.includes('day')) {
      setView('day')
    }
  }, [setDate, onDaySelect, activeViews, setView])

  const handleDropOnRow = React.useCallback((eventId: string, targetDate: string, row: string | null) => {
    if (!onEventMove) return
    const undated = unscheduledById.get(eventId)
    if (undated) {
      onEventMove(undated, { start: targetDate, end: targetDate, allDay: true, row })
      return
    }
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    const next = shiftEventToDate(event, targetDate)
    onEventMove(event, { ...next, allDay: norm?.allDay ?? true, row })
  }, [onEventMove, eventById, unscheduledById])

  const handleDropOnDate = React.useCallback((eventId: string, targetDate: string) => {
    if (!onEventMove) return
    const undated = unscheduledById.get(eventId)
    if (undated) {
      onEventMove(undated, { start: targetDate, end: targetDate, allDay: true })
      return
    }
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    const next = shiftEventToDate(event, targetDate)
    onEventMove(event, { ...next, allDay: norm?.allDay ?? true })
  }, [onEventMove, eventById, unscheduledById])

  const handleDropTimed = React.useCallback((eventId: string, targetDate: string, minutes: number) => {
    if (!onEventMove) return
    const undated = unscheduledById.get(eventId)
    if (undated) {
      onEventMove(undated, { ...placeAtTime(targetDate, minutes), allDay: false })
      return
    }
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
  }, [onEventMove, eventById, unscheduledById])

  const handleDropAllDay = React.useCallback((eventId: string, targetDate: string) => {
    if (!onEventMove) return
    const undated = unscheduledById.get(eventId)
    if (undated) {
      onEventMove(undated, { start: targetDate, end: targetDate, allDay: true })
      return
    }
    const event = eventById.get(eventId)
    if (!event) return
    const norm = normalizeScheduleEvent(event)
    if (norm?.allDay || norm?.multiDay) {
      const next = shiftEventToDate(event, targetDate)
      onEventMove(event, { ...next, allDay: norm.allDay })
      return
    }
    onEventMove(event, { start: targetDate, end: targetDate, allDay: true })
  }, [onEventMove, eventById, unscheduledById])

  // A dated event dropped on the tray loses its date; one of the tray's own dropped back on it changes nothing.
  const handleDropUnschedule = React.useCallback((eventId: string) => {
    if (!onEventUnschedule || unscheduledById.has(eventId)) return
    const event = eventById.get(eventId)
    if (event) onEventUnschedule(event)
  }, [onEventUnschedule, eventById, unscheduledById])

  const handleResizeCommit = React.useCallback((event: T, newEndMinutes: number) => {
    if (!onEventResize) return
    onEventResize(event, resizeEventEnd(event, newEndMinutes, stepMinutes))
  }, [onEventResize, stepMinutes])

  const viewLabels: Record<ScheduleView, string> = {
    month: words.month,
    week: words.week,
    day: words.day,
    year: words.year ?? 'Year',
    agenda: words.agenda,
    timeline: words.timeline,
  }

  return (
    <section
      ref={rootRef}
      aria-label={ariaLabel}
      data-slot="schedule"
      data-view={view}
      data-compact={compact || undefined}
      className={cn(
        '@container/schedule flex h-full min-h-0 w-full flex-col bg-paper text-ink',
        // Narrow, a view keeps a least height for its hours or its list: a frame shorter than that scrolls whole.
        compact ? 'overflow-x-hidden overflow-y-auto overscroll-held' : 'overflow-hidden',
        className,
      )}
    >
      {header ? <header
        data-slot="schedule-header"
        className={cn('flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-paper py-2', compact ? 'px-(--pad-xs)' : 'px-4')}
      >
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={todayDisabled}
              className="h-auto min-h-(--control-sm) max-w-full whitespace-normal wrap-anywhere"
              onClick={() => navigate('today')}
            >
              {words.today}
            </Button>
            <div className="inline-flex items-center">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={prevLabel}
                className="pointer-coarse:min-w-(--touch-target)"
                onClick={() => navigate('previous')}
              >
                <Icon name="back" className="size-4" />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={nextLabel}
                className="pointer-coarse:min-w-(--touch-target)"
                onClick={() => navigate('next')}
              >
                <Icon name="chevron" className="size-4 rtl:rotate-180" />
              </Button>
            </div>
          </div>
          <Title ref={watchHeading} data-slot="schedule-title" className={cn('min-w-0 wrap-anywhere text-ink', compact ? 'type-headline' : 'type-subheading')}>
            {title}
          </Title>
        </div>

        <div className={cn('flex max-w-full min-w-0 flex-wrap items-center gap-2', compact && 'w-full justify-between')}>
          {activeViews.length > 1 && viewMenu ? (
            <Select
              size="sm"
              aria-label={words.views}
              options={activeViews.map((v) => ({ value: v, label: viewLabels[v] }))}
              value={view}
              onValueChange={(next) => setView(next as ScheduleView)}
              animated={animated}
            />
          ) : activeViews.length > 1 ? (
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
                    'h-auto min-h-(--segment-size) max-w-full text-center',
                    compact && 'px-(--pad-xs) pointer-coarse:min-h-[max(var(--segment-size),var(--touch-target))]',
                  )}
                >
                  {viewLabels[v]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : null}
          {actions ? (
            <div data-contextual-actions={contextualActions ? "parent" : undefined} className="ms-auto flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      </header> : null}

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
          onEventDoneChange={onEventDoneChange}
          renderEvent={renderEvent}
        />
      ) : null}

      {view === 'year' ? (
        <YearView
          anchor={anchor}
          today={today}
          weekStart={weekStart}
          events={events}
          fmt={fmt}
          words={words}
          onMonthPress={handleYearMonthPress}
          onDayPress={handleYearDayPress}
        />
      ) : null}

      {view === 'week' || view === 'day' ? (
        <TimeGridView
          view={view}
          anchor={anchor}
          today={today}
          nowMinutes={nowMinutes}
          dates={visibleTimeDates}
          allWeekDates={activeWeekDates}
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
          onEventDoneChange={onEventDoneChange}
          onEventJoin={onEventJoin}
          weekStart={weekStart}
          dayPanel={dayPanel}
          dayHeader={header || view !== 'day'}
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
          onEventDoneChange={onEventDoneChange}
          onEventJoin={onEventJoin}
          renderEvent={renderEvent}
        />
      ) : null}

      {view === 'timeline' ? (
        <TimelineView
          label={title}
          today={today}
          nowMinutes={nowMinutes}
          dates={timelineRange}
          range={range}
          onRangeSelect={onRangeSelect}
          onRangeCancel={onRangeCancel}
          isUnavailable={isUnavailable}
          rangeUnit={rangeUnit}
          rows={rows ?? NO_ROWS}
          rowOf={rowOf}
          rowsLabel={rowsLabel}
          events={events}
          selectedEventId={selectedEventId}
          compact={compact}
          touch={coarse}
          canDrag={canDrag && !onRangeSelect}
          fmt={fmt}
          words={words}
          onEventSelect={onEventSelect}
          onDayPress={onDaySelect || activeViews.includes('day') ? handleTimelineDayPress : undefined}
          onSlotSelect={onSlotSelect}
          onDropOnRow={handleDropOnRow}
          onEventDoneChange={onEventDoneChange}
          renderEvent={renderEvent}
        />
      ) : null}

      {unscheduled ? (
        <UnscheduledTray
          label={unscheduledLabel ?? words.unscheduled}
          events={unscheduled}
          selectedEventId={selectedEventId}
          compact={compact}
          canDrag={canDrag}
          onEventSelect={onEventSelect}
          onEventDoneChange={onEventDoneChange}
          onDropEvent={onEventUnschedule ? handleDropUnschedule : undefined}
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
