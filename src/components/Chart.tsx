// Statistical charts built on Recharts, behind the `./chart` entry so apps without charts load none of Recharts.
// Every chart follows DESIGN.md: series colours come from the theme's accent and 12-step `hueScale` (src/hues.ts),
// grids use `--line-subtle`, areas use flat translucent fills (no gradients), tooltips use raised surfaces with
// `shadow-md` (R4) and tabular figures (R5), legends use 8px dots (R10), and every chart and tooltip keeps animations
// off (`isAnimationActive={false}`).
import * as React from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart as RechartsLineChart,
  Pie,
  PieChart as RechartsPieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  DefaultZIndexes,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Sector,
  Tooltip,
  usePlotArea,
  XAxis,
  YAxis,
  ZIndexLayer,
  type PieSectorShapeProps,
  type RadialBarSectorProps,
} from 'recharts'
import { type HueName } from '../hues'
import { useChartLook } from '../internal/chart-scheme'
import {
  DEFAULT_CHART_HUES,
  chartHuesNearAccent,
  chartSeriesColors,
  chartSeriesStyle,
  selectEvenlySpacedItems,
  type ChartFillPattern,
  type ChartMarkerShape,
  type ChartSeriesStyle,
} from '../internal/chart-series'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import type { TonePreset } from '../theme-engine'
import { useLocale, useWords } from '../words'

export {
  DEFAULT_CHART_HUES,
  chartHuesNearAccent,
  chartSeriesColors,
  chartSeriesStyle,
  selectEvenlySpacedItems,
  type ChartFillPattern,
  type ChartMarkerShape,
  type ChartSeriesStyle,
}

/** One plotted data series of a `LineChart` or `BarChart`. */
export type ChartSeries = {
  /** Key in each row of `data`. */
  key: string
  /** Visible name in the legend and tooltip. */
  label: string
  /** Optional named hue from Sigrid's 18-hue scale (`hueScale`). Absent: series 0 uses `--color-accent-mark`, further series pick unused hues from `DEFAULT_CHART_HUES`. */
  hue?: HueName | undefined
  /** Draw a dashed line in line and area charts, for example to distinguish planned values. */
  dashed?: boolean | undefined
}

type TooltipEntry = {
  name?: string | number | undefined
  value?: string | number | readonly (string | number)[] | null | undefined
  color?: string | undefined
  dataKey?: string | number | undefined
  payload?: Record<string, unknown> | undefined
}

function useChartNumberFormat() {
  const locale = useLocale()
  return React.useMemo(() => locale ? new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format : undefined, [locale])
}

export type ChartTooltipProps = {
  active?: boolean | undefined
  payload?: readonly TooltipEntry[] | undefined
  label?: string | number | undefined
  /** Read the item name from `entry.payload.name` (used by `PieChart` and `RadialGauge`, where `dataKey` is `'value'`). */
  nameFromPayload?: boolean | undefined
  /** Series in display order, with their optional line styles and marker shapes. */
  series?: readonly (ChartSeries & { shape?: ChartMarkerShape | undefined; dash?: string | undefined; color?: string | undefined })[] | undefined
  formatLabel?: ((label: unknown) => string) | undefined
  formatValue?: ((value: number, seriesKey: string) => string) | undefined
}

