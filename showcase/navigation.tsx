// Chapter navigation, live demo links, and global search for the Sigrid showcase.
import * as React from 'react'
import { Button, Column, Icon, isIconName } from '../src/primitives'
import { NavItem, NavList, Sidebar, SidebarGroup } from '../src/layout'
import { useCommand, type CommandDeclaration } from '../src/assemblies'
import { BUILDING_BLOCKS, DEMOS, OVERVIEW, PROTOTYPES, REFERENCE, VIEWS, adjacentDemos, destination, findDemo, findPrototype, type Destination, type ViewId, type ViewTarget } from './catalog'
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
      if (findDemo(id) || findPrototype(id)) document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
      else if (target) target.scrollIntoView({ block: 'start' })
      else if (revision > 0) document.getElementById('showcase-content')?.closest('main')?.scrollTo(0, 0)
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

type OutlineItem = { id: string; title: string; icon: string | undefined }

/** Global destinations stay in place. Long guide pages can add their own reading outline below them. */
export function ShowcaseIndex({ route, hasOutline, animated, open, onOpenChange }: {
  route: Destination
  hasOutline: boolean
  animated: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { view, id } = route
  const link = useShowcaseLinks()
  const [outline, setOutline] = React.useState<{ view: ViewId; items: OutlineItem[]; currentId: string | undefined }>()

  React.useLayoutEffect(() => {
    if (!hasOutline) return
    const content = document.getElementById('showcase-content')
    const pane = content?.closest('main')
    if (!content || !pane) return

    const sections = Array.from(content.querySelectorAll<HTMLElement>('section[data-showcase]'))
    const items = sections
      .map((section) => ({ id: section.id, title: section.querySelector('h2')?.textContent ?? section.id, icon: section.dataset.icon }))
    const anchor = sections.find((section) => section.id === id)
    const select = (currentId: string | undefined) => {
      setOutline((previous) => previous?.items === items && previous.currentId === currentId ? previous : { view, items, currentId })
    }

    let frame: number | undefined
    const read = () => {
      frame = undefined
      const bounds = pane.getBoundingClientRect()
      const readingLine = bounds.top + Math.min(pane.clientHeight / 4, 96)
      let currentId = items[0]?.id
      for (const section of sections) {
        if (section.getBoundingClientRect().top > readingLine) break
        currentId = section.id
      }
      if (pane.scrollTop > 0 && pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 1) {
        // A linked section near the end may still be below the reading line at the scroll limit.
        const anchorTop = anchor?.getBoundingClientRect().top
        currentId = anchorTop !== undefined && anchorTop > readingLine && anchorTop < bounds.bottom
          ? anchor?.id
          : items[items.length - 1]?.id
      }
      select(currentId)
    }
    const schedule = () => {
      frame ??= requestAnimationFrame(read)
    }

    if (anchor) select(anchor.id)
    else read()
    pane.addEventListener('scroll', schedule, { passive: true })
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule)
    resize?.observe(pane)
    resize?.observe(content)
    return () => {
      pane.removeEventListener('scroll', schedule)
      resize?.disconnect()
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [hasOutline, view, id])

  const nav = (entry: (typeof VIEWS)[number]) => (
    <NavItem key={entry.id} {...link(entry.id)} current={view === entry.id} icon={<Icon name={entry.icon} />}>
      {entry.label}
    </NavItem>
  )
  return (
    <Sidebar aria-label="Showcase navigation" open={open} onOpenChange={onOpenChange} animated={animated}>
      <SidebarGroup>{nav(OVERVIEW)}</SidebarGroup>
      <SidebarGroup label="Building blocks" icon={<Icon name="layers" />}>
        {BUILDING_BLOCKS.map(nav)}
      </SidebarGroup>
      <SidebarGroup label="Reference" icon={<Icon name="info" />}>
        {REFERENCE.map(nav)}
      </SidebarGroup>
      {hasOutline && outline?.view === view && outline.items.length > 0 ? (
        <SidebarGroup key={view} label="On this page" icon={<Icon name="all" />} collapsible>
          <Column as="li">
            <NavList aria-label="On this page" tone="sidebar" animated={false}>
              {outline.items.map((item) => (
                <NavItem
                  key={item.id}
                  {...link(view, item.id)}
                  title={item.title}
                  current={outline.currentId === item.id}
                  icon={isIconName(item.icon) ? <Icon name={item.icon} /> : null}
                >
                  {item.title}
                </NavItem>
              ))}
            </NavList>
          </Column>
        </SidebarGroup>
      ) : null}
    </Sidebar>
  )
}

function CommandBinding(props: CommandDeclaration) {
  useCommand(props)
  return null
}

/** Search reaches any chapter or live demo without opening its index first. */
export function ShowcaseCommands({ route, scheme, lookOpen, animated, canResetLook, onGo, onScheme, onToggleLook, onToggleAnimated, onResetLook, onOpenEditor }: {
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
    id: 'showcase.component.prev', label: before ? `Previous demo (${before.title})` : 'Previous demo',
    group: 'Navigate', keys: '[', icon: <Icon name="moveLeft" />, when: Boolean(before),
    run: () => { if (before) onGo(before.view, before.id) },
  })
  useCommand({
    id: 'showcase.component.next', label: after ? `Next demo (${after.title})` : 'Next demo',
    group: 'Navigate', keys: ']', icon: <Icon name="moveRight" />, when: Boolean(after),
    run: () => { if (after) onGo(after.view, after.id) },
  })
  useCommand({
    id: 'showcase.look.light', label: 'Light theme', group: 'Look', icon: <Icon name="sun" />,
    checked: scheme === 'light', keywords: 'scheme day bright mode', run: () => onScheme('light'),
  })
  useCommand({
    id: 'showcase.look.dark', label: 'Dark theme', group: 'Look', icon: <Icon name="moon" />,
    checked: scheme === 'dark', keywords: 'scheme night mode', run: () => onScheme('dark'),
  })
  useCommand({
    id: 'showcase.look.panel', label: lookOpen ? 'Close Look panel' : 'Open Look panel',
    group: 'Look', keys: 'Alt+L', icon: <Icon name="appearance" />,
    keywords: 'theme shape density tone settings inspector', run: onToggleLook,
  })
  useCommand({
    id: 'showcase.look.animations', label: animated ? 'Turn animations off' : 'Turn animations on',
    group: 'Look', icon: <Icon name="animations" />, keywords: 'motion reduced', run: onToggleAnimated,
  })
  useCommand({
    id: 'showcase.look.reset', label: 'Reset look to defaults', group: 'Look', icon: <Icon name="refresh" />,
    when: canResetLook, keywords: 'theme default base clear', run: onResetLook,
  })
  useCommand({
    id: 'showcase.tools.editor', label: 'Open App editor', group: 'Tools', icon: <Icon name="external" />,
    keywords: 'builder layout studio prototype', run: onOpenEditor,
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
          keywords={'description' in entry ? entry.description : 'home building blocks'}
          run={() => onGo(entry.id)}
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
          keywords={`${demo.id} ${demo.group} ${demo.keywords ?? ''}`}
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
