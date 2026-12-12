// A calendar heatmap: days laid out in columns of weeks, each day shaded by its intensity on a five-step scale (0 to 4),
// for activity streaks, commit history, task completions, focus minutes or daily runs. It needs nothing of Recharts or
// Motion: the grid is a semantic HTML table (`role="grid"`) with localized month and weekday headers (`Intl.DateTimeFormat`)
// and pure UTC date arithmetic (never shifted by time zones or daylight saving time).
// The colours are Sigrid's (R2, R10, R11): by default the five steps follow the active theme's accent (`--heat-0` to
// `--heat-4` in `theme.css`, blending cleanly over any surface in light and dark); with `hue` they take four perceptually
// even steps of that tint's twelve-step scale (`heatmapColors`, steps 5, 7, 8 and 11 of `hueScale`) in the page's scheme
// and the chart's tone.
// Keyboard focus enters the grid once (roving `tabIndex`) and moves with the arrow keys (mirroring in RTL), Home, End,
// PageUp and PageDown. With `onSelect` each in-range day is a button with `aria-pressed`, pressed on 24px around its 16px
// square with the days 8px apart, with a mouse as with a finger (WCAG 2.5.8); without it each day is a focusable gridcell so keyboard users can still
// inspect values. Hovering or focusing a day shows a raised tooltip card (`shadow-md`,
// no border: R4) anchored cleanly inside the figure (dismissible with Escape), and a quiet line beside the Less-to-More
// legend keeps the selected day visible (or the active day when `showTooltip` is false) without shifting layout.
// With motion on, cell fills ease on colour changes (`colour`) and the tooltip enters smoothly (`tooltip`), never at first paint.
import * as React from 'react'
import { hueScale, type HueName } from '../hues'
import { useChartLook } from '../internal/chart-scheme'
import { isWeekDay, weekStartOf, type WeekDay } from '../internal/week-start'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import type { ThemeScheme, TonePreset } from '../theme-engine'
import { useLocale, useWords } from '../words'

/** Intensity step of a `Heatmap` cell, from `0` (no activity) to `4` (peak). */
export type HeatmapLevel = 0 | 1 | 2 | 3 | 4

/** One day's entry passed to `Heatmap`. */
export type HeatmapDay = {
  /** Calendar date in ISO format (`YYYY-MM-DD`). Duplicate dates sum their values. */
  date: string
  /** Numeric value for this day (negative or non-finite values are treated as 0). */
  value: number
  /** Optional explicit intensity level (`0` to `4`). Absent: computed from `value` relative to the range maximum (or `max`). */
  level?: HeatmapLevel | undefined
  /** Optional custom value text shown in the tooltip, detail line and screen-reader label instead of `formatValue`. */
  label?: string | undefined
}

/** One laid-out in-range day cell returned by `layoutHeatmap`. */
export type HeatmapCell = {
  /** Calendar date in ISO format (`YYYY-MM-DD`). */
  readonly date: string
  /** Aggregated non-negative numeric value for this day. */
  readonly value: number
  /** Resolved intensity level (`0` to `4`). */
  readonly level: HeatmapLevel
  /** Optional custom value text from the input entry. */
  readonly label?: string | undefined
  /** Zero-based week column index. */
  readonly week: number
  /** Zero-based row index within the week (`0` to `6`, starting from `weekStart`). */
  readonly day: number
}

/** One month header spanning one or more week columns in `HeatmapGrid`. */
export type HeatmapMonthHeader = {
  /** Zero-based month index (`0` = January, `11` = December). */
  readonly month: number
  /** Full four-digit year. */
  readonly year: number
  /** First week column belonging to this month span. */
  readonly startWeek: number
  /** Number of week columns spanned by this month. */
  readonly colSpan: number
  /** Whether there is enough horizontal room to draw the month label without colliding with the next month. */
  readonly showLabel: boolean
}

