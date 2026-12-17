// Multi-segment proportional distribution & threshold bar (`CategoryBar`), inspired by Tremor Raw `CategoryBar` and
// built on Sigrid's harmony colour engine (`chartSeriesColors`, `chartSeriesStyle`) with zero Recharts cost. Supports
// named segments, partial-capacity remainders (`total`), non-colliding cumulative scale ticks (`showLabels`), an
// optional live reading `marker` pin with accessible tooltip, non-colour texture reinforcement in monochromatic
// themes (WCAG 1.4.1), and an R10 dot legend.
import * as React from 'react'
import type { HueName } from '../hues'
import { useChartLook } from '../internal/chart-scheme'
import { chartSeriesColors, chartSeriesStyle, type ChartMarkerShape } from '../internal/chart-series'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { Tooltip } from '../primitives/tooltip'
import type { TonePreset } from '../theme-engine'
import { useLocale, useWords } from '../words'

export type CategorySegment = {
  /** Optional stable identifier. Absent: falls back to `label`. */
  id?: string | undefined
  /** Segment or threshold zone name («Healthy», «Compute», «Media»). */
  label: string
  /** Non-negative numeric span of this segment. */
  value: number
  /** Optional named Sigrid hue (`hueScale`). Absent: resolved via active theme harmony slots. */
  hue?: HueName | undefined
}

export type CategoryMarker = {
  /** Numeric reading along `0..total` (clamped into range). */
  value: number
  /** Optional reading label shown in the tooltip and screen-reader readout («Current p95»). */
  label?: string | undefined
}

export type CategoryBarProps = {
  /** Accessible name of the figure («Latency zones», «Storage usage»). */
  'aria-label': string
  /** Ordered segments along the bar. */
  segments: readonly CategorySegment[]
  /** Explicit upper bound when segments represent partial consumption of a larger capacity. Absent: sum of segments. */
  total?: number | undefined
  /** Optional reading pin placed proportionally along the bar. */
  marker?: CategoryMarker | undefined
  /** Show non-colliding cumulative threshold ticks (`0`, interior splits, `total`) above the bar. Default false. */
  showLabels?: boolean | undefined
  /** Show an R10 dot legend with segment labels and formatted values below the bar. Default true. */
  showLegend?: boolean | undefined
  /** Format numeric values in ticks, legend and marker tooltip. Absent: locale number formatting. */
  formatValue?: ((value: number) => string) | undefined
  /** Tone preset for `hueScale` segment colours. Absent: follows active theme's `data-tone`. */
  tone?: TonePreset | undefined
  className?: string | undefined
}

function swatchShapeClass(shape: ChartMarkerShape): string {
  switch (shape) {
    case 'square':
      return 'rounded-none'
    case 'diamond':
      return 'rotate-45 rounded-none'
    case 'triangle':
      return 'rounded-none [clip-path:polygon(50%_0%,0%_100%,100%_100%)]'
    case 'circle':
      return 'rounded-full'
  }
}

