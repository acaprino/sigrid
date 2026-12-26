// The steps of a run on a time scale: one lane per step, each span joined to the next by a line, the present as a line
// across the lanes with the steps to come outlined after it, and the full tint on the spans the time went to. A step
// opens into its parts in place; a span without parts opens a Sigrid `Dialog` with its facts and its error. The scale
// fits the width and never scrolls sideways: under 620px a lane keeps its mark alone and the name goes in the span or
// beside it. WAI-ARIA tree with a roving tabindex, Sigrid tokens, forced-colors rules, EN/IT words and no motion of
// its own. For nested or overlapping calls with costs and tokens use `TraceWaterfall`.
'use client'

import * as React from 'react'
import { DescriptionList, type DescriptionItem } from '../components/description-list'
import { Dialog } from '../components/Dialog'
import { Icon } from '../icons'
import {
  formatRunDuration,
  formatRunTick,
  heaviestSpans,
  layoutRunTimeline,
  placeRunTimelineLabel,
  RUN_TIMELINE_WORD_GAP,
  runTimelineEnd,
  runTimelineState,
  runTimelineTicks,
  type RunTimelineRow,
  type RunTimelineState,
  type RunTimelineStatus,
} from '../internal/run-timeline-model'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Badge, type BadgeTone } from '../primitives/badge'
import { useLocale, useWords } from '../words'

export type { RunTimelineState, RunTimelineStatus }

/** One step of a `RunTimeline`, or one part of a step. Times (`start`, `end`) are ms from the start of the run. */
export type RunTimelineStep = {
  readonly id: string
  readonly name: string
  readonly status: RunTimelineStatus
  /** Milliseconds from the start of the run. Omit while the step waits. */
  readonly start?: number | undefined
  /** Milliseconds from the start of the run. Omit while `status === 'running'`. */
  readonly end?: number | undefined
  /** The 16px mark of a step's lane. Absent: the step's number. A part has none. */
  readonly icon?: React.ReactNode
  /** The app's own word for the state («Already up to date»), in place of the toolkit's. */
  readonly statusLabel?: string | undefined
  /** Short context shown in the details («212 files»). */
  readonly detail?: string | undefined
  /** More facts for the details, after the start and the time it took. */
  readonly facts?: readonly DescriptionItem[] | undefined
  readonly error?: string | undefined
  /** The parts of a step, one level deep. A step with parts opens them; its `detail`, `facts` and `error` are not shown. */
  readonly children?: readonly RunTimelineStep[] | undefined
}

export type RunTimelineProps = {
  /** The steps in the order they run, each after the one before it. */
  steps: readonly RunTimelineStep[]
  /** Controlled elapsed clock in ms from the start of the run (useful for demos and replays). */
  now?: number | undefined
  /** Epoch ms when the run began; ticks an internal clock while a step is running if `now` is absent. */
  startedAt?: number | undefined
  /** Heading of the summary. Absent: localized «Run» / «Esecuzione». */
  title?: string | undefined
  /** What ran, beside the total time («bank-of-anthos · main»). */
  subtitle?: string | undefined
  /** Controlled ids of the steps whose parts are shown. */
  expanded?: readonly string[] | undefined
  /** Initial open steps when uncontrolled. Absent: the step at work. */
  defaultExpanded?: readonly string[] | undefined
  onExpandedChange?: ((ids: string[]) => void) | undefined
  /** Controlled id of the span whose details dialog is open. */
  openId?: string | null | undefined
  /** Initial open span id when uncontrolled. */
  defaultOpenId?: string | null | undefined
  onOpenChange?: ((id: string | null, step?: RunTimelineStep) => void) | undefined
  /** Give the full tint, and the share, to the spans the time went to. Default `true`. */
  markHeaviest?: boolean | undefined
  /** Passed to the details dialog. The lanes themselves do not move. */
  animated?: boolean | undefined
  className?: string | undefined
}

type Measures = { readonly section: number; readonly scale: number; readonly texts: Readonly<Record<string, number>> }
const NO_MEASURES: Measures = { section: 0, scale: 0, texts: {} }

function sameMeasures(a: Measures, b: Measures): boolean {
  if (a.section !== b.section || a.scale !== b.scale) return false
  const keys = Object.keys(b.texts)
  return keys.length === Object.keys(a.texts).length && keys.every((key) => a.texts[key] === b.texts[key])
}

