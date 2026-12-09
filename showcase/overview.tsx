// Calm, single-viewport ADHD-first front door (Overview) and group-filtered chapter indexes (ChapterIndex, CatalogGroups).
// Overview offers strictly one primary action (R3), optional resume links, and three focused entry cards without
// duplicating the sidebar or Look controls.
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
import {
  ADHD_FLOWS,
  DEMO_GROUPS,
  PROTOTYPES,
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
      gap="sm"
      href={href}
      onClick={onClick}
      title={
        <span className="inline-flex items-center gap-2">
          <Icon name={icon} className="size-4 shrink-0 text-accent" />
          <span>{title}</span>
        </span>
      }
      end={<span className="text-2xs font-medium text-ink-mute tabular-nums">{meta}</span>}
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
        <header className="flex max-w-2xl flex-col gap-5">
          <Column gap="sm">
            <Heading id="showcase-title" tabIndex={-1} size="page">Build with Sigrid</Heading>
            <p className="max-w-prose text-base leading-7 text-ink-soft">
              An ADHD-first React UI system: neutral surfaces, one guiding accent, verified OKLCH contrast, and controls that keep their place.
            </p>
          </Column>
          <Cluster gap="sm" wrap>
            <Button onClick={() => go('tutorial')}>
              <Icon name="lightbulb" />
              {tutorialCta}
            </Button>
            <Button variant="outline" onClick={() => go('components')}>
              <Icon name="layers" />
              Browse components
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

        {/* Three focused starting tracks — each whole card opens one track, zero sidebar pill clutter. */}
        <Column as="section" aria-labelledby="overview-tracks-title" gap="md">
          <Heading level={2} size="label" id="overview-tracks-title">
            Choose a guided track
          </Heading>
          <Grid min="sm" gap="md">
            <TrackCard
              icon="lightbulb"
              title="Guided tour"
              meta={`${TUTORIAL_CHAPTERS.length} steps`}
              description="Learn color, elevation, type, motion, undo, and shell — one clear step per screen."
              view="tutorial"
            />
            <TrackCard
              icon="focus"
              title="ADHD in practice"
              meta={`${ADHD_FLOWS.length} flows`}
              description="Try interactive UI patterns for working memory, capture-first, sensory load, and focus."
              view="adhd-flows"
            />
            <TrackCard
              icon="device"
              title="App prototypes"
              meta={`${PROTOTYPES.length} apps`}
              description="Inspect complete desktop and phone apps built strictly with Sigrid components."
              view="prototypes"
            />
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
  const needle = query.trim().toLowerCase()
  const allGroups = DEMO_GROUPS[view] ?? []
  const scopedGroups = !needle && groupFilter !== 'all'
    ? allGroups.filter((group) => group.label === groupFilter)
    : allGroups

  const groups = scopedGroups
    .map((group) => ({
      ...group,
      items: needle
        ? group.items.filter((item) =>
            `${item.title} ${item.description} ${item.id} ${item.keywords ?? ''}`.toLowerCase().includes(needle),
          )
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
        total > 4 ? (
          <SearchField
            value={query}
            onValueChange={setQuery}
            aria-label={`Filter ${chapter.label}`}
            placeholder={`Filter ${chapter.label.toLowerCase()}…`}
            className="w-full sm:w-64"
          />
        ) : undefined
      }
    >
      <Column gap="xl">
        {groups.length > 1 && !trimmed ? (
          <ToggleGroup
            aria-label={`Filter ${chapter.label} by group`}
            value={activeGroup}
            onValueChange={(value) => value && setActiveGroup(value)}
            animated={animated}
            className="flex-wrap"
          >
            <ToggleGroupItem value="all">All ({total})</ToggleGroupItem>
            {groups.map((group) => (
              <ToggleGroupItem key={group.label} value={group.label}>
                {group.label} ({group.items.length})
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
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
