// One tool call of an AI agent in a raised card (`ToolCallCard`), and a quiet disclosure group that folds several
// calls into one summary line (`ToolCallGroup`, e.g. «Used 3 tools · 2.4s»). Opening a card reveals pretty-printed,
// semantic-token-highlighted JSON arguments and results with Sigrid's `CopyButton`, height capping with «Show all»,
// and inline error details with optional «Retry». Uses Sigrid tokens, icons across all packs, tabular figures,
// logical RTL sides, coarse-pointer 44px targets, forced-colors borders, non-looping state marks and EN/IT words.
'use client'

import * as React from 'react'
import { Icon, isIconName, type IconName } from '../icons'
import { useMotionAllowed } from '../internal/motion'
import { useReveal } from '../internal/reveal'
import { formatToolDuration, formatToolPayload, nextToolTick, tokenizeJson, type JsonTokenKind } from '../internal/tool-call-model'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING, FOCUS_RING_INSET } from '../lib/focus'
import { cn, isEmptyNode } from '../lib/utils'
import { Button } from '../primitives/button'
import { useLocale, useWords } from '../words'
import { CopyButton } from './copy-button'

/** Lifecycle state of a tool call card. */
export type ToolCallCardStatus = 'pending' | 'running' | 'success' | 'error'

export type ToolCallCardProps = {
  /** Tool name as the agent calls it, shown in monospace (e.g. `search_web`). */
  name: string
  /** Short human summary shown beside the name («3 results», file path or query). */
  summary?: React.ReactNode
  /** Overrides look.summaryWhen. Use "always" to keep the summary visible or "closed" to hide it while open. */
  summaryWhen?: "always" | "closed" | undefined
  /** Leading 16px icon: a Sigrid `IconName` or custom node. Defaults to `wrench`. */
  icon?: IconName | React.ReactNode | undefined
  /** Current execution status. */
  status: ToolCallCardStatus
  /** Arguments passed to the tool — objects and JSON strings are pretty-printed and syntax-tinted. */
  args?: unknown
  /** Value returned by the tool — objects and JSON strings are pretty-printed, plain text kept as written. */
  result?: unknown
  /** Error message shown when `status` is `'error'`. */
  error?: string | undefined
  /** Epoch milliseconds when execution began (e.g. `Date.now()`); drives the live elapsed clock while running. */
  startedAt?: number | undefined
  /** Final duration in milliseconds. Otherwise uses measured running duration when available. */
  duration?: number | undefined
  /** Uncontrolled initial open state. Default `false`. */
  defaultOpen?: boolean | undefined
  /** Controlled open state. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /** Auto-open when `status` transitions to `'error'` (and close on next run unless manually toggled). Default `true`. */
  openOnError?: boolean | undefined
  /** Renders a «Retry» button inside the error banner when provided. */
  onRetry?: (() => void | Promise<void>) | undefined
  /** Maximum height in pixels before code blocks cap with a «Show all» toggle. Default `220`. */
  maxCodeHeight?: number | undefined
  /** Follows motion preferences when opening/closing. Absent: follows `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

export type ToolCallGroupProps = {
  /** `ToolCallCard` (or `ToolCall`) elements summarized by the group header. */
  children: React.ReactNode
  /** Heading label once all calls finish. Absent: localized «Used N tools». */
  label?: string | undefined
  /** Heading label while any child call is running. Absent: localized «Using tools…». */
  runningLabel?: string | undefined
  /** Total duration in milliseconds. Absent: sum of card durations or live elapsed clock while running. */
  duration?: number | undefined
  defaultOpen?: boolean | undefined
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

const OPEN_CODE_MAX_PX = 640

const TOKEN_CLASS: Record<JsonTokenKind, string> = {
  plain: 'text-ink-mute',
  key: 'text-ink',
  str: 'text-info',
  num: 'text-warning',
  lit: 'text-accent',
}

function renderToolIcon(icon: IconName | React.ReactNode | undefined): React.ReactNode {
  if (icon === undefined) return <Icon name="wrench" className="size-4" />
  if (typeof icon === 'string' && isIconName(icon)) return <Icon name={icon} className="size-4" />
  return icon
}

/** Live elapsed ms while `running` is true, settling on final elapsed ms when stopped. */
function useStopwatch(running: boolean, startedAt: number | undefined, accumulate: boolean): number | null {
  const startRef = React.useRef<number | null>(null)
  const baseRef = React.useRef(0)
  const [ms, setMs] = React.useState<number | null>(null)

  React.useEffect(() => {
    if (!running) {
      if (startRef.current !== null) {
        baseRef.current += Math.max(0, Date.now() - startRef.current)
        startRef.current = null
        setMs(baseRef.current)
      }
      return
    }
    if (!accumulate) baseRef.current = 0
    const origin = startedAt !== undefined && Number.isFinite(startedAt) ? startedAt : Date.now()
    startRef.current = accumulate && startRef.current !== null ? Math.min(startRef.current, origin) : origin
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const elapsed = baseRef.current + Math.max(0, Date.now() - (startRef.current ?? origin))
      setMs(elapsed)
      timer = setTimeout(tick, nextToolTick(elapsed))
    }
    tick()
    return () => clearTimeout(timer)
  }, [running, startedAt, accumulate])

  return ms
}

