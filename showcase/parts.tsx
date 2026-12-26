// Shared showcase layout parts: page header, detail section with import snippet and clean settings drawers,
// rows, cells, and route-preserving links.
import * as React from 'react'
import { usePhone } from '../src/index'
import {
  Button, Cluster, Column, Heading, Icon, ScrollArea, Sheet, SheetContent,
  SheetHeader, SheetTitle, Text, type IconName,
} from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { radioArrows } from '../src/assemblies'
import { cn } from '../src/lib/utils'
import { destination, type Destination, type ViewTarget } from './catalog'
import type { ThemeExample } from './theme-page'

/** A word of code in a sentence. */
export const Code = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded-sm bg-paper-2 px-1 py-0.5 font-mono text-xs text-ink">{children}</code>
)

/** Takes the page to a view, and optionally to one of its sections or example apps. The frame provides it. */
export const Go = React.createContext<(view: ViewTarget, id?: string, replace?: boolean, example?: ThemeExample) => void>(() => {})

/** The current link query, supplied by the shell before its URL update has committed. */
export const LookSearch = React.createContext<string | undefined>(undefined)

export function showcaseHref({ view, id }: Destination, lookSearch = location.search) {
  const search = new URLSearchParams(lookSearch)
  search.set('view', view)
  search.delete('open')
  const qs = search.toString()
  return `${qs ? `?${qs}` : ''}${id ? `#${encodeURIComponent(id)}` : ''}`
}

/** Real links preserve the chosen look and support browser Back and opening in another tab. */
export function useShowcaseLinks() {
  const go = React.useContext(Go)
  const lookSearch = React.useContext(LookSearch)
  return (view: ViewTarget, id?: string, example?: ThemeExample) => ({
    href: showcaseHref(destination(view, id), lookSearch),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      go(view, id, false, example)
    },
  })
}

/** An in-page link to a section of another view: calm ghost styling without 90s permanent underlines. */
export function See({ view, id, example, back = false, children }: { view: ViewTarget; id?: string; example?: ThemeExample; back?: boolean; children: React.ReactNode }) {
  const link = useShowcaseLinks()
  const phone = usePhone()
  return (
    // The way back is a short chapter name: kept on one line, where a link in a sentence may wrap.
    <Button variant="ghost" size="xs" edge="start" asChild className={cn('h-auto min-h-(--control-xs) max-w-full text-start text-accent hover:text-accent', back ? 'whitespace-nowrap' : 'whitespace-normal')}>
      <a {...link(view, id, example)}>
        {back ? <Icon name="moveLeft" /> : null}
        {/* On a phone the way back is its arrow alone, so the chapter's switcher keeps its row. */}
        {back && phone ? <span className="sr-only">{children}</span> : children}
        {back ? null : <Icon name="moveRight" />}
      </a>
    </Button>
  )
}

/** A short introduction for examples whose usage notes include formatted code or links. */
const DETAIL_SUMMARIES: Record<string, string> = {
  table: 'Read and compare structured records in a static table.',
  'data-table': 'Drag from a checkbox or hold Shift and press ↑ or ↓. Reverse to adjust the range, release to apply or press Escape to cancel.',
  'virtual-list': 'Scroll smoothly through thousands of rows with constant memory.',
  reorder: 'Reorder items with drag-and-drop or keyboard arrows.',
  kanban: 'Move cards across lanes with drag-and-drop or each card’s menu.',
  schedule: 'Browse Month, Week, Day, Agenda, and Timeline views with multi-day events.',
  'rich-text': 'Write and format structured messages in the rich text editor.',
  'rich-text-editor': 'Author rich HTML or Markdown documents with tables, images, links, search & replace, and split view.',
  diagram: 'Follow one order through 21 diagrams. Choose a question or step through the checkout.',
  graph: 'Explore auto-laid-out node graphs with keyboard tree navigation.',
  layout: 'Arrange screens with Column, Cluster, Split, Grid, Cell, and ScrollArea.',
  terminal: 'Type commands in the live terminal while keeping app shortcuts intact.',
  code: 'Switch files and edit syntax-highlighted source code.',
  workspace: 'Work with documents and their contextual commands.',
  voice: 'Record and review voice takes, move through a playlist, and read live levels.',
  'response-stream': 'Stream an agent answer through writing, stopped, failed, and done states with steer and queued chips.',
  'generative-ui': 'Stream interactive Sigrid interfaces and forms from top-down sigrid-ui statements or Markdown fences.',
  chat: 'Coordinate an AI agent thread with thinking, Chain of Thought, tool calls, live steering, and human-in-the-loop inputs.',
  inquiry: 'Pause an AI turn to ask an open-ended question or a single/multiple-choice decision inline.',
  'chain-of-thought': 'Reveal step-by-step assistant reasoning traces and prose thinking behind quiet disclosures.',
}