/** Raised tooltip card (`shadow-md`, R4) with 8px series markers (R10) and tabular figures (R5). */
export function ChartTooltip({ active, payload, label, nameFromPayload = false, series, formatLabel, formatValue }: ChartTooltipProps) {
  const numberFormat = useChartNumberFormat()
  const plot = usePlotArea()
  if (!active || !payload || payload.length === 0) return null
  const declared = series && new Map(series.map(({ key, dashed, dash, shape, color }, index) => [key, { index, dashed: Boolean(dashed || dash), shape, color }]))
  const order = (entry: TooltipEntry) => declared?.get(String(entry.dataKey))?.index ?? payload.length + (series?.length ?? 0)
  const entries = declared ? [...payload].sort((a, b) => order(a) - order(b)) : payload
  const heading = !nameFromPayload && label !== undefined && label !== null && label !== '' ? (formatLabel ? formatLabel(label) : String(label)) : null
  return (
    <div data-slot="chart-tooltip" role="status" style={{ maxWidth: plot?.width }}
      onMouseMove={(event) => event.stopPropagation()}
      className="flex max-w-full flex-col gap-2 rounded-lg bg-popover px-3 py-2 text-xs wrap-anywhere whitespace-normal text-ink shadow-md">
      {heading ? <p className="border-b border-line pb-2 font-medium wrap-break-word text-ink">{heading}</p> : null}
      <div className="flex flex-col gap-1">
        {entries.map((entry, index) => {
          const payloadName = typeof entry.payload?.['name'] === 'string' && entry.payload['name'] ? entry.payload['name'] : undefined
          const displayName = nameFromPayload && payloadName ? payloadName : String(entry.name ?? payloadName ?? entry.dataKey ?? index)
          const key = nameFromPayload ? displayName : String(entry.dataKey ?? entry.name ?? index)
          const present = entry.value !== null && entry.value !== undefined && entry.value !== ''
          const numeric = present && !Array.isArray(entry.value) ? Number(entry.value) : NaN
          const formatted = !present ? '—' : Number.isFinite(numeric) ? formatValue?.(numeric, key) ?? numberFormat?.(numeric) ?? String(entry.value) : String(entry.value)
          const meta = declared?.get(key)
          return (
            <div key={`${key}-${index}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-baseline gap-4">
              <span className="flex min-w-0 items-center gap-2 text-ink-soft">
                <SeriesMarker color={meta?.color ?? entry.color} dashed={meta?.dashed} shape={meta?.shape} />
                <span className="wrap-break-word">{displayName}</span>
              </span>
              <span className="text-end font-medium text-ink font-numeric">{formatted}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

type LegendEntry = {
  key?: string | undefined
  value?: string | undefined
  color?: string | undefined
  dashed?: boolean | undefined
  shape?: ChartMarkerShape | undefined
  /** A reference band whose name has no room in the plot: a swatch of the band's shade. */
  band?: boolean | undefined
  /** A reference line whose name has no room in the plot: a sample of its dashed line. */
  target?: boolean | undefined
}

function SeriesMarker({ color, dashed, shape = 'circle', band = false, target = false }: { color?: string | undefined; dashed?: boolean | undefined; shape?: ChartMarkerShape | undefined; band?: boolean | undefined; target?: boolean | undefined }) {
  if (target) {
    return (
      <svg aria-hidden="true" data-marker-target="" viewBox="0 0 10 10" className="size-2.5 shrink-0">
        <line x1="0" y1="5" x2="10" y2="5" stroke="var(--color-ink-mute)" strokeWidth={1.5} strokeDasharray="2 2" />
      </svg>
    )
  }
  if (band) {
    return (
      <svg aria-hidden="true" data-marker-band="" viewBox="0 0 10 10" className="size-2.5 shrink-0">
        <rect x="0.5" y="0.5" width="9" height="9" rx="1.5" fill="var(--color-ink-mute)" fillOpacity={0.16} stroke="var(--color-ink)" strokeOpacity={0.14} strokeWidth={0.75} />
      </svg>
    )
  }
  const strokeOnly = Boolean(dashed)
  const paint = strokeOnly
    ? { fill: 'none', stroke: color, strokeWidth: 1.6, strokeDasharray: '2.2 1.2' }
    : { fill: color, stroke: 'var(--color-ink)', strokeOpacity: 0.14, strokeWidth: 0.75 }
  return (
    <svg aria-hidden="true" data-marker-shape={shape} data-marker-dashed={strokeOnly ? '' : undefined} viewBox="0 0 10 10" className="size-2.5 shrink-0">
      {shape === 'square' ? <rect x="1.5" y="1.5" width="7" height="7" rx="1.2" {...paint} /> : null}
      {shape === 'diamond' ? <polygon points="5,1 9,5 5,9 1,5" {...paint} /> : null}
      {shape === 'triangle' ? <polygon points="5,1.2 9,8.5 1,8.5" {...paint} /> : null}
      {shape === 'circle' ? <circle cx="5" cy="5" r="3.5" {...paint} /> : null}
    </svg>
  )
}

/** Scoped SVG texture patterns for bar/pie fills when monochromatic or complementary restricts distinct hues. */
function ChartPatternDefs({ prefix, entries }: { prefix: string; entries: readonly { color: string; pattern: ChartFillPattern }[] }) {
  const patterned = entries.map((entry, index) => ({ ...entry, index })).filter((entry) => entry.pattern !== 'solid')
  if (patterned.length === 0) return null
  return (
    <defs>
      {patterned.map(({ color, pattern, index }) => (
        <pattern key={index} id={`${prefix}-pat-${index}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={color} />
          {pattern === 'diagonal' ? (
            <path d="M-1,1 l2,-2 M0,6 l6,-6 M5,7 l2,-2" stroke="var(--color-paper)" strokeOpacity="0.45" strokeWidth="1.4" />
          ) : null}
          {pattern === 'dots' ? (
            <circle cx="3" cy="3" r="1.15" fill="var(--color-paper)" fillOpacity="0.5" />
          ) : null}
          {pattern === 'cross' ? (
            <path d="M0,3 L6,3 M3,0 L3,6" stroke="var(--color-paper)" strokeOpacity="0.42" strokeWidth="1.1" />
          ) : null}
        </pattern>
      ))}
    </defs>
  )
}

export type ChartLegendProps = {
  payload?: readonly LegendEntry[] | undefined
  layout?: 'horizontal' | 'vertical' | undefined
  align?: 'left' | 'center' | 'right' | undefined
  reversed?: boolean | undefined
  /** Currently isolated series/slice key. */
  selected?: string | null | undefined
  /** Toggle series/slice isolation from the legend (`aria-pressed`). */
  onSelect?: ((key: string | null) => void) | undefined
  className?: string | undefined
}

/** Legend list with 8px dots (R10), logical spacing, and optional interactive series isolation. */
export function ChartLegend({ payload, layout = 'horizontal', align = 'left', reversed = false, selected, onSelect, className }: ChartLegendProps) {
  if (!payload || payload.length === 0) return null
  const items = reversed ? [...payload].reverse() : payload
  const justify = align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'
  const hasSelection = selected !== undefined && selected !== null
  return (
    <ul
      data-slot="chart-legend"
      className={cn(
        'flex shrink-0 text-xs text-ink-soft',
        layout === 'vertical' ? 'flex-col gap-2 ps-4' : cn('flex-row flex-wrap gap-3 pt-2', justify),
        className,
      )}
    >
      {items.map((entry, index) => {
        const entryKey = entry.key
        const interactive = Boolean(onSelect && entryKey && !entry.band && !entry.target)
        const isSelected = Boolean(entryKey && selected === entryKey)
        const dimmed = hasSelection && !isSelected && !entry.band && !entry.target
        if (interactive && entryKey && onSelect) {
          return (
            <li key={`${entryKey}-${index}`} className="flex min-w-0 items-center">
              <button
                type="button"
                data-slot="chart-legend-item"
                data-selected={isSelected ? '' : undefined}
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : entryKey)}
                className={cn(
                  'inline-flex min-h-7 min-w-0 cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-xs pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:px-3',
                  FOCUS_RING,
                  isSelected
                    ? 'bg-ink/8 font-medium text-ink ring-1 ring-line ring-inset'
                    : dimmed
                      ? 'text-ink-mute hover:bg-ink/4 hover:text-ink-soft'
                      : 'text-ink-soft hover:bg-ink/4 hover:text-ink',
                )}
              >
                <span className={cn('inline-flex shrink-0', dimmed && 'opacity-45')}>
                  <SeriesMarker color={entry.color} dashed={entry.dashed} shape={entry.shape} band={entry.band} target={entry.target} />
                </span>
                <span className="wrap-break-word">{entry.value}</span>
              </button>
            </li>
          )
        }
        return (
          <li key={`${entry.value ?? ''}-${index}`} className="flex min-w-0 items-center gap-2">
            <span className={cn('inline-flex shrink-0', dimmed && 'opacity-45')}>
              <SeriesMarker color={entry.color} dashed={entry.dashed} shape={entry.shape} band={entry.band} target={entry.target} />
            </span>
            <span className={cn('wrap-break-word', isSelected ? 'font-medium text-ink' : dimmed ? 'text-ink-mute' : undefined)}>{entry.value}</span>
          </li>
        )
      })}
    </ul>
  )
}

function ChartFrame({
  figureRef,
  label,
  seriesCount,
  pointCount,
  height,
  empty,
  className,
  legend,
  center,
  beside = false,
  children,
}: {
  figureRef: React.RefObject<HTMLElement | null>
  label: string
  seriesCount: number
  pointCount: number
  height: number
  empty: boolean
  className?: string | undefined
  legend?: React.ReactNode
  center?: React.ReactNode
  /** A round plot in a wide frame: the legend stands beside it, in the room its sides leave, so the ring takes the whole height. */
  beside?: boolean | undefined
  children: React.ReactNode
}) {
  const words = useWords()
  // The ground the chart lies on, for the halo of the words written over the plot (`--chart-ground`): read again at
  // each draw, so a change of scheme or of the surface around is followed.
  React.useLayoutEffect(() => {
    const el = figureRef.current
    if (el) el.style.setProperty('--chart-ground', groundOf(el) ?? 'var(--color-paper)')
  })
  return (
    <figure ref={figureRef} aria-label={label} data-slot="chart" className={cn('@container/chart m-0 w-full min-w-0 [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:-outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring', className)}>
      {!empty ? (
        <figcaption className="sr-only">
          {label}: {words.chart.seriesSummary(seriesCount, pointCount)}
        </figcaption>
      ) : null}
      {empty ? (
        <div data-slot="chart-empty" style={{ height }} className="flex w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute">
          {words.chart.empty}
        </div>
      ) : (
        <div style={{ minHeight: height, '--chart-side': `${height}px` } as React.CSSProperties}
          className={cn('flex w-full min-w-0 flex-col', beside && '@md/chart:flex-row @md/chart:items-center @md/chart:justify-center @md/chart:gap-6 @md/chart:[&>[data-slot=chart-legend]]:min-w-0 @md/chart:[&>[data-slot=chart-legend]]:shrink @md/chart:[&>[data-slot=chart-legend]]:flex-col @md/chart:[&>[data-slot=chart-legend]]:pt-0')}>
          {/* Keep the plot usable when a narrow legend wraps onto several rows. */}
          <div className={cn('relative h-0 min-w-0 flex-1', beside && '@md/chart:size-(--chart-side) @md/chart:flex-none')} style={{ minHeight: Math.min(height, 120) }}>
            <div className="absolute inset-0">{children}</div>
            {center}
          </div>
          {legend}
        </div>
      )}
    </figure>
  )
}

/** Whether a computed background colour hides what is behind it (no alpha under 1). */
function opaque(color: string): boolean {
  if (color === '' || color === 'transparent') return false
  const alpha = /\/\s*([\d.]+%?)\s*\)$/.exec(color)?.[1] ?? /^rgba\((?:[^,]+,){3}\s*([\d.]+)\s*\)$/.exec(color)?.[1]
  if (alpha === undefined) return true
  return alpha.endsWith('%') ? parseFloat(alpha) >= 100 : parseFloat(alpha) >= 1
}

/** The colour a chart is drawn on: the background of the nearest box around it that has an opaque one. */
function groundOf(el: HTMLElement): string | null {
  const view = el.ownerDocument.defaultView
  if (!view) return null
  for (let at = el.parentElement; at; at = at.parentElement) {
    const color = view.getComputedStyle(at).backgroundColor
    if (opaque(color)) return color
  }
  return null
}

