// What changed since the last scan, checkpoint or period, one item per row inside a single raised card: a heading row
// with an icon and optional period/context at the end, followed by hairline-separated definition rows pairing each
// label with a tinted direction/state mark (`good`, `bad`, `warning`, `neutral`) and its readable change text.
// Adapts to narrow containers via a container query in `theme.css` so each label stacks above its change without
// clipping numbers, uses Sigrid's own tokens, icons across all packs, tabular figures, logical RTL spacing, forced-
// colors elevation borders and English/Italian words. With motion on, a row added after the first paint fades in
// (the chunk's `arrive`): the rows there at first paint are still, and a removed row goes at once.
'use client'

import * as React from 'react'
import { FOCUS_RING_INSET } from '../lib/focus'
import { Icon, isIconName, type IconName } from '../icons'
import { useMotion, useSteadyMotion } from '../internal/motion'
import { cn } from '../lib/utils'
import { useWords } from '../words'

/** Semantic tone of a single change row. */
export type ChangeTone = 'good' | 'bad' | 'warning' | 'neutral'

/** Arrow direction for `good` and `bad` rows. Defaults to `up` for `good` and `down` for `bad`. */
export type ChangeDirection = 'up' | 'down'

/** One metric or state delta shown in `ChangeSummary`. */
export type MetricChange = {
  /** Optional stable identifier. Falls back to label + index. */
  readonly id?: string | undefined
  /** Open the detail from the whole row. Omit for a plain fact. */
  readonly onOpen?: (() => void) | undefined
  /** What is being measured or tracked («Installed copies», «Active version»). */
  readonly label: string
  /** What happened, in words and figures («Up 6.1% to 18.2K», «2 shadowed by PATH»). */
  readonly change: string
  /** Optional quiet second line under `change` (a path, version range or hint). */
  readonly detail?: string | undefined
  /** `good`: success arrow, `bad`: destructive arrow, `warning`: warning alert mark, `neutral`: muted dash. */
  readonly tone?: ChangeTone | undefined
  /** Arrow direction when `tone` is `good` or `bad`. Defaults to `up` for `good` and `down` for `bad`. */
  readonly direction?: ChangeDirection | undefined
}

