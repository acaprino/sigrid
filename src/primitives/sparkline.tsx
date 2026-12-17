// Tiny inline trend graphics for a KPI card or a table cell (`Sparkline` and `Sparkbars`): pure SVG with zero external
// chart dependencies, styled purely through the theme's tokens (`currentColor`), with no gradients and no looping
// animations (DESIGN.md). In `Sparkline`, `area` places a flat translucent fill under the line and `highlightLast`
// marks the final point with a circular dot that stays round at any aspect ratio via `vectorEffect="non-scaling-stroke"`.
// In `Sparkbars`, discrete values draw proportional columns from a zero baseline (splitting above and below zero when
// negative readings appear), with `highlightLast` emphasizing the newest bar.
import { cn } from "../lib/utils"
import { hasOwnColor, ownColorAttrs } from "../internal/own-color"

/** Token colour of the trend line or bars: accent (default), neutral, success or danger. */
export type SparklineTone = "accent" | "neutral" | "success" | "danger"

const TONE: Record<SparklineTone, string> = {
  accent: "text-accent-mark",
  neutral: "text-ink-soft",
  success: "text-success",
  danger: "text-destructive",
}

const TONE_FILL: Record<SparklineTone, string> = {
  accent: "var(--color-accent-mark)",
  neutral: "var(--color-ink-soft)",
  success: "var(--color-success)",
  danger: "var(--color-destructive)",
}

export type SparklineProps = {
  /** Ordered numeric values, oldest first. Fewer than two finite numbers render nothing. */
  values: readonly number[]
  /** Accessible name describing what the trend represents («Daily active users»). */
  label: string
  /** Colour role of the line. Default `accent`. */
  tone?: SparklineTone | undefined
  /**
   * A colour of its own for the line, in place of the tone's: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the tone.
   */
  color?: string | undefined
  /** Draw a flat, translucent fill under the line (no gradient). Default false. */
  area?: boolean | undefined
  /** Mark the last point with a crisp circular dot. Default false. */
  highlightLast?: boolean | undefined
  /** Height in pixels (default 32). */
  height?: number | undefined
  /** Optional fixed width in pixels (useful inside a `Cluster` or table cell with `own-class` enabled). Absent: fills container width. */
  width?: number | undefined
  className?: string | undefined
}

const VIEW_WIDTH = 120
const PAD = 3

