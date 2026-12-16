// Seven layout patterns taken from the showcase's example apps, as structures alone: neutral content in the frame each
// app chose, so the layout can be judged apart from the app and from any theme. Six are a named frame given to
// `FrameShell`; the Explorer has four columns, which no named frame has, and is composed on `AppShell`. The Dashboard
// opens on a bento of tiles (`WidgetGrid`), the Panels on a dock the person lays out (`Dock`).
import * as React from 'react'
import { extendFrame, focusCurrent, type FrameDef, type FrameId } from '../src/index'
import { Button, Cell, Cluster, Column, DropdownMenuItem, Heading, Icon, Input, ScrollArea, Sparkline, Text } from '../src/primitives'
import { DescriptionList, FormField, ItemList, ItemRow, Metric, type MetricDelta } from '../src/components'
import { WidgetGrid, type WidgetGridItem, type WidgetSize } from '../src/widget-grid'
import { Dock, type DockTabParams, type DockviewApi, type IDockviewPanelProps, type SerializedDockview } from '../src/dock'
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
    use: 'Tiles of figures, read at a glance',
    usedBy: { app: 'Venti Workspace', view: 'theme-ashfall' },
    advice: 'For an overview read at a glance before the work starts. The places are in the sidebar and the first is the overview: raised tiles on a grid of six columns, each two to six wide, that show more as they grow (a figure, then its trend, then its facts); the rows waiting for review lead to the work. Venti\'s overview is such a bento, fixed; Margin\'s Board is one the person drags and resizes, a WidgetGrid as here (without onLayoutChange it stays as laid out). On a phone the grid has two columns: a small tile in one, a wide one across both. FrameShell frame="workspace".',
  },
  panels: {
    name: 'Panels',
    use: 'A desk the person lays out',
    usedBy: { app: 'Margin Workstation', view: 'theme-margin' },
    advice: 'For a desk watched and worked at once (quotes and orders, sources and output). The first place is a Dock: groups of tabs side by side and one over the other, which the person drags, splits, fills the dock with and floats; what is chosen in the list shows in the details, and each panel scrolls on its own. Under a narrow width the groups become the tabs of one, each panel the whole width, and the layout comes back as it was. The frame is the Workstation\'s. FrameShell frame="workstation" with Dock from /dock.',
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

/** The rows of a place, one of them chosen: its own choice, or one shared with another part (`chosen`, `onChoose`). */
function Rows({ label, chosen, onChoose }: { label: string; chosen?: number; onChoose?: (row: number) => void }) {
  const [own, setOwn] = React.useState(0)
  const current = chosen ?? own
  return (
    <ItemList aria-label={label} className="p-2">
      {ROWS.map(([title, about, when], i) => (
        <ItemRow key={title} title={title} description={about} meta={when} current={i === current} onClick={() => (onChoose ?? setOwn)(i)} />
      ))}
    </ItemList>
  )
}

/** A tile of the Dashboard: a figure with its trend and its facts, or (without `figure`) the rows waiting for review. */
type Tile = WidgetGridItem & {
  figure?: { label: string; value: string; delta: MetricDelta; trend: readonly number[]; facts: readonly (readonly [string, string])[] }
}

// The figures first, then the rows to review and the wide tile: in that order a phone's two columns fill row by row.
const TILES: readonly Tile[] = [
  {
    id: 'throughput',
    title: 'Throughput',
    icon: 'trendUp',
    span: 2,
    figure: { label: 'Items done', value: '1,284', delta: { value: '+12%', direction: 'up' }, trend: [12, 14, 13, 16, 15, 18, 17, 20], facts: [['Best day', 'Tue'], ['Target', '1,200']] },
  },
  {
    id: 'response',
    title: 'Response',
    icon: 'clock',
    span: 2,
    figure: { label: 'Median reply', value: '22 min', delta: { value: '−3 min', direction: 'down', tone: 'success' }, trend: [30, 28, 29, 26, 27, 25, 24, 22], facts: [['Slowest', '2 h'], ['Target', '30 min']] },
  },
  {
    id: 'quality',
    title: 'Quality',
    icon: 'activity',
    span: 2,
    figure: { label: 'Checks passed', value: '96%', delta: { value: '+1.2%', direction: 'up' }, trend: [88, 90, 91, 93, 92, 94, 95, 96], facts: [['Failed', '14'], ['Target', '95%']] },
  },
  { id: 'review', title: 'To review', icon: 'all', span: 2 },
  {
    id: 'traffic',
    title: 'Traffic',
    icon: 'stats',
    span: 4,
    figure: { label: 'Visits', value: '48.2K', delta: { value: '+8%', direction: 'up' }, trend: [31, 34, 33, 36, 35, 39, 38, 41, 40, 43, 42, 45, 44, 48], facts: [['Busiest day', 'Thu'], ['From search', '61%']] },
  },
]

/**
 * One tile, at the detail its width allows: small, the figure and its change; medium, its trend beside it; large, its
 * facts too. The tile without a figure holds the first rows waiting for review (a tile grows wider, never taller), each
 * opening its row among the items.
 */
function TileBody({ tile, size, onOpen }: { tile: Tile; size: WidgetSize; onOpen: (row: number) => void }) {
  const { figure } = tile
  if (!figure) {
    return (
      <ItemList aria-label={tile.title} flush>
        {ROWS.slice(0, 2).map(([title, , when], i) => (
          <ItemRow key={title} title={title} meta={when} onClick={() => onOpen(i)} />
        ))}
      </ItemList>
    )
  }
  const metric = <Metric variant="plain" label={figure.label} value={figure.value} delta={figure.delta} />
  if (size === 'small') return metric
  return (
    <Cluster gap="lg" align="end" wrap={false}>
      {metric}
      <Cell grow>
        <Sparkline values={figure.trend} label={`${figure.label}, this week`} area highlightLast height={48} />
      </Cell>
      {size === 'large' ? <DescriptionList values="end" aria-label={`${figure.label}, more`} items={figure.facts.map(([name, value]) => ({ name, value }))} /> : null}
    </Cluster>
  )
}

/** The Dashboard's overview: the tiles, kept by the frame so a drag or a resize outlives a visit to another place. */
function Tiles({ label, tiles, onTilesChange, onOpen }: { label: string; tiles: readonly Tile[]; onTilesChange: (tiles: Tile[]) => void; onOpen: (row: number) => void }) {
  return (
    <Column pad="lg">
      <WidgetGrid aria-label={label} items={tiles} onLayoutChange={onTilesChange} rowHeight={160} renderItem={(tile, size) => <TileBody tile={tile} size={size} onOpen={onOpen} />} />
    </Column>
  )
}

/** The row chosen in the Panels' list, which its details show. */
const Chosen = React.createContext<readonly [number, (row: number) => void]>([0, () => {}])

/** A panel's own scrolling box: the group's tabs stay in place while its rows scroll, each row a stop of Tab. */
function PanelScroll({ children }: { children: React.ReactNode }) {
  return <div className="h-full overflow-y-auto overscroll-contain">{children}</div>
}

function ListPanel(_: IDockviewPanelProps<DockTabParams>) {
  const [chosen, choose] = React.useContext(Chosen)
  return (
    <PanelScroll>
      <Rows label="List" chosen={chosen} onChoose={choose} />
    </PanelScroll>
  )
}

function MainPanel(_: IDockviewPanelProps<DockTabParams>) {
  return (
    <div className="flex h-full items-center justify-center p-4 text-center">
      <Text variant="muted">The main panel: a chart, an editor, a view</Text>
    </div>
  )
}

function DetailsPanel(_: IDockviewPanelProps<DockTabParams>) {
  const [chosen] = React.useContext(Chosen)
  const [title, about, when] = ROWS[chosen] ?? ROWS[0]!
  return (
    <ScrollArea fill pad="md" aria-label={`${title}, details`}>
      <DescriptionList items={[{ name: 'Name', value: title }, { name: 'About', value: about }, { name: 'Updated', value: when }, { name: 'State', value: 'To review' }]} />
    </ScrollArea>
  )
}

/** What happened, newest first: rows only to read, in an area the keys scroll (nothing in it takes the focus). */
function Events({ label, events }: { label: string; events: readonly (readonly [string, string])[] }) {
  return (
    <ScrollArea fill pad="sm" aria-label={`${label}, newest first`}>
      <ItemList aria-label={label}>
        {events.map(([what, when]) => (
          <ItemRow key={what} plain title={what} meta={when} />
        ))}
      </ItemList>
    </ScrollArea>
  )
}

const LOG = [['First item opened', '09:41'], ['Second item saved', '09:12'], ['Third item moved', '08:55'], ['Fourth item added', '08:30']] as const
const HISTORY = [['Fourth item archived', 'Mon'], ['Third item renamed', 'Sun'], ['Second item added', 'Sat']] as const

function LogPanel(_: IDockviewPanelProps<DockTabParams>) {
  return <Events label="Log" events={LOG} />
}

function HistoryPanel(_: IDockviewPanelProps<DockTabParams>) {
  return <Events label="History" events={HISTORY} />
}

const DOCK_COMPONENTS = { list: ListPanel, main: MainPanel, details: DetailsPanel, log: LogPanel, history: HistoryPanel }

/** The Panels' first layout: the list, the main panel and the details side by side, the log and its history under all three. */
function layPanels(api: DockviewApi) {
  // A quarter of the dock at most, and never so little that a side's tab is cut.
  const side = { initialWidth: Math.min(240, Math.round(api.width / 4)), minimumWidth: 208 }
  api.addPanel({ id: 'main', title: 'Main', component: 'main', params: { icon: 'stats', closable: false } })
  api.addPanel({ id: 'list', title: 'List', component: 'list', params: { icon: 'all' }, position: { referencePanel: 'main', direction: 'left' }, ...side })
  api.addPanel({ id: 'details', title: 'Details', component: 'details', params: { icon: 'info' }, position: { referencePanel: 'main', direction: 'right' }, ...side })
  api.addPanel({ id: 'log', title: 'Log', component: 'log', params: { icon: 'activity' }, position: { direction: 'below' }, initialHeight: 144 })
  api.addPanel({ id: 'history', title: 'History', component: 'history', params: { icon: 'history' }, position: { referencePanel: 'log', direction: 'within' } })
  api.getPanel('log')?.api.setActive()
  api.getPanel('main')?.api.setActive()
}

/**
 * The Panels' first place: the dock, its layout kept by the frame while another place is shown. The gallery's
 * narrowest frame is 480px, a phone, where the dock is 480px wide too: its groups turn into tabs under 520px.
 */
function Desk({ layout, onLayoutChange }: { layout: SerializedDockview | undefined; onLayoutChange: (layout: SerializedDockview) => void }) {
  const chosen = React.useState(0)
  return (
    <Chosen.Provider value={chosen}>
      <div className="h-full">
        <Dock components={DOCK_COMPONENTS} layout={layout} onLayoutChange={onLayoutChange} defaultLayout={layPanels} groupActions={['float', 'maximize']} gap={4} tabsBelow={520} />
      </div>
    </Chosen.Provider>
  )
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
  const [tiles, setTiles] = React.useState<readonly Tile[]>(TILES)
  const [desk, setDesk] = React.useState<SerializedDockview>()
  // A row opened from the Dashboard's tile is the one chosen among the items, and the focus goes to it.
  const [item, setItem] = React.useState(0)
  const rows = React.useRef<HTMLDivElement>(null)
  const opened = React.useRef(false)
  React.useEffect(() => {
    if (!opened.current) return
    opened.current = false
    focusCurrent(rows.current)
  }, [place])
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
      // Venti and Phazly have nothing at the foot of the window.
      footer={id === 'dashboard' || id === 'feed' ? undefined : <StatusCell>4 items</StatusCell>}
      pageHead={{ level: 2, title: label }}
      animated={animated}
    >
      {id === 'dashboard' && place === 'overview' ? (
        <Tiles
          label={label}
          tiles={tiles}
          onTilesChange={setTiles}
          onOpen={(row) => {
            setItem(row)
            opened.current = true
            setPlace('items')
          }}
        />
      ) : id === 'panels' && place === 'overview' ? (
        <Desk layout={desk} onLayoutChange={setDesk} />
      ) : (
        <div ref={rows}>
          <Rows label={label} {...(place === 'items' && { chosen: item, onChoose: setItem })} />
        </div>
      )}
    </FrameShell>
  )
}

