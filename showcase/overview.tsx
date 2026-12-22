// The front door (Overview) and the group-filtered chapter indexes (ChapterIndex, CatalogGroups).
// Overview shows instead of describing: one solid action (R3), a working app whose theme changes in place, then one live
// sample for each level of parts and each engine. Every tile is a single link, never a cluster of the sidebar's places.
import * as React from 'react'
import { hueScale, type ThemeScheme } from '../src/index'
import {
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Text,
  type IconName,
} from '../src/primitives'
import { ChipStrip, Empty, ItemList, ItemRow, PreviewCard, SearchField } from '../src/components'
import { NARROW, useMedia } from '../src/internal/media'
import { searchMatcher } from '../bin/discovery.mjs'
import { discovery } from './discovery'
import {
  ADHD_FLOWS,
  BASE_ENGINES_CHAPTERS,
  DEMO_GROUPS,
  THEME_CHAPTERS,
  TUTORIAL_CHAPTERS,
  VIEWS,
  demoCount,
  type DemoId,
  type TutorialLessonId,
  type ViewId,
} from './catalog'
import { Go, Page, useShowcaseLinks } from './parts'
import { assemblyPreviews } from './previews/assemblies'
import { componentPreviews } from './previews/components'
import { foundationPreviews } from './previews/foundations'
import { layoutPreviews } from './previews/layouts'
import { primitivePreviews } from './previews/primitives'
import { ThemeTryout } from './theme-tryout'

const previews = {
  ...primitivePreviews,
  ...componentPreviews,
  ...assemblyPreviews,
  ...layoutPreviews,
  ...foundationPreviews,
} satisfies Record<DemoId, React.ReactNode>

export type RecentVisit = {
  view: ViewId
  id: string
  label: string
  icon: IconName
}

/** The twelve steps of a colour, in the scheme of the page. */
function ScaleSample({ scheme }: { scheme: ThemeScheme }) {
  return (
    <div className="flex h-16 w-full overflow-hidden rounded-md">
      {hueScale('blue', 'vivid', scheme).steps.map((color, index) => <span key={index} className="flex-1 bg-(--sw)" style={{ '--sw': color } as React.CSSProperties} />)}
    </div>
  )
}

type EngineId = (typeof BASE_ENGINES_CHAPTERS)[number]['id']

/** What the other engines do, shown: an easing curve, a sound, a face and a few icons. */
const SOUND_BARS = [20, 45, 80, 100, 65, 90, 50, 30, 60, 35, 15] as const
const SAMPLE_ICONS: readonly IconName[] = ['home', 'search', 'date', 'mail', 'pin', 'image', 'notebook', 'stats']

const engineSamples = {
  motion: (
    <svg viewBox="0 0 96 64" className="h-16 w-24 overflow-visible" fill="none">
      <path d="M0 63.5h96" className="stroke-line" />
      <path d="M0 63C24 63 28 2 95 2" className="stroke-ink" strokeWidth="2" strokeLinecap="round" />
      <circle cx="95" cy="2" r="4" className="fill-primary" />
    </svg>
  ),
  sound: (
    <div className="flex h-16 items-center gap-1">
      {SOUND_BARS.map((height, index) => <span key={index} className="w-1 rounded-full bg-ink-mute" style={{ height: `${height}%` }} />)}
    </div>
  ),
  typography: <span className="font-heading text-5xl font-semibold tracking-tight text-ink">Aa</span>,
  icons: (
    <div className="grid grid-cols-4 gap-4 text-ink-soft">
      {SAMPLE_ICONS.map((name) => <Icon key={name} name={name} className="size-5" />)}
    </div>
  ),
} satisfies Record<Exclude<EngineId, 'foundations'>, React.ReactNode>

/** One finished example for each level, from a single control to a whole frame. */
const LEVELS = [
  { id: 'primitives', preview: <Column gap="lg" align="center">{previews.button}{previews.switch}</Column>, note: 'single controls' },
  { id: 'components', preview: previews.date, note: 'parts for one need' },
  { id: 'assemblies', preview: previews['agent-steering'], note: 'complete tasks' },
  { id: 'layouts', preview: previews.places, note: 'frames and menus' },
] as const satisfies readonly { id: ViewId; preview: React.ReactNode; note: string }[]

const ENGINE_NOTES = {
  foundations: 'Palettes from one seed',
  motion: 'Springs, pace, presets',
  sound: 'Seven sound packs',
  typography: 'Six type scales',
  icons: '15 official packs',
} satisfies Record<EngineId, string>

