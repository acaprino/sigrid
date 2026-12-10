// Calm, spatially stable (R14) two-tier showcase navigation, sibling switcher, and unified Ctrl+K / `/` command palette.
import * as React from 'react'
import { ARCHETYPES, type ArchetypeId } from '../src/index'
import { Button, Icon, Select } from '../src/primitives'
import { NavItem, Sidebar, SidebarGroup } from '../src/layout'
import { useCommand, useCommandPalette, type CommandDeclaration } from '../src/assemblies'
import {
  ADHD_FLOWS,
  AGENTS_GUIDE,
  BASE_ENGINES_CHAPTERS,
  BASE_PARTS_CHAPTERS,
  BASE_RULES_CHAPTERS,
  DEMOS,
  DIRECTION_CHAPTERS,
  TUTORIAL,
  TUTORIAL_CHAPTERS,
  VIEWS,
  adjacentDemos,
  destination,
  directionViewOf,
  findDemo,
  findDirectionChapter,
  findTutorialLesson,
  type DemoEntry,
  type Destination,
  type ViewId,
  type ViewTarget,
} from './catalog'
import { showcaseHref, useShowcaseLinks } from './parts'

function readLocation(search = new URLSearchParams(location.search)) {
  const hash = location.hash.slice(1)
  let id = hash
  try {
    id = decodeURIComponent(hash)
  } catch {
    // A malformed bookmark can still open its chapter.
  }
  return destination(search.get('view'), id, search.get('open') ?? '')
}