/** Pure grid layout returned by `layoutHeatmap`. */
export type HeatmapGrid = {
  /** Week columns, each an array of 7 entries (`null` for days outside `[startDate, endDate]`). */
  readonly weeks: readonly (readonly (HeatmapCell | null)[])[]
  /** Month column spans summing to `weeks.length`. */
  readonly months: readonly HeatmapMonthHeader[]
  /** First in-range calendar day (`YYYY-MM-DD`), or empty when the range is invalid. */
  readonly startDate: string
  /** Last in-range calendar day (`YYYY-MM-DD`), or empty when the range is invalid. */
  readonly endDate: string
  /** Total number of in-range calendar days. */
  readonly totalDays: number
  /** Number of in-range days with `level > 0` or `value > 0`. */
  readonly activeDays: number
  /** Upper bound used to compute automatic levels (`0` when no positive values exist). */
  readonly maxValue: number
}

export type HeatmapLayoutOptions = {
  /** Calendar year (January 1 to December 31). Ignored when `from` or `to` is set. Default: current year. */
  year?: number | undefined
  /** First calendar day (`YYYY-MM-DD`) of a custom range. */
  from?: string | undefined
  /** Last calendar day (`YYYY-MM-DD`) of a custom range. */
  to?: string | undefined
  /**
   * First day of each week column, `0` Sunday … `6` Saturday. Absent in `layoutHeatmap`: Sunday. Absent in `Heatmap`: the
   * locale's (Monday in Italy, Sunday in the United States), Sunday when no locale is given, Monday where the browser
   * cannot say.
   */
  weekStart?: WeekDay | undefined
  /** Upper value corresponding to level 4 for automatic bucketing. Absent: highest positive value in range. */
  max?: number | undefined
}

export type HeatmapProps = HeatmapLayoutOptions & {
  /** Accessible name of the heatmap («Activity in 2026»). */
  'aria-label': string
  /** Daily entries in any order. Missing days within the range render at level 0. */
  data: readonly HeatmapDay[]
  /** Optional named hue from Sigrid's 18-hue scale (`hueScale`). Absent: follows the active theme's accent. */
  hue?: HueName | undefined
  /** Tone preset when `hue` is set. Absent: follows the active theme's `data-tone` (`balanced` by default). */
  tone?: TonePreset | undefined
  /** BCP 47 locale for month, weekday and date formatting. Absent: the app's (`WordsProvider locale`), else the browser's. */
  locale?: string | undefined
  /** Format a day's numeric value for the tooltip, detail line and accessible label. Absent: the number (or «No activity» for 0). */
  formatValue?: ((value: number, date: string) => string) | undefined
  /** Format a day's ISO date (`YYYY-MM-DD`). Absent: long locale date. */
  formatDate?: ((date: string) => string) | undefined
  /** Currently selected day (`YYYY-MM-DD`). */
  selected?: string | null | undefined
  /** With it each in-range day is a button; clicking or pressing it calls this with its `YYYY-MM-DD` date. */
  onSelect?: ((date: string) => void) | undefined
  /** Show the Less-to-More scale legend below the grid, its squares the size of a day. Default true. */
  showLegend?: boolean | undefined
  /** Show the floating raised tooltip on cell hover and focus. Default true. */
  showTooltip?: boolean | undefined
  /** Show weekday labels along the start edge. Default true. */
  showWeekdays?: boolean | undefined
  /** Show month labels along the top edge. Default true. */
  showMonths?: boolean | undefined
  className?: string | undefined
}

const DAY_MS = 86_400_000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
/** A known Sunday in UTC (`2023-01-01`), used to format localized weekday headers without timezone drift. */
const REF_SUNDAY_UTC = Date.UTC(2023, 0, 1)
const LEVELS: readonly HeatmapLevel[] = [0, 1, 2, 3, 4]
const TIP_EDGE_PX = 110
const TIP_TOP_CLEARANCE_PX = 56
const TIP_GAP_PX = 6

const EMPTY_GRID: HeatmapGrid = {
  weeks: [],
  months: [],
  startDate: '',
  endDate: '',
  totalDays: 0,
  activeDays: 0,
  maxValue: 0,
}

type AggregatedDay = { value: number; level?: HeatmapLevel; label?: string }
type TipState = { date: string; top: number; inlineStart: number; side: 'top' | 'bottom'; align: 'start' | 'center' | 'end' }

/**
 * Resolves the four positive intensity colours (levels 1 to 4) for a named Sigrid hue in the active scheme and tone,
 * using steps 5, 7, 8 and 11 of `hueScale` so lightness and contrast increase monotonically in both light and dark.
 */
