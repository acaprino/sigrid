// The steps an agent works through, as one quiet vertical trail: done steps with their duration, the current running
// step branching into expandable live substeps (folding >6 rows to 5 around the active one), and gated steps that
// show a dashed approval ring until reached, then an inline «Needs you» approval panel with Approve / Decline and Esc
// focus return. Uses Sigrid tokens, icons across all packs, tabular figures, logical RTL alignment, coarse-pointer
// hit targets, non-looping state marks, forced-colors borders and English/Italian words.
// One press answers a gate once: a promise from `onApprove` or `onDecline` holds it until it settles, a problem is
// written under the step, and an approval that fails without a word stays closed until the step changes state.
// A gate whose approval is a request elsewhere (`approvalId`) does not ask twice: its button leads there.
'use client'

import * as React from 'react'
import { Icon, isIconName, type IconName } from '../icons'
import { formatTrailDuration, windowSubsteps, type TrailStepState, type TrailSubstepState } from '../internal/agent-trail-model'
import { useMotionAllowed } from '../internal/motion'
import { RequestHostContext, requestMarks } from '../internal/request-host'
import { useDecision, type AnswerHandler } from '../internal/use-decision'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { Note } from '../components/note'
import { Button } from '../primitives/button'
import { Dot } from '../primitives/dot'
import { useWords } from '../words'

export type { TrailStepState, TrailSubstepState }

/** Agent identity shown in the optional `AgentTrail` header. */
export type TrailAgent = {
  readonly name: string
  readonly logo?: React.ReactNode
}

/** Tool or system mark shown before a step title. */
export type TrailTool = {
  readonly name: string
  readonly logo?: React.ReactNode
  readonly icon?: IconName | undefined
}

/** One fine-grained action inside a `TrailStep`. */
export type TrailSubstep = {
  readonly id?: string | undefined
  readonly title: string
  /** `done` by default. */
  readonly state?: TrailSubstepState | undefined
  /** Short right-aligned fact (file path, line, diff count). */
  readonly detail?: string | undefined
}

/** One phase of an agent run in `AgentTrail`. */
export type TrailStep = {
  readonly id: string
  readonly title: string
  readonly state: TrailStepState
  /** Duration in milliseconds or custom formatted text for finished steps. */
  readonly duration?: number | string | undefined
  /** Present-tense label while running (e.g. «Testing», «Saving»). */
  readonly status?: string | undefined
  /** Epoch ms when a running step started; drives the live timer while `state === 'running'`. */
  readonly startedAt?: number | undefined
  /** Step requires human approval before proceeding. */
  readonly gate?: boolean | undefined
  /** Tool or system this step acts in. */
  readonly tool?: TrailTool | undefined
  /** Nested sub-actions under this step. */
  readonly substeps?: readonly TrailSubstep[] | undefined
  /** Prompt shown above Approve / Decline when `state === 'waiting'`. */
  readonly ask?: string | undefined
  /** The id of the `PermissionRequest` that asks for this step: the step points to it and does not ask by itself. */
  readonly approvalId?: string | undefined
}

/** Only an approval lets the work go on: when it fails without a word, it may have been taken. */
const APPROVES = (kind: `${'yes' | 'no'}:${string}`) => kind.startsWith('yes')

/** Optional word overrides for `AgentTrail`. Absent entries fall back to `WordsProvider`. */
export type AgentTrailLabels = Partial<{
  readonly title: string
  readonly running: string
  readonly approval: string
  readonly waiting: string
  readonly failed: string
  readonly declined: string
  readonly done: string
  readonly pending: string
  readonly empty: string
  readonly untitled: string
  readonly earlier: (count: number) => string
  readonly more: (count: number) => string
  readonly fewer: string
  readonly approve: string
  readonly decline: string
}>

