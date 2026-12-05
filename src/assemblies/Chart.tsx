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
  Legend,
  Line,
  LineChart as RechartsLineChart,
  Pie,
  PieChart as RechartsPieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { hueColor, hueScale, type HueName } from '../hues'
import { useChartAccent, useChartScheme } from '../internal/chart-scheme'
import { cn } from '../lib/utils'
import type { ThemeScheme, TonePreset } from '../theme-engine'
import { useWords } from '../words'

/** Default series hue order when a series omits `hue` (beyond series 0, which follows `--color-accent-mark`). */
export const DEFAULT_CHART_HUES: readonly HueName[] = ['blue', 'teal', 'amber', 'violet', 'coral', 'emerald', 'indigo', 'magenta']

/** One plotted data series of a `LineChart` or `BarChart`. */
export type ChartSeries = {
  /** Key in each row of `data`. */
  key: string
  /** Visible name in the legend and tooltip. */
  label: string
  /** Optional named hue from Sigrid's 18-hue scale (`hueScale`). Absent: series 0 uses `--color-accent-mark`, further series pick unused hues from `DEFAULT_CHART_HUES`. */
  hue?: HueName | undefined
}

/**
 * Picks `count` evenly spaced items from `items`, always including the first and last when `count >= 2`.
 * Useful for capping x-axis ticks on dense time series without clipping the range ends.
 */
export function selectEvenlySpacedItems<T>(items: readonly T[], count: number): T[] {
  if (items.length === 0 || count <= 0) return []
  if (items.length <= count) return [...items]
  if (count === 1) return [items[0]!]
  const out: T[] = []
  for (let i = 0; i < count; i++) {
    const index = Math.round((i * (items.length - 1)) / (count - 1))
    out.push(items[Math.max(0, Math.min(index, items.length - 1))]!)
  }
  return out
}

/** The hue angle of a `#rrggbb` colour in degrees, or null for a gray (too little colour to have one). */
function hueAngle(hex: string): number | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return null
  const [r, g, b] = [m[1]!, m[2]!, m[3]!].map((part) => parseInt(part, 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta < 0.08) return null
  const raw = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return (raw * 60 + 360) % 360
}

/** How far apart two hue angles are, in degrees (0 to 180). */
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

/** Under this gap a default hue reads as the accent's own colour, and two series would look the same. */
const ACCENT_HUE_GAP = 40

/**
 * The default hues that would be mistaken for `accent` (a `#rrggbb` colour): the ones `chartSeriesColors` leaves out
 * when the first series is drawn in the accent. None for a gray accent or a colour that is not hex.
 */
export function chartHuesNearAccent(accent: string | null | undefined): HueName[] {
  const at = accent ? hueAngle(accent) : null
  if (at === null) return []
  return DEFAULT_CHART_HUES.filter((hue) => {
    const angle = hueAngle(hueColor(hue))
    return angle !== null && hueGap(angle, at) < ACCENT_HUE_GAP
  })
}

/**
 * Resolves each series to a concrete CSS colour from the active theme scheme and tone (`hueScale` step 9, or
 * `--color-accent-mark` for the first unnamed series). Unnamed fallback hues avoid colliding with explicitly chosen
 * hues and, when the first series takes the accent and `accent` says what it is, with the hues near the accent: in a
 * blue theme the second series is not blue too.
 */
export function chartSeriesColors(series: readonly Pick<ChartSeries, 'hue'>[], scheme: ThemeScheme = 'light', tone: TonePreset = 'vivid', accent?: string | null): string[] {
  const taken = new Set<HueName>(series.flatMap((item) => (item.hue ? [item.hue] : [])))
  if (series.length > 0 && !series[0]!.hue) for (const hue of chartHuesNearAccent(accent)) taken.add(hue)
  const pool = DEFAULT_CHART_HUES.filter((h) => !taken.has(h))
  const available = pool.length > 0 ? pool : DEFAULT_CHART_HUES
  let auto = 0
  return series.map((item, index) => {
    if (item.hue) return hueScale(item.hue, tone, scheme).mark
    if (index === 0) return 'var(--color-accent-mark)'
    const fallback = available[auto % available.length]!
    auto += 1
    return hueScale(fallback, tone, scheme).mark
  })
}

type TooltipEntry = {
  name?: string | number | undefined
  value?: string | number | readonly (string | number)[] | null | undefined
  color?: string | undefined
  dataKey?: string | number | undefined
  payload?: Record<string, unknown> | undefined
}

export type ChartTooltipProps = {
  active?: boolean | undefined
  payload?: readonly TooltipEntry[] | undefined
  label?: string | number | undefined
  /** Read the item name from `entry.payload.name` (used by `PieChart` and `RadialGauge`, where `dataKey` is `'value'`). */
  nameFromPayload?: boolean | undefined
  formatLabel?: ((label: unknown) => string) | undefined
  formatValue?: ((value: number, seriesKey: string) => string) | undefined
}