/** The width a lane shows its name from. */
const WIDE_FROM = 620
/** The least px between two moments named on the scale, how far a name stands from its line (as in the stylesheet),
 *  the px kept clear after it, and how far before its line a finished run names its end (as in the stylesheet). */
const TICK_GAP = 72
const TICK_INSET = 4
const TICK_CLEAR = 8
const END_NAME_GAP = 6

const STATE_TONE: Record<RunTimelineState, BadgeTone | undefined> = {
  idle: undefined,
  live: 'spot',
  done: 'success',
  partial: 'warning',
  failed: 'danger',
  stopped: 'warning',
}
const STATUS_TONE: Record<RunTimelineStatus, BadgeTone | undefined> = {
  done: 'success',
  running: 'spot',
  failed: 'danger',
  pending: undefined,
  skipped: undefined,
}

const NAME_STEP = 'text-xs font-medium'
const NAME_PART = 'text-xs'
const WORDS = 'font-numeric text-xs tabular-nums'
const END_NAME = 'font-numeric text-2xs font-medium tabular-nums'
const TICK_NAME = 'font-numeric text-2xs tabular-nums'

/** The mark that leads the words of a failed span: measured like them, since an icon pack draws it at its own size. */
function FailedMark() {
  return <Icon name="error" className="size-3.5 shrink-0" />
}

const px = (value: number): string => `${Math.round(value * 100) / 100}px`

function findStep(steps: readonly RunTimelineStep[], id: string): RunTimelineStep | undefined {
  for (const step of steps) {
    if (step.id === id) return step
    const part = step.children?.find((child) => child.id === id)
    if (part) return part
  }
  return undefined
}

