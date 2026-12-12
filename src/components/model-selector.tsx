// Model and reasoning controls, with a token breakdown for the active context window.
// Adapted from Kokonut UI AI Model Selector and AI Context Meter (MIT, see THIRD_PARTY.md).
import { useRef } from 'react'
import { useLocale, useWords } from '../words'
import { cn } from '../lib/utils'
import { FOCUS_RING } from '../lib/focus'
import { RadioGroup, RadioGroupItem } from '../primitives/radio-group'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { Button } from '../primitives/button'
import { Select, type SelectOption } from '../primitives/select'
import { Disclosure } from './disclosure'
import { FormField } from './form-field'

export type ModelOption = SelectOption & {
  /** Lowest to highest. Omit for a model without configurable reasoning. */
  efforts?: readonly SelectOption[]
  defaultEffort?: string
}

export type ModelSelection = { model: string; effort?: string }

export type ModelSelectorProps = {
  models: readonly ModelOption[]
  value: ModelSelection
  onValueChange: (selection: ModelSelection) => void
  disabled?: boolean
}

// Preserve the named effort, then its relative position, then the destination's default.
function effortFor(from: ModelOption | undefined, to: ModelOption, current?: string) {
  const options = to.efforts ?? []
  if (options.some(option => option.value === current)) return current
  const previous = from?.efforts ?? []
  const index = previous.findIndex(option => option.value === current)
  if (index >= 0 && previous.length > 1) {
    return options[Math.round(index * (options.length - 1) / (previous.length - 1))]?.value
  }
  return options.find(option => option.value === to.defaultEffort)?.value ?? options[0]?.value
}

// Keep short choices visible. Descriptions belong beside radios, longer lists in a select.
function choices(label: string, options: readonly SelectOption[], value: string, onValueChange: (value: string) => void,
  disabled?: boolean, placeholder?: string) {
  const group = { 'aria-label': label, value, onValueChange }
  if (!options.length || options.length > 5) {
    return <Select {...group} options={options} disabled={disabled || !options.length} placeholder={placeholder ?? label} />
  }
  if (options.some(item => item.description)) {
    return (
      <RadioGroup {...group} disabled={disabled} className="min-w-0 grid-cols-1 wrap-anywhere">
        {options.map(item => (
          <RadioGroupItem key={item.value} value={item.value}>
            {item.label}
            {item.description && <span className="block text-2xs font-normal text-ink-soft">{item.description}</span>}
          </RadioGroupItem>
        ))}
      </RadioGroup>
    )
  }
  return (
    <ToggleGroup {...group} fill>
      {options.map(item => <ToggleGroupItem key={item.value} value={item.value} disabled={disabled}>{item.label}</ToggleGroupItem>)}
    </ToggleGroup>
  )
}

export function ModelSelector({ models, value, onValueChange, disabled }: ModelSelectorProps) {
  const words = useWords().aiDocuments
  const current = models.find(item => item.value === value.model)
  const effort = current && effortFor(undefined, current, value.effort)
  return (
    <div data-slot="model-selector" className="flex min-w-0 flex-wrap gap-3">
      <FormField className="min-w-0 flex-[2_1_13rem]" label={words.model}>
        {choices(words.model, models, value.model, model => {
          const next = models.find(item => item.value === model)
          if (next) onValueChange({ model, effort: effortFor(current, next, effort) })
        }, disabled, models.length ? words.model : words.noModels)}
      </FormField>
      {current?.efforts?.length ? (
        <FormField className="min-w-0 flex-[1_1_13rem]" label={words.effort}>
          {choices(words.effort, current.efforts, effort ?? '', next => onValueChange({ model: current.value, effort: next }), disabled)}
        </FormField>
      ) : null}
    </div>
  )
}

export type ContextSegment = { label: string; tokens: number }
export type ContextMeterProps = {
  segments: readonly ContextSegment[]
  limit: number
  defaultOpen?: boolean
  onCompact?: () => void
}

const fills = [
  'bg-accent-mark forced-colors:bg-[Highlight]',
  'bg-ink forced-colors:bg-[CanvasText]',
  'bg-ink-mute forced-colors:bg-[LinkText]',
  'bg-ink-soft forced-colors:bg-[GrayText]',
]
const count = (value: number) => Number.isSafeInteger(value) && value > 0 ? value : 0

export function ContextMeter({ segments, limit, defaultOpen, onCompact }: ContextMeterProps) {
  const words = useWords().aiDocuments
  const meter = useRef<HTMLDivElement>(null)
  const { format } = new Intl.NumberFormat(useLocale())
  const used = segments.reduce((sum, item) => sum + count(item.tokens), 0)
  const left = count(limit) - used
  const summary = format(used) + ' / ' + format(count(limit))
  const status = (left < 0 ? words.over : words.remaining) + ' · ' + format(Math.abs(left))
  return (
    <div data-slot="context-meter" className="min-w-0 text-sm tabular-nums">
      <div ref={meter} tabIndex={-1} role="meter" aria-label={words.tokens} aria-valuemin={0} aria-valuemax={count(limit) || 1}
        aria-valuenow={Math.min(used, count(limit))} aria-valuetext={summary + ' · ' + status}
        className={cn('flex h-2 overflow-hidden rounded-full bg-ink/10 forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:ring forced-colors:ring-[CanvasText]', FOCUS_RING)}>
        {segments.map((item, index) => count(item.tokens) > 0 && (
          <span key={index} className={cn(fills[index % fills.length],
            'relative not-first:before:absolute not-first:before:inset-y-0 not-first:before:start-0 not-first:before:w-0.5 not-first:before:bg-paper forced-colors:before:bg-[Canvas]')}
            style={{ flex: item.tokens }} />
        ))}
        {left > 0 && <span style={{ flex: left }} />}
      </div>
      <Disclosure className="mt-2" label={words.context} summary={<bdi dir="ltr">{summary}</bdi>} defaultOpen={defaultOpen}>
        <dl className="flex flex-col gap-1 py-2 text-ink-soft">
          {segments.map((item, index) => (
            <div key={index} className="flex items-center justify-between gap-2">
              <dt className="flex min-w-0 items-center gap-2 wrap-anywhere">
                <span className={cn('size-2 shrink-0 rounded-full forced-colors:forced-color-adjust-none', fills[index % fills.length])} />{item.label}
              </dt>
              <dd>{format(count(item.tokens))}</dd>
            </div>
          ))}
        </dl>
      </Disclosure>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span role="status" className={left < 0 ? 'text-destructive' : 'text-ink-soft'}>{status}</span>
        {onCompact && <Button variant="outline" size="sm" onClick={() => { meter.current?.focus(); onCompact() }}>{words.compact}</Button>}
      </div>
    </div>
  )
}
