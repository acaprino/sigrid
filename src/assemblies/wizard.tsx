// A path of steps taken one at a time: a form too long for one screen, a setup, a signup. One question on the
// screen, the path above it (`Steps`: where one is, what is done, what is left), and two persistent buttons at its foot
// (R14): «Back» at the start, its place kept but unseen on the first step, where there is nowhere to go back to, and
// the one solid button at the end, «Continue» until the last step and then the app's own word («Create the account»).
// The app holds where the person is (`current`) and what they answered; the wizard draws the step and asks to move.
// A step that is not answered yet keeps the person there: its button is off (`canContinue: false`), and the app says
// what is missing in the step itself, or in a quiet line beside the button (`blockedReason`). A step already done is a button of the path: going back never loses an answer,
// since the answers are the app's. Enter in a field of the step goes on, as in any form.
// When the step changes, its title takes the focus. With motion on, the step enters from its side of the path
// and the body eases to its new height. When the host bounds the wizard, the body scrolls above fixed actions.
import * as React from 'react'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { motionCurve, moveMs, onMotionChange, springEasing, useMotionAllowed } from '../internal/motion'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { Steps } from '../components/steps'

/** One step of a path. */
export type WizardStep = {
  id: string
  /** The name of the step in the path («Account», «Plan»): short. */
  label: string
  /** The question of the step, as its title when it is the one on the screen. Absent: its `label`. */
  title?: string | undefined
  /** A line under the title: what is asked, and why. */
  description?: string | undefined
  /** `false` while the step is not answered: the button that goes on is off. Default `true`. */
  canContinue?: boolean | undefined
  /**
   * Why the step cannot continue yet («Write a name to go on»), when `canContinue` is `false`: a quiet line beside the
   * button that goes on, which stays reachable and says it as its description.
   */
  blockedReason?: string | undefined
}

export type WizardProps = {
  /** The name of the path for screen readers («Signup»). */
  label: string
  steps: readonly WizardStep[]
  /** The step on the screen, counting from 0, which the app holds. */
  current: number
  onCurrentChange: (index: number) => void
  /** The last step was confirmed. */
  onFinish: () => void
  /** The word of the button of the last step («Create the account»). Absent: the toolkit's word («Finish»). */
  finishLabel?: string | undefined
  /** The last step is being saved: its button waits in its place. */
  busy?: boolean | undefined
  /** The step comes in with a movement, and the buttons answer the press. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
  /** What the step on the screen asks: its fields, drawn by the app for that step. */
  children: (step: WizardStep, index: number) => React.ReactNode
}

const HEIGHT_EASING = springEasing().linear
const revealDuration = () => moveMs('reveal')
const noDuration = () => 0