// Only the label subscribes to the clock. A group can span several runs.
function ToolDuration({ running, startedAt, duration, group = false }: {
  running: boolean
  startedAt: number | undefined
  duration: number | undefined
  group?: boolean
}) {
  const locale = useLocale()
  const measured = useStopwatch(running, startedAt, group)
  const ms = running ? (measured ?? 0) : (duration ?? measured)
  if (ms === null) return null
  const text = formatToolDuration(ms, running, locale)
  return group ? (
    <span data-slot="tool-call-group-time" dir="ltr" className="font-numeric text-ink-mute tabular-nums">· {text}</span>
  ) : <span dir="ltr">{text}</span>
}

const CodeSection = React.memo(function CodeSection({
  label,
  copyLabel,
  value,
  cap,
  animated,
  showAllLabel,
  showLessLabel,
}: {
  label: string
  copyLabel: string
  value: unknown
  cap: number
  animated: boolean
  showAllLabel: string
  showLessLabel: string
}) {
  const { text, json } = React.useMemo(() => formatToolPayload(value), [value])
  const tokens = React.useMemo(() => (json ? tokenizeJson(text) : null), [text, json])
  const preRef = React.useRef<HTMLPreElement>(null)
  const [expanded, setExpanded] = React.useState(false)
  const reveal = useReveal(expanded)
  const [naturalHeight, setNaturalHeight] = React.useState(0)

  React.useLayoutEffect(() => {
    const pre = preRef.current
    const code = pre?.firstElementChild
    if (!pre || !code) return
    const measure = () => setNaturalHeight(pre.scrollHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(code)
    return () => observer.disconnect()
  }, [text])

  const capped = naturalHeight > cap + 24
  const maxHeightVar = capped ? `${expanded ? Math.min(naturalHeight, OPEN_CODE_MAX_PX) : cap}px` : undefined

  return (
    <div data-slot="tool-call-card-section" className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <span data-slot="tool-call-card-label" className="text-2xs font-medium text-ink-mute">
          {label}
        </span>
        <CopyButton value={text} label={copyLabel} size="icon-xs" animated={animated} />
      </div>
      <pre
        ref={preRef}
        tabIndex={0}
        aria-label={label}
        data-slot="tool-call-card-code"
        data-reveal={capped && animated && reveal.byPress ? 'cap' : undefined}
        data-capped={capped && !expanded ? '' : undefined}
        data-scroll={capped && expanded && naturalHeight > OPEN_CODE_MAX_PX ? '' : undefined}
        style={maxHeightVar ? ({ '--tc-code-max': maxHeightVar } as React.CSSProperties) : undefined}
        className={cn(
          'm-0 overflow-hidden rounded-md bg-ink/4 px-3 py-3 font-mono text-2xs leading-relaxed text-ink whitespace-pre-wrap wrap-anywhere',
          FOCUS_RING_INSET,
        )}
      >
        <code className="block">
          {tokens
            ? tokens.map((token, idx) => (
                <span key={idx} className={TOKEN_CLASS[token.kind]}>
                  {token.text}
                </span>
              ))
            : text}
        </code>
      </pre>
      {capped ? (
        <Button
          data-slot="tool-call-card-more"
          variant="ghost"
          size="xs"
          animated={animated}
          aria-expanded={expanded}
          className="self-start text-2xs text-ink-mute hover:text-ink"
          onClick={(event) => {
            if (event.detail > 0) reveal.pressed()
            setExpanded((prev) => !prev)
          }}
        >
          {expanded ? showLessLabel : showAllLabel}
        </Button>
      ) : null}
    </div>
  )
})

/** Expandable raised card for a single agent tool call: icon, mono name, summary, status/duration, JSON args & result. */
function ToolCallCard({
  name,
  summary,
  summaryWhen,
  icon,
  status,
  args,
  result,
  error,
  startedAt,
  duration,
  defaultOpen,
  open: openProp,
  onOpenChange,
  openOnError = true,
  onRetry,
  maxCodeHeight = 220,
  animated,
  className,
}: ToolCallCardProps) {
  const words = useWords().toolCall
  const id = React.useId()
  const motionAllowed = useMotionAllowed(animated)
  const [openState, setOpenState] = React.useState(() => defaultOpen ?? (openOnError && status === 'error'))
  const open = openProp ?? openState
  const showSummary = !isEmptyNode(summary) && (summaryWhen !== "closed" || !open)
  const reveal = useReveal(open)

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next)
    onOpenChange?.(next)
  }

  // Auto-open on error transitions and auto-close on recovery unless manually toggled.
  const [prevStatus, setPrevStatus] = React.useState<ToolCallCardStatus>(status)
  const [autoOpened, setAutoOpened] = React.useState(() => defaultOpen === undefined && openOnError && status === 'error')
  if (status !== prevStatus) {
    setPrevStatus(status)
    if (openProp === undefined && openOnError) {
      if (status === 'error' && !openState) {
        setOpenState(true)
        setAutoOpened(true)
      } else if (prevStatus === 'error' && autoOpened) {
        setOpenState(false)
        setAutoOpened(false)
      }
    }
  }

  const announcement =
    status === 'running'
      ? words.announceRunning(name)
      : status === 'success'
        ? words.announceSuccess(name)
        : status === 'error'
          ? words.announceError(name, error)
          : words.announcePending(name)

  return (
    <div
      data-slot="tool-call-card"
      data-status={status}
      data-open={open ? '' : undefined}
      data-animated={motionAllowed ? '' : undefined}
      className={cn('min-w-0 rounded-lg bg-raised text-ink shadow-xs', className)}
    >
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>

      <button
        type="button"
        data-slot="tool-call-card-head"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={(event) => {
          if (event.detail > 0) reveal.pressed()
          setAutoOpened(false)
          setOpen(!open)
        }}
        className={cn(
          'flex min-h-11 w-full items-center gap-3 rounded-lg px-4 py-2 text-start hover:bg-ink/4 active:bg-ink/9',
          EASE_COLOURS,
          FOCUS_RING_INSET,
        )}
      >
        <span data-slot="tool-call-card-icon" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute">
          {renderToolIcon(icon)}
        </span>

        <span data-slot="tool-call-card-main" className="flex min-w-0 flex-1 items-baseline gap-2">
          <code data-slot="tool-call-card-name" title={name} className={cn('shrink truncate font-mono text-2xs font-medium text-ink', showSummary && 'max-w-1/2')}>
            {name}
          </code>
          {showSummary ? (
            <span
              data-slot="tool-call-card-summary"
              data-open-summary={open && summaryWhen === undefined ? '' : undefined}
              dir="auto"
              title={typeof summary === 'string' ? summary : undefined}
              className="min-w-0 flex-1 truncate text-xs text-ink-soft"
            >
              {summary}
            </span>
          ) : null}
        </span>

        <span data-slot="tool-call-card-status" className="font-numeric inline-flex shrink-0 items-center gap-2 text-2xs whitespace-nowrap text-ink-mute tabular-nums">
          {status === 'pending' ? <Icon name="clock" aria-hidden="true" className="size-3.5 text-ink-mute" /> : null}
          {status === 'running' ? <Icon name="timer" className="size-3.5 text-ink-soft" /> : null}
          {status === 'success' ? <Icon name="checkCircle" aria-hidden="true" className="size-3.5 text-success" /> : null}
          {status === 'error' ? <Icon name="error" aria-hidden="true" className="size-3.5 text-destructive" /> : null}
          {status === 'error' ? (
            <span className="font-medium text-destructive">{words.failed}</span>
          ) : (
            <ToolDuration running={status === 'running'} startedAt={startedAt} duration={duration} />
          )}
        </span>

        <span data-slot="tool-call-card-chevron" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute">
          <Icon name="chevronDown" className={cn('size-3.5', open && 'rotate-180')} />
        </span>
      </button>

      <div
        id={`${id}-body`}
        data-slot="tool-call-card-body"
        {...(motionAllowed && reveal.attrs)}
        hidden={!open}
        inert={!open}
        className="border-t border-line px-4 py-3"
      >
        <div className="flex min-w-0 flex-col gap-3">
          {status === 'error' ? (
            <div data-slot="tool-call-card-error" className="flex flex-wrap items-center gap-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
              <Icon name="error" aria-hidden="true" className="size-4 shrink-0" />
              <p dir="auto" className="m-0 min-w-0 flex-1 wrap-anywhere">
                {error ?? words.defaultError}
              </p>
              {onRetry ? (
                <Button variant="outline" size="xs" animated={animated} onAction={onRetry}>
                  <Icon name="refresh" />
                  {words.retry}
                </Button>
              ) : null}
            </div>
          ) : null}

          {args !== undefined ? (
            <CodeSection
              label={words.arguments}
              copyLabel={words.copyArguments}
              value={args}
              cap={maxCodeHeight}
              animated={motionAllowed}
              showAllLabel={words.showAll}
              showLessLabel={words.showLess}
            />
          ) : null}

          {result !== undefined ? (
            <CodeSection
              label={words.result}
              copyLabel={words.copyResult}
              value={result}
              cap={maxCodeHeight}
              animated={motionAllowed}
              showAllLabel={words.showAll}
              showLessLabel={words.showLess}
            />
          ) : status === 'running' ? (
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-2xs font-medium text-ink-mute">{words.result}</span>
              <p className="m-0 text-xs text-ink-mute">{words.waitingResult}</p>
            </div>
          ) : null}

          {args === undefined && result === undefined && status !== 'error' && status !== 'running' ? (
            <p className="m-0 text-xs text-ink-mute">{words.emptyDetails}</p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

type SummarizableCallProps = {
  status?: ToolCallCardStatus | undefined
  icon?: IconName | React.ReactNode | undefined
  duration?: number | undefined
  startedAt?: number | undefined
  children?: React.ReactNode
}

function summarizeCalls(children: React.ReactNode): SummarizableCallProps[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement<SummarizableCallProps>(child)) return []
    return child.type === React.Fragment ? summarizeCalls(child.props.children) : [child.props]
  })
}

