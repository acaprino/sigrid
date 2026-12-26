// Calm, spatially stable (R14) showcase navigation, sibling switcher, and unified Ctrl+K / `/` command palette.
import * as React from 'react'
import { Button, Column, Icon, Select } from '../src/primitives'
import { Disclosure } from '../src/components'
import { NavItem, NavList, Sidebar, SidebarGroup } from '../src/layout'
import { useCommand, useCommandPalette, type CommandDeclaration } from '../src/assemblies'
import {
  ADHD_FLOWS,
  AGENTS_GUIDE,
  BASE_ENGINES_CHAPTERS,
  BASE_PARTS_CHAPTERS,
  BASE_RULES_CHAPTERS,
  DEMOS,
  SHADERS,
  THEME_CHAPTERS,
  TUTORIAL,
  TUTORIAL_CHAPTERS,
  VIEWS,
  adjacentDemos,
  destination,
  findDemo,
  findThemeChapter,
  findTutorialLesson,
  themeViewOf,
  type DemoEntry,
  type ThemeViewId,
  type Destination,
  type ViewId,
  type ViewTarget,
} from './catalog'
import { See, showcaseHref, useShowcaseLinks } from './parts'
import { discovery } from './discovery'
import { exampleInfo, isExampleId, type ThemeExample } from './theme-page'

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
  const [themeExample, setThemeExample] = React.useState<ThemeExample | null>(() => {
    if (history.state?.themeExample) return history.state.themeExample as ThemeExample
    const app = initialParams.get('example')
    if (!isExampleId(app)) return null
    const info = exampleInfo(app)
    const device = initialParams.get('device') === 'phone' ? 'phone' : info.defaultDevice
    const placeParam = initialParams.get('place')
    const place = placeParam && info.places.some((p) => p.id === placeParam) ? placeParam : info.places[0]!.id
    return { id: app, device, place }
  })

  const keepExample = React.useCallback((example: ThemeExample) => {
    history.replaceState({ ...history.state, themeExample: example }, '')
    setThemeExample(example)
  }, [])

  const go = React.useCallback((view: ViewTarget, id?: string, replace = false, example?: ThemeExample) => {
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
      if (replace) history.replaceState(history.state, '', url)
      else history.pushState(null, '', url)
    }
    if (example) keepExample(example)
    else setThemeExample(null)
    setRoute((previous) => ({ ...target, revision: previous.revision + 1, fromHistory: false }))
  }, [keepExample])

  React.useEffect(() => {
    const sync = () => {
      const target = readLocation()
      setThemeExample(history.state?.themeExample ?? null)
      // A new hash comes as popstate and then hashchange, in WebKit some frames apart: the second finds the place already
      // there and moves nothing, or the heading would take the focus back from the control reached in between.
      setRoute((previous) =>
        previous.view === target.view && previous.id === target.id ? previous : { ...target, revision: previous.revision + 1, fromHistory: true })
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
    // A preset changes the artwork in place. Keep the controls under the pointer.
    if (route.view === SHADERS.id && id.startsWith('shader-') && !route.fromHistory) return
    const focusAtNavigation = document.activeElement
    const frame = requestAnimationFrame(() => {
      // The person may already be typing in a field on the new screen.
      if (document.activeElement !== focusAtNavigation && document.activeElement !== document.body) return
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
      const heading = document.getElementById(id ? `${id}-title` : 'showcase-title') ?? (route.view === 'ux-flows' ? document.getElementById('showcase-title') : null)
      if (revision > 0 && !new URLSearchParams(location.search).has('open')) {
        // The live picker keeps its focus on selection and lets Tab move on to the next control.
        if (findThemeChapter(route.view) && history.state?.themeExample) {
          if (route.fromHistory) document.getElementById('theme-picker')?.focus({ preventScroll: true })
        } else heading?.focus({ preventScroll: true })
      }
      if (findDemo(id) || findThemeChapter(route.view) || findTutorialLesson(id) || id.startsWith('adhd-') || id.startsWith('philosophy-') || id.startsWith('flow-') || id.startsWith('case-')) {
        document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
      } else if (target) {
        target.scrollIntoView({ block: 'start' })
      } else if (revision > 0) {
        document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [route])

  return { ...route, go, themeExample, keepExample }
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
    <div className="min-w-0 max-w-full">
      <Select
        size="sm"
        aria-label={`Jump within ${VIEWS.find((v) => v.id === demo.view)?.label ?? 'chapter'}`}
        value={demo.id}
        options={options}
        animated={animated}
        onValueChange={(value) => { if (value && value !== demo.id) onSelect(value) }}
        className="max-w-full"
      />
    </div>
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
            <Icon name="moveLeft" />
            <span className="truncate">{before.title}</span>
          </a>
        </Button>
      ) : <span />}
      {after ? (
        <Button variant="outline" asChild className="max-w-full min-w-0">
          <a {...link(after.view, after.id)} rel="next">
            <span className="truncate">{after.title}</span>
            <Icon name="moveRight" />
          </a>
        </Button>
      ) : null}
    </nav>
  )
}

/**
 * Spatially stable (R14) showcase navigation, in the words of the central page: where to start, the parts, the look and
 * feel (each at most five places), then the themes with their apps, the agents and Sigrid Canvas at the foot.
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

  // Keep the active destination visible inside the sidebar scroll pane when navigated via URL or Overview.
  React.useEffect(() => {
    const navEl = document.querySelector('nav[aria-label="Showcase navigation"]')
    const active = navEl?.querySelector<HTMLElement>('[aria-current="page"]')
    active?.scrollIntoView({ block: 'nearest' })
  }, [view])

  // The Themes place opens the theme last seen (Dreamdiver the first time).
  const themeOpen = THEME_CHAPTERS.some((entry) => entry.id === view)
  const [themeHome, setThemeHome] = React.useState<ThemeViewId>(THEME_CHAPTERS[0]!.id)
  if (themeOpen && themeHome !== view) setThemeHome(view as ThemeViewId)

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
    // How many lessons are done, not the lesson in sight: said so, so it does not read as a step.
    <span className="text-2xs font-medium text-ink-mute tabular-nums">
      {tutorialDoneCount}/{TUTORIAL_CHAPTERS.length} done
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
        <NavList aria-label="Showcase tools" tone="sidebar" animated={animated}>
          <NavItem href="canvas.html" target="_blank" rel="noopener noreferrer" icon={<Icon name="external" />}>
            Sigrid Canvas
          </NavItem>
        </NavList>
      }
    >
      <SidebarGroup label="Start here">
        {BASE_RULES_CHAPTERS.map((entry) =>
          entry.id === TUTORIAL.id ? nav(entry, tutorialProgress) : nav(entry),
        )}
      </SidebarGroup>

      <SidebarGroup label="Parts">
        {BASE_PARTS_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Look and feel">
        {BASE_ENGINES_CHAPTERS.map((entry) => nav(entry))}
      </SidebarGroup>

      <SidebarGroup label="Themes and artwork">
        {/* One place for every theme: the page holds the theme, the example app and the colours. */}
        <NavItem {...link(themeHome)} current={themeOpen} icon={<Icon name="appearance" />}>
          Themes &amp; apps
        </NavItem>
        {nav(SHADERS)}
      </SidebarGroup>

      <SidebarGroup label="Agents">
        {nav(AGENTS_GUIDE)}
      </SidebarGroup>
    </Sidebar>
  )
}

