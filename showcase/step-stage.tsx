// Focused single-step container for tutorials, ADHD flow walkthroughs, and illustrated principles.
// Uses Sigrid's native directional page motion (`data-reveal="page"` + `data-from="end" | "start"`, `--motion-t-nav-page`)
// and calm-spring height easing (matching `Wizard`) so stepping forward/back feels tactile and concrete while keeping
// the progress bar and foot navigation anchored (R14).
import * as React from 'react'
import { motionCurve, moveMs, onMotionChange, springEasing, useMotionAllowed } from '../src/internal/motion'
import { Button, Cluster, Column, Heading, Icon, Progress, Select, Text } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { Go } from './parts'

export type StepMeta = {
  readonly id: string
  readonly shortLabel: string
  readonly title: string
  readonly lead: string
}

const HEIGHT_EASING = springEasing().linear
const revealDuration = () => moveMs('reveal')
const noDuration = () => 0

/** Optional takeaway, collapsed code disclosure, and follow-up links placed cleanly inside a step body. */
export function StepExtras({
  takeaway,
  code,
  codeTitle = 'View code',
  footerLink,
  animated = false,
}: {
  takeaway?: React.ReactNode
  code?: string
  codeTitle?: string
  footerLink?: React.ReactNode
  animated?: boolean
}) {
  if (!takeaway && !code && !footerLink) return null
  return (
    <div className="flex flex-col gap-4">
      {takeaway ? (
        <div className="max-w-prose text-xs leading-5 text-ink-mute">
          {takeaway}
        </div>
      ) : null}

      {code ? (
        <Disclosure label={codeTitle} animated={animated}>
          <div className="flex flex-col gap-2">
            <div className="flex justify-end">
              <CopyButton size="xs" label="Copy code" value={code} showLabel />
            </div>
            <pre className="min-w-0 overflow-x-auto rounded-md bg-paper-2 p-3 font-mono text-xs leading-5 text-ink [scrollbar-width:none]">
              {code}
            </pre>
          </div>
        </Disclosure>
      ) : null}

      {footerLink ? <Cluster gap="md" wrap>{footerLink}</Cluster> : null}
    </div>
  )
}

