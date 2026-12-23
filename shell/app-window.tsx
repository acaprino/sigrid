// The one window of a desktop app: Sigrid's frame with its regions in one order, the views where the width puts them,
// and the keys every app has. An app fills the regions and draws its screen; it draws no frame.
import { useEffect, useState, type ReactNode } from 'react'
import { useMedia, useWords, type SigridCommandId } from '@acaprino/sigrid'
import { Icon, Spacer, type IconName } from '@acaprino/sigrid/primitives'
import {
  APP_SHELL_STEPS,
  AppShell,
  BottomTab,
  BottomTabs,
  DrawerButton,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarButton,
  ToolbarSpacer,
  ToolbarTab,
  ToolbarTabs,
  WindowControls,
} from '@acaprino/sigrid/layout'
import { CommandPalette, formatKeys, KeyHints, useCommand, useCommandPalette, useCommands, type KeyHint } from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, useSnapLayouts, useWindowControls } from '@acaprino/sigrid/tauri'
import { focusContent, useFocusKept } from './focus'
import { ScreenBoundary } from './screen-boundary'
import { useShell } from './shell'

/** A view of the app: a place in the bar, and a command of the palette. */
export interface AppView<Id extends string = string> {
  id: Id
  label: string
  icon: IconName
  /** The name of its command («Go to the graph»). Absent: its label. */
  command?: string
  /** How many things it holds, after its word. */
  count?: number
}

/** The state of the sidebar, as props of Sigrid's `Sidebar`: whether its drawer is open, and whether it is collapsed to its rail. */
export interface SidebarState {
  /** The button that collapses it is at the head. */
  toggle: 'head'
  open: boolean
  onOpenChange: (open: boolean) => void
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
}

export interface AppWindowProps<Id extends string = string> {
  views: readonly AppView<Id>[]
  view: Id
  /** The person chose a view, by its place or by its command. */
  onView: (view: Id) => void
  /**
   * Where the places of the app stand. `bar` (the default): in the title bar, for up to five. `sidebar`: in the `sidebar` the app
   * draws (a `NavItem` for each view, grouped as the app wants, with `onView`), for six or more, or with counts. The window then
   * has one top row (`AppShell top="unified"`): the app over its sidebar, `status` and the tools over the sheet. Under 1200px, where
   * they do not fit beside each other, it keeps the bar with the status under it. Under 620px the sidebar is a drawer. No row of
   * tabs says the same places twice.
   */
  placesIn?: 'bar' | 'sidebar'
  /** The tools of the view in the title bar, before «Commands». */
  tools?: ReactNode
  status?: ReactNode
  /** The `Sidebar`, given its state. The same in every view, so that the bar keeps its places. */
  sidebar?: (state: SidebarState) => ReactNode
  /** Start with the sidebar shrunk to its rail, until the person widens it: their choice is kept. Default false. */
  sidebarStartsCollapsed?: boolean
  /** The `Inspector` of what is selected. */
  inspector?: ReactNode
  /** Where the inspector is docked: at the `end` of the window (the default), or beside the `sidebar`, before the content (Sigrid's `inspectorAt`). */
  inspectorAt?: 'end' | 'sidebar'
  /** The actions on the content, the primary one last. */
  actions?: ReactNode
  /** The line at the start of the foot. A phone has no foot, and a window under 1000px no keys in it. */
  footer?: ReactNode
  /** The keys of the app in the foot, before the shell's: ids of its commands, or keys with their words. */
  hints?: readonly (SigridCommandId | KeyHint)[]
  /** What Ctrl+F does in this view. Absent or null: the view has no search, and the shell says so. */
  search?: (() => void) | null
  /** The name of the content, for screen readers. Absent: the label of the view. */
  contentLabel?: string
  /** The screen. Hold the screens of the views in `Places` (`@acaprino/sigrid/layout`), so that a view left comes back as it was (R15); a screen that must start again has the view as its `key`. */
  children?: ReactNode
}

const SEARCH = 'sigrid.shell.search'

