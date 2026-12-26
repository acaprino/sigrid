// Hierarchical timeline waterfall of an agent run: every agent, sub-agent, LLM call and tool call plotted as a bar on
// an auto-scaling time axis, with recursive cost and token roll-ups, slowest finished call marking, collapsed parent
// child-ticks, WAI-ARIA tree roving-tabindex navigation, and an inspectable Sigrid `Dialog` showing input, output,
// error, model, tokens and cost. Adapts via container queries (stacked rows under 560px, hidden detail under 360px),
// uses Sigrid tokens, harmony/semantic tints, forced-colors rules, non-looping live marks and EN/IT words.
'use client'

import * as React from 'react'
import { CopyButton } from '../components/copy-button'
import { DescriptionList, type DescriptionItem } from '../components/description-list'
import { Dialog } from '../components/Dialog'
import { Icon, type IconName } from '../icons'
import { moves, useMotionState } from '../internal/motion'
import {
  collectDescendants,
  computeAxisScale,
  computeTraceRollups,
  findSlowestSpanId,
  flattenTrace,
  formatTraceCost,
  formatTraceDuration,
  isTimelessSpan,
  maxSpanEnd,
  spanBarGeometry,
  traceHasFailed,
  traceHasRunning,
  type TraceSpanKind,
  type TraceSpanStatus,
} from '../internal/trace-waterfall-model'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Badge } from '../primitives/badge'
import { Dot } from '../primitives/dot'
import { useLocale, useWords } from '../words'

export type { TraceSpanKind, TraceSpanStatus }

/** One span in a `TraceWaterfall` execution tree. Times (`start`, `end`) are ms from run start. */
export type TraceSpan = {
  readonly id: string
  readonly name: string
  readonly kind: TraceSpanKind
  readonly status: TraceSpanStatus
  /** Milliseconds from start of the run. */
  readonly start: number
  /** Milliseconds from start of the run. Omit while `status === 'running'`. */
  readonly end?: number | undefined
  /** Short muted context beside the name (model name, search query, file path). */
  readonly detail?: string | undefined
  /** The app's own word for what the span is («Step», «Action»), in place of the word of its `kind`. */
  readonly kindLabel?: string | undefined
  /** The app's own word for its state («Up to date», «Waiting for your answer»), in place of the word of its `status`. */
  readonly statusLabel?: string | undefined
  /** Optional custom 14px icon or logo. Defaults to a Sigrid icon for `kind`. */
  readonly icon?: React.ReactNode
  readonly model?: string | undefined
  readonly tokensIn?: number | undefined
  readonly tokensOut?: number | undefined
  /** Span's own cost (parent agents add up their children automatically). */
  readonly cost?: number | undefined
  readonly input?: string | undefined
  readonly output?: string | undefined
  readonly error?: string | undefined
  readonly children?: readonly TraceSpan[] | undefined
}

