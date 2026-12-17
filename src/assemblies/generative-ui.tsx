// Streaming generative UI runtime (`@acaprino/sigrid/generative`), inspired by OpenUI Lang and built on Sigrid's own
// zero-dependency language engine (`src/internal/generative-lang.ts`). Models stream top-down component assignments
// (`root = Column([summary, actions])`) either into a standalone `<GenerativeSurface>` panel or inside ```sigrid-ui
// Markdown fences in `<Chat>` / `<MarkdownBlocks>` via `generativePlugin`.
// Enforces R1-R14 and ADHD-first flow rules by construction: one solid primary action per region (R3; inline chat blocks
// leave the screen's solid button to `PromptInput`), nested raised cards or metrics inside cards flatten automatically
// (R4), choice sets above five options compact into a `Select` (ADHD rule #2), fast streams hold skeletons invisible
// for `MOTION_TIMING.busy.showAfter` (ADHD rule #4), validation waits for submit gestures (ADHD rule #5), and any
// destructive or confirmation-gated action passes through Sigrid's `ConfirmDialog` before reaching the host app.

import * as React from 'react'
import { isIconName, Icon } from '../icons'
import type { HueName } from '../hues'
import { isHueName } from '../hues'
import type { MarkdownPlugin } from '../internal/markdown'
import {
  GENERATIVE_FENCE_LANGUAGES,
  MAX_GENERATIVE_CHARS,
  MAX_GENERATIVE_DEPTH,
  MAX_GENERATIVE_NODES,
  MAX_PRIMARY_CHOICES,
  createGenerativeLibrary,
  defineGenerativePart as defineCoreGenerativePart,
  extendGenerativeLibrary,
  g,
  generativePrompt,
  parseGenerativeProgram,
  resolveGenerativeTree,
  type AnyGenerativePart,
  type GenDiagnostic,
  type GenFieldSchema,
  type GenNormalization,
  type GenResolvedElement,
  type GenResolvedNode,
  type GenShape,
  type GenerativeActionEvent,
  type GenerativeLibrary,
  type GenerativePartRole,
  type GenerativePartSpec,
  type GenerativePromptOptions,
  type GenerativeRenderHelpers,
} from '../internal/generative-lang'
import { focusInvalid } from '../internal/focus-current'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { Badge, type BadgeTone } from '../primitives/badge'
import { Button } from '../primitives/button'
import { Card } from '../primitives/card'
import { Checkbox } from '../primitives/checkbox'
import { Input } from '../primitives/input'
import { Cluster, Column, Grid, Section, Split, Text, type Space } from '../primitives/layout'
import { Select, type SelectOption } from '../primitives/select'
import { Separator } from '../primitives/separator'
import { Loading, Skeleton } from '../primitives/skeleton'
import { Switch } from '../primitives/switch'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../primitives/table'
import { Textarea } from '../primitives/textarea'
import type { BarChartProps, ChartSeries, LineChartProps, PieChartProps, PieSlice, RadialGaugeItem, RadialGaugeProps } from '../components/Chart'
import { ConfirmDialog } from '../components/confirm-dialog'
import { DescriptionList } from '../components/description-list'
import { FormField } from '../components/form-field'
import { ItemGroup, ItemList, ItemRow } from '../components/item-list'
import { Metric, type MetricDeltaDirection, type MetricDeltaTone } from '../components/metric'
import { Note, type NoteTone } from '../components/note'
import { SettingRow } from '../components/setting-row'
import { Steps, type StepItem } from '../components/steps'
import { Suggestions } from '../components/suggestions'
import { ChoiceCard, ChoiceCards } from './LookSettings'

const SPACES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const NOTE_TONES = ['info', 'success', 'warning', 'error'] as const
const BADGE_TONES = ['success', 'warning', 'danger', 'info', 'spot'] as const
const BADGE_VARIANTS = ['default', 'secondary', 'outline'] as const
const TEXT_VARIANTS = ['body', 'soft', 'strong', 'muted', 'note', 'caption', 'kicker'] as const
const DELTA_DIRECTIONS = ['up', 'down', 'flat'] as const
const DELTA_TONES = ['success', 'danger', 'neutral'] as const
const STEP_STATUSES = ['done', 'running', 'todo', 'skipped', 'error'] as const
const TABLE_ALIGNS = ['start', 'center', 'end'] as const

const isPromiseLike = (val: unknown): val is PromiseLike<unknown> =>
  typeof val === 'object' && val !== null && 'then' in val && typeof (val as { then?: unknown }).then === 'function'

// ---------------------------------------------------------------------------
// Form State Coordination Context
// ---------------------------------------------------------------------------

type GenerativeFormContextValue = {
  readonly values: Readonly<Record<string, unknown>>
  readonly errors: Readonly<Record<string, string>>
  readonly errorKey: number
  readonly setFieldValue: (name: string, value: unknown) => void
}

const GenerativeFormContext = React.createContext<GenerativeFormContextValue | null>(null)

type ExtractedFieldMeta = {
  readonly name: string
  readonly label: string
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
          label: typeof node.props.label === 'string' ? node.props.label : name,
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

function GenerativeFormBlock({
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
    for (const meta of fieldMetas) out[meta.name] = meta.defaultValue
    for (const [k, v] of Object.entries(touchedValues)) out[k] = v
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

  const ctxValue = React.useMemo<GenerativeFormContextValue>(
    () => ({ values: mergedValues, errors, errorKey, setFieldValue }),
    [mergedValues, errors, errorKey, setFieldValue],
  )

  const buttonLabel = submitLabel?.trim() || words.generative.submit

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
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
            <h3 className="type-headline text-ink">{title}</h3>
            {description ? <Text as="p" variant="note">{description}</Text> : null}
          </div>
        ) : description ? (
          <Text as="p" variant="note">{description}</Text>
        ) : null}
        <Column gap="md">{helpers.renderNodes(fields)}</Column>
        <Cluster justify="end" gap="sm">
          <Button type="submit" variant={submitVariant} animated={helpers.animated}>
            {buttonLabel}
          </Button>
        </Cluster>
      </form>
    </GenerativeFormContext.Provider>
  )
}

function GenerativeTextFieldBlock({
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
          value={value}
          placeholder={placeholder}
          mono={mono}
          maxRows={6}
          onChange={(e) => handleChange(e.target.value)}
        />
      ) : (
        <Input
          name={name}
          value={value}
          placeholder={placeholder}
          mono={mono}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (!form && intent && e.key === 'Enter' && value.trim() !== '') {
              e.preventDefault()
              helpers.triggerAction({ intent, values: { [name]: value } })
            }
          }}
        />
      )}
    </FormField>
  )
}

