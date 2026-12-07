// The showcase's live front door (Overview) and filterable chapter indexes with descriptions on every PreviewCard.
import * as React from 'react'
import {
  COLOR_HARMONIES,
  COLOR_NAMES,
  colorTheme,
  isColorHarmony,
  themeVariables,
  type ColorHarmony,
  type ThemeScheme,
} from '../src/index'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Input,
  Progress,
  Separator,
  Split,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  type IconName,
} from '../src/primitives'
import { Empty, PreviewCard, SearchField } from '../src/components'
import { NavItem, NavList } from '../src/layout'
import {
  BUILDING_BLOCKS,
  DEMO_GROUPS,
  GUIDE_CHAPTERS,
  SYSTEM_CHAPTERS,
  TUTORIAL_CHAPTERS,
  VIEWS,
  demoCount,
  type DemoId,
  type TutorialLessonId,
  type ViewId,
} from './catalog'
import { SEEDS } from './look-state'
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

const HARMONY_SHORT: Record<ColorHarmony, string> = {
  monochromatic: 'Mono',
  complementary: 'Comp',
  analogous: 'Analog',
  tetradic: 'Tetrad',
}

function ChapterTile({
  id,
  label,
  icon,
  description,
  count,
}: {
  id: ViewId
  label: string
  icon: IconName
  description: string
  count?: number
}) {
  const link = useShowcaseLinks()
  return (
    <a
      {...link(id)}
      className="group flex min-w-0 flex-col justify-between gap-3 rounded-lg bg-raised p-4 text-start shadow-xs outline-hidden transition-colors hover:bg-ink/3 active:bg-ink/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
    >
      <Column gap="sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
              <Icon name={icon} />
            </span>
            <Heading level={3} size="small" truncate>{label}</Heading>
          </div>
          {count !== undefined && count > 0 ? (
            <span className="shrink-0"><Count value={count} label="items" /></span>
          ) : (
            <Icon name="moveRight" className="shrink-0 text-ink-mute transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          )}
        </div>
        <Text as="p" variant="soft">{description}</Text>
      </Column>
    </a>
  )
}

export function Overview({
  completedLessons,
  scheme,
  onScheme,
  color,
  harmony,
  onPickSeed,
  onHarmony,
  onOpenLook,
  animated,
}: {
  completedLessons: readonly TutorialLessonId[]
  scheme: ThemeScheme
  onScheme: (scheme: ThemeScheme) => void
  color: string
  harmony: ColorHarmony
  onPickSeed: (hex: string) => void
  onHarmony: (harmony: ColorHarmony) => void
  onOpenLook: () => void
  animated: boolean
}) {
  const go = React.useContext(Go)
  const link = useShowcaseLinks()
  const [liveChecked, setLiveChecked] = React.useState(true)
  const [liveNav, setLiveNav] = React.useState<'today' | 'inbox' | 'archive'>('today')

  const harmonyDots = React.useMemo(() => {
    const counts: Record<ColorHarmony, number> = { monochromatic: 1, complementary: 2, analogous: 3, tetradic: 4 }
    const map = {} as Record<ColorHarmony, string[]>
    for (const mode of COLOR_HARMONIES) {
      const vars = themeVariables({
        theme: colorTheme({ id: `ov-${mode}`, label: mode, color, harmony: mode }),
        scheme,
        harmony: mode,
      })
      map[mode] = Array.from({ length: counts[mode] }, (_, i) => vars[`--color-harmony-${i + 1}`] ?? color)
    }
    return map
  }, [color, scheme])

  const started = completedLessons.length > 0 && completedLessons.length < TUTORIAL_CHAPTERS.length
  const tutorialCta = started
    ? `Continue tutorial (${completedLessons.length}/${TUTORIAL_CHAPTERS.length})`
    : completedLessons.length === TUTORIAL_CHAPTERS.length
      ? 'Review 6-step tutorial'
      : 'Start 6-step tutorial'

  return (
    <div className="py-6">
    <Column gap="2xl">
      {/* Hero: clear purpose + ONE solid primary CTA (R3) */}
      <header className="flex flex-col gap-5">
        <Column gap="sm">
          <Heading id="showcase-title" tabIndex={-1} size="page">Build with Sigrid</Heading>
          <p className="max-w-prose text-base leading-6 text-ink-soft">
            An ADHD-first React UI system in four layers — OKLCH colour harmonies, monotonic elevation, calm physics motion, 9 icon packs, and responsive desktop/mobile shells.
          </p>
        </Column>
        <Cluster gap="sm" wrap>
          <Button onClick={() => go('tutorial')}>
            <Icon name="lightbulb" />
            {tutorialCta}
          </Button>
          <Button variant="outline" onClick={() => go('primitives')}>
            <Icon name="package" />
            Browse components
          </Button>
          <Button variant="ghost" onClick={onOpenLook}>
            <Icon name="sliders" />
            Customize Look
          </Button>
        </Cluster>
      </header>

      {/* Live interactive system preview — instant visual taste right on the front door */}
      <Card pad="lg" gap="lg" data-primary-free="" data-surface-free="">
        <Cluster justify="between" gap="md" wrap>
          <Column gap="xs">
            <Heading level={2} size="card">Try the theme engine live</Heading>
            <Text variant="muted">Pick a seed colour, harmony, or light/dark scheme — the entire showcase recalculates in OKLCH with verified contrast.</Text>
          </Column>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {SEEDS.map((hex) => {
                const selected = color.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Set theme colour to ${COLOR_NAMES[hex]}`}
                    aria-pressed={selected}
                    title={COLOR_NAMES[hex]}
                    onClick={() => onPickSeed(hex)}
                    className={`flex size-8 cursor-pointer items-center justify-center rounded-md border bg-paper pointer-coarse:size-11 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid ${
                      selected ? 'border-accent-mark ring-1 ring-accent-mark' : 'border-line hover:border-input'
                    }`}
                  >
                    <span className="size-4 rounded-full outline-1 -outline-offset-1 outline-(--image-outline)" style={{ backgroundColor: hex }} />
                  </button>
                )
              })}
            </div>
            <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
              <ToggleGroup
                aria-label="Quick harmony"
                value={harmony}
                onValueChange={(v) => isColorHarmony(v) && onHarmony(v)}
                animated={animated}
                className="flex-nowrap"
              >
                {COLOR_HARMONIES.map((mode) => (
                  <ToggleGroupItem key={mode} value={mode} className="shrink-0 px-2">
                    <span aria-hidden="true" className="inline-flex shrink-0 items-center -space-x-1">
                      {harmonyDots[mode].map((hex, i) => (
                        <span key={i} className="size-2.5 rounded-full ring-1 ring-paper" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                    {HARMONY_SHORT[mode]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <ToggleGroup
              aria-label="Quick scheme"
              value={scheme}
              onValueChange={(v) => { if (v === 'light' || v === 'dark') onScheme(v) }}
              animated={animated}
            >
              <ToggleGroupItem value="light" aria-label="Light"><Icon name="sun" /></ToggleGroupItem>
              <ToggleGroupItem value="dark" aria-label="Dark"><Icon name="moon" /></ToggleGroupItem>
            </ToggleGroup>
          </div>
        </Cluster>

        <Separator decorative />

        <div className="grid gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="rounded-lg bg-sidebar-paper p-2 text-sidebar-ink">
            <NavList aria-label="Live preview navigation" tone="sidebar" animated={animated}>
              <NavItem current={liveNav === 'today'} onClick={() => setLiveNav('today')} icon={<Icon name="now" />} end={<Count value={3} />}>Today</NavItem>
              <NavItem current={liveNav === 'inbox'} onClick={() => setLiveNav('inbox')} icon={<Icon name="inbox" />} end={<Count value={12} />}>Inbox</NavItem>
              <NavItem current={liveNav === 'archive'} onClick={() => setLiveNav('archive')} icon={<Icon name="archive" />}>Archive</NavItem>
            </NavList>
          </div>
          <div className="min-w-0">
          <Column gap="md">
            <Cluster justify="between" gap="sm" wrap>
              <Cluster gap="xs">
                <Heading level={3} size="small">{liveNav === 'today' ? 'Today' : liveNav === 'inbox' ? 'Inbox' : 'Archive'}</Heading>
                <Badge tone="spot">Due now</Badge>
                <Badge tone="success">Contrast 4.5:1+</Badge>
              </Cluster>
              <Cluster gap="xs">
                <Button size="xs" variant="outline">Filter</Button>
                <Button size="xs">New task</Button>
              </Cluster>
            </Cluster>
            <Grid min="sm" gap="md">
              <Column gap="sm">
                <Checkbox label="One accent leads attention (R2)" checked={liveChecked} onCheckedChange={(c) => setLiveChecked(c === true)} animated={animated} />
                <Switch checked={liveChecked} onCheckedChange={setLiveChecked} animated={animated}>Calm spring motion</Switch>
              </Column>
              <Column gap="sm">
                <Input id="overview-quick-capture" name="quick-capture" aria-label="Quick capture" placeholder="Try typing or press Ctrl K…" />
                <Progress aria-label="Sprint progress" value={liveChecked ? 72 : 38} />
              </Column>
            </Grid>
            <Cluster gap="sm" wrap>
              <Button variant="link" size="xs" asChild className="-ms-(--pad-xs)">
                <a {...link('foundations', 'colors-generator')}>
                  Colors generator
                  <Icon name="moveRight" className="rtl:rotate-180" />
                </a>
              </Button>
              <Button variant="link" size="xs" asChild>
                <a {...link('foundations', 'theme-gallery')}>
                  Theme gallery
                  <Icon name="moveRight" className="rtl:rotate-180" />
                </a>
              </Button>
            </Cluster>
          </Column>
          </div>
        </div>
      </Card>

      {/* Guided tutorial lessons */}
      <Column as="section" aria-labelledby="overview-tutorial-title" gap="md">
        <Cluster justify="between" gap="sm" wrap>
          <Column gap="xs">
            <Heading level={2} size="section" id="overview-tutorial-title" icon={<Icon name="lightbulb" />}>
              Learn the core systems
            </Heading>
            <Text variant="muted">Six short interactive lessons covering every concept behind Sigrid.</Text>
          </Column>
          <Button variant="link" size="sm" onClick={() => go('tutorial')}>
            Open full tutorial
            <Icon name="moveRight" className="rtl:rotate-180" />
          </Button>
        </Cluster>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TUTORIAL_CHAPTERS.map((lesson, idx) => {
            const done = completedLessons.includes(lesson.id)
            return (
              <a
                key={lesson.id}
                {...link('tutorial', lesson.id)}
                className="group flex min-w-0 flex-col gap-2 rounded-lg bg-raised p-4 text-start shadow-xs outline-hidden transition-colors hover:bg-ink/3 active:bg-ink/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon name={lesson.icon} className="shrink-0 text-accent" />
                    <span className="truncate text-sm font-semibold text-ink">{idx + 1}. {lesson.shortLabel}</span>
                  </div>
                  <span className="shrink-0 whitespace-nowrap">
                    {done ? (
                      <Badge tone="success">Done</Badge>
                    ) : (
                      <Text variant="note">{lesson.duration}</Text>
                    )}
                  </span>
                </div>
                <Text as="p" variant="soft">{lesson.summary}</Text>
              </a>
            )
          })}
        </div>
      </Column>

      {/* Four composition layers */}
      <Column as="section" aria-labelledby="building-blocks-title" gap="md">
        <Column gap="xs">
          <Heading level={2} size="section" id="building-blocks-title" icon={<Icon name="all" />}>
            Catalog by composition level
          </Heading>
          <Text variant="muted">From atomic controls to complete working apps — every level builds only on the ones below it.</Text>
        </Column>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUILDING_BLOCKS.map((chapter) => (
            <ChapterTile
              key={chapter.id}
              id={chapter.id}
              label={chapter.label}
              icon={chapter.icon}
              description={chapter.description}
              count={demoCount(chapter.id)}
            />
          ))}
        </div>
      </Column>

      {/* System & Guide reference */}
      <Column as="section" aria-labelledby="reference-title" gap="md">
        <Heading level={2} size="section" id="reference-title" icon={<Icon name="journal" />}>
          System &amp; reference
        </Heading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...SYSTEM_CHAPTERS, ...GUIDE_CHAPTERS].map((chapter) => (
            <ChapterTile
              key={chapter.id}
              id={chapter.id}
              label={chapter.label}
              icon={chapter.icon}
              description={chapter.description}
            />
          ))}
        </div>
      </Column>
    </Column>
    </div>
  )
}

export function CatalogGroups({ view, query = '' }: { view: ViewId; query?: string }) {
  const link = useShowcaseLinks()
  const needle = query.trim().toLowerCase()
  const groups = (DEMO_GROUPS[view] ?? [])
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
        description={`Nothing in this chapter matches “${query}”. Try another term or press Ctrl K to search everywhere.`}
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

export function ChapterIndex({ view }: { view: ViewId }) {
  const chapter = VIEWS.find((entry) => entry.id === view)
  const go = React.useContext(Go)
  const [query, setQuery] = React.useState('')

  React.useEffect(() => {
    setQuery('')
  }, [view])

  if (!chapter) return null
  const total = demoCount(view)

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
        {view === 'foundations' && !query ? (
          <Card pad="md" gap="sm">
            <Cluster justify="between" gap="md" wrap>
              <Column gap="xs">
                <Cluster gap="xs">
                  <Icon name="lightbulb" className="text-accent" />
                  <Heading level={2} size="small">New to Sigrid’s color, surface, or motion systems?</Heading>
                </Cluster>
                <Text variant="soft">Start with the 6-step interactive tutorial before diving into individual token tables and demos.</Text>
              </Column>
              <Button variant="outline" size="sm" onClick={() => go('tutorial')}>
                Start tutorial
                <Icon name="moveRight" className="rtl:rotate-180" />
              </Button>
            </Cluster>
          </Card>
        ) : null}
        <CatalogGroups view={view} query={query} />
      </Column>
    </Page>
  )
}
