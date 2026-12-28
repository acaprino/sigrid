// Field inputs and validation scoped to one generated form.
import { watchHeading } from '../internal/typography'
import * as React from 'react'
import {
  MAX_PRIMARY_CHOICES, isValidIsoDate,
  type GenResolvedNode, type GenerativeRenderHelpers,
} from '../internal/generative-lang'
import { useFieldProblem } from '../internal/field-group'
import { focusInvalid } from '../internal/focus-current'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { Input } from '../primitives/input'
import { Cluster, Column, Text } from '../primitives/layout'
import { NumberField } from '../primitives/number-field'
import { Select, type SelectOption } from '../primitives/select'
import { Slider } from '../primitives/slider'
import { Switch } from '../primitives/switch'
import { Textarea } from '../primitives/textarea'
import { DateField, DateRangeField, type DateRange } from '../components/DateField'
import { ActionChecklist, type ChecklistItem } from '../components/action-checklist'
import { Disclosure } from '../components/disclosure'
import { FormField } from '../components/form-field'
import { SettingRow } from '../components/setting-row'
import { ChoiceCard, ChoiceCards } from './LookSettings'

type GenerativeFormContextValue = {
  readonly values: Readonly<Record<string, unknown>>
  readonly errors: Readonly<Record<string, string>>
  readonly disabled: boolean
  readonly errorKey: number
  readonly setFieldValue: (name: string, value: unknown) => void
}

const GenerativeFormContext = React.createContext<GenerativeFormContextValue | null>(null)

type ExtractedFieldMeta = {
  readonly name: string
  readonly defaultValue: unknown
  readonly required: boolean
}

const FORM_FIELD_PARTS = new Set([
  'TextField',
  'ChoiceField',
  'SwitchField',
  'CheckboxField',
  'NumberField',
  'SliderField',
  'DateField',
  'DateRangeField',
  'Checklist',
])

function isGenResolvedNode(value: unknown): value is GenResolvedNode {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { readonly kind?: unknown; readonly id?: unknown }
  return (candidate.kind === 'element' || candidate.kind === 'pending') && typeof candidate.id === 'string'
}

function defaultForField(part: string, props: Readonly<Record<string, unknown>>): unknown {
  switch (part) {
    case 'SwitchField':
    case 'CheckboxField':
      return props.defaultValue !== undefined ? props.defaultValue : false
    case 'ChoiceField':
      if (props.multiple === true) {
        return Array.isArray(props.defaultValues) ? props.defaultValues : []
      }
      return props.defaultValue !== undefined ? props.defaultValue : ''
    case 'NumberField':
    case 'SliderField':
      return typeof props.defaultValue === 'number'
        ? props.defaultValue
        : typeof props.min === 'number'
          ? props.min
          : 0
    case 'DateField':
      return typeof props.defaultValue === 'string' && isValidIsoDate(props.defaultValue)
        ? props.defaultValue
        : null
    case 'DateRangeField': {
      const start = props.defaultStart
      const end = props.defaultEnd
      if (typeof start === 'string' && typeof end === 'string' && isValidIsoDate(start) && isValidIsoDate(end)) {
        const validOrder = props.rangeUnit === 'nights' ? start < end : start <= end
        if (validOrder) return { start, end }
      }
      return null
    }
    case 'Checklist': {
      if (!Array.isArray(props.items)) return []
      const ids: string[] = []
      for (const item of props.items) {
        if (!item || typeof item !== 'object') continue
        const candidate = item as { readonly id?: unknown; readonly checked?: unknown }
        if (typeof candidate.id === 'string' && candidate.checked !== false) {
          ids.push(candidate.id)
        }
      }
      return ids
    }
    default:
      return props.defaultValue !== undefined ? props.defaultValue : ''
  }
}