function GenerativeChoiceFieldBlock({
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
  const form = React.useContext(GenerativeFormContext)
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
        {help ? <span className="text-xs text-ink-mute">{help}</span> : null}
      </div>
      <ChoiceCards labelledBy={headingId} columns={options.length <= 2 ? 2 : 3}>
        {options.map((opt) => (
          <ChoiceCard
            key={opt.value}
            choice={value === opt.value}
            name={opt.label}
            note={opt.note ?? ''}
            detail={opt.detail}
            onChoose={() => handlePick(opt.value)}
          />
        ))}
      </ChoiceCards>
      {error ? (
        <p role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function GenerativeSwitchFieldBlock({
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
          checked={checked}
          onCheckedChange={handleToggle}
          animated={helpers.animated}
        />
      }
    />
  )
}

function GenerativeCheckboxFieldBlock({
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

function GenerativeItemListBlock({
  title,
  label,
  divided,
  defaultIntent,
  items,
  insideSurface,
  helpers,
}: {
  readonly title?: string | undefined
  readonly label?: string | undefined
  readonly divided?: boolean | undefined
  readonly defaultIntent?: string | undefined
  readonly items: readonly {
    readonly id?: string | undefined
    readonly title: string
    readonly description?: string | undefined
    readonly meta?: string | undefined
    readonly badge?: string | undefined
    readonly badgeTone?: BadgeTone | undefined
    readonly icon?: string | undefined
    readonly intent?: string | undefined
    readonly unread?: boolean | undefined
    readonly done?: boolean | undefined
  }[]
  readonly insideSurface: boolean
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const words = useWords()
  const listLabel = label ?? title ?? words.generative.label
  const rows = items.map((item, idx) => {
    const key = item.id ?? `${item.title}-${idx}`
    const rowIntent = item.intent ?? defaultIntent
    const leading = item.icon && isIconName(item.icon) ? <Icon name={item.icon} /> : undefined
    const end = item.badge ? (
      <Badge variant="secondary" tone={item.badgeTone}>
        {item.badge}
      </Badge>
    ) : undefined
    return (
      <ItemRow
        key={key}
        title={item.title}
        description={item.description}
        meta={item.meta}
        leading={leading}
        end={end}
        unread={item.unread}
        done={item.done}
        plain={!rowIntent}
        onClick={
          rowIntent
            ? () =>
                helpers.triggerAction({
                  intent: rowIntent,
                  values: { id: item.id ?? item.title, title: item.title },
                })
            : undefined
        }
      />
    )
  })

  if (title && !insideSurface) {
    return (
      <ItemGroup title={title} variant="raised" animated={helpers.animated}>
        <ItemList aria-label={listLabel} divided={divided ?? true} animated={helpers.animated}>
          {rows}
        </ItemList>
      </ItemGroup>
    )
  }

  const list = (
    <ItemList aria-label={listLabel} divided={divided ?? items.some((i) => Boolean(i.description))} animated={helpers.animated}>
      {rows}
    </ItemList>
  )

  return title ? (
    <Section title={title} level={3} gap="sm">
      {list}
    </Section>
  ) : (
    list
  )
}

// ---------------------------------------------------------------------------
// Core Sigrid Generative UI Preset (`SIGRID_GENERATIVE`)
// ---------------------------------------------------------------------------

/** Declares one typed React component mapping for `@acaprino/sigrid/generative`. */
export function defineGenerativePart<Shape extends GenShape, Out = React.ReactNode>(
  spec: GenerativePartSpec<Shape, Out>,
): AnyGenerativePart<Out> {
  return defineCoreGenerativePart<Shape, Out>(spec)
}

const defineReactPart = <Shape extends Record<string, GenFieldSchema>>(
  spec: GenerativePartSpec<Shape, React.ReactNode>,
): AnyGenerativePart<React.ReactNode> => defineCoreGenerativePart<Shape, React.ReactNode>(spec)

export const CORE_GENERATIVE_PARTS: readonly AnyGenerativePart<React.ReactNode>[] = [
  defineReactPart({
    name: 'Column',
    description: 'Vertical stack of UI parts.',
    role: 'layout',
    positional: ['children'],
    props: {
      children: g.nodes({ description: 'Ordered child parts' }),
      gap: g.optional(g.enum(SPACES, { default: 'md', description: 'Vertical spacing step' })),
      pad: g.optional(g.enum(SPACES, { description: 'Inner padding step' })),
    },
    render: ({ props, helpers }) => (
      <Column gap={(props.gap ?? 'md') as Space} pad={props.pad as Space | undefined}>
        {helpers.renderNodes(props.children)}
      </Column>
    ),
  }),

  defineReactPart({
    name: 'Cluster',
    description: 'Wrapping horizontal row of buttons, badges, or compact controls.',
    role: 'layout',
    positional: ['children'],
    props: {
      children: g.nodes({ description: 'Row items' }),
      gap: g.optional(g.enum(SPACES, { default: 'sm' })),
      justify: g.optional(g.enum(['start', 'center', 'end', 'between'] as const, { default: 'start' })),
      align: g.optional(g.enum(['stretch', 'start', 'center', 'end'] as const, { default: 'center' })),
    },
    render: ({ props, helpers }) => (
      <Cluster
        gap={(props.gap ?? 'sm') as Space}
        justify={props.justify ?? 'start'}
        align={props.align ?? 'center'}
      >
        {helpers.renderNodes(props.children)}
      </Cluster>
    ),
  }),

  defineReactPart({
    name: 'Split',
    description: 'Two items or groups placed at opposite ends of a row.',
    role: 'layout',
    positional: ['children'],
    props: {
      children: g.nodes({ description: 'Start and end items' }),
      gap: g.optional(g.enum(SPACES, { default: 'md' })),
    },
    render: ({ props, helpers }) => (
      <Split gap={(props.gap ?? 'md') as Space}>{helpers.renderNodes(props.children)}</Split>
    ),
  }),

  defineReactPart({
    name: 'Grid',
    description: 'Responsive multi-column grid that reflows automatically on narrow screens.',
    role: 'layout',
    positional: ['children'],
    props: {
      children: g.nodes({ description: 'Grid cells (e.g. Metrics or Cards)' }),
      min: g.optional(g.enum(['xs', 'sm', 'md', 'lg'] as const, { default: 'sm' })),
      columns: g.optional(g.number({ min: 1, max: 4, description: 'Maximum columns on wide viewports' })),
      gap: g.optional(g.enum(SPACES, { default: 'md' })),
    },
    render: ({ props, helpers }) => (
      <Grid
        min={props.min ?? 'sm'}
        maxColumns={props.columns}
        gap={(props.gap ?? 'md') as Space}
      >
        {helpers.renderNodes(props.children)}
      </Grid>
    ),
  }),

  defineReactPart({
    name: 'Section',
    description: 'Named flat region with an accessible heading and child parts below.',
    role: 'layout',
    positional: ['title', 'children'],
    props: {
      title: g.string({ description: 'Section heading' }),
      children: g.nodes({ description: 'Section content' }),
      badge: g.optional(g.string({ description: 'Optional trailing status badge' })),
      hairline: g.optional(g.boolean({ description: 'Draw a top divider line' })),
      gap: g.optional(g.enum(SPACES, { default: 'sm' })),
    },
    render: ({ props, helpers }) => (
      <Section
        title={props.title}
        level={3}
        hairline={props.hairline}
        gap={(props.gap ?? 'sm') as Space}
        end={props.badge ? <Badge variant="secondary">{props.badge}</Badge> : undefined}
      >
        {helpers.renderNodes(props.children)}
      </Section>
    ),
  }),

  defineReactPart({
    name: 'Separator',
    description: 'Subtle horizontal hairline divider between sections inside a card or column.',
    role: 'layout',
    props: {},
    render: () => <Separator decorative />,
  }),

  defineReactPart({
    name: 'Card',
    description: 'Raised surface grouping one self-contained summary or task (never nest inside another Card).',
    role: 'surface',
    positional: ['children'],
    isRaisedSurface: () => true,
    props: {
      children: g.nodes({ description: 'Card body content' }),
      title: g.optional(g.string({ description: 'Card heading' })),
      description: g.optional(g.string({ description: 'Short subtitle under title' })),
      badge: g.optional(g.string({ description: 'Optional status label at heading end' })),
      badgeTone: g.optional(g.enum(BADGE_TONES)),
      gap: g.optional(g.enum(SPACES, { default: 'md' })),
    },
    render: ({ props, normalized, helpers }) => {
      const end = props.badge ? (
        <Badge variant="secondary" tone={props.badgeTone}>
          {props.badge}
        </Badge>
      ) : undefined
      // R4 guardrail: flatten any nested Card inside another raised surface into a clean Section/Column.
      if (normalized.flattenedSurface) {
        if (props.title) {
          return (
            <Section title={props.title} level={3} gap={(props.gap ?? 'sm') as Space} end={end}>
              {props.description ? <Text as="p" variant="note">{props.description}</Text> : null}
              {helpers.renderNodes(props.children)}
            </Section>
          )
        }
        return <Column gap={(props.gap ?? 'sm') as Space}>{helpers.renderNodes(props.children)}</Column>
      }
      return (
        <Card
          title={props.title}
          level={3}
          description={props.description}
          end={end}
          gap={(props.gap ?? 'md') as Space}
          animated={helpers.animated}
        >
          {helpers.renderNodes(props.children)}
        </Card>
      )
    },
  }),

  defineReactPart({
    name: 'Text',
    description: 'Paragraph or line of text on Sigrid type scale.',
    role: 'content',
    positional: ['text'],
    props: {
      text: g.string({ description: 'Text content' }),
      variant: g.optional(g.enum(TEXT_VARIANTS, { default: 'body' })),
      mono: g.optional(g.boolean({ description: 'Monospace selectable text for IDs, paths, or values' })),
      pre: g.optional(g.boolean({ description: 'Preserve line breaks' })),
    },
    render: ({ props }) => (
      <Text as="p" variant={props.variant ?? 'body'} mono={props.mono} pre={props.pre}>
        {props.text}
      </Text>
    ),
  }),

  defineReactPart({
    name: 'Badge',
    description: 'Compact status or category pill.',
    role: 'content',
    positional: ['label'],
    props: {
      label: g.string({ description: 'Short badge text' }),
      tone: g.optional(g.enum(BADGE_TONES, { description: 'Semantic status tone with dot' })),
      variant: g.optional(g.enum(BADGE_VARIANTS, { default: 'secondary' })),
    },
    render: ({ props }) => (
      <Badge variant={props.variant ?? 'secondary'} tone={props.tone}>
        {props.label}
      </Badge>
    ),
  }),

  defineReactPart({
    name: 'Note',
    description: 'Inline status callout banner (info, success, warning, or error) with optional follow-up action.',
    role: 'content',
    positional: ['title', 'body'],
    props: {
      title: g.string({ description: 'Short summary headline' }),
      body: g.optional(g.string({ description: 'Supporting explanation' })),
      tone: g.optional(g.enum(NOTE_TONES, { default: 'info' })),
      items: g.optional(g.array(g.string(), { max: 12, description: 'Optional bullet details' })),
      actionLabel: g.optional(g.string({ description: 'Optional verb button label' })),
      actionIntent: g.optional(g.string({ description: 'Action intent fired when button is pressed' })),
    },
    render: ({ props, helpers }) => (
      <Note
        tone={(props.tone ?? 'info') as NoteTone}
        announce={false}
        title={props.title}
        items={props.items}
        actions={
          props.actionLabel && props.actionIntent ? (
            <Button
              variant="outline"
              size="sm"
              animated={helpers.animated}
              onClick={() => helpers.triggerAction({ intent: props.actionIntent! })}
            >
              {props.actionLabel}
            </Button>
          ) : undefined
        }
      >
        {props.body}
      </Note>
    ),
  }),

  defineReactPart({
    name: 'Metric',
    description: 'KPI figure with tabular numbers, optional directional delta, caption, and sparkline series.',
    role: 'content',
    positional: ['label', 'value'],
    isRaisedSurface: (props) => (props.variant ?? 'raised') !== 'plain',
    props: {
      label: g.string({ description: 'What the figure measures' }),
      value: g.value({ description: 'Formatted or numeric value' }),
      delta: g.optional(g.string({ description: 'Change text such as "+12%"' })),
      direction: g.optional(g.enum(DELTA_DIRECTIONS, { default: 'flat' })),
      tone: g.optional(g.enum(DELTA_TONES)),
      caption: g.optional(g.string({ description: 'Context such as "vs last 30 days"' })),
      sparkline: g.optional(g.array(g.number(), { max: 64, description: 'Optional trend points' })),
      size: g.optional(g.enum(['md', 'lg'] as const, { default: 'md' })),
      variant: g.optional(g.enum(['raised', 'plain'] as const, { default: 'raised' })),
    },
    render: ({ props, normalized, helpers }) => {
      // R4 guardrail: inside a raised Card, Metric flattens to `plain` so two raised surfaces never stack.
      const surfaceVariant =
        normalized.flattenedSurface || helpers.insideSurface ? 'plain' : (props.variant ?? 'raised')
      const delta = props.delta
        ? {
            value: props.delta,
            direction: (props.direction ?? 'flat') as MetricDeltaDirection,
            tone: props.tone as MetricDeltaTone | undefined,
          }
        : undefined
      return (
        <Metric
          label={props.label}
          value={props.value}
          delta={delta}
          caption={props.caption}
          sparkline={props.sparkline}
          size={props.size ?? 'md'}
          variant={surfaceVariant}
          animated={helpers.animated}
        />
      )
    },
  }),

  defineReactPart({
    name: 'DescriptionList',
    description: 'Two-column key-value facts (inspector details, receipt lines, specifications).',
    role: 'content',
    positional: ['items'],
    props: {
      items: g.array(
        g.object({
          name: g.string({ description: 'Fact label' }),
          value: g.value({ description: 'Fact value' }),
          code: g.optional(g.boolean({ description: 'Monospace ID or path' })),
          note: g.optional(g.string({ description: 'Optional trailing unit or tax note when values="end"' })),
        }),
        { max: 40 },
      ),
      values: g.optional(g.enum(['start', 'end'] as const, { default: 'start' })),
      label: g.optional(g.string({ description: 'Accessible name for screen readers' })),
    },
    render: ({ props }) => (
      <DescriptionList
        aria-label={props.label}
        values={props.values ?? 'start'}
        items={props.items.map((item) => ({
          name: item.name,
          value: String(item.value),
          code: item.code,
          note: item.note,
        }))}
      />
    ),
  }),

  defineReactPart({
    name: 'ItemList',
    description: 'Structured list of records or tasks with optional metadata, status badges, and row selection action.',
    role: 'content',
    positional: ['items'],
    props: {
      items: g.array(
        g.object({
          id: g.optional(g.string()),
          title: g.string({ description: 'Row primary title' }),
          description: g.optional(g.string({ description: 'Secondary detail line' })),
          meta: g.optional(g.string({ description: 'Tabular figure or date at row end' })),
          badge: g.optional(g.string({ description: 'Optional status pill' })),
          badgeTone: g.optional(g.enum(BADGE_TONES)),
          icon: g.optional(g.string({ description: 'Sigrid icon name' })),
          intent: g.optional(g.string({ description: 'Action intent when this row is pressed' })),
          unread: g.optional(g.boolean()),
          done: g.optional(g.boolean()),
        }),
        { max: 50 },
      ),
      title: g.optional(g.string({ description: 'Optional group heading above the list' })),
      label: g.optional(g.string({ description: 'Accessible list label' })),
      divided: g.optional(g.boolean()),
      intent: g.optional(g.string({ description: 'Default intent fired when any row is pressed' })),
    },
    render: ({ props, helpers }) => (
      <GenerativeItemListBlock
        title={props.title}
        label={props.label}
        divided={props.divided}
        defaultIntent={props.intent}
        items={props.items}
        insideSurface={helpers.insideSurface}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'Steps',
    description: 'Ordered workflow or pipeline progress tracker showing completed, running, upcoming, and failed steps.',
    role: 'content',
    positional: ['steps'],
    props: {
      steps: g.array(
        g.object({
          label: g.string({ description: 'Step name' }),
          description: g.optional(g.string()),
          status: g.optional(g.enum(STEP_STATUSES)),
          meta: g.optional(g.string({ description: 'Short duration or count fact' })),
          progress: g.optional(g.number({ min: 0, max: 100 })),
        }),
        { max: 16 },
      ),
      current: g.optional(g.number({ min: -1, max: 16, default: 0 })),
      orientation: g.optional(g.enum(['vertical', 'horizontal'] as const, { default: 'vertical' })),
      label: g.optional(g.string({ description: 'Accessible name of the step sequence' })),
    },
    render: ({ props }) => (
      <Steps
        aria-label={props.label ?? 'Steps'}
        steps={props.steps as readonly StepItem[]}
        current={props.current ?? 0}
        orientation={props.orientation ?? 'vertical'}
        className={props.orientation === 'horizontal' ? 'w-full' : undefined}
      />
    ),
  }),

  defineReactPart({
    name: 'Table',
    description: 'Scrollable data table with tabular numeric alignment for comparing structured rows across columns.',
    role: 'content',
    positional: ['columns', 'rows'],
    props: {
      columns: g.array(
        g.object({
          key: g.string({ description: 'Field key in each row object' }),
          label: g.string({ description: 'Column header label' }),
          align: g.optional(g.enum(TABLE_ALIGNS)),
          numeric: g.optional(g.boolean({ description: 'Right-align in tabular figures' })),
        }),
        { max: 16 },
      ),
      rows: g.array(g.record(g.value()), { max: 100, description: 'Row records keyed by column key' }),
      caption: g.optional(g.string({ description: 'Optional accessible table caption' })),
      columnLines: g.optional(g.boolean()),
    },
    render: ({ props }) => (
      <Table columnLines={props.columnLines}>
        {props.caption ? <TableCaption>{props.caption}</TableCaption> : null}
        <TableHeader>
          <TableRow>
            {props.columns.map((col) => {
              const end = col.numeric || col.align === 'end'
              return (
                <TableHead
                  key={col.key}
                  className={cn(end ? 'text-end' : col.align === 'center' ? 'text-center' : 'text-start')}
                >
                  {col.label}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.rows.map((row, rowIdx) => (
            <TableRow key={String(row.id ?? rowIdx)}>
              {props.columns.map((col) => {
                const end = col.numeric || col.align === 'end'
                const cell = row[col.key]
                return (
                  <TableCell
                    key={col.key}
                    className={cn(
                      end ? 'text-end font-numeric tabular-nums whitespace-nowrap' : col.align === 'center' ? 'text-center' : 'text-start',
                    )}
                  >
                    {cell !== undefined ? String(cell) : '—'}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    ),
  }),

  defineReactPart({
    name: 'Form',
    description: 'Interactive form collecting typed inputs and submitting a structured intent to the host app.',
    role: 'form',
    positional: ['fields'],
    claimsPrimary: (props) => props.destructive !== true,
    props: {
      fields: g.nodes({ description: 'Form field nodes (TextField, ChoiceField, SwitchField, CheckboxField)' }),
      intent: g.string({ description: 'Action intent dispatched on valid submission' }),
      submit: g.optional(g.string({ description: 'Verb label on the submit button' })),
      title: g.optional(g.string({ description: 'Optional form heading' })),
      description: g.optional(g.string({ description: 'Optional helper line under heading' })),
      confirm: g.optional(g.string({ description: 'Confirmation question shown in ConfirmDialog before firing' })),
      confirmDescription: g.optional(g.string({ description: 'Consequence details inside ConfirmDialog' })),
      destructive: g.optional(g.boolean({ description: 'Marks irreversible destructive submission' })),
    },
    render: ({ id, props, normalized, helpers }) => (
      <GenerativeFormBlock
        nodeId={id}
        title={props.title}
        description={props.description}
        fields={props.fields}
        intent={props.intent}
        submitLabel={props.submit}
        confirmTitle={props.confirm}
        confirmDescription={props.confirmDescription}
        destructive={props.destructive}
        demotedPrimary={normalized.demotedPrimary}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'TextField',
    description: 'Single-line or multi-line text input field (use inside Form or standalone with intent).',
    role: 'form',
    positional: ['name', 'label'],
    props: {
      name: g.string({ description: 'Field key in submitted values' }),
      label: g.string({ description: 'Visible field label' }),
      placeholder: g.optional(g.string()),
      help: g.optional(g.string({ description: 'Helper text below input' })),
      defaultValue: g.optional(g.string()),
      multiline: g.optional(g.boolean({ description: 'Use auto-growing Textarea' })),
      mono: g.optional(g.boolean({ description: 'Monospace input for code, paths, or IDs' })),
      required: g.optional(g.boolean()),
      intent: g.optional(g.string({ description: 'Standalone Enter submit intent outside a Form' })),
    },
    render: ({ props, helpers }) => (
      <GenerativeTextFieldBlock
        name={props.name}
        label={props.label}
        placeholder={props.placeholder}
        help={props.help}
        defaultValue={props.defaultValue}
        multiline={props.multiline}
        mono={props.mono}
        required={props.required}
        intent={props.intent}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'ChoiceField',
    description: 'Single-choice selector rendered as ChoiceCards (<=5 rich options) or Select (>5 or compact options).',
    role: 'form',
    positional: ['name', 'label', 'options'],
    choiceCount: (props) => props.options.length,
    props: {
      name: g.string({ description: 'Field key in submitted values' }),
      label: g.string({ description: 'Visible label' }),
      options: g.array(
        g.object({
          value: g.string({ description: 'Submitted option value' }),
          label: g.string({ description: 'Option title' }),
          note: g.optional(g.string({ description: 'Secondary description' })),
          detail: g.optional(g.string({ description: 'Price or short figure at card end' })),
        }),
        { max: 40 },
      ),
      defaultValue: g.optional(g.string()),
      placeholder: g.optional(g.string()),
      help: g.optional(g.string()),
      display: g.optional(g.enum(['auto', 'cards', 'select'] as const, { default: 'auto' })),
      required: g.optional(g.boolean()),
      intent: g.optional(g.string({ description: 'Standalone selection intent outside a Form' })),
    },
    render: ({ props, normalized, helpers }) => (
      <GenerativeChoiceFieldBlock
        name={props.name}
        label={props.label}
        help={props.help}
        placeholder={props.placeholder}
        options={props.options}
        defaultValue={props.defaultValue}
        display={props.display}
        required={props.required}
        compacted={normalized.compactedChoices}
        intent={props.intent}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'SwitchField',
    description: 'Binary on/off toggle row with label and optional helper text.',
    role: 'form',
    positional: ['name', 'label'],
    props: {
      name: g.string({ description: 'Field key in submitted values' }),
      label: g.string({ description: 'Switch label' }),
      help: g.optional(g.string()),
      defaultValue: g.optional(g.boolean()),
      intent: g.optional(g.string({ description: 'Standalone toggle intent outside a Form' })),
    },
    render: ({ props, helpers }) => (
      <GenerativeSwitchFieldBlock
        name={props.name}
        label={props.label}
        help={props.help}
        defaultValue={props.defaultValue}
        intent={props.intent}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'CheckboxField',
    description: 'Checkbox control for explicit opt-in or acknowledgement.',
    role: 'form',
    positional: ['name', 'label'],
    props: {
      name: g.string({ description: 'Field key in submitted values' }),
      label: g.string({ description: 'Checkbox label' }),
      defaultValue: g.optional(g.boolean()),
      required: g.optional(g.boolean()),
      intent: g.optional(g.string()),
    },
    render: ({ props, helpers }) => (
      <GenerativeCheckboxFieldBlock
        name={props.name}
        label={props.label}
        defaultValue={props.defaultValue}
        required={props.required}
        intent={props.intent}
        helpers={helpers}
      />
    ),
  }),

  defineReactPart({
    name: 'Button',
    description: 'Action trigger dispatching a named intent to the host app (uses ConfirmDialog automatically when confirm or destructive is set).',
    role: 'action',
    positional: ['label', 'intent'],
    claimsPrimary: (props) => props.primary === true && props.destructive !== true,
    props: {
      label: g.string({ description: 'Verb-first action label' }),
      intent: g.string({ description: 'Semantic intent identifier handled by the app' }),
      values: g.optional(g.record(g.value(), { description: 'Optional key-value payload' })),
      primary: g.optional(g.boolean({ description: 'Mark as the one primary action of the view' })),
      destructive: g.optional(g.boolean({ description: 'Irreversible destructive action (opens ConfirmDialog)' })),
      confirm: g.optional(g.string({ description: 'Confirmation question shown in ConfirmDialog before firing' })),
      confirmDescription: g.optional(g.string({ description: 'Consequence details inside ConfirmDialog' })),
      icon: g.optional(g.string({ description: 'Optional leading Sigrid icon name' })),
      disabled: g.optional(g.boolean()),
    },
    render: ({ props, normalized, helpers }) => {
      const needsConfirm = Boolean(props.confirm?.trim()) || props.destructive === true
      const variant = props.destructive
        ? 'outline'
        : props.primary
          ? normalized.demotedPrimary
            ? 'secondary'
            : 'default'
          : 'outline'
      return (
        <Button
          variant={variant}
          disabled={props.disabled}
          animated={helpers.animated}
          onClick={() =>
            helpers.triggerAction({
              intent: props.intent,
              values: props.values,
              ...(needsConfirm
                ? {
                    confirm: {
                      title: props.confirm?.trim() || props.label,
                      description: props.confirmDescription,
                      confirmLabel: props.label,
                      destructive: props.destructive === true,
                    },
                  }
                : {}),
            })
          }
        >
          {props.icon && isIconName(props.icon) ? <Icon name={props.icon} /> : null}
          {props.label}
        </Button>
      )
    },
  }),

  defineReactPart({
    name: 'Suggestions',
    description: 'Row of follow-up prompt or quick-reply suggestion chips (capped at 5 visible choices).',
    role: 'action',
    positional: ['items'],
    choiceCount: (props) => props.items.length,
    props: {
      items: g.array(
        g.object({
          label: g.string({ description: 'Chip text' }),
          intent: g.optional(g.string({ description: 'Optional custom intent' })),
          value: g.optional(g.string({ description: 'Prompt or payload value' })),
        }),
        { max: 12 },
      ),
      intent: g.optional(g.string({ default: 'suggestion.select', description: 'Default intent on chip press' })),
    },
    render: ({ props, normalized, helpers }) => {
      const visible = normalized.compactedChoices ? props.items.slice(0, MAX_PRIMARY_CHOICES) : props.items
      return (
        <Suggestions
          animated={helpers.animated}
          items={visible.map((it, idx) => ({ id: `${idx}-${it.label}`, label: it.label }))}
          onSelect={(chosen) => {
            const match = visible.find((it) => it.label === chosen.label)
            helpers.triggerAction({
              intent: match?.intent ?? props.intent ?? 'suggestion.select',
              values: { label: chosen.label, value: match?.value ?? chosen.label },
            })
          }}
        />
      )
    },
  }),
]

/** Default lightweight Sigrid generative UI library (zero heavy chart/table dependencies). */
export const SIGRID_GENERATIVE: GenerativeLibrary<React.ReactNode> = createGenerativeLibrary({
  parts: CORE_GENERATIVE_PARTS,
})

// ---------------------------------------------------------------------------
// Optional `/chart` Plugin Factory (`createGenerativeCharts`)
// ---------------------------------------------------------------------------

export type GenerativeChartComponents = {
  readonly BarChart?: React.ComponentType<BarChartProps<Record<string, unknown>>> | undefined
  readonly LineChart?: React.ComponentType<LineChartProps<Record<string, unknown>>> | undefined
  readonly PieChart?: React.ComponentType<PieChartProps> | undefined
  readonly RadialGauge?: React.ComponentType<RadialGaugeProps> | undefined
}

const CHART_SERIES_SCHEMA = g.array(
  g.object({
    key: g.string({ description: 'Numeric field key in each data row' }),
    label: g.string({ description: 'Legend and tooltip label' }),
    hue: g.optional(g.string({ description: 'Optional Sigrid hue name (blue, teal, amber, ...)' })),
    dashed: g.optional(g.boolean({ description: 'Dashed forecast/target line' })),
  }),
  { max: 8 },
)

function toChartSeries(
  raw: readonly {
    readonly key: string
    readonly label: string
    readonly hue?: string | undefined
    readonly dashed?: boolean | undefined
  }[],
): ChartSeries[] {
  return raw.map((s) => ({
    key: s.key,
    label: s.label,
    hue: s.hue && isHueName(s.hue) ? (s.hue as HueName) : undefined,
    dashed: s.dashed,
  }))
}

/**
 * Builds generative UI parts for Sigrid's statistical charts from `@acaprino/sigrid/chart` without bundling Recharts
 * into apps that do not pass them: `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeCharts({ BarChart, LineChart }))`.
 */
export function createGenerativeCharts(
  charts: GenerativeChartComponents,
): readonly AnyGenerativePart<React.ReactNode>[] {
  const parts: AnyGenerativePart<React.ReactNode>[] = []

  if (charts.BarChart) {
    const BarComp = charts.BarChart
    parts.push(
      defineReactPart({
        name: 'BarChart',
        description: 'Categorical bar chart with theme hues and accessible figure label.',
        role: 'content',
        positional: ['data', 'series'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          xKey: g.string({ description: 'Category field key in each row' }),
          data: g.array(g.record(g.value()), { max: 120 }),
          series: CHART_SERIES_SCHEMA,
          stacked: g.optional(g.boolean()),
          horizontal: g.optional(g.boolean()),
          height: g.optional(g.number({ min: 140, max: 520 })),
        },
        render: ({ props }) => (
          <BarComp
            aria-label={props.label}
            xKey={props.xKey}
            data={props.data as readonly Record<string, unknown>[]}
            series={toChartSeries(props.series)}
            stacked={props.stacked}
            horizontal={props.horizontal}
            height={props.height}
          />
        ),
      }),
    )
  }

  if (charts.LineChart) {
    const LineComp = charts.LineChart
    parts.push(
      defineReactPart({
        name: 'LineChart',
        description: 'Time-series line or flat-fill area chart.',
        role: 'content',
        positional: ['data', 'series'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          xKey: g.string({ description: 'X-axis field key in each row' }),
          data: g.array(g.record(g.value()), { max: 200 }),
          series: CHART_SERIES_SCHEMA,
          area: g.optional(g.boolean({ description: 'Fill translucent area beneath lines' })),
          stacked: g.optional(g.boolean()),
          yDomain: g.optional(g.enum(['zero', 'auto'] as const, { default: 'zero' })),
          height: g.optional(g.number({ min: 140, max: 520 })),
        },
        render: ({ props }) => (
          <LineComp
            aria-label={props.label}
            xKey={props.xKey}
            data={props.data as readonly Record<string, unknown>[]}
            series={toChartSeries(props.series)}
            area={props.area}
            stacked={props.stacked}
            yDomain={props.yDomain}
            height={props.height}
          />
        ),
      }),
    )
  }

  if (charts.PieChart) {
    const PieComp = charts.PieChart
    parts.push(
      defineReactPart({
        name: 'PieChart',
        description: 'Donut or pie breakdown chart with optional center total.',
        role: 'content',
        positional: ['data'],
        props: {
          label: g.string({ description: 'Accessible chart summary label' }),
          data: g.array(
            g.object({
              name: g.string(),
              value: g.number({ min: 0 }),
              hue: g.optional(g.string()),
            }),
            { max: 12 },
          ),
          donut: g.optional(g.boolean({ default: true })),
          centerValue: g.optional(g.value()),
          centerLabel: g.optional(g.string()),
          height: g.optional(g.number({ min: 140, max: 420 })),
        },
        render: ({ props }) => {
          const slices: PieSlice[] = props.data.map((d) => ({
            name: d.name,
            value: d.value,
            hue: d.hue && isHueName(d.hue) ? (d.hue as HueName) : undefined,
          }))
          return (
            <PieComp
              aria-label={props.label}
              data={slices}
              donut={props.donut ?? true}
              centerValue={props.centerValue}
              centerLabel={props.centerLabel}
              height={props.height}
            />
          )
        },
      }),
    )
  }

  if (charts.RadialGauge) {
    const GaugeComp = charts.RadialGauge
    parts.push(
      defineReactPart({
        name: 'RadialGauge',
        description: 'Radial progress gauge with optional 270-degree arc and center readout.',
        role: 'content',
        positional: ['data'],
        props: {
          label: g.string({ description: 'Accessible gauge summary label' }),
          data: g.array(
            g.object({
              name: g.string(),
              value: g.number({ min: 0 }),
              hue: g.optional(g.string()),
            }),
            { max: 6 },
          ),
          max: g.optional(g.number({ min: 1, default: 100 })),
          arc: g.optional(g.boolean()),
          centerValue: g.optional(g.value()),
          centerLabel: g.optional(g.string()),
          height: g.optional(g.number({ min: 140, max: 420 })),
        },
        render: ({ props }) => {
          const items: RadialGaugeItem[] = props.data.map((d) => ({
            name: d.name,
            value: d.value,
            hue: d.hue && isHueName(d.hue) ? (d.hue as HueName) : undefined,
          }))
          return (
            <GaugeComp
              aria-label={props.label}
              data={items}
              max={props.max ?? 100}
              arc={props.arc}
              centerValue={props.centerValue}
              centerLabel={props.centerLabel}
              height={props.height}
            />
          )
        },
      }),
    )
  }

  return parts
}

// ---------------------------------------------------------------------------
// `<GenerativeSurface />` & `generativePlugin`
// ---------------------------------------------------------------------------

type PendingConfirmation = {
  readonly event: GenerativeActionEvent
  readonly title: string
  readonly description?: string | undefined
  readonly confirmLabel: string
  readonly destructive: boolean
}

export type GenerativeSurfaceProps = {
  /** Streamed or completed `sigrid-ui` program text (`root = Column([...])`). */
  readonly code: string
  /** True while tokens are still arriving: unresolved forward references and partial calls wait cleanly without error banners. */
  readonly streaming?: boolean | undefined
  /** Component library allowed for this surface. Defaults to `SIGRID_GENERATIVE`. */
  readonly library?: GenerativeLibrary<React.ReactNode> | undefined
  /** Handler invoked when the user activates a generated button, row, suggestion, or form. May return a Promise. */
  readonly onAction?: ((event: GenerativeActionEvent) => void | Promise<unknown>) | undefined
  /** Receives parser, schema, and R1-R14 normalization diagnostics whenever the resolved tree changes. */
  readonly onDiagnostics?: ((diagnostics: readonly GenDiagnostic[]) => void) | undefined
  /**
   * Inline mode for surfaces embedded inside `Chat` or `MarkdownBlocks` messages: omits `[data-primary-region]` and
   * demotes solid primary buttons to `secondary` so `PromptInput` remains the chat screen's single solid action (R3).
   */
  readonly inline?: boolean | undefined
  /** Accessible region label when standalone (`role="region"`). Defaults to `words.generative.label`. */
  readonly 'aria-label'?: string | undefined
  /** Optional fallback node (such as `MarkdownPlugin`'s `source` code box) offered under a toggle when `code` cannot be drawn. */
  readonly fallback?: React.ReactNode
  /** Motion override passed to interactive Sigrid controls and `ConfirmDialog`. Absent: inherits `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

/** Renders a streaming or complete `sigrid-ui` program into native Sigrid components with R1-R14 and host action guards. */
export function GenerativeSurface({
  code,
  streaming = false,
  library = SIGRID_GENERATIVE,
  onAction,
  onDiagnostics,
  inline = false,
  'aria-label': ariaLabel,
  fallback,
  animated,
  className,
}: GenerativeSurfaceProps) {
  const words = useWords()
  const [showFallbackSource, setShowFallbackSource] = React.useState(false)
  const [pendingConfirm, setPendingConfirm] = React.useState<PendingConfirmation | null>(null)
  const [confirmBusy, setConfirmBusy] = React.useState(false)

  const tree = React.useMemo(
    () =>
      resolveGenerativeTree(code, library, {
        streaming,
        allowSolidPrimary: !inline,
      }),
    [code, library, streaming, inline],
  )

  React.useEffect(() => {
    onDiagnostics?.(tree.diagnostics)
  }, [onDiagnostics, tree.diagnostics])

  const dispatchAction = React.useCallback(
    (
      element: GenResolvedElement,
      request: {
        readonly intent: string
        readonly values?: Readonly<Record<string, unknown>> | undefined
        readonly confirm?:
          | {
              readonly title: string
              readonly description?: string | undefined
              readonly confirmLabel: string
              readonly destructive?: boolean | undefined
            }
          | undefined
      },
    ) => {
      const baseEvent: GenerativeActionEvent = {
        intent: request.intent,
        values: request.values ?? {},
        part: element.part,
        nodeId: element.id,
      }
      if (request.confirm) {
        setPendingConfirm({
          event: { ...baseEvent, confirmed: true },
          title: request.confirm.title,
          description: request.confirm.description,
          confirmLabel: request.confirm.confirmLabel || words.generative.confirmAction,
          destructive: request.confirm.destructive ?? true,
        })
        return
      }
      void onAction?.(baseEvent)
    },
    [onAction, words.generative.confirmAction],
  )

  const handleConfirmExecute = React.useCallback(() => {
    if (!pendingConfirm) return
    const result = onAction?.(pendingConfirm.event)
    if (isPromiseLike(result)) {
      setConfirmBusy(true)
      Promise.resolve(result).finally(() => {
        setConfirmBusy(false)
        setPendingConfirm(null)
      })
      return
    }
    setPendingConfirm(null)
  }, [onAction, pendingConfirm])

  const drawNode = React.useCallback(
    (node: GenResolvedNode | null | undefined, insideSurface: boolean): React.ReactNode => {
      if (!node) return null
      if (node.kind === 'pending') {
        return (
          <div key={node.id} data-slot="generative-pending" data-ref={node.ref}>
            <Loading label={words.generative.streaming}>
              <Column gap="xs">
                <Skeleton width="72%" line />
                <Skeleton width="48%" line />
              </Column>
            </Loading>
          </div>
        )
      }

      const spec = library.parts.get(node.part)
      if (!spec) return null
      const raises =
        !node.normalized.flattenedSurface &&
        (spec.isRaisedSurface ? spec.isRaisedSurface(node.props) : spec.role === 'surface')
      const nextInsideSurface = insideSurface || raises

      const helpers: GenerativeRenderHelpers<React.ReactNode> = {
        renderNode: (child) => drawNode(child, nextInsideSurface),
        renderNodes: (children) =>
          children?.map((child) => (
            <React.Fragment key={child.id}>{drawNode(child, nextInsideSurface)}</React.Fragment>
          )) ?? null,
        triggerAction: (req) => dispatchAction(node, req),
        insideSurface,
        streaming,
        animated,
      }

      return (
        <React.Fragment key={node.id}>
          {spec.render({
            id: node.id,
            props: node.props,
            normalized: node.normalized,
            helpers,
          })}
        </React.Fragment>
      )
    },
    [animated, dispatchAction, library.parts, streaming, words.generative.streaming],
  )

  if (!streaming && !code.trim()) {
    return null
  }

  const state: 'streaming' | 'ready' | 'invalid' = tree.root
    ? streaming || tree.hasPending
      ? 'streaming'
      : 'ready'
    : streaming
      ? 'streaming'
      : 'invalid'

  return (
    <div
      role={inline ? 'group' : 'region'}
      aria-label={ariaLabel ?? words.generative.label}
      aria-busy={state === 'streaming' || undefined}
      data-slot="generative-surface"
      data-state={state}
      data-inline={inline || undefined}
      {...(!inline ? { 'data-primary-region': '' } : {})}
      className={cn('min-w-0', className)}
    >
      {tree.root ? (
        drawNode(tree.root, false)
      ) : state === 'streaming' ? (
        <Loading label={words.generative.streaming}>
          <Column gap="sm">
            <Skeleton width="56%" height={16} />
            <Skeleton width="100%" line />
            <Skeleton width="76%" line />
          </Column>
        </Loading>
      ) : (
        <Column gap="sm">
          <Note
            tone="warning"
            announce={false}
            title={words.generative.invalid}
            actions={
              <Button
                variant="outline"
                size="sm"
                animated={animated}
                onClick={() => setShowFallbackSource((prev) => !prev)}
              >
                {showFallbackSource ? words.generative.hideSource : words.generative.showSource}
              </Button>
            }
          />
          {showFallbackSource ? (
            fallback ?? (
              <Card gap="xs">
                <Text as="div" mono pre>
                  {code}
                </Text>
              </Card>
            )
          ) : null}
        </Column>
      )}

      {pendingConfirm ? (
        <ConfirmDialog
          open={true}
          onOpenChange={(open) => {
            if (!open && !confirmBusy) setPendingConfirm(null)
          }}
          title={pendingConfirm.title}
          description={pendingConfirm.description}
          confirmLabel={pendingConfirm.confirmLabel}
          destructive={pendingConfirm.destructive}
          busy={confirmBusy}
          animated={animated}
          onConfirm={handleConfirmExecute}
        />
      ) : null}
    </div>
  )
}

export type GenerativePluginOptions = {
  /** Custom component library (defaults to `SIGRID_GENERATIVE`). */
  readonly library?: GenerativeLibrary<React.ReactNode> | undefined
  /** Action handler invoked when the user interacts with a generated UI block inside `Chat` or `MarkdownBlocks`. */
  readonly onAction?: ((event: GenerativeActionEvent) => void | Promise<unknown>) | undefined
  /** Receives diagnostics emitted by fenced `sigrid-ui` blocks. */
  readonly onDiagnostics?: ((diagnostics: readonly GenDiagnostic[]) => void) | undefined
  /** Override fence language names recognized in Markdown (defaults to `['sigrid-ui', 'sigrid']`). */
  readonly languages?: readonly string[] | undefined
  /** Force streaming state when known externally; absent, follows whether the Markdown fence is still open. */
  readonly streaming?: boolean | undefined
  readonly animated?: boolean | undefined
}

/**
 * Builds a `MarkdownPlugin` that draws ```sigrid-ui fenced blocks inside `Chat`, `MarkdownBlocks`, or `MarkdownDocument`
 * as live streaming `<GenerativeSurface inline>` trees.
 */
export function generativePlugin(options?: GenerativePluginOptions): MarkdownPlugin {
  return {
    languages: options?.languages ?? GENERATIVE_FENCE_LANGUAGES,
    render: ({ code, source, open }) => (
      <GenerativeSurface
        code={code}
        inline
        streaming={options?.streaming ?? open === true}
        library={options?.library}
        onAction={options?.onAction}
        onDiagnostics={options?.onDiagnostics}
        fallback={source}
        animated={options?.animated}
      />
    ),
  }
}

/** Ready-to-use read-only `MarkdownPlugin` for ```sigrid-ui blocks using `SIGRID_GENERATIVE`. */
export const GENERATIVE_PLUGIN: MarkdownPlugin = generativePlugin()

export {
  GENERATIVE_FENCE_LANGUAGES,
  MAX_GENERATIVE_CHARS,
  MAX_GENERATIVE_DEPTH,
  MAX_GENERATIVE_NODES,
  MAX_PRIMARY_CHOICES,
  createGenerativeLibrary,
  extendGenerativeLibrary,
  g,
  generativePrompt,
  parseGenerativeProgram,
  resolveGenerativeTree,
  type AnyGenerativePart,
  type GenDiagnostic,
  type GenFieldSchema,
  type GenNormalization,
  type GenResolvedElement,
  type GenResolvedNode,
  type GenShape,
  type GenerativeActionEvent,
  type GenerativeLibrary,
  type GenerativePartRole,
  type GenerativePartSpec,
  type GenerativePromptOptions,
  type GenerativeRenderHelpers,
}