/** Raised tooltip card (`shadow-md`, R4) with 8px series dots (R10) and tabular figures (R5). */
export function ChartTooltip({ active, payload, label, nameFromPayload = false, formatLabel, formatValue }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const heading = label !== undefined && label !== null && label !== '' ? (formatLabel ? formatLabel(label) : String(label)) : null
  return (
    <div data-slot="chart-tooltip" className="flex flex-col gap-1 rounded-lg bg-popover px-3 py-2 text-xs text-ink shadow-md tabular-nums">
      {heading ? <p className="font-medium text-ink-soft">{heading}</p> : null}
      <div className="flex flex-col gap-0.5">
        {payload.map((entry, index) => {
          const payloadName = typeof entry.payload?.['name'] === 'string' && entry.payload['name'] ? entry.payload['name'] : undefined
          const displayName = nameFromPayload && payloadName ? payloadName : String(entry.name ?? payloadName ?? entry.dataKey ?? index)
          const key = nameFromPayload ? displayName : String(entry.dataKey ?? entry.name ?? index)
          const present = entry.value !== null && entry.value !== undefined && entry.value !== ''
          const numeric = present && !Array.isArray(entry.value) ? Number(entry.value) : NaN
          const formatted = !present ? '—' : Number.isFinite(numeric) && formatValue ? formatValue(numeric, key) : String(entry.value)
          return (
            <div key={`${key}-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-ink-soft">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset" style={{ backgroundColor: entry.color }} />
                <span>{displayName}</span>
              </span>
              <span className="font-medium text-ink">{formatted}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

type LegendEntry = {
  value?: string | undefined
  color?: string | undefined
}

export type ChartLegendProps = {
  payload?: readonly LegendEntry[] | undefined
  layout?: 'horizontal' | 'vertical' | undefined
  align?: 'left' | 'center' | 'right' | undefined
  reversed?: boolean | undefined
  className?: string | undefined
}

/** Legend list with 8px dots (R10) and logical spacing. */
export function ChartLegend({ payload, layout = 'horizontal', align = 'left', reversed = false, className }: ChartLegendProps) {
  if (!payload || payload.length === 0) return null
  const items = reversed ? [...payload].reverse() : payload
  const justify = align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start'
  return (
    <ul
      data-slot="chart-legend"
      className={cn(
        'flex text-xs text-ink-soft',
        layout === 'vertical' ? 'flex-col gap-1.5 ps-4' : cn('flex-row flex-wrap gap-3 pt-2', justify),
        className,
      )}
    >
      {items.map((entry, index) => (
        <li key={`${entry.value ?? ''}-${index}`} className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset" style={{ backgroundColor: entry.color }} />
          <span>{entry.value}</span>
        </li>
      ))}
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
  children,
}: {
  figureRef: React.RefObject<HTMLElement | null>
  label: string
  seriesCount: number
  pointCount: number
  height: number
  empty: boolean
  className?: string | undefined
  children: React.ReactNode
}) {
  const words = useWords()
  return (
    <figure ref={figureRef} role="figure" aria-label={label} data-slot="chart" className={cn('m-0 w-full min-w-0', className)}>
      {!empty ? (
        <figcaption className="sr-only">
          {label}: {words.chart.seriesSummary(seriesCount, pointCount)}
        </figcaption>
      ) : null}
      {empty ? (
        <div style={{ height }} className="flex w-full items-center justify-center rounded-lg bg-paper-2 text-sm text-ink-mute">
          {words.chart.empty}
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {children}
        </div>
      )}
    </figure>
  )
}

const AXIS_TICK = { fill: 'var(--color-ink-mute)', fontSize: 12 } as const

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
  /** Format tooltip values, and the value axis ticks when `formatAxis` is absent. */
  formatValue?: ((value: number, seriesKey: string) => string) | undefined
  /** Format the value axis ticks alone, shorter than the tooltip's values («16k» on the axis, «16.240 €» in the tooltip). Absent: `formatValue`. */
  formatAxis?: ((value: number) => string) | undefined
  /** Tone preset for `hueScale` series colours. Default `vivid` (R11). */
  tone?: TonePreset | undefined
  /** Show the legend below the chart. Default true when more than one series. */
  showLegend?: boolean | undefined
  /** Height in pixels. Default 240. */
  height?: number | undefined
  className?: string | undefined
}

export type LineChartProps<Row extends Record<string, unknown>> = CartesianBaseProps<Row> & {
  /** Fill under the lines with a flat translucent tint (`fillOpacity: 0.12`, no gradient). Default false. */
  area?: boolean | undefined
  /** Stack areas when `area` is true. Default false. */
  stacked?: boolean | undefined
}

/** A responsive line (or flat-filled area) chart with theme-driven colours, subtle horizontal grid and raised tooltip. */
export function LineChart<Row extends Record<string, unknown>>({
  'aria-label': ariaLabel,
  data,
  xKey,
  series,
  xTickCount,
  formatX,
  formatValue,
  formatAxis,
  tone = 'vivid',
  area = false,
  stacked = false,
  showLegend,
  height = 240,
  className,
}: LineChartProps<Row>) {
  const figureRef = React.useRef<HTMLElement>(null)
  const scheme = useChartScheme(figureRef)
  const colors = chartSeriesColors(series, scheme, tone, useChartAccent(figureRef))
  const legendOn = showLegend ?? series.length > 1
  const axisFormat = formatAxis ? (v: unknown) => formatAxis(Number(v)) : formatValue ? (v: unknown) => formatValue(Number(v), '') : undefined
  const ticks = xTickCount !== undefined && xTickCount > 0 && data.length > xTickCount ? selectEvenlySpacedItems(data, xTickCount).map((row) => row[xKey] as string | number) : undefined
  const rows = data as Row[]

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={series.length} pointCount={data.length} height={height} empty={data.length === 0 || series.length === 0} className={className}>
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        {area ? (
          <AreaChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line-subtle)" />
            <XAxis dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX ? (v) => formatX(v) : undefined} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width="auto" tickFormatter={axisFormat} />
            <Tooltip isAnimationActive={false} content={<ChartTooltip formatLabel={formatX} formatValue={formatValue} />} />
            {legendOn ? <Legend align="left" itemSorter={null} content={<ChartLegend align="left" />} /> : null}
            {series.map((s, i) => {
              const color = colors[i]!
              return (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stackId={stacked ? 'stack' : undefined}
                  stroke={color}
                  strokeWidth={2}
                  fill={color}
                  fillOpacity={0.12}
                  dot={false}
                  activeDot={{ r: 4, fill: 'var(--color-raised)', stroke: color, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )
            })}
          </AreaChart>
        ) : (
          <RechartsLineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line-subtle)" />
            <XAxis dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX ? (v) => formatX(v) : undefined} />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width="auto" tickFormatter={axisFormat} />
            <Tooltip isAnimationActive={false} content={<ChartTooltip formatLabel={formatX} formatValue={formatValue} />} />
            {legendOn ? <Legend align="left" itemSorter={null} content={<ChartLegend align="left" />} /> : null}
            {series.map((s, i) => {
              const color = colors[i]!
              return (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: 'var(--color-raised)', stroke: color, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )
            })}
          </RechartsLineChart>
        )}
      </ResponsiveContainer>
    </ChartFrame>
  )
}

export type BarChartProps<Row extends Record<string, unknown>> = CartesianBaseProps<Row> & {
  /** Stack series bars on top of one another. Default false. */
  stacked?: boolean | undefined
  /** Horizontal bars (`layout="vertical"` in Recharts). Default false. */
  horizontal?: boolean | undefined
}

/** A responsive vertical or horizontal bar chart styled with Sigrid's theme tokens and 12-step hues. */
export function BarChart<Row extends Record<string, unknown>>({
  'aria-label': ariaLabel,
  data,
  xKey,
  series,
  xTickCount,
  formatX,
  formatValue,
  formatAxis,
  tone = 'vivid',
  stacked = false,
  horizontal = false,
  showLegend,
  height = 240,
  className,
}: BarChartProps<Row>) {
  const figureRef = React.useRef<HTMLElement>(null)
  const scheme = useChartScheme(figureRef)
  const colors = chartSeriesColors(series, scheme, tone, useChartAccent(figureRef))
  const legendOn = showLegend ?? series.length > 1
  const axisFormat = formatAxis ? (v: unknown) => formatAxis(Number(v)) : formatValue ? (v: unknown) => formatValue(Number(v), '') : undefined
  const ticks = !horizontal && xTickCount !== undefined && xTickCount > 0 && data.length > xTickCount ? selectEvenlySpacedItems(data, xTickCount).map((row) => row[xKey] as string | number) : undefined
  const rows = data as Row[]

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={series.length} pointCount={data.length} height={height} empty={data.length === 0 || series.length === 0} className={className}>
      <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 640, height }}>
        <RechartsBarChart data={rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={horizontal} horizontal={!horizontal} stroke="var(--line-subtle)" />
          {horizontal ? (
            <>
              <XAxis type="number" tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={axisFormat} />
              <YAxis type="category" dataKey={xKey as string} tick={AXIS_TICK} tickLine={false} axisLine={false} width="auto" tickFormatter={formatX ? (v) => formatX(v) : undefined} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey as string} ticks={ticks} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={formatX ? (v) => formatX(v) : undefined} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width="auto" tickFormatter={axisFormat} />
            </>
          )}
          <Tooltip isAnimationActive={false} content={<ChartTooltip formatLabel={formatX} formatValue={formatValue} />} cursor={{ fill: 'var(--line-subtle)' }} />
          {legendOn ? <Legend align="left" itemSorter={null} content={<ChartLegend align="left" />} /> : null}
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stackId={stacked ? 'stack' : undefined}
              fill={colors[i]!}
              radius={stacked ? [0, 0, 0, 0] : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              maxBarSize={32}
              isAnimationActive={false}
            />
          ))}
        </RechartsBarChart>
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
  /** Primary figure drawn in the open centre of a `donut` (a total). */
  centerValue?: string | number | undefined
  /** Supporting label under `centerValue`. */
  centerLabel?: string | undefined
  formatValue?: ((value: number, name: string) => string) | undefined
  tone?: TonePreset | undefined
  showLegend?: boolean | undefined
  height?: number | undefined
  className?: string | undefined
}

/** A pie or donut chart with `hueScale` slice colours, raised tooltip and R10 dot legend. */
export function PieChart({ 'aria-label': ariaLabel, data, donut = true, centerValue, centerLabel, formatValue, tone = 'vivid', showLegend = true, height = 240, className }: PieChartProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const scheme = useChartScheme(figureRef)
  const colors = chartSeriesColors(data, scheme, tone, useChartAccent(figureRef))
  const slices = data as PieSlice[]

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={1} pointCount={data.length} height={height} empty={data.length === 0} className={className}>
      <div className="flex size-full flex-col">
        <div className="relative min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: showLegend ? Math.max(120, height - 32) : height }}>
            <RechartsPieChart>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius={donut ? '58%' : 0}
            outerRadius="82%"
            paddingAngle={donut ? 2 : 0}
            stroke="none"
            isAnimationActive={false}
          >
            {slices.map((slice, index) => (
              <Cell key={`${slice.name}-${index}`} fill={colors[index]!} />
            ))}
          </Pie>
          <Tooltip isAnimationActive={false} content={<ChartTooltip nameFromPayload formatValue={formatValue} />} />
            </RechartsPieChart>
          </ResponsiveContainer>
          {donut && (centerValue !== undefined || centerLabel !== undefined) ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {centerValue !== undefined ? <span className="text-xl font-semibold text-ink tabular-nums">{centerValue}</span> : null}
              {centerLabel !== undefined ? <span className="text-2xs text-ink-mute">{centerLabel}</span> : null}
            </div>
          ) : null}
        </div>
        {showLegend ? <ChartLegend align="center" payload={slices.map((slice, index) => ({ value: slice.name, color: colors[index]! }))} /> : null}
      </div>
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
  /** Upper bound of the radial scale (must be positive). Default 100. */
  max?: number | undefined
  /** Primary figure drawn in the middle of the rings. */
  centerValue?: string | number | undefined
  /** Supporting label under `centerValue`. */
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
  centerValue,
  centerLabel,
  formatValue,
  tone = 'vivid',
  showLegend = true,
  height = 240,
  className,
}: RadialGaugeProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const scheme = useChartScheme(figureRef)
  const colors = chartSeriesColors(data, scheme, tone, useChartAccent(figureRef))
  const top = Number.isFinite(max) && max > 0 ? max : 100
  const items = data.map((item, index) => ({ ...item, fill: colors[index]! }))

  return (
    <ChartFrame figureRef={figureRef} label={ariaLabel} seriesCount={data.length} pointCount={data.length} height={height} empty={data.length === 0} className={className}>
      <div className="flex size-full flex-col">
        <div className="relative min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 280, height: showLegend ? Math.max(120, height - 32) : height }}>
            <RadialBarChart data={items} innerRadius="48%" outerRadius="88%" startAngle={90} endAngle={-270}>
              <PolarAngleAxis type="number" domain={[0, top]} tick={false} />
              <RadialBar dataKey="value" cornerRadius={6} background={{ fill: 'var(--line-subtle)' }} isAnimationActive={false} />
              <Tooltip isAnimationActive={false} content={<ChartTooltip nameFromPayload formatValue={formatValue} />} />
            </RadialBarChart>
          </ResponsiveContainer>
          {centerValue !== undefined || centerLabel !== undefined ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {centerValue !== undefined ? <span className="text-xl font-semibold text-ink tabular-nums">{centerValue}</span> : null}
              {centerLabel !== undefined ? <span className="text-2xs text-ink-mute">{centerLabel}</span> : null}
            </div>
          ) : null}
        </div>
        {showLegend ? <ChartLegend align="center" payload={items.map((item) => ({ value: item.name, color: item.fill }))} /> : null}
      </div>
    </ChartFrame>
  )
}
