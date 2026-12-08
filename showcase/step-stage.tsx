// Focused single-step container for tutorials, ADHD flow walkthroughs, and illustrated principles.
// Keeps every step within one calm viewport: compact progress header, one title + prompt, one interactive stage,
// optional collapsed code disclosure, and spatially stable (R14) Previous/Next navigation at the foot.
import * as React from 'react'
import { Button, Cluster, Column, Heading, Icon, Progress, Select, Text } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { Go } from './parts'

export type StepMeta = {
  readonly id: string
  readonly shortLabel: string
  readonly title: string
  readonly lead: string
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
  const step = steps[index] ?? steps[0]!
  const prev = index > 0 ? steps[index - 1] : undefined
  const next = index < steps.length - 1 ? steps[index + 1] : undefined
  const pct = Math.round(((index + 1) / steps.length) * 100)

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
      {/* Compact orientation bar: progress + instant jump selector, zero horizontal pill clutter. */}
      <Column gap="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Text variant="note" mono>
            {kicker} · {index + 1} / {steps.length}
          </Text>
          <div className="shrink-0">
            <Select
              size="sm"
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

      {/* Single focused step content */}
      <section id={step.id} aria-labelledby={`${step.id}-title`} className="flex flex-col gap-5">
        <Column gap="xs">
          <Heading id={`${step.id}-title`} level={1} size="page" tabIndex={-1}>
            {step.title}
          </Heading>
          <p className="max-w-prose text-sm leading-6 text-ink-soft sm:text-base">{step.lead}</p>
        </Column>

        <div className="min-w-0">{children}</div>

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
      </section>

      {/* Spatially stable (R14) foot navigation with ONE primary action (R3) */}
      <nav aria-label={`${kicker} navigation`} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        {prev ? (
          <Button variant="outline" onClick={() => onSelect(prev.id)}>
            <Icon name="moveLeft" className="rtl:rotate-180" />
            {prev.shortLabel}
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => go('overview')}>
            <Icon name="moveLeft" className="rtl:rotate-180" />
            Overview
          </Button>
        )}

        {next ? (
          <Button onClick={() => onSelect(next.id)}>
            Next: {next.shortLabel}
            <Icon name="moveRight" className="rtl:rotate-180" />
          </Button>
        ) : (
          <Button onClick={() => (onFinish ? onFinish() : go('components'))}>
            {finishLabel}
            <Icon name="moveRight" className="rtl:rotate-180" />
          </Button>
        )}
      </nav>
    </div>
  )
}