/** A view as a command: from the palette the focus goes to the content, from the bar it stays on the view's place. */
function ViewCommand({ view, checked, run }: { view: AppView; checked: boolean; run: () => void }) {
  const { words } = useShell()
  useCommand({
    id: `sigrid.shell.view.${view.id}`,
    label: view.command ?? view.label,
    group: words.views,
    icon: <Icon name={view.icon} />,
    checked,
    run: () => {
      run()
      focusContent()
    },
  })
  return null
}

/** Whether the sidebar is collapsed, kept in the browser's storage: as the app starts it until the person chooses. */
function useCollapsed(key: string, first: boolean): [boolean, (collapsed: boolean) => void] {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const kept = localStorage.getItem(key)
      return kept === null ? first : kept === 'collapsed'
    } catch {
      return first
    }
  })
  return [collapsed, (next) => {
    setCollapsed(next)
    try {
      localStorage.setItem(key, next ? 'collapsed' : 'open')
    } catch {
      // No storage here: it holds until the page is closed.
    }
  }]
}

/** The collapsed sidebar as a command, where the width lets the person choose. */
function SidebarCommand({ collapsed, onCollapsedChange }: Pick<SidebarState, 'collapsed' | 'onCollapsedChange'>) {
  const { words } = useShell()
  const { collapse, expand } = useWords().sidebar
  const room = useMedia(`(width >= ${APP_SHELL_STEPS.sidebar}px)`)
  useCommand({
    id: 'sigrid.shell.sidebar',
    label: collapse,
    keywords: expand,
    group: words.views,
    icon: <Icon name="sidebarClose" />,
    checked: collapsed,
    when: room,
    run: () => onCollapsedChange(!collapsed),
  })
  return null
}

/**
 * Light or dark at one press, beside «Commands»: it runs the palette's command of the other scheme, so the choice is kept as
 * the palette keeps it, and one made by the system's look becomes the other scheme, chosen.
 */
function SchemeSwitch() {
  const { words, scheme } = useShell()
  const other = scheme === 'dark' ? 'light' : 'dark'
  const command = useCommands().find(({ id }) => id === `sigrid.scheme.${other}`)
  return <ToolbarButton label={other === 'light' ? words.toLight : words.toDark} icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} variant="quiet" onClick={() => command?.run()} />
}