export function useShowcaseNav(initialParams: URLSearchParams) {
  const [route, setRoute] = React.useState(() => ({ ...readLocation(initialParams), revision: 0, fromHistory: false }))

  const go = React.useCallback((view: ViewTarget, id?: string) => {
    const target = destination(view, id)
    const url = showcaseHref(target)
    if (url !== `${location.search}${location.hash}`) {
      const current = readLocation()
      if (!current.id) {
        const origin = current.view === target.view && target.id ? document.getElementById(`catalog-link-${target.id}`) : null
        const pane = origin?.closest('main')
        if (pane || history.state?.catalogReturn) {
          const catalogReturn = pane && origin ? { view: current.view, link: origin.id, top: pane.scrollTop } : null
          history.replaceState({ ...history.state, catalogReturn }, '')
        }
      }
      history.pushState(null, '', url)
    }
    setRoute((previous) => ({ ...target, revision: previous.revision + 1, fromHistory: false }))
  }, [])

  React.useEffect(() => {
    const sync = () => {
      const target = readLocation()
      setRoute((previous) => ({ ...target, revision: previous.revision + 1, fromHistory: true }))
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  React.useLayoutEffect(() => {
    const { id, revision } = route
    const frame = requestAnimationFrame(() => {
      const saved = history.state?.catalogReturn
      if (route.fromHistory && !id && saved?.view === route.view) {
        const link = document.getElementById(saved.link)
        const pane = link?.closest('main')
        if (pane && link) {
          pane.scrollTop = saved.top
          link.focus({ preventScroll: true })
          link.scrollIntoView({ block: 'nearest', inline: 'nearest' })
          return
        }
      }
      const target = id ? document.getElementById(id) : null
      const heading = document.getElementById(id ? `${id}-title` : 'showcase-title')
      if (revision > 0 && !new URLSearchParams(location.search).has('open')) heading?.focus({ preventScroll: true })
      if (findDemo(id) || findDirectionChapter(route.view) || findTutorialLesson(id) || id.startsWith('adhd-') || id.startsWith('philosophy-')) {
        document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
      } else if (target) {
        target.scrollIntoView({ block: 'start' })
      } else if (revision > 0) {
        document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [route])

  return { ...route, go }
}

/** Compact in-page sibling switcher for component detail pages so the sidebar never jumps with 20+ injected items. */
export function DemoSiblingSelect({
  demo,
  animated,
  onSelect,
}: {
  demo: DemoEntry
  animated: boolean
  onSelect: (id: string) => void
}) {
  const options = React.useMemo(
    () =>
      DEMOS.filter((item) => item.view === demo.view).map((item) => ({
        value: item.id,
        label: item.title,
      })),
    [demo.view],
  )
  if (options.length <= 1) return null
  return (
    <Select
      size="sm"
      aria-label={`Jump within ${VIEWS.find((v) => v.id === demo.view)?.label ?? 'chapter'}`}
      value={demo.id}
      options={options}
      animated={animated}
      onValueChange={(value) => { if (value && value !== demo.id) onSelect(value) }}
    />
  )
}

export function DemoPager({ demo }: { demo: NonNullable<ReturnType<typeof findDemo>> }) {
  const { before, after } = adjacentDemos(demo)
  const link = useShowcaseLinks()
  if (!before && !after) return null
  return (
    <nav aria-label="More in this chapter" className="flex flex-wrap justify-between gap-3 border-t border-line py-6">
      {before ? (
        <Button variant="outline" asChild className="max-w-full min-w-0">
          <a {...link(before.view, before.id)} rel="prev">
            <Icon name="moveLeft" className="rtl:rotate-180" />
            <span className="truncate">{before.title}</span>
          </a>
        </Button>
      ) : <span />}
      {after ? (
        <Button variant="outline" asChild className="max-w-full min-w-0">
          <a {...link(after.view, after.id)} rel="next">
            <span className="truncate">{after.title}</span>
            <Icon name="moveRight" className="rtl:rotate-180" />
          </a>
        </Button>
      ) : null}
    </nav>
  )
}

/**
 * Spatially stable (R14) two-tier showcase navigation:
 * - Tier 1 · Base: `Base · Rules`, `Base · Parts`, `Base · Engines` (each capped at <=5 items, zero apps).
 * - Tier 2 · Archetypes: `Directions` (5 closed skins, each with its flagship model app).
 * - Tools: `For agents` + standalone studio links at the foot.
 */
export function ShowcaseIndex({
  route,
  tutorialDoneCount,
  collapsed,
  onCollapsedChange,
  animated,
  open,
  onOpenChange,
}: {
  route: Destination
  tutorialDoneCount: number
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
  animated: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { view } = route
  const link = useShowcaseLinks()

  const nav = (entry: (typeof VIEWS)[number], end?: React.ReactNode) => (
    <NavItem
      key={entry.id}
      {...link(entry.id)}
      current={view === entry.id}
      icon={<Icon name={entry.icon} />}
      end={end}
    >
      {entry.label}
    </NavItem>
  )

  const tutorialDone = tutorialDoneCount >= TUTORIAL_CHAPTERS.length
  const tutorialProgress = tutorialDone ? (
    <Icon name="check" className="size-3.5 text-accent" aria-label="Completed" />
  ) : tutorialDoneCount > 0 ? (
    <span className="text-2xs font-medium text-ink-mute tabular-nums">
      {tutorialDoneCount}/{TUTORIAL_CHAPTERS.length}
    </span>
  ) : undefined

  return (
    <Sidebar
      aria-label="Showcase navigation"
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      open={open}
      onOpenChange={onOpenChange}
      animated={animated}
      footer={
        <div className="flex w-full flex-col gap-0.5">
          <Button variant="ghost" size="sm" asChild className="w-full justify-start text-sidebar-ink hover:bg-sidebar-ink/10 hover:text-sidebar-ink">
            <a href="builder.html" target="_blank" rel="noopener noreferrer">
              <Icon name="external" />
              App editor
            </a>
          </Button>
          <Button variant="ghost" size="sm" asChild className="w-full justify-start text-sidebar-ink hover:bg-sidebar-ink/10 hover:text-sidebar-ink">
            <a href="chrome-lab.html" target="_blank" rel="noopener noreferrer">
              <Icon name="layout" />
              Chrome lab
            </a>
          </Button>
          <Button variant="ghost" size="sm" asChild className="w-full justify-start text-sidebar-ink hover:bg-sidebar-ink/10 hover:text-sidebar-ink">
            <a href="progress-study.html" target="_blank" rel="noopener noreferrer">
              <Icon name="stats" />
              Progress study
            </a>
          </Button>
        </div>
      }
    >
      <SidebarGroup label="Base · Rules" icon={<Icon name="tasks" />}>
        {BASE_RULES_CHAPTERS.map((entry) =>
          entry.id === TUTORIAL.id ? nav(entry, tutorialProgress) : nav(entry),
        )}
      </SidebarGroup>

      <SidebarGroup label="Base · Parts" icon={<Icon name="layers" />}>
        {BASE_PARTS_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Base · Engines" icon={<Icon name="sliders" />}>
        {BASE_ENGINES_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Archetypes" icon={<Icon name="colors" />}>
        {DIRECTION_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Agents" icon={<Icon name="ai" />}>
        {nav(AGENTS_GUIDE)}
      </SidebarGroup>
    </Sidebar>
  )
}

function CommandBinding(props: CommandDeclaration) {
  useCommand(props)
  return null
}

/** One global search (`Ctrl+K` or `/`) reaches every chapter, tutorial lesson, ADHD flow, demo, direction, and Look action. */
export function ShowcaseCommands({
  route,
  direction,
  scheme,
  lookOpen,
  animated,
  canResetLook,
  onGo,
  onDirection,
  onScheme,
  onToggleLook,
  onToggleAnimated,
  onResetLook,
  onOpenEditor,
}: {
  route: Destination
  direction: ArchetypeId | null
  scheme: 'light' | 'dark'
  lookOpen: boolean
  animated: boolean
  canResetLook: boolean
  onGo: (view: ViewId, id?: string) => void
  onDirection: (direction: ArchetypeId | null) => void
  onScheme: (scheme: 'light' | 'dark') => void
  onToggleLook: () => void
  onToggleAnimated: () => void
  onResetLook: () => void
  onOpenEditor: () => void
}) {
  const { view, id } = route
  const { before, after } = adjacentDemos(findDemo(id))
  const palette = useCommandPalette()

  useCommand({
    id: 'showcase.search.slash',
    label: 'Search showcase',
    group: 'Navigate',
    keys: '/',
    icon: <Icon name="search" />,
    when: !palette.open,
    run: () => palette.setOpen(true),
  })
  useCommand({
    id: 'showcase.component.prev',
    label: before ? `Previous demo (${before.title})` : 'Previous demo',
    group: 'Navigate',
    keys: '[',
    icon: <Icon name="moveLeft" />,
    when: Boolean(before),
    run: () => { if (before) onGo(before.view, before.id) },
  })
  useCommand({
    id: 'showcase.component.next',
    label: after ? `Next demo (${after.title})` : 'Next demo',
    group: 'Navigate',
    keys: ']',
    icon: <Icon name="moveRight" />,
    when: Boolean(after),
    run: () => { if (after) onGo(after.view, after.id) },
  })
  useCommand({
    id: 'showcase.direction.base',
    label: 'Dress in Base (no archetype)',
    group: 'Archetype',
    icon: <Icon name="layers" />,
    checked: direction === null,
    keywords: 'base neutral default archetype direction skin',
    run: () => onDirection(null),
  })
  useCommand({
    id: 'showcase.look.light',
    label: 'Light theme',
    group: 'Look',
    icon: <Icon name="sun" />,
    checked: scheme === 'light',
    keywords: 'scheme day bright mode',
    run: () => onScheme('light'),
  })
  useCommand({
    id: 'showcase.look.dark',
    label: 'Dark theme',
    group: 'Look',
    icon: <Icon name="moon" />,
    checked: scheme === 'dark',
    keywords: 'scheme night mode',
    run: () => onScheme('dark'),
  })
  useCommand({
    id: 'showcase.look.panel',
    label: lookOpen ? 'Close Look panel' : 'Open Look panel',
    group: 'Look',
    keys: 'Alt+L',
    icon: <Icon name="sliders" />,
    keywords: 'theme shape density tone settings inspector',
    run: onToggleLook,
  })
  useCommand({
    id: 'showcase.look.animations',
    label: animated ? 'Turn animations off' : 'Turn animations on',
    group: 'Look',
    icon: <Icon name="animations" />,
    keywords: 'motion reduced',
    run: onToggleAnimated,
  })
  useCommand({
    id: 'showcase.look.reset',
    label: 'Reset look to defaults',
    group: 'Look',
    icon: <Icon name="refresh" />,
    when: canResetLook,
    keywords: 'theme default base clear',
    run: onResetLook,
  })
  useCommand({
    id: 'showcase.tools.editor',
    label: 'Open App editor',
    group: 'Tools',
    icon: <Icon name="external" />,
    keywords: 'builder layout studio prototype',
    run: onOpenEditor,
  })

  return (
    <>
      {ARCHETYPES.map((dir) => (
        <CommandBinding
          key={`skin-${dir.id}`}
          id={`showcase.direction.${dir.id}`}
          label={`Dress in ${dir.label}`}
          group="Archetype"
          icon={<Icon name="colors" />}
          checked={direction === dir.id}
          keywords={`${dir.id} ${dir.label} ${dir.description} skin dress`}
          run={() => onDirection(dir.id)}
        />
      ))}
      {VIEWS.map((entry) => (
        <CommandBinding
          key={entry.id}
          id={`showcase.view.${entry.id}`}
          label={`Go to ${entry.label}`}
          group="Chapters"
          icon={<Icon name={entry.icon} />}
          checked={view === entry.id && !id}
          keywords={entry.description}
          run={() => onGo(entry.id)}
        />
      ))}
      {DIRECTION_CHAPTERS.map((dir) => (
        <CommandBinding
          key={`app-${dir.id}`}
          id={`showcase.flagship.${dir.direction}`}
          label={`${dir.appName} (${dir.label} flagship app)`}
          group="Flagship apps"
          icon={<Icon name={dir.icon} />}
          checked={view === dir.id}
          keywords={`${dir.appName} ${dir.label} ${dir.origin} ${dir.description}`}
          run={() => onGo(directionViewOf(dir.direction))}
        />
      ))}
      {TUTORIAL_CHAPTERS.map((lesson, index) => (
        <CommandBinding
          key={lesson.id}
          id={`showcase.tutorial.${lesson.id}`}
          label={`Tutorial ${index + 1}: ${lesson.shortLabel}`}
          group="Tutorial"
          icon={<Icon name={lesson.icon} />}
          checked={view === 'tutorial' && id === lesson.id}
          keywords={`${lesson.title} ${lesson.summary}`}
          run={() => onGo('tutorial', lesson.id)}
        />
      ))}
      {ADHD_FLOWS.map((flow, index) => (
        <CommandBinding
          key={flow.id}
          id={`showcase.adhd.${flow.id}`}
          label={`ADHD ${index + 1}: ${flow.shortLabel}`}
          group="ADHD in practice"
          icon={<Icon name={flow.icon} />}
          checked={view === 'adhd-flows' && id === flow.id}
          keywords={`${flow.title} ${flow.summary} ${flow.keywords}`}
          run={() => onGo('adhd-flows', flow.id)}
        />
      ))}
      {DEMOS.map((demo) => (
        <CommandBinding
          key={demo.id}
          id={`showcase.component.${demo.id}`}
          label={demo.title}
          group={VIEWS.find((entry) => entry.id === demo.view)?.label}
          icon={<Icon name={demo.icon} />}
          checked={id === demo.id}
          keywords={`${demo.id} ${demo.group} ${demo.description} ${demo.keywords ?? ''}`}
          run={() => onGo(demo.view, demo.id)}
        />
      ))}
    </>
  )
}