const AXIS_TICK = { fill: 'var(--color-ink-mute)', fontSize: 12 } as const
/**
 * The words over the plot (a target's name, a band's) lie above the series, outlined in the ground the chart lies on,
 * so a bar or a line under them never cuts them.
 */
const OVER_PLOT = { zIndex: DefaultZIndexes.label, halo: { stroke: 'var(--chart-ground, var(--color-paper))', strokeWidth: 4, strokeLinejoin: 'round' as const } }
/** How far a band's name is from the band's top start, as Recharts places a label inside. */
const BAND_LABEL_OFFSET = 5
const NUMERIC_AXIS_TICK = { ...AXIS_TICK, fontFamily: 'var(--font-numeric, var(--font-sans))', fontStretch: 'var(--font-numeric-stretch, normal)', fontVariantNumeric: 'tabular-nums' } as const
/** The room around the axes: half a label over the first tick, and at the end half the name of the last point. */
const CHART_MARGIN = { top: 8, right: 16, bottom: 0, left: 0 }
/** What is written over the plot (the name of a target, a point or a band) needs a line of its own above it. */
const NAMED_MARGIN = { ...CHART_MARGIN, top: 24 }
const marginOf = (...named: (readonly unknown[] | undefined)[]) => (named.some((marks) => marks?.length) ? NAMED_MARGIN : CHART_MARGIN)
/** The height of the names under the plot: one line of 12px and the gap over it (Recharts keeps 30px). */
const NAMES_HEIGHT = 22
const TOOLTIP_WRAPPER = { maxWidth: '100%', pointerEvents: 'auto' } as const

// On a tall plot the five default numeric ticks have ample room, even with extra
// ticks from rounding the domain. Skip Recharts' per-label DOM height probes.
// Keep its collision detection on compact plots and its width calculation everywhere.
function ValueAxis(props: React.ComponentProps<typeof YAxis>) {
  const plot = usePlotArea()
  const roomy = plot && plot.height >= 10 * NUMERIC_AXIS_TICK.fontSize
  return <YAxis tick={NUMERIC_AXIS_TICK} tickLine={false} axisLine={false} width="auto" interval={roomy ? 0 : 'preserveEnd'} {...props} />
}

/** A labeled goal or threshold on a line, area or bar chart's numeric axis. */
export type ChartReferenceLine = {
  value: number
  /**
   * Written over the line's start, above the series. Where the plot is too narrow for it (a phone), it is written in
   * the legend instead, beside a sample of the dashed line, so it never runs onto the ticks of an axis.
   */
  label: string
  /** In a `ComboChart` with a second value axis: read the value on that axis. Without one it is read on the first. */
  axis?: 'end' | undefined
}

/** A shaded span behind the series: a range of values (a target zone) or a stretch of the category axis (a season). */
export type ChartReferenceBand = {
  /** Where the band starts and ends: two numbers on the value axis, or two values of `xKey` with `along: 'category'`. */
  from: number | string
  to: number | string
  /**
   * Written inside the band, at its start, above the series. Where the band is too narrow for it (a stretch of a few
   * categories on a phone), it is written in the legend instead, beside a swatch of the band.
   */
  label?: string | undefined
  /** The axis the band is measured on. Default `value`; the value axis extends to include the band. */
  along?: 'value' | 'category' | undefined
  /** In a `ComboChart` with a second value axis: read a value band on that axis. Without one it is read on the first. */
  axis?: 'end' | undefined
}

const END_AXIS = 'end'

/**
 * The name of a band at the band's top start, or of a reference line over its start, above the series and outlined in
 * the ground the chart lies on. A name wider than its band, or than the plot a line crosses, is not drawn there (it
 * would run onto the ticks of an axis and its outline would hide them): it says so (`onFit`), and the chart writes it
 * in the legend instead.
 */
function BandLabel({ text, onFit, viewBox, line = false }: { text: string; onFit: (label: string, fits: boolean) => void; viewBox?: { x?: number; y?: number; width?: number } | undefined; line?: boolean | undefined }) {
  // The width of the name, measured once it is drawn: a name without room is drawn no more, and its width is kept.
  const [wide, setWide] = React.useState<{ text: string; width: number } | null>(null)
  const width = wide?.text === text ? wide.width : null
  const room = (viewBox?.width ?? 0) - BAND_LABEL_OFFSET * 2
  const measure = React.useCallback((el: SVGTextElement | null) => {
    if (!el || typeof el.getBBox !== 'function') return
    const measured = el.getBBox().width
    setWide((now) => (now?.text === text && Math.abs(now.width - measured) < 0.5 ? now : { text, width: measured }))
  }, [text])
  React.useLayoutEffect(() => {
    if (width !== null) onFit(text, width <= room)
  }, [onFit, room, text, width])
  if (viewBox?.x === undefined || viewBox.y === undefined || (width !== null && width > room)) return null
  return (
    <ZIndexLayer zIndex={DefaultZIndexes.label}>
      <text
        ref={measure}
        data-slot={line ? 'chart-line-label' : 'chart-band-label'}
        x={viewBox.x + BAND_LABEL_OFFSET}
        y={line ? viewBox.y - BAND_LABEL_OFFSET : viewBox.y + BAND_LABEL_OFFSET}
        dy={line ? undefined : '0.71em'}
        textAnchor="start"
        {...AXIS_TICK}
        {...OVER_PLOT.halo}
        paintOrder="stroke fill"
      >
        {text}
      </text>
    </ZIndexLayer>
  )
}

/**
 * The names of the reference bands and lines that have no room in the plot, said in the legend instead, and how a name
 * says so.
 */
function useTightBands(bands: readonly ChartReferenceBand[] | undefined, lines?: readonly ChartReferenceLine[] | undefined) {
  const [tight, setTight] = React.useState<ReadonlySet<string>>(() => new Set())
  const onFit = React.useCallback((label: string, fits: boolean) => {
    setTight((now) => {
      if (now.has(label) !== fits) return now
      const next = new Set(now)
      if (fits) next.delete(label)
      else next.add(label)
      return next
    })
  }, [])
  const named = bands?.flatMap(({ label }) => (label && tight.has(label) ? [label] : [])) ?? []
  const targets = lines?.flatMap(({ label, value }) => (label && Number.isFinite(value) && tight.has(label) && !named.includes(label) ? [label] : [])) ?? []
  const legend: LegendEntry[] = [...[...new Set(named)].map((value) => ({ value, band: true })), ...[...new Set(targets)].map((value) => ({ value, target: true }))]
  return { onFit, legend }
}

function referenceBands(bands: readonly ChartReferenceBand[] | undefined, horizontal = false, endAxis = false, onFit?: (label: string, fits: boolean) => void) {
  return bands?.map(({ from, to, label, along = 'value', axis }, index) => {
    const onValues = along === 'value'
    // An empty bound is no bound: `Number('')` is 0, and the band would start from zero.
    const numeric = (bound: number | string) => (typeof bound === 'number' || bound.trim() !== '') && Number.isFinite(Number(bound))
    if (onValues && !(numeric(from) && numeric(to))) return null
    const [start, end] = onValues ? [Number(from), Number(to)] : [from, to]
    // The category axis is X, unless the bars are horizontal.
    const span = onValues === horizontal ? { x1: start, x2: end } : { y1: start, y2: end }
    return (
      <ReferenceArea
        key={`${from}-${to}-${index}`}
        {...span}
        {...(endAxis && axis === 'end' ? { yAxisId: END_AXIS } : {})}
        fill="var(--color-ink-mute)"
        fillOpacity={0.08}
        stroke="none"
        ifOverflow={onValues ? 'extendDomain' : 'hidden'}
        {...(label ? { label: onFit ? { position: 'insideTopLeft' as const, content: <BandLabel text={label} onFit={onFit} /> } : { value: label, position: 'insideTopLeft' as const, ...AXIS_TICK, ...OVER_PLOT } } : {})}
      />
    )
  })
}

