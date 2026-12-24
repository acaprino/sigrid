// Ranked horizontal proportional bars (`BarList`), inspired by Tremor Raw `BarList` and built on Sigrid's theme
// engine with zero Recharts dependency. Each row pairs a full-width readable label (with optional leading icon or safe
// link) over a quiet `hueScale` / accent fill and a trailing column of tabular figures (`font-numeric`, R5), with
// optional percentage shares, sorting and `aria-pressed` toggle selection for dashboard cross-filtering.
import * as React from 'react'
import { hueScale, type HueName } from '../hues'
import { Icon, isIconName, type IconName } from '../icons'
import { useChartLook } from '../internal/chart-scheme'
import { watchEllipsis } from '../internal/typography'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import type { TonePreset } from '../theme-engine'
import { useLocale, useWords } from '../words'

export type BarListSortOrder = 'descending' | 'ascending' | 'none'

export type BarListItem = {
  /** Stable identifier used for keys and `selected` / `onSelect`. Absent: falls back to `label`. */
  id?: string | undefined
  /** Visible row label («/docs/getting-started», «Claude Sonnet 4»). */
  label: string
  /** Numeric magnitude driving bar length and sorting (negative or non-finite values clamp to 0). */
  value: number
  /** Optional leading semantic icon (`IconName`) or custom visual node. */
  icon?: IconName | React.ReactNode | undefined
  /** Optional safe destination URL (`https:`, `http:`, `mailto:`, `/` or `#`), used when `onSelect` is absent. */
  href?: string | undefined
  /** Open `href` in a new tab with `rel="noopener noreferrer"`. Default false. */
  external?: boolean | undefined
  /** Optional named Sigrid hue (`hueScale`) for this row's bar. Absent: uses the list's `hue` or theme accent wash. */
  hue?: HueName | undefined
}

export type BarListProps = {
  /** Accessible name of the ranked list («Top pages by views»). */
  'aria-label'?: string | undefined
  /** Ranked entries to render. */
  items: readonly BarListItem[]
  /** Sort order by `value`. Default `'descending'`. */
  sortOrder?: BarListSortOrder | undefined
  /** Format each row's numeric value. Absent: locale number formatting. */
  formatValue?: ((value: number, item: BarListItem) => string) | undefined
  /** Append each row's percentage share beside its formatted value. Default false. */
  showShare?: boolean | undefined
  /** Reference total for percentage share (and bar scale when larger than the maximum item). Absent: sum/max of `items`. */
  total?: number | undefined
  /** Optional named Sigrid hue (`hueScale`) for bars without an item `hue`. Absent: quiet theme accent wash. */
  hue?: HueName | undefined
  /** Tone preset when a named `hue` is resolved. Absent: follows active theme's `data-tone`. */
  tone?: TonePreset | undefined
  /** Currently selected row id (or `label` when `id` is omitted). */
  selected?: string | null | undefined
  /** Toggle row selection (`aria-pressed`), passing `null` when the active row is pressed again. */
  onSelect?: ((id: string | null) => void) | undefined
  className?: string | undefined
}

function isSafeHref(href: string | undefined): href is string {
  if (!href) return false
  const trimmed = href.trim()
  if (trimmed.startsWith('//')) return false
  return /^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)
}

function clampNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Ranked horizontal proportional bars with inline labels and tabular figures, free of Recharts. */
export function BarList({
  'aria-label': ariaLabel,
  items,
  sortOrder = 'descending',
  formatValue,
  showShare = false,
  total,
  hue,
  tone,
  selected,
  onSelect,
  className,
}: BarListProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const words = useWords().chart
  const locale = useLocale()
  const { scheme, tone: activeTone } = useChartLook(rootRef, false)
  const resolvedTone = tone ?? activeTone

  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format,
    [locale],
  )

  const normalized = React.useMemo(() => {
    const mapped = items.map((item, index) => ({
      item,
      id: item.id ?? item.label,
      rowKey: item.id ?? `${item.label}-${index}`,
      cleanValue: clampNonNegative(item.value),
    }))
    if (sortOrder === 'none') return mapped
    return [...mapped].sort((a, b) =>
      sortOrder === 'ascending' ? a.cleanValue - b.cleanValue : b.cleanValue - a.cleanValue,
    )
  }, [items, sortOrder])

  const { scaleMax, shareBase } = React.useMemo(() => {
    let max = 0
    let sum = 0
    for (const entry of normalized) {
      if (entry.cleanValue > max) max = entry.cleanValue
      sum += entry.cleanValue
    }
    const explicitTotal = total !== undefined && Number.isFinite(total) && total > 0 ? total : undefined
    return {
      scaleMax: explicitTotal !== undefined && explicitTotal > max ? explicitTotal : max,
      shareBase: explicitTotal !== undefined && explicitTotal >= sum ? explicitTotal : sum,
    }
  }, [normalized, total])

  // Ease bar width changes only when data mutates after initial mount, never on first paint.
  const signature = normalized.map((entry) => `${entry.id}:${entry.cleanValue}`).join('|')
  const prevSigRef = React.useRef(signature)
  const [moving, setMoving] = React.useState(false)
  if (prevSigRef.current !== signature) {
    prevSigRef.current = signature
    if (!moving) setMoving(true)
  }

  return (
    <div
      ref={rootRef}
      data-slot="bar-list"
      data-moving={moving ? '' : undefined}
      className={cn('w-full min-w-0', className)}
    >
      {normalized.length === 0 ? (
        <div
          data-slot="bar-list-empty"
          className="flex h-24 w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute"
        >
          {words.empty}
        </div>
      ) : (
        <ul aria-label={ariaLabel} className="m-0 flex list-none flex-col gap-2 p-0">
          {normalized.map(({ item, id, rowKey, cleanValue }) => {
            const pct = scaleMax <= 0 || cleanValue <= 0 ? 0 : Math.min(100, Math.max(2, (cleanValue / scaleMax) * 100))
            const sharePct = shareBase > 0 ? Math.round((cleanValue / shareBase) * 100) : 0
            const formatted = formatValue ? formatValue(cleanValue, item) : numberFormat(cleanValue)
            const rowHue = item.hue ?? hue
            const scale = rowHue ? hueScale(rowHue, resolvedTone, scheme) : null
            const isSelected = selected !== undefined && selected !== null && selected === id
            const hasSelection = selected !== undefined && selected !== null

            const fillStyle = {
              '--bar-width': `${Number(pct.toFixed(2))}%`,
              ...(scale
                ? {
                    '--bar-fill': scale.steps[2],
                    '--bar-hover': scale.steps[3],
                    '--bar-on': scale.steps[4],
                    '--bar-ring': scale.steps[7],
                  }
                : {}),
            } as React.CSSProperties

            const rowStyle = scale ? ({ '--bar-ring': scale.steps[7] } as React.CSSProperties) : undefined

            const leadingIcon =
              typeof item.icon === 'string' && isIconName(item.icon) ? (
                <Icon name={item.icon} className="size-4 shrink-0 text-ink-soft" />
              ) : item.icon ? (
                <span className="inline-flex shrink-0 items-center text-ink-soft">{item.icon}</span>
              ) : null

            const content = (
              <>
                <span
                  aria-hidden="true"
                  data-slot="bar-list-fill"
                  style={fillStyle}
                  className="pointer-events-none absolute inset-y-0 start-0 -z-10 rounded-sm"
                />
                <span
                  data-slot="bar-list-label"
                  className={cn(
                    'flex min-w-0 items-center gap-2',
                    isSelected ? 'font-medium text-ink' : hasSelection ? 'text-ink-soft' : 'text-ink',
                  )}
                >
                  {leadingIcon}
                  <span ref={watchEllipsis} title={item.label} className="truncate">{item.label}</span>
                </span>
                <span
                  data-slot="bar-list-value"
                  className={cn(
                    'shrink-0 whitespace-nowrap font-numeric text-sm',
                    isSelected ? 'font-medium text-ink' : hasSelection ? 'text-ink-soft' : 'text-ink',
                  )}
                >
                  {formatted}
                  {showShare ? <span className="ms-2 text-xs text-ink-soft">{sharePct}%</span> : null}
                </span>
              </>
            )

            const baseRowClass = cn(
              'relative isolate flex min-h-(--control-md) w-full min-w-0 items-center justify-between gap-3 rounded-sm px-2 py-1 text-start text-sm pointer-coarse:min-h-11',
              isSelected && 'ring-1 ring-inset ring-(--bar-ring)',
            )

            if (onSelect) {
              return (
                <li key={rowKey} data-slot="bar-list-item" className="min-w-0">
                  <button
                    type="button"
                    data-slot="bar-list-row"
                    data-selected={isSelected ? '' : undefined}
                    aria-pressed={isSelected}
                    style={rowStyle}
                    onClick={() => onSelect(isSelected ? null : id)}
                    className={cn(baseRowClass, FOCUS_RING, 'cursor-pointer hover:bg-ink/4')}
                  >
                    {content}
                  </button>
                </li>
              )
            }

            const safeHref = isSafeHref(item.href) ? item.href.trim() : null
            if (safeHref) {
              return (
                <li key={rowKey} data-slot="bar-list-item" className="min-w-0">
                  <a
                    href={safeHref}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    data-slot="bar-list-row"
                    data-selected={isSelected ? '' : undefined}
                    style={rowStyle}
                    className={cn(baseRowClass, FOCUS_RING, 'no-underline hover:bg-ink/4')}
                  >
                    {content}
                  </a>
                </li>
              )
            }

            return (
              <li key={rowKey} data-slot="bar-list-item" className="min-w-0">
                <div
                  data-slot="bar-list-row"
                  data-selected={isSelected ? '' : undefined}
                  style={rowStyle}
                  className={baseRowClass}
                >
                  {content}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