export type AgentTrailProps = {
  /** Steps in execution order. */
  steps: readonly TrailStep[]
  /** Task heading shown in the header beside the completion count. Omit both `title` and `agent` for no header. */
  title?: string | undefined
  /** Agent or model working through the trail. */
  agent?: TrailAgent | undefined
  /** Controlled ids of expanded steps. Absent: running step opens automatically, others toggle on press. */
  expanded?: readonly string[] | undefined
  onExpandedChange?: ((ids: string[]) => void) | undefined
  /** Called when the person approves a `waiting` step. Enables the inline «Needs you» approval panel. Return the promise of the send. */
  onApprove?: AnswerHandler<[step: TrailStep]> | undefined
  /** Called when the person declines a `waiting` step. Enables the inline «Needs you» approval panel. */
  onDecline?: AnswerHandler<[step: TrailStep]> | undefined
  /** Leads to the request a `waiting` step points to with `approvalId`. */
  onShowApproval?: ((approvalId: string, step: TrailStep) => void) | undefined
  /** Override any built-in label. */
  labels?: AgentTrailLabels | undefined
  /** Surface weight: `'raised'` (default standalone card) or `'plain'` (flush inside a card or message). */
  variant?: 'raised' | 'plain' | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

function useLiveSeconds(active: boolean, startedAt: number | undefined): number | null {
  const [elapsed, setElapsed] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (!active || startedAt === undefined) {
      setElapsed(null)
      return
    }
    const update = () => setElapsed(Math.max(0, Date.now() - startedAt))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [active, startedAt])
  return elapsed
}

function StepRowLiveTimer({ active, startedAt }: { active: boolean; startedAt: number | undefined }) {
  const elapsed = useLiveSeconds(active, startedAt)
  if (elapsed === null) return null
  return (
    <span dir="ltr" className="font-numeric text-2xs text-ink-mute tabular-nums">
      {formatTrailDuration(elapsed)}
    </span>
  )
}

