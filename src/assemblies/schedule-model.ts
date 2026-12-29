// Pure date arithmetic and layout model for `Schedule`: single-day timed events, all-day events and multi-day
// spanning events across month, week, day, year, agenda and timeline views. Uses local ISO date strings (`YYYY-MM-DD`
// and `YYYY-MM-DDTHH:mm`) with UTC calendar math so DST transitions never shift a day or a multi-day span.
import { firstUnavailable, type RangeUnit } from '../internal/available-dates'
import type { WeekDay } from '../internal/week-start'

export type ScheduleView = 'month' | 'week' | 'day' | 'year' | 'agenda' | 'timeline'

export type ScheduleWeekDays = 5 | 7

export type ScheduleEventTone = 'neutral' | 'accent' | 'spot' | 'success' | 'warning' | 'danger'

/** The person's answer to an invitation when it is not a yes: not given yet, maybe or no. */
export type ScheduleEventResponse = 'pending' | 'tentative' | 'declined'

/** A participant shown on a `Schedule` event (`AvatarGroup` on roomy blocks and full list in the Day details panel). */
export type SchedulePerson = {
  /** Full display name (used for initials fallback and accessible label). */
  readonly name: string
  /** Optional avatar image URL. */
  readonly src?: string | undefined
  /** Optional identity hex colour (`#rrggbb`). Absent: Sigrid's neutral avatar tile (R10). */
  readonly color?: string | undefined
}

/** Direct online meeting or action link rendered as a sibling control on roomy `Schedule` events and in Day details. */
export type ScheduleJoinLink = {
  /** Destination URL opened when the join control is activated (`http:`, `https:` or `mailto:`), or omit when handling `onEventJoin` in the app. */
  readonly href?: string | undefined
  /** Short tool or destination name («Google Meet», «Zoom»): renders «Join on Google Meet» where wide and «Join» where narrow. */
  readonly label?: string | undefined
}

/** One event shown in `Schedule` or in its standalone event components. */
export type ScheduleEvent = {
  /** Stable unique key of the event. */
  id: string
  /** Visible title of the event. */
  title: string
  /** Start date (`YYYY-MM-DD`) or local date-time (`YYYY-MM-DDTHH:mm`). */
  start: string
  /**
   * End date (`YYYY-MM-DD`, inclusive for all-day and multi-day events) or local date-time (`YYYY-MM-DDTHH:mm`).
   * Absent: the start day for an all-day event, or 60 minutes after `start` for a timed event.
   */
  end?: string | undefined
  /** True for an all-day event (also inferred when `start` has no time part). */
  allDay?: boolean | undefined
  /** User or calendar colour (`COLORS` hex), rendered as an 8px dot (R10). */
  color?: string | undefined
  /** Semantic dot tone when `color` is absent. */
  tone?: ScheduleEventTone | undefined
  /** Short secondary detail: room, location, calendar name or participants. Drawn where there is room, always said to a screen reader. */
  meta?: string | undefined
  /**
   * The person's answer to this invitation when it is not a yes: `pending` (not answered), `tentative` (maybe) or
   * `declined`. A mark after the title says it, its word (`words.schedule.responses`) comes before `meta`, and a
   * `declined` title is struck through. Absent: accepted, or not an invitation.
   */
  response?: ScheduleEventResponse | undefined
  /** Completed or cancelled state: muted and struck through. */
  done?: boolean | undefined
  /** Id of the `ScheduleRow` the event is drawn on in Timeline view (`Schedule.rowOf` reads another field). */
  row?: string | undefined
  /** Optional participants shown as a compact `AvatarGroup` on roomy blocks (`>= 60 min`) and listed in the Day details panel. */
  people?: readonly SchedulePerson[] | undefined
  /** Optional meeting join link or action shown as a sibling control (never nested inside `<button>`) on roomy blocks and in Day details. */
  join?: ScheduleJoinLink | undefined
}

/** One row of Timeline view: a value of the axis the app chose (a calendar, a room, a person, a project). */
export type ScheduleRow = {
  /** Stable unique key of the row, the value events name it by. */
  id: string
  /** Visible name of the row. */
  label: string
  /** Short secondary detail under the name. */
  meta?: string | undefined
  /** User or calendar colour (`COLORS` hex), rendered as an 8px dot before the name (R10). */
  color?: string | undefined
  /** Heading the row is listed under; consecutive rows with the same heading form one group. */
  group?: string | undefined
}

/** Parsed calendar date parts. */
export type ScheduleDateParts = {
  readonly year: number
  readonly month: number
  readonly day: number
}

/** Normalized event span with local dates and optional minute offsets within start/end days. */
export type ScheduleNormalizedEvent<T extends ScheduleEvent = ScheduleEvent> = {
  readonly event: T
  readonly startDate: string
  readonly endDate: string
  readonly startMinutes: number | null
  readonly endMinutes: number | null
  readonly allDay: boolean
  readonly multiDay: boolean
  readonly span: boolean
}