/** Demos whose live preview is a few small controls: they stand centred on a stage of their own, not in its corner. */
const STAGED_DEMOS = new Set([
  'toggle-group', 'checkbox', 'switch', 'tabs', 'radio', 'menu', 'popover', 'sheet', 'badge', 'avatar', 'logo',
  'searchable-select', 'swatches', 'color-fan', 'empty', 'overlays', 'confirm', 'hover-card', 'lightbox',
])

/** The active detail supplies its header actions, sibling switcher, import snippet, and drawer triggers. */
export const SectionTools = React.createContext<{
  id: string
  content: React.ReactNode
  href: string
  chapter: React.ReactNode
  switcher?: React.ReactNode
  importSnippet?: string | undefined
} | null>(null)

/**
 * A compact trigger button placed in the detail header bar that opens the demo's Motion or Sound
 * panel in a calm side/bottom Sheet — freeing the full page width for the live showcase.
 */
export function DemoSettingsSection({
  title,
  icon = 'sliders',
  summary,
  children,
}: {
  title: string
  icon?: IconName
  summary?: string
  children: React.ReactNode
}) {
  const phone = usePhone()
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        aria-haspopup="dialog"
        aria-label={`${title} settings`}
        onClick={() => setOpen(true)}
      >
        <Icon name={icon} />
        {phone ? null : <span>{title}</span>}
        {summary && !phone ? <span className="text-2xs text-ink-mute">· {summary}</span> : null}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={phone ? 'bottom' : 'right'} width="md">
          <SheetHeader>
            <SheetTitle>{title} settings</SheetTitle>
          </SheetHeader>
          <ScrollArea aria-label={`${title} settings`} pad="lg">
            <Column gap="md" width="prose">{children}</Column>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** The head of a view: its name, optional kicker/actions, and a concise lead sentence. */
export function Page({
  title,
  lead,
  actions,
  children,
}: {
  title: string
  lead?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div data-showcase-page={title.toLowerCase()}>
      <header className="flex flex-col gap-4 pt-6 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <Column gap="xs">
            <Heading id="showcase-title" tabIndex={-1} size="page">{title}</Heading>
            {lead != null && <p className="max-w-prose text-sm leading-6 text-ink-soft sm:text-base">{lead}</p>}
          </Column>
        </div>
        {actions ? <div className="w-full shrink-0 sm:w-auto"><Cluster gap="sm" wrap>{actions}</Cluster></div> : null}
      </header>
      {children}
    </div>
  )
}

/** A note written as plain text names a prop or a value between backticks: each is drawn as code, without the marks. */
const coded = (text: string): React.ReactNode =>
  text.split(/(`[^`\n]+`)/).map((piece, at) => (
    at % 2 === 1 ? <Code key={at}>{piece.slice(1, -1)}</Code> : piece
  ))

/**
 * One section of a view.
 *
 * On a standalone detail page (`isDetail`), every example and variant renders openly by default so
 * foundational pages (`Tokens`, `Palettes`, `Motion settings`) and control galleries (`Button`,
 * `Badge`, `Tabs`) show their full value immediately. Pass `collapsible` only for heavy multi-example
 * demos (`data-table`, `date`, `toasts`, `overlays`) where secondary variants belong behind a fold.
 */
export function Section({
  id,
  title,
  note,
  icon,
  example,
  unframed,
  collapsible = false,
  children,
}: {
  id: string
  title: string
  note?: React.ReactNode
  icon?: IconName
  example?: React.ReactNode
  /** Places an example with its own surfaces directly on the page. */
  unframed?: boolean
  /** Folds secondary children behind a "More examples" disclosure on detail pages. */
  collapsible?: boolean
  children?: React.ReactNode
}) {
  const phone = usePhone()
  const detail = React.useContext(SectionTools)
  const isDetail = detail?.id === id
  const noteBody = typeof note === 'string' ? coded(note) : note
  const summary = DETAIL_SUMMARIES[id]
  const firstSentence = typeof note === 'string' && note.length > 220 ? note.match(/^(.+?[.!?])\s+([\s\S]+)$/) : null
  const lead = isDetail ? summary ?? (firstSentence ? coded(firstSentence[1]!) : noteBody) : noteBody
  const usage = isDetail && (summary ? noteBody : firstSentence ? coded(firstSentence[2]!) : null)
  const samples = React.Children.toArray(children)
  const showFold = collapsible && samples.length > (example ? 0 : 1)
  const primarySamples = example ? null : showFold ? samples[0] : samples
  const secondarySamples = example ? samples : showFold ? samples.slice(1) : []
  const hasOpenParam = Boolean(new URLSearchParams(location.search).get('open'))
  const staged = STAGED_DEMOS.has(id)

  return (
    <>
      {isDetail && (detail.chapter || detail.switcher) ? (
        <div className="flex min-w-0 items-center gap-2 pt-4">
          {detail.chapter ? <nav aria-label="Chapter" className="shrink-0">{detail.chapter}</nav> : null}
          {detail.switcher}
        </div>
      ) : null}
      <section
        id={id}
        data-showcase={id}
        data-primary-free=""
        data-icon={icon}
        aria-labelledby={`${id}-title`}
        className={isDetail ? 'min-w-0 space-y-6 pt-3 pb-6' : 'scroll-mt-4 border-t border-line py-10 first:border-t-0 first:pt-2'}
      >
        <header className={isDetail ? 'space-y-4' : undefined}>
        <Column gap="xs">
          {/* The demo's own tools stand at the end of its title's line: no row of their own above it. */}
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <Heading id={`${id}-title`} tabIndex={-1} size={isDetail ? 'page' : 'section'} icon={icon && !isDetail ? <Icon name={icon} /> : undefined}>
              {title}
            </Heading>
            {isDetail ? (
              <div className="flex shrink-0 items-center gap-2">
                {detail.content}
                <CopyButton size="sm" label="Copy link" value={detail.href} showLabel={!phone} />
              </div>
            ) : null}
          </div>
          {lead ? (
            <div className="max-w-prose">
              <Text as="div" variant="muted">{lead}</Text>
            </div>
          ) : null}
        </Column>
      </header>

      {isDetail ? (
        <Column gap="xl">
          {/* The preview is a level of the outline of its own (a hidden «Live preview»), so a heading inside a demo
              follows the page's h1 in order, as «States and variants» does below. */}
          {unframed ? (
            <section aria-labelledby={`${id}-preview`} data-showcase-example={id} className="min-w-0">
              <h2 id={`${id}-preview`} className="sr-only">Live preview</h2>
              <Column gap="xl">{example ?? primarySamples}</Column>
            </section>
          ) : (
            <div
              data-showcase-example={id}
              className={cn(
                'min-w-0 rounded-lg border border-(--line-subtle) bg-paper',
                example ? 'p-6' : 'p-2 sm:p-3',
                staged && 'flex min-h-56 flex-col justify-center',
              )}
            >
              <h2 id={`${id}-preview`} className="sr-only">Live preview</h2>
              {example ? (
                <section aria-labelledby={`${id}-preview`} data-surface-free="" className="w-full min-w-0">
                  <Column gap="lg" align={staged ? 'center' : undefined}>{example}</Column>
                </section>
              ) : (
                // Keep inset padding inside the scrollable region so focus indicators never clip.
                <ScrollArea aria-label="Live preview" data-surface-free="" pad="md">
                  <Column gap="xl" align={staged ? 'center' : undefined}>{primarySamples}</Column>
                </ScrollArea>
              )}
            </div>
          )}

          {secondarySamples.length > 0 ? (
            showFold ? (
              <Disclosure label={example ? 'States and variants' : 'More examples'} defaultOpen={hasOpenParam}>
                <Column gap="xl">{secondarySamples}</Column>
              </Disclosure>
            ) : (
              <section aria-label="States and variants" data-surface-free="" className="border-t border-line pt-6">
                <Column gap="md">
                  <Heading level={2} size="card">States and variants</Heading>
                  <Column gap="xl">{secondarySamples}</Column>
                </Column>
              </section>
            )
          ) : null}

          {/* What to import is reference: it follows the preview, so the preview stands near the title. */}
            {detail.importSnippet ? (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-paper-2 px-3 py-2">
              <code className="min-w-0 flex-1 overflow-x-auto font-mono text-xs text-ink whitespace-pre [scrollbar-width:none]">
                {detail.importSnippet}
              </code>
              <CopyButton size="xs" label="Copy import" value={detail.importSnippet} />
            </div>
          ) : null}
          {usage ? (
            <Disclosure label="Usage notes">
              <div className="max-w-prose">
                <Text as="div" variant="soft">{usage}</Text>
              </div>
            </Disclosure>
          ) : null}
        </Column>
      ) : (
        <div className="mt-6">
          <Column gap="xl">{example}{children}</Column>
        </div>
      )}
      </section>
    </>
  )
}

export function Row({ label, align = 'start', children }: { label: string; align?: 'start' | 'end'; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="min-w-0 text-xs font-medium text-ink-mute first-letter:uppercase">{label}</div>
      <div className={cn('flex min-w-0 flex-wrap gap-x-6 gap-y-4 [&>*]:max-w-full', align === 'end' ? 'items-end' : 'items-start')}>
        {children}
      </div>
    </div>
  )
}

export function Cell({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div data-cell={label} className={cn('flex max-w-full min-w-0 flex-col items-start gap-3 [&>*]:max-w-full', className)}>
      {children}
      {/* The showcase's caption of the sample, set apart by a hairline so it never reads as the part's own help text. */}
      <span className="self-stretch border-t border-dashed border-line pt-2 text-2xs text-ink-mute">{label}</span>
    </div>
  )
}

/** One choice of a `ChoiceGallery`: its name, what choosing it looks like, and one quiet line about it. */
export type GalleryOption<T extends string> = {
  value: T
  label: string
  description?: string
  /** A small drawing of the result, shown inside the option before it is chosen. */
  preview: React.ReactNode
  /** One short word beside the name («Suggested»). */
  badge?: string
  disabled?: boolean
}

/**
 * A choice made by looking: every option is a tile that shows what choosing it gives, with its name under it, and the
 * chosen one is marked. All the options are in sight (no menu to open). `narrow="strip"` keeps one row that scrolls
 * sideways on a phone; `narrow="wrap"` wraps there too.
 */
export function ChoiceGallery<T extends string>({
  label,
  options,
  groups,
  value,
  onValueChange,
  narrow = 'strip',
}: {
  label: string
  options?: readonly GalleryOption<T>[]
  groups?: readonly { label: string; options: readonly GalleryOption<T>[] }[]
  value: T
  onValueChange: (value: T) => void
  narrow?: 'strip' | 'wrap'
}) {
  const root = React.useRef<HTMLDivElement>(null)
  // A chosen tile outside the strip's window is brought into it, sideways only: the page itself does not move.
  React.useLayoutEffect(() => {
    const chosen = root.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    const row = chosen?.parentElement
    if (!chosen || !row || row.scrollWidth <= row.clientWidth) return
    const start = chosen.offsetLeft - row.offsetLeft
    if (start < row.scrollLeft || start + chosen.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = Math.max(0, start - 16)
  }, [value])
  const row = (items: readonly GalleryOption<T>[]) => (
    <div
      className={cn(
        'flex min-w-0 gap-2',
        narrow === 'strip' ? '-mx-1 snap-x overflow-x-auto px-1 py-1 @3xl/showcase:flex-wrap @3xl/showcase:overflow-visible' : 'flex-wrap py-1',
      )}
    >
      {items.map((option) => {
        const chosen = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={option.description ? `${option.label}: ${option.description}` : option.label}
            tabIndex={chosen ? 0 : -1}
            disabled={option.disabled}
            data-gallery-option={option.value}
            title={option.description}
            onClick={() => onValueChange(option.value)}
            className={cn(
              'flex w-32 shrink-0 cursor-pointer snap-start flex-col gap-2 rounded-lg border p-2 text-start outline-hidden transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-default disabled:opacity-50',
              chosen ? 'border-accent-mark bg-selected text-selected-ink' : 'border-line bg-raised text-ink hover:bg-ink/4',
            )}
          >
            <span aria-hidden="true" className="pointer-events-none block w-full">{option.preview}</span>
            <span className="flex min-w-0 flex-col px-0.5">
              <span className="flex min-w-0 items-center gap-1">
                <span className="truncate text-xs font-medium">{option.label}</span>
                {chosen ? <Icon name="check" className="ms-auto size-3.5 shrink-0" /> : null}
              </span>
              {option.badge || option.description ? (
                <span className={cn('truncate text-2xs', option.badge ? 'font-medium text-accent' : chosen ? 'text-selected-ink' : 'text-ink-soft')}>
                  {option.badge ?? option.description}
                </span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
  return (
    <div ref={root} role="radiogroup" aria-label={label} onKeyDown={radioArrows} className="flex min-w-0 flex-col gap-2">
      {groups
        ? groups.map((group) => (
          <div key={group.label} className="flex min-w-0 flex-col">
            <span className="text-xs font-medium text-ink-mute">{group.label}</span>
            {row(group.options)}
          </div>
        ))
        : row(options ?? [])}
    </div>
  )
}

/** One step of a page that is used in order: its number, what to do, one line about it, and what it holds. */
export function Step({ n, title, hint, end, children }: { n: number; title: string; hint?: React.ReactNode; end?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-selected text-xs font-semibold text-selected-ink tabular-nums">{n}</span>
            <Heading level={2} size="small">{title}</Heading>
          </span>
          {hint ? <span className="min-w-0 basis-full text-sm text-ink-soft @3xl/showcase:basis-auto">{hint}</span> : null}
        </div>
        {end}
      </div>
      {children}
    </section>
  )
}
