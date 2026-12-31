// The default Sigrid component library. All generated actions go through the surface's host policy.
import * as React from 'react'
import { isHueName, type HueName } from '../hues'
import { isIconName, Icon } from '../icons'
import {
  createGenerativeLibrary, defineGenerativePart as defineCoreGenerativePart, g,
  type AnyGenerativePart, type GenFieldSchema, type GenerativeLibrary, type GenerativePartSpec,
  type GenerativeRenderHelpers, type GenResolvedNode, type GenShape,
} from '../internal/generative-lang'
import { FieldProblemContext } from '../internal/field-group'
import { usePhone } from '../internal/media'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { Badge, type BadgeTone } from '../primitives/badge'
import { Button } from '../primitives/button'
import { Card } from '../primitives/card'
import { Cluster, Column, Grid, Section, Split, Text, type Space } from '../primitives/layout'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '../primitives/popover'
import { Progress, ProgressRing, ProgressSegments } from '../primitives/progress'
import { Select } from '../primitives/select'
import { Separator } from '../primitives/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '../primitives/sheet'
import { Sparkbars, type SparklineTone } from '../primitives/sparkline'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../primitives/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../primitives/tabs'
import { ArtifactCard } from '../components/artifact-card'
import { BarList, type BarListItem, type BarListSortOrder } from '../components/bar-list'
import { CategoryBar, type CategorySegment } from '../components/category-bar'
import { ChangeSummary, type ChangeDirection, type ChangeTone, type MetricChange } from '../components/change-summary'
import { ComparisonList, type ComparisonRow } from '../components/comparison-list'
import { DescriptionList } from '../components/description-list'
import { Disclosure } from '../components/disclosure'
import { ItemGroup, ItemList, ItemRow } from '../components/item-list'
import { Metric, type MetricDeltaDirection, type MetricDeltaTone } from '../components/metric'
import { Note, type NoteTone } from '../components/note'
import { Steps, type StepItem } from '../components/steps'
import { Suggestions } from '../components/suggestions'
import { Tracker, type TrackerSlot, type TrackerStatus } from '../components/tracker'
import {
  GenerativeCheckboxFieldBlock, GenerativeChecklistBlock, GenerativeChoiceFieldBlock,
  GenerativeDateFieldBlock, GenerativeDateRangeFieldBlock, GenerativeFormBlock,
  GenerativeNumberFieldBlock, GenerativeSliderFieldBlock, GenerativeSwitchFieldBlock,
  GenerativeTextFieldBlock,
} from './generative-form'
import { MatchReview } from './match-review'

const SPACES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const NOTE_TONES = ['info', 'progress', 'success', 'warning', 'error'] as const
const BADGE_TONES = ['success', 'warning', 'danger', 'info', 'spot'] as const
const BADGE_VARIANTS = ['default', 'secondary', 'outline'] as const
const TEXT_VARIANTS = ['body', 'soft', 'strong', 'muted', 'note', 'caption', 'kicker'] as const
const DELTA_DIRECTIONS = ['up', 'down', 'flat'] as const
const DELTA_TONES = ['success', 'danger', 'neutral'] as const
const STEP_STATUSES = ['done', 'running', 'todo', 'skipped', 'error'] as const
const TABLE_ALIGNS = ['start', 'center', 'end'] as const
const SPARK_TONES = ['accent', 'neutral', 'success', 'danger'] as const
const BAR_LIST_SORTS = ['descending', 'ascending', 'none'] as const
const TRACKER_STATUSES = ['ok', 'degraded', 'down', 'empty'] as const
const RANGE_UNITS = ['days', 'nights'] as const
const CHANGE_TONES = ['good', 'bad', 'warning', 'neutral'] as const
const CHANGE_DIRECTIONS = ['up', 'down'] as const
const PROGRESS_DISPLAYS = ['bar', 'ring', 'segments'] as const
const ARTIFACT_KINDS = ['document', 'code', 'table', 'diagram', 'html', 'file'] as const
const ARTIFACT_STATUSES = ['drafting', 'ready', 'updated', 'error'] as const