/** One multi-day or all-day bar laid out in a week or day header row. */
export type ScheduleSpanPlacement<T extends ScheduleEvent = ScheduleEvent> = {
  readonly event: T
  readonly startDate: string
  readonly endDate: string
  readonly startMinutes: number | null
  readonly allDay: boolean
  readonly multiDay: boolean
  /** Zero-based column index inside the visible week row (`0..cols-1`). */
  readonly startCol: number
  /** Number of columns covered in this week row (`1..cols-startCol`). */
  readonly span: number
  /** Zero-based vertical lane index (non-overlapping within the row). */
  readonly lane: number
  /** True when the event started before the first column of this row. */
  readonly continuesBefore: boolean
  /** True when the event continues after the last column of this row. */
  readonly continuesAfter: boolean
}

/** One single-day timed event placed in a day column of Week or Day view. */
export type ScheduleTimedPlacement<T extends ScheduleEvent = ScheduleEvent> = {
  readonly event: T
  readonly startMinutes: number
  readonly endMinutes: number
  /** Zero-based side-by-side column inside its collision group. */
  readonly column: number
  /** Total side-by-side columns in its collision group. */
  readonly columns: number
  /** Vertical offset inside `[startHour, endHour]` as a percentage (`0..100`). */
  readonly topPct: number
  /** Vertical height inside `[startHour, endHour]` as a percentage (`0..100`). */
  readonly heightPct: number
  /** True for short events (<= 35 min) that render on one compact line. */
  readonly compact: boolean
}

/** Per-day summary of events inside a Month week row. */
export type ScheduleMonthDayBucket<T extends ScheduleEvent = ScheduleEvent> = {
  readonly date: string
  /** Single-day timed events sorted by start minute (visible within the row limit). */
  readonly visibleSingles: readonly ScheduleNormalizedEvent<T>[]
  /** All events touching this day (spanning + single-day), for the overflow popover. */
  readonly allEvents: readonly ScheduleNormalizedEvent<T>[]
  /** Number of events hidden under the row limit on this day. */
  readonly hiddenCount: number
  /** Number of top lanes occupied by spanning bars on this column (up to visible limit). */
  readonly occupiedLanes: number
}

/** Full layout for one 7-day row of Month view. */
export type ScheduleMonthWeekLayout<T extends ScheduleEvent = ScheduleEvent> = {
  readonly dates: readonly string[]
  /** Spanning bars visible within `maxRows`. */
  readonly spans: readonly ScheduleSpanPlacement<T>[]
  /** Total visible spanning lanes in this week row (`0..maxRows`). */
  readonly spanLaneCount: number
  readonly days: readonly ScheduleMonthDayBucket<T>[]
}

/** One bar of Timeline view, placed on the half-day columns of its row. */
export type ScheduleTimelinePlacement<T extends ScheduleEvent = ScheduleEvent> = {
  readonly event: T
  readonly startDate: string
  readonly endDate: string
  readonly startMinutes: number | null
  readonly allDay: boolean
  readonly multiDay: boolean
  /** Zero-based half-day column the bar starts on (`0..dates.length * 2 - 1`): two columns for each date. */
  readonly startHalf: number
  /** Number of half-day columns covered (`1..dates.length * 2 - startHalf`). */
  readonly halves: number
  /** Zero-based vertical lane index (non-overlapping within the row). */
  readonly lane: number
  /** Half-day columns free after the bar on its lane, up to the next bar or to the last date shown. */
  readonly free: number
  /** True when the event started before the first date shown. */
  readonly continuesBefore: boolean
  /** True when the event continues after the last date shown. */
  readonly continuesAfter: boolean
}

/** The bars of one row of Timeline view. */
export type ScheduleTimelineRow<T extends ScheduleEvent = ScheduleEvent> = {
  /** The row, or `null` for the trailing row of events that name no known row. */
  readonly row: ScheduleRow | null
  readonly placements: readonly ScheduleTimelinePlacement<T>[]
  /** Number of lanes the bars of the row need (`0` for an empty row). */
  readonly laneCount: number
}

/** One entry in Agenda view for a specific date. */
export type ScheduleAgendaItem<T extends ScheduleEvent = ScheduleEvent> = {
  readonly event: T
  readonly allDay: boolean
  readonly multiDay: boolean
  /** 1-based day index within a multi-day event (`1..totalDays`). */
  readonly dayIndex: number
  readonly totalDays: number
  readonly startMinutes: number | null
  readonly endMinutes: number | null
}

