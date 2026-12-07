// ADHD-first showcase front door (Overview) and group-filtered chapter indexes (ChapterIndex, CatalogGroups).
// Keeps Overview to three calm beats (hero + continuity, focused brand-colour preview, three goal paths) with zero
// sidebar duplication, strictly one solid primary action (R3), and strict monotonic elevation (R4).
import * as React from 'react'
import { type ColorHarmony } from '../src/index'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Grid,
  Heading,
  Icon,
  Progress,
  Separator,
  Spacer,
  Split,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import { Empty, PreviewCard, SearchField, Swatches } from '../src/components'
import {
  DEMO_GROUPS,
  TUTORIAL_CHAPTERS,
  VIEWS,
  demoCount,
  type DemoId,
  type TutorialLessonId,
  type ViewId,
} from './catalog'
import { SEEDS } from './look-state'
import { Go, Page, See, useShowcaseLinks } from './parts'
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

const HARMONY_LABEL: Record<ColorHarmony, string> = {
  monochromatic: 'Monochrome',
  complementary: 'Complementary',
  analogous: 'Analogous',
  tetradic: 'Tetradic',
}

function GoalCard({
  icon,
  title,
  description,
  links,
}: {
  icon: IconName
  title: string
  description: string
  links: readonly { label: string; view: ViewId; id?: string }[]
}) {
  const link = useShowcaseLinks()
  return (
    <Card pad="lg" gap="md">
      <Column gap="xs">
        <Cluster gap="xs" wrap={false}>
          <Icon name={icon} className="shrink-0 text-accent" />
          <Heading level={3} size="small">{title}</Heading>
        </Cluster>
        <Text as="p" variant="soft">{description}</Text>
      </Column>
      <Spacer />
      <Cluster gap="xs" wrap>
        {links.map((item) => (
          <Button key={`${item.view}:${item.id ?? ''}`} size="xs" variant="outline" asChild>
            <a {...link(item.view, item.id)}>{item.label}</a>
          </Button>
        ))}
      </Cluster>
    </Card>
  )
}

export function Overview({
  completedLessons,
  recentVisits,
  onClearRecent,
  color,
  harmony,
  onPickSeed,
  onOpenLook,
  animated,
}: {
  completedLessons: readonly TutorialLessonId[]
  recentVisits: readonly RecentVisit[]
  onClearRecent: () => void
  color: string
  harmony: ColorHarmony
  onPickSeed: (hex: string) => void
  onOpenLook: () => void
  animated: boolean
}) {
  const go = React.useContext(Go)
  const link = useShowcaseLinks()
  const [sampleDone, setSampleDone] = React.useState(true)

  const started = completedLessons.length > 0 && completedLessons.length < TUTORIAL_CHAPTERS.length
  const tutorialCta = started
    ? `Continue tutorial (${completedLessons.length}/${TUTORIAL_CHAPTERS.length})`
    : completedLessons.length === TUTORIAL_CHAPTERS.length
      ? 'Review 6-step tutorial'
      : 'Start 6-step tutorial'

  return (
    <div className="py-7">
      <Column gap="2xl">
        {/* Beat 1: One protagonist + ONE solid primary action (R3) + optional continuity strip. */}
        <header className="flex flex-col gap-5">
          <Column gap="sm">
            <Heading id="showcase-title" tabIndex={-1} size="page">Build with Sigrid</Heading>
            <p className="max-w-prose text-base leading-6 text-ink-soft">
              An ADHD-first React UI system: calm neutral surfaces, one guiding accent, verified OKLCH contrast, and controls that keep their place.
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
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Text variant="note">Where you left off:</Text>
              <Cluster gap="xs" wrap>
                {recentVisits.slice(0, 3).map((visit) => (
                  <Button key={`${visit.view}:${visit.id}`} size="xs" variant="secondary" asChild>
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

        {/* Beat 2: One clean live brand-colour preview — zero duplicate Look controls, zero second solid button (R3/R4). */}
        <Card pad="lg" gap="md">
          <Cluster justify="between" gap="md" wrap align="center">
            <Column gap="xs">
              <Heading level={2} size="card">Try a brand colour</Heading>
              <Text variant="muted">
                Pick one seed colour — the entire showcase recalculates in OKLCH ({HARMONY_LABEL[harmony]} harmony).
              </Text>
            </Column>
            <Cluster gap="sm" wrap align="center">
              <Swatches
                colors={SEEDS}
                value={color.toLowerCase()}
                onChange={onPickSeed}
                label="Brand seed colour"
              />
              <Button size="sm" variant="outline" onClick={onOpenLook}>
                <Icon name="sliders" />
                More in Look
              </Button>
            </Cluster>
          </Cluster>

          <Separator decorative />

          <Column gap="sm">
            <Split>
              <Checkbox
                label="One accent leads attention (R2)"
                checked={sampleDone}
                onCheckedChange={(checked) => setSampleDone(checked === true)}
                animated={animated}
              />
              <Cluster gap="xs" wrap>
                <Badge tone="spot">Today</Badge>
                <Badge tone="success">Contrast 4.5:1+</Badge>
              </Cluster>
            </Split>
            <Progress
              aria-label="Sample contrast progress"
              value={sampleDone ? 75 : 35}
              valueText={sampleDone ? '75% complete' : '35% complete'}
              showValue
            />
            <Cluster gap="md" wrap>
              <See view="foundations" id="colors-generator">Colors generator</See>
              <See view="foundations" id="theme-gallery">Theme gallery</See>
            </Cluster>
          </Column>
        </Card>

        {/* Beat 3: Three balanced starting paths — replaces 17 cards that used to duplicate the sidebar. */}
        <Column as="section" aria-labelledby="overview-paths-title" gap="md">
          <Column gap="xs">
            <Heading level={2} size="section" id="overview-paths-title" icon={<Icon name="focus" />}>
              Start by goal
            </Heading>
            <Text variant="muted">Pick one track now, or press Ctrl K (or /) to jump straight to any component or rule.</Text>
          </Column>
          <Grid min="sm" gap="md">
            <GoalCard
              icon="lightbulb"
              title="Learn how it works"
              description="Walk the 6-step system tutorial or test five interactive ADHD UX flow mockups."
              links={[
                { label: 'Tutorial (6)', view: 'tutorial' },
                { label: 'ADHD in practice (5)', view: 'adhd-flows' },
                { label: 'Design principles', view: 'philosophy' },
              ]}
            />
            <GoalCard
              icon="layers"
              title="Pick building blocks"
              description="89 accessible React parts across Primitives, Components, Assemblies, Icons, and Layouts."
              links={[
                { label: 'Primitives', view: 'primitives' },
                { label: 'Components', view: 'components' },
                { label: 'Assemblies', view: 'assemblies' },
                { label: 'Icons', view: 'icons' },
              ]}
            />
            <GoalCard
              icon="device"
              title="Inspect apps & rules"
              description="Try 14 working desktop and phone prototypes, review rules R1–R14, or wire a coding agent."
              links={[
                { label: 'App prototypes', view: 'prototypes' },
                { label: 'Guidelines', view: 'guidelines' },
                { label: 'For agents', view: 'agents' },
              ]}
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
          <Split>
            <Heading level={view === 'layouts' ? 3 : 2} size="card" icon={<Icon name={icon} />}>{label}</Heading>
            <Text variant="note">{items.length}</Text>
          </Split>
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
        {/* Group filter narrows large 20–29 item chapters down to a calm 5–10 item working set in one click. */}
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