/** Quiet collapsible group folding multiple `ToolCallCard` (or `ToolCall`) rows into one summary trigger. */
function ToolCallGroup({
  children,
  label,
  runningLabel,
  duration,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  animated,
  className,
}: ToolCallGroupProps) {
  const { toolCall: words, agentTrail } = useWords()
  const locale = useLocale()
  const id = React.useId()
  const motionAllowed = useMotionAllowed(animated)
  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const reveal = useReveal(open)

  const calls = React.useMemo(() => summarizeCalls(children), [children])

  const running = calls.some((call) => call.status === 'running')
  const pending = !running && calls.some((call) => call.status === 'pending')
  const failed = calls.filter((call) => call.status === 'error').length
  const earliestStart = calls.reduce<number | undefined>(
    (min, call) =>
      call.status === 'running' && call.startedAt !== undefined && (min === undefined || call.startedAt < min)
        ? call.startedAt
        : min,
    undefined,
  )
  const summed =
    calls.length > 0 && calls.every((call) => call.duration !== undefined)
      ? calls.reduce((total, call) => total + (call.duration ?? 0), 0)
      : undefined

  const formattedCount = React.useMemo(() => new Intl.NumberFormat(locale).format(calls.length), [locale, calls.length])
  const title = running ? (runningLabel ?? words.usingTools)
    : pending ? agentTrail.pending
    : (label ?? words.usedTools(formattedCount, calls.length))
  const iconSlice = calls.slice(-3)

  return (
    <div
      data-slot="tool-call-group"
      data-running={running ? '' : undefined}
      data-open={open ? '' : undefined}
      data-animated={motionAllowed ? '' : undefined}
      className={cn('flex min-w-0 flex-col', className)}
    >
      <span role="status" aria-live="polite" className="sr-only">
        {failed > 0 ? `${title}, ${words.failedCount(failed)}` : title}
      </span>

      <button
        type="button"
        data-slot="tool-call-group-head"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={(event) => {
          if (event.detail > 0) reveal.pressed()
          const next = !open
          if (openProp === undefined) setOpenState(next)
          onOpenChange?.(next)
        }}
        className={cn(
          'inline-flex min-h-(--control-sm) max-w-full items-center gap-2 self-start rounded-md px-2 py-1 text-start text-xs font-medium text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/9 pointer-coarse:min-h-11',
          EASE_COLOURS,
          FOCUS_RING,
        )}
      >
        {iconSlice.length > 0 ? (
          <span data-slot="tool-call-group-icons" aria-hidden="true" className="inline-flex shrink-0 items-center gap-1">
            {iconSlice.map((call, idx) => (
              <span
                key={calls.length - iconSlice.length + idx}
                className="inline-flex size-5 items-center justify-center rounded-sm bg-ink/6 text-ink-soft"
              >
                {renderToolIcon(call.icon)}
              </span>
            ))}
          </span>
        ) : null}

        <span data-slot="tool-call-group-title" className="flex min-w-0 flex-wrap items-center gap-2">
          {running || pending ? <Icon name={running ? 'timer' : 'clock'} className="size-3.5" /> : null}
          <span className="truncate">{title}</span>
          {failed > 0 ? (
            <span data-slot="tool-call-group-failed" className="font-numeric text-destructive">
              · {words.failedCount(failed)}
            </span>
          ) : null}
          <ToolDuration group running={running} startedAt={earliestStart} duration={duration ?? summed} />
        </span>

        <span data-slot="tool-call-group-chevron" aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute">
          <Icon name="chevronDown" className={cn('size-3.5', open && 'rotate-180')} />
        </span>
      </button>

      <div
        id={`${id}-list`}
        data-slot="tool-call-group-list"
        {...(motionAllowed && reveal.attrs)}
        hidden={!open}
        inert={!open}
        className="flex min-w-0 flex-col gap-2 pt-2"
      >
        {children}
      </div>
    </div>
  )
}

export { ToolCallCard, ToolCallGroup }