export type ChangeSummaryProps = {
  /** Card heading. Absent: the toolkit's localized «What's changed» / «Cosa è cambiato». */
  title?: string | undefined
  /** Short muted context at the end of the heading («This week», «After scan»). */
  period?: string | undefined
  /** Leading 16px icon in the header: a Sigrid `IconName` or custom node. Defaults to `stats`. */
  icon?: IconName | React.ReactNode | undefined
  /** The rows to display, in order. */
  changes: readonly MetricChange[]
  /** `'raised'` (default): standalone card. `'plain'`: omits the outer card surface when nested inside a `Card` (R4). */
  variant?: 'raised' | 'plain' | undefined
  /** Rows added after the first paint fade in. Absent: follows `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

const TONE_CLASS: Record<ChangeTone, string> = {
  good: 'bg-success-soft text-success',
  bad: 'bg-destructive-soft text-destructive',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-ink/6 text-ink-mute',
}

function resolveTone(tone: ChangeTone | undefined): ChangeTone {
  return tone === 'good' || tone === 'bad' || tone === 'warning' ? tone : 'neutral'
}

/** Compact summary card showing what changed since the last scan, run or period, one item per hairline row. */
function ChangeSummary({ title, period, icon, changes, variant = 'raised', animated, className }: ChangeSummaryProps) {
  const words = useWords().changeSummary
  // The rows become Motion's with the chunk: a row's link or button keeps the focus while the chunk arrives.
  const [root, setRoot] = React.useState<HTMLElement | null>(null)
  const motion = useSteadyMotion(useMotion(animated), root)
  const Row = motion ? motion.m.div : 'div'
  const Rows = motion ? motion.MotionRoot : React.Fragment
  // The rows drawn when the fade became possible are still (nothing moves at first paint); a row added later fades in.
  const later = React.useRef(false)
  React.useEffect(() => void (later.current = motion !== null), [motion])
  const heading = title ?? words.defaultTitle
  const headerIcon =
    icon === undefined ? (
      <Icon name="stats" className="size-4" />
    ) : typeof icon === 'string' && isIconName(icon) ? (
      <Icon name={icon} className="size-4" />
    ) : (
      icon
    )

  return (
    <section
      ref={setRoot}
      data-slot="change-summary"
      data-variant={variant}
      aria-label={heading}
      className={cn(
        'w-full min-w-0 overflow-hidden text-ink',
        variant === 'raised' && 'rounded-lg bg-raised shadow-xs',
        className,
      )}
    >
      <header
        data-slot="change-summary-head"
        className={cn('flex min-h-11 items-center justify-between gap-3 py-2', variant === 'raised' ? 'px-4' : 'px-0')}
      >
        <span data-slot="change-summary-title" className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
          <span data-slot="change-summary-icon" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute">
            {headerIcon}
          </span>
          <span dir="auto" title={heading} className="min-w-0 truncate">
            {heading}
          </span>
        </span>
        {period ? (
          <span
            data-slot="change-summary-period"
            dir="auto"
            title={period}
            className="max-w-1/2 shrink truncate text-2xs text-ink-mute tabular-nums"
          >
            {period}
          </span>
        ) : null}
      </header>

      {changes.length > 0 ? (
        <dl data-slot="change-summary-list" className="m-0">
          <Rows>{changes.map((item, index) => {
            const tone = resolveTone(item.tone)
            const direction: ChangeDirection = item.direction ?? (tone === 'bad' ? 'down' : 'up')
            const markIcon: IconName =
              tone === 'warning' ? 'alert' : tone === 'neutral' ? 'minus' : direction === 'down' ? 'moveDown' : 'moveUp'
            const srTone =
              tone === 'warning'
                ? words.attention
                : tone === 'neutral'
                  ? undefined
                  : direction === 'down'
                    ? words.down
                    : words.up

            return (
              <Row
                key={item.id ?? `${index}-${item.label}`}
                {...(later.current ? motion?.arrive('row-enter') : null)}
                data-slot="change-summary-row"
                data-tone={tone}
                className={cn(
                  'border-t border-line py-3 pointer-coarse:min-h-13',
                  variant === 'raised' ? 'px-4' : 'px-0',
                  item.onOpen && 'relative hover:bg-ink/5',
                )}
              >
                <dt
                  data-slot="change-summary-label"
                  dir="auto"
                  title={item.label}
                  className="min-w-0 truncate text-start text-sm font-medium text-ink"
                >
                  {item.onOpen ? (
                    <button type="button" data-slot="change-summary-open" aria-label={words.openItem(item.label)}
                      className={cn('flex w-full min-w-0 cursor-pointer items-center gap-1 text-start after:absolute after:inset-0', FOCUS_RING_INSET)}
                      onClick={item.onOpen}>
                      <span className="truncate">{item.label}</span>
                      <Icon name="chevronRight" aria-hidden="true" className="size-3.5 shrink-0 rtl:rotate-180" />
                    </button>
                  ) : item.label}
                </dt>
                <dd data-slot="change-summary-change" className="m-0 flex min-w-0 items-start gap-2 text-sm text-ink-soft">
                  <span
                    data-slot="change-summary-trend"
                    data-tone={tone}
                    aria-hidden="true"
                    // design-check-ignore-next-line dimension-value: the 20px mark centred on the first line, 20px with a pointer and 24px with a finger
                    className={cn('mt-[calc((1lh-1.25rem)/2)] inline-flex size-5 shrink-0 items-center justify-center rounded-sm', TONE_CLASS[tone])}
                  >
                    <Icon name={markIcon} className="size-3.5" />
                  </span>
                  {srTone ? <span className="sr-only">{srTone}: </span> : null}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      data-slot="change-summary-text"
                      dir="auto"
                      title={item.change}
                      className="font-numeric min-w-0 text-start whitespace-pre-line wrap-anywhere"
                    >
                      {item.change}
                    </span>
                    {item.detail ? (
                      <span
                        data-slot="change-summary-detail"
                        dir="auto"
                        title={item.detail}
                        className="min-w-0 text-start text-2xs text-ink-mute wrap-anywhere"
                      >
                        {item.detail}
                      </span>
                    ) : null}
                  </span>
                </dd>
              </Row>
            )
          })}</Rows>
        </dl>
      ) : null}
    </section>
  )
}

export { ChangeSummary }