function collectFormFields(nodes: readonly GenResolvedNode[]): ExtractedFieldMeta[] {
  const out: ExtractedFieldMeta[] = []
  const visitNode = (node: GenResolvedNode) => {
    if (node.kind !== 'element') return
    const name = typeof node.props.name === 'string' ? node.props.name.trim() : ''
    if (name && FORM_FIELD_PARTS.has(node.part)) {
      out.push({
        name,
        defaultValue: defaultForField(node.part, node.props),
        required: node.props.required === true,
      })
    }
    for (const propValue of Object.values(node.props)) {
      visitValue(propValue)
    }
  }
  const visitValue = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    if (isGenResolvedNode(value)) {
      visitNode(value)
      return
    }
    if (Array.isArray(value)) {
      for (const item of value) visitValue(item)
      return
    }
    for (const nested of Object.values(value as Record<string, unknown>)) {
      visitValue(nested)
    }
  }
  for (const node of nodes) visitNode(node)
  return out
}

export function GenerativeFormBlock({
  nodeId,
  title,
  description,
  fields,
  intent,
  submitLabel,
  confirmTitle,
  confirmDescription,
  destructive,
  demotedPrimary,
  helpers,
}: {
  readonly nodeId: string
  readonly title?: string | undefined
  readonly description?: string | undefined
  readonly fields: readonly GenResolvedNode[]
  readonly intent: string
  readonly submitLabel?: string | undefined
  readonly confirmTitle?: string | undefined
  readonly confirmDescription?: string | undefined
  readonly destructive?: boolean | undefined
  readonly demotedPrimary?: boolean | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const words = useWords()
  const formRef = React.useRef<HTMLFormElement>(null)
  const fieldMetas = React.useMemo(() => collectFormFields(fields), [fields])
  const [touchedValues, setTouchedValues] = React.useState<Readonly<Record<string, unknown>>>({})
  const [errors, setErrors] = React.useState<Readonly<Record<string, string>>>({})
  const [errorKey, setErrorKey] = React.useState(0)

  const mergedValues = React.useMemo(() => {
    const out: Record<string, unknown> = {}
    const fieldNames = new Set<string>()
    for (const { name, defaultValue } of fieldMetas) {
      fieldNames.add(name)
      out[name] = Object.prototype.hasOwnProperty.call(touchedValues, name) ? touchedValues[name] : defaultValue
    }
    for (const [key, val] of Object.entries(touchedValues)) {
      if (!fieldNames.has(key) && Array.isArray(val) && val.length > 0) {
        out[key] = val
      }
    }
    return out
  }, [fieldMetas, touchedValues])

  const setFieldValue = React.useCallback((name: string, value: unknown) => {
    setTouchedValues((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => {
      if (!(name in prev)) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }, [])

  const disabled = !helpers.canTrigger(intent)
  const ctxValue = React.useMemo<GenerativeFormContextValue>(
    () => ({ values: mergedValues, errors, errorKey, disabled, setFieldValue }),
    [mergedValues, errors, errorKey, disabled, setFieldValue],
  )

  const buttonLabel = submitLabel?.trim() || words.generative.submit

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!helpers.canTrigger(intent)) return
    const nextErrors: Record<string, string> = {}
    for (const meta of fieldMetas) {
      if (!meta.required) continue
      const current = mergedValues[meta.name]
      const empty =
        current === undefined ||
        current === null ||
        current === false ||
        (typeof current === 'string' && current.trim() === '') ||
        (Array.isArray(current) && current.length === 0)
      if (empty) nextErrors[meta.name] = words.common.required ?? 'Required'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setErrorKey((k) => k + 1)
      requestAnimationFrame(() => {
        if (formRef.current) focusInvalid(formRef.current)
      })
      return
    }
    const needsConfirm = Boolean(confirmTitle?.trim()) || destructive === true
    helpers.triggerAction({
      intent,
      values: mergedValues,
      ...(needsConfirm
        ? {
            confirm: {
              title: confirmTitle?.trim() || buttonLabel,
              description: confirmDescription,
              confirmLabel: buttonLabel,
              destructive: destructive === true,
            },
          }
        : {}),
    })
  }

  // R3: destructive actions ask via ConfirmDialog from an outline trigger; demoted primaries use secondary.
  const submitVariant = destructive
    ? 'outline'
    : demotedPrimary
      ? 'secondary'
      : 'default'

  return (
    <GenerativeFormContext.Provider value={ctxValue}>
      <form
        ref={formRef}
        noValidate
        data-slot="generative-form"
        data-node-id={nodeId}
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-col gap-3"
      >
        {title ? (
          <div className="flex min-w-0 flex-col gap-1">
            <h3 ref={watchHeading} className="type-headline text-ink">{title}</h3>
            {description ? <Text as="p" variant="note">{description}</Text> : null}
          </div>
        ) : description ? (
          <Text as="p" variant="note">{description}</Text>
        ) : null}
        <Column gap="md">{helpers.renderNodes(fields)}</Column>
        <Cluster justify="end" gap="sm">
          <Button type="submit" disabled={disabled} variant={submitVariant} animated={helpers.animated}>
            {buttonLabel}
          </Button>
        </Cluster>
      </form>
    </GenerativeFormContext.Provider>
  )
}

export function GenerativeTextFieldBlock({
  name,
  label,
  placeholder,
  help,
  defaultValue,
  multiline,
  mono,
  required,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly placeholder?: string | undefined
  readonly help?: string | undefined
  readonly defaultValue?: string | undefined
  readonly multiline?: boolean | undefined
  readonly mono?: boolean | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const [local, setLocal] = React.useState(defaultValue ?? '')
  const value = form ? String(form.values[name] ?? defaultValue ?? '') : local
  const error = form?.errors[name]

  const handleChange = (next: string) => {
    if (form) form.setFieldValue(name, next)
    else setLocal(next)
  }

  return (
    <FormField
      label={label}
      help={help}
      error={error}
      errorKey={form?.errorKey}
      required={required}
      animated={helpers.animated}
    >
      {multiline ? (
        <Textarea
          name={name}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          mono={mono}
          maxRows={6}
          onChange={(e) => handleChange(e.target.value)}
        />
      ) : (
        <Input
          name={name}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          mono={mono}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (!form && intent && e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && value.trim() !== '') {
              e.preventDefault()
              if (!e.repeat) helpers.triggerAction({ intent, values: { [name]: value } })
            }
          }}
        />
      )}
    </FormField>
  )
}

export function GenerativeChoiceFieldBlock({
  name,
  label,
  help,
  placeholder,
  options,
  defaultValue,
  multiple,
  defaultValues,
  display,
  required,
  compacted,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly help?: string | undefined
  readonly placeholder?: string | undefined
  readonly options: readonly {
    readonly value: string
    readonly label: string
    readonly note?: string | undefined
    readonly detail?: string | undefined
  }[]
  readonly defaultValue?: string | undefined
  readonly multiple?: boolean | undefined
  readonly defaultValues?: readonly string[] | undefined
  readonly display?: 'auto' | 'cards' | 'select' | undefined
  readonly required?: boolean | undefined
  readonly compacted?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const words = useWords()
  const headingId = React.useId()
  const helpId = headingId + '-help'
  const errorId = headingId + '-error'
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const fallback = defaultValue ?? (required ? '' : (options[0]?.value ?? ''))
  const [local, setLocal] = React.useState(fallback)
  const value = form ? String(form.values[name] ?? fallback) : local
  const error = form?.errors[name]

  const fallbackMulti = React.useMemo<readonly string[]>(() => {
    if (!defaultValues) return []
    const valid = new Set(options.map((opt) => opt.value))
    const seen = new Set<string>()
    const cleaned: string[] = []
    for (const entry of defaultValues) {
      if (valid.has(entry) && !seen.has(entry)) {
        seen.add(entry)
        cleaned.push(entry)
      }
    }
    return cleaned
  }, [defaultValues, options])
  const [localMulti, setLocalMulti] = React.useState<readonly string[]>(fallbackMulti)
  const selectedValues = React.useMemo<readonly string[]>(() => {
    if (!form) return localMulti
    const raw = form.values[name]
    if (Array.isArray(raw)) return raw.filter((entry): entry is string => typeof entry === 'string')
    return fallbackMulti
  }, [form, name, localMulti, fallbackMulti])

  const selectOptions = React.useMemo<readonly SelectOption[]>(
    () =>
      options.map((opt) => ({
        value: opt.value,
        label: opt.label,
        description: opt.note,
      })),
    [options],
  )

  const handlePick = (next: string) => {
    if (form) form.setFieldValue(name, next)
    else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  const handleToggleMulti = (optValue: string, checked: boolean) => {
    const nextSet = new Set(selectedValues)
    if (checked) nextSet.add(optValue)
    else nextSet.delete(optValue)
    const next = options.map((opt) => opt.value).filter((v) => nextSet.has(v))
    if (form) {
      form.setFieldValue(name, next)
    } else {
      setLocalMulti(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  // ADHD rule #2: >5 choices or explicit `select` mode compacts into `Select` instead of overflowing choice cards.
  const useCards =
    !multiple &&
    !compacted &&
    display !== 'select' &&
    options.length > 0 &&
    options.length <= MAX_PRIMARY_CHOICES &&
    (display === 'cards' || options.some((opt) => Boolean(opt.note || opt.detail)))

  // Report errors to any enclosing `<Disclosure revealErrors>` when not delegating to `FormField`.
  const usesFormField = !multiple && !useCards
  useFieldProblem(!usesFormField && Boolean(error))

  if (multiple) {
    const fold = (compacted === true || options.length > MAX_PRIMARY_CHOICES) && options.length > MAX_PRIMARY_CHOICES
    const visible = fold ? options.slice(0, MAX_PRIMARY_CHOICES) : options
    const rest = fold ? options.slice(MAX_PRIMARY_CHOICES) : []
    const hiddenSelectedCount = rest.filter((opt) => selectedValues.includes(opt.value)).length
    const renderOption = (opt: (typeof options)[number]) => {
      const checked = selectedValues.includes(opt.value)
      const optionLabel =
        opt.note || opt.detail ? (
          <span className="flex min-w-0 items-baseline justify-between gap-2">
            <span className="min-w-0">
              <span className="block font-medium text-ink">{opt.label}</span>
              {opt.note ? <span className="block text-xs text-ink-mute">{opt.note}</span> : null}
            </span>
            {opt.detail ? (
              <span className="shrink-0 font-numeric text-xs font-medium text-ink-soft tabular-nums">
                {opt.detail}
              </span>
            ) : null}
          </span>
        ) : (
          opt.label
        )
      return (
        <Checkbox
          key={opt.value}
          name={name}
          value={opt.value}
          label={optionLabel}
          disabled={disabled}
          checked={checked}
          aria-invalid={error ? true : undefined}
          onCheckedChange={(state) => handleToggleMulti(opt.value, state === true)}
          animated={helpers.animated}
        />
      )
    }

    return (
      <div data-slot="generative-choice-field" data-multiple="" className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span id={headingId} className="text-sm font-medium text-ink">
            {label}
            {required ? <span aria-hidden="true" className="ms-0.5 text-ink"> *</span> : null}
          </span>
          {help ? <span id={helpId} className="text-xs text-ink-mute">{help}</span> : null}
        </div>
        <div
          role="group"
          aria-labelledby={headingId}
          aria-describedby={error ? errorId : help ? helpId : undefined}
          className="flex min-w-0 flex-col gap-2"
        >
          {visible.map(renderOption)}
          {rest.length > 0 ? (
            <Disclosure
              label={words.generative.moreOptions(rest.length)}
              summary={hiddenSelectedCount > 0 ? words.generative.selectedCount(hiddenSelectedCount) : undefined}
              summaryWhen="closed"
              revealErrors
              animated={helpers.animated}
            >
              <div className="flex min-w-0 flex-col gap-2">
                {rest.map(renderOption)}
              </div>
            </Disclosure>
          ) : null}
        </div>
        {error ? (
          <p id={errorId} role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    )
  }

  if (!useCards) {
    return (
      <FormField
        label={label}
        help={help}
        error={error}
        errorKey={form?.errorKey}
        required={required}
        animated={helpers.animated}
      >
        <Select
          options={selectOptions}
          disabled={disabled}
          value={value}
          onValueChange={handlePick}
          placeholder={placeholder ?? words.generative.chooseOption}
          animated={helpers.animated}
        />
      </FormField>
    )
  }

  return (
    <div data-slot="generative-choice-field" className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span id={headingId} className="text-sm font-medium text-ink">
          {label}
          {required ? <span aria-hidden="true" className="ms-0.5 text-ink"> *</span> : null}
        </span>
        {help ? <span id={helpId} className="text-xs text-ink-mute">{help}</span> : null}
      </div>
      <ChoiceCards
        labelledBy={headingId}
        columns={options.length <= 2 ? 2 : 3}
        required={required}
        invalid={Boolean(error)}
        describedBy={error ? errorId : help ? helpId : undefined}
      >
        {options.map((opt, index) => (
          <ChoiceCard
            key={opt.value}
            choice={value === opt.value}
            tabStop={value === opt.value || (!value && index === 0)}
            disabled={disabled}
            name={opt.label}
            note={opt.note ?? ''}
            detail={opt.detail}
            onChoose={() => handlePick(opt.value)}
          />
        ))}
      </ChoiceCards>
      {error ? (
        <p id={errorId} role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function GenerativeSwitchFieldBlock({
  name,
  label,
  help,
  defaultValue,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly help?: string | undefined
  readonly defaultValue?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const [local, setLocal] = React.useState(defaultValue === true)
  const checked = form ? Boolean(form.values[name] ?? defaultValue ?? false) : local

  const handleToggle = (next: boolean) => {
    if (form) form.setFieldValue(name, next)
    else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  return (
    <SettingRow
      label={label}
      description={help}
      control={
        <Switch
          aria-label={label}
          name={name}
          disabled={disabled}
          checked={checked}
          onCheckedChange={handleToggle}
          animated={helpers.animated}
        />
      }
    />
  )
}

export function GenerativeCheckboxFieldBlock({
  name,
  label,
  defaultValue,
  required,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly defaultValue?: boolean | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const [local, setLocal] = React.useState(defaultValue === true)
  const checked = form ? Boolean(form.values[name] ?? defaultValue ?? false) : local
  const error = form?.errors[name]
  useFieldProblem(Boolean(error))

  const handleToggle = (next: boolean | 'indeterminate') => {
    const bool = next === true
    if (form) form.setFieldValue(name, bool)
    else {
      setLocal(bool)
      if (intent) helpers.triggerAction({ intent, values: { [name]: bool } })
    }
  }

  return (
    <div data-slot="generative-checkbox-field" className="flex min-w-0 flex-col gap-1">
      <Checkbox
        name={name}
        label={label}
        disabled={disabled}
        checked={checked}
        required={required}
        aria-invalid={error ? true : undefined}
        onCheckedChange={handleToggle}
        animated={helpers.animated}
      />
      {error ? (
        <p role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function GenerativeNumberFieldBlock({
  name,
  label,
  min = 0,
  max,
  step = 1,
  defaultValue,
  help,
  required,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly min?: number | undefined
  readonly max?: number | undefined
  readonly step?: number | undefined
  readonly defaultValue?: number | undefined
  readonly help?: string | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1
  const resolvedMax = max ?? Math.max(999_999, min, defaultValue ?? 0)
  const initial = Math.min(resolvedMax, Math.max(min, defaultValue ?? min))
  const [local, setLocal] = React.useState(initial)
  const rawFormVal = form?.values[name]
  const value = form
    ? typeof rawFormVal === 'number' && Number.isFinite(rawFormVal)
      ? rawFormVal
      : initial
    : local
  const error = form?.errors[name]

  const handleChange = (next: number) => {
    if (form) {
      form.setFieldValue(name, next)
    } else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  return (
    <FormField
      label={label}
      help={help}
      error={error}
      errorKey={form?.errorKey}
      required={required}
      animated={helpers.animated}
    >
      <NumberField
        className="max-w-full"
        value={value}
        onValueChange={handleChange}
        min={min}
        max={resolvedMax}
        step={safeStep}
        disabled={disabled}
      />
    </FormField>
  )
}

function formatSliderValue(value: number, unit?: string | undefined): string {
  const trimmed = unit?.trim()
  if (!trimmed) return String(value)
  return trimmed === '%' || trimmed.startsWith('°') ? `${value}${trimmed}` : `${value} ${trimmed}`
}

export function GenerativeSliderFieldBlock({
  name,
  label,
  min = 0,
  max = 100,
  step = 1,
  defaultValue,
  unit,
  valueBubble = true,
  help,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly min?: number | undefined
  readonly max?: number | undefined
  readonly step?: number | undefined
  readonly defaultValue?: number | undefined
  readonly unit?: string | undefined
  readonly valueBubble?: boolean | undefined
  readonly help?: string | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1
  const initial = Math.min(max, Math.max(min, defaultValue ?? min))
  const [local, setLocal] = React.useState(initial)
  const rawFormVal = form?.values[name]
  const value = form
    ? typeof rawFormVal === 'number' && Number.isFinite(rawFormVal)
      ? rawFormVal
      : initial
    : local
  const error = form?.errors[name]

  const formatValue = React.useCallback((v: number) => formatSliderValue(v, unit), [unit])
  const readout = formatValue(value)

  const handleChange = (next: number) => {
    if (form) {
      form.setFieldValue(name, next)
    } else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  return (
    <FormField
      label={
        <span className="flex w-full min-w-0 items-baseline justify-between gap-2">
          <span className="min-w-0">{label}</span>
          <span
            data-slot="generative-slider-value"
            aria-hidden="true"
            className="shrink-0 font-numeric text-xs font-medium text-ink-soft tabular-nums"
          >
            {readout}
          </span>
        </span>
      }
      help={help}
      error={error}
      errorKey={form?.errorKey}
      animated={helpers.animated}
    >
      <Slider
        aria-label={label}
        value={value}
        onValueChange={handleChange}
        min={min}
        max={max}
        step={safeStep}
        disabled={disabled}
        formatValue={formatValue}
        valueBubble={valueBubble}
      />
    </FormField>
  )
}

export function GenerativeDateFieldBlock({
  name,
  label,
  defaultValue,
  min,
  max,
  placeholder,
  help,
  required,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly defaultValue?: string | undefined
  readonly min?: string | undefined
  readonly max?: string | undefined
  readonly placeholder?: string | undefined
  readonly help?: string | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const initial = defaultValue && isValidIsoDate(defaultValue) ? defaultValue : null
  const [local, setLocal] = React.useState<string | null>(initial)
  const rawFormVal = form?.values[name]
  const value: string | null = form
    ? Object.prototype.hasOwnProperty.call(form.values, name)
      ? typeof rawFormVal === 'string'
        ? rawFormVal
        : null
      : initial
    : local
  const error = form?.errors[name]

  const handleChange = (next: string | null) => {
    if (form) {
      form.setFieldValue(name, next)
    } else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  return (
    <FormField
      label={label}
      help={help}
      error={error}
      errorKey={form?.errorKey}
      required={required}
      animated={helpers.animated}
    >
      <DateField
        value={value}
        onChange={handleChange}
        min={min}
        max={max}
        placeholder={placeholder}
        disabled={disabled}
        animated={helpers.animated}
      />
    </FormField>
  )
}

function isDateRangeValue(value: unknown): value is DateRange {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { readonly start?: unknown; readonly end?: unknown }
  return typeof candidate.start === 'string' && typeof candidate.end === 'string'
}

export function GenerativeDateRangeFieldBlock({
  name,
  label,
  defaultStart,
  defaultEnd,
  min,
  max,
  rangeUnit = 'days',
  placeholder,
  help,
  required,
  intent,
  helpers,
}: {
  readonly name: string
  readonly label: string
  readonly defaultStart?: string | undefined
  readonly defaultEnd?: string | undefined
  readonly min?: string | undefined
  readonly max?: string | undefined
  readonly rangeUnit?: 'days' | 'nights' | undefined
  readonly placeholder?: string | undefined
  readonly help?: string | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const initial = React.useMemo<DateRange | null>(() => {
    if (!defaultStart || !defaultEnd) return null
    if (!isValidIsoDate(defaultStart) || !isValidIsoDate(defaultEnd)) return null
    const validOrder = rangeUnit === 'nights' ? defaultStart < defaultEnd : defaultStart <= defaultEnd
    return validOrder ? { start: defaultStart, end: defaultEnd } : null
  }, [defaultStart, defaultEnd, rangeUnit])
  const [local, setLocal] = React.useState<DateRange | null>(initial)
  const rawFormVal = form?.values[name]
  const value: DateRange | null = form
    ? Object.prototype.hasOwnProperty.call(form.values, name)
      ? isDateRangeValue(rawFormVal)
        ? rawFormVal
        : null
      : initial
    : local
  const error = form?.errors[name]

  const handleChange = (next: DateRange | null) => {
    if (form) {
      form.setFieldValue(name, next)
    } else {
      setLocal(next)
      if (intent) helpers.triggerAction({ intent, values: { [name]: next } })
    }
  }

  return (
    <FormField
      label={label}
      help={help}
      error={error}
      errorKey={form?.errorKey}
      required={required}
      animated={helpers.animated}
    >
      <DateRangeField
        value={value}
        onChange={handleChange}
        min={min}
        max={max}
        rangeUnit={rangeUnit}
        placeholder={placeholder}
        disabled={disabled}
        animated={helpers.animated}
      />
    </FormField>
  )
}

export function GenerativeChecklistBlock({
  name,
  items,
  title,
  allowAdd,
  required,
  intent,
  confirmLabel,
  insideSurface,
  flattenedSurface,
  helpers,
}: {
  readonly name: string
  readonly items: readonly ChecklistItem[]
  readonly title?: string | undefined
  readonly allowAdd?: boolean | undefined
  readonly required?: boolean | undefined
  readonly intent?: string | undefined
  readonly confirmLabel?: string | undefined
  readonly insideSurface: boolean
  readonly flattenedSurface?: boolean | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const form = React.useContext(GenerativeFormContext)
  const disabled = form?.disabled ?? (helpers.streaming || Boolean(intent && !helpers.canTrigger(intent)))
  const error = form?.errors[name]
  useFieldProblem(Boolean(error))

  const defaultIds = React.useMemo(
    () => items.filter((item) => item.checked !== false).map((item) => item.id),
    [items],
  )
  const rawFormVal = form?.values[name]
  const controlledIds = React.useMemo<readonly string[] | undefined>(() => {
    if (!form) return undefined
    if (Array.isArray(rawFormVal)) {
      return rawFormVal.filter((entry): entry is string => typeof entry === 'string')
    }
    return defaultIds
  }, [form, rawFormVal, defaultIds])

  if (form) {
    return (
      <div
        data-slot="generative-checklist-field"
        data-required={required ? '' : undefined}
        className="flex min-w-0 flex-col gap-2"
      >
        <ActionChecklist
          title={title}
          items={items}
          checkedIds={controlledIds}
          onCheckedIdsChange={(ids) => form.setFieldValue(name, ids)}
          onAddedChange={allowAdd ? (added) => form.setFieldValue(`${name}Added`, added) : undefined}
          allowAdd={allowAdd}
          variant="plain"
          invalid={Boolean(error)}
          required={required}
          disabled={disabled}
          animated={helpers.animated}
        />
        {error ? (
          <p role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <ActionChecklist
      title={title}
      items={items}
      allowAdd={allowAdd}
      confirmLabel={confirmLabel}
      variant={flattenedSurface || insideSurface ? 'plain' : 'raised'}
      disabled={disabled}
      animated={helpers.animated}
      onConfirm={
        intent && helpers.canTrigger(intent)
          ? (checkedIds, added) => helpers.triggerAction({ intent, values: { [name]: checkedIds, added } })
          : undefined
      }
    />
  )
}