export type TraceWaterfallProps = {
  /** Root span of the run tree. */
  root: TraceSpan
  /** Controlled elapsed clock in ms from run start (useful for demos and replays). */
  now?: number | undefined
  /** Epoch ms when the run began; ticks an internal clock while any span is running if `now` is absent. */
  startedAt?: number | undefined
  /** Controlled ids of collapsed parent spans. */
  collapsed?: readonly string[] | undefined
  /** Initial collapsed span ids when uncontrolled. */
  defaultCollapsed?: readonly string[] | undefined
  onCollapsedChange?: ((ids: string[]) => void) | undefined
  /** Controlled id of the span whose details dialog is open. */
  openId?: string | null | undefined
  /** Initial open span id when uncontrolled. */
  defaultOpenId?: string | null | undefined
  onOpenChange?: ((id: string | null, span?: TraceSpan) => void) | undefined
  /** Mark the slowest finished LLM or tool call with a «Slowest» tag. Default `true`. */
  markSlowest?: boolean | undefined
  /** Shortest time window on the axis in ms. Default `10000`. */
  minRange?: number | undefined
  /** Custom cost formatter. Defaults to USD formatting (e.g. `$0.042`). */
  formatCost?: ((amount: number) => string) | undefined
  /** Heading in the summary bar. Absent: localized «Trace» / «Traccia». */
  title?: string | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

const KIND_ICON: Record<TraceSpanKind, IconName> = {
  agent: 'ai',
  subagent: 'threads',
  llm: 'comment',
  tool: 'wrench',
}

function findSpanById(node: TraceSpan, id: string): TraceSpan | undefined {
  if (node.id === id) return node
  for (const child of node.children ?? []) {
    const found = findSpanById(child, id)
    if (found) return found
  }
  return undefined
}

/** Hierarchical execution waterfall with live/completed span bars, cost/token roll-ups, tree keyboarding and details dialog. */
function TraceWaterfall({
  root,
  now: nowProp,
  startedAt,
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  openId: openIdProp,
  defaultOpenId = null,
  onOpenChange,
  markSlowest = true,
  minRange = 10_000,
  formatCost: formatCostProp,
  title,
  animated,
  className,
}: TraceWaterfallProps) {
  const words = useWords().traceWaterfall
  const locale = useLocale()
  const formatCost = formatCostProp ?? ((amount: number) => formatTraceCost(amount, locale))
  const durationLabel = (ms: number) => formatTraceDuration(ms, locale)
  const { motion, allowed: motionAllowed } = useMotionState(animated)
  // Only the pressed branch needs a spring. Arrow-key navigation changes direction immediately.
  const [turning, setTurning] = React.useState<string | null>(null)

  const [collapsedState, setCollapsedState] = React.useState<readonly string[]>(defaultCollapsed)
  const collapsedList = collapsedProp ?? collapsedState
  const collapsedSet = React.useMemo(() => new Set(collapsedList), [collapsedList])

  const [openIdState, setOpenIdState] = React.useState<string | null>(defaultOpenId)
  const openId = openIdProp !== undefined ? openIdProp : openIdState

  const setCollapsed = (next: string[]) => {
    if (collapsedProp === undefined) setCollapsedState(next)
    onCollapsedChange?.(next)
  }

  const toggleCollapse = (spanId: string) => {
    const next = collapsedSet.has(spanId)
      ? collapsedList.filter((id) => id !== spanId)
      : [...collapsedList, spanId]
    setCollapsed(next)
  }

  const setOpenSpan = (span: TraceSpan | null) => {
    const nextId = span?.id ?? null
    if (openIdProp === undefined) setOpenIdState(nextId)
    onOpenChange?.(nextId, span ?? undefined)
  }

  const running = React.useMemo(() => traceHasRunning(root), [root])
  const failed = React.useMemo(() => traceHasFailed(root), [root])

  const [clockMs, setClockMs] = React.useState<number>(() =>
    startedAt !== undefined ? Math.max(0, Date.now() - startedAt) : 0,
  )
  React.useEffect(() => {
    if (!running || nowProp !== undefined || startedAt === undefined) return
    const tick = () => setClockMs(Math.max(0, Date.now() - startedAt))
    tick()
    const timer = setInterval(tick, 100)
    return () => clearInterval(timer)
  }, [running, nowProp, startedAt])

  const effectiveNow = nowProp !== undefined ? nowProp : running ? clockMs : maxSpanEnd(root, 0)
  const maxEnd = React.useMemo(() => maxSpanEnd(root, effectiveNow), [root, effectiveNow])
  const { range, ticks } = React.useMemo(() => computeAxisScale(maxEnd, minRange), [maxEnd, minRange])
  const rollups = React.useMemo(() => computeTraceRollups(root), [root])
  const rows = React.useMemo(() => flattenTrace(root, collapsedSet, rollups), [root, collapsedSet, rollups])
  const slowestId = React.useMemo(() => (markSlowest ? findSlowestSpanId(root) : null), [root, markSlowest])

  const rootRollup = rollups.get(root.id)
  const totalTokens = (rootRollup?.tokensIn ?? 0) + (rootRollup?.tokensOut ?? 0)
  const runState: 'live' | 'failed' | 'done' = running ? 'live' : failed ? 'failed' : 'done'

  // Announce run status transitions politely (skip first paint unless running).
  const [announcement, setAnnouncement] = React.useState('')
  const prevRunStateRef = React.useRef<'live' | 'failed' | 'done' | null>(null)
  React.useEffect(() => {
    const prev = prevRunStateRef.current
    prevRunStateRef.current = runState
    if (prev === null || prev === runState) return
    if (runState === 'live') setAnnouncement(words.announceLive)
    else if (runState === 'failed') setAnnouncement(words.announceFailed)
    else setAnnouncement(words.announceDone)
  }, [runState, words])

  // Roving tabindex across visible tree rows.
  const [focusedId, setFocusedId] = React.useState<string>(root.id)
  const activeFocusedId = rows.some((row) => row.span.id === focusedId) ? focusedId : (rows[0]?.span.id ?? root.id)
  const rowRefs = React.useRef<Map<string, HTMLDivElement>>(new Map())

  const focusRow = (id: string) => {
    setFocusedId(id)
    queueMicrotask(() => rowRefs.current.get(id)?.focus())
  }

  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    const row = rows[index]
    if (!row) return
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    if (turning !== null) setTurning(null)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = rows[index + 1]
      if (next) focusRow(next.span.id)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const prev = rows[index - 1]
      if (prev) focusRow(prev.span.id)
    } else if (event.key === 'Home') {
      event.preventDefault()
      if (rows[0]) focusRow(rows[0].span.id)
    } else if (event.key === 'End') {
      event.preventDefault()
      const last = rows[rows.length - 1]
      if (last) focusRow(last.span.id)
    } else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault()
      if (row.hasChildren) {
        if (row.collapsed) toggleCollapse(row.span.id)
        else {
          const firstChild = rows[index + 1]
          if (firstChild && firstChild.parentId === row.span.id) focusRow(firstChild.span.id)
        }
      }
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault()
      if (row.hasChildren && !row.collapsed) {
        toggleCollapse(row.span.id)
      } else if (row.parentId) {
        focusRow(row.parentId)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpenSpan(openId === row.span.id ? null : row.span)
    }
  }

  const statusWordOf = (status: TraceSpanStatus) =>
    status === 'running' ? words.live : status === 'failed' ? words.failed : status === 'pending' ? words.pending : status === 'skipped' ? words.skipped : words.done
  const heading = title ?? words.defaultTitle
  const subtitle = root.input ?? root.name
  const openSpan = openId ? findSpanById(root, openId) : undefined
  const openRollup = openSpan ? rollups.get(openSpan.id) : undefined
  const numberFormat = React.useMemo(() => new Intl.NumberFormat(locale), [locale])
  const nowPct = running && range > 0 ? Math.min(100, Math.max(0, (effectiveNow / range) * 100)) : null

  const detailItems: DescriptionItem[] = openSpan
    ? [
        ...(isTimelessSpan(openSpan) ? [] : [
          { name: words.startOffset, value: durationLabel(openSpan.start) },
          {
            name: words.duration,
            value: durationLabel(
              Math.max(0, (openSpan.status === 'running' ? effectiveNow : (openSpan.end ?? openSpan.start)) - openSpan.start),
            ),
          },
        ]),
        ...(openSpan.model ? [{ name: words.model, value: openSpan.model }] : []),
        ...(openRollup?.hasTokens
          ? [
              {
                name: words.tokens,
                value: `${numberFormat.format(openRollup.tokensIn)} in · ${numberFormat.format(openRollup.tokensOut)} out`,
              },
            ]
          : []),
        ...(openRollup?.hasCost ? [{ name: words.cost, value: formatCost(openRollup.cost) }] : []),
      ]
    : []

  return (
    <section
      data-slot="trace-waterfall"
      data-status={runState}
      data-animated={motionAllowed ? '' : undefined}
      aria-label={heading}
      className={cn(
        'w-full min-w-0 overflow-hidden rounded-lg bg-raised text-ink shadow-xs',
        className,
      )}
    >
      {/* Summary bar */}
      <header
        data-slot="trace-waterfall-head"
        className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <h3 className="m-0 shrink-0 text-sm font-medium text-ink">{heading}</h3>
          {subtitle ? (
            <span dir="auto" title={subtitle} className="min-w-0 truncate text-xs text-ink-mute">
              {subtitle}
            </span>
          ) : null}
        </div>

        <div data-slot="trace-waterfall-summary" className="font-numeric flex flex-wrap items-center gap-3 text-2xs text-ink-soft tabular-nums">
          <span
            data-slot="trace-waterfall-state"
            className={cn(
              'inline-flex items-center gap-2 font-medium',
              runState === 'live' && 'text-spot-ink',
              runState === 'done' && 'text-success',
              runState === 'failed' && 'text-destructive',
            )}
          >
            {runState === 'live' ? <Dot tone="spot" /> : null}
            {runState === 'done' ? <Icon name="checkCircle" aria-hidden="true" className="size-3.5" /> : null}
            {runState === 'failed' ? <Icon name="error" aria-hidden="true" className="size-3.5" /> : null}
            {words[runState]}
          </span>
          <span dir="ltr" className="text-ink-mute">
            {durationLabel(maxEnd)}
          </span>
          {rootRollup?.hasTokens ? (
            <span dir="ltr" className="text-ink-mute">
              {numberFormat.format(totalTokens)} tok
            </span>
          ) : null}
          {rootRollup?.hasCost ? (
            <span dir="ltr" className="font-medium text-ink">
              {formatCost(rootRollup.cost)}
            </span>
          ) : null}
        </div>
      </header>

      {/* Time axis (wide containers) */}
      <div
        data-slot="trace-waterfall-axis"
        aria-hidden="true"
        className="border-b border-line px-4 py-2 text-2xs text-ink-mute"
      >
        <span />
        <div data-slot="trace-waterfall-scale" className="font-numeric relative flex items-center justify-between tabular-nums">
          {ticks.map((tick, idx) => (
            <span key={idx} dir="ltr">
              {durationLabel(tick)}
            </span>
          ))}
        </div>
        <span />
      </div>

      {/* Tree rows */}
      <div role="tree" aria-label={heading} data-slot="trace-waterfall-tree" className="min-w-0 divide-y divide-line/60">
        {rows.map((row, index) => {
          const { span } = row
          const endMs = span.status === 'running' ? Math.max(span.start, effectiveNow) : (span.end ?? span.start)
          const durationMs = Math.max(0, endMs - span.start)
          const { startPct, widthPct } = spanBarGeometry(span.start, endMs, range)
          const isSlowest = slowestId !== null && span.id === slowestId
          const isFocused = span.id === activeFocusedId
          const isOpen = openId === span.id
          const costText = row.rollup.hasCost ? formatCost(row.rollup.cost) : null
          const timeless = isTimelessSpan(span)
          const statusWord = span.statusLabel ?? statusWordOf(span.status)
          const durationText = timeless ? statusWord : durationLabel(durationMs)
          const rowAriaLabel = [
            span.name,
            span.kindLabel ?? words.kinds[span.kind],
            statusWord,
            timeless ? null : `${words.startOffset}: ${durationLabel(span.start)}`,
            timeless ? null : durationText,
            costText,
            isSlowest ? words.slowest : null,
          ]
            .filter(Boolean)
            .join(', ')

          const collapsedChildren = row.collapsed ? collectDescendants(span) : []

          return (
            <div
              key={span.id}
              ref={(node) => {
                if (node) rowRefs.current.set(span.id, node)
                else rowRefs.current.delete(span.id)
              }}
              role="treeitem"
              aria-level={row.level}
              aria-expanded={row.hasChildren ? !row.collapsed : undefined}
              aria-selected={isOpen}
              aria-label={rowAriaLabel}
              tabIndex={isFocused ? 0 : -1}
              data-slot="trace-waterfall-row"
              data-kind={span.kind}
              data-status={span.status}
              data-selected={isOpen ? '' : undefined}
              onFocus={() => setFocusedId(span.id)}
              onKeyDown={(event) => handleRowKeyDown(event, index)}
              onClick={() => setOpenSpan(span)}
              className={cn(
                'min-h-10 cursor-pointer px-4 py-2 hover:bg-ink/4 not-has-[button:active]:active:bg-ink/9 pointer-coarse:min-h-11',
                EASE_COLOURS,
                isOpen && 'bg-selected text-selected-ink',
                FOCUS_RING_INSET,
              )}
            >
              {/* Span identity column */}
              <div
                data-slot="trace-waterfall-label"
                style={{ '--wf-depth': String(row.level - 1) } as React.CSSProperties}
                className="flex min-w-0 items-center gap-2"
              >
                {row.hasChildren ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={row.collapsed ? words.expand(span.name) : words.collapse(span.name)}
                    onPointerDown={motion ? (event) => {
                      if (event.button === 0) setTurning(moves('reveal') ? span.id : null)
                    } : undefined}
                    onClick={(event) => {
                      event.stopPropagation()
                      toggleCollapse(span.id)
                    }}
                    className="relative inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-ink-mute hover:bg-ink/6 hover:text-ink active:bg-ink/10 pointer-fine:after:absolute pointer-fine:after:-inset-1 pointer-fine:after:content-[''] pointer-coarse:size-11"
                  >
                    <span aria-hidden="true" className="pointer-events-none inline-flex">
                      {motion && turning === span.id ? (
                        <motion.Turn open={!row.collapsed}><Icon name="chevron" className="size-3" /></motion.Turn>
                      ) : (
                        <Icon name="chevron" className={cn('size-3', row.collapsed ? 'rtl:-scale-x-100' : 'rotate-90')} />
                      )}
                    </span>
                  </button>
                ) : (
                  <span aria-hidden="true" className="inline-flex size-5 shrink-0 pointer-coarse:size-11" />
                )}

                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex size-4 shrink-0 items-center justify-center',
                    span.status === 'failed'
                      ? 'text-destructive'
                      : span.kind === 'llm'
                        ? 'text-accent'
                        : span.kind === 'tool'
                          ? 'text-info'
                          : 'text-ink-mute',
                  )}
                >
                  {span.status === 'failed' ? <Icon name="error" className="size-3.5" /> : span.icon ?? <Icon name={KIND_ICON[span.kind]} className="size-3.5" />}
                </span>

                <span dir="auto" title={span.name} className="min-w-0 truncate text-xs font-medium text-ink">
                  {span.name}
                </span>

                {span.detail ? (
                  <span
                    data-slot="trace-waterfall-detail"
                    dir="auto"
                    title={span.detail}
                    className="min-w-0 truncate text-2xs text-ink-mute"
                  >
                    {span.detail}
                  </span>
                ) : null}

                {isSlowest ? (
                  <Badge variant="secondary" tone="warning">
                    {words.slowest}
                  </Badge>
                ) : null}
              </div>

              {/* Timeline bar column */}
              <div data-slot="trace-waterfall-track" aria-hidden="true" className="relative flex h-5 min-w-0 items-center">
                {/* Quiet quarter-grid hairlines */}
                <span className="pointer-events-none absolute inset-y-0 start-1/4 w-px bg-line/60" />
                <span className="pointer-events-none absolute inset-y-0 start-1/2 w-px bg-line/60" />
                <span className="pointer-events-none absolute inset-y-0 start-3/4 w-px bg-line/60" />

                {/* Span bar */}
                {timeless ? null : <span
                  data-slot="trace-waterfall-bar"
                  data-kind={span.kind}
                  data-status={span.status}
                  style={
                    {
                      '--wf-start': `${startPct}%`,
                      '--wf-width': `${widthPct}%`,
                    } as React.CSSProperties
                  }
                >
                  {collapsedChildren.map((child) => {
                    const childEnd = child.status === 'running' ? Math.max(child.start, effectiveNow) : (child.end ?? child.start)
                    const spanDur = Math.max(1, endMs - span.start)
                    const relStart = Math.max(0, Math.min(100, ((child.start - span.start) / spanDur) * 100))
                    const relWidth = Math.max(2, Math.min(100 - relStart, ((childEnd - child.start) / spanDur) * 100))
                    return (
                      <span
                        key={child.id}
                        data-slot="trace-waterfall-child-mark"
                        data-status={child.status}
                        style={
                          {
                            '--wf-start': `${relStart}%`,
                            '--wf-width': `${relWidth}%`,
                          } as React.CSSProperties
                        }
                      />
                    )
                  })}
                </span>}

                {/* Live "now" hairline */}
                {nowPct !== null ? (
                  <span
                    data-slot="trace-waterfall-now"
                    style={{ '--wf-start': `${nowPct}%` } as React.CSSProperties}
                  />
                ) : null}
              </div>

              {/* Trailing duration and cost */}
              <div
                data-slot="trace-waterfall-metrics"
                className="font-numeric flex min-w-0 flex-wrap items-center justify-end gap-x-2 text-2xs tabular-nums"
              >
                <span dir={timeless ? undefined : 'ltr'} className={cn(span.status === 'failed' ? 'font-medium text-destructive' : timeless ? 'text-ink-mute' : 'text-ink-soft')}>
                  {durationText}
                </span>
                {costText ? (
                  <span dir="ltr" className="min-w-0 text-ink-mute wrap-anywhere">
                    {costText}
                  </span>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      {/* Inspectable span details dialog */}
      <Dialog
        open={openSpan !== undefined}
        onOpenChange={(next) => {
          if (!next) setOpenSpan(null)
        }}
        title={openSpan?.name ?? ''}
        description={openSpan?.detail}
        animated={animated}
      >
        {openSpan ? (
          <div data-slot="trace-waterfall-dialog-body" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{openSpan.kindLabel ?? words.kinds[openSpan.kind]}</Badge>
              <Badge
                variant="secondary"
                tone={openSpan.status === 'failed' ? 'danger' : openSpan.status === 'running' ? 'spot' : isTimelessSpan(openSpan) ? undefined : 'success'}
              >
                {openSpan.statusLabel ?? statusWordOf(openSpan.status)}
              </Badge>
              {slowestId === openSpan.id ? (
                <Badge variant="secondary" tone="warning">
                  {words.slowest}
                </Badge>
              ) : null}
            </div>

            <DescriptionList aria-label={openSpan.name} items={detailItems} />

            {openSpan.error ? (
              <div className="flex items-start gap-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
                <Icon name="error" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p dir="auto" className="m-0 min-w-0 flex-1 wrap-anywhere">
                  {openSpan.error}
                </p>
              </div>
            ) : null}

            {openSpan.input ? (
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-medium text-ink-mute">{words.input}</span>
                  <CopyButton value={openSpan.input} size="icon-xs" animated={animated} />
                </div>
                <pre
                  tabIndex={0}
                  aria-label={words.input}
                  className={cn(
                    'm-0 max-h-48 overflow-auto overscroll-x-contain overscroll-held rounded-md bg-paper-2 p-3 font-mono text-2xs text-ink whitespace-pre-wrap wrap-anywhere',
                    FOCUS_RING_INSET,
                  )}
                >
                  {openSpan.input}
                </pre>
              </div>
            ) : null}

            {openSpan.output ? (
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xs font-medium text-ink-mute">{words.output}</span>
                  <CopyButton value={openSpan.output} size="icon-xs" animated={animated} />
                </div>
                <pre
                  tabIndex={0}
                  aria-label={words.output}
                  className={cn(
                    'm-0 max-h-48 overflow-auto overscroll-x-contain overscroll-held rounded-md bg-paper-2 p-3 font-mono text-2xs text-ink whitespace-pre-wrap wrap-anywhere',
                    FOCUS_RING_INSET,
                  )}
                >
                  {openSpan.output}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <span data-slot="trace-waterfall-sr" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  )
}

export { TraceWaterfall }
