// Showcase navigation, component catalog, sidebar index, pager, and command-palette wiring.
// Keeps view + component section + browser history in one place so cross-view `<See>` links,
// direct `#section` hashes, Browser Back/Forward, and keyboard shortcuts stay synchronized.
import * as React from 'react'
import { WordsProvider } from '../src/index'
import { Button, Icon, type IconName, isIconName } from '../src/primitives'
import { NavItem, Sidebar, SidebarGroup } from '../src/layout'
import { useCommand } from '../src/assemblies'
import { Go, VIEWS, isViewId, viewOfId, type ViewId } from './parts'

export type ComponentEntry = {
  readonly id: string
  readonly title: string
  readonly keywords?: string
}

export type ComponentGroup = {
  readonly label: string
  readonly icon: IconName
  readonly items: readonly ComponentEntry[]
}

/**
 * The sections of the component gallery grouped by toolkit level, in page order.
 * Titles stay concise so sidebar rows remain scannable without mid-word truncation;
 * `keywords` carry every individual exported component name for CommandPalette search.
 */
export const COMPONENT_GROUPS: readonly ComponentGroup[] = [
  {
    label: 'Ground',
    icon: 'appearance',
    items: [
      { id: 'palettes', title: 'Palettes', keywords: 'theme colors strip tone' },
      { id: 'tokens', title: 'Tokens', keywords: 'surfaces inks borders radii shadows spacing' },
      { id: 'hue-scales', title: 'Tints and scales', keywords: 'hue scale gray radix' },
      { id: 'theme-gallery', title: 'Theme gallery', keywords: 'ThemeGallery ColorMatch match colours' },
    ],
  },
  {
    label: 'Primitives',
    icon: 'package',
    items: [
      { id: 'layout', title: 'Layout primitives', keywords: 'Column Cluster Split Grid Cell Spacer Section ScrollArea Page Text TextList Prose' },
      { id: 'button', title: 'Button', keywords: 'primary outline secondary ghost destructive link loading icon' },
      { id: 'toggle-group', title: 'ToggleGroup', keywords: 'segmented control toggle' },
      { id: 'badge', title: 'Badge', keywords: 'pill status label tag' },
      { id: 'kbd', title: 'Kbd and Shortcut', keywords: 'keyboard keycap keys hint' },
      { id: 'theme-hooks', title: 'Theme hooks', keywords: 'boxed keys strong borders bold tabs tall strip glass' },
      { id: 'input', title: 'Input and Textarea', keywords: 'text field mono' },
      { id: 'select', title: 'Select', keywords: 'dropdown picker options' },
      { id: 'checkbox', title: 'Checkbox', keywords: 'check indeterminate' },
      { id: 'radio', title: 'RadioGroup and Swatches', keywords: 'radio color swatch' },
      { id: 'switch', title: 'Switch', keywords: 'toggle boolean' },
      { id: 'tabs', title: 'Tabs', keywords: 'TabsList TabsTrigger TabsContent' },
      { id: 'menu', title: 'DropdownMenu', keywords: 'context menu actions' },
      { id: 'popover', title: 'Popover and Tooltip', keywords: 'hint floating overlay' },
      { id: 'overlays', title: 'Dialog, Sheet and Viewer', keywords: 'modal drawer AttachmentViewer' },
      { id: 'progress', title: 'Progress', keywords: 'ProgressRing ProgressSegments bar' },
      { id: 'skeleton', title: 'Skeleton and Loading', keywords: 'placeholder loading wait shimmer busy' },
      { id: 'table', title: 'Table and DataTable', keywords: 'grid rows sort columns' },
    ],
  },
  {
    label: 'Components',
    icon: 'layers',
    items: [
      { id: 'composition', title: 'Cards and rows', keywords: 'Card Heading Dot Separator DescriptionList SettingRow SidebarRow DrawerButton' },
      { id: 'composition-panes', title: 'Panes and splits', keywords: 'ItemRow ContentSplit SplitPane VirtualList SheetContent width' },
      { id: 'frame-surface', title: 'FrameSurface', keywords: 'preview host frame' },
      { id: 'form-field', title: 'FormField', keywords: 'label error validation help' },
      { id: 'pickers', title: 'Pickers and search', keywords: 'Slider SearchField InputGroup CopyButton Disclosure Combobox Avatar' },
      { id: 'date', title: 'Calendar and dates', keywords: 'Calendar DateField DateTimeField DateRangeField' },
      { id: 'fields', title: 'Chips and duration', keywords: 'ChipsInput DurationField tags' },
      { id: 'steps', title: 'Steps', keywords: 'stepper progress pipeline' },
      { id: 'toasts', title: 'Toasts', keywords: 'notices undo snackbar' },
      { id: 'empty', title: 'Empty', keywords: 'empty state zero state' },
      { id: 'note', title: 'Note', keywords: 'callout alert banner inline' },
      { id: 'confirm', title: 'ConfirmDialog', keywords: 'destructive confirm modal' },
      { id: 'overflow-list', title: 'OverflowList', keywords: 'truncate count chips metadata' },
      { id: 'markdown', title: 'Markdown and labels', keywords: 'MarkdownBlocks InlineMarkdown tag hues' },
    ],
  },
  {
    label: 'Frame',
    icon: 'layout',
    items: [
      { id: 'nav-list', title: 'NavList and Count', keywords: 'NavItem navigation pill' },
      { id: 'sidebar', title: 'Sidebar', keywords: 'SidebarGroup rail drawer' },
      { id: 'toolbar', title: 'Toolbar and TitleBar', keywords: 'ToolbarButton ToolbarTabs ToolbarBrand WindowControls' },
      { id: 'document-tabs', title: 'DocumentTabs', keywords: 'DocumentTab unified top sheet' },
    ],
  },
  {
    label: 'Assemblies',
    icon: 'structure',
    items: [
      { id: 'chat', title: 'Chat and AI', keywords: 'Chat Conversation Message PromptInput Suggestions Reasoning ToolCall' },
      { id: 'agent-steering', title: 'AgentSteering', keywords: 'agent run plan steps queue note interrupt pause steer' },
      { id: 'permission-request', title: 'PermissionRequest', keywords: 'permission allow deny firewall host network approval request scope' },
      { id: 'treemap', title: 'Treemap', keywords: 'chart share weight part whole tiles proportion languages' },
      { id: 'wizard', title: 'Wizard', keywords: 'onboarding flow steps ChoiceCards' },
      { id: 'auth-form', title: 'AuthForm', keywords: 'login sign in sign up magic link' },
      { id: 'lightbox', title: 'Lightbox', keywords: 'image gallery zoom' },
      { id: 'swipe-deck', title: 'SwipeDeck', keywords: 'triage cards swipe' },
      { id: 'tree', title: 'Tree', keywords: 'TreeNode files hierarchy folder' },
      { id: 'attachments', title: 'Attachments', keywords: 'AttachmentsSection AttachmentMarks Thumbnail files' },
      { id: 'virtual-list', title: 'VirtualList', keywords: 'long list virtualized' },
      { id: 'reorder', title: 'ReorderList', keywords: 'drag drop sortable' },
      { id: 'rich-text', title: 'RichTextField', keywords: 'editor tiptap EmailComposer' },
      { id: 'graph', title: 'GraphCanvas', keywords: 'nodes edges flow workflow state machine run path steps dagre GraphLegend' },
      { id: 'workspace', title: 'Workspace and ContextMenu', keywords: 'split panes tabs tiling' },
      { id: 'terminal', title: 'Terminal and OverviewStrip', keywords: 'xterm shell console' },
      { id: 'code', title: 'CodeView', keywords: 'codemirror syntax editor' },
    ],
  },
  {
    label: 'Motion',
    icon: 'animations',
    items: [
      { id: 'motion-navigation', title: 'Moving around', keywords: 'tabs pages drawer sidebar inspector direction' },
      { id: 'motion-settings', title: 'Settings: how it moves', keywords: 'MotionChoice preset premium calm quiet bounce stagger speed useKeptMotion' },
      { id: 'motion-feel', title: 'Curve and pace', keywords: 'MotionProvider easing fluent pace' },
      { id: 'motion-open', title: 'Opening in place', keywords: 'disclosure popover accordion' },
      { id: 'motion-surfaces', title: 'Surfaces in and out', keywords: 'dialog sheet drawer toast' },
      { id: 'motion-choices', title: 'Choosing and pressing', keywords: 'tabs nav highlight switch checkbox' },
      { id: 'hover', title: 'Hover background', keywords: 'HoverFollow pointer glide' },
      { id: 'motion-pieces', title: 'List, row and card motion', keywords: 'Count rolling ItemList SwipeDeck' },
    ],
  },
]