/** A path of steps taken one at a time, with the path above the step and two buttons at its foot. */
function Wizard({ label, steps, current, onCurrentChange, onFinish, finishLabel, busy = false, animated, className, children }: WizardProps) {
  const words = useWords().wizard
  const motionAllowed = useMotionAllowed(animated)
  const at = Math.min(Math.max(current, 0), Math.max(steps.length - 1, 0))
  const step = steps[at]
  const stepId = step?.id
  const last = at === steps.length - 1
  const title = React.useRef<HTMLHeadingElement>(null)
  const viewport = React.useRef<HTMLDivElement>(null)
  const frame = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const measured = React.useRef({ at, current, stepId, height: 0 })
  const heightRun = React.useRef<Animation | null>(null)
  const duration = React.useSyncExternalStore(onMotionChange, motionAllowed ? revealDuration : noDuration, noDuration)
  const [page, setPage] = React.useState<{ at: number; current: number; stepId: string | undefined; from?: 'start' | 'end' }>({ at, current, stepId })
  const requested = !Object.is(page.current, current)
  const moved = !Object.is(page.at, at)
  if (moved || requested || page.stepId !== stepId) {
    const moving = moved && requested && page.stepId !== undefined && stepId !== undefined && motionAllowed
    setPage({ at, current, stepId, ...(moving ? { from: at > page.at ? 'end' : 'start' } : {}) })
  }
  const from = motionAllowed ? page.from : undefined
  const measure = duration > 0 && step !== undefined

  const stopHeight = React.useCallback(() => {
    heightRun.current?.cancel()
    heightRun.current = null
  }, [])
  React.useLayoutEffect(() => stopHeight, [stopHeight])
  React.useLayoutEffect(() => {
    const frameElement = frame.current
    const bodyElement = body.current
    const previous = measured.current
    const changed = !Object.is(previous.at, at)
    const stepped = changed && !Object.is(previous.current, current)
    // On rapid navigation the next run starts at the currently drawn height.
    const before = stepped && heightRun.current ? frameElement?.offsetHeight ?? 0 : previous.height
    const after = measure ? bodyElement?.offsetHeight ?? 0 : 0
    measured.current = { at, current, stepId, height: after }
    if (changed || previous.stepId !== stepId || !duration || !frameElement) stopHeight()
    if (!changed) return
    if (stepped && duration && before && after && before !== after && typeof frameElement?.animate === 'function') {
      const easing = globalThis.CSS?.supports?.('animation-timing-function', HEIGHT_EASING)
        ? HEIGHT_EASING
        : `cubic-bezier(${motionCurve('move').join(',')})`
      const run = frameElement.animate(
        [{ height: `${before}px`, overflow: 'clip' }, { height: `${after}px`, overflow: 'clip' }],
        { duration, easing },
      )
      heightRun.current = run
      run.onfinish = () => {
        if (heightRun.current === run) heightRun.current = null
      }
    }
    if (viewport.current) viewport.current.scrollTop = 0
    title.current?.focus()
  })

  React.useLayoutEffect(() => {
    const element = body.current
    if (!measure || !element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      measured.current.height = element.offsetHeight
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [measure])
  if (step === undefined) return null
  const ready = step.canContinue !== false && !busy
  const blocked = step.canContinue === false && step.blockedReason?.trim() ? step.blockedReason : undefined
  const go = () => {
    if (!ready) return
    if (last) onFinish()
    else onCurrentChange(at + 1)
  }
  return (
    <div data-slot="wizard" className={cn('flex min-h-0 min-w-0 flex-col gap-6', className)}>
      <Steps aria-label={label} orientation="horizontal" steps={steps.map((item) => ({ label: item.label }))} current={at} onStepSelect={busy ? undefined : onCurrentChange} className="w-full shrink-0" />
      <form
        data-slot="wizard-step"
        noValidate
        className="flex min-h-0 min-w-0 flex-auto flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault()
          go()
        }}
      >
        <div ref={viewport} data-slot="wizard-viewport" className="-m-1 min-h-0 min-w-0 flex-auto overflow-x-hidden overflow-y-auto p-1">
          <div ref={frame} data-slot="wizard-size">
            <div ref={body} className="flex min-w-0 flex-col gap-6">
              <div key={step.id} data-slot="wizard-body" data-reveal={from ? 'page' : undefined} data-from={from} className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-col gap-1">
                  {/* The section title takes the focus when the step changes. */}
                  <h2 ref={title} tabIndex={-1} data-slot="wizard-title" className={cn("min-w-0 text-xl font-heading text-ink", FOCUS_TARGET)}>
                    {step.title ?? step.label}
                  </h2>
                  {step.description ? <p className="text-sm text-ink-mute">{step.description}</p> : null}
                </div>
                {children(step, at)}
              </div>
            </div>
          </div>
        </div>
        <div data-slot="wizard-actions" className="flex shrink-0 items-center gap-2">
          {/* On the first step Back keeps its place, unseen and out of reach, so Continue does not move (R14). */}
          <Button type="button" variant="outline" disabled={at === 0 || busy} animated={animated} className={at === 0 ? 'invisible' : undefined} onClick={() => onCurrentChange(at - 1)}>
            {words.back}
          </Button>
          {/* The reason is the button's description; the line beside it is the same words for the eye. */}
          <p data-slot="wizard-blocked-reason" aria-hidden="true" className="min-w-0 flex-1 text-end text-xs text-balance text-ink-mute">
            {blocked}
          </p>
          <Button type="submit" disabled={step.canContinue === false} disabledReason={blocked} loading={busy} animated={animated}>
            {last ? (finishLabel ?? words.finish) : words.next}
          </Button>
        </div>
      </form>
    </div>
  )
}

export { Wizard }
