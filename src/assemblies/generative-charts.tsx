// Optional chart adapters. The app supplies only the chart implementations it uses.
import type * as React from 'react'
import { isHueName, type HueName } from '../hues'
import { g, defineGenerativePart as defineReactPart, type AnyGenerativePart } from '../internal/generative-lang'
import type {
  BarChartProps,
  ChartComboSeries,
  ChartSeries,
  ComboChartProps,
  LineChartProps,
  PieChartProps,
  PieSlice,
  RadialGaugeItem,
  RadialGaugeProps,
} from '../components/Chart'
import type { HeatmapDay, HeatmapLevel, HeatmapProps } from '../components/Heatmap'
import type { TreemapItem, TreemapProps } from '../components/Treemap'

export type GenerativeChartComponents = {
  readonly BarChart?: React.ComponentType<BarChartProps<Record<string, unknown>>> | undefined
  readonly LineChart?: React.ComponentType<LineChartProps<Record<string, unknown>>> | undefined
  readonly ComboChart?: React.ComponentType<ComboChartProps<Record<string, unknown>>> | undefined
  readonly PieChart?: React.ComponentType<PieChartProps> | undefined
  readonly RadialGauge?: React.ComponentType<RadialGaugeProps> | undefined
  readonly Treemap?: React.ComponentType<TreemapProps> | undefined
  readonly Heatmap?: React.ComponentType<HeatmapProps> | undefined
}

function toChartSeries(
  raw: readonly {
    readonly key: string
    readonly label: string
    readonly hue?: string | undefined
    readonly dashed?: boolean | undefined
  }[],
): ChartSeries[] {
  return raw.map((s) => ({
    key: s.key,
    label: s.label,
    hue: s.hue && isHueName(s.hue) ? (s.hue as HueName) : undefined,
    dashed: s.dashed,
  }))
}

function toComboSeries(
  raw: readonly {
    readonly key: string
    readonly label: string
    readonly as?: 'bar' | 'line' | 'area' | undefined
    readonly axis?: 'end' | undefined
    readonly hue?: string | undefined
    readonly dashed?: boolean | undefined
  }[],
): ChartComboSeries[] {
  return raw.map((s) => ({
    key: s.key,
    label: s.label,
    as: s.as,
    axis: s.axis,
    hue: s.hue && isHueName(s.hue) ? (s.hue as HueName) : undefined,
    dashed: s.dashed,
  }))
}

function toHeatmapLevel(level: number | undefined): HeatmapLevel | undefined {
  if (level === undefined || !Number.isFinite(level)) return undefined
  const rounded = Math.round(level)
  if (rounded <= 0) return 0
  if (rounded >= 4) return 4
  return rounded as HeatmapLevel
}

/**
 * Builds generative UI parts for Sigrid's charts (`BarChart`, `LineChart`, `ComboChart`, `PieChart`, `RadialGauge`,
 * `Treemap`, `Heatmap`) from `@acaprino/sigrid/chart` without bundling Recharts into apps that do not pass them:
 * `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeCharts({ BarChart, LineChart }))`.
 */