/** The steps of a run on a time scale, with the present, what is still to do and where the time went. */
function RunTimeline({
  steps,
  now: nowProp,
  startedAt,
  title,
  subtitle,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  openId: openIdProp,
  defaultOpenId = null,
  onOpenChange,
  markHeaviest = true,
  animated,
  className,
}: RunTimelineProps) {
  const words = useWords().runTimeline
  const locale = useLocale()
  const duration = (ms: number) => formatRunDuration(ms, locale)
  const percent = React.useMemo(() => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }), [locale])

  const state = React.useMemo(() => runTimelineState(steps), [steps])
  const live = state === 'live'

  const [expandedState, setExpandedState] = React.useState<readonly string[]>(
    () => defaultExpanded ?? steps.filter((step) => step.status === 'running').map((step) => step.id),
  )
  const expandedList = expandedProp ?? expandedState
  const expandedSet = React.useMemo(() => new Set(expandedList), [expandedList])
  const toggle = (id: string) => {
    const next = expandedSet.has(id) ? expandedList.filter((other) => other !== id) : [...expandedList, id]
    if (expandedProp === undefined) setExpandedState(next)
    onExpandedChange?.(next)
  }

  const [openIdState, setOpenIdState] = React.useState<string | null>(defaultOpenId)
  const openId = openIdProp !== undefined ? openIdProp : openIdState
  const setOpenSpan = (span: RunTimelineStep | null) => {
    const nextId = span?.id ?? null
    if (openIdProp === undefined) setOpenIdState(nextId)
    onOpenChange?.(nextId, span ?? undefined)
  }

  const [clockMs, setClockMs] = React.useState<number>(() => (startedAt !== undefined ? Math.max(0, Date.now() - startedAt) : 0))
  React.useEffect(() => {
    if (!live || nowProp !== undefined || startedAt === undefined) return
    const tick = () => setClockMs(Math.max(0, Date.now() - startedAt))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [live, nowProp, startedAt])

  const end = runTimelineEnd(steps, live ? (nowProp ?? clockMs) : undefined)

  // Announce run status transitions politely (skip first paint).
  const [announcement, setAnnouncement] = React.useState('')
  const previousState = React.useRef<RunTimelineState | null>(null)
  React.useEffect(() => {
    const previous = previousState.current
    previousState.current = state
    if (previous === null || previous === state) return
    if (state === 'live') setAnnouncement(words.announceLive)
    else if (state === 'failed') setAnnouncement(words.announceFailed)
    else if (state === 'done' || state === 'partial') setAnnouncement(words.announceDone)
  }, [state, words])

  // The measures the layout needs: the width of the whole part, of the scale, and of every word that may go in a span.
  const sectionRef = React.useRef<HTMLElement>(null)
  const scaleRef = React.useRef<HTMLDivElement>(null)
  const rulerRef = React.useRef<HTMLDivElement>(null)
  const [measures, setMeasures] = React.useState<Measures>(NO_MEASURES)
  const wide = measures.section >= WIDE_FROM

  const heavySteps = React.useMemo(() => (markHeaviest ? heaviestSpans(steps, end) : new Map<string, number>()), [markHeaviest, steps, end])
  const heavyParts = React.useMemo(
    () => (markHeaviest ? heaviestSpans(steps.flatMap((step) => step.children ?? []), end) : new Map<string, number>()),
    [markHeaviest, steps, end],
  )

  const { rows, scale, endX } = React.useMemo(
    () => layoutRunTimeline(steps, expandedSet, end, measures.scale),
    [steps, expandedSet, end, measures.scale],
  )

  const said = (span: RunTimelineStep) => span.statusLabel ?? words.statuses[span.status]
  const texts = rows.map((row) => {
    const { span, box } = row
    const share = (row.parent ? heavyParts : heavySteps).get(span.id)
    const took = box.ghost ? said(span) : duration(Math.max(0, (span.end ?? end) - (span.start ?? 0)))
    const shareText = share !== undefined && share >= 0.1 ? percent.format(share) : null
    return { share, shareText, took, withShare: shareText ? `${took} · ${shareText}` : null }
  })

  const endName = live ? words.now : duration(end)
  const candidateTicks = runTimelineTicks(end, scale, TICK_GAP)
  const ruled = [
    ...rows.flatMap((row, index) => {
      const text = texts[index]!
      const id = row.span.id
      return [
        { key: `${id}|name`, text: row.span.name, className: row.parent ? NAME_PART : NAME_STEP },
        { key: `${id}|took`, text: text.took, className: WORDS },
        ...(text.withShare ? [{ key: `${id}|share`, text: text.withShare, className: WORDS }] : []),
      ]
    }),
    { key: '|end', text: endName, className: END_NAME },
    ...candidateTicks.map((tick) => ({ key: `|tick${tick}`, text: formatRunTick(tick, locale), className: TICK_NAME })),
  ]
  const signature = ruled.map((entry) => `${entry.key}=${entry.text}`).join('\n')

  React.useLayoutEffect(() => {
    const section = sectionRef.current
    const scaleNode = scaleRef.current
    const ruler = rulerRef.current
    if (!section || !scaleNode || !ruler) return
    const half = (value: number) => Math.ceil(value * 2) / 2
    const read = () => {
      const measured: Record<string, number> = {}
      for (const node of Array.from(ruler.children)) {
        measured[node.getAttribute('data-key') ?? ''] = half(node.getBoundingClientRect().width)
      }
      const next: Measures = {
        section: half(section.getBoundingClientRect().width),
        scale: half(scaleNode.getBoundingClientRect().width),
        texts: measured,
      }
      setMeasures((previous) => (sameMeasures(previous, next) ? previous : next))
    }
    read()
    if (typeof ResizeObserver !== 'function') return
    // The ruler changes width when a face arrives, the scale when the lanes change theirs.
    const observer = new ResizeObserver(read)
    observer.observe(section)
    observer.observe(scaleNode)
    observer.observe(ruler)
    return () => observer.disconnect()
  }, [signature])

  const widthOf = (key: string) => measures.texts[key] ?? 0
  // A moment is named where its name ends clear of the name of the end.
  const endNameStart = endX - (live ? widthOf('|end') / 2 : widthOf('|end') + END_NAME_GAP)
  const ticks = candidateTicks.filter((tick) => tick * scale + TICK_INSET + widthOf(`|tick${tick}`) + TICK_CLEAR <= endNameStart || tick === 0)

  // Roving tabindex across the visible rows.
  const [focusedId, setFocusedId] = React.useState<string | null>(null)
  const activeFocusedId = rows.some((row) => row.span.id === focusedId) ? focusedId : (rows[0]?.span.id ?? null)
  const rowRefs = React.useRef<Map<string, HTMLDivElement>>(new Map())
  const focusRow = (id: string) => {
    setFocusedId(id)
    queueMicrotask(() => rowRefs.current.get(id)?.focus())
  }
  const activate = (row: RunTimelineRow<RunTimelineStep>) => {
    if (row.hasChildren) toggle(row.span.id)
    else setOpenSpan(openId === row.span.id ? null : row.span)
  }
  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    const row = rows[index]
    if (!row) return
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const go = (target: RunTimelineRow<RunTimelineStep> | undefined) => {
      event.preventDefault()
      if (target) focusRow(target.span.id)
    }
    if (event.key === 'ArrowDown') go(rows[index + 1])
    else if (event.key === 'ArrowUp') go(rows[index - 1])
    else if (event.key === 'Home') go(rows[0])
    else if (event.key === 'End') go(rows[rows.length - 1])
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault()
      if (row.hasChildren && !row.open) toggle(row.span.id)
      else if (row.open) go(rows[index + 1])
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault()
      if (row.open) toggle(row.span.id)
      else if (row.parent) focusRow(row.parent.id)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activate(row)
    }
  }

  const heading = title ?? words.defaultTitle
  const openSpan = openId ? findStep(steps, openId) : undefined
  const atWork = steps.findIndex((step) => step.status === 'running' || (step.children ?? []).some((child) => child.status === 'running'))
  const heaviestNames = steps.filter((step) => heavySteps.has(step.id)).map((step) => step.name)
  const summary = live
    ? atWork >= 0 ? `${words.stepOf(atWork + 1, steps.length)} · ${steps[atWork]!.name}` : null
    : heaviestNames.length > 0
      ? words.timeIn(percent.format([...heavySteps.values()].reduce((sum, share) => sum + share, 0)), heaviestNames)
      : null
  const outlined = rows.some((row) => row.box.ghost)
  const waiting = steps.some((step) => step.status === 'pending')
  const hasParts = steps.some((step) => (step.children?.length ?? 0) > 0)
  const keyed = heavySteps.size > 0 || heavyParts.size > 0

  const detailItems: DescriptionItem[] = openSpan
    ? [
        ...(openSpan.start !== undefined && openSpan.status !== 'pending' && openSpan.status !== 'skipped'
          ? [
              { name: words.start, value: duration(openSpan.start) },
              { name: words.duration, value: duration(Math.max(0, (openSpan.end ?? end) - openSpan.start)) },
            ]
          : []),
        ...(openSpan.facts ?? []),
      ]
    : []

  return (
    <section
      ref={sectionRef}
      data-slot="run-timeline"
      data-status={state}
      data-wide={wide ? '' : undefined}
      aria-label={heading}
      className={cn('relative w-full min-w-0 overflow-hidden rounded-lg bg-raised text-ink shadow-xs', className)}
    >
      <header data-slot="run-timeline-head" className="flex flex-col gap-1 border-b border-line px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="m-0 min-w-0 truncate text-sm font-medium text-ink" title={heading}>
            {heading}
          </h3>
          <Badge variant="secondary" tone={STATE_TONE[state]}>
            {words.states[state]}
          </Badge>
        </div>
        {subtitle || end > 0 ? (
          <div className="flex items-baseline justify-between gap-3">
            <span dir="auto" title={subtitle} className="min-w-0 truncate text-xs text-ink-mute">
              {subtitle}
            </span>
            {end > 0 ? (
              <span dir="ltr" data-slot="run-timeline-total" className="font-numeric shrink-0 text-sm font-medium text-ink tabular-nums">
                {duration(end)}
              </span>
            ) : null}
          </div>
        ) : null}
        {summary ? (
          <span data-slot="run-timeline-summary" className="text-xs text-ink-soft">
            {summary}
          </span>
        ) : null}
      </header>

      {/* The scale */}
      <div data-slot="run-timeline-axis" aria-hidden="true" className="text-2xs text-ink-mute">
        <span data-slot="run-timeline-axis-head" className="truncate font-medium">
          {wide ? words.lane : null}
        </span>
        <div ref={scaleRef} data-slot="run-timeline-scale" className="font-numeric tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} dir="ltr" data-slot="run-timeline-tick" style={{ '--rt-x': px(tick * scale) } as React.CSSProperties}>
              {formatRunTick(tick, locale)}
            </span>
          ))}
          {end > 0 ? (
            <span
              dir={live ? undefined : 'ltr'}
              data-slot="run-timeline-end"
              data-live={live ? '' : undefined}
              className={cn(END_NAME, live ? 'text-spot-ink' : 'text-ink')}
              style={{ '--rt-x': px(endX) } as React.CSSProperties}
            >
              {endName}
            </span>
          ) : null}
        </div>
      </div>

      <div data-slot="run-timeline-lanes">
        {/* The moments of the scale and the present, across every lane */}
        <div data-slot="run-timeline-grid" aria-hidden="true">
          {ticks.map((tick) => (
            <i key={tick} data-slot="run-timeline-rule" style={{ '--rt-x': px(tick * scale) } as React.CSSProperties} />
          ))}
          {end > 0 ? (
            <i data-slot="run-timeline-now" data-live={live ? '' : undefined} style={{ '--rt-x': px(endX) } as React.CSSProperties} />
          ) : null}
        </div>

        <div role="tree" aria-label={heading} data-slot="run-timeline-tree">
          {rows.map((row, index) => {
            const { span, box, link } = row
            const text = texts[index]!
            const part = row.parent !== null
            const kind = part ? 'part' : 'step'
            const failed = span.status === 'failed'
            const waits = span.status === 'pending'
            const shownName = wide ? '' : span.name
            const place = placeRunTimelineLabel({
              box,
              name: wide ? 0 : widthOf(`${span.id}|name`),
              words: widthOf(`${span.id}|took`),
              wordsWithShare: text.withShare ? widthOf(`${span.id}|share`) : 0,
              mark: failed ? widthOf('|mark') + RUN_TIMELINE_WORD_GAP : 0,
              kind,
              status: span.status,
              nameOnly: waits && !wide,
              endX,
              width: measures.scale,
            })
            const shownWords = place.words === 'share' ? text.withShare : place.words === 'plain' ? text.took : null
            const besideName = place.inside === 'none' ? shownName : ''
            const besideWords = place.inside === 'all' ? null : shownWords
            const isOpen = openId === span.id
            const rowLabel = [
              span.name,
              said(span),
              ...(box.ghost ? [] : [`${words.start}: ${duration(span.start ?? 0)}`, `${words.duration}: ${text.took}`]),
              text.shareText ? words.shareOf(text.shareText) : null,
            ]
              .filter(Boolean)
              .join(', ')

            return (
              <div
                key={span.id}
                ref={(node) => {
                  if (node) rowRefs.current.set(span.id, node)
                  else rowRefs.current.delete(span.id)
                }}
                role="treeitem"
                aria-level={part ? 2 : 1}
                aria-expanded={row.hasChildren ? row.open : undefined}
                aria-selected={isOpen}
                aria-label={rowLabel}
                tabIndex={span.id === activeFocusedId ? 0 : -1}
                data-slot="run-timeline-row"
                data-level={part ? '2' : '1'}
                data-status={span.status}
                data-selected={isOpen ? '' : undefined}
                onFocus={() => setFocusedId(span.id)}
                onKeyDown={(event) => handleRowKeyDown(event, index)}
                onClick={() => activate(row)}
                className={cn('cursor-pointer', FOCUS_RING_INSET)}
              >
                <div data-slot="run-timeline-lane" aria-hidden="true">
                  <span
                    data-slot="run-timeline-mark"
                    className={cn(
                      'inline-flex size-4 shrink-0 items-center justify-center',
                      failed ? 'text-destructive' : waits || span.status === 'skipped' ? 'text-ink-mute' : 'text-ink-soft',
                    )}
                  >
                    {part ? null : failed ? (
                      <Icon name="error" className="size-4" />
                    ) : (
                      span.icon ?? <span className="font-numeric text-2xs font-medium tabular-nums">{row.ordinal}</span>
                    )}
                  </span>
                  {wide ? (
                    <span
                      dir="auto"
                      title={span.name}
                      className={cn('min-w-0 flex-1 truncate', part ? `${NAME_PART} text-ink-soft` : NAME_STEP, waits && 'text-ink-mute')}
                    >
                      {span.name}
                    </span>
                  ) : null}
                  {row.hasChildren ? (
                    <Icon name="chevron" className={cn('size-3 shrink-0 text-ink-mute', row.open ? 'rotate-90' : 'rtl:-scale-x-100')} />
                  ) : null}
                </div>

                <div
                  data-slot="run-timeline-track"
                  aria-hidden="true"
                  style={{ '--rt-x': px(box.x), '--rt-w': px(box.w), '--rt-edge': px(place.edge), '--rt-max': px(place.max) } as React.CSSProperties}
                >
                  <span
                    data-slot="run-timeline-bar"
                    data-level={part ? '2' : '1'}
                    data-status={span.status}
                    data-heavy={text.share !== undefined ? '' : undefined}
                    data-outline={box.ghost ? '' : undefined}
                  >
                    {place.inside !== 'none' ? (
                      <span data-slot="run-timeline-words">
                        {failed ? <FailedMark /> : null}
                        {shownName ? <span className="min-w-0 truncate font-medium">{shownName}</span> : null}
                        {place.inside === 'all' && shownWords ? (
                          <span dir="ltr" className="font-numeric shrink-0 tabular-nums">
                            {shownWords}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </span>

                  {!part && link && !box.ghost ? <span data-slot="run-timeline-port" /> : null}

                  {besideName || besideWords ? (
                    <span data-slot="run-timeline-label" data-side={place.side}>
                      <span data-slot="run-timeline-label-text">
                        {failed && place.inside === 'none' ? <span className="inline-flex shrink-0 text-destructive"><FailedMark /></span> : null}
                        {besideName ? (
                          <span className={cn('min-w-0 truncate', part ? 'text-ink-soft' : 'font-medium', waits && 'text-ink-mute')}>{besideName}</span>
                        ) : null}
                        {besideWords ? (
                          <span
                            dir={box.ghost ? 'auto' : 'ltr'}
                            className={cn(
                              'font-numeric shrink-0 tabular-nums',
                              failed ? 'font-medium text-destructive' : box.ghost ? 'text-ink-mute' : 'text-ink-soft',
                            )}
                          >
                            {besideWords}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  ) : null}

                  {link ? (
                    <span
                      data-slot="run-timeline-link"
                      data-quiet={link.quiet ? '' : undefined}
                      data-straight={link.straight ? '' : undefined}
                      style={{ '--rt-link-x': px(link.x), '--rt-link-w': px(link.w), '--rt-parts': String(row.partsShown) } as React.CSSProperties}
                    >
                      <svg viewBox="0 0 7 5" data-slot="run-timeline-arrow">
                        <path d="M0 0h7L3.5 5z" fill="currentColor" />
                      </svg>
                    </span>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {keyed || outlined || hasParts ? (
        <footer
          data-slot="run-timeline-foot"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-2xs text-ink-mute"
        >
          {keyed ? (
            <span className="inline-flex items-center gap-2">
              <i data-slot="run-timeline-key" data-kind="heaviest" aria-hidden="true" />
              {words.heaviest}
            </span>
          ) : null}
          {outlined ? (
            <span className="inline-flex items-center gap-2">
              <i data-slot="run-timeline-key" data-kind="outline" aria-hidden="true" />
              {waiting && (live || state === 'idle') ? words.toDo : words.notRun}
            </span>
          ) : null}
          {hasParts ? <span>{words.hint}</span> : null}
        </footer>
      ) : null}

      {/* Inspectable details of a span */}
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
          <div data-slot="run-timeline-dialog-body" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" tone={STATUS_TONE[openSpan.status]}>
                {said(openSpan)}
              </Badge>
            </div>
            {detailItems.length > 0 ? <DescriptionList aria-label={openSpan.name} items={detailItems} /> : null}
            {openSpan.error ? (
              <div className="flex items-start gap-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
                <Icon name="error" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p dir="auto" className="m-0 min-w-0 flex-1 wrap-anywhere">
                  {openSpan.error}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <span data-slot="run-timeline-sr" aria-live="polite" className="sr-only">
        {announcement}
      </span>

      {/* Every word that may go in a span, set once in its face to be measured. Never seen, never read. */}
      <div ref={rulerRef} data-slot="run-timeline-ruler" aria-hidden="true">
        {ruled.map((entry) => (
          <span key={entry.key} data-key={entry.key} className={entry.className}>
            {entry.text}
          </span>
        ))}
        <span data-key="|mark"><FailedMark /></span>
      </div>
    </section>
  )
}

export { RunTimeline }