function GenerativeItemListBlock({
  title,
  label,
  divided,
  collapsible,
  summary,
  defaultOpen,
  defaultIntent,
  items,
  insideSurface,
  helpers,
}: {
  readonly title?: string | undefined
  readonly label?: string | undefined
  readonly divided?: boolean | undefined
  readonly collapsible?: boolean | undefined
  readonly summary?: string | undefined
  readonly defaultOpen?: boolean | undefined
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
    const key = `${item.id ?? item.title}-${idx}`
    const intent = item.intent ?? defaultIntent
    const rowIntent = intent && helpers.canTrigger(intent) ? intent : undefined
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

  if (title && (!insideSurface || collapsible)) {
    return (
      <ItemGroup title={title} variant={insideSurface ? "quiet" : "raised"} collapsible={collapsible} summary={summary} defaultOpen={defaultOpen} animated={helpers.animated}>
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

function SuggestionSelect({ items, onSelect, animated }: {
  items: readonly { value: string; label: string; disabled: boolean }[]
  onSelect: (id: string) => void
  animated?: boolean | undefined
}) {
  const words = useWords()
  return (
    <Select
      aria-label={words.chat.suggestions}
      placeholder={words.chat.suggestions}
      options={items}
      value=""
      disabled={items.every(item => item.disabled)}
      onValueChange={onSelect}
      animated={animated}
    />
  )
}

// The program supplies only text. A press opens the explanation even in a read-only panel.
function GenerativePopover({ label, body, streaming, animated }: {
  label: string
  body: string
  streaming: boolean
  animated?: boolean | undefined
}) {
  const phone = usePhone()
  if (!label.trim() || !body.trim()) return <Text>{body.trim() || label}</Text>
  const trigger = (
    <Button variant="outline" size="sm" className="max-w-full self-start" disabled={streaming} animated={animated}>
      <Text truncate>{label}</Text>
    </Button>
  )
  return phone ? (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="bottom" animated={animated}>
        <SheetHeader className="wrap-anywhere">
          <SheetTitle>{label}</SheetTitle>
          <SheetDescription>{body}</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ) : (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" animated={animated}>
        <PopoverHeader className="wrap-anywhere">
          <PopoverTitle>{label}</PopoverTitle>
          <PopoverDescription>{body}</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  )
}

function TabProblemBridge({
  tabId,
  onProblem,
  onClear,
  children,
}: {
  readonly tabId: string
  readonly onProblem: (tabId: string) => void
  readonly onClear: (tabId: string) => void
  readonly children: React.ReactNode
}) {
  const parent = React.useContext(FieldProblemContext)
  const report = React.useCallback(() => {
    onProblem(tabId)
    const releaseParent = parent?.()
    return () => {
      onClear(tabId)
      releaseParent?.()
    }
  }, [tabId, onProblem, onClear, parent])
  return <FieldProblemContext.Provider value={report}>{children}</FieldProblemContext.Provider>
}

function GenerativeTabsBlock({
  label,
  tabs,
  defaultValue,
  helpers,
}: {
  readonly label: string
  readonly tabs: readonly {
    readonly id: string
    readonly label: string
    readonly children: readonly GenResolvedNode[]
  }[]
  readonly defaultValue?: string | undefined
  readonly helpers: GenerativeRenderHelpers<React.ReactNode>
}) {
  const firstId = tabs[0]?.id ?? ''
  const initial = defaultValue && tabs.some((tab) => tab.id === defaultValue) ? defaultValue : firstId
  const [selected, setSelected] = React.useState(initial)
  const active = tabs.some((tab) => tab.id === selected) ? selected : initial
  const problemCounts = React.useRef<Map<string, number>>(new Map())

  const handleProblem = React.useCallback((tabId: string) => {
    const counts = problemCounts.current
    counts.set(tabId, (counts.get(tabId) ?? 0) + 1)
    setSelected((current) => ((counts.get(current) ?? 0) > 0 ? current : tabId))
  }, [])

  const handleClear = React.useCallback((tabId: string) => {
    const counts = problemCounts.current
    const next = (counts.get(tabId) ?? 0) - 1
    if (next <= 0) counts.delete(tabId)
    else counts.set(tabId, next)
  }, [])

  if (tabs.length === 0) return null

  return (
    <Tabs value={active} onValueChange={setSelected} animated={helpers.animated}>
      <TabsList aria-label={label} scroll>
        {tabs.map((tab, idx) => (
          <TabsTrigger key={`${tab.id}-${idx}`} value={tab.id}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab, idx) => (
        <TabsContent key={`${tab.id}-${idx}`} value={tab.id}>
          <TabProblemBridge tabId={tab.id} onProblem={handleProblem} onClear={handleClear}>
            {helpers.renderNodes(tab.children)}
          </TabProblemBridge>
        </TabsContent>
      ))}
    </Tabs>
  )
}

export const CORE_GENERATIVE_PARTS: readonly AnyGenerativePart<React.ReactNode>[] = /* @__PURE__ */ buildPreset()

function buildPreset(): readonly AnyGenerativePart<React.ReactNode>[] {
  return [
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
      name: 'Disclosure',
      description: 'Expandable row for optional or secondary content that stays hidden until opened (reveals automatically on form errors).',
      role: 'layout',
      positional: ['label', 'children'],
      props: {
        label: g.string({ description: 'Visible row label naming the hidden content' }),
        children: g.nodes({ description: 'Parts revealed when opened' }),
        summary: g.optional(g.string({ description: 'Short fact shown beside the label' })),
        defaultOpen: g.optional(g.boolean({ default: false })),
      },
      render: ({ props, helpers }) => (
        <Disclosure
          label={props.label}
          summary={props.summary}
          defaultOpen={props.defaultOpen}
          revealErrors
          animated={helpers.animated}
        >
          {helpers.renderNodes(props.children)}
        </Disclosure>
      ),
    }),

    defineReactPart({
      name: 'Tabs',
      description: 'Tabbed panel group switching between 2 to 5 views in place.',
      role: 'layout',
      positional: ['label', 'tabs'],
      props: {
        label: g.string({ description: 'Accessible name of the tab group' }),
        tabs: g.array(
          g.object({
            id: g.string({ description: 'Unique tab identifier' }),
            label: g.string({ description: 'Tab button label' }),
            children: g.nodes({ description: 'Tab panel content' }),
          }),
          { max: 5 },
        ),
        defaultValue: g.optional(g.string({ description: 'Initially selected tab id' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeTabsBlock
          label={props.label}
          tabs={props.tabs}
          defaultValue={props.defaultValue}
          helpers={helpers}
        />
      ),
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
      description: 'Write full, selectable text in natural case. Keep names, units and consequences visible. Use mono for paths and IDs.',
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
      name: 'Popover',
      description: 'Optional plain-text explanation opened by the reader. Use a short label. Keep essential facts, warnings and decisions visible inline.',
      role: 'content',
      positional: ['label', 'body'],
      props: { label: g.string(), body: g.string() },
      render: ({ props, helpers }) => (
        <GenerativePopover {...props} streaming={helpers.streaming} animated={helpers.animated} />
      ),
    }),

    defineReactPart({
      name: 'Note',
      description: 'Persistent inline banner for a current condition, with an optional follow-up action. tone progress is work still under way, never info. Leave transient receipts to the host.',
      role: 'content',
      positional: ['title', 'body'],
      props: {
        title: g.string({ description: 'Short summary headline' }),
        body: g.optional(g.string({ description: 'Supporting explanation' })),
        tone: g.optional(g.enum(NOTE_TONES, { default: 'info' })),
        detailsLabel: g.optional(g.string({ description: 'Name of the optional detail row' })),
        details: g.optional(g.string({ description: 'Secondary explanation. Supply detailsLabel and keep errors and next steps visible.' })),
        items: g.optional(g.array(g.string(), { max: 12, description: 'Optional bullet details' })),
        actionLabel: g.optional(g.string({ description: 'Optional verb button label' })),
        actionIntent: g.optional(g.string({ description: 'Action intent fired when button is pressed' })),
      },
      render: ({ props, helpers }) => (
        <Note
          tone={(props.tone ?? 'info') as NoteTone}
          announce={false}
          details={props.detailsLabel?.trim() && props.details?.trim() ? { label: props.detailsLabel, children: props.details, animated: helpers.animated } : undefined}
          title={props.title}
          items={props.items}
          actions={
            props.actionLabel && props.actionIntent ? (
              <Button
                variant="outline"
                size="sm"
                animated={helpers.animated}
                disabled={!helpers.canTrigger(props.actionIntent)}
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
        unit: g.optional(g.string({ description: 'What the figure is counted in, such as "kcal"; a currency stays in value' })),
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
            unit={props.unit}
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
        collapsible: g.optional(g.boolean({ description: 'Let readers fold a titled list of secondary records' })),
        summary: g.optional(g.string({ description: 'Short fact shown while the list is closed' })),
        defaultOpen: g.optional(g.boolean({ description: 'Start a collapsible list open, true by default' })),
        label: g.optional(g.string({ description: 'Accessible list label' })),
        divided: g.optional(g.boolean()),
        intent: g.optional(g.string({ description: 'Default intent fired when any row is pressed' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeItemListBlock
          title={props.title}
          label={props.label}
          divided={props.divided}
          collapsible={props.collapsible}
          summary={props.summary}
          defaultOpen={props.defaultOpen}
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
        fields: g.nodes({ description: 'Form field nodes (TextField, ChoiceField, SwitchField, CheckboxField, NumberField, SliderField, DateField, DateRangeField, Checklist)' }),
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
      description: 'Single- or multi-choice selector rendered as ChoiceCards (<=5 rich options), Select (>5 or compact options), or Checkboxes when multiple=true.',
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
        multiple: g.optional(g.boolean({ description: 'Allow selecting multiple options' })),
        defaultValues: g.optional(g.array(g.string(), { max: 40 })),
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
          multiple={props.multiple}
          defaultValues={props.defaultValues}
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
      name: 'NumberField',
      description: 'Numeric stepper input for counts, quantities, or bounded amounts.',
      role: 'form',
      positional: ['name', 'label'],
      props: {
        name: g.string({ description: 'Field key in submitted values' }),
        label: g.string({ description: 'Visible field label' }),
        min: g.optional(g.number({ description: 'Minimum allowed value (default 0)' })),
        max: g.optional(g.number({ description: 'Maximum allowed value' })),
        step: g.optional(g.number({ description: 'Increment step (default 1)' })),
        defaultValue: g.optional(g.number()),
        help: g.optional(g.string({ description: 'Helper text below input' })),
        required: g.optional(g.boolean()),
        intent: g.optional(g.string({ description: 'Standalone change intent outside a Form' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeNumberFieldBlock
          name={props.name}
          label={props.label}
          min={props.min}
          max={props.max}
          step={props.step}
          defaultValue={props.defaultValue}
          help={props.help}
          required={props.required}
          intent={props.intent}
          helpers={helpers}
        />
      ),
    }),

    defineReactPart({
      name: 'SliderField',
      description: 'Bounded range slider with visible tabular readout and optional unit.',
      role: 'form',
      positional: ['name', 'label'],
      props: {
        name: g.string({ description: 'Field key in submitted values' }),
        label: g.string({ description: 'Visible field label' }),
        min: g.optional(g.number({ default: 0, description: 'Minimum slider value' })),
        max: g.optional(g.number({ default: 100, description: 'Maximum slider value' })),
        step: g.optional(g.number({ default: 1, description: 'Step increment' })),
        defaultValue: g.optional(g.number()),
        unit: g.optional(g.string({ description: 'Optional unit suffix such as "%" or "km"' })),
        help: g.optional(g.string({ description: 'Helper text below slider' })),
        intent: g.optional(g.string({ description: 'Standalone change intent outside a Form' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeSliderFieldBlock
          name={props.name}
          label={props.label}
          min={props.min}
          max={props.max}
          step={props.step}
          defaultValue={props.defaultValue}
          unit={props.unit}
          help={props.help}
          intent={props.intent}
          helpers={helpers}
        />
      ),
    }),

    defineReactPart({
      name: 'DateField',
      description: 'Calendar date picker submitting an ISO YYYY-MM-DD date string or null.',
      role: 'form',
      positional: ['name', 'label'],
      props: {
        name: g.string({ description: 'Field key in submitted values' }),
        label: g.string({ description: 'Visible field label' }),
        defaultValue: g.optional(g.string({ description: 'Initial ISO date (YYYY-MM-DD)' })),
        min: g.optional(g.string({ description: 'Earliest allowed ISO date (YYYY-MM-DD)' })),
        max: g.optional(g.string({ description: 'Latest allowed ISO date (YYYY-MM-DD)' })),
        placeholder: g.optional(g.string()),
        help: g.optional(g.string({ description: 'Helper text below input' })),
        required: g.optional(g.boolean()),
        intent: g.optional(g.string({ description: 'Standalone change intent outside a Form' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeDateFieldBlock
          name={props.name}
          label={props.label}
          defaultValue={props.defaultValue}
          min={props.min}
          max={props.max}
          placeholder={props.placeholder}
          help={props.help}
          required={props.required}
          intent={props.intent}
          helpers={helpers}
        />
      ),
    }),

    defineReactPart({
      name: 'DateRangeField',
      description: 'Calendar date range picker submitting { start, end } ISO dates or null.',
      role: 'form',
      positional: ['name', 'label'],
      props: {
        name: g.string({ description: 'Field key in submitted values' }),
        label: g.string({ description: 'Visible field label' }),
        defaultStart: g.optional(g.string({ description: 'Initial start ISO date (YYYY-MM-DD)' })),
        defaultEnd: g.optional(g.string({ description: 'Initial end ISO date (YYYY-MM-DD)' })),
        min: g.optional(g.string({ description: 'Earliest allowed ISO date (YYYY-MM-DD)' })),
        max: g.optional(g.string({ description: 'Latest allowed ISO date (YYYY-MM-DD)' })),
        rangeUnit: g.optional(g.enum(RANGE_UNITS, { default: 'days', description: 'Count range as days or nights' })),
        placeholder: g.optional(g.string()),
        help: g.optional(g.string({ description: 'Helper text below input' })),
        required: g.optional(g.boolean()),
        intent: g.optional(g.string({ description: 'Standalone change intent outside a Form' })),
      },
      render: ({ props, helpers }) => (
        <GenerativeDateRangeFieldBlock
          name={props.name}
          label={props.label}
          defaultStart={props.defaultStart}
          defaultEnd={props.defaultEnd}
          min={props.min}
          max={props.max}
          rangeUnit={props.rangeUnit}
          placeholder={props.placeholder}
          help={props.help}
          required={props.required}
          intent={props.intent}
          helpers={helpers}
        />
      ),
    }),

    defineReactPart({
      name: 'Checklist',
      description: 'Editable plan or task checklist with optional locked steps and inline item addition (use inside Form or standalone with intent).',
      role: 'form',
      positional: ['name', 'items'],
      isRaisedSurface: () => true,
      props: {
        name: g.string({ description: 'Field key in submitted values' }),
        items: g.array(
          g.object({
            id: g.string({ description: 'Unique step identifier' }),
            label: g.string({ description: 'Step label' }),
            detail: g.optional(g.string({ description: 'Optional secondary detail' })),
            meta: g.optional(g.string({ description: 'Compact trailing metadata' })),
            checked: g.optional(g.boolean({ description: 'Initial checked state (true by default)' })),
            locked: g.optional(g.boolean({ description: 'Prevent toggling this item' })),
            lockedReason: g.optional(g.string({ description: 'Explanation shown under a locked item' })),
          }),
          { max: 50 },
        ),
        title: g.optional(g.string({ description: 'Optional checklist heading' })),
        allowAdd: g.optional(g.boolean({ default: false, description: 'Allow adding custom steps inline' })),
        required: g.optional(g.boolean({ description: 'Require at least one checked item inside a Form' })),
        intent: g.optional(g.string({ description: 'Standalone confirm intent outside a Form' })),
        confirmLabel: g.optional(g.string({ description: 'Verb label on the standalone confirm button' })),
      },
      render: ({ props, normalized, helpers }) => (
        <GenerativeChecklistBlock
          name={props.name}
          items={props.items}
          title={props.title}
          allowAdd={props.allowAdd}
          required={props.required}
          intent={props.intent}
          confirmLabel={props.confirmLabel}
          insideSurface={helpers.insideSurface}
          flattenedSurface={normalized.flattenedSurface}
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
        primary: g.optional(g.boolean({ description: 'Use at most once in a standalone panel. Omit in Chat' })),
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
            disabled={props.disabled || !helpers.canTrigger(props.intent)}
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
      description: 'Up to five quick replies as chips. Longer lists use a Select.',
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
        const items = props.items.map((item, index) => {
          const intent = item.intent ?? props.intent ?? 'suggestion.select'
          return { ...item, id: String(index), intent, disabled: !helpers.canTrigger(intent) }
        })
        const select = (id: string) => {
          const item = items[Number(id)]
          if (item && !item.disabled) {
            helpers.triggerAction({
              intent: item.intent,
              values: { label: item.label, value: item.value ?? item.label },
            })
          }
        }
        return normalized.compactedChoices ? (
          <SuggestionSelect
            items={items.map(({ id, label, disabled }) => ({ value: id, label, disabled }))}
            onSelect={select}
            animated={helpers.animated}
          />
        ) : (
          <Suggestions animated={helpers.animated} items={items} onSelect={(chosen) => select(chosen.id)} />
        )
      },
    }),

    defineReactPart({
      name: 'Sparkbars',
      description: 'Compact inline SVG micro-bar or win/loss chart for discrete series without Recharts.',
      role: 'content',
      positional: ['values', 'label'],
      props: {
        values: g.array(g.number(), { max: 90, description: 'Ordered numeric values, oldest first' }),
        label: g.string({ description: 'Accessible trend summary' }),
        tone: g.optional(g.enum(SPARK_TONES)),
        negativeTone: g.optional(g.enum(SPARK_TONES)),
        highlightLast: g.optional(g.boolean()),
        height: g.optional(g.number({ min: 16, max: 96 })),
      },
      render: ({ props }) => (
        <Sparkbars
          values={props.values}
          label={props.label}
          tone={props.tone as SparklineTone | undefined}
          negativeTone={props.negativeTone as SparklineTone | undefined}
          highlightLast={props.highlightLast}
          height={props.height}
        />
      ),
    }),

    defineReactPart({
      name: 'BarList',
      description: 'Ranked horizontal proportional bars with inline labels and right-aligned tabular figures.',
      role: 'content',
      positional: ['items'],
      props: {
        items: g.array(
          g.object({
            id: g.optional(g.string()),
            label: g.string({ description: 'Row label' }),
            value: g.number({ min: 0, description: 'Numeric magnitude' }),
            icon: g.optional(g.string({ description: 'Optional Sigrid icon name' })),
            hue: g.optional(g.string({ description: 'Optional Sigrid hue name' })),
          }),
          { max: 30 },
        ),
        label: g.optional(g.string({ description: 'Accessible list label' })),
        sortOrder: g.optional(g.enum(BAR_LIST_SORTS, { default: 'descending' })),
        showShare: g.optional(g.boolean()),
        total: g.optional(g.number({ min: 0 })),
        hue: g.optional(g.string()),
        intent: g.optional(g.string({ description: 'Optional action intent dispatched when a row is pressed' })),
      },
      render: ({ props, helpers }) => {
        const rowIntent = props.intent && helpers.canTrigger(props.intent) ? props.intent : undefined
        const mapped: BarListItem[] = props.items.map((it) => ({
          id: it.id,
          label: it.label,
          value: it.value,
          icon: it.icon && isIconName(it.icon) ? it.icon : undefined,
          hue: it.hue && isHueName(it.hue) ? (it.hue as HueName) : undefined,
        }))
        return (
          <BarList
            aria-label={props.label}
            items={mapped}
            sortOrder={props.sortOrder as BarListSortOrder | undefined}
            showShare={props.showShare}
            total={props.total}
            hue={props.hue && isHueName(props.hue) ? (props.hue as HueName) : undefined}
            onSelect={
              rowIntent
                ? (id) => {
                    if (id !== null) helpers.triggerAction({ intent: rowIntent, values: { id } })
                  }
                : undefined
            }
          />
        )
      },
    }),

    defineReactPart({
      name: 'CategoryBar',
      description: 'Multi-segment proportional distribution or threshold bar with optional reading marker and legend.',
      role: 'content',
      positional: ['segments'],
      props: {
        label: g.string({ description: 'Accessible figure label' }),
        segments: g.array(
          g.object({
            id: g.optional(g.string()),
            label: g.string({ description: 'Segment name' }),
            value: g.number({ min: 0 }),
            hue: g.optional(g.string()),
          }),
          { max: 12 },
        ),
        total: g.optional(g.number({ min: 0 })),
        markerValue: g.optional(g.number()),
        markerLabel: g.optional(g.string()),
        showLabels: g.optional(g.boolean()),
        showLegend: g.optional(g.boolean({ default: true })),
      },
      render: ({ props }) => {
        const segs: CategorySegment[] = props.segments.map((s) => ({
          id: s.id,
          label: s.label,
          value: s.value,
          hue: s.hue && isHueName(s.hue) ? (s.hue as HueName) : undefined,
        }))
        return (
          <CategoryBar
            aria-label={props.label}
            segments={segs}
            total={props.total}
            marker={
              props.markerValue !== undefined
                ? { value: props.markerValue, label: props.markerLabel }
                : undefined
            }
            showLabels={props.showLabels}
            showLegend={props.showLegend ?? true}
          />
        )
      },
    }),

    defineReactPart({
      name: 'Tracker',
      description: 'Single-row temporal status and uptime strip across ordered intervals.',
      role: 'content',
      positional: ['data'],
      props: {
        label: g.string({ description: 'Accessible tracker label' }),
        data: g.array(
          g.object({
            id: g.optional(g.string()),
            label: g.string({ description: 'Date or interval label' }),
            status: g.optional(g.enum(TRACKER_STATUSES)),
            detail: g.optional(g.string()),
            hue: g.optional(g.string()),
          }),
          { max: 120 },
        ),
        title: g.optional(g.string()),
        summary: g.optional(g.string()),
        startLabel: g.optional(g.string()),
        endLabel: g.optional(g.string()),
      },
      render: ({ props }) => {
        const slots: TrackerSlot[] = props.data.map((d) => ({
          id: d.id,
          label: d.label,
          status: d.status as TrackerStatus | undefined,
          detail: d.detail,
          hue: d.hue && isHueName(d.hue) ? (d.hue as HueName) : undefined,
        }))
        return (
          <Tracker
            aria-label={props.label}
            data={slots}
            title={props.title}
            summary={props.summary}
            startLabel={props.startLabel}
            endLabel={props.endLabel}
          />
        )
      },
    }),

    defineReactPart({
      name: 'ComparisonList',
      description: 'Side-by-side comparison table across two or three offers or options, preserving explicitly unavailable cells.',
      role: 'content',
      positional: ['label', 'sides', 'rows'],
      props: {
        label: g.string({ description: 'Accessible name of the comparison' }),
        sides: g.array(g.string({ description: 'Column name' }), { max: 16, description: 'Two or three sides to compare' }),
        rows: g.array(
          g.object({
            id: g.string({ description: 'Unique row identifier' }),
            label: g.string({ description: 'Attribute or offer line name' }),
            detail: g.optional(g.string({ description: 'Optional quiet clarification under label' })),
            values: g.array(g.nullable(g.string()), { max: 3, description: 'One value per side in order, or null when unavailable' }),
            difference: g.optional(g.string({ description: 'Complete phrase stating how sides differ' })),
            differenceTone: g.optional(g.enum(CHANGE_TONES)),
          }),
          { max: 30 },
        ),
      },
      render: ({ props }) => {
        const rows: ComparisonRow[] = props.rows.map((row) => ({
          id: row.id,
          label: row.label,
          ...(row.detail !== undefined ? { detail: row.detail } : {}),
          values: props.sides.map((_, index) => row.values[index] ?? null),
          ...(row.difference
            ? {
                difference: {
                  text: row.difference,
                  ...(row.differenceTone !== undefined ? { tone: row.differenceTone } : {}),
                },
              }
            : {}),
        }))
        return <ComparisonList label={props.label} sides={props.sides} rows={rows} />
      },
    }),

    defineReactPart({
      name: 'ChangeSummary',
      description: 'Compact summary of what changed since a checkpoint or period, with optional row drill-down intents.',
      role: 'content',
      positional: ['changes'],
      isRaisedSurface: (props) => (props.variant ?? 'raised') !== 'plain',
      props: {
        changes: g.array(
          g.object({
            id: g.optional(g.string()),
            label: g.string({ description: 'What is being measured or tracked' }),
            change: g.string({ description: 'What happened in words and figures' }),
            detail: g.optional(g.string({ description: 'Optional quiet context under change' })),
            tone: g.optional(g.enum(CHANGE_TONES)),
            direction: g.optional(g.enum(CHANGE_DIRECTIONS)),
            intent: g.optional(g.string({ description: 'Optional host intent triggered when the row is opened' })),
          }),
          { max: 40 },
        ),
        title: g.optional(g.string({ description: 'Summary heading' })),
        period: g.optional(g.string({ description: 'Short period or checkpoint label' })),
        icon: g.optional(g.string({ description: 'Optional leading Sigrid icon name' })),
        variant: g.optional(g.enum(['raised', 'plain'] as const, { default: 'raised' })),
      },
      render: ({ props, normalized, helpers }) => {
        const surfaceVariant =
          normalized.flattenedSurface || helpers.insideSurface ? 'plain' : (props.variant ?? 'raised')
        const changes: MetricChange[] = props.changes.map((item) => {
          const rowIntent = item.intent && helpers.canTrigger(item.intent) ? item.intent : undefined
          return {
            id: item.id,
            label: item.label,
            change: item.change,
            detail: item.detail,
            tone: item.tone as ChangeTone | undefined,
            direction: item.direction as ChangeDirection | undefined,
            onOpen: rowIntent
              ? () =>
                  helpers.triggerAction({
                    intent: rowIntent,
                    values: { id: item.id ?? item.label, label: item.label },
                  })
              : undefined,
          }
        })
        return (
          <ChangeSummary
            title={props.title}
            period={props.period}
            icon={props.icon && isIconName(props.icon) ? props.icon : undefined}
            changes={changes}
            variant={surfaceVariant}
            animated={helpers.animated}
          />
        )
      },
    }),

    defineReactPart({
      name: 'Progress',
      description: 'Task progress bar, ring, or discrete segments with accessible value wording and indeterminate or error states.',
      role: 'content',
      positional: ['label', 'value'],
      props: {
        label: g.string({ description: 'Accessible progress label' }),
        value: g.optional(g.nullable(g.number({ description: 'Current progress value, or null/omitted when indeterminate' }))),
        max: g.optional(g.number({ min: 1, description: 'Completion value (default 100, or 10 for segments up to 24)' })),
        valueText: g.optional(g.string({ description: 'Custom wording read by screen readers and shown beside progress' })),
        status: g.optional(g.enum(['error'] as const)),
        display: g.optional(g.enum(PROGRESS_DISPLAYS, { default: 'bar' })),
        showValue: g.optional(g.boolean({ default: true })),
        color: g.optional(g.string({ description: 'Optional Sigrid hue name or hex color' })),
      },
      render: ({ props }) => {
        const value = props.value ?? null
        const display = props.display ?? 'bar'
        const showValue = props.showValue ?? true
        if (display === 'ring') {
          return (
            <ProgressRing
              aria-label={props.label}
              value={value}
              max={props.max ?? 100}
              valueText={props.valueText}
              status={props.status}
              showValue={showValue}
              color={props.color}
            />
          )
        }
        if (display === 'segments') {
          const max = Math.min(24, Math.max(1, Math.round(props.max ?? 10)))
          return (
            <ProgressSegments
              aria-label={props.label}
              value={value}
              max={max}
              valueText={props.valueText}
              status={props.status}
              showValue={showValue}
              color={props.color}
            />
          )
        }
        return (
          <Progress
            aria-label={props.label}
            value={value}
            max={props.max ?? 100}
            valueText={props.valueText}
            status={props.status}
            showValue={showValue}
            color={props.color}
          />
        )
      },
    }),

    defineReactPart({
      name: 'MatchReview',
      description: 'Review and confirm AI-suggested classifications or mappings across items, dispatching confirmed matches to the host intent.',
      role: 'action',
      positional: ['items', 'targets', 'intent'],
      isRaisedSurface: () => true,
      props: {
        items: g.array(
          g.object({
            id: g.string({ description: 'Unique item identifier' }),
            label: g.string({ description: 'Primary item label' }),
            detail: g.optional(g.string({ description: 'Secondary detail line' })),
            meta: g.optional(g.string({ description: 'Compact trailing metadata such as amount or date' })),
            suggested: g.optional(g.nullable(g.string({ description: 'Suggested target value or null if unmatched' }))),
            confidence: g.optional(g.number({ min: 0, max: 1, description: 'Model confidence between 0 and 1' })),
            reason: g.optional(g.string({ description: 'Short explanation for the suggestion' })),
          }),
          { max: 50 },
        ),
        targets: g.array(
          g.object({
            value: g.string({ description: 'Target value submitted in matches' }),
            label: g.string({ description: 'Target display label' }),
            description: g.optional(g.string({ description: 'Optional helper context in picker' })),
            group: g.optional(g.string({ description: 'Optional group heading in picker' })),
          }),
          { max: 100 },
        ),
        intent: g.string({ description: 'Action intent dispatched with { matches } when confirmed' }),
        title: g.optional(g.string({ description: 'Card heading' })),
        confirmLabel: g.optional(g.string({ description: 'Verb label on the confirm button' })),
        allowUnmatched: g.optional(g.boolean({ default: false })),
        searchable: g.optional(g.boolean({ default: false })),
      },
      render: ({ props, normalized, helpers }) => {
        const surfaceVariant = normalized.flattenedSurface || helpers.insideSurface ? 'plain' : 'raised'
        const canConfirm = helpers.canTrigger(props.intent)
        return (
          <MatchReview
            title={props.title}
            items={props.items}
            targets={props.targets}
            confirmLabel={props.confirmLabel}
            allowUnmatched={props.allowUnmatched}
            searchable={props.searchable}
            variant={surfaceVariant}
            animated={helpers.animated}
            onConfirm={
              canConfirm
                ? (matches) => helpers.triggerAction({ intent: props.intent, values: { matches } })
                : undefined
            }
          />
        )
      },
    }),

    defineReactPart({
      name: 'ArtifactCard',
      description: 'Summary card for a generated document, code, table, diagram, HTML preview, or file with explicit status and host-gated Open/Download actions.',
      role: 'action',
      positional: ['title'],
      isRaisedSurface: () => true,
      props: {
        title: g.string({ description: 'Artifact title or file name' }),
        kind: g.optional(g.enum(ARTIFACT_KINDS, { default: 'document', description: 'Semantic artifact category' })),
        summary: g.optional(g.string({ description: 'Short summary of contents or recent change' })),
        version: g.optional(g.string({ description: 'Optional version label such as "v2"' })),
        meta: g.optional(g.string({ description: 'Optional size, count, or language metadata' })),
        status: g.optional(g.enum(ARTIFACT_STATUSES, { default: 'ready', description: 'Explicit non-animated lifecycle status' })),
        openIntent: g.optional(g.string({ description: 'Host intent dispatched when Open is pressed' })),
        openLabel: g.optional(g.string({ description: 'Custom label for the Open button' })),
        downloadIntent: g.optional(g.string({ description: 'Host intent dispatched when Download is pressed' })),
        downloadLabel: g.optional(g.string({ description: 'Custom label for the Download button' })),
        values: g.optional(g.record(g.value(), { description: 'Optional payload sent with openIntent or downloadIntent' })),
      },
      render: ({ props, normalized, helpers }) => {
        const surfaceVariant = normalized.flattenedSurface || helpers.insideSurface ? 'plain' : 'raised'
        const actionValues = props.values ?? { title: props.title, kind: props.kind ?? 'document' }
        const openIntent = props.openIntent && helpers.canTrigger(props.openIntent) ? props.openIntent : undefined
        const downloadIntent =
          props.downloadIntent && helpers.canTrigger(props.downloadIntent) ? props.downloadIntent : undefined
        return (
          <ArtifactCard
            title={props.title}
            kind={props.kind}
            summary={props.summary}
            version={props.version}
            meta={props.meta}
            status={props.status}
            openLabel={props.openLabel}
            downloadLabel={props.downloadLabel}
            variant={surfaceVariant}
            animated={helpers.animated}
            onOpen={openIntent ? () => helpers.triggerAction({ intent: openIntent, values: actionValues }) : undefined}
            onDownload={
              downloadIntent ? () => helpers.triggerAction({ intent: downloadIntent, values: actionValues }) : undefined
            }
          />
        )
      },
    }),
  ]
}

/** Built-in 39-part Sigrid generative preset covering layouts (including Disclosure and Tabs), surfaces, content and data displays (including Note, Popover, ComparisonList, ChangeSummary and Progress), typed form fields (including multi-choice ChoiceField, NumberField, SliderField, DateField, DateRangeField and Checklist), and host-gated actions (Button, Suggestions, MatchReview and ArtifactCard; ActionReceipt stays host-only). Use .prompt({ mode: 'fenced' }) with Chat, or .prompt() for a standalone surface. Add charts or diagrams with extendGenerativeLibrary, createGenerativeCharts and createGenerativeDiagrams. */
export const SIGRID_GENERATIVE: GenerativeLibrary<React.ReactNode> = /* @__PURE__ */ createGenerativeLibrary({
  parts: CORE_GENERATIVE_PARTS,
})
