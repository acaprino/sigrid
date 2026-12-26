// A KPI card showing one key figure with its label, optional change indicator, supporting caption, sparkline and
// footer action. Follows DESIGN.md: raised surface with `shadow-xs` or quiet fill with no border (R4), tabular figures
// (`Count`, R5), and a change indicator that always pairs a direction icon, screen-reader direction word and text
// (never colour alone).
import * as React from "react"
import { Count, RollingValue } from "../primitives/count"
import { useMotionFeel } from "../internal/motion"
import { Separator } from "../primitives/separator"
import { Icon, type IconName } from "../icons"
import { trackSurface } from "../internal/surfaces"
import { watchEllipsis } from "../internal/typography"
import { cn, isEmptyNode } from "../lib/utils"
import { useWords } from "../words"
import { Sparkline, type SparklineTone } from "../primitives/sparkline"

export type MetricDeltaDirection = "up" | "down" | "flat"
export type MetricDeltaTone = "success" | "danger" | "neutral"

/** A change against a prior period: always rendered with a direction icon and its formatted value. */
export type MetricDelta = {
  /** Formatted change («+12%», «-3.4%», «0%»). */
  value: string
  /** Direction of the change: `up`, `down` or `flat`. */
  direction: MetricDeltaDirection
  /** Status tone. Absent: `success` for `up`, `danger` for `down`, `neutral` for `flat`. */
  tone?: MetricDeltaTone | undefined
}

export type MetricProps = {
  /** What the figure measures («Active users», «Latency p95»). */
  label: string
  /** The figure itself, rendered in tabular figures (`2xl` semibold; `4xl` with `size="lg"`). Zero is always displayed. */
  value: number | string
  /** What the figure is counted in, small on its baseline («kcal left», «kg»). A currency belongs in `format`. */
  unit?: string | undefined
  /** Optional period-over-period change, always paired with a direction icon and accessible direction text. */
  delta?: MetricDelta | undefined
  /** Short context beside the delta or under the value («vs last 30 days»). */
  caption?: string | undefined
  /** Override the theme's rolling figures. Pass numeric values and format for directional changes, false for a live ticker. */
  rolling?: boolean | undefined
  /** Smoothly count through intermediate numeric values (`Count interpolate`) when `value` is a number. */
  interpolate?: boolean | undefined
  /** Optional formatter for numeric `value` (such as currency or locale grouping), also applied while interpolating. */
  format?: ((value: number) => string) | undefined
  /** Motion for `rolling` and `interpolate` only, over `MotionProvider`. */
  animated?: boolean | undefined
  /** Optional trend line: a numeric series (drawn with `Sparkline`) or a custom chart node. */
  sparkline?: readonly number[] | React.ReactNode
  /** Trailing action in the header (a ghost button or overflow menu). */
  action?: React.ReactNode
  /** Footer row separated by a hairline (typically a link or secondary action). */
  footer?: React.ReactNode
  /**
   * Card surface: `raised` (`shadow-xs`, default) or `quiet` (`bg-paper-2`, no shadow). Never a border (R4). `plain`: no
   * surface and no padding, on the page itself, for the figure a screen opens with.
   */
  variant?: "raised" | "quiet" | "plain" | undefined
  /**
   * `lg`: the one figure a screen is about (a balance, what is left of a budget), at the display size (40px, or
   * the size `display.figure` gives it in the theme). One on a
   * screen, at its head: the other figures of the screen stay `md`, so this is where the eye lands
   * (docs/mobile.md, «One thing is the largest»).
   */
  size?: "md" | "lg" | undefined
  className?: string | undefined
}

const SURFACE = {
  raised: "bg-raised shadow-xs",
  quiet: "bg-paper-2",
  plain: "",
} as const

// The figure and the name over it. Large, the name steps up with the figure, so the two still read as one.
const FIGURE = { md: "type-figure", lg: "type-display" } as const
const LABEL = { md: "text-xs", lg: "text-sm" } as const

