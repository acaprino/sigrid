// Chapter navigation, contextual sub-navigation, sidebar search, and global command palette for the Sigrid showcase.
import * as React from 'react'
import { Button, Count, Icon } from '../src/primitives'
import { NavItem, Sidebar, SidebarGroup } from '../src/layout'
import { useCommand, type CommandDeclaration } from '../src/assemblies'
import {
  ADHD_FLOWS,
  BUILDING_BLOCKS,
  DEMOS,
  DEMO_GROUPS,
  GUIDE_CHAPTERS,
  OVERVIEW,
  PROTOTYPES,
  SYSTEM_CHAPTERS,
  TUTORIAL,
  TUTORIAL_CHAPTERS,
  VIEWS,
  adjacentDemos,
  demoCount,
  destination,
  findAdhdFlow,
  findDemo,
  findPrototype,
  findTutorialLesson,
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
        // The shell scrolls its own pane, which browser history cannot restore for us.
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
    // Measure the destination after its page has committed.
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
      if (findDemo(id) || findPrototype(id) || findTutorialLesson(id)) {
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
 * Global showcase navigation with four distinct groups, built-in sidebar filtering, collapsible rail mode,
 * and a contextual chapter index so jumping between sibling components never requires backing out.
 * Only one item is ever marked `current` at a time (no double active highlight).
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
  const { view, id } = route
  const link = useShowcaseLinks()

  // Determine whether the active route has a contextual sub-item highlighted in the chapter group.
  const activeDemo = findDemo(id)
  const activeProto = view === 'prototypes' ? findPrototype(id) : undefined
  const activeLesson = view === 'tutorial' ? findTutorialLesson(id) : undefined
  const activeFlow = view === 'adhd-flows' ? findAdhdFlow(id) : undefined
  const hasActiveChild = Boolean(
    (activeDemo && activeDemo.view === view) || activeProto || activeLesson || activeFlow,
  )

  const nav = (entry: (typeof VIEWS)[number], showCount = false) => {
    const count = showCount ? demoCount(entry.id) : 0
    return (
      <NavItem
        key={entry.id}
        {...link(entry.id)}
        current={view === entry.id && !hasActiveChild}
        icon={<Icon name={entry.icon} />}
        end={showCount && count > 0 ? <Count value={count} label="items" reserve /> : undefined}
      >
        {entry.label}
      </NavItem>
    )
  }

  // Contextual sub-navigation for the active chapter (Primitives, Components, Assemblies, Foundations, Tutorial, Prototypes).
  const chapterGroups = DEMO_GROUPS[view]
  const activeChapter = VIEWS.find((entry) => entry.id === view)

  return (
    <Sidebar
      aria-label="Showcase navigation"
      search
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      open={open}
      onOpenChange={onOpenChange}
      animated={animated}
      footer={
        <Button variant="ghost" size="sm" asChild className="w-full justify-start">
          <a href="builder.html" target="_blank" rel="noopener noreferrer">
            <Icon name="external" />
            App editor
          </a>
        </Button>
      }
    >
      <SidebarGroup>
        {nav(OVERVIEW)}
        <NavItem
          key={TUTORIAL.id}
          {...link(TUTORIAL.id)}
          current={view === TUTORIAL.id && !hasActiveChild}
          icon={<Icon name={TUTORIAL.icon} />}
          end={
            <Count
              value={tutorialDoneCount > 0 ? tutorialDoneCount : TUTORIAL_CHAPTERS.length}
              label={tutorialDoneCount > 0 ? 'completed lessons' : 'lessons'}
              reserve
            />
          }
        >
          {TUTORIAL.label}
        </NavItem>
      </SidebarGroup>

      <SidebarGroup label="System" icon={<Icon name="appearance" />}>
        {SYSTEM_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Catalog" icon={<Icon name="all" />}>
        {BUILDING_BLOCKS.map((entry) => nav(entry, true))}
      </SidebarGroup>

      {view === 'tutorial' ? (
        <SidebarGroup key="ctx-tutorial" label="Tutorial lessons" icon={<Icon name="folderOpen" />} collapsible>
          {TUTORIAL_CHAPTERS.map((lesson) => (
            <NavItem
              key={lesson.id}
              {...link('tutorial', lesson.id)}
              current={activeLesson?.id === lesson.id}
              icon={<Icon name={lesson.icon} />}
            >
              {lesson.shortLabel}
            </NavItem>
          ))}
        </SidebarGroup>
      ) : null}

      {view === 'adhd-flows' ? (
        <SidebarGroup key="ctx-adhd-flows" label="ADHD mockups" icon={<Icon name="focus" />} collapsible>
          {ADHD_FLOWS.map((flow) => (
            <NavItem
              key={flow.id}
              {...link('adhd-flows', flow.id)}
              current={activeFlow?.id === flow.id}
              icon={<Icon name={flow.icon} />}
            >
              {flow.shortLabel}
            </NavItem>
          ))}
        </SidebarGroup>
      ) : null}

      {view === 'prototypes' ? (
        <SidebarGroup key="ctx-prototypes" label="Prototypes" icon={<Icon name="folderOpen" />} collapsible>
          {PROTOTYPES.map((proto) => (
            <NavItem
              key={proto.id}
              {...link('prototypes', proto.id)}
              current={activeProto?.id === proto.id}
              icon={<Icon name={proto.icon} />}
            >
              {proto.name}
            </NavItem>
          ))}
        </SidebarGroup>
      ) : null}

      {chapterGroups && activeChapter ? (
        <SidebarGroup key={`ctx-${view}`} label={`In ${activeChapter.label}`} icon={<Icon name="folderOpen" />} collapsible>
          {chapterGroups.flatMap((group) =>
            group.items.map((item) => (
              <NavItem
                key={item.id}
                {...link(view, item.id)}
                title={item.title}
                current={activeDemo?.id === item.id}
                icon={<Icon name={group.icon} />}
              >
                {item.title}
              </NavItem>
            )),
          )}
        </SidebarGroup>
      ) : null}

      <SidebarGroup label="Guide" icon={<Icon name="journal" />} collapsible defaultOpen={view === 'philosophy' || view === 'guidelines' || view === 'agents'}>
        {GUIDE_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>
    </Sidebar>
  )
}

function CommandBinding(props: CommandDeclaration) {
  useCommand(props)
  return null
}

/** Search reaches any chapter, tutorial lesson, live demo, prototype, or Look command via Ctrl+K. */
export function ShowcaseCommands({
  route,
  scheme,
  lookOpen,
  animated,
  canResetLook,
  onGo,
  onScheme,
  onToggleLook,
  onToggleAnimated,
  onResetLook,
  onOpenEditor,
}: {
  route: Destination
  scheme: 'light' | 'dark'
  lookOpen: boolean
  animated: boolean
  canResetLook: boolean
  onGo: (view: ViewId, id?: string) => void
  onScheme: (scheme: 'light' | 'dark') => void
  onToggleLook: () => void
  onToggleAnimated: () => void
  onResetLook: () => void
  onOpenEditor: () => void
}) {
  const { view, id } = route
  const { before, after } = adjacentDemos(findDemo(id))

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
      {PROTOTYPES.map((prototype) => (
        <CommandBinding
          key={prototype.id}
          id={`showcase.prototype.${prototype.id}`}
          label={prototype.title}
          group="App prototypes"
          icon={<Icon name={prototype.icon} />}
          checked={view === 'prototypes' && (id === prototype.id || (!id && prototype === PROTOTYPES[0]))}
          keywords={prototype.keywords}
          run={() => onGo('prototypes', prototype.id)}
        />
      ))}
    </>
  )
}