/** Sequential execution trail with expandable substeps and inline approval gates. */
function AgentTrail({
  steps,
  title,
  agent,
  expanded: expandedProp,
  onExpandedChange,
  onApprove,
  onDecline,
  onShowApproval,
  labels,
  variant = 'raised',
  animated,
  className,
}: AgentTrailProps) {
  const allWords = useWords()
  const baseWords = allWords.agentTrail
  const words = {
    title: labels?.title ?? baseWords.defaultTitle,
    running: labels?.running ?? baseWords.running,
    approval: labels?.approval ?? baseWords.approval,
    waiting: labels?.waiting ?? baseWords.waiting,
    failed: labels?.failed ?? baseWords.failed,
    declined: labels?.declined ?? baseWords.declined,
    done: labels?.done ?? baseWords.done,
    pending: labels?.pending ?? baseWords.pending,
    empty: labels?.empty ?? baseWords.empty,
    untitled: labels?.untitled ?? baseWords.untitled,
    earlier: labels?.earlier ?? baseWords.earlier,
    more: labels?.more ?? baseWords.more,
    fewer: labels?.fewer ?? baseWords.fewer,
    approve: labels?.approve ?? baseWords.approve,
    decline: labels?.decline ?? baseWords.decline,
  }
  const motionAllowed = useMotionAllowed(animated)

  const [manualToggles, setManualToggles] = React.useState<Record<string, boolean>>({})
  const [pressedStep, setPressedStep] = React.useState<{ id: string; open: boolean } | null>(null)
  const [showAllSubsteps, setShowAllSubsteps] = React.useState<Record<string, boolean>>({})
  const [openApprovalId, setOpenApprovalId] = React.useState<string | null>(null)
  // A pointer press reveals the answers in place; from the keyboard they are there at once.
  const [approvalPressed, setApprovalPressed] = React.useState(false)
  const [announcement, setAnnouncement] = React.useState('')
  // Inside a `Chat` what waits for the person is said by the chat, once, and each step can be brought into view.
  const host = React.useContext(RequestHostContext)

  // The gate answered last, until its step changes state: then the next answer is a new question.
  const [answered, setAnswered] = React.useState<string | null>(null)
  const [settled, setSettled] = React.useState(0)
  const decision = useDecision(settled, APPROVES)
  React.useEffect(() => {
    if (answered === null || steps.some((step) => step.id === answered && step.state === 'waiting')) return
    setAnswered(null)
    setSettled((count) => count + 1)
  }, [answered, steps])
  const answer = (step: TrailStep, kind: 'yes' | 'no', send: AnswerHandler<[step: TrailStep]>) => {
    closeApproval(step.id, false)
    decision.run(`${kind}:${step.id}`, () => {
      setAnswered(step.id)
      return send(step)
    })
  }
  const gateProblem = decision.uncertain ? allWords.permission.uncertain : decision.problem ? decision.problem.text || allWords.permission.failed : null
  React.useEffect(() => {
    const step = gateProblem === null ? undefined : steps.find((item) => item.id === answered)
    if (step && gateProblem !== null) (host?.announce ?? setAnnouncement)(allWords.permission.news(step.title, gateProblem))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- said once, when the problem comes
  }, [gateProblem])

  const firstAnswerRef = React.useRef<HTMLButtonElement>(null)
  const trailRef = React.useRef<HTMLElement>(null)
  const triggerRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())

  const isStepExpanded = (step: TrailStep): boolean => {
    if (!step.substeps || step.substeps.length === 0) return false
    if (expandedProp !== undefined) return expandedProp.includes(step.id)
    const manual = manualToggles[step.id]
    if (manual !== undefined) return manual
    return step.state === 'running'
  }

  const toggleStep = (step: TrailStep) => {
    const currentlyOpen = isStepExpanded(step)
    if (expandedProp !== undefined) {
      const next = currentlyOpen ? expandedProp.filter((id) => id !== step.id) : [...expandedProp, step.id]
      onExpandedChange?.(next)
      return
    }
    const nextToggles = { ...manualToggles, [step.id]: !currentlyOpen }
    setManualToggles(nextToggles)
    if (onExpandedChange) {
      const nextIds = steps
        .filter((item) => {
          if (!item.substeps || item.substeps.length === 0) return false
          const toggled = nextToggles[item.id]
          return toggled !== undefined ? toggled : item.state === 'running'
        })
        .map((item) => item.id)
      onExpandedChange(nextIds)
    }
  }

  // Announce step transitions to done, failed or waiting after first paint.
  const prevStatesRef = React.useRef<Map<string, TrailStepState> | null>(null)
  React.useEffect(() => {
    const prev = prevStatesRef.current
    const currentMap = new Map<string, TrailStepState>(steps.map((step) => [step.id, step.state]))
    if (prev !== null) {
      for (const step of steps) {
        const before = prev.get(step.id)
        if (before !== undefined && before !== step.state) {
          const stepTitle = step.title || words.untitled
          if (step.state === 'done') setAnnouncement(baseWords.announceDone(stepTitle))
          else if (step.state === 'failed') setAnnouncement(baseWords.announceFailed(stepTitle))
          else if (step.state === 'waiting' && !host) setAnnouncement(baseWords.announceWaiting(stepTitle))
        }
      }
    }
    prevStatesRef.current = currentMap
  }, [steps, baseWords, words.untitled, host])

  React.useLayoutEffect(() => {
    if (openApprovalId !== null) firstAnswerRef.current?.focus({ preventScroll: true })
  }, [openApprovalId])

  const closeApproval = (stepId: string, restoreFocus: boolean) => {
    const target = restoreFocus ? triggerRefs.current.get(stepId) : trailRef.current
    target?.focus({ preventScroll: true })
    setOpenApprovalId((current) => (current === stepId ? null : current))
  }

  const doneCount = steps.filter((step) => step.state === 'done').length
  const showHeader = title !== undefined || agent !== undefined
  const canDecide = onApprove !== undefined || onDecline !== undefined
  const listLabel = title ?? words.title

  return (
    <section
      data-slot="agent-trail"
      tabIndex={-1}
      ref={trailRef}
      {...(host ? requestMarks(host.messageId, host.partId, false) : null)}
      data-variant={variant}
      data-animated={motionAllowed ? '' : undefined}
      aria-label={listLabel}
      className={cn(
        'w-full min-w-0 text-ink',
        FOCUS_TARGET,
        variant === 'raised' && 'overflow-hidden rounded-lg bg-raised shadow-xs',
        className,
      )}
    >
      {showHeader ? (
        <header
          data-slot="agent-trail-head"
          className={cn(
            'flex min-h-11 flex-wrap items-center justify-between gap-2',
            variant === 'raised' ? 'border-b border-line px-4 py-2' : 'pb-2',
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {agent ? (
              <span data-slot="agent-trail-agent" className="inline-flex shrink-0 items-center gap-2 text-xs text-ink-soft">
                {agent.logo ? (
                  <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                    {agent.logo}
                  </span>
                ) : null}
                <span className="font-medium">{agent.name}</span>
                {title ? <span aria-hidden="true" className="text-ink-mute">·</span> : null}
              </span>
            ) : null}
            {title ? (
              <h3 data-slot="agent-trail-title" dir="auto" title={title} className="m-0 min-w-0 truncate text-sm font-medium text-ink">
                {title}
              </h3>
            ) : null}
          </div>
          {steps.length > 0 ? (
            <span
              data-slot="agent-trail-count"
              aria-label={baseWords.progress(doneCount, steps.length)}
              dir="ltr"
              className="font-numeric shrink-0 text-2xs text-ink-mute tabular-nums"
            >
              {doneCount}/{steps.length}
            </span>
          ) : null}
        </header>
      ) : null}

      <div className={cn(variant === 'raised' ? 'px-4 py-3' : 'py-1')}>
        {steps.length === 0 ? (
          <p data-slot="agent-trail-empty" className="m-0 py-1 text-sm text-ink-mute">
            {words.empty}
          </p>
        ) : (
          <ol data-slot="agent-trail-list" role="list" aria-label={listLabel} className="m-0 flex list-none flex-col p-0">
            {steps.map((step, index) => {
              const last = index === steps.length - 1
              const stepTitle = step.title.trim() || words.untitled
              const hasSubsteps = (step.substeps?.length ?? 0) > 0
              const expanded = isStepExpanded(step)
              const formattedDuration = formatTrailDuration(step.duration)
              const isWaiting = step.state === 'waiting'
              const isApprovalOpen = isWaiting && openApprovalId === step.id
              const stateWord =
                step.state === 'done'
                  ? words.done
                  : step.state === 'running'
                    ? (step.status ?? words.running)
                    : step.state === 'waiting'
                      ? words.waiting
                      : step.state === 'failed'
                        ? words.failed
                        : step.state === 'declined'
                          ? words.declined
                          : step.gate
                            ? words.approval
                            : words.pending

              const substepWindow = hasSubsteps
                ? windowSubsteps(step.substeps!, showAllSubsteps[step.id] === true)
                : null

              return (
                <li
                  key={step.id}
                  {...(host ? requestMarks(host.messageId, step.id, isWaiting && step.approvalId === undefined) : null)}
                              data-slot="agent-trail-step"
                  data-state={step.state}
                  data-gate={step.gate ? '' : undefined}
                  aria-current={step.state === 'running' ? 'step' : undefined}
                  className="flex min-w-0 gap-3"
                >
                  {/* Spine column: 20px marker + vertical connector line */}
                  <div className="flex flex-col items-center pt-2">
                    <span
                      data-slot="agent-trail-marker"
                      data-state={step.state}
                      aria-hidden="true"
                      className={cn(
                        'inline-flex size-5 shrink-0 items-center justify-center rounded-full',
                        step.state === 'done' && 'bg-success-soft text-success',
                        step.state === 'running' && 'bg-spot-soft text-spot',
                        step.state === 'waiting' && 'bg-warning-soft text-warning',
                        step.state === 'failed' && 'bg-destructive-soft text-destructive',
                        step.state === 'declined' && 'bg-ink/6 text-ink-mute',
                        step.state === 'pending' &&
                          (step.gate ? 'border border-dashed border-warning text-warning' : 'bg-ink/8 text-ink-mute'),
                      )}
                    >
                      {step.state === 'done' ? <Icon name="check" className="size-3" /> : null}
                      {step.state === 'running' ? <Dot tone="spot" /> : null}
                      {step.state === 'waiting' ? <Icon name="pause" className="size-3" /> : null}
                      {step.state === 'failed' ? <Icon name="error" className="size-3" /> : null}
                      {step.state === 'declined' ? <Icon name="minus" className="size-3" /> : null}
                      {step.state === 'pending' ? (
                        step.gate ? (
                          <Icon name="lock" className="size-3" />
                        ) : (
                          <span className="size-1.5 rounded-full bg-ink/30" />
                        )
                      ) : null}
                    </span>
                    {!last ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'my-1 min-h-3 w-px flex-1',
                          step.state === 'done' ? 'bg-accent-mark' : 'bg-line',
                        )}
                      />
                    ) : null}
                  </div>

                  {/* Step content */}
                  <div className={cn('min-w-0 flex-1', !last && 'pb-2')}>
                    <div className="flex min-h-8 items-center justify-between gap-2 pointer-coarse:min-h-10">
                      {hasSubsteps ? (
                        <button
                          type="button"
                          data-slot="agent-trail-toggle"
                          aria-expanded={expanded}
                          onClick={(event) => {
                            setPressedStep(motionAllowed && event.detail > 0 ? { id: step.id, open: !expanded } : null)
                            toggleStep(step)
                          }}
                          className={cn(
                            '-ms-1 flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-sm px-1 text-start text-sm hover:text-ink active:bg-ink/9 pointer-coarse:min-h-11',
                            EASE_COLOURS,
                            step.state === 'running' && 'font-medium text-ink',
                            step.state === 'done' && 'text-ink-soft',
                            step.state === 'pending' && 'text-ink-mute',
                            step.state === 'waiting' && 'font-medium text-ink',
                            step.state === 'failed' && 'font-medium text-destructive',
                            step.state === 'declined' && 'text-ink-mute line-through',
                            FOCUS_RING,
                          )}
                        >
                          {step.tool ? (
                            <span
                              aria-hidden="true"
                              title={step.tool.name}
                              className={cn('inline-flex size-3.5 shrink-0 items-center justify-center', step.state === 'pending' && 'opacity-50')}
                            >
                              {step.tool.logo ?? (step.tool.icon && isIconName(step.tool.icon) ? <Icon name={step.tool.icon} className="size-3.5" /> : null)}
                            </span>
                          ) : null}
                          <span dir="auto" title={stepTitle} className="min-w-0 truncate">
                            {stepTitle}
                          </span>
                          <span className="sr-only">
                            {' – '}
                            {stateWord}
                            {formattedDuration ? `, ${formattedDuration}` : ''}
                          </span>
                          <Icon
                            name="chevronDown"
                            aria-hidden="true"
                            className={cn('size-3.5 shrink-0 text-ink-mute', expanded && 'rotate-180')}
                          />
                        </button>
                      ) : (
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          {step.tool ? (
                            <span
                              aria-hidden="true"
                              title={step.tool.name}
                              className={cn('inline-flex size-3.5 shrink-0 items-center justify-center', step.state === 'pending' && 'opacity-50')}
                            >
                              {step.tool.logo ?? (step.tool.icon && isIconName(step.tool.icon) ? <Icon name={step.tool.icon} className="size-3.5" /> : null)}
                            </span>
                          ) : null}
                          <span
                            data-slot="agent-trail-step-title"
                            dir="auto"
                            title={stepTitle}
                            className={cn(
                              'min-w-0 truncate text-sm',
                              step.state === 'running' && 'font-medium text-ink',
                              step.state === 'done' && 'text-ink-soft',
                              step.state === 'pending' && 'text-ink-mute',
                              step.state === 'waiting' && 'font-medium text-ink',
                              step.state === 'failed' && 'font-medium text-destructive',
                              step.state === 'declined' && 'text-ink-mute line-through',
                            )}
                          >
                            {stepTitle}
                            <span className="sr-only">
                              {' – '}
                              {stateWord}
                              {formattedDuration ? `, ${formattedDuration}` : ''}
                            </span>
                          </span>
                        </div>
                      )}

                      {/* Right-hand metadata / status / gate trigger (capped at 40% width so title keeps room) */}
                      <div data-slot="agent-trail-meta" className="flex max-w-2/5 shrink-0 items-center justify-end gap-2">
                        {step.state === 'done' && formattedDuration ? (
                          <span dir="ltr" className="font-numeric truncate text-2xs text-ink-mute tabular-nums">
                            {formattedDuration}
                          </span>
                        ) : null}

                        {step.state === 'running' ? (
                          <span className="inline-flex min-w-0 items-center gap-2 text-2xs text-ink-soft">
                            <span className="truncate font-medium text-spot-ink">{step.status ?? words.running}</span>
                            <StepRowLiveTimer active={step.state === 'running'} startedAt={step.startedAt} />
                          </span>
                        ) : null}

                        {step.state === 'pending' && step.gate ? (
                          <span className="truncate text-2xs font-medium text-warning">{words.approval}</span>
                        ) : null}

                        {step.state === 'waiting' ? (
                          step.approvalId !== undefined && onShowApproval ? (
                            <Button data-slot="agent-trail-needs-you" variant="outline" size="xs" animated={animated} onClick={() => onShowApproval(step.approvalId!, step)}>
                              {words.waiting}
                            </Button>
                          ) : canDecide && step.approvalId === undefined ? (
                            <Button
                              ref={(node) => {
                                if (node) triggerRefs.current.set(step.id, node)
                                else triggerRefs.current.delete(step.id)
                              }}
                              data-slot="agent-trail-needs-you"
                              variant="outline"
                              size="xs"
                              animated={animated}
                              aria-expanded={isApprovalOpen}
                              loading={answered === step.id && decision.pending !== null}
                              {...(answered === step.id && decision.uncertain ? { 'aria-disabled': true, 'data-disabled': '' } : null)}
                              onClick={(event) => {
                                if (answered === step.id && decision.uncertain) return
                                setApprovalPressed(motionAllowed && event.detail > 0)
                                setOpenApprovalId((curr) => (curr === step.id ? null : step.id))
                              }}
                            >
                              {words.waiting}
                            </Button>
                          ) : (
                            <span className="truncate text-2xs font-medium text-warning">{words.waiting}</span>
                          )
                        ) : null}

                        {step.state === 'failed' ? (
                          <span className="truncate text-2xs font-medium text-destructive">{words.failed}</span>
                        ) : null}

                        {step.state === 'declined' ? (
                          <span className="truncate text-2xs text-ink-mute">{words.declined}</span>
                        ) : null}
                      </div>
                    </div>

                    {isWaiting && answered === step.id && gateProblem !== null ? (
                      <div className="pt-1">
                        <Note tone={decision.uncertain ? 'warning' : 'error'} announce={false} title={gateProblem} />
                      </div>
                    ) : null}

                    {/* Inline approval panel for waiting gate steps */}
                    {isApprovalOpen && canDecide ? (
                      <div
                        data-slot="agent-trail-approval"
                        data-reveal={motionAllowed && approvalPressed ? '' : undefined}
                        onKeyDown={(event) => {
                          if (event.key !== 'Escape' || event.defaultPrevented) return
                          event.preventDefault()
                          event.stopPropagation()
                          closeApproval(step.id, true)
                        }}
                        className="mt-2 flex flex-col gap-2 rounded-md border border-line p-3"
                      >
                        {step.ask ? (
                          <p data-slot="agent-trail-ask" dir="auto" className="m-0 text-xs text-ink-soft wrap-anywhere">
                            {step.ask}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-2">
                          {onApprove ? (
                            <Button
                              ref={firstAnswerRef}
                              data-slot="agent-trail-approve"
                              variant="outline"
                              size="xs"
                              animated={animated}
                              onClick={() => answer(step, 'yes', onApprove)}
                            >
                              <Icon name="check" />
                              {words.approve}
                            </Button>
                          ) : null}
                          {onDecline ? (
                            <Button
                              ref={onApprove ? undefined : firstAnswerRef}
                              data-slot="agent-trail-decline"
                              variant="ghost"
                              size="xs"
                              animated={animated}
                              onClick={() => answer(step, 'no', onDecline)}
                            >
                              <Icon name="close" />
                              {words.decline}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {/* Branching substeps */}
                    {hasSubsteps && substepWindow ? (
                      <div
                        data-slot="agent-trail-substeps"
                        data-reveal={motionAllowed && pressedStep?.id === step.id && pressedStep.open === expanded ? '' : undefined}
                        hidden={!expanded}
                        inert={!expanded}
                        className="mt-2 border-s border-line ps-3"
                      >
                        {substepWindow.earlierCount > 0 ? (
                          <Button
                            data-slot="agent-trail-earlier"
                            variant="ghost"
                            size="xs"
                            animated={animated}
                            className="mb-1 text-2xs text-ink-mute hover:text-ink"
                            onClick={() => setShowAllSubsteps((prev) => ({ ...prev, [step.id]: true }))}
                          >
                            {words.earlier(substepWindow.earlierCount)}
                          </Button>
                        ) : null}

                        <ol role="list" className="m-0 flex list-none flex-col gap-1 p-0">
                          {substepWindow.visible.map((substep, subIdx) => {
                            const subState = substep.state ?? 'done'
                            return (
                              <li
                                key={substep.id ?? `${substepWindow.start + subIdx}-${substep.title}`}
                                data-slot="agent-trail-substep"
                                data-state={subState}
                                aria-current={subState === 'running' ? 'step' : undefined}
                                className="flex min-h-6 items-center justify-between gap-2 text-xs pointer-coarse:min-h-7"
                              >
                                <span className="flex min-w-0 flex-1 items-center gap-2">
                                  <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center">
                                    {subState === 'done' ? (
                                      <Icon name="check" className="size-3 text-success" />
                                    ) : subState === 'running' ? (
                                      <Dot tone="spot" />
                                    ) : (
                                      <span className="size-1.5 rounded-full bg-ink/25" />
                                    )}
                                  </span>
                                  <span
                                    dir="auto"
                                    title={substep.title}
                                    className={cn(
                                      'min-w-0 truncate',
                                      subState === 'running' ? 'font-medium text-ink' : subState === 'pending' ? 'text-ink-mute' : 'text-ink-soft',
                                    )}
                                  >
                                    {substep.title}
                                  </span>
                                  {subState !== 'running' ? <span className="sr-only">{words[subState]}</span> : null}
                                </span>
                                {substep.detail ? (
                                  <span
                                    dir="ltr"
                                    title={substep.detail}
                                    className="font-mono max-w-2/5 shrink-0 truncate text-2xs text-ink-mute tabular-nums"
                                  >
                                    {substep.detail}
                                  </span>
                                ) : null}
                              </li>
                            )
                          })}
                        </ol>

                        {substepWindow.moreCount > 0 ? (
                          <Button
                            data-slot="agent-trail-more"
                            variant="ghost"
                            size="xs"
                            animated={animated}
                            className="mt-1 text-2xs text-ink-mute hover:text-ink"
                            onClick={() => setShowAllSubsteps((prev) => ({ ...prev, [step.id]: true }))}
                          >
                            {words.more(substepWindow.moreCount)}
                          </Button>
                        ) : substepWindow.foldable && showAllSubsteps[step.id] ? (
                          <Button
                            data-slot="agent-trail-fewer"
                            variant="ghost"
                            size="xs"
                            animated={animated}
                            className="mt-1 text-2xs text-ink-mute hover:text-ink"
                            onClick={() => setShowAllSubsteps((prev) => ({ ...prev, [step.id]: false }))}
                          >
                            {words.fewer}
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>

      <span data-slot="agent-trail-sr" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  )
}

export { AgentTrail }
