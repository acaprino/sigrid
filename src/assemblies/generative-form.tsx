// Field inputs and validation scoped to one generated form.
import { watchHeading } from '../internal/typography'
import * as React from 'react'
import { MAX_PRIMARY_CHOICES, type GenResolvedNode, type GenerativeRenderHelpers } from '../internal/generative-lang'
import { focusInvalid } from '../internal/focus-current'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { Input } from '../primitives/input'
import { Cluster, Column, Text } from '../primitives/layout'
import { Select, type SelectOption } from '../primitives/select'
import { Switch } from '../primitives/switch'
import { Textarea } from '../primitives/textarea'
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

function collectFormFields(nodes: readonly GenResolvedNode[]): ExtractedFieldMeta[] {
  const out: ExtractedFieldMeta[] = []
  const visit = (list: readonly GenResolvedNode[]) => {
    for (const node of list) {
      if (node.kind !== 'element') continue
      const name = typeof node.props.name === 'string' ? node.props.name.trim() : ''
      if (
        name &&
        (node.part === 'TextField' ||
          node.part === 'ChoiceField' ||
          node.part === 'SwitchField' ||
          node.part === 'CheckboxField')
      ) {
        const fallbackDefault =
          node.part === 'SwitchField' || node.part === 'CheckboxField' ? false : ''
        out.push({
          name,
          defaultValue: node.props.defaultValue !== undefined ? node.props.defaultValue : fallbackDefault,
          required: node.props.required === true,
        })
      }
      const children = node.props.children
      if (Array.isArray(children)) visit(children as readonly GenResolvedNode[])
    }
  }
  visit(nodes)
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
    for (const { name, defaultValue } of fieldMetas) {
      out[name] = Object.prototype.hasOwnProperty.call(touchedValues, name) ? touchedValues[name] : defaultValue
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
        (typeof current === 'string' && current.trim() === '')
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

  // ADHD rule #2: >5 choices or explicit `select` mode compacts into `Select` instead of overflowing choice cards.
  const useCards =
    !compacted &&
    display !== 'select' &&
    options.length > 0 &&
    options.length <= MAX_PRIMARY_CHOICES &&
    (display === 'cards' || options.some((opt) => Boolean(opt.note || opt.detail)))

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
