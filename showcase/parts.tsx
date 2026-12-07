// The showcase's layout parts, shared by the guide pages (guide.tsx) and the component gallery (main.tsx): the page
// header, the section and its rows, and how a page asks the frame to show another view.
import * as React from 'react'
import { ArrowLeft, ArrowRight } from '../src/internal/SigridIcons'
import { Button, Card, Cluster, Column, Heading, Icon, ScrollArea, Text, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, type IconName } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { cn } from '../src/lib/utils'
import { destination, type Destination, type ViewTarget } from './catalog'

/** A word of code in a sentence. */
export const Code = ({ children }: { children: React.ReactNode }) => <code className="font-mono text-xs text-ink">{children}</code>

/** Takes the page to a view, and optionally to one of its sections. The frame provides it. */
export const Go = React.createContext<(view: ViewTarget, id?: string) => void>(() => {})

/** The current link query, supplied by the shell before its URL update has committed. */
export const LookSearch = React.createContext<string | undefined>(undefined)

export function showcaseHref({ view, id }: Destination, lookSearch = location.search) {
  const search = new URLSearchParams(lookSearch)
  search.set('view', view)
  search.delete('open')
  return `?${search.toString()}${id ? `#${encodeURIComponent(id)}` : ''}`
}

/** Real links preserve the chosen look and support browser Back and opening in another tab. */
export function useShowcaseLinks() {
  const go = React.useContext(Go)
  const lookSearch = React.useContext(LookSearch)
  return (view: ViewTarget, id?: string) => ({
    href: showcaseHref(destination(view, id), lookSearch),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      go(view, id)
    },
  })
}

/** An in-page link to a section of another view: a real link, so it also opens in a new tab with the look as it is. */
export function See({ view, id, back = false, children }: { view: ViewTarget; id?: string; back?: boolean; children: React.ReactNode }) {
  const link = useShowcaseLinks()
  return (
    <Button variant="link" size="xs" asChild className="-ms-(--pad-xs) h-auto min-h-(--control-xs) max-w-full whitespace-normal text-start">
      <a {...link(view, id)}>
        {back ? <ArrowLeft aria-hidden="true" className="rtl:rotate-180" /> : null}
        {children}
        {back ? null : <ArrowRight aria-hidden="true" className="rtl:rotate-180" />}
      </a>
    </Button>
  )
}

/** A short introduction for examples whose usage notes include formatted code or links. */
const DETAIL_SUMMARIES: Record<string, string> = {
  table: 'Read and compare records in a table.',
  'data-table': 'Sort the file list by a column or select a row.',
  'virtual-list': 'Scroll through a large collection of messages.',
  reorder: 'Move items into the order you want.',
  kanban: 'Move cards with their menu, or drag them on a wide screen.',
  schedule: 'Browse Month, Week, Day, Agenda and Timeline views with single-day and multi-day events.',
  'rich-text': 'Write and format a message in the editor.',
  graph: 'Explore a graph and edit its connections.',
  layout: 'Arrange content in a page, a row or a grid.',
  terminal: 'Type a command in the live terminal.',
  code: 'Switch files and edit their source.',
  workspace: 'Work with documents and their contextual commands.',
  voice: 'Play a recording, follow its transcript, and dictate.',
}

/** The active detail supplies its header actions and settings to its own section. */
export const SectionTools = React.createContext<{ id: string; content: React.ReactNode; href: string; chapter: React.ReactNode } | null>(null)

const CompactSettings = React.createContext(false)

// Matches Tailwind's `@4xl/showcase` container breakpoint (56rem): below it the preview stays wide and settings open in a sheet.
const WIDE_SETTINGS_REM = 56