/** A small drawing of an app pattern's regions, shown inside its option before it is chosen. */
export function AppPatternMiniPreview({ id }: { id: AppPatternId }) {
  const bar = id === 'workstation' || id === 'report' || id === 'hud' || id === 'dashboard' || id === 'panels'
  const side = id === 'explorer' || id === 'feed' || id === 'dashboard'
  const tile = (wide: boolean) => <span className={`h-full rounded-sm bg-raised shadow-xs ${wide ? 'col-span-2' : ''}`} />
  const pane = (size: string, tabs = 1) => (
    <span className={`flex gap-0.5 rounded-sm border border-line bg-paper p-0.5 ${size}`}>
      {Array.from({ length: tabs }, (_, i) => <span key={i} className={`h-0.5 w-2 rounded-sm ${i === 0 ? 'bg-ink/30' : 'bg-ink/15'}`} />)}
    </span>
  )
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
              {/* The current place, where the places are in the bar; the Dashboard's bar holds menus only. */}
              <span className={`ms-1 h-1 w-3 rounded-sm ${id === 'dashboard' ? 'bg-ink/20' : 'bg-accent-mark'}`} />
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
            {tile(false)}
            {tile(true)}
          </div>
        ) : id === 'panels' ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1 bg-paper-2 p-1">
            <div className="flex min-h-0 flex-1 gap-1">
              {pane('w-5 shrink-0')}
              {pane('min-w-0 flex-1')}
              {pane('w-5 shrink-0')}
            </div>
            {pane('h-2.5 shrink-0', 2)}
          </div>
        ) : (
          lines
        )}
      </div>
      {id === 'feed' || id === 'explorer' || id === 'dashboard' ? null : <div className="h-2 shrink-0 border-t border-line bg-paper-2" />}
    </div>
  )
}