const DELTA_ICON: Record<MetricDeltaDirection, IconName> = {
  up: "moveUp",
  down: "moveDown",
  flat: "minus",
}

const DELTA_TONE_COLOR: Record<MetricDeltaTone, string> = {
  success: "bg-success-soft text-success inset-ring inset-ring-current/18",
  danger: "bg-destructive-soft text-destructive inset-ring inset-ring-current/18",
  neutral: "bg-ink/6 text-ink-soft inset-ring inset-ring-ink/8",
}

function defaultTone(direction: MetricDeltaDirection): MetricDeltaTone {
  return direction === "up" ? "success" : direction === "down" ? "danger" : "neutral"
}

function isNumberSeries(value: readonly number[] | React.ReactNode): value is readonly number[] {
  return Array.isArray(value) && value.every((item) => typeof item === "number")
}

/** A KPI card: label, tabular figure, optional delta (icon + text), optional sparkline and optional footer. */
export function Metric({
  label,
  value,
  unit,
  delta,
  caption,
  rolling,
  interpolate = false,
  format,
  animated,
  sparkline,
  action,
  footer,
  variant = "raised",
  size = "md",
  className,
}: MetricProps) {
  const words = useWords()
  const { figures } = useMotionFeel()
  const rollDelta = rolling ?? (figures !== undefined && figures !== "still")
  const ref = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    if (variant !== "raised" || !ref.current) return
    return trackSurface(ref.current)
  }, [variant])
  const deltaTone = delta ? (delta.tone ?? defaultTone(delta.direction)) : undefined
  const sparkTone: SparklineTone = deltaTone === "success" ? "success" : deltaTone === "danger" ? "danger" : "accent"
  const series = isNumberSeries(sparkline) ? sparkline : null
  const figure = <Count figure value={value} showZero rolling={rolling} interpolate={interpolate} format={format} animated={animated} className={cn("text-ink", FIGURE[size])} />
  const hasSparkline = series ? series.filter(Number.isFinite).length >= 2 : !isEmptyNode(sparkline)

  return (
    <section
      ref={ref}
      aria-label={label}
      data-slot="metric"
      data-variant={variant}
      data-size={size}
      className={cn("flex min-w-0 flex-col gap-1", variant !== "plain" && "rounded-lg p-(--card-pad)", SURFACE[variant], className)}
    >
      <div className="flex items-start justify-between gap-2">
        <p ref={watchEllipsis} data-slot="metric-label" title={label} className={cn("w-fit max-w-full truncate font-medium text-ink-mute", LABEL[size])}>{label}</p>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          {unit ? (
            <p className="flex flex-wrap items-baseline gap-x-2">
              {figure}
              <span data-slot="metric-unit" className={cn("text-ink-soft", size === "lg" ? "text-base" : "text-sm")}>{unit}</span>
            </p>
          ) : figure}
          {delta || caption ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {delta && deltaTone ? (
                <span data-slot="metric-delta" className={cn("inline-flex items-center gap-0.5 px-2 py-0.5 text-2xs font-medium font-numeric", DELTA_TONE_COLOR[deltaTone])}>
                  <Icon name={DELTA_ICON[delta.direction]} className="size-3 shrink-0" />
                  <span className="sr-only">{words.metric[delta.direction]} </span>
                  <span>{rollDelta ? <RollingValue text={delta.value} movement="live" animated={animated} /> : delta.value}</span>
                </span>
              ) : null}
              {caption ? <span className="text-ink-mute">{caption}</span> : null}
            </div>
          ) : null}
        </div>

        {hasSparkline ? (
          <div data-slot="metric-sparkline" className="max-w-64 min-w-24 flex-1">
            {series ? <Sparkline values={series} label={words.metric.trend(label)} tone={sparkTone} area highlightLast height={32} /> : sparkline}
          </div>
        ) : null}
      </div>

      {footer ? (
        <>
          <Separator decorative />
          <div className="flex items-center justify-end gap-2 pt-1">{footer}</div>
        </>
      ) : null}
    </section>
  )
}