function SettingsRail({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLElement>(null)
  const [compact, setCompact] = React.useState(false)
  React.useLayoutEffect(() => {
    const container = ref.current?.parentElement
    if (!container || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const width = container.clientWidth
      if (width <= 0) return
      const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      setCompact(width < WIDE_SETTINGS_REM * rootFont)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])
  return (
    <aside
      ref={ref}
      aria-label="Example settings"
      className={cn(
        'max-w-full self-start',
        compact
          ? 'w-fit @md/showcase:sticky @md/showcase:top-3'
          : 'w-full @4xl/showcase:w-92 @5xl/showcase:w-96',
      )}
    >
      <CompactSettings.Provider value={compact}>
        {compact ? (
          <Card pad="xs" gap="xs">
            <div className="flex flex-wrap items-center gap-1 @md/showcase:flex-col @md/showcase:items-stretch">
              {children}
            </div>
          </Card>
        ) : (
          <Card gap="sm" pad="lg">{children}</Card>
        )}
      </CompactSettings.Provider>
    </aside>
  )
}

/** A named panel in the settings column. On a narrow canvas its trigger opens a full-width sheet. */
export function DemoSettingsSection({ title, summary, children }: { title: string; summary?: string; children: React.ReactNode }) {
  const compact = React.useContext(CompactSettings)
  const [open, setOpen] = React.useState(false)
  return compact ? (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="ghost" aria-label={`${title} settings`} className="@md/showcase:w-full">{title}</Button>
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader><SheetTitle>{title} settings</SheetTitle></SheetHeader>
        <Column pad="lg" width="prose">{children}</Column>
      </SheetContent>
    </Sheet>
  ) : (
    <section aria-label={title} className="min-w-0 py-1">
      <Disclosure label={`${title} settings`} summary={summary} open={open} onOpenChange={setOpen}>
        {open && <div className="min-w-0 pt-1">{children}</div>}
      </Disclosure>
    </section>
  )
}

/** The head of a view: its name and an optional sentence explaining its purpose. */
export function Page({ title, lead, children }: { title: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-showcase-page={title.toLowerCase()}>
      <header className="py-8">
        <Heading id="showcase-title" tabIndex={-1} size="page">{title}</Heading>
        {lead != null && <p className="mt-3 max-w-prose text-base text-ink-soft">{lead}</p>}
      </header>
      {children}
    </div>
  )
}

/** A note written as plain text names a prop or a value between backticks: each is drawn as code, without the marks. */
const coded = (text: string): React.ReactNode => text.split(/(`[^`\n]+`)/).map((piece, at) => (
  at % 2 === 1 ? <Code key={at}>{piece.slice(1, -1)}</Code> : piece
))

/**
 * One section of a view. The index at the side is read from these (`data-showcase`, and `data-icon` for the row's icon),
 * so it cannot fall behind the page. A section with an `icon` shows it before the title (R6).
 */
export function Section({ id, title, note, icon, example, unframed, children }: {
  id: string
  title: string
  note?: React.ReactNode
  icon?: IconName
  example?: React.ReactNode
  /** Places an example with its own surfaces directly on the page. */
  unframed?: boolean
  children?: React.ReactNode
}) {
  const detail = React.useContext(SectionTools)
  const isDetail = detail?.id === id
  const noteBody = typeof note === 'string' ? coded(note) : note
  const summary = DETAIL_SUMMARIES[id]
  const firstSentence = typeof note === 'string' && note.length > 200 ? note.match(/^(.+?[.!?])\s+([\s\S]+)$/) : null
  const lead = isDetail ? summary ?? (firstSentence ? coded(firstSentence[1]!) : noteBody) : noteBody
  const usage = isDetail && (summary ? noteBody : firstSentence ? coded(firstSentence[2]!) : null)
  const samples = React.Children.toArray(children)
  const preview = example ?? samples[0]
  const variants = example ? samples : samples.slice(1)
  return (
    <section id={id} data-showcase={id} data-primary-free="" data-icon={icon} aria-labelledby={`${id}-title`}
      className={isDetail ? 'min-w-0 space-y-8 py-5' : 'scroll-mt-4 border-t border-line py-12'}>
      <header className={isDetail ? 'space-y-4' : undefined}>
        {isDetail && <Cluster justify="between">
          <nav aria-label="Chapter">{detail.chapter}</nav>
          <CopyButton size="sm" label="Copy link" value={detail.href} showLabel />
        </Cluster>}
        <Column gap="sm">
          <Heading id={`${id}-title`} tabIndex={-1} size={isDetail ? 'page' : 'section'} icon={icon && <Icon name={icon} />}>{title}</Heading>
          {lead && <div className={cn('max-w-prose', isDetail && 'text-base')}><Text as="div" variant="muted">{lead}</Text></div>}
        </Column>
      </header>
      {isDetail ? (
        <div className={cn("grid min-w-0 items-start gap-4", detail.content && "@md/showcase:grid-cols-[minmax(0,1fr)_auto]")}>
          <div className="min-w-0">
            <Column gap="lg">
              {unframed ? (
                <section aria-label="Live preview" data-showcase-example={id} className={cn('min-w-0 p-2', example && 'max-w-prose')}>
                  {preview}
                </section>
              ) : (
                <Card data-showcase-example={id} pad={example ? 'xl' : 'sm'} gap="lg">
                  {example
                    ? <section aria-label="Live preview" className="w-full max-w-prose"><Column gap="lg">{preview}</Column></section>
                    // Keep half the card inset inside the scrollable region so focus indicators can paint there.
                    : <ScrollArea aria-label="Live preview" pad="sm">{preview}</ScrollArea>}
                </Card>
              )}
              {variants.length > 0 && <Disclosure label={example ? 'States and variants' : 'More examples'} defaultOpen={Boolean(new URLSearchParams(location.search).get('open'))}>
                <Column gap="xl">{variants}</Column>
              </Disclosure>}
              {usage && <Disclosure label="Usage notes"><div className="max-w-prose"><Text as="div" variant="soft">{usage}</Text></div></Disclosure>}
            </Column>
          </div>
          {detail.content && <SettingsRail>{detail.content}</SettingsRail>}
        </div>
      ) : <div className="mt-6"><Column gap="xl">{example}{children}</Column></div>}
    </section>
  )
}

export function Row({ label, align = 'start', children }: { label: string; align?: 'start' | 'end'; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="min-w-0 text-xs font-medium text-ink-mute first-letter:uppercase">{label}</div>
      <div className={cn("flex min-w-0 flex-wrap gap-x-6 gap-y-4 [&>*]:max-w-full", align === 'end' ? 'items-end' : 'items-start')}>{children}</div>
    </div>
  )
}

export function Cell({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div data-cell={label} className={cn("flex max-w-full min-w-0 flex-col items-start gap-2 [&>*]:max-w-full", className)}>
      {children}
      <span className="text-2xs text-ink-mute">{label}</span>
    </div>
  )
}