const label = (id: ViewId) => VIEWS.find((entry) => entry.id === id)!.label

function OverviewSection({ id, title, lead, children }: { id: string; title: string; lead: string; children: React.ReactNode }) {
  return (
    <Column as="section" aria-labelledby={id} gap="lg">
      <Column gap="xs">
        <Heading level={2} size="section" id={id}>{title}</Heading>
        <Text variant="soft">{lead}</Text>
      </Column>
      {children}
    </Column>
  )
}

export function Overview({
  completedLessons,
  recentVisits,
  onClearRecent,
  scheme,
  onScheme,
  animated,
}: {
  completedLessons: readonly TutorialLessonId[]
  recentVisits: readonly RecentVisit[]
  onClearRecent: () => void
  scheme: ThemeScheme
  onScheme: (scheme: ThemeScheme) => void
  animated: boolean
}) {
  const go = React.useContext(Go)
  const link = useShowcaseLinks()

  const totalSteps = TUTORIAL_CHAPTERS.length
  const started = completedLessons.length > 0 && completedLessons.length < totalSteps
  const tutorialCta = started
    ? `Continue guided tour (${completedLessons.length}/${totalSteps})`
    : completedLessons.length >= totalSteps
      ? 'Review guided tour'
      : 'Start guided tour'
  const reading = [
    { id: 'guidelines', note: 'What holds in every theme' },
    { id: 'adhd-flows', note: `${ADHD_FLOWS.length} situations, before and after` },
    { id: 'ux-flows', note: 'Onboarding, surveys and tasks to try' },
    { id: 'agents', note: 'Set up Claude Code, Codex or Cursor' },
  ] as const satisfies readonly { id: ViewId; note: string }[]

  return (
    <div data-showcase-page="overview" className="pt-8 pb-6">
      <Column gap="3xl">
        <Column gap="xl">
          {/* One solid action (R3). The app under it is the second thing to do. */}
          <header className="flex flex-col gap-4 @xl/showcase:flex-row @xl/showcase:items-center @xl/showcase:justify-between">
            <Column gap="xs">
              <Heading id="showcase-title" tabIndex={-1} size="display">Build with Sigrid</Heading>
              <p className="max-w-prose text-base leading-7 text-ink-soft">
                One set of React parts, {THEME_CHAPTERS.length} complete looks. Choose a theme and use the app below.
              </p>
            </Column>
            <Button onClick={() => go('tutorial')}>
              <Icon name="lightbulb" />
              {tutorialCta}
            </Button>
          </header>

          {recentVisits.length > 0 ? (
            <Cluster gap="xs" wrap>
              <Text variant="note">Resume</Text>
              {recentVisits.slice(0, 3).map((visit) => (
                <Button key={`${visit.view}:${visit.id}`} size="xs" variant="ghost" asChild>
                  <a {...link(visit.view, visit.id || undefined)}>
                    <Icon name={visit.icon} />
                    {visit.label}
                  </a>
                </Button>
              ))}
              <Button size="xs" variant="ghost" onClick={onClearRecent}>Clear</Button>
            </Cluster>
          ) : null}

          <ThemeTryout scheme={scheme} animated={animated} onScheme={onScheme} />
        </Column>

        <OverviewSection id="overview-parts-title" title="Parts" lead="Start from the largest part that does the job, then go down a level.">
          <div className="grid gap-4 @lg/showcase:grid-cols-2 @5xl/showcase:grid-cols-4">
            {LEVELS.map(({ id, preview, note }) => (
              <PreviewCard
                key={id}
                title={label(id)}
                description={`${demoCount(id)} ${note}`}
                preview={preview}
                {...link(id)}
              />
            ))}
          </div>
        </OverviewSection>

        <OverviewSection id="overview-engines-title" title="Look and feel" lead="Five engines give every part the same colour, movement, sound, type and icons.">
          <div className="grid grid-cols-2 gap-4 *:last:col-span-2 @3xl/showcase:grid-cols-3 @5xl/showcase:grid-cols-5 @5xl/showcase:*:last:col-span-1">
            {BASE_ENGINES_CHAPTERS.map(({ id, label: title }) => (
              <PreviewCard key={id} title={title} description={ENGINE_NOTES[id]} preview={id === 'foundations' ? <ScaleSample scheme={scheme} /> : engineSamples[id]} {...link(id)} />
            ))}
          </div>
        </OverviewSection>

        <OverviewSection id="overview-reading-title" title="Rules and guides" lead="How to decide, with examples you can try.">
          <Card pad="xs">
            <ItemList aria-label="Rules and guides" divided animated={animated}>
              {reading.map(({ id, note }) => (
                <ItemRow
                  key={id}
                  title={label(id)}
                  description={note}
                  leading={<Icon name={VIEWS.find((entry) => entry.id === id)!.icon} />}
                  end={<Icon name="chevron" className="text-ink-mute rtl:rotate-180" />}
                  {...link(id)}
                />
              ))}
            </ItemList>
          </Card>
        </OverviewSection>
      </Column>
    </div>
  )
}