export const COMPONENT_ITEMS: readonly (ComponentEntry & { readonly group: string; readonly groupIcon: IconName; readonly index: number })[] = COMPONENT_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label, groupIcon: g.icon })),
).map((item, index) => ({ ...item, index }))

const COMPONENT_MAP = new Map(COMPONENT_ITEMS.map((item) => [item.id, item]))

export const isComponentId = (id: string): boolean => COMPONENT_MAP.has(id)
export const componentMeta = (id: string) => COMPONENT_MAP.get(id) ?? COMPONENT_ITEMS[0]!
export const componentOrder = (): readonly string[] => COMPONENT_ITEMS.map((item) => item.id)

/** Where a section's title must have passed, from the top of the content, for it to be the active one. */
const READING_LINE = 96

/** The content container of the outer AppShell, which scrolls independently. */
export const shellContent = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-slot="app-shell-content"]')

type NavState = {
  view: ViewId
  component: string
  anchor: string | null
  moved: boolean
  tick: number
}

function readLocation(fallbackView: ViewId, fallbackComponent: string): { view: ViewId; component: string; anchor: string | null } {
  const sp = new URLSearchParams(location.search)
  const rawView = sp.get('view')
  const rawHash = decodeURIComponent(location.hash.slice(1))
  const view: ViewId = isViewId(rawView) ? rawView : rawHash ? viewOfId(rawHash) : fallbackView
  if (view === 'components') {
    const comp = isComponentId(rawHash) ? rawHash : fallbackComponent
    return { view, component: comp, anchor: comp }
  }
  return { view, component: fallbackComponent, anchor: rawHash || null }
}