export function createGenerativeCharts(
  charts: GenerativeChartComponents,
): readonly AnyGenerativePart<React.ReactNode>[] {
  const parts: AnyGenerativePart<React.ReactNode>[] = []
  const seriesSchema = g.array(
    g.object({
      key: g.string({ description: 'Numeric field key in each data row' }),
      label: g.string({ description: 'Legend and tooltip label' }),
      hue: g.optional(g.string({ description: 'Optional Sigrid hue name (blue, teal, amber, ...)' })),
      dashed: g.optional(g.boolean({ description: 'Dashed forecast/target line' })),
    }),
    { max: 8 },
  )

  if (charts.BarChart) {
    const BarComp = charts.BarChart
    parts.push(
      defineReactPart({
        name: 'BarChart',
        description: 'Categorical bar chart with theme hues and accessible figure label.',
        role: 'content',
        positional: ['data', 'series'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          xKey: g.string({ description: 'Category field key in each row' }),
          data: g.array(g.record(g.value()), { max: 120 }),
          series: seriesSchema,
          stacked: g.optional(g.boolean()),
          percent: g.optional(g.boolean({ description: 'Normalize stacked bars to 0%-100%' })),
          horizontal: g.optional(g.boolean()),
          height: g.optional(g.number({ min: 140, max: 520 })),
        },
        render: ({ props }) => (
          <BarComp
            aria-label={props.label}
            xKey={props.xKey}
            data={props.data as readonly Record<string, unknown>[]}
            series={toChartSeries(props.series)}
            stacked={props.percent ? 'percent' : props.stacked}
            horizontal={props.horizontal}
            height={props.height}
          />
        ),
      }),
    )
  }

  if (charts.LineChart) {
    const LineComp = charts.LineChart
    parts.push(
      defineReactPart({
        name: 'LineChart',
        description: 'Time-series line or flat-fill area chart.',
        role: 'content',
        positional: ['data', 'series'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          xKey: g.string({ description: 'X-axis field key in each row' }),
          data: g.array(g.record(g.value()), { max: 200 }),
          series: seriesSchema,
          area: g.optional(g.boolean({ description: 'Fill translucent area beneath lines' })),
          stacked: g.optional(g.boolean()),
          percent: g.optional(g.boolean({ description: 'Normalize stacked areas to 0%-100%' })),
          connectNulls: g.optional(g.boolean()),
          yDomain: g.optional(g.enum(['zero', 'auto'] as const, { default: 'zero' })),
          height: g.optional(g.number({ min: 140, max: 520 })),
        },
        render: ({ props }) => (
          <LineComp
            aria-label={props.label}
            xKey={props.xKey}
            data={props.data as readonly Record<string, unknown>[]}
            series={toChartSeries(props.series)}
            area={props.area}
            stacked={props.percent ? 'percent' : props.stacked}
            connectNulls={props.connectNulls}
            yDomain={props.yDomain}
            height={props.height}
          />
        ),
      }),
    )
  }

  if (charts.ComboChart) {
    const ComboComp = charts.ComboChart
    const comboSeriesSchema = g.array(
      g.object({
        key: g.string({ description: 'Numeric field key in each data row' }),
        label: g.string({ description: 'Legend and tooltip label' }),
        as: g.optional(g.enum(['bar', 'line', 'area'] as const, { description: 'Series mark type (default bar)' })),
        axis: g.optional(g.enum(['end'] as const, { description: 'Optional right-side value axis for a second unit' })),
        hue: g.optional(g.string({ description: 'Optional Sigrid hue name (blue, teal, amber, ...)' })),
        dashed: g.optional(g.boolean({ description: 'Dashed line or area stroke' })),
      }),
      { max: 8 },
    )
    parts.push(
      defineReactPart({
        name: 'ComboChart',
        description: 'Combined bar, line, and area chart with optional right-side secondary value axis.',
        role: 'content',
        positional: ['data', 'series'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          xKey: g.string({ description: 'Category field key in each row' }),
          data: g.array(g.record(g.value()), { max: 200 }),
          series: comboSeriesSchema,
          stacked: g.optional(g.boolean()),
          percent: g.optional(g.boolean({ description: 'Normalize primary-axis stacked bars to 0%-100%' })),
          connectNulls: g.optional(g.boolean()),
          height: g.optional(g.number({ min: 140, max: 520 })),
        },
        render: ({ props }) => (
          <ComboComp
            aria-label={props.label}
            xKey={props.xKey}
            data={props.data as readonly Record<string, unknown>[]}
            series={toComboSeries(props.series)}
            stacked={props.percent ? 'percent' : props.stacked}
            connectNulls={props.connectNulls}
            height={props.height}
          />
        ),
      }),
    )
  }

  if (charts.PieChart) {
    const PieComp = charts.PieChart
    parts.push(
      defineReactPart({
        name: 'PieChart',
        description: 'Donut or pie breakdown chart with optional center total.',
        role: 'content',
        positional: ['data'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          data: g.array(
            g.object({
              name: g.string(),
              value: g.number({ min: 0 }),
              hue: g.optional(g.string()),
            }),
            { max: 12 },
          ),
          donut: g.optional(g.boolean({ default: true })),
          centerValue: g.optional(g.value()),
          centerLabel: g.optional(g.string()),
          height: g.optional(g.number({ min: 140, max: 420 })),
        },
        render: ({ props }) => {
          const slices: PieSlice[] = props.data.map((d) => ({
            name: d.name,
            value: d.value,
            hue: d.hue && isHueName(d.hue) ? (d.hue as HueName) : undefined,
          }))
          return (
            <PieComp
              aria-label={props.label}
              data={slices}
              donut={props.donut ?? true}
              centerValue={props.centerValue}
              centerLabel={props.centerLabel}
              height={props.height}
            />
          )
        },
      }),
    )
  }

  if (charts.RadialGauge) {
    const GaugeComp = charts.RadialGauge
    parts.push(
      defineReactPart({
        name: 'RadialGauge',
        description: 'Radial progress gauge with optional 270-degree arc and center readout.',
        role: 'content',
        positional: ['data'],
        props: {
          label: g.string({ description: 'Accessible gauge summary label' }),
          data: g.array(
            g.object({
              name: g.string(),
              value: g.number({ min: 0 }),
              hue: g.optional(g.string()),
            }),
            { max: 6 },
          ),
          max: g.optional(g.number({ min: 1, default: 100 })),
          arc: g.optional(g.boolean()),
          centerValue: g.optional(g.value()),
          centerLabel: g.optional(g.string()),
          height: g.optional(g.number({ min: 140, max: 420 })),
        },
        render: ({ props }) => {
          const items: RadialGaugeItem[] = props.data.map((d) => ({
            name: d.name,
            value: d.value,
            hue: d.hue && isHueName(d.hue) ? (d.hue as HueName) : undefined,
          }))
          return (
            <GaugeComp
              aria-label={props.label}
              data={items}
              max={props.max ?? 100}
              arc={props.arc}
              centerValue={props.centerValue}
              centerLabel={props.centerLabel}
              height={props.height}
            />
          )
        },
      }),
    )
  }

  if (charts.Treemap) {
    const TreemapComp = charts.Treemap
    parts.push(
      defineReactPart({
        name: 'Treemap',
        description: 'Proportional tile treemap for hierarchical or weighted breakdowns.',
        role: 'content',
        positional: ['items'],
        props: {
          label: g.string({ description: 'Accessible treemap summary label' }),
          items: g.array(
            g.object({
              id: g.string({ description: 'Stable item identifier' }),
              label: g.string({ description: 'Tile label' }),
              value: g.number({ min: 0, description: 'Positive item weight' }),
              hue: g.optional(g.string({ description: 'Optional Sigrid hue name or "neutral"' })),
              kind: g.optional(g.string({ description: 'Shared category name for tint grouping' })),
              group: g.optional(g.string({ description: 'Optional parent group frame label' })),
              detail: g.optional(g.string({ description: 'Full item detail for hover and screen readers' })),
            }),
            { max: 80 },
          ),
          maxItems: g.optional(g.number({ min: 1, max: 40 })),
          total: g.optional(g.number({ min: 0 })),
          height: g.optional(g.number({ min: 140, max: 520 })),
          intent: g.optional(g.string({ description: 'Optional host action intent dispatched when a tile is selected' })),
        },
        render: ({ props, helpers }) => {
          const items: TreemapItem[] = props.items.map((item) => ({
            id: item.id,
            label: item.label,
            value: item.value,
            hue: item.hue === 'neutral' ? 'neutral' : item.hue && isHueName(item.hue) ? item.hue : undefined,
            kind: item.kind,
            group: item.group,
            detail: item.detail,
          }))
          const intent = props.intent && helpers.canTrigger(props.intent) ? props.intent : undefined
          return (
            <TreemapComp
              aria-label={props.label}
              items={items}
              maxItems={props.maxItems}
              total={props.total}
              height={props.height}
              onSelect={
                intent
                  ? (id) =>
                      helpers.triggerAction({
                        intent,
                        values: { id },
                      })
                  : undefined
              }
            />
          )
        },
      }),
    )
  }

  if (charts.Heatmap) {
    const HeatmapComp = charts.Heatmap
    parts.push(
      defineReactPart({
        name: 'Heatmap',
        description: 'Calendar intensity heatmap across weeks with localized dates and optional day selection.',
        role: 'content',
        positional: ['data'],
        props: {
          label: g.string({ description: 'Accessible heatmap summary label' }),
          data: g.array(
            g.object({
              date: g.string({ description: 'Calendar date in ISO format (YYYY-MM-DD)' }),
              value: g.number({ min: 0, description: 'Non-negative numeric value for the day' }),
              level: g.optional(g.number({ min: 0, max: 4, description: 'Optional explicit intensity level (0 to 4)' })),
              label: g.optional(g.string({ description: 'Optional custom readout text for the day' })),
            }),
            { max: 370 },
          ),
          year: g.optional(g.number({ min: 1970, max: 2100 })),
          from: g.optional(g.string({ description: 'Optional range start date (YYYY-MM-DD)' })),
          to: g.optional(g.string({ description: 'Optional range end date (YYYY-MM-DD)' })),
          hue: g.optional(g.string({ description: 'Optional Sigrid hue name (blue, teal, amber, ...)' })),
          intent: g.optional(g.string({ description: 'Optional host action intent dispatched when a day is selected' })),
        },
        render: ({ props, helpers }) => {
          const days: HeatmapDay[] = props.data.map((d) => ({
            date: d.date,
            value: d.value,
            level: toHeatmapLevel(d.level),
            label: d.label,
          }))
          const intent = props.intent && helpers.canTrigger(props.intent) ? props.intent : undefined
          return (
            <HeatmapComp
              aria-label={props.label}
              data={days}
              year={props.year !== undefined ? Math.round(props.year) : undefined}
              from={props.from}
              to={props.to}
              hue={props.hue && isHueName(props.hue) ? props.hue : undefined}
              onSelect={
                intent
                  ? (date) =>
                      helpers.triggerAction({
                        intent,
                        values: { date },
                      })
                  : undefined
              }
            />
          )
        },
      }),
    )
  }

  return parts
}