export function heatmapColors(hue: HueName, scheme: ThemeScheme = 'light', tone: TonePreset = 'balanced'): readonly [string, string, string, string] {
  const { steps } = hueScale(hue, tone, scheme)
  return [steps[4]!, steps[6]!, steps[7]!, steps[10]!]
}

/** Parses a strict `YYYY-MM-DD` calendar date to UTC midnight ms, returning `null` for malformed or impossible dates. */
function parseIsoUtc(date: string): number | null {
  const match = ISO_DATE.exec(date)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const utc = Date.UTC(year, month - 1, day)
  const check = new Date(utc)
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null
  return utc
}

/** Formats UTC midnight ms back to `YYYY-MM-DD`. */
function formatIsoUtc(utc: number): string {
  const d = new Date(utc)
  const y = String(d.getUTCFullYear()).padStart(4, '0')
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function clampLevel(level: number): HeatmapLevel {
  if (!Number.isFinite(level) || level <= 0) return 0
  if (level >= 4) return 4
  return Math.round(level) as HeatmapLevel
}

function computeLevel(value: number, maxValue: number): HeatmapLevel {
  if (value <= 0 || maxValue <= 0) return 0
  const ratio = Math.min(1, value / maxValue)
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function resolveRange(options: HeatmapLayoutOptions): { startUtc: number; endUtc: number } | null {
  if (options.from !== undefined || options.to !== undefined) {
    const parsedFrom = options.from !== undefined ? parseIsoUtc(options.from) : null
    const parsedTo = options.to !== undefined ? parseIsoUtc(options.to) : null
    if (options.from !== undefined && parsedFrom === null) return null
    if (options.to !== undefined && parsedTo === null) return null
    const startUtc = parsedFrom !== null ? parsedFrom : parsedTo! - 364 * DAY_MS
    const endUtc = parsedTo !== null ? parsedTo : parsedFrom! + 364 * DAY_MS
    return startUtc <= endUtc ? { startUtc, endUtc } : null
  }
  const year =
    options.year !== undefined && Number.isInteger(options.year) && options.year >= 1 && options.year <= 9999
      ? options.year
      : new Date().getFullYear()
  return { startUtc: Date.UTC(year, 0, 1), endUtc: Date.UTC(year, 11, 31) }
}

function aggregateDays(data: readonly HeatmapDay[]): Map<string, AggregatedDay> {
  const byDate = new Map<string, AggregatedDay>()
  for (const item of data) {
    if (parseIsoUtc(item.date) === null) continue
    const cleanValue = Number.isFinite(item.value) && item.value > 0 ? item.value : 0
    const prev = byDate.get(item.date)
    const nextLevel = item.level !== undefined ? clampLevel(item.level) : prev?.level
    const nextLabel = item.label !== undefined ? item.label : prev?.label
    byDate.set(item.date, {
      value: (prev?.value ?? 0) + cleanValue,
      ...(nextLevel !== undefined ? { level: nextLevel } : {}),
      ...(nextLabel !== undefined ? { label: nextLabel } : {}),
    })
  }
  return byDate
}

/**
 * Builds the week columns, month headers and resolved intensity levels (0..4) for a calendar heatmap.
 * Pure UTC date arithmetic ensures identical output across time zones and daylight saving transitions.
 */
export function layoutHeatmap(data: readonly HeatmapDay[], options: HeatmapLayoutOptions = {}): HeatmapGrid {
  const range = resolveRange(options)
  if (!range) return EMPTY_GRID

  const { startUtc, endUtc } = range
  const weekStart: WeekDay = isWeekDay(options.weekStart) ? options.weekStart : 0
  const byDate = aggregateDays(data)
  const totalDays = Math.round((endUtc - startUtc) / DAY_MS) + 1
  const explicitMax = options.max !== undefined && Number.isFinite(options.max) && options.max > 0 ? options.max : null

  let maxValue = explicitMax ?? 0
  if (explicitMax === null) {
    for (let i = 0; i < totalDays; i++) {
      const entry = byDate.get(formatIsoUtc(startUtc + i * DAY_MS))
      if (entry && entry.value > maxValue) maxValue = entry.value
    }
  }

  const lead = (new Date(startUtc).getUTCDay() - weekStart + 7) % 7
  const gridStartUtc = startUtc - lead * DAY_MS
  const weekCount = Math.ceil((totalDays + lead) / 7)
  const weeks: (HeatmapCell | null)[][] = []
  const rawMonths: { month: number; year: number; startWeek: number; colSpan: number }[] = []
  let activeDays = 0

  for (let week = 0; week < weekCount; week++) {
    const col: (HeatmapCell | null)[] = []
    let firstInRangeUtc: number | null = null
    for (let day = 0; day < 7; day++) {
      const utc = gridStartUtc + (week * 7 + day) * DAY_MS
      if (utc < startUtc || utc > endUtc) {
        col.push(null)
        continue
      }
      if (firstInRangeUtc === null) firstInRangeUtc = utc
      const date = formatIsoUtc(utc)
      const entry = byDate.get(date)
      const value = entry?.value ?? 0
      const level = entry?.level !== undefined ? entry.level : computeLevel(value, maxValue)
      if (level > 0 || value > 0) activeDays += 1
      col.push({ date, value, level, ...(entry?.label !== undefined ? { label: entry.label } : {}), week, day })
    }
    weeks.push(col)

    if (firstInRangeUtc !== null) {
      const firstDate = new Date(firstInRangeUtc)
      const month = firstDate.getUTCMonth()
      const year = firstDate.getUTCFullYear()
      const prev = rawMonths[rawMonths.length - 1]
      if (prev && prev.month === month && prev.year === year) prev.colSpan += 1
      else rawMonths.push({ month, year, startWeek: week, colSpan: 1 })
    }
  }

  const months: HeatmapMonthHeader[] = rawMonths.map((item) => ({
    ...item,
    showLabel: item.colSpan >= 2 || rawMonths.length === 1,
  }))

  return { weeks, months, startDate: formatIsoUtc(startUtc), endDate: formatIsoUtc(endUtc), totalDays, activeDays, maxValue }
}

function measureTooltip(date: string, figure: HTMLElement | null, trigger: HTMLElement): TipState {
  if (!figure) return { date, top: TIP_GAP_PX, inlineStart: 0, side: 'bottom', align: 'start' }
  const figRect = figure.getBoundingClientRect()
  const cellRect = trigger.getBoundingClientRect()
  const isRtl = typeof getComputedStyle === 'function' && getComputedStyle(figure).direction === 'rtl'
  const cellStart = isRtl ? figRect.right - cellRect.right : cellRect.left - figRect.left
  const cellEnd = cellStart + cellRect.width
  const center = cellStart + cellRect.width / 2
  const side: 'top' | 'bottom' = cellRect.top - figRect.top >= TIP_TOP_CLEARANCE_PX ? 'top' : 'bottom'
  const top = side === 'top' ? cellRect.top - figRect.top - TIP_GAP_PX : cellRect.bottom - figRect.top + TIP_GAP_PX

  let align: 'start' | 'center' | 'end' = 'center'
  let inlineStart = center
  if (figRect.width > 0 && center < TIP_EDGE_PX) {
    align = 'start'
    inlineStart = Math.max(0, cellStart)
  } else if (figRect.width > 0 && figRect.width - center < TIP_EDGE_PX) {
    align = 'end'
    inlineStart = Math.min(figRect.width, cellEnd)
  }
  return { date, top, inlineStart, side, align }
}

function nextKeyboardDate(
  key: string,
  cell: HeatmapCell,
  grid: HeatmapGrid,
  startUtc: number,
  endUtc: number,
  isRtl: boolean,
): string | null {
  const currentUtc = parseIsoUtc(cell.date)
  if (currentUtc === null) return null
  const clamp = (utc: number) => formatIsoUtc(Math.max(startUtc, Math.min(endUtc, utc)))
  const weekStep = isRtl ? -7 : 7

  switch (key) {
    case 'ArrowRight':
      return clamp(currentUtc + weekStep * DAY_MS)
    case 'ArrowLeft':
      return clamp(currentUtc - weekStep * DAY_MS)
    case 'ArrowDown':
      return clamp(currentUtc + DAY_MS)
    case 'ArrowUp':
      return clamp(currentUtc - DAY_MS)
    case 'PageDown':
      return clamp(currentUtc + 28 * DAY_MS)
    case 'PageUp':
      return clamp(currentUtc - 28 * DAY_MS)
    case 'Home':
      return grid.weeks[cell.week]?.find((item): item is HeatmapCell => item !== null)?.date ?? null
    case 'End': {
      const col = grid.weeks[cell.week]
      if (!col) return null
      for (let i = col.length - 1; i >= 0; i--) if (col[i] !== null) return col[i]!.date
      return null
    }
    default:
      return null
  }
}

const CELL_BASE = cn(
  'rounded-sm ring-1 ring-ink/8 ring-inset hover:ring-2 hover:ring-ink/40',
  'data-selected:ring-2 data-selected:ring-ink data-selected:ring-offset-1 data-selected:ring-offset-paper',
  FOCUS_RING,
  'focus-visible:relative focus-visible:z-10',
)

/** A calendar heatmap showing daily intensity across weeks, with Sigrid colour steps, keyboard navigation and optional selection. */
export function Heatmap({
  'aria-label': ariaLabel,
  data,
  year,
  from,
  to,
  weekStart: ownWeekStart,
  max,
  hue,
  tone,
  locale: ownLocale,
  formatValue,
  formatDate,
  selected,
  onSelect,
  showLegend = true,
  showTooltip = true,
  showWeekdays = true,
  showMonths = true,
  className,
}: HeatmapProps) {
  const locale = useLocale(ownLocale)
  // GitHub's grid starts on Sunday: so it does where the app names no locale.
  const weekStart = ownWeekStart ?? weekStartOf(locale, 0)
  const words = useWords().chart
  const figureRef = React.useRef<HTMLElement>(null)
  const cellNodesRef = React.useRef(new Map<string, HTMLElement>())
  const { scheme, tone: activeTone } = useChartLook(figureRef, false)
  const resolvedTone = tone ?? activeTone

  // A day that is pressed is a 16px square on every pointer; one only read is 12px, 16px with a finger.
  const squareSize = onSelect ? 'size-4' : 'size-3 pointer-coarse:size-4'

  const grid = React.useMemo(
    () => layoutHeatmap(data, { year, from, to, weekStart, max }),
    [data, year, from, to, weekStart, max],
  )

  const { cellByDate, firstDate, startUtc, endUtc } = React.useMemo(() => {
    const map = new Map<string, HeatmapCell>()
    let first: string | null = null
    for (const week of grid.weeks) {
      for (const cell of week) {
        if (!cell) continue
        if (first === null) first = cell.date
        map.set(cell.date, cell)
      }
    }
    return {
      cellByDate: map,
      firstDate: first,
      startUtc: grid.startDate ? parseIsoUtc(grid.startDate) : null,
      endUtc: grid.endDate ? parseIsoUtc(grid.endDate) : null,
    }
  }, [grid])

  const formatters = React.useMemo(() => {
    const monthShort = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
    const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
    const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
    const dayLong = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    const weekdays = Array.from({ length: 7 }, (_, index) => {
      const utc = REF_SUNDAY_UTC + ((weekStart + index) % 7) * DAY_MS
      return {
        short: weekdayShort.format(utc),
        long: weekdayLong.format(utc),
        // Label Monday, Wednesday and Friday, whichever day the week starts on (rows 1, 3, 5 from a Sunday; 0, 2, 4 from a Monday).
        visible: [1, 3, 5].includes((weekStart + index) % 7),
      }
    })
    return { monthShort, dayLong, weekdays }
  }, [locale, weekStart])

  const [rovingDate, setRovingDate] = React.useState<string | null>(null)
  const [tip, setTip] = React.useState<TipState | null>(null)

  const activeRoving = rovingDate && cellByDate.has(rovingDate) ? rovingDate : selected && cellByDate.has(selected) ? selected : firstDate
  const activeTipCell = tip ? (cellByDate.get(tip.date) ?? null) : null
  const selectedCell = selected ? (cellByDate.get(selected) ?? null) : null
  const detailCell = showTooltip ? selectedCell : (activeTipCell ?? selectedCell)

  const describeDate = React.useCallback(
    (date: string) => {
      if (formatDate) return formatDate(date)
      const utc = parseIsoUtc(date)
      return utc === null ? date : formatters.dayLong.format(utc)
    },
    [formatDate, formatters.dayLong],
  )

  const describeValue = React.useCallback(
    (cell: HeatmapCell) => {
      if (cell.label !== undefined) return cell.label
      if (formatValue) return formatValue(cell.value, cell.date)
      return cell.value === 0 ? words.noActivity : String(cell.value)
    },
    [formatValue, words.noActivity],
  )

  const readCell = React.useCallback(
    (cell: HeatmapCell) => words.heatmapDay(describeDate(cell.date), describeValue(cell)),
    [describeDate, describeValue, words],
  )

  const registerCell = React.useCallback(
    (date: string) => (node: HTMLElement | null) => {
      if (node) cellNodesRef.current.set(date, node)
      else cellNodesRef.current.delete(date)
    },
    [],
  )

  const openTip = React.useCallback((date: string, trigger: HTMLElement) => {
    setTip(measureTooltip(date, figureRef.current, trigger))
  }, [])

  const handleKeyDown = React.useCallback(
    (cell: HeatmapCell, event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') {
        if (tip !== null) {
          event.preventDefault()
          setTip(null)
        }
        return
      }
      if (startUtc === null || endUtc === null) return
      const isRtl = typeof getComputedStyle === 'function' && getComputedStyle(event.currentTarget).direction === 'rtl'
      const nextDate = nextKeyboardDate(event.key, cell, grid, startUtc, endUtc, isRtl)
      if (nextDate === null || !cellByDate.has(nextDate)) return
      event.preventDefault()
      setRovingDate(nextDate)
      const target = cellNodesRef.current.get(nextDate)
      if (target) {
        target.focus({ preventScroll: false })
        openTip(nextDate, target)
      }
    },
    [cellByDate, endUtc, grid, openTip, startUtc, tip],
  )

  const hueStyle = React.useMemo<React.CSSProperties | undefined>(() => {
    if (!hue) return undefined
    const [h1, h2, h3, h4] = heatmapColors(hue, scheme, resolvedTone)
    return { '--heat-1': h1, '--heat-2': h2, '--heat-3': h3, '--heat-4': h4 } as React.CSSProperties
  }, [hue, resolvedTone, scheme])

  const showFooter = showLegend || !showTooltip || selectedCell !== null

  return (
    <figure ref={figureRef} role="figure" aria-label={ariaLabel} data-slot="heatmap" style={hueStyle} className={cn('relative m-0 w-full min-w-0', className)}>
      {grid.weeks.length === 0 ? (
        <div data-slot="heatmap-empty" className="flex h-36 w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute">{words.empty}</div>
      ) : (
        <>
          <figcaption className="sr-only">
            {ariaLabel}: {words.heatmapSummary(grid.activeDays, grid.totalDays)}
          </figcaption>

          <div
            data-slot="heatmap-scroll"
            className="w-full overflow-x-auto overscroll-x-contain p-1"
            onScroll={() => setTip(null)}
            onPointerLeave={() => setTip(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setTip(null)
            }}
          >
            {/* Days that are pressed lie 8px apart, with a mouse as with a finger, so each is pressed on 24px around it
                (below) and no day takes the press meant for the next (WCAG 2.5.8). */}
            <table role="grid" aria-label={ariaLabel} className={cn('w-max border-separate text-2xs', onSelect ? 'border-spacing-2' : 'border-spacing-0.5')}>
              {showMonths ? (
                <thead>
                  <tr role="row">
                    {showWeekdays ? <td aria-hidden="true" className="p-0" /> : null}
                    {grid.months.map((header) => {
                      const monthName = formatters.monthShort.format(Date.UTC(header.year, header.month, 1))
                      return (
                        <th
                          key={`${header.year}-${header.month}-${header.startWeek}`}
                          scope="col"
                          role="columnheader"
                          colSpan={header.colSpan}
                          className="p-0 pb-1 text-start font-normal text-ink-mute"
                        >
                          {header.showLabel ? monthName : <span className="sr-only">{monthName}</span>}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
              ) : null}

              <tbody>
                {formatters.weekdays.map((weekday, dayIndex) => (
                  <tr key={weekday.long} role="row">
                    {showWeekdays ? (
                      <th scope="row" role="rowheader" className="p-0 pe-2 text-start font-normal leading-none text-ink-mute select-none">
                        {weekday.visible ? (
                          <abbr title={weekday.long} className="no-underline">
                            {weekday.short}
                          </abbr>
                        ) : (
                          <span className="sr-only">{weekday.long}</span>
                        )}
                      </th>
                    ) : null}

                    {grid.weeks.map((week, weekIndex) => {
                      const cell = week[dayIndex]
                      if (!cell) {
                        return (
                          <td key={`pad-${weekIndex}-${dayIndex}`} aria-hidden="true" className="p-0 align-middle">
                            <span className={cn('block', squareSize)} />
                          </td>
                        )
                      }
                      const isSelected = selected === cell.date
                      const isRoving = activeRoving === cell.date
                      const cellText = readCell(cell)
                      const sharedHandlers = {
                        onPointerEnter: (event: React.PointerEvent<HTMLElement>) => openTip(cell.date, event.currentTarget),
                        onFocus: (event: React.FocusEvent<HTMLElement>) => {
                          setRovingDate(cell.date)
                          openTip(cell.date, event.currentTarget)
                        },
                        onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => handleKeyDown(cell, event),
                      }

                      if (onSelect) {
                        return (
                          <td key={cell.date} role="gridcell" className="p-0 align-middle">
                            <button
                              ref={registerCell(cell.date)}
                              type="button"
                              data-slot="heatmap-cell"
                              data-level={cell.level}
                              data-date={cell.date}
                              data-selected={isSelected ? '' : undefined}
                              tabIndex={isRoving ? 0 : -1}
                              aria-label={cellText}
                              aria-pressed={isSelected}
                              className={cn("relative block size-4 after:absolute after:-inset-1 after:content-['']", CELL_BASE)}
                              onClick={() => onSelect(cell.date)}
                              {...sharedHandlers}
                            />
                          </td>
                        )
                      }

                      return (
                        <td
                          key={cell.date}
                          ref={registerCell(cell.date)}
                          role="gridcell"
                          data-slot="heatmap-cell"
                          data-level={cell.level}
                          data-date={cell.date}
                          data-selected={isSelected ? '' : undefined}
                          tabIndex={isRoving ? 0 : -1}
                          aria-label={cellText}
                          className={cn('p-0 align-middle', CELL_BASE)}
                          {...sharedHandlers}
                        >
                          <span aria-hidden="true" className={cn('block', squareSize)} />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showTooltip && tip && activeTipCell ? (
            <div
              data-slot="heatmap-tooltip"
              data-side={tip.side}
              data-align={tip.align}
              aria-hidden="true"
              style={{ top: tip.top, insetInlineStart: tip.inlineStart }}
              className="pointer-events-none absolute z-[45] flex flex-col gap-0.5 rounded-lg bg-popover px-3 py-2 text-xs whitespace-nowrap text-ink shadow-md tabular-nums"
            >
              <span className="flex items-center gap-2 font-medium text-ink">
                <span data-slot="heatmap-swatch" data-level={activeTipCell.level} className="size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset" />
                <span>{describeValue(activeTipCell)}</span>
              </span>
              <span className="text-ink-soft">{describeDate(activeTipCell.date)}</span>
            </div>
          ) : null}

          {showFooter ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-2xs text-ink-mute">
              <p data-slot="heatmap-detail" aria-hidden="true" className="min-h-4 truncate text-ink-soft tabular-nums">
                {detailCell ? readCell(detailCell) : null}
              </p>
              {showLegend ? (
                <div data-slot="heatmap-legend" aria-hidden="true" className="ms-auto flex items-center gap-1.5 select-none">
                  <span>{words.less}</span>
                  <span className="flex items-center gap-0.5">
                    {LEVELS.map((level) => (
                      <span
                        key={level}
                        data-slot="heatmap-swatch"
                        data-level={level}
                        className={cn("block rounded-sm ring-1 ring-ink/8 ring-inset", squareSize)}
                      />
                    ))}
                  </span>
                  <span>{words.more}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </figure>
  )
}
