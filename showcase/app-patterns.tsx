// Seven layout patterns taken from the showcase's example apps, as structures alone: neutral content in the frame each
// app chose, so the layout can be judged apart from the app and from any theme. Six are a named frame given to
// `FrameShell`; the Explorer has four columns, which no named frame has, and is composed on `AppShell`. The Dashboard
// fills its work area with a bento of tiles (`WidgetGrid`), the Panels with a dock the person arranges (`Dock`).
import * as React from 'react'
import { extendFrame, type FrameDef, type FrameId } from '../src/index'
import { Button, Column, DropdownMenuItem, Heading, Icon, Input, Text } from '../src/primitives'
import { FormField, ItemList, ItemRow, Metric } from '../src/components'
import { WidgetGrid, type WidgetGridItem, type WidgetSize } from '../src/widget-grid'
import { Dock, type DockTabParams, type DockviewApi, type IDockviewPanelProps } from '../src/dock'
import { AppShell, DrawerButton, FrameShell, Inspector, NavItem, Sidebar, SidebarGroup, StatusBar, StatusCell, Toolbar, ToolbarButton, ToolbarSpacer, useAppShell, type FramePlace } from '../src/layout'

export const APP_PATTERNS = {
  explorer: {
    name: 'Explorer',
    use: 'Set a search, see it on a canvas',
    usedBy: { app: 'Atlante', view: 'theme-meridian' },
    advice: 'For a tool that searches a space (a map, a graph, a drawing). The sidebar says where, a narrow form says what to look for, the canvas takes the room that is left and the results are docked at the end. No bar over it: the columns are as tall as the window. Four columns fit no named frame, so it is composed on AppShell.',
  },
  workstation: {
    name: 'Workstation',
    use: 'A dense desktop program with menus',
    usedBy: { app: 'Margin Workstation', view: 'theme-margin' },
    advice: "For a dense program used all day at a desk. The menus are flush in a low bar with the places as tabs after them, the status is under the bar and the keys that work now are at the foot. FrameShell frame=\"workstation\".",
  },
  report: {
    name: 'Report console',
    use: 'Figures and tables at full width',
    usedBy: { app: 'Brera Console', view: 'theme-brera' },
    advice: "For reports read by people who decide. The places are words alone in a tall bar with the search in it, there is no sidebar so the figures have the whole width, and the status is at the foot. The suite frame on lines: extendFrame('suite', { shell: 'line', bar: 'tall', searchBar: 'inset', foot: 'status' }).",
  },
  hud: {
    name: 'Monitor',
    use: 'Watch a system: rail and readings',
    usedBy: { app: 'Relay HUD', view: 'theme-neotokyo' },
    advice: 'For a console that watches something run. The places are a rail of icons, so the readings keep the width; the state is under a low bar and the keys at the foot. FrameShell frame="hud".',
  },
  dashboard: {
    name: 'Dashboard',
    use: 'Figures and charts as tiles of a bento',
    usedBy: { app: 'Venti Workspace', view: 'theme-ashfall' },
    advice: 'For an overview read at a glance before the work starts. The places are in the sidebar, the work area is a bento of raised tiles on a grid of six columns: each tile spans two to six and shows more as it grows (a figure, then its trend, then its rows), and on a phone they stand one under the other. The person drags and resizes them with WidgetGrid; a dashboard nobody rearranges is a Grid with a Cell span={2} for the wide tile, as Venti\'s overview. FrameShell frame="workspace".',
  },
  panels: {
    name: 'Panels',
    use: 'A deck of panels the person arranges',
    usedBy: { app: 'Margin Workstation', view: 'theme-margin' },
    advice: 'For a desk watched and worked at once (quotes and orders, sources and output). The work area is a Dock: panels side by side and one over the other, grouped as tabs, that the person drags, splits, maximizes and floats; under a narrow width the groups become the tabs of one, so each panel has the whole width. The frame stays the workstation\'s: menus and places in a low bar, the status at the foot. FrameShell frame="workstation" with Dock from /dock.',
  },
  feed: {
    name: 'Feed',
    use: 'A personal app, made for the phone',
    usedBy: { app: 'Phazly', view: 'theme-kinetic' },
    advice: 'For an app opened many times a day, mostly on a phone. On a computer a sidebar as tall as the window and no bar; on a phone tabs at the foot, each screen under its own large name. FrameShell frame="feed".',
  },
} as const
export type AppPatternId = keyof typeof APP_PATTERNS

const FRAMES: Record<Exclude<AppPatternId, 'explorer'>, FrameId | FrameDef> = {
  workstation: 'workstation',
  report: extendFrame('suite', { shell: 'line', bar: 'tall', searchBar: 'inset', foot: 'status', secondaryDock: undefined, tabSeparator: true }),
  hud: 'hud',
  dashboard: 'workspace',
  panels: 'workstation',
  feed: 'feed',
}