/** A persistent point at a category and numeric value, independent of hover. */
export type ChartReferencePoint = { category: string | number; value: number; label: string; axis?: 'end' }

function referencePoints(points: readonly ChartReferencePoint[] | undefined, horizontal = false, twoAxes = false) {
  return points?.filter(p => Number.isFinite(p.value)).map(({ category, value, label, axis }, i) => (
    <ReferenceDot key={i} x={horizontal ? value : category} y={horizontal ? category : value}
      {...(twoAxes && axis === 'end' ? { yAxisId: END_AXIS } : {})}
      r={5} fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth={2}
      label={{ value: label, position: 'top', ...AXIS_TICK, ...OVER_PLOT }} />
  ))
}

function referenceLines(lines: readonly ChartReferenceLine[] | undefined, horizontal = false, endAxis = false, onFit?: (label: string, fits: boolean) => void) {
  return lines?.filter((line) => Number.isFinite(line.value)).map(({ value, label, axis }, index) => (
    <ReferenceLine
      key={`${value}-${index}`}
      {...(endAxis && axis === 'end' ? { yAxisId: END_AXIS } : {})}
      x={horizontal ? value : undefined}
      y={horizontal ? undefined : value}
      stroke="var(--color-ink-mute)"
      strokeDasharray="4 4"
      ifOverflow="extendDomain"
      // A line across the plot has its name over its start, or in the legend where the plot is too narrow for it. A line
      // across the bars laid on their side keeps Recharts' own label.
      label={onFit && !horizontal ? { position: 'insideTopLeft' as const, content: <BandLabel text={label} onFit={onFit} line /> } : { value: label, position: 'insideTopLeft', ...AXIS_TICK, ...OVER_PLOT }}
    />
  ))
}

/** Stacking mode for cartesian charts: `true` stacks raw values, `'percent'` normalizes each category to `0%–100%`. */
export type ChartStackMode = boolean | 'percent'

function formatPercentAxis(value: number): string {
  return `${Math.round(Number(value) * 100)}%`
}

function useNumericTick(formatAxis?: (value: number) => string, formatValue?: ChartTooltipProps['formatValue'], percent = false) {
  const numberFormat = useChartNumberFormat()
  if (formatAxis) return formatAxis
  if (percent) return formatPercentAxis
  return formatValue ? (value: number) => formatValue(Number(value), '') : numberFormat
}

function legendItems(series: readonly ChartSeries[], colors: readonly string[], styles: readonly ChartSeriesStyle[], lines = false): LegendEntry[] {
  return series.map(({ key, label }, index) => ({
    key,
    value: label,
    color: colors[index],
    dashed: lines && Boolean(styles[index]?.dash),
    shape: styles[index]?.shape,
  }))
}

type CartesianBaseProps<Row extends Record<string, unknown>> = {
  /** Accessible name of the chart («Monthly revenue»). */
  'aria-label': string
  /** Flat array of data rows, one per x-axis point. */
  data: readonly Row[]
  /** Row property drawn along the category/time axis. */
  xKey: keyof Row & string
  /** Series plotted from each row. */
  series: readonly ChartSeries[]
  /** Cap the number of x-axis tick labels with `selectEvenlySpacedItems` (positive integer). */
  xTickCount?: number | undefined
  /** Format x-axis ticks and tooltip heading. */
  formatX?: ((value: unknown) => string) | undefined
  /** Format tooltip values. Also used for the numeric axis when `formatAxis` is absent, with an empty series key. */
  formatValue?: ((value: number, seriesKey: string) => string) | undefined
  /** Format numeric axis ticks independently of the tooltip. */
  formatAxis?: ((value: number) => string) | undefined
  /** Labeled thresholds on the numeric axis. The axis extends to include them. */
  referenceLines?: readonly ChartReferenceLine[] | undefined
  referencePoints?: readonly ChartReferencePoint[] | undefined
  /** Shaded spans behind the series: a range of values, or a stretch of the category axis. */
  referenceBands?: readonly ChartReferenceBand[] | undefined
  /** Tone preset for `hueScale` series colours. Absent: follows the active theme's `data-tone` (`balanced` by default). */
  tone?: TonePreset | undefined
  /** Show the legend below the chart. Default true when more than one series. */
  showLegend?: boolean | undefined
  /** Currently isolated series `key` (dims non-selected series in the plot and legend). */
  selected?: string | null | undefined
  /** Toggle series isolation from the legend or plot, passing `null` when cleared. */
  onSelect?: ((key: string | null) => void) | undefined
  /** Height in pixels, including the legend. Default 240. The chart may grow if the legend wraps. */
  height?: number | undefined
  className?: string | undefined
}

export type LineChartProps<Row extends Record<string, unknown>> = CartesianBaseProps<Row> & {
  /** Fill under the lines with a flat translucent tint (`fillOpacity: 0.12`, no gradient). Default false. */
  area?: boolean | undefined
  /** Stack areas when `area` is true (`'percent'` normalizes each point to `0%–100%`). Default false. */
  stacked?: ChartStackMode | undefined
  /** Bridge missing or null points along a line or area series. Default false. */
  connectNulls?: boolean | undefined
  /** Numeric y-axis domain: `'zero'` (default, starts at 0), `'auto'` (fits plotted values with calm padding for narrow series such as body weight), or an explicit `[min, max]` tuple. */
  yDomain?: 'zero' | 'auto' | readonly [number, number] | undefined
}

