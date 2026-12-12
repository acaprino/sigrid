// Focused single-step container for tutorials, ADHD flow walkthroughs, and illustrated principles.
// Only the step body scrolls and takes the directional page transition. Its height never positions the controls (R14).
import * as React from 'react'
import { useMotionAllowed } from '../src/internal/motion'
import { Button, Cluster, Column, Heading, Icon, Progress, ScrollArea, Select, Text } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { Go } from './parts'

export type StepMeta = {
  readonly id: string
  readonly shortLabel: string
  readonly title: string
  readonly lead: string
}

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
  const finish = onFinish ?? (() => go('components'))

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
  const options = React.useMemo(
    () =>
      steps.map((item, i) => ({
        value: item.id,
        label: `${i + 1}. ${item.shortLabel}`,
      })),
    [steps],
  )

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-4 py-4 @xl/showcase:gap-6 @xl/showcase:py-6 short:gap-2 short:py-2">
      <Column gap="sm">
        <div className="flex flex-col gap-2 @lg/showcase:flex-row @lg/showcase:items-center @lg/showcase:justify-between @lg/showcase:gap-3">
          <Text variant="note" mono>{kicker}</Text>
          <div className="w-full @lg/showcase:w-64 @lg/showcase:shrink-0">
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
        {/* Keeping the counter inline prevents Progress adding a row for “Complete” on the last step. */}
        <Progress
          aria-label={`${kicker} progress`}
          value={at + 1}
          max={steps.length}
          valueText={`${at + 1} / ${steps.length}`}
          showValue
          inline
          className="w-full"
        />
      </Column>

      {/* A new scroll area starts each step at the top, even after opening a long code example. */}
      <div className="-m-1 min-h-0 flex-1">
        <ScrollArea key={stepId} aria-label={step.title} fill pad="xs" data-scroll-shade="">
          <section
            id={stepId}
            data-reveal={from ? 'page' : undefined}
            data-from={from}
            className="flex scroll-mt-1 flex-col gap-6"
          >
            <Column gap="xs">
              <Heading id={`${stepId}-title`} level={1} size="page" tabIndex={-1}>
                {step.title}
              </Heading>
              <p className="max-w-prose text-sm leading-6 text-ink-soft @xl/showcase:text-base">{step.lead}</p>
            </Column>

            {/* The demo's solid action belongs to a separate region from Next (R3). */}
            <div className="min-w-0" data-primary-region="">{children}</div>

            <StepExtras
              takeaway={takeaway}
              code={code}
              codeTitle={codeTitle}
              footerLink={footerLink}
              animated={animated}
            />
          </section>
        </ScrollArea>
      </div>

      <nav aria-label={`${kicker} navigation`} className="grid shrink-0 grid-cols-1 gap-3 border-t border-line pt-4 @lg/showcase:grid-cols-2 short:pt-2">
        <Button
          variant="ghost"
          edge="start"
          className="w-full justify-start justify-self-start @lg/showcase:max-w-64"
          animated={animated}
          onClick={() => prev ? onSelect(prev.id) : go('overview')}
        >
          <Icon name="moveLeft" className="rtl:rotate-180" />
          {prev?.shortLabel ?? 'Overview'}
        </Button>
        <Button
          className="w-full justify-between justify-self-end @lg/showcase:max-w-64"
          animated={animated}
          onClick={next ? () => onSelect(next.id) : finish}
        >
          {next ? `Next: ${next.shortLabel}` : finishLabel}
          <Icon name="moveRight" className="rtl:rotate-180" />
        </Button>
      </nav>
    </div>
  )
}
