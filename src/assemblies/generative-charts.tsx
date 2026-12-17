// Optional chart adapters. The app supplies only the chart implementations it uses.
import type * as React from 'react'
import { isHueName, type HueName } from '../hues'
import { g, defineGenerativePart as defineReactPart, type AnyGenerativePart } from '../internal/generative-lang'
import type { BarChartProps, ChartSeries, LineChartProps, PieChartProps, PieSlice, RadialGaugeItem, RadialGaugeProps } from '../components/Chart'

export type GenerativeChartComponents = {
  readonly BarChart?: React.ComponentType<BarChartProps<Record<string, unknown>>> | undefined
  readonly LineChart?: React.ComponentType<LineChartProps<Record<string, unknown>>> | undefined
  readonly PieChart?: React.ComponentType<PieChartProps> | undefined
  readonly RadialGauge?: React.ComponentType<RadialGaugeProps> | undefined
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

/**
 * Builds generative UI parts for Sigrid's statistical charts from `@acaprino/sigrid/chart` without bundling Recharts
 * into apps that do not pass them: `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeCharts({ BarChart, LineChart }))`.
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

  return parts
}