/** A multi-segment distribution or threshold bar with optional reading marker, ticks and R10 legend. */
export function CategoryBar({
  'aria-label': ariaLabel,
  segments,
  total,
  marker,
  showLabels = false,
  showLegend = true,
  formatValue,
  tone,
  className,
}: CategoryBarProps) {
  const figureRef = React.useRef<HTMLElement>(null)
  const words = useWords().chart
  const locale = useLocale()
  const { scheme, harmony, tone: activeTone, accent, harmonyPalette } = useChartLook(figureRef)

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format,
    [locale],
  )
  const format = React.useCallback(
    (n: number) => (formatValue ? formatValue(n) : numberFormat(n)),
    [formatValue, numberFormat],
  )

  const valid = React.useMemo(
    () =>
      segments.map((seg, index) => ({
        ...seg,
        key: seg.id ?? `${seg.label}-${index}`,
        cleanValue: Number.isFinite(seg.value) && seg.value > 0 ? seg.value : 0,
      })),
    [segments],
  )

  const sum = React.useMemo(() => valid.reduce((acc, s) => acc + s.cleanValue, 0), [valid])
  const scaleMax = total !== undefined && Number.isFinite(total) && total > sum ? total : sum

  const colors = chartSeriesColors(valid, scheme, tone ?? activeTone, accent, harmony, harmonyPalette)
  const styles = valid.map((_, index) => chartSeriesStyle({}, index, valid.length, harmony))

  // Ease segment & marker updates only after first paint.
  const signature = `${scaleMax}|${marker?.value ?? 'none'}|${valid.map((s) => `${s.key}:${s.cleanValue}`).join(',')}`
  const prevSigRef = React.useRef(signature)
  const [moving, setMoving] = React.useState(false)
  if (prevSigRef.current !== signature) {
    prevSigRef.current = signature
    if (!moving) setMoving(true)
  }

  const interiorTicks = React.useMemo(() => {
    if (!showLabels || scaleMax <= 0) return []
    const out: { readonly value: number; readonly pct: number }[] = []
    let cumulative = 0
    let lastShownPct = 0
    for (let i = 0; i < valid.length; i++) {
      const v = valid[i]!.cleanValue
      if (v <= 0) continue
      cumulative += v
      const pct = (cumulative / scaleMax) * 100
      // Keep at least 22% clearance from 0%, previous tick, and 100% so figures never collide even at 240px width.
      if (pct >= 22 && pct <= 78 && pct - lastShownPct >= 22) {
        out.push({ value: cumulative, pct })
        lastShownPct = pct
      }
    }
    return out
  }, [scaleMax, showLabels, valid])

  const resolvedMarker = React.useMemo(() => {
    if (!marker || !Number.isFinite(marker.value) || scaleMax <= 0) return null
    const clamped = Math.min(scaleMax, Math.max(0, marker.value))
    const ratio = clamped / scaleMax
    let cumulative = 0
    let color = 'var(--color-ink)'
    for (let i = 0; i < valid.length; i++) {
      const v = valid[i]!.cleanValue
      if (v <= 0) continue
      cumulative += v
      color = colors[i]!
      if (clamped <= cumulative) break
    }
    if (clamped > sum) color = 'var(--color-ink)'
    const text = words.categoryMarker(format(marker.value), marker.label)
    return { clamped, ratio, color, text }
  }, [colors, format, marker, scaleMax, sum, valid, words])

  if (valid.length === 0 || scaleMax <= 0) {
    return (
      <figure
        ref={figureRef}
        role="figure"
        aria-label={ariaLabel}
        data-slot="category-bar"
        className={cn('m-0 w-full min-w-0', className)}
      >
        <div
          data-slot="category-bar-empty"
          className="flex h-12 w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute"
        >
          {words.empty}
        </div>
      </figure>
    )
  }

  return (
    <figure
      ref={figureRef}
      role="figure"
      aria-label={ariaLabel}
      data-slot="category-bar"
      data-moving={moving ? '' : undefined}
      className={cn('m-0 flex w-full min-w-0 flex-col gap-2', className)}
    >
      <ul className="sr-only">
        {valid.map((seg) => {
          const pct = Math.round((seg.cleanValue / scaleMax) * 100)
          return <li key={seg.key}>{words.share(seg.label, format(seg.cleanValue), String(pct))}</li>
        })}
        {resolvedMarker ? <li>{resolvedMarker.text}</li> : null}
      </ul>

      {showLabels ? (
        <div
          data-slot="category-bar-labels"
          aria-hidden="true"
          className="relative h-4 w-full font-numeric text-xs leading-4 text-ink-mute select-none"
        >
          <span className="absolute inset-y-0 start-0 flex items-center">{format(0)}</span>
          {interiorTicks.map((tick) => (
            <span
              key={tick.pct}
              data-slot="category-bar-tick"
              style={{ '--tick-pos': `${Number(tick.pct.toFixed(2))}%` } as React.CSSProperties}
              className="absolute inset-y-0 flex items-center whitespace-nowrap"
            >
              {format(tick.value)}
            </span>
          ))}
          <span className="absolute inset-y-0 end-0 flex items-center">{format(scaleMax)}</span>
        </div>
      ) : null}

      <div data-slot="category-bar-rail" className="relative flex h-4 w-full items-center">
        <div
          data-slot="category-bar-track"
          aria-hidden="true"
          className="flex h-2.5 w-full items-center gap-0.5 overflow-hidden rounded-full bg-ink/10"
        >
          {valid.map((seg, index) => {
            if (seg.cleanValue <= 0) return null
            const pct = (seg.cleanValue / scaleMax) * 100
            const pattern = styles[index]!.pattern
            return (
              <span
                key={seg.key}
                data-slot="category-bar-segment"
                data-pattern={pattern !== 'solid' ? pattern : undefined}
                style={
                  {
                    '--segment-width': `${Number(pct.toFixed(3))}%`,
                    '--segment-color': colors[index]!,
                  } as React.CSSProperties
                }
                className="h-full min-w-0.5 shrink-0"
              />
            )
          })}
        </div>

        {resolvedMarker ? (
          <Tooltip label={resolvedMarker.text} side="top">
            <span
              tabIndex={0}
              role="img"
              aria-label={resolvedMarker.text}
              data-slot="category-bar-marker"
              style={
                {
                  '--marker-ratio': String(Number(resolvedMarker.ratio.toFixed(4))),
                  '--marker-color': resolvedMarker.color,
                } as React.CSSProperties
              }
              className={cn(
                'absolute top-0 h-4 w-1.5 rounded-full ring-2 ring-paper',
                FOCUS_RING,
              )}
            />
          </Tooltip>
        ) : null}
      </div>

      {showLegend ? (
        <ul
          data-slot="category-bar-legend"
          aria-hidden="true"
          className="m-0 flex list-none flex-row flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-ink-soft"
        >
          {valid.map((seg, index) => (
            <li key={seg.key} className="flex items-center gap-2">
              <span
                data-slot="category-bar-swatch"
                style={{ '--swatch-color': colors[index]! } as React.CSSProperties}
                className={cn(
                  'size-2 shrink-0 bg-(--swatch-color) ring-1 ring-ink/10 ring-inset',
                  swatchShapeClass(styles[index]!.shape),
                )}
              />
              <span>{seg.label}</span>
              <span className="font-numeric text-ink-mute">{format(seg.cleanValue)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </figure>
  )
}