const PLACES: readonly FramePlace[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'items', label: 'Items', icon: 'all', count: 4, countLabel: 'to review' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const ROWS: readonly (readonly [string, string, string])[] = [
  ['First item', 'What it is about, in a line', 'Today'],
  ['Second item', 'What it is about, in a line', 'Today'],
  ['Third item', 'What it is about, in a line', 'Mon'],
  ['Fourth item', 'What it is about, in a line', 'Sun'],
]

function Rows({ label }: { label: string }) {
  const [chosen, setChosen] = React.useState(0)
  return (
    <ItemList aria-label={label} className="p-2">
      {ROWS.map(([title, about, when], i) => (
        <ItemRow key={title} title={title} description={about} meta={when} current={i === chosen} onClick={() => setChosen(i)} />
      ))}
    </ItemList>
  )
}

const TILES: readonly WidgetGridItem[] = [
  { id: 'first', title: 'Throughput', icon: 'trendUp', span: 2 },
  { id: 'second', title: 'Response', icon: 'clock', span: 2 },
  { id: 'third', title: 'Quality', icon: 'activity', span: 2 },
  { id: 'trend', title: 'Trend', icon: 'stats', span: 4 },
  { id: 'review', title: 'To review', icon: 'all', span: 2 },
]
const SERIES: Record<string, readonly number[]> = {
  first: [12, 14, 13, 16, 15, 18, 17, 20],
  second: [30, 28, 29, 26, 27, 25, 24, 22],
  third: [8, 9, 9, 10, 9, 11, 12, 12],
  trend: [31, 34, 33, 36, 35, 39, 38, 41, 40, 43, 42, 45, 44, 48],
}
/** What each tile measures, and its figure: the tile's title names the area, the label the measure. */
const FIGURES: Record<string, readonly [string, string]> = {
  first: ['Items done', '1,284'],
  second: ['Median reply', '22 min'],
  third: ['Checks passed', '96%'],
  trend: ['Visits', '48.2K'],
}

/** One tile of the bento: a figure that gains its trend when the tile is wide enough, or a few rows to act on. */
function Tile({ item, size }: { item: WidgetGridItem; size: WidgetSize }) {
  if (item.id === 'review') {
    return (
      <ItemList aria-label={item.title} flush>
        {ROWS.slice(0, size === 'small' ? 2 : 3).map(([title, , when]) => (
          <ItemRow key={title} title={title} meta={when} />
        ))}
      </ItemList>
    )
  }
  const [label, value] = FIGURES[item.id] ?? [item.title, '']
  return <Metric variant="plain" label={label} value={value} caption="this week" sparkline={size === 'small' ? undefined : SERIES[item.id]} />
}

/** The Dashboard's work area: the tiles, kept in state so a drag or a resize stays. */
function Tiles() {
  const [items, setItems] = React.useState<WidgetGridItem[]>(() => [...TILES])
  return (
    <Column pad="md">
      <WidgetGrid aria-label="Overview" items={items} onLayoutChange={setItems} rowHeight={160} renderItem={(item, size) => <Tile item={item} size={size} />} />
    </Column>
  )
}

const PanelBody = ({ api }: IDockviewPanelProps<DockTabParams>) => <Rows label={api.title ?? 'Panel'} />
const PanelCanvas = (_: IDockviewPanelProps<DockTabParams>) => (
  <Column pad="md">
    <Text variant="muted">The main panel: a chart, an editor, a view</Text>
  </Column>
)
const PANELS = { body: PanelBody, canvas: PanelCanvas }

function layPanels(api: DockviewApi) {
  api.addPanel({ id: 'main', title: 'Main', component: 'canvas', params: { icon: 'stats', closable: false } })
  api.addPanel({ id: 'list', title: 'List', component: 'body', params: { icon: 'all' }, position: { referencePanel: 'main', direction: 'left' }, initialWidth: 240, minimumWidth: 208 })
  api.addPanel({ id: 'details', title: 'Details', component: 'body', params: { icon: 'info' }, position: { referencePanel: 'main', direction: 'right' }, initialWidth: 240, minimumWidth: 208 })
  api.addPanel({ id: 'log', title: 'Log', component: 'body', params: { icon: 'activity' }, position: { referencePanel: 'main', direction: 'below' }, initialHeight: 160 })
  api.addPanel({ id: 'history', title: 'History', component: 'body', params: { icon: 'history' }, position: { referencePanel: 'log', direction: 'within' } })
  api.getPanel('log')?.api.setActive()
  api.getPanel('main')?.api.setActive()
  // The dock may be laid out before it has its width; the sides keep theirs so the main panel takes the rest.
  requestAnimationFrame(() => {
    for (const id of ['list', 'details']) api.getPanel(id)?.group.api.setSize({ width: 240 })
  })
}

/**
 * The Explorer's work area. Wide, the form stands beside the canvas. Where the frame is narrow there is no bar to hold
 * the way to the places, so a row of its own holds it with the way to the results, and the form stands over the canvas.
 */
function ExplorerBody({ onMenu, onResults, onNarrow }: { onMenu: () => void; onResults: () => void; onNarrow: (narrow: boolean) => void }) {
  const narrow = useAppShell().sidebar === 'drawer'
  // On a narrow frame the results open over the content: they wait for the search instead of covering it.
  React.useEffect(() => {
    onNarrow(narrow)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the change of width moves them
  }, [narrow])
  return (
    <div className={narrow ? 'flex h-full min-h-0 flex-col' : 'flex h-full min-h-0'}>
      {narrow ? (
        <div className="flex shrink-0 border-b border-line px-(--pad-sm) py-1">
          <Toolbar aria-label="Search">
            <DrawerButton onOpen={onMenu} />
            <ToolbarSpacer />
            <ToolbarButton label="Results" variant="outline" onClick={onResults}>Results</ToolbarButton>
          </Toolbar>
        </div>
      ) : null}
      <div className={narrow ? 'shrink-0 border-b border-line' : 'w-56 shrink-0 border-e border-line'}>
        <Column gap="md" pad="md">
          <Heading level={3} size="small">New search</Heading>
          <FormField label="What"><Input defaultValue="Anything" /></FormField>
          {narrow ? null : <FormField label="Where"><Input defaultValue="This area" /></FormField>}
          <Button size="sm" className="self-start" onClick={onResults}>Search</Button>
        </Column>
      </div>
      <div data-slot="sample-canvas" className="flex min-h-0 min-w-0 flex-1 items-center justify-center bg-paper-2">
        <Text variant="muted">The canvas: a map, a graph, a drawing</Text>
      </div>
    </div>
  )
}

/** The Explorer: places, a form, the canvas, the results. */
function Explorer({ animated }: { animated: boolean }) {
  const [place, setPlace] = React.useState('search')
  const [menu, setMenu] = React.useState(false)
  const [results, setResults] = React.useState(true)
  const item = (id: string, icon: React.ComponentProps<typeof Icon>['name'], label: string) => (
    <NavItem key={id} current={place === id} onClick={() => setPlace(id)} icon={<Icon name={icon} />}>
      {label}
    </NavItem>
  )
  return (
    <AppShell
      desktop
      contentLabel="Search"
      sidebar={
        <Sidebar aria-label="Sample navigation" open={menu} onOpenChange={setMenu} animated={animated}>
          <SidebarGroup>
            {item('search', 'search', 'Search')}
            {item('history', 'history', 'History')}
            {item('saved', 'favorite', 'Saved')}
          </SidebarGroup>
          <SidebarGroup label="Recent" icon={<Icon name="history" />}>
            {item('recent-1', 'file', 'First search')}
            {item('recent-2', 'file', 'Second search')}
          </SidebarGroup>
        </Sidebar>
      }
      inspector={
        <Inspector title="Results" open={results} onOpenChange={setResults} defaultWidth={240} animated={animated}>
          <Column gap="md">
            <Metric label="Found" value="128" />
            <Metric label="With details" value="96" />
          </Column>
        </Inspector>
      }
    >
      <ExplorerBody onMenu={() => setMenu(true)} onResults={() => setResults(true)} onNarrow={(narrow) => setResults(!narrow)} />
    </AppShell>
  )
}

/** One of the seven patterns, live: neutral content in the frame its app chose. */
export function AppPatternFrame({ id, animated }: { id: AppPatternId; animated: boolean }) {
  const [place, setPlace] = React.useState('overview')
  const [query, setQuery] = React.useState('')
  if (id === 'explorer') return <Explorer animated={animated} />
  const label = PLACES.find((entry) => entry.id === place)?.label ?? 'Overview'
  return (
    <FrameShell
      frame={FRAMES[id]}
      desktop
      brand="App"
      places={PLACES}
      place={place}
      onPlaceChange={setPlace}
      menusLabel="App menu"
      menus={[
        { id: 'file', label: 'File', items: <DropdownMenuItem>New item</DropdownMenuItem> },
        { id: 'view', label: 'View', items: PLACES.map((entry) => <DropdownMenuItem key={entry.id} onSelect={() => setPlace(entry.id)}>{entry.label}</DropdownMenuItem>) },
      ]}
      search={{ label: 'Search', placeholder: 'Search…', value: query, onValueChange: setQuery }}
      tools={<ToolbarButton label="New item" variant="outline" icon={<Icon name="plus" />} animated={animated}>New</ToolbarButton>}
      status={
        <StatusBar>
          <StatusCell>Saved 2 min ago</StatusCell>
          <StatusCell end tone="success">Online</StatusCell>
        </StatusBar>
      }
      footer={<StatusCell>4 items</StatusCell>}
      pageHead={{ level: 2, title: label }}
      animated={animated}
    >
      {id === 'dashboard' ? (
        <Tiles />
      ) : id === 'panels' ? (
        // The gallery's narrowest frame is 480px, a phone: there the dock is just as wide, so its groups become tabs.
        <div className="h-full">
          <Dock label="Panels" components={PANELS} defaultLayout={layPanels} groupActions={['float', 'maximize']} gap={4} tabsBelow={520} />
        </div>
      ) : (
        <Rows label={label} />
      )}
    </FrameShell>
  )
}

/** A small drawing of an app pattern's regions, shown inside its option before it is chosen. */
export function AppPatternMiniPreview({ id }: { id: AppPatternId }) {
  const bar = id === 'workstation' || id === 'report' || id === 'hud' || id === 'dashboard' || id === 'panels'
  const side = id === 'explorer' || id === 'feed' || id === 'dashboard'
  const tile = (wide: boolean) => <span className={`h-full rounded-sm bg-raised shadow-xs ${wide ? 'col-span-2' : ''}`} />
  const lines = (
    <div className="flex min-w-0 flex-1 flex-col gap-1 p-2">
      <span className="h-2 rounded-sm bg-selected" />
      <span className="h-2 rounded-sm bg-ink/10" />
      <span className="h-2 rounded-sm bg-ink/10" />
    </div>
  )
  return (
    <div className="flex h-16 w-full flex-col overflow-hidden rounded-md bg-paper outline-1 -outline-offset-1 outline-(--image-outline)">
      {bar ? (
        <div className={`flex shrink-0 items-center gap-1 border-b border-line px-2 ${id === 'report' ? 'h-4' : 'h-3'}`}>
          <span className="size-1.5 rounded-sm bg-primary" />
          {id === 'hud' ? null : (
            <>
              <span className="ms-1 h-1 w-3 rounded-sm bg-accent-mark" />
              <span className="h-1 w-3 rounded-sm bg-ink/20" />
              <span className="h-1 w-3 rounded-sm bg-ink/20" />
            </>
          )}
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {side ? (
          <div className="flex w-7 shrink-0 flex-col gap-1 border-e border-line bg-sidebar-paper p-2">
            <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
            <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
            <span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : null}
        {id === 'hud' ? (
          <div className="flex w-3 shrink-0 flex-col items-center gap-1 border-e border-line bg-sidebar-paper py-2">
            <span className="size-1.5 rounded-sm bg-sidebar-selected" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
            <span className="size-1.5 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : null}
        {id === 'explorer' ? (
          <>
            <div className="flex w-6 shrink-0 flex-col gap-1 border-e border-line p-1">
              <span className="h-1.5 rounded-sm bg-ink/15" />
              <span className="h-1.5 rounded-sm bg-ink/15" />
              <span className="h-1.5 w-3 rounded-sm bg-primary" />
            </div>
            <div className="min-w-0 flex-1 bg-paper-2" />
            <div className="flex w-6 shrink-0 flex-col gap-1 border-s border-line p-1">
              <span className="h-1.5 w-full rounded-sm bg-ink/30" />
              <span className="h-1 w-3/4 rounded-sm bg-ink/15" />
            </div>
          </>
        ) : id === 'dashboard' ? (
          <div className="grid min-w-0 flex-1 grid-cols-3 grid-rows-2 gap-1 bg-paper-2 p-1">
            {tile(false)}
            {tile(false)}
            {tile(false)}
            {tile(true)}
            {tile(false)}
          </div>
        ) : id === 'panels' ? (
          <div className="flex min-w-0 flex-1 gap-0.5 bg-paper-2 p-0.5">
            <span className="w-5 shrink-0 rounded-sm bg-paper" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex-1 rounded-sm bg-paper" />
              <span className="h-3 shrink-0 rounded-sm bg-paper" />
            </div>
            <span className="w-5 shrink-0 rounded-sm bg-paper" />
          </div>
        ) : (
          lines
        )}
      </div>
      {id === 'feed' || id === 'explorer' || id === 'dashboard' ? null : <div className="h-2 shrink-0 border-t border-line bg-paper-2" />}
    </div>
  )
}