/** A lightweight inline trend line in pure SVG, suitable inside `Metric` cards and dense rows. */
export function Sparkline({ values, label, tone = "accent", color, area = false, highlightLast = false, height = 32, width, className }: SparklineProps) {
  const clean: number[] = []
  let min = Infinity
  let max = -Infinity
  for (const n of values) {
    if (!Number.isFinite(n)) continue
    clean.push(n)
    if (n < min) min = n
    if (n > max) max = n
  }
  if (clean.length < 2) return null
  const own = ownColorAttrs(color)

  const h = Number.isFinite(height) ? Math.max(16, height) : 32
  const w = width !== undefined && Number.isFinite(width) && width > 0 ? width : undefined
  const span = max - min
  const halfMin = min / 2
  const halfSpan = max / 2 - halfMin
  const innerW = VIEW_WIDTH - PAD * 2
  const innerH = h - PAD * 2

  const points = clean.map((v, i) => {
    const x = PAD + (i / (clean.length - 1)) * innerW
    const ratio = span === 0 ? 0.5 : Number.isFinite(span) ? (v - min) / span : halfSpan === 0 ? 0.5 : (v / 2 - halfMin) / halfSpan
    const y = PAD + innerH - ratio * innerH
    return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const
  })

  const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ")
  const first = points[0]!
  const last = points[points.length - 1]!
  const fillPath = `${line} L${last[0]} ${h - PAD} L${first[0]} ${h - PAD} Z`

  return (
    <svg
      role="img"
      aria-label={label}
      data-slot="sparkline"
      {...own}
      viewBox={`0 0 ${VIEW_WIDTH} ${h}`}
      width={w}
      height={h}
      preserveAspectRatio="none"
      className={cn("block overflow-visible", w === undefined && "w-full", hasOwnColor(own) ? TONE.accent : TONE[tone], className)}
    >
      {area ? <path d={fillPath} fill="currentColor" fillOpacity={0.12} stroke="none" /> : null}
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {highlightLast ? (
        // Zero-length rounded stroke stays circular under non-uniform SVG scaling (`preserveAspectRatio="none"`).
        <path
          data-slot="sparkline-dot"
          d={`M${last[0]} ${last[1]} h 0.001`}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  )
}

export type SparkbarsProps = {
  /** Ordered numeric values, oldest first. Non-finite values are skipped; an empty series renders nothing. */
  values: readonly number[]
  /** Accessible name describing what the bars represent («Daily deployments», «Net cash flow»). */
  label: string
  /** Colour role of the bars. Default `accent`. */
  tone?: SparklineTone | undefined
  /** Distinct tone for negative (`< 0`) bars in win/loss series, such as `danger`. Absent: uses the primary bar colour. */
  negativeTone?: SparklineTone | undefined
  /**
   * A colour of its own for the bars, in place of `tone`: a tint name (`HUE_NAMES`), palette colour (`COLORS`), or `#rrggbb`.
   */
  color?: string | undefined
  /** Dim earlier bars so the final reading stands at full contrast. Default false. */
  highlightLast?: boolean | undefined
  /** Height in pixels (default 32, minimum 16). */
  height?: number | undefined
  /** Optional fixed width in pixels (useful inside a `Cluster` or table cell). Absent: fills container width. */
  width?: number | undefined
  className?: string | undefined
}

const BAR_PAD = 1.5

/** A lightweight inline micro-bar and win/loss chart in pure SVG, with zero Recharts cost. */
export function Sparkbars({
  values,
  label,
  tone = "accent",
  negativeTone,
  color,
  highlightLast = false,
  height = 32,
  width,
  className,
}: SparkbarsProps) {
  const clean: number[] = []
  let min = 0
  let max = 0
  for (const n of values) {
    if (!Number.isFinite(n)) continue
    clean.push(n)
    if (n < min) min = n
    if (n > max) max = n
  }
  if (clean.length === 0) return null
  const own = ownColorAttrs(color)

  const h = Number.isFinite(height) ? Math.max(16, height) : 32
  const w = width !== undefined && Number.isFinite(width) && width > 0 ? width : undefined
  const innerW = VIEW_WIDTH - BAR_PAD * 2
  const innerH = h - BAR_PAD * 2
  const hasNegative = min < 0
  const span = max - min
  const zeroY = span === 0 ? BAR_PAD + innerH : BAR_PAD + (max / span) * innerH
  const count = clean.length
  const step = innerW / count
  const gap = count > 1 ? Math.min(2.5, step * 0.24) : 0
  const barW = Math.max(1, step - gap)

  return (
    <svg
      role="img"
      aria-label={label}
      data-slot="sparkbars"
      {...own}
      viewBox={`0 0 ${VIEW_WIDTH} ${h}`}
      width={w}
      height={h}
      preserveAspectRatio="none"
      className={cn("block overflow-visible", w === undefined && "w-full", hasOwnColor(own) ? TONE.accent : TONE[tone], className)}
    >
      {hasNegative ? (
        <line
          data-slot="sparkbars-zero"
          x1={BAR_PAD}
          x2={VIEW_WIDTH - BAR_PAD}
          y1={Number(zeroY.toFixed(2))}
          y2={Number(zeroY.toFixed(2))}
          stroke="var(--color-line)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {clean.map((v, i) => {
        const x = BAR_PAD + i * step + (step - barW) / 2
        const isLast = i === count - 1
        const isNeg = v < 0
        let barY: number
        let barH: number
        if (v === 0 || span === 0) {
          barH = 1.5
          barY = Math.max(BAR_PAD, zeroY - barH)
        } else if (isNeg) {
          const rawH = (Math.abs(v) / span) * innerH
          barH = Math.max(2, rawH)
          barY = Math.min(BAR_PAD + innerH - barH, zeroY)
        } else {
          const rawH = (v / span) * innerH
          barH = Math.max(2, rawH)
          barY = Math.max(BAR_PAD, zeroY - barH)
        }
        const fill = isNeg && negativeTone ? TONE_FILL[negativeTone] : "currentColor"
        const opacity = highlightLast && !isLast ? 0.38 : 1
        return (
          <rect
            key={i}
            data-slot="sparkbars-bar"
            data-negative={isNeg ? "" : undefined}
            data-last={isLast ? "" : undefined}
            x={Number(x.toFixed(2))}
            y={Number(barY.toFixed(2))}
            width={Number(barW.toFixed(2))}
            height={Number(barH.toFixed(2))}
            fill={fill}
            fillOpacity={opacity}
          />
        )
      })}
    </svg>
  )
}