function CommandBinding(props: CommandDeclaration) {
  useCommand(props)
  return null
}

export function RelatedStudies({ demo }: { demo: DemoEntry }) {
  const flows = discovery().byId.get(demo.id)?.flows
  if (!flows?.length) return null
  return (
    <Disclosure label="Related UX flows" summary={flows.map(flow => flow.reference).slice(0, 3).join(' · ')}>
      <Column gap="xs" align="start">
        {flows.map(flow => (
          <See key={flow.id} view="ux-flows" id={flow.id}>{flow.reference} · {flow.title}</See>
        ))}
      </Column>
    </Disclosure>
  )
}

/** Global search covers chapters, examples, UX studies, demos and shell actions. */
export function ShowcaseCommands({
  route,
  animated,
  onGo,
  onToggleAnimated,
  onOpenCanvas,
  children,
}: {
  route: Destination
  animated: boolean
  onGo: (view: ViewId, id?: string) => void
  onToggleAnimated: () => void
  onOpenCanvas: () => void
  /** The commands of the page's look, declared right after the chapters. */
  children?: React.ReactNode
}) {
  const { view, id } = route
  const { before, after } = adjacentDemos(findDemo(id))
  const palette = useCommandPalette()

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
      {/* After the chapters: places to go open the list, before the actions, some of them dimmed. */}
      {children}
      <CommandBinding
        id="showcase.search.slash"
        label="Search showcase"
        group="Navigate"
        keys="/"
        icon={<Icon name="search" />}
        when={!palette.open}
        run={() => palette.setOpen(true)}
      />
      <CommandBinding
        id="showcase.component.prev"
        label={before ? `Previous demo (${before.title})` : 'Previous demo'}
        group="Navigate"
        keys="["
        icon={<Icon name="moveLeft" />}
        when={Boolean(before)}
        run={() => { if (before) onGo(before.view, before.id) }}
      />
      <CommandBinding
        id="showcase.component.next"
        label={after ? `Next demo (${after.title})` : 'Next demo'}
        keys="]"
        group="Navigate"
        icon={<Icon name="moveRight" />}
        when={Boolean(after)}
        run={() => { if (after) onGo(after.view, after.id) }}
      />
      <CommandBinding
        id="showcase.look.animations"
        label={animated ? 'Turn animations off' : 'Turn animations on'}
        group="Appearance"
        icon={<Icon name="animations" />}
        keywords="motion reduced"
        run={onToggleAnimated}
      />
      <CommandBinding
        id="showcase.tools.diagrams"
        label="Document a repository with sigrid-diagrams"
        group="Tools"
        icon={<Icon name="structure" />}
        keywords="Codex C4 UML diagrams architecture source dependencies diagrammi architettura dipendenze sorgenti"
        run={() => onGo('agents', 'agents-diagrams')}
      />
      <CommandBinding
        id="showcase.tools.canvas"
        label="Open Sigrid Canvas"
        group="Tools"
        icon={<Icon name="external" />}
        keywords="antidraw review layout comments schermate confronto agent handoff MCP test app flow tema scheme"
        run={onOpenCanvas}
      />
      {THEME_CHAPTERS.map((entry) => (
        <CommandBinding
          key={`app-${entry.id}`}
          id={`showcase.example.${entry.theme}`}
          label={`${entry.appName} (${entry.label} example app)`}
          group="Example apps"
          icon={<Icon name={entry.icon} />}
          checked={view === entry.id}
          keywords={`${entry.appName} ${entry.label} ${entry.origin} ${entry.description}`}
          run={() => onGo(themeViewOf(entry.theme))}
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
      {discovery().flows.map(({ flow, paletteTerms }) => (
        <CommandBinding
          key={flow.id}
          id={`showcase.study.${flow.id}`}
          label={`${flow.reference} · ${flow.title}`}
          group={flow.exercise ? 'Scenarios' : 'UX flows'}
          icon={<Icon name="layers" />}
          checked={view === 'ux-flows' && id.split('/')[0] === flow.id}
          keywords={paletteTerms}
          run={() => onGo('ux-flows', flow.id)}
        />
      ))}
      {discovery().demos.map(({ demo, keywords }) => (
        <CommandBinding
          key={demo.id}
          id={`showcase.component.${demo.id}`}
          label={demo.title}
          group={VIEWS.find((entry) => entry.id === demo.view)?.label}
          icon={<Icon name={demo.icon} />}
          checked={id === demo.id}
          keywords={keywords}
          run={() => onGo(demo.view, demo.id)}
        />
      ))}
    </>
  )
}