export function StepStage({
  kicker,
  steps,
  index,
  onSelect,
  code,
  codeTitle = 'View code',
  takeaway,
  footerLink,
  finishLabel = 'Browse components',
  onFinish,
  animated = false,
  children,
}: {
  kicker: string
  steps: readonly StepMeta[]
  index: number
  onSelect: (id: string) => void
  code?: string
  codeTitle?: string
  takeaway?: React.ReactNode
  footerLink?: React.ReactNode
  finishLabel?: string
  onFinish?: () => void
  animated?: boolean
  children: React.ReactNode
}) {
  const go = React.useContext(Go)
  const motionAllowed = useMotionAllowed(animated)
  const at = Math.min(Math.max(index, 0), Math.max(steps.length - 1, 0))
  const step = steps[at] ?? steps[0]!
  const stepId = step.id
  const prev = at > 0 ? steps[at - 1] : undefined
  const next = at < steps.length - 1 ? steps[at + 1] : undefined
  const pct = Math.round(((at + 1) / steps.length) * 100)

  const frame = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const measured = React.useRef({ at, stepId, height: 0 })
  const heightRun = React.useRef<Animation | null>(null)
  const duration = React.useSyncExternalStore(onMotionChange, motionAllowed ? revealDuration : noDuration, noDuration)

  // Track transition direction ('end' going forward, 'start' going back), matching `Wizard`.
  const [transition, setTransition] = React.useState<{ at: number; stepId: string; from?: 'start' | 'end' }>({
    at,
    stepId,
  })
  if (transition.at !== at || transition.stepId !== stepId) {
    const moving = transition.stepId !== stepId && motionAllowed
    setTransition({
      at,
      stepId,
      ...(moving ? { from: at >= transition.at ? 'end' : 'start' } : {}),
    })
  }
  const from = motionAllowed ? transition.from : undefined
  const measure = duration > 0

  const stopHeight = React.useCallback(() => {
    heightRun.current?.cancel()
    heightRun.current = null
  }, [])
  React.useLayoutEffect(() => stopHeight, [stopHeight])

  React.useLayoutEffect(() => {
    const frameElement = frame.current
    const bodyElement = body.current
    const previous = measured.current
    const changed = previous.at !== at || previous.stepId !== stepId
    const before = changed && heightRun.current ? frameElement?.offsetHeight ?? 0 : previous.height
    const after = measure ? bodyElement?.offsetHeight ?? 0 : 0
    measured.current = { at, stepId, height: after }
    if (changed || !duration || !frameElement) stopHeight()
    if (!changed) return
    if (duration && before && after && before !== after && typeof frameElement?.animate === 'function') {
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
  }, [at, stepId, duration, measure, stopHeight])

  React.useLayoutEffect(() => {
    const element = body.current
    if (!measure || !element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      measured.current.height = element.offsetHeight
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [measure])

  const options = React.useMemo(
    () =>
      steps.map((item, i) => ({
        value: item.id,
        label: `${i + 1}. ${item.shortLabel}`,
      })),
    [steps],
  )

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-7">
      {/* Persistent orientation bar: progress glides smoothly across steps instead of remounting. */}
      <Column gap="sm">
        {/* One layout at every step: on a phone the picker has its own row, on a wider frame a fixed width at the end. */}
        <div className="flex flex-col gap-2 @xl/showcase:flex-row @xl/showcase:items-center @xl/showcase:justify-between @xl/showcase:gap-3">
          <Text variant="note" mono>
            {kicker} · {at + 1} / {steps.length}
          </Text>
          <div className="w-full @xl/showcase:w-64 @xl/showcase:shrink-0">
            <Select
              className="w-full"
              aria-label={`Jump to step in ${kicker}`}
              value={step.id}
              options={options}
              animated={animated}
              onValueChange={(value) => {
                if (value && value !== step.id) onSelect(value)
              }}
            />
          </div>
        </div>
        <Progress aria-label={`${kicker} progress`} value={pct} />
      </Column>

      {/* Directional page transition viewport (`nav-page` movement + calm-spring height easing). */}
      <div className="-m-1 overflow-x-clip p-1">
        <div ref={frame}>
          <div ref={body}>
            <section
              key={step.id}
              id={step.id}
              aria-labelledby={`${step.id}-title`}
              data-reveal={from ? 'page' : undefined}
              data-from={from}
              className="flex flex-col gap-5"
            >
              <Column gap="xs">
                <Heading id={`${step.id}-title`} level={1} size="page" tabIndex={-1}>
                  {step.title}
                </Heading>
                <p className="max-w-prose text-sm leading-6 text-ink-soft sm:text-base">{step.lead}</p>
              </Column>

              {/* The step's own demo is a region of its own (R3): its solid action is counted there, apart from Next. */}
              <div className="min-w-0" data-primary-region="">{children}</div>

              <StepExtras
                takeaway={takeaway}
                code={code}
                codeTitle={codeTitle}
                footerLink={footerLink}
                animated={animated}
              />
            </section>
          </div>
        </div>
      </div>

      {/* Spatially stable (R14) foot navigation: on a phone Previous has the first row at the start and Next the second
          at the end, on a wider frame one row; the same places at every step. Next is the one solid action of the
          page at every step, so it keeps its weight from one step to the next (R14); a demo's own solid action is
          counted in the demo's region (R3, docs/patterns.md «Single-step guided flows»). */}
      <nav aria-label={`${kicker} navigation`} className="grid grid-cols-1 gap-3 border-t border-line pt-5 @xl/showcase:flex @xl/showcase:items-center @xl/showcase:justify-between">
        {prev ? (
          <Button variant="ghost" edge="start" className="justify-self-start" animated={animated} onClick={() => onSelect(prev.id)}>
            <Icon name="moveLeft" className="rtl:rotate-180" />
            {prev.shortLabel}
          </Button>
        ) : (
          <Button variant="ghost" edge="start" className="justify-self-start" animated={animated} onClick={() => go('overview')}>
            <Icon name="moveLeft" className="rtl:rotate-180" />
            Overview
          </Button>
        )}

        {next ? (
          <Button className="justify-self-end" animated={animated} onClick={() => onSelect(next.id)}>
            Next: {next.shortLabel}
            <Icon name="moveRight" className="rtl:rotate-180" />
          </Button>
        ) : (
          <Button className="justify-self-end" animated={animated} onClick={() => (onFinish ? onFinish() : go('components'))}>
            {finishLabel}
            <Icon name="moveRight" className="rtl:rotate-180" />
          </Button>
        )}
      </nav>
    </div>
  )
}
