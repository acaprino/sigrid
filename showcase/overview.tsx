// Calm, single-viewport ADHD-first front door (Overview) and group-filtered chapter indexes (ChapterIndex, CatalogGroups).
// Overview explains the two-tier architecture (Tier 1 · Base vs Tier 2 · Directions) with strictly one primary action (R3)
// and zero duplicate sidebar pill clusters.
import * as React from 'react'
import {
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Separator,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import { Empty, PreviewCard, SearchField } from '../src/components'
import { searchMatcher } from '../bin/discovery.mjs'
import { discovery } from './discovery'
import {
  ADHD_FLOWS,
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

function TrackCard({
  icon,
  title,
  meta,
  description,
  view,
}: {
  icon: IconName
  title: string
  meta: string
  description: string
  view: ViewId
}) {
  const link = useShowcaseLinks()
  const { href, onClick } = link(view)
  return (
    <Card
      as="article"
      pad="lg"
      gap="xs"
      href={href}
      onClick={onClick}
      title={
        <span className="inline-flex min-w-0 items-center gap-2">
          <Icon name={icon} className="size-4 shrink-0 text-accent" />
          <span className="truncate">{title}</span>
        </span>
      }
      description={meta}
    >
      <Text as="p" variant="soft">{description}</Text>
    </Card>
  )
}

export function Overview({
  completedLessons,
  recentVisits,
  onClearRecent,
}: {
  completedLessons: readonly TutorialLessonId[]
  recentVisits: readonly RecentVisit[]
  onClearRecent: () => void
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

  return (
    <div className="py-8">
      <Column gap="2xl">
        {/* One clear protagonist and ONE solid primary action (R3). */}
        <header className="flex max-w-2xl flex-col gap-6">
          <Column gap="sm">
            <Heading id="showcase-title" tabIndex={-1} size="page">Build with Sigrid</Heading>
            <p className="max-w-prose text-base leading-7 text-ink-soft">
              Explore Sigrid’s ADHD-first rules, four levels of components, shared frames and five engines. Try {THEME_CHAPTERS.length} themes in working apps, including Faro’s lighting controls in Lume and Distinta’s invoice register in Velina.
            </p>
          </Column>
          <Cluster gap="sm" wrap>
            <Button onClick={() => go('tutorial')}>
              <Icon name="lightbulb" />
              {tutorialCta}
            </Button>
            <Button variant="outline" onClick={() => go('components')}>
              <Icon name="layers" />
              Browse parts
            </Button>
            <Button variant="outline" onClick={() => go('theme-dreamdiver')}>
              <Icon name="colors" />
              Explore themes
            </Button>
          </Cluster>

          {recentVisits.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Text variant="note">Resume:</Text>
              <Cluster gap="xs" wrap>
                {recentVisits.slice(0, 3).map((visit) => (
                  <Button key={`${visit.view}:${visit.id}`} size="xs" variant="outline" asChild>
                    <a {...link(visit.view, visit.id || undefined)}>
                      <Icon name={visit.icon} />
                      {visit.label}
                    </a>
                  </Button>
                ))}
              </Cluster>
              <Button size="xs" variant="ghost" onClick={onClearRecent}>
                Clear
              </Button>
            </div>
          ) : null}
        </header>

        <Separator decorative />

        {/* Tier 1 · Base — three focused starting tracks without showing whole apps. */}
        <Column as="section" aria-labelledby="overview-base-title" gap="md">
          <Heading level={2} size="label" id="overview-base-title">
            Tier 1 · Base (Rules, Parts &amp; Engines)
          </Heading>
          <Grid min="sm" gap="md">
            <TrackCard
              icon="tasks"
              title="Rules &amp; ADHD flows"
              meta={`R1–R15 · ${ADHD_FLOWS.length} flows`}
              description="Invariants that never change across themes: one action, monotonic depth, still frames, and shame-free focus."
              view="adhd-flows"
            />
            <TrackCard
              icon="layers"
              title="Parts catalog"
              meta="4 levels"
              description="Primitives, Components, Assemblies, and Layouts — each shown once and re-styled live by the top theme picker."
              view="components"
            />
            <TrackCard
              icon="sliders"
              title="Interactive engines"
              meta="5 engines"
              description="Color & Palettes (OKLCH + APCA), Motion, Sound, Typography, and 15 official Icon packs ready to operate."
              view="foundations"
            />
          </Grid>
        </Column>

        {/* Tier 2 · Themes — generic complete themes, each with an interactive example app. */}
        <Column as="section" aria-labelledby="overview-themes-title" gap="md">
          <Heading level={2} size="label" id="overview-themes-title">
            Tier 2 · Themes ({THEME_CHAPTERS.length} generic themes &amp; example apps)
          </Heading>
          <Grid min="md" gap="md">
            {THEME_CHAPTERS.map((entry) => (
              <TrackCard
                key={entry.id}
                icon={entry.icon}
                title={entry.label}
                meta={entry.appName}
                description={entry.description}
                view={entry.id}
              />
            ))}
          </Grid>
        </Column>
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
                description={description}
                preview={previews[id]}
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
          <div className="max-w-full overflow-x-auto pb-1 [scrollbar-width:none]">
            <ToggleGroup
              aria-label={`Filter ${chapter.label} by group`}
              value={activeGroup}
              onValueChange={(value) => value && setActiveGroup(value)}
              animated={animated}
              className="w-max"
            >
              <ToggleGroupItem value="all">All ({total})</ToggleGroupItem>
              {groups.map((group) => (
                <ToggleGroupItem key={group.label} value={group.label}>
                  {group.label} ({group.items.length})
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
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