/** Grouped chronological day bucket for Agenda view. */
export type ScheduleAgendaDay<T extends ScheduleEvent = ScheduleEvent> = {
  readonly date: string
  readonly items: readonly ScheduleAgendaItem<T>[]
}

const DEFAULT_TIMED_DURATION = 60
const MIN_COLLISION_MINUTES = 20
const DAY_MINUTES = 24 * 60
const MS_PER_DAY = 86_400_000

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

const pad2 = (n: number) => String(n).padStart(2, '0')
const pad4 = (n: number) => String(n).padStart(4, '0')

/** Formats numeric calendar parts into `YYYY-MM-DD`. */
export function formatISODate(year: number, month: number, day: number): string {
  return `${pad4(year)}-${pad2(month)}-${pad2(day)}`
}

/** Formats minutes from midnight (`0..1440`) as `HH:mm`. */
export function formatMinutes(minutes: number): string {
  const clamped = Math.max(0, Math.min(DAY_MINUTES, Math.round(minutes)))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${pad2(h)}:${pad2(m)}`
}

/** Parses `YYYY-MM-DD` and validates that it is a real Gregorian calendar date. */
export function parseScheduleDate(value: string | null | undefined): ScheduleDateParts | null {
  if (!value) return null
  const m = DATE_RE.exec(value.trim())
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const check = new Date(Date.UTC(year, month - 1, day))
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null
  return { year, month, day }
}

/** Parses `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` into a validated date and optional minute offset. */
export function parseScheduleDateTime(value: string | null | undefined): { date: string; minutes: number | null } | null {
  if (!value) return null
  const trimmed = value.trim()
  const dayOnly = parseScheduleDate(trimmed)
  if (dayOnly) return { date: formatISODate(dayOnly.year, dayOnly.month, dayOnly.day), minutes: null }
  const m = DATETIME_RE.exec(trimmed)
  if (!m) return null
  const date = `${m[1]}-${m[2]}-${m[3]}`
  if (!parseScheduleDate(date)) return null
  const hour = Number(m[4])
  const minute = Number(m[5])
  if (hour === 24 && minute === 0) return { date, minutes: DAY_MINUTES }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
  return { date, minutes: hour * 60 + minute }
}

/** Local today as `YYYY-MM-DD`. */
export function todayISODate(now: Date = new Date()): string {
  return formatISODate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function toUTCEpoch(isoDate: string): number {
  const parts = parseScheduleDate(isoDate)
  if (!parts) return Number.NaN
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

function fromUTCEpoch(ms: number): string {
  const d = new Date(ms)
  return formatISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

/** Adds `days` (positive or negative) to an ISO date string. */
export function addDays(isoDate: string, days: number): string {
  const ms = toUTCEpoch(isoDate)
  if (Number.isNaN(ms)) return isoDate
  return fromUTCEpoch(ms + days * MS_PER_DAY)
}

/** Adds `months` (positive or negative) to an ISO date, clamping day to the target month's length. */
export function addMonths(isoDate: string, months: number): string {
  const parts = parseScheduleDate(isoDate)
  if (!parts) return isoDate
  const total = parts.year * 12 + (parts.month - 1) + months
  const year = Math.floor(total / 12)
  const month = ((total % 12) + 12) % 12 + 1
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return formatISODate(year, month, Math.min(parts.day, lastDay))
}

/** Adds `years` (positive or negative) to an ISO date, clamping February 29 to February 28 on non-leap years. */
export function addYears(isoDate: string, years: number): string {
  return addMonths(isoDate, years * 12)
}

/** Signed day difference `endIso - startIso` (`0` for the same day). */
export function diffDays(startIso: string, endIso: string): number {
  const a = toUTCEpoch(startIso)
  const b = toUTCEpoch(endIso)
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / MS_PER_DAY)
}

/** Day of week (`0` Sunday .. `6` Saturday) for an ISO date. */
export function dayOfWeek(isoDate: string): number {
  const ms = toUTCEpoch(isoDate)
  if (Number.isNaN(ms)) return 0
  return new Date(ms).getUTCDay()
}

/** First ISO date of the week containing `isoDate`, starting on `weekStart` (`0` Sunday, `1` Monday … `6` Saturday). */
export function startOfWeek(isoDate: string, weekStart: WeekDay = 1): string {
  const offset = (dayOfWeek(isoDate) - weekStart + 7) % 7
  return addDays(isoDate, -offset)
}

/** The seven consecutive ISO dates of the week containing `isoDate`. */
export function weekDays(isoDate: string, weekStart: WeekDay = 1): string[] {
  const first = startOfWeek(isoDate, weekStart)
  return Array.from({ length: 7 }, (_, i) => addDays(first, i))
}

/** The 5 or 6 seven-day weeks covering the calendar month of `isoDate`. */
export function monthWeeks(isoDate: string, weekStart: WeekDay = 1): string[][] {
  const parts = parseScheduleDate(isoDate)
  if (!parts) return []
  const firstOfMonth = formatISODate(parts.year, parts.month, 1)
  const lastDay = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate()
  const lastOfMonth = formatISODate(parts.year, parts.month, lastDay)
  const gridStart = startOfWeek(firstOfMonth, weekStart)
  const totalDays = diffDays(gridStart, lastOfMonth) + 1
  const weekCount = Math.ceil(totalDays / 7)
  return Array.from({ length: weekCount }, (_, w) =>
    Array.from({ length: 7 }, (__, d) => addDays(gridStart, w * 7 + d)),
  )
}

/**
 * The consecutive ISO dates Timeline view shows: the whole calendar month of `isoDate`, or `days` dates from
 * `isoDate` when a number is given.
 */
export function timelineDates(isoDate: string, days?: number | undefined): string[] {
  const parts = parseScheduleDate(isoDate)
  if (!parts) return []
  if (days !== undefined) {
    return Array.from({ length: Math.max(1, Math.round(days)) }, (_, i) => addDays(isoDate, i))
  }
  const lastDay = new Date(Date.UTC(parts.year, parts.month, 0)).getUTCDate()
  return Array.from({ length: lastDay }, (_, i) => formatISODate(parts.year, parts.month, i + 1))
}

/**
 * Moves the active anchor date one step backward or forward for the active view. Timeline view steps by
 * `timelineDays`, or by a month when it is absent.
 */
export function shiftDateByView(
  isoDate: string,
  view: ScheduleView,
  direction: -1 | 1,
  agendaDays = 14,
  timelineDays?: number | undefined,
): string {
  if (view === 'year') return addYears(isoDate, direction)
  if (view === 'month') return addMonths(isoDate, direction)
  if (view === 'week') return addDays(isoDate, direction * 7)
  if (view === 'day') return addDays(isoDate, direction)
  if (view === 'timeline') {
    return timelineDays === undefined
      ? addMonths(isoDate, direction)
      : addDays(isoDate, direction * Math.max(1, Math.round(timelineDays)))
  }
  return addDays(isoDate, direction * agendaDays)
}

/**
 * Normalizes a `ScheduleEvent` into concrete local start/end dates and minute bounds.
 * Returns `null` if `start` is not a valid ISO date or date-time.
 */
export function normalizeScheduleEvent<T extends ScheduleEvent>(event: T): ScheduleNormalizedEvent<T> | null {
  const start = parseScheduleDateTime(event.start)
  if (!start) return null
  const allDay = event.allDay === true || start.minutes === null
  const parsedEnd = event.end ? parseScheduleDateTime(event.end) : null

  if (allDay) {
    const endDate = parsedEnd && parsedEnd.date >= start.date ? parsedEnd.date : start.date
    const multiDay = endDate > start.date
    return {
      event,
      startDate: start.date,
      endDate,
      startMinutes: null,
      endMinutes: null,
      allDay: true,
      multiDay,
      span: true,
    }
  }

  const startMinutes = start.minutes!
  let endDate = start.date
  let endMinutes = startMinutes + DEFAULT_TIMED_DURATION

  if (parsedEnd) {
    if (parsedEnd.date < start.date) {
      endDate = start.date
      endMinutes = Math.min(DAY_MINUTES, startMinutes + DEFAULT_TIMED_DURATION)
    } else if (parsedEnd.date === start.date) {
      endDate = start.date
      const rawEnd = parsedEnd.minutes ?? DAY_MINUTES
      endMinutes = rawEnd > startMinutes ? rawEnd : Math.min(DAY_MINUTES, startMinutes + DEFAULT_TIMED_DURATION)
    } else if (parsedEnd.minutes === 0 && diffDays(start.date, parsedEnd.date) === 1) {
      // Ending strictly at 00:00 of the next day belongs to the start day up to 24:00.
      endDate = start.date
      endMinutes = DAY_MINUTES
    } else {
      endDate = parsedEnd.date
      endMinutes = parsedEnd.minutes ?? DAY_MINUTES
    }
  } else if (endMinutes > DAY_MINUTES) {
    endDate = addDays(start.date, 1)
    endMinutes -= DAY_MINUTES
  }

  const multiDay = endDate > start.date
  return {
    event,
    startDate: start.date,
    endDate,
    startMinutes,
    endMinutes,
    allDay: false,
    multiDay,
    span: multiDay,
  }
}

/** True when an event covers more than one calendar day. */
export function isMultiDayEvent(event: ScheduleEvent): boolean {
  return normalizeScheduleEvent(event)?.multiDay ?? false
}

/** True when an event is all-day or spans multiple days (rendered as a horizontal span bar). */
export function isSpanEvent(event: ScheduleEvent): boolean {
  return normalizeScheduleEvent(event)?.span ?? false
}

function layoutWeekSpansFromNormalized<T extends ScheduleEvent>(
  dates: readonly string[],
  normalized: readonly ScheduleNormalizedEvent<T>[],
): ScheduleSpanPlacement<T>[] {
  if (dates.length === 0) return []
  const rowStart = dates[0]!
  const rowEnd = dates[dates.length - 1]!
  const colCount = dates.length

  const candidates = normalized
    .filter((item) => item.span && item.startDate <= rowEnd && item.endDate >= rowStart)
    .map((item) => {
      const clampedStart = item.startDate < rowStart ? rowStart : item.startDate
      const clampedEnd = item.endDate > rowEnd ? rowEnd : item.endDate
      const startCol = Math.max(0, Math.min(colCount - 1, diffDays(rowStart, clampedStart)))
      const endCol = Math.max(startCol, Math.min(colCount - 1, diffDays(rowStart, clampedEnd)))
      return {
        item,
        startCol,
        endCol,
        span: endCol - startCol + 1,
        continuesBefore: item.startDate < rowStart,
        continuesAfter: item.endDate > rowEnd,
      }
    })
    .sort((a, b) =>
      a.startCol - b.startCol ||
      b.span - a.span ||
      a.item.event.title.localeCompare(b.item.event.title),
    )

  // Each lane tracks the furthest occupied column index (-1 means empty).
  const laneEnd: number[] = []
  const placements: ScheduleSpanPlacement<T>[] = []

  for (const c of candidates) {
    let lane = laneEnd.findIndex((end) => end < c.startCol)
    if (lane === -1) {
      lane = laneEnd.length
      laneEnd.push(c.endCol)
    } else {
      laneEnd[lane] = c.endCol
    }
    placements.push({
      event: c.item.event,
      startDate: c.item.startDate,
      endDate: c.item.endDate,
      startMinutes: c.item.startMinutes,
      allDay: c.item.allDay,
      multiDay: c.item.multiDay,
      startCol: c.startCol,
      span: c.span,
      lane,
      continuesBefore: c.continuesBefore,
      continuesAfter: c.continuesAfter,
    })
  }

  return placements
}

/**
 * Packs spanning (all-day and multi-day) events into non-overlapping horizontal lanes for a row of consecutive dates
 * (7 days in Month or Week view, 1 day in Day view).
 */
export function layoutWeekSpans<T extends ScheduleEvent>(
  dates: readonly string[],
  events: readonly T[],
): ScheduleSpanPlacement<T>[] {
  if (dates.length === 0) return []
  const normalized = events
    .map(normalizeScheduleEvent)
    .filter((item): item is ScheduleNormalizedEvent<T> => item !== null)
  return layoutWeekSpansFromNormalized(dates, normalized)
}

/**
 * Computes spanning bars and per-day single-event buckets with overflow counts for one Month week row.
 */
export function layoutMonthWeek<T extends ScheduleEvent>(
  dates: readonly string[],
  events: readonly T[],
  maxRows = 3,
): ScheduleMonthWeekLayout<T> {
  const limit = Math.max(1, maxRows)
  const normalized = events
    .map(normalizeScheduleEvent)
    .filter((item): item is ScheduleNormalizedEvent<T> => item !== null)
  const normalizedById = new Map<string, ScheduleNormalizedEvent<T>>(normalized.map((item) => [item.event.id, item]))

  const allSpans = layoutWeekSpansFromNormalized(dates, normalized)
  const visibleSpans = allSpans.filter((s) => s.lane < limit)
  const spanLaneCount = visibleSpans.reduce((max, s) => Math.max(max, s.lane + 1), 0)

  const days: ScheduleMonthDayBucket<T>[] = dates.map((date, col) => {
    const colAllSpans = allSpans.filter((s) => col >= s.startCol && col < s.startCol + s.span)
    const colVisibleSpans = visibleSpans.filter((s) => col >= s.startCol && col < s.startCol + s.span)
    const occupiedLanes = colVisibleSpans.reduce((max, s) => Math.max(max, s.lane + 1), 0)

    const singles = normalized
      .filter((item) => !item.span && item.startDate === date)
      .sort((a, b) => (a.startMinutes ?? 0) - (b.startMinutes ?? 0) || a.event.title.localeCompare(b.event.title))

    const remainingSlots = Math.max(0, limit - occupiedLanes)
    const visibleSingles = singles.slice(0, remainingSlots)

    const spanItems = colAllSpans
      .map((s) => normalizedById.get(s.event.id))
      .filter((n): n is ScheduleNormalizedEvent<T> => n !== undefined)
    const allEvents = [...spanItems, ...singles]

    const hiddenSpans = colAllSpans.length - colVisibleSpans.length
    const hiddenSingles = singles.length - visibleSingles.length
    return {
      date,
      visibleSingles,
      allEvents,
      hiddenCount: hiddenSpans + hiddenSingles,
      occupiedLanes,
    }
  })

  return { dates, spans: visibleSpans, spanLaneCount, days }
}

/**
 * Packs single-day timed events on `date` into side-by-side non-overlapping columns within `[startHour, endHour]`.
 */
export function layoutDayTimedEvents<T extends ScheduleEvent>(
  date: string,
  events: readonly T[],
  startHour = 0,
  endHour = 24,
): ScheduleTimedPlacement<T>[] {
  const minMinute = Math.max(0, Math.min(23, startHour)) * 60
  const maxMinute = Math.max(minMinute + 60, Math.min(24, endHour) * 60)
  const range = maxMinute - minMinute

  const items = events
    .map(normalizeScheduleEvent)
    .filter((item): item is ScheduleNormalizedEvent<T> => item !== null && !item.span && item.startDate === date)
    .map((item) => {
      const startMinutes = item.startMinutes ?? 0
      const endMinutes = item.endMinutes ?? Math.min(DAY_MINUTES, startMinutes + DEFAULT_TIMED_DURATION)
      const effectiveEnd = Math.max(endMinutes, startMinutes + MIN_COLLISION_MINUTES)
      return { event: item.event, startMinutes, endMinutes, effectiveEnd }
    })
    .filter((item) => item.endMinutes > minMinute && item.startMinutes < maxMinute)
    .sort((a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes || a.event.title.localeCompare(b.event.title))

  if (items.length === 0) return []

  // Partition into connected overlapping clusters.
  const clusters: (typeof items)[] = []
  let current: typeof items = []
  let clusterEnd = -1

  for (const item of items) {
    if (current.length === 0 || item.startMinutes < clusterEnd) {
      current.push(item)
      clusterEnd = Math.max(clusterEnd, item.effectiveEnd)
    } else {
      clusters.push(current)
      current = [item]
      clusterEnd = item.effectiveEnd
    }
  }
  if (current.length > 0) clusters.push(current)

  const placements: ScheduleTimedPlacement<T>[] = []
  for (const cluster of clusters) {
    const colEnds: number[] = []
    const assigned: { item: (typeof items)[number]; column: number }[] = []

    for (const item of cluster) {
      let col = colEnds.findIndex((end) => end <= item.startMinutes)
      if (col === -1) {
        col = colEnds.length
        colEnds.push(item.effectiveEnd)
      } else {
        colEnds[col] = item.effectiveEnd
      }
      assigned.push({ item, column: col })
    }

    const columns = colEnds.length
    for (const { item, column } of assigned) {
      const clippedStart = Math.max(minMinute, item.startMinutes)
      const clippedEnd = Math.min(maxMinute, Math.max(item.endMinutes, clippedStart + MIN_COLLISION_MINUTES))
      const topPct = ((clippedStart - minMinute) / range) * 100
      const heightPct = Math.max(((clippedEnd - clippedStart) / range) * 100, (MIN_COLLISION_MINUTES / range) * 100)
      placements.push({
        event: item.event,
        startMinutes: item.startMinutes,
        endMinutes: item.endMinutes,
        column,
        columns,
        topPct,
        heightPct: Math.min(heightPct, 100 - topPct),
        compact: item.endMinutes - item.startMinutes <= 35,
      })
    }
  }

  return placements
}

const HALF_DAY_MINUTES = DAY_MINUTES / 2

function layoutTimelineLanes<T extends ScheduleEvent>(
  dates: readonly string[],
  normalized: readonly ScheduleNormalizedEvent<T>[],
): { placements: ScheduleTimelinePlacement<T>[]; laneCount: number } {
  const first = dates[0]!
  const last = dates[dates.length - 1]!
  const halfCount = dates.length * 2

  const candidates = normalized
    .filter((item) => item.startDate <= last && item.endDate >= first)
    .map((item) => {
      const continuesBefore = item.startDate < first
      const continuesAfter = item.endDate > last
      // An event that crosses midnight with times starts or ends at midday when its time falls in that half, so
      // one that ends in the morning and one that starts in the afternoon share the day on one lane.
      const timedSpan = item.multiDay && !item.allDay
      const startHalf = continuesBefore
        ? 0
        : diffDays(first, item.startDate) * 2 + (timedSpan && (item.startMinutes ?? 0) >= HALF_DAY_MINUTES ? 1 : 0)
      const endHalf = continuesAfter
        ? halfCount
        : diffDays(first, item.endDate) * 2 + (timedSpan && (item.endMinutes ?? DAY_MINUTES) <= HALF_DAY_MINUTES ? 1 : 2)
      return { item, startHalf, endHalf: Math.max(endHalf, startHalf + 1), continuesBefore, continuesAfter }
    })
    .sort((a, b) =>
      a.startHalf - b.startHalf ||
      b.endHalf - a.endHalf ||
      a.item.event.title.localeCompare(b.item.event.title),
    )

  // Each lane tracks the half-day column where its last bar ends: a bar may start exactly there.
  const laneEnd: number[] = []
  const placements: ScheduleTimelinePlacement<T>[] = []
  // The last bar of each lane, whose free columns end where the next one starts.
  const laneLast: number[] = []

  for (const c of candidates) {
    let lane = laneEnd.findIndex((end) => end <= c.startHalf)
    if (lane === -1) {
      lane = laneEnd.length
      laneEnd.push(c.endHalf)
    } else {
      laneEnd[lane] = c.endHalf
    }
    const before = laneLast[lane]
    if (before !== undefined) {
      const bar = placements[before]!
      placements[before] = { ...bar, free: c.startHalf - bar.startHalf - bar.halves }
    }
    laneLast[lane] = placements.length
    placements.push({
      event: c.item.event,
      startDate: c.item.startDate,
      endDate: c.item.endDate,
      startMinutes: c.item.startMinutes,
      allDay: c.item.allDay,
      multiDay: c.item.multiDay,
      startHalf: c.startHalf,
      halves: c.endHalf - c.startHalf,
      lane,
      free: halfCount - c.endHalf,
      continuesBefore: c.continuesBefore,
      continuesAfter: c.continuesAfter,
    })
  }

  return { placements, laneCount: laneEnd.length }
}

/**
 * Lays the events of Timeline view out on its rows across consecutive `dates`: every event is one bar on the row
 * `rowOf` names (`event.row` when absent), packed into non-overlapping lanes. An event within one day covers that
 * day; an all-day event covers its days whole. Events that name no row of `rows` go on one trailing row whose `row`
 * is `null`, present only when there are such events (or when `rows` is empty).
 */
export function layoutTimelineRows<T extends ScheduleEvent>(
  dates: readonly string[],
  rows: readonly ScheduleRow[],
  events: readonly T[],
  rowOf?: ((event: T) => string | null | undefined) | undefined,
): ScheduleTimelineRow<T>[] {
  if (dates.length === 0) return []
  const known = new Set(rows.map((row) => row.id))
  const byRow = new Map<string | null, ScheduleNormalizedEvent<T>[]>()

  for (const event of events) {
    const item = normalizeScheduleEvent(event)
    if (!item) continue
    const named = rowOf ? rowOf(event) : event.row
    const key = named != null && known.has(named) ? named : null
    const list = byRow.get(key) ?? []
    list.push(item)
    byRow.set(key, list)
  }

  const layout: ScheduleTimelineRow<T>[] = rows.map((row) => ({
    row,
    ...layoutTimelineLanes(dates, byRow.get(row.id) ?? []),
  }))
  const rest = layoutTimelineLanes(dates, byRow.get(null) ?? [])
  if (rest.placements.length > 0 || rows.length === 0) layout.push({ row: null, ...rest })
  return layout
}

/**
 * Builds chronological per-day buckets for Agenda view across `[fromDate, fromDate + days - 1]`.
 * Multi-day events appear on each day they cover with `dayIndex` and `totalDays`.
 */
export function buildAgendaDays<T extends ScheduleEvent>(
  fromDate: string,
  days: number,
  events: readonly T[],
): ScheduleAgendaDay<T>[] {
  const count = Math.max(1, days)
  const rangeEnd = addDays(fromDate, count - 1)
  const normalized = events
    .map(normalizeScheduleEvent)
    .filter((item): item is ScheduleNormalizedEvent<T> => item !== null && item.startDate <= rangeEnd && item.endDate >= fromDate)

  const buckets = new Map<string, ScheduleAgendaItem<T>[]>()

  for (const item of normalized) {
    const totalDays = diffDays(item.startDate, item.endDate) + 1
    const clampedStart = item.startDate < fromDate ? fromDate : item.startDate
    const clampedEnd = item.endDate > rangeEnd ? rangeEnd : item.endDate
    const spanLength = diffDays(clampedStart, clampedEnd) + 1
    for (let i = 0; i < spanLength; i++) {
      const date = addDays(clampedStart, i)
      const dayIndex = diffDays(item.startDate, date) + 1
      const list = buckets.get(date) ?? []
      list.push({
        event: item.event,
        allDay: item.allDay,
        multiDay: item.multiDay,
        dayIndex,
        totalDays,
        startMinutes: item.startMinutes,
        endMinutes: item.endMinutes,
      })
      buckets.set(date, list)
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => ({
      date,
      items: list.sort((a, b) => {
        const aAll = a.allDay || a.multiDay ? 0 : 1
        const bAll = b.allDay || b.multiDay ? 0 : 1
        if (aAll !== bAll) return aAll - bAll
        return (a.startMinutes ?? 0) - (b.startMinutes ?? 0) || a.event.title.localeCompare(b.event.title)
      }),
    }))
}

/**
 * Computes new `{ start, end }` ISO strings when moving an event to `targetDate` (and optional `targetMinutes` for
 * timed single-day events), preserving the event's original span or duration.
 */
export function shiftEventToDate(
  event: ScheduleEvent,
  targetDate: string,
  targetMinutes?: number | null,
): { start: string; end: string } {
  const norm = normalizeScheduleEvent(event)
  if (!norm) return { start: targetDate, end: targetDate }

  if (norm.allDay || norm.multiDay) {
    const spanDays = diffDays(norm.startDate, norm.endDate)
    const nextEndDate = addDays(targetDate, spanDays)
    if (norm.allDay) return { start: targetDate, end: nextEndDate }
    const startTime = formatMinutes(norm.startMinutes ?? 9 * 60)
    const endTime = formatMinutes(norm.endMinutes ?? 17 * 60)
    return { start: `${targetDate}T${startTime}`, end: `${nextEndDate}T${endTime}` }
  }

  const duration = Math.max(15, (norm.endMinutes ?? (norm.startMinutes ?? 0) + DEFAULT_TIMED_DURATION) - (norm.startMinutes ?? 0))
  const startMin = targetMinutes !== undefined && targetMinutes !== null
    ? Math.max(0, Math.min(DAY_MINUTES - duration, Math.round(targetMinutes)))
    : (norm.startMinutes ?? 9 * 60)
  const endMin = Math.min(DAY_MINUTES, startMin + duration)
  return {
    start: `${targetDate}T${formatMinutes(startMin)}`,
    end: `${targetDate}T${formatMinutes(endMin)}`,
  }
}

/**
 * The `{ start, end }` of an event that had no date, put on `targetDate` at `targetMinutes` (an hourly slot): as long
 * as a timed event without an end (60 minutes), and ending at midnight at the latest.
 */
export function placeAtTime(targetDate: string, targetMinutes: number): { start: string; end: string } {
  const startMin = Math.max(0, Math.min(DAY_MINUTES - 1, Math.round(targetMinutes)))
  return {
    start: `${targetDate}T${formatMinutes(startMin)}`,
    end: `${targetDate}T${formatMinutes(Math.min(DAY_MINUTES, startMin + DEFAULT_TIMED_DURATION))}`,
  }
}

/**
 * Computes new `{ start, end }` ISO strings when resizing the end of a single-day timed event.
 */
export function resizeEventEnd(
  event: ScheduleEvent,
  newEndMinutes: number,
  minMinutes = 15,
): { start: string; end: string } {
  const norm = normalizeScheduleEvent(event)
  if (!norm || norm.span || norm.startMinutes === null) {
    return { start: event.start, end: event.end ?? event.start }
  }
  const clampedEnd = Math.max(norm.startMinutes + minMinutes, Math.min(DAY_MINUTES, Math.round(newEndMinutes)))
  return {
    start: `${norm.startDate}T${formatMinutes(norm.startMinutes)}`,
    end: `${norm.startDate}T${formatMinutes(clampedEnd)}`,
  }
}

/** A timeline always reports included dates. For nights, checkout is the day after end. */
export type ScheduleRange = { row: string | null; start: string; end: string }

export type ScheduleRangeOptions = {
  /** Controlled selection in the timeline. Omit for local selection. */
  range?: ScheduleRange | null
  /** Takes over timeline cells, including the area behind event bars. */
  onRangeSelect?: (range: ScheduleRange) => void
  /** Clear a controlled selection on Escape. */
  onRangeCancel?: () => void
  /** Return true for a day or night which cannot be included on this row. */
  isUnavailable?: (date: string, row: string | null) => boolean
  /** With nights, announce checkout on the day after the last selected night. */
  rangeUnit?: RangeUnit
}

/** A second press finishes a range, or starts again on another row or beyond a barrier. */
export function chooseTimelineRange(anchor: ScheduleRange | null, row: string | null, date: string,
  unavailable?: ScheduleRangeOptions['isUnavailable']) {
  if (unavailable?.(date, row)) return { blocked: date, range: null, complete: false }
  const single = { row, start: date, end: date }
  if (!anchor || anchor.row !== row) return { range: single, complete: false }
  const start = date < anchor.start ? date : anchor.start
  const end = date > anchor.start ? date : anchor.start
  const blocked = firstUnavailable(start, end, unavailable && (day => unavailable(day, row)))
  return blocked ? { range: single, blocked, complete: false } : { range: { row, start, end }, complete: true }
}