function resolveLineDomain<Row extends Record<string, unknown>>(
  data: readonly Row[],
  series: readonly ChartSeries[],
  yDomain: LineChartProps<Row>['yDomain'],
): { domain: [number, number] | undefined; showZero: boolean } {
  if (Array.isArray(yDomain)) {
    const [min, max] = yDomain
    return { domain: [min, max], showZero: min <= 0 && max >= 0 }
  }
  if (yDomain !== 'auto') return { domain: undefined, showZero: true }
  let min = Infinity
  let max = -Infinity
  for (const row of data) {
    for (const s of series) {
      const value = Number(row[s.key])
      if (Number.isFinite(value)) {
        if (value < min) min = value
        if (value > max) max = value
      }
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { domain: undefined, showZero: true }
  const span = Math.max(max - min, 1)
  const pad = Math.max(span * 0.18, 0.5)
  const step = span >= 4 ? 1 : 0.5
  const lo = Math.floor((min - pad) / step) * step
  const hi = Math.ceil((max + pad) / step) * step
  return { domain: [lo, hi], showZero: lo <= 0 && hi >= 0 }
}

/** A responsive line (or flat-filled area) chart with theme-driven colours, subtle horizontal grid and raised tooltip. */
export function LineChart<Row extends Record<string, unknown>>({
  'aria-label': ariaLabel,
  data,
  xKey,
  series,
  xTickCount,
  formatX,
  formatAxis,
  formatValue,
  referenceLines: targets,
  referencePoints: points,
  referenceBands: bands,
  tone,
  area = false,
  stacked = false,
  connectNulls = false,
  yDomain = 'zero',
  showLegend,
  selected,
  onSelect,
  height = 240,
  className,
}: LineChartProps<Row>) {
  const figureRef = React.useRef<HTMLElement>(null)
  const { scheme, harmony, tone: activeTone, accent, harmonyPalette } = useChartLook(figureRef)
  const colors = chartSeriesColors(series, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = series.map((s, index) => chartSeriesStyle(s, index, series.length, harmony))
  const isStacked = Boolean(stacked)
  const isPercent = area && stacked === 'percent'
  const tickFormatter = useNumericTick(formatAxis, formatValue, isPercent)
  const legendOn = showLegend ?? series.length > 1
  const ticks = xTickCount !== undefined && xTickCount > 0 && data.length > xTickCount ? selectEvenlySpacedItems(data, xTickCount).map((row) => row[xKey] as string | number) : undefined
  const resolvedDomain = resolveLineDomain(data, series, yDomain)
  const yBounds: [number, number] | undefined = isPercent ? [0, 1] : resolvedDomain.domain
  const showZero = isPercent ? true : resolvedDomain.showZero
  const Plot = area ? AreaChart : RechartsLineChart
  const banded = useTightBands(bands, targets)
  const hasSelection = selected !== undefined && selected !== null

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={series.length} pointCount={data.length} height={height} empty={data.length === 0 || series.length === 0} className={className}
      legend={(legendOn || banded.legend.length > 0) && <ChartLegend selected={selected} onSelect={onSelect} payload={[...(legendOn ? legendItems(series, colors, styles, true) : []), ...banded.legend]} />}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
        <Plot title={ariaLabel} aria-label={ariaLabel} data={data as Row[]} margin={marginOf(targets, points, bands)} stackOffset={isPercent ? 'expand' : undefined}>
          <CartesianGrid vertical={false} stroke="var(--line-subtle)" />
          <XAxis height={NAMES_HEIGHT} dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX} />
          <ValueAxis domain={yBounds} tickFormatter={tickFormatter} />
          {referenceBands(bands, false, false, banded.onFit)}
          {showZero ? <ReferenceLine y={0} stroke="var(--color-line)" /> : null}
          {referenceLines(targets, false, false, banded.onFit)}
          <Tooltip isAnimationActive={false} wrapperStyle={TOOLTIP_WRAPPER} cursor={{ stroke: 'var(--color-ink-mute)', strokeDasharray: '2 4' }} content={<ChartTooltip series={series.map((s, index) => ({ ...s, dash: styles[index]?.dash, shape: styles[index]?.shape, color: colors[index] }))} formatLabel={formatX} formatValue={formatValue} />} />
          {series.map((s, index) => {
            const color = colors[index]!
            const strokeDasharray = styles[index]?.dash
            const dimmed = hasSelection && selected !== s.key
            const style = {
              type: 'monotone', dataKey: s.key, name: s.label, stroke: color, strokeWidth: 2,
              strokeOpacity: dimmed ? 0.25 : 1,
              strokeDasharray,
              connectNulls,
              dot: !area && data.length === 1 ? { r: 3, fill: color } : false,
              activeDot: {
                r: 4,
                fill: 'var(--color-raised)',
                stroke: color,
                strokeWidth: 2,
                ...(onSelect
                  ? {
                      className: 'cursor-pointer',
                      onClick: () => onSelect(selected === s.key ? null : s.key),
                    }
                  : {}),
              },
              isAnimationActive: false,
              className: onSelect ? 'cursor-pointer' : undefined,
              onClick: onSelect ? () => onSelect(selected === s.key ? null : s.key) : undefined,
            } as const
            return area
              ? <Area key={s.key} {...style} stackId={isStacked ? 'stack' : undefined} fill={color} fillOpacity={dimmed ? 0.04 : 0.12} />
              : <Line key={s.key} {...style} />
          })}
          {referencePoints(points)}
        </Plot>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

export type BarChartProps<Row extends Record<string, unknown>> = CartesianBaseProps<Row> & {
  /** Stack series bars on top of one another (`'percent'` normalizes each category to `0%–100%`). Default false. */
  stacked?: ChartStackMode | undefined
  /** Horizontal bars (`layout="vertical"` in Recharts). Default false. */
  horizontal?: boolean | undefined
  /** Draw background grid lines along the value axis. Defaults to `false` under `charts: 'minimal'`, `true` otherwise. */
  showGrid?: boolean | undefined
  /** Show numeric tick labels along the value axis. Defaults to `false` under `charts: 'minimal'`, `true` otherwise. */
  showValueAxis?: boolean | undefined
}

/** A responsive vertical or horizontal bar chart styled with Sigrid's theme tokens and 12-step hues. */
export function BarChart<Row extends Record<string, unknown>>({
  'aria-label': ariaLabel,
  data,
  xKey,
  series,
  xTickCount,
  formatX,
  formatAxis,
  formatValue,
  referenceLines: targets,
  referencePoints: points,
  referenceBands: bands,
  tone,
  stacked = false,
  horizontal = false,
  showGrid,
  showValueAxis,
  showLegend,
  selected,
  onSelect,
  height = 240,
  className,
}: BarChartProps<Row>) {
  const figureRef = React.useRef<HTMLElement>(null)
  const patternPrefix = React.useId().replace(/:/g, '')
  const { scheme, harmony, tone: activeTone, charts, accent, harmonyPalette } = useChartLook(figureRef)
  const minimal = charts === 'minimal'
  const gridOn = showGrid ?? !minimal
  const valueAxisOn = showValueAxis ?? !minimal
  const colors = chartSeriesColors(series, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = series.map((s, index) => chartSeriesStyle(s, index, series.length, harmony))
  const isStacked = Boolean(stacked)
  const isPercent = stacked === 'percent'
  const tickFormatter = useNumericTick(formatAxis, formatValue, isPercent)
  const legendOn = showLegend ?? series.length > 1
  const ticks = !horizontal && xTickCount !== undefined && xTickCount > 0 && data.length > xTickCount ? selectEvenlySpacedItems(data, xTickCount).map((row) => row[xKey] as string | number) : undefined
  const rows = data as Row[]
  const margin = !valueAxisOn && !horizontal ? { top: 8, right: 2, left: 2, bottom: 0 } : marginOf(targets, points, bands)
  const banded = useTightBands(bands, targets)
  const hasSelection = selected !== undefined && selected !== null
  const percentDomain: [number, number] | undefined = isPercent ? [0, 1] : undefined

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={series.length} pointCount={data.length} height={height} empty={data.length === 0 || series.length === 0} className={className}
      legend={(legendOn || banded.legend.length > 0) && <ChartLegend selected={selected} onSelect={onSelect} payload={[...(legendOn ? legendItems(series, colors, styles) : []), ...banded.legend]} />}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
        <RechartsBarChart title={ariaLabel} aria-label={ariaLabel} data={rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={margin} stackOffset={isPercent ? 'expand' : isStacked ? 'sign' : undefined}>
          <ChartPatternDefs prefix={patternPrefix} entries={styles.map((st, index) => ({ color: colors[index]!, pattern: st.pattern }))} />
          {minimal ? (
            <defs>
              <linearGradient id={`${patternPrefix}-data-grad`} x1="0" y1="0" x2={horizontal ? '1' : '0'} y2={horizontal ? '0' : '1'}>
                <stop offset="0%" stopColor="var(--data-gradient-end, var(--color-accent-mark))" />
                <stop offset="100%" stopColor="var(--data-gradient-start, var(--color-accent-mark))" />
              </linearGradient>
            </defs>
          ) : null}
          {gridOn ? <CartesianGrid vertical={horizontal} horizontal={!horizontal} stroke="var(--line-subtle)" /> : null}
          {horizontal ? (
            <>
              <XAxis height={NAMES_HEIGHT} type="number" domain={percentDomain} hide={!valueAxisOn} tick={NUMERIC_AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={tickFormatter} />
              <YAxis type="category" dataKey={xKey as string} tick={AXIS_TICK} tickLine={false} axisLine={false} width="auto" tickFormatter={formatX} />
            </>
          ) : (
            <>
              <XAxis height={NAMES_HEIGHT} dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX} />
              <ValueAxis domain={percentDomain} hide={!valueAxisOn} width={valueAxisOn ? 'auto' : 0} tickFormatter={tickFormatter} />
            </>
          )}
          {referenceBands(bands, horizontal, false, banded.onFit)}
          {gridOn ? <ReferenceLine x={horizontal ? 0 : undefined} y={horizontal ? undefined : 0} stroke="var(--color-line)" /> : null}
          {referenceLines(targets, horizontal, false, banded.onFit)}
          <Tooltip isAnimationActive={false} wrapperStyle={TOOLTIP_WRAPPER} content={<ChartTooltip series={series.map(({ key, label }, index) => ({ key, label, shape: styles[index]?.shape, color: colors[index] }))} formatLabel={formatX} formatValue={formatValue} />} cursor={{ fill: 'var(--line-subtle)' }} />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stackId={isStacked ? 'stack' : undefined}
              fill={
                styles[i]?.pattern && styles[i]!.pattern !== 'solid'
                  ? `url(#${patternPrefix}-pat-${i})`
                  : minimal && i === 0 && !s.hue
                    ? `url(#${patternPrefix}-data-grad)`
                    : colors[i]!
              }
              fillOpacity={hasSelection && selected !== s.key ? 0.24 : 1}
              radius={isStacked || minimal ? 0 : 4}
              maxBarSize={48}
              isAnimationActive={false}
              className={onSelect ? 'cursor-pointer' : undefined}
              onClick={onSelect ? () => onSelect(selected === s.key ? null : s.key) : undefined}
            />
          ))}
          {referencePoints(points, horizontal)}
        </RechartsBarChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

/** One series of a `ComboChart`: a `ChartSeries` with how it is drawn and the value axis it is read on. */
export type ChartComboSeries = ChartSeries & {
  /** Bars, a line, or a line with a flat translucent fill under it. Default `bar`. */
  as?: 'bar' | 'line' | 'area' | undefined
  /** `end`: read on a second value axis, on the right of the plot, for a measure in another unit (nights beside euros). */
  axis?: 'end' | undefined
}

export type ComboChartProps<Row extends Record<string, unknown>> = Omit<CartesianBaseProps<Row>, 'series'> & {
  /** Series plotted from each row, each as bars, a line or an area. */
  series: readonly ChartComboSeries[]
  /** Stack the bars read on the same axis on top of one another (`'percent'` normalizes primary-axis bars to `0%–100%`). Default false. */
  stacked?: ChartStackMode | undefined
  /** Bridge missing or null points along line and area series. Default false. */
  connectNulls?: boolean | undefined
  /** Format the ticks of the second value axis. Absent: `formatValue` with the key of its first series. */
  formatEndAxis?: ((value: number) => string) | undefined
}

/**
 * Bars and lines in the same plot, for two measures over the same categories (revenue as bars, occupancy as a line).
 * A series with `axis: 'end'` is read on a second value axis on the right of the plot, so a measure in another unit
 * keeps its own scale (and its own zero line, when the two zeros are not at the same height). `formatValue` receives the series key, to format each unit in the tooltip.
 */
export function ComboChart<Row extends Record<string, unknown>>({
  'aria-label': ariaLabel,
  data,
  xKey,
  series,
  xTickCount,
  formatX,
  formatAxis,
  formatEndAxis,
  formatValue,
  referenceLines: targets,
  referencePoints: points,
  referenceBands: bands,
  tone,
  stacked = false,
  connectNulls = false,
  showLegend,
  selected,
  onSelect,
  height = 240,
  className,
}: ComboChartProps<Row>) {
  const figureRef = React.useRef<HTMLElement>(null)
  const patternPrefix = React.useId().replace(/:/g, '')
  const { scheme, harmony, tone: activeTone, charts, accent, harmonyPalette } = useChartLook(figureRef)
  const minimal = charts === 'minimal'
  const numberFormat = useChartNumberFormat()
  const colors = chartSeriesColors(series, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = series.map((s, index) => chartSeriesStyle(s, index, series.length, harmony))
  const isStacked = Boolean(stacked)
  const isPercent = stacked === 'percent'
  const tickFormatter = useNumericTick(formatAxis, formatValue, isPercent)
  // The second axis is drawn only when the two axes each have a series: alone, a series is read on the first.
  const firstEnd = series.find((s) => s.axis === 'end')
  const twoAxes = firstEnd !== undefined && series.some((s) => s.axis !== 'end')
  const endTickFormatter = formatEndAxis ?? (formatValue && firstEnd ? (value: number) => formatValue(Number(value), firstEnd.key) : numberFormat)
  const legendOn = showLegend ?? series.length > 1
  const ticks = xTickCount !== undefined && xTickCount > 0 && data.length > xTickCount ? selectEvenlySpacedItems(data, xTickCount).map((row) => row[xKey] as string | number) : undefined
  const hasBars = series.some((s) => (s.as ?? 'bar') === 'bar')
  const drawn = series.map((s, index) => ({ s, index, color: colors[index]!, seriesStyle: styles[index]!, kind: s.as ?? 'bar', axisId: twoAxes && s.axis === 'end' ? { yAxisId: END_AXIS } : {} }))
  // Areas lie under the bars and the lines over them, whatever the order of `series` (which the legend keeps).
  const layers = [...drawn.filter((d) => d.kind === 'area'), ...drawn.filter((d) => d.kind === 'bar'), ...drawn.filter((d) => d.kind === 'line')]
  const banded = useTightBands(bands, targets)
  const seriesLegend: LegendEntry[] = legendOn ? series.map(({ key, label, as }, index) => ({ key, value: label, color: colors[index], dashed: Boolean(styles[index]?.dash) && as !== undefined && as !== 'bar', shape: styles[index]?.shape })) : []
  const hasSelection = selected !== undefined && selected !== null

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={series.length} pointCount={data.length} height={height} empty={data.length === 0 || series.length === 0} className={className}
      legend={(legendOn || banded.legend.length > 0) && <ChartLegend selected={selected} onSelect={onSelect} payload={[...seriesLegend, ...banded.legend]} />}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height }}>
        <ComposedChart title={ariaLabel} aria-label={ariaLabel} data={data as Row[]} margin={marginOf(targets, points, bands)} stackOffset={isPercent ? 'expand' : isStacked ? 'sign' : undefined}>
          <ChartPatternDefs prefix={patternPrefix} entries={styles.map((st, index) => ({ color: colors[index]!, pattern: (series[index]?.as ?? 'bar') === 'bar' ? st.pattern : 'solid' }))} />
          <CartesianGrid vertical={false} stroke="var(--line-subtle)" />
          <XAxis height={NAMES_HEIGHT} dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX} {...(hasBars ? { scale: 'band' as const } : {})} />
          <ValueAxis domain={isPercent ? [0, 1] : undefined} tickFormatter={tickFormatter} />
          {twoAxes ? <ValueAxis yAxisId={END_AXIS} orientation="right" tickFormatter={endTickFormatter} /> : null}
          {referenceBands(bands, false, twoAxes, banded.onFit)}
          <ReferenceLine y={0} stroke="var(--color-line)" />
          {twoAxes ? <ReferenceLine yAxisId={END_AXIS} y={0} stroke="var(--color-line)" /> : null}
          {referenceLines(targets, false, twoAxes, banded.onFit)}
          <Tooltip isAnimationActive={false} wrapperStyle={TOOLTIP_WRAPPER} cursor={hasBars ? { fill: 'var(--line-subtle)' } : { stroke: 'var(--color-ink-mute)', strokeDasharray: '2 4' }}
            content={<ChartTooltip series={series.map(({ key, label, as }, index) => ({ key, label, dash: as !== undefined && as !== 'bar' ? styles[index]?.dash : undefined, shape: styles[index]?.shape, color: colors[index] }))} formatLabel={formatX} formatValue={formatValue} />} />
          {layers.map(({ s, index, color, seriesStyle, kind, axisId }) => {
            const dimmed = hasSelection && selected !== s.key
            if (kind === 'bar') {
              const barFill = seriesStyle.pattern !== 'solid' ? `url(#${patternPrefix}-pat-${index})` : color
              return (
                <Bar
                  key={s.key}
                  {...axisId}
                  dataKey={s.key}
                  name={s.label}
                  stackId={isStacked ? `stack-${s.axis === 'end' && twoAxes ? 'end' : 'start'}` : undefined}
                  fill={barFill}
                  fillOpacity={dimmed ? 0.24 : 1}
                  radius={isStacked || minimal ? 0 : 4}
                  maxBarSize={48}
                  isAnimationActive={false}
                  className={onSelect ? 'cursor-pointer' : undefined}
                  onClick={onSelect ? () => onSelect(selected === s.key ? null : s.key) : undefined}
                />
              )
            }
            const style = {
              type: 'monotone', dataKey: s.key, name: s.label, stroke: color, strokeWidth: 2,
              strokeOpacity: dimmed ? 0.25 : 1,
              strokeDasharray: seriesStyle.dash,
              connectNulls,
              dot: data.length === 1 ? { r: 3, fill: color } : false,
              activeDot: {
                r: 4,
                fill: 'var(--color-raised)',
                stroke: color,
                strokeWidth: 2,
                ...(onSelect
                  ? {
                      className: 'cursor-pointer',
                      onClick: () => onSelect(selected === s.key ? null : s.key),
                    }
                  : {}),
              },
              isAnimationActive: false,
              className: onSelect ? 'cursor-pointer' : undefined,
              onClick: onSelect ? () => onSelect(selected === s.key ? null : s.key) : undefined,
            } as const
            return kind === 'area'
              ? <Area key={s.key} {...axisId} {...style} fill={color} fillOpacity={dimmed ? 0.04 : 0.12} />
              : <Line key={s.key} {...axisId} {...style} />
          })}
          {referencePoints(points, false, twoAxes)}
        </ComposedChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

/** One slice of a `PieChart`. */
export type PieSlice = {
  name: string
  value: number
  hue?: HueName | undefined
}

export type PieChartProps = {
  'aria-label': string
  data: readonly PieSlice[]
  /** Render as a ring with an open centre. Default true. */
  donut?: boolean | undefined
  /** Primary figure drawn in the centre of a donut. */
  centerValue?: string | number | undefined
  /**
   * Supporting label drawn in the centre of a donut, under `centerValue`. The two take the largest size that fits in the
   * hole; where even the smallest does not, the figure stays in the hole and the label is written under the ring.
   */
  centerLabel?: string | undefined
  formatValue?: ((value: number, name: string) => string) | undefined
  tone?: TonePreset | undefined
  showLegend?: boolean | undefined
  /** Currently isolated slice `name` (dims non-selected slices and marks the active legend button). */
  selected?: string | null | undefined
  /** Toggle slice isolation from the ring or legend, passing `null` when cleared. */
  onSelect?: ((name: string | null) => void) | undefined
  height?: number | undefined
  className?: string | undefined
}

/**
 * The sizes the figure in the middle of a ring takes, largest first: the first whose words fit in the hole is drawn. At
 * the last, the figure is alone in the hole and its label is written under the ring (`CenterLabelUnder`).
 */
const CENTER_STEPS = [
  { value: 'text-xl', label: 'text-xs' },
  { value: 'text-lg', label: 'text-xs' },
  { value: 'text-base', label: 'text-xs' },
  { value: 'text-sm', label: 'text-xs' },
  { value: 'text-sm', label: 'text-2xs' },
  { value: 'text-sm', label: null },
] as const
/** The margin Recharts keeps around a polar chart, and the room kept between the words and the ring. */
const POLAR_MARGIN = 5
const CENTER_GAP = 2

/**
 * Whether the lines of `words` (centred in the hole) lie inside a circle of `radius`: each line's ends, at the height
 * of its letters (its box less the leading), within the circle.
 */
function linesFit(words: HTMLElement, radius: number): boolean {
  const middle = words.offsetHeight / 2
  return Array.from(words.children, (line) => line as HTMLElement).every((line) => {
    const size = parseFloat(getComputedStyle(line).fontSize) || line.offsetHeight
    const leading = Math.max(0, (line.offsetHeight - size) / 2)
    const top = line.offsetTop + leading - middle
    const bottom = line.offsetTop + line.offsetHeight - leading - middle
    return (line.offsetWidth / 2) ** 2 + Math.max(Math.abs(top), Math.abs(bottom)) ** 2 <= radius ** 2
  })
}

/**
 * The figure and its label in the hole of a ring whose inner radius is `hole` (a share of the largest radius): as large
 * as fits inside the hole, measured at each size of the chart. Where even the smallest does not fit with its label,
 * the label leaves the hole and `onCrowded` says so, for the chart to write it under the ring.
 */
function ChartCenter({ value, label, hole, onCrowded, under }: { value?: string | number | undefined; label?: string | undefined; hole: number; onCrowded: (crowded: boolean) => void; under: React.RefObject<HTMLElement | null> }) {
  const numberFormat = useChartNumberFormat()
  const box = React.useRef<HTMLDivElement>(null)
  const words = React.useRef<HTMLDivElement>(null)
  // The size of the plot (the shorter side) as it is with the label in the hole, and the step the words are drawn at
  // for it and for these words: a new size or new words start again from the largest. With the label under the ring
  // (`under`), the plot is shorter by the label's line, counted back in, so the words go back into the hole only once
  // they fit there.
  const said = `${String(value)}\n${String(label)}`
  const [fit, setFit] = React.useState({ side: 0, step: 0, said })
  React.useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const side = Math.min(el.clientWidth, el.clientHeight + (under.current?.offsetHeight ?? 0))
      setFit((now) => (now.side === side ? now : { side, step: 0, said: now.said }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [under])
  const at = fit.said === said ? fit.step : 0
  React.useLayoutEffect(() => {
    const el = words.current
    if (!el || fit.side === 0 || at >= CENTER_STEPS.length - 1) return
    const radius = (hole * (fit.side - POLAR_MARGIN * 2)) / 2 - CENTER_GAP
    if (!linesFit(el, radius)) setFit((now) => (now.side === fit.side ? { side: now.side, step: at + 1, said } : now))
  }, [at, fit.side, hole, said])
  const step = CENTER_STEPS[at]!
  const crowded = !step.label && value !== undefined && label !== undefined
  React.useLayoutEffect(() => onCrowded(crowded), [crowded, onCrowded])
  if (value === undefined && label === undefined) return null
  return (
    <div ref={box} data-slot="chart-center" className="pointer-events-none absolute inset-0 flex items-center justify-center text-center">
      {/* Positioned, so the lines are measured from it (`linesFit`). */}
      <div ref={words} className="relative flex flex-col items-center">
        {value !== undefined ? <span className={cn('font-semibold whitespace-nowrap text-ink font-numeric', step.value)}>{typeof value === 'number' && numberFormat ? numberFormat(value) : value}</span> : null}
        {label !== undefined && (step.label || value === undefined) ? <span className={cn('text-ink-mute', step.label ?? 'text-xs')}>{label}</span> : null}
      </div>
    </div>
  )
}

/** The label of a ring's figure, under the ring, where the hole has no room for it beside the figure. */
function CenterLabelUnder({ label, ref }: { label: string; ref: React.Ref<HTMLParagraphElement> }) {
  return <p ref={ref} data-slot="chart-center-label" className="m-0 pt-2 text-center text-xs text-ink-mute">{label}</p>
}

/** The inner radius of a donut and of the rings of a gauge, as a share of the largest radius: the room of the centre. */
const PIE_HOLE = 0.68
const GAUGE_HOLE = 0.54
/** The outer radius of a gauge's rings. Each ring takes its share of the room between, less a tenth of it on each side (Recharts' gap between bars). */
const GAUGE_OUTER = 0.98
/** With the open scale the rings stay inside its marks. */
const ARC_OUTER = 0.88
/** The outer radius of a pie: the outline of the slice under inspection still fits in the plot. */
const PIE_OUTER = 0.98

/** An outline separates the point under inspection from its neighbours, including with forced colours. */
function inspectionSector(props: PieSectorShapeProps | RadialBarSectorProps) {
  return <Sector {...props} stroke={props.isActive ? 'var(--color-ink)' : 'none'} />
}

/** A pie or donut chart with `hueScale` slice colours, raised tooltip and R10 dot legend. */
export function PieChart({ 'aria-label': ariaLabel, data, donut = true, centerValue, centerLabel, formatValue, tone, showLegend = true, selected, onSelect, height = 240, className }: PieChartProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const patternPrefix = React.useId().replace(/:/g, '')
  const { scheme, harmony, tone: activeTone, accent, harmonyPalette } = useChartLook(figureRef)
  const colors = chartSeriesColors(data, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = data.map((_, index) => chartSeriesStyle({}, index, data.length, harmony))
  const slices = data.map((item, index) => ({
    ...item,
    color: colors[index]!,
    fill: styles[index]?.pattern && styles[index]!.pattern !== 'solid' ? `url(#${patternPrefix}-pat-${index})` : colors[index]!,
    shape: styles[index]?.shape,
  }))

  const [crowded, setCrowded] = React.useState(false)
  const under = donut && crowded && centerLabel !== undefined
  const underRef = React.useRef<HTMLParagraphElement>(null)
  const hasSelection = selected !== undefined && selected !== null

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={1} pointCount={data.length} height={height} empty={data.length === 0} className={className} beside={!under}
      legend={(showLegend || under) && (
        <>
          {under ? <CenterLabelUnder ref={underRef} label={centerLabel} /> : null}
          {showLegend ? <ChartLegend align="center" selected={selected} onSelect={onSelect} payload={slices.map(({ name, color, shape }) => ({ key: name, value: name, color, shape }))} /> : null}
        </>
      )}
      center={donut && <ChartCenter value={centerValue} label={centerLabel} hole={PIE_HOLE} onCrowded={setCrowded} under={underRef} />}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height }}>
        <RechartsPieChart title={ariaLabel} aria-label={ariaLabel}>
          <ChartPatternDefs prefix={patternPrefix} entries={styles.map((st, index) => ({ color: colors[index]!, pattern: st.pattern }))} />
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius={donut ? `${Math.round(PIE_HOLE * 100)}%` : 0}
            outerRadius={`${Math.round(PIE_OUTER * 100)}%`}
            paddingAngle={donut ? 2 : 0}
            stroke="none"
            rootTabIndex={-1}
            shape={inspectionSector}
            isAnimationActive={false}
            className={onSelect ? 'cursor-pointer' : undefined}
            onClick={
              onSelect
                ? (_data, index) => {
                    const target = slices[index]?.name
                    if (target) onSelect(selected === target ? null : target)
                  }
                : undefined
            }
          >
            {slices.map((slice, index) => {
              const isSelected = selected === slice.name
              const dimmed = hasSelection && !isSelected
              return (
                <Cell
                  key={`${slice.name}-${index}`}
                  fill={slice.fill}
                  fillOpacity={dimmed ? 0.25 : 1}
                  stroke={isSelected ? 'var(--color-ink)' : 'none'}
                  strokeWidth={isSelected ? 2 : 0}
                />
              )
            })}
          </Pie>
          <Tooltip isAnimationActive={false} wrapperStyle={TOOLTIP_WRAPPER} content={<ChartTooltip nameFromPayload series={slices.map(({ name, color, shape }) => ({ key: name, label: name, color, shape }))} formatValue={formatValue} />} />
        </RechartsPieChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

/** One concentric ring of a `RadialGauge`. */
export type RadialGaugeItem = {
  name: string
  value: number
  hue?: HueName | undefined
}

export type RadialGaugeProps = {
  'aria-label': string
  data: readonly RadialGaugeItem[]
  /** Open a 270° graduated scale. The needle reads the first series. */
  arc?: boolean
  needle?: boolean
  /** Upper bound of the radial scale (must be positive). Default 100. */
  max?: number | undefined
  /** Primary figure drawn in the middle of the rings. */
  centerValue?: string | number | undefined
  /**
   * Supporting label under `centerValue`. The two take the largest size that fits in the middle of the rings; where even
   * the smallest does not, the figure stays there and the label is written under the rings.
   */
  centerLabel?: string | undefined
  formatValue?: ((value: number, name: string) => string) | undefined
  tone?: TonePreset | undefined
  showLegend?: boolean | undefined
  height?: number | undefined
  className?: string | undefined
}

/** Concentric activity gauge rings on a shared scale (`0..max`), with optional centre KPI and R10 dot legend. */
export function RadialGauge({
  'aria-label': ariaLabel,
  data,
  max = 100,
  arc = false,
  needle = false,
  centerValue,
  centerLabel,
  formatValue,
  tone,
  showLegend = true,
  height = 240,
  className,
}: RadialGaugeProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const { scheme, harmony, tone: activeTone, accent, harmonyPalette } = useChartLook(figureRef)
  const colors = chartSeriesColors(data, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = data.map((_, index) => chartSeriesStyle({}, index, data.length, harmony))
  const top = Number.isFinite(max) && max > 0 ? max : 100
  const items = data.map((item, index) => ({ ...item, fill: colors[index]!, shape: styles[index]?.shape }))
  const [crowded, setCrowded] = React.useState(false)
  const under = crowded && centerLabel !== undefined
  const underRef = React.useRef<HTMLParagraphElement>(null)
  const outer = arc ? ARC_OUTER : GAUGE_OUTER

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={data.length} pointCount={data.length} height={height} empty={data.length === 0} className={className} beside={!under}
      legend={(showLegend || under) && (
        <>
          {under ? <CenterLabelUnder ref={underRef} label={centerLabel} /> : null}
          {showLegend ? <ChartLegend align="center" payload={items.map(({ name, fill, shape }) => ({ value: name, color: fill, shape }))} /> : null}
        </>
      )}
      center={<>
        {arc && <svg aria-hidden="true" data-slot="gauge-scale" viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full">
          {Array.from({ length: 31 }, (_, i) => <path key={i} transform={`rotate(${i * 9 - 135} 50 50)`}
            d={i % 5 ? 'M50 1v1' : 'M50 1v3'} className="stroke-ink-mute" strokeWidth=".6" />)}
          {needle && <path transform={`rotate(${270 * Math.min(1, Math.max(0, (items[0]?.value ?? 0) / top)) - 135} 50 50)`}
            d="M50 4 52 16H48Z" className="fill-ink stroke-paper" strokeWidth=".6" />}
        </svg>}
        <ChartCenter value={centerValue} label={centerLabel} hole={GAUGE_HOLE + (outer - GAUGE_HOLE) / Math.max(1, data.length) / 10} onCrowded={setCrowded} under={underRef} /></>}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 280, height }}>
        <RadialBarChart title={ariaLabel} aria-label={ariaLabel} data={items} innerRadius={`${Math.round(GAUGE_HOLE * 100)}%`} outerRadius={`${Math.round(outer * 100)}%`} startAngle={arc ? 225 : 90} endAngle={arc ? -45 : -270}>
          <PolarAngleAxis type="number" domain={[0, top]} tick={false} />
          <RadialBar dataKey="value" cornerRadius={6} background={{ fill: 'var(--line-subtle)' }} shape={inspectionSector} isAnimationActive={false} />
          <Tooltip isAnimationActive={false} wrapperStyle={TOOLTIP_WRAPPER} content={<ChartTooltip nameFromPayload series={items.map(({ name, fill, shape }) => ({ key: name, label: name, color: fill, shape }))} formatValue={formatValue} />} />
        </RadialBarChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}