/** The window of the app, with its screen as the children. */
export function AppWindow<Id extends string>({
  views,
  view,
  onView,
  placesIn = 'bar',
  tools,
  status,
  sidebar,
  sidebarStartsCollapsed = false,
  inspector,
  inspectorAt,
  actions,
  footer,
  hints = [],
  search,
  contentLabel,
  children,
}: AppWindowProps<Id>) {
  const { app, words, notify, window: { own }, failed } = useShell()
  const [collapsed, setCollapsed] = useCollapsed(app.storage.sidebar, sidebarStartsCollapsed)
  const commands = useWords().palette.command
  const palette = useCommandPalette()
  const [open, setOpen] = useState(false)
  const controls = useWindowControls({ onError: failed })
  const snap = useSnapLayouts({ command: 'plugin:sigrid|caption', event: 'caption-maximize', onError: failed })

  // From 1000px the keys have room in the foot beside the app's line.
  const keys = useMedia('(width >= 1000px)')
  // The views: in the bar from 860px, at the foot under 620px in a browser, in a row under the bar otherwise.
  const wide = useMedia('(width >= 860px)')
  const narrow = useMedia(`(width < ${APP_SHELL_STEPS.rail}px)`)
  const phone = narrow && !own
  const listed = placesIn === 'sidebar'
  // The one row holds the state and the tools beside each other from 1200px.
  const roomy = useMedia('(width >= 1200px)')
  const oneRow = listed && roomy
  useFocusKept(view, wide, phone, collapsed, oneRow)
  // A drawer left open while resizing must not return over the page when the window narrows again.
  const hasSidebar = Boolean(sidebar)
  useEffect(() => { if (!narrow || !hasSidebar) setOpen(false) }, [narrow, hasSidebar])

  useCommand({
    id: SEARCH,
    label: words.search,
    group: words.views,
    keys: 'Ctrl+F',
    icon: <Icon name="search" />,
    run: () => {
      if (search) search()
      else notify(words.noSearch, { id: SEARCH })
    },
  })
  const go = (next: string): void => {
    setOpen(false)
    onView(next as Id)
  }
  const ViewTab = phone ? BottomTab : ToolbarTab
  // A single string lets Sigrid reserve the bold label's width, keeping the neighbouring controls still.
  const places = views.map(({ id, label, icon, count }) => (
    <ViewTab key={id} value={id} icon={narrow ? <Icon name={icon} /> : undefined}>{count ? `${label} ${count}` : label}</ViewTab>
  ))
  const tabs = phone ? (
    <BottomTabs aria-label={words.views} value={view} onValueChange={go}>{places}</BottomTabs>
  ) : (
    <ToolbarTabs aria-label={words.views} value={view} onValueChange={go} layout={narrow ? 'stacked' : 'inline'}>{places}</ToolbarTabs>
  )
  const navigation = sidebar?.({ toggle: 'head', open, onOpenChange: setOpen, collapsed, onCollapsedChange: setCollapsed })

  const dragProps = own ? DRAG_REGION : undefined
  const windowControls = own ? <WindowControls {...controls} {...snap} /> : undefined
  const brand = <ToolbarBrand name={app.name} />
  const end = (
    <>
      {tools}
      <SchemeSwitch />
      <ToolbarButton label={commands} icon={<Icon name="search" />} shortcut={formatKeys('Ctrl+K')} variant="quiet" onClick={() => palette.setOpen(true)}>{commands}</ToolbarButton>
    </>
  )

  return (
    <>
      {views.map((item) => <ViewCommand key={item.id} view={item} checked={item.id === view} run={() => go(item.id)} />)}
      {navigation ? <SidebarCommand collapsed={collapsed} onCollapsedChange={setCollapsed} /> : null}
      <AppShell
        frame="sheet"
        desktop={own}
        sidebarStorageKey={`${app.storage.sidebar}.width`}
        contentLabel={contentLabel ?? views.find(({ id }) => id === view)?.label ?? app.name}
        top={oneRow ? 'unified' : 'bar'}
        sidebarHead={brand}
        sidebarCollapsed={collapsed}
        onSidebarCollapsedChange={setCollapsed}
        onSidebarOpen={() => setOpen((now) => !now)}
        dragProps={dragProps}
        windowControls={windowControls}
        topStatus={oneRow ? status : undefined}
        topActions={oneRow ? <Toolbar aria-label={app.name}>{end}</Toolbar> : undefined}
        titleBar={oneRow ? undefined : (
          <TitleBar dragProps={dragProps} windowControls={windowControls}>
            <Toolbar aria-label={app.name}>
              {navigation ? <DrawerButton open={open} onOpen={() => setOpen((now) => !now)} /> : null}
              {brand}
              {wide && !listed ? tabs : null}
              <ToolbarSpacer />
              {end}
            </Toolbar>
          </TitleBar>
        )}
        tabs={listed || wide || phone ? undefined : <Toolbar aria-label={words.views}>{tabs}</Toolbar>}
        bottomBar={phone && !listed ? tabs : undefined}
        status={oneRow ? undefined : status}
        sidebar={navigation}
        inspector={inspector}
        inspectorAt={inspectorAt}
        actions={actions}
        footer={phone ? undefined : !keys ? footer : <>{footer}<Spacer /><KeyHints ids={[...hints, ...(search ? [SEARCH as SigridCommandId] : []), { keys: 'F6', label: words.nextRegion }]} /></>}
      >
        <ScreenBoundary of={view}>{children}</ScreenBoundary>
        {/* Inside the frame, so that in a window it opens under the title bar. */}
        <CommandPalette />
      </AppShell>
    </>
  )
}