/**
 * Single source of truth for showcase view, active component section, last-visited component memory,
 * and Browser Back/Forward synchronization.
 */
export function useShowcaseNav(initialView: ViewId, initialHash: string) {
  const firstComp = COMPONENT_ITEMS[0]!.id
  const startComponent = isComponentId(initialHash) ? initialHash : firstComp
  const [state, setState] = React.useState<NavState>({
    view: initialView,
    component: startComponent,
    anchor: initialView === 'components' ? startComponent : initialHash || null,
    moved: false,
    tick: 0,
  })
  const lastComponent = React.useRef(startComponent)

  const go = React.useCallback((nextView: ViewId, id?: string) => {
    setState((prev) => {
      const targetComp =
        nextView === 'components'
          ? id && isComponentId(id)
            ? id
            : lastComponent.current
          : prev.component
      if (nextView === 'components') lastComponent.current = targetComp
      const targetHash = nextView === 'components' ? targetComp : (id ?? '')

      const nextParams = new URLSearchParams(location.search)
      nextParams.set('view', nextView)
      const nextUrl = `?${nextParams.toString()}${targetHash ? `#${targetHash}` : ''}`
      const currentUrl = `${location.search}${location.hash}`
      if (nextUrl !== currentUrl) history.pushState(null, '', nextUrl)

      return {
        view: nextView,
        component: targetComp,
        anchor: targetHash || null,
        moved: prev.view === 'components' && nextView === 'components' && prev.component !== targetComp ? true : prev.moved,
        tick: prev.tick + 1,
      }
    })
  }, [])

  // Sync on browser Back/Forward (`popstate`) and direct `#anchor` clicks (`hashchange`).
  React.useEffect(() => {
    const sync = () => {
      const next = readLocation(initialView, lastComponent.current)
      lastComponent.current = next.component
      setState((prev) => ({
        view: next.view,
        component: next.component,
        anchor: next.anchor,
        moved: prev.component !== next.component ? true : prev.moved,
        tick: prev.tick + 1,
      }))
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [initialView])

  // Keep `view` param present on initial load without adding a history entry.
  React.useEffect(() => {
    const nextParams = new URLSearchParams(location.search)
    if (nextParams.get('view') !== state.view) {
      nextParams.set('view', state.view)
      const hash = state.view === 'components' ? `#${state.component}` : location.hash
      history.replaceState(null, '', `?${nextParams.toString()}${hash}`)
    }
  }, [state.view, state.component])

  // Scroll to the requested anchor or reset to top on explicit navigation.
  React.useEffect(() => {
    if (state.tick === 0) return
    const scroller = shellContent()
    if (state.view === 'components') {
      scroller?.scrollTo(0, 0)
      return
    }
    const target = state.anchor ? document.getElementById(state.anchor) : null
    if (target) target.scrollIntoView()
    else scroller?.scrollTo(0, 0)
  }, [state.tick, state.view, state.anchor])

  return {
    view: state.view,
    section: state.component,
    moved: state.moved,
    go,
  }
}

/** At the foot of the active component section: Previous, current position, and Next. */
export function ComponentPager({ section }: { section: string }) {
  const go = React.useContext(Go)
  const current = componentMeta(section)
  const before = COMPONENT_ITEMS[current.index - 1]
  const after = COMPONENT_ITEMS[current.index + 1]

  const visit = (id: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    go('components', id)
  }

  return (
    <nav aria-label="Component sequence" className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6">
      {before ? (
        <Button variant="outline" asChild>
          <a href={`?view=components#${before.id}`} onClick={visit(before.id)}>
            <Icon name="moveLeft" className="rtl:rotate-180" />
            <span className="max-w-44 truncate">{before.title}</span>
          </a>
        </Button>
      ) : (
        <span />
      )}
      <span className="text-2xs text-ink-mute tabular-nums">
        {current.group} · {current.index + 1} of {COMPONENT_ITEMS.length}
      </span>
      {after ? (
        <Button variant="outline" asChild>
          <a href={`?view=components#${after.id}`} onClick={visit(after.id)}>
            <span className="max-w-44 truncate">{after.title}</span>
            <Icon name="moveRight" className="rtl:rotate-180" />
          </a>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  )
}

/**
 * The sidebar of the frame: one row per section of the active view, with search filtering,
 * active-row auto-scroll, and a quiet App editor link in the footer for narrow viewports.
 */
export function ShowcaseIndex({
  view,
  section,
  animated,
  open,
  onOpenChange,
}: {
  view: ViewId
  section: string
  animated: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const go = React.useContext(Go)
  const [pageSections, setPageSections] = React.useState<{ id: string; title: string; icon: string | undefined }[]>([])
  const [scrollCurrent, setScrollCurrent] = React.useState('')
  const first = React.useRef(true)

  React.useLayoutEffect(() => {
    if (view === 'components') {
      first.current = false
      return
    }
    const found = Array.from(document.querySelectorAll<HTMLElement>('section[data-showcase]'))
    setPageSections(found.map((s) => ({ id: s.id, title: s.querySelector('h2')?.textContent ?? s.id, icon: s.dataset.icon })))
    const scroller = shellContent()
    if (!scroller) return
    const asked = () => document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (first.current && location.hash) asked()?.scrollIntoView()
    first.current = false
    let frame = 0
    const read = () => {
      frame = 0
      const box = scroller.getBoundingClientRect()
      const line = box.top + READING_LINE
      const passed = found.filter((s) => s.getBoundingClientRect().top <= line)
      let now = passed[passed.length - 1] ?? found[0]
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
        const target = location.hash ? asked() : null
        const top = target?.getBoundingClientRect().top
        const inView = target && found.includes(target) && top !== undefined && top < box.bottom && top > line
        now = inView ? target : found[found.length - 1]
      }
      setScrollCurrent(now?.id ?? '')
    }
    const later = () => {
      frame ||= requestAnimationFrame(read)
    }
    read()
    scroller.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    window.addEventListener('hashchange', later)
    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', later)
      window.removeEventListener('resize', later)
      window.removeEventListener('hashchange', later)
    }
  }, [view])

  const currentId = view === 'components' ? section : scrollCurrent

  // Keep the active sidebar item visible when jumping via Pager, <See>, or CommandPalette.
  React.useEffect(() => {
    if (!currentId) return
    const active = document.querySelector<HTMLElement>('[data-slot="sidebar-nav"] [aria-current="page"]')
    active?.scrollIntoView({ block: 'nearest' })
  }, [currentId, view])

  const pickSection = (targetView: ViewId, id: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    go(targetView, id)
    onOpenChange(false)
  }

  return (
    <WordsProvider words={{ sidebar: { search: 'Find a section', empty: 'No section has that name.' } }}>
      <Sidebar
        aria-label="Sections"
        search
        open={open}
        onOpenChange={onOpenChange}
        animated={animated}
        footer={
          <div className="border-t border-line pt-2">
            <ul role="list" className="flex flex-col gap-0.5">
              <NavItem
                href="builder.html"
                target="_blank"
                rel="noopener noreferrer"
                icon={<Icon name="external" />}
                onClick={() => onOpenChange(false)}
              >
                App editor
              </NavItem>
            </ul>
          </div>
        }
      >
        {view === 'components' ? (
          COMPONENT_GROUPS.map((g) => (
            <SidebarGroup key={g.label} label={g.label} icon={<Icon name={g.icon} />} collapsible>
              {g.items.map((item) => (
                <NavItem
                  key={item.id}
                  href={`?view=components#${item.id}`}
                  title={item.title}
                  current={currentId === item.id}
                  icon={null}
                  onClick={pickSection('components', item.id)}
                >
                  {item.title}
                </NavItem>
              ))}
            </SidebarGroup>
          ))
        ) : (
          <SidebarGroup label="On this page" icon={<Icon name="all" />} collapsible>
            {pageSections.map((s) => (
              <NavItem
                key={s.id}
                href={`?view=${view}#${s.id}`}
                title={s.title}
                current={currentId === s.id}
                icon={isIconName(s.icon) ? <Icon name={s.icon} /> : null}
                onClick={pickSection(view, s.id)}
              >
                {s.title}
              </NavItem>
            ))}
          </SidebarGroup>
        )}
      </Sidebar>
    </WordsProvider>
  )
}

/** Registers every showcase view, component section, and look toggle in CommandsProvider (Ctrl+K). */
export function ShowcaseCommands({
  view,
  section,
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
  view: ViewId
  section: string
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
  const current = componentMeta(section)
  const before = COMPONENT_ITEMS[current.index - 1]
  const after = COMPONENT_ITEMS[current.index + 1]

  for (const v of VIEWS) {
    useCommand({
      id: `showcase.view.${v.id}`,
      label: `Go to ${v.label}`,
      group: 'Views',
      icon: <Icon name={v.icon} />,
      checked: view === v.id,
      keywords: v.id,
      run: () => onGo(v.id),
    })
  }

  useCommand({
    id: 'showcase.component.prev',
    label: before ? `Previous component (${before.title})` : 'Previous component',
    group: 'Navigate',
    keys: '[',
    icon: <Icon name="moveLeft" />,
    when: view === 'components' && Boolean(before),
    run: () => {
      if (before) onGo('components', before.id)
    },
  })

  useCommand({
    id: 'showcase.component.next',
    label: after ? `Next component (${after.title})` : 'Next component',
    group: 'Navigate',
    keys: ']',
    icon: <Icon name="moveRight" />,
    when: view === 'components' && Boolean(after),
    run: () => {
      if (after) onGo('components', after.id)
    },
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
    icon: <Icon name="appearance" />,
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
    keywords: 'builder layout studio',
    run: onOpenEditor,
  })

  for (const item of COMPONENT_ITEMS) {
    useCommand({
      id: `showcase.component.${item.id}`,
      label: item.title,
      group: item.group,
      icon: <Icon name={item.groupIcon} />,
      checked: view === 'components' && section === item.id,
      keywords: `${item.id} ${item.group} ${item.keywords ?? ''}`,
      run: () => onGo('components', item.id),
    })
  }

  return null
}