export function CatalogGroups({
  view,
  query = '',
  groupFilter = 'all',
  onClear,
}: {
  view: ViewId
  query?: string
  groupFilter?: string
  onClear?: () => void
}) {
  const link = useShowcaseLinks()
  const needle = query.trim()
  const matches = searchMatcher(needle)
  const allGroups = DEMO_GROUPS[view] ?? []
  const scopedGroups = !needle && groupFilter !== 'all'
    ? allGroups.filter((group) => group.label === groupFilter)
    : allGroups

  const groups = scopedGroups
    .map((group) => ({
      ...group,
      items: needle
        ? group.items.filter(item => matches(discovery().byId.get(item.id)!.text))
        : group.items,
    }))
    .filter((group) => group.items.length > 0)

  if (needle && groups.length === 0) {
    return (
      <Empty
        icon={<Icon name="search" />}
        title="No matching components"
        description={`Nothing in this chapter matches “${query}”. Clear the filter or press Ctrl K to search everywhere.`}
        action={
          onClear ? (
            <Button variant="outline" size="sm" onClick={onClear}>
              Clear filter
            </Button>
          ) : undefined
        }
      />
    )
  }

  return (
    <Column gap="2xl">
      {groups.map(({ label, icon, items }) => (
        <Column as="section" key={label} aria-label={label} gap="md">
          <Cluster gap="sm" align="center">
            <Heading level={view === 'layouts' ? 3 : 2} size="card" icon={<Icon name={icon} />}>{label}</Heading>
            <Count value={items.length} />
          </Cluster>
          <Grid as="ul" min="md" stretch={false} gap="lg" aria-label={label}>
            {items.map(({ id, title, description }) => (
              <PreviewCard
                as="li"
                key={id}
                title={title}
                // The same room for every description and every preview, so the tiles of a row line up. A taller sample fades out.
                description={<span className="block @lg/showcase:min-h-[2lh]">{description}</span>}
                preview={<div className="grid h-46 w-full place-items-center-safe p-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_calc(100%-1rem),transparent)]">{previews[id]}</div>}
                linkId={`catalog-link-${id}`}
                previewId={id}
                {...link(view, id)}
              />
            ))}
          </Grid>
        </Column>
      ))}
    </Column>
  )
}

export function ChapterIndex({ view, animated = false }: { view: ViewId; animated?: boolean }) {
  const chapter = VIEWS.find((entry) => entry.id === view)
  const [query, setQuery] = React.useState('')
  const [activeGroup, setActiveGroup] = React.useState('all')
  const narrow = useMedia(NARROW)

  React.useEffect(() => {
    setQuery('')
    setActiveGroup('all')
  }, [view])

  if (!chapter) return null
  const groups = DEMO_GROUPS[view] ?? []
  const total = demoCount(view)
  const trimmed = query.trim()

  return (
    <Page
      title={chapter.label}
      lead={chapter.description}
      actions={
        total > 8 ? (
          <SearchField
            value={query}
            onValueChange={setQuery}
            aria-label={`Filter ${chapter.label}`}
            placeholder="Name, pattern, flow or app…"
            className="w-full sm:w-64"
          />
        ) : undefined
      }
    >
      <Column gap="xl">
        {groups.length > 1 && !trimmed ? (
          <ChipStrip
            aria-label={`Filter ${chapter.label} by group`}
            surface="sheet"
            wrap={!narrow}
            className={narrow ? '-mx-1' : undefined}
            items={[{ value: 'all', label: 'All' }, ...groups.map((group) => ({ value: group.label, label: group.label }))]
              .map((item) => ({ ...item, pressed: item.value === activeGroup }))}
            onToggle={setActiveGroup}
            animated={animated}
          />
        ) : null}

        <CatalogGroups
          view={view}
          query={query}
          groupFilter={activeGroup}
          onClear={() => setQuery('')}
        />
      </Column>
    </Page>
  )
}
