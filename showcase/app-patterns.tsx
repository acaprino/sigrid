// Fifteen layout patterns taken from the showcase's example and test apps, as structures alone: neutral content in the
// frame each app chose, so every layout topology in Sigrid can be judged apart from the app and from any theme.
// Fourteen use `FrameShell` (`suite`, `workstation`, `report`, `hud`, `dashboard`, `panels`, `feed`, `spaces`,
// `canvas`, `studio`, `sections`, `scoreboard`, `reading`, `directory`); `explorer` has four columns and is composed on
// `AppShell`.
import * as React from 'react'
import { extendFrame, focusCurrent, type FrameDef, type FrameId } from '../src/index'
import { Badge, Button, Card, Cell, Checkbox, Cluster, Column, Dot, DropdownMenuItem, Heading, Icon, Input, ScrollArea, Sparkline, Text } from '../src/primitives'
import { ArticleHeader, DescriptionList, FormField, Infobox, ItemGroup, ItemList, ItemRow, Metric, OnThisPage, Prose, type MetricDelta } from '../src/components'
import { WidgetGrid, type WidgetGridItem, type WidgetSize } from '../src/widget-grid'
import { Dock, type DockTabParams, type DockviewApi, type IDockviewPanelProps, type SerializedDockview } from '../src/dock'
import {
  AppShell,
  ContentSplit,
  DrawerButton,
  FrameShell,
  Inspector,
  NavItem,
  Panel,
  ReadingLayout,
  Ribbon,
  SelectionToolbar,
  Sidebar,
  SidebarGroup,
  StatusBar,
  StatusCell,
  ToolRail,
  Toolbar,
  ToolbarButton,
  ToolbarSpacer,
  useAppShell,
  type FramePlace,
} from '../src/layout'
import type { ViewId } from './catalog'
import type { ThemeExample } from './theme-page'

export type AppPatternMeta = {
  readonly name: string
  readonly use: string
  readonly usedBy: { readonly app: string; readonly view: ViewId; readonly example?: ThemeExample }
  readonly advice: string
}

export const APP_PATTERNS = {
  explorer: {
    name: 'Explorer',
    use: 'Set a search, see it on a canvas',
    usedBy: { app: 'Atlante', view: 'theme-meridian' },
    advice: 'For a tool that searches a space (a map, a graph, a drawing). The sidebar says where, a narrow form says what to look for, the canvas takes the room that is left and the results are docked at the end. No bar over it: the columns are as tall as the window. Four columns fit no named frame, so it is composed on AppShell.',
  },
  suite: {
    name: 'Suite',
    use: 'Top tabs on a sheet, sidebar on ground',
    usedBy: { app: 'Daodan Studio', view: 'theme-dreamdiver' },
    advice: 'For a desktop suite with up to five main views and secondary groups beside the work sheet. Primary places sit as tabs in the title bar, secondary categories dock on the window ground (`secondaryDock: "sidebar"`), and the status strip heads the sheet. FrameShell frame="suite".',
  },
  workstation: {
    name: 'Workstation',
    use: 'A dense desktop program with menus',
    usedBy: { app: 'Margin Workstation', view: 'theme-margin' },
    advice: 'For a dense program used all day at a desk. The menus are flush in a low bar with the places as tabs after them, the status is under the bar and the keys that work now are at the foot. FrameShell frame="workstation".',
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
    advice: "For an overview read at a glance before the work starts. The places are in the sidebar and the first is the overview: raised tiles on a grid of six columns, each two to six wide, that show more as they grow (a figure, then its trend, then its facts); the rows waiting for review lead to the work. On a phone the grid has two columns. FrameShell frame=\"workspace\".",
  },
  panels: {
    name: 'Panels',
    use: 'A desk the person lays out',
    usedBy: { app: 'Margin Workstation', view: 'theme-margin' },
    advice: 'For a desk watched and worked at once (quotes and orders, sources and output). The first place is a Dock: groups of tabs side by side and one over the other, which the person drags, splits, fills the dock with and floats. Under a narrow width the groups become the tabs of one. FrameShell frame="workstation" with Dock from /dock.',
  },
  feed: {
    name: 'Feed',
    use: 'A personal app, made for the phone',
    usedBy: { app: 'Phazly', view: 'theme-kinetic' },
    advice: 'For an app opened many times a day, mostly on a phone. On a computer a sidebar as tall as the window and no bar; on a phone tabs at the foot, each screen under its own large name. FrameShell frame="feed".',
  },
  spaces: {
    name: 'Spaces',
    use: 'Icon rail beside a searchable sidebar',
    usedBy: { app: 'Orbit Spaces', view: 'theme-ashfall', example: { id: 'spaces', device: 'desktop', place: 'threads' } },
    advice: 'For workspaces grouped into top-level spaces or teams. A persistent icon Rail switches spaces at the far start while a docked Sidebar filters places and channels beside it; at medium width (620–850 px) the secondary column folds into a Drawer so two rails never stack. FrameShell frame="spaces".',
  },
  canvas: {
    name: 'Canvas',
    use: 'App menu, tool rail and bottom dock',
    usedBy: { app: 'Atelier', view: 'theme-dreamdiver', example: { id: 'canvas', device: 'desktop', place: 'artboard' } },
    advice: 'For artboards, spatial tools and media stages that want the full width. Commands live behind one AppMenu button beside the brand, primary places sit in a centred NavDock at the foot, and active tools stand in a vertical ToolRail beside the stage on quiet ground. FrameShell frame="canvas".',
  },
  studio: {
    name: 'Studio',
    use: 'Place switcher, inset search and ribbon',
    usedBy: { app: 'Cut Studio', view: 'theme-meridian', example: { id: 'studio', device: 'desktop', place: 'timeline' } },
    advice: 'For an editing or production workspace where the person stays in one section for a stretch. PlaceSwitcher sits beside the brand on a sheet frame with an inset search bar, a status strip and a tabbed Ribbon of toolbars above the work. FrameShell frame="studio".',
  },
  sections: {
    name: 'Sections',
    use: 'Scrollable strip with summaries',
    usedBy: { app: 'Parcel Desk', view: 'theme-velina', example: { id: 'sections', device: 'desktop', place: 'arriving' } },
    advice: 'For queues or stages that benefit from a one-line summary or actionable count under each destination name. NavStrip runs under the title bar over a page-width column. FrameShell frame="sections".',
  },
  scoreboard: {
    name: 'Scoreboard',
    use: 'Labelled keys over cards on quiet ground',
    usedBy: { app: 'Matchday', view: 'theme-kinetic', example: { id: 'scoreboard', device: 'desktop', place: 'live' } },
    advice: 'For live boards and operations desks where every destination and key action keeps an icon over its word under the title bar, over raised cards on the quiet ground with a status ticker above. FrameShell frame="scoreboard".',
  },
  reading: {
    name: 'Reading',
    use: '65-character prose with docked outline',
    usedBy: { app: 'Almanac', view: 'theme-brera', example: { id: 'reading', device: 'desktop', place: 'article' } },
    advice: 'For handbooks, wikis and long documentation. Sidebar navigation pairs with ReadingLayout: ArticleHeader and 65-character Prose, with OnThisPage and Infobox docked beside the text from 840 px and folded cleanly above and below on narrow screens. FrameShell frame="reading".',
  },
  directory: {
    name: 'Directory (7 places)',
    use: '6+ places, sidebar inspector, selection bar',
    usedBy: { app: 'Archive Directory', view: 'theme-ashfall', example: { id: 'directory', device: 'desktop', place: 'inbox' } },
    advice: 'For back-office directories with more than five destinations. Wide windows dock the Inspector right beside the Sidebar (`inspectorAt="sidebar"`) and reveal a SelectionToolbar at the foot when rows are checked; at 480 px the seven places automatically use a Drawer instead of BottomTabs. FrameShell frame="workspace".',
  },
} as const satisfies Readonly<Record<string, AppPatternMeta>>

export type AppPatternId = keyof typeof APP_PATTERNS

const FRAMES: Record<Exclude<AppPatternId, 'explorer'>, FrameId | FrameDef> = {
  suite: 'suite',
  workstation: 'workstation',
  report: extendFrame('suite', { shell: 'line', bar: 'tall', searchBar: 'inset', foot: 'status', secondaryDock: undefined, tabSeparator: true }),
  hud: 'hud',
  dashboard: 'workspace',
  panels: 'workstation',
  feed: 'feed',
  spaces: 'spaces',
  canvas: 'canvas',
  studio: 'studio',
  sections: 'sections',
  scoreboard: 'scoreboard',
  reading: 'reading',
  directory: 'workspace',
}

const PLACES: readonly FramePlace[] = [
  { id: 'overview', label: 'Overview', icon: 'home', description: 'Main summary', measure: 'full' },
  { id: 'items', label: 'Items', icon: 'all', count: 4, countLabel: 'to review', description: 'Waiting for review' },
  { id: 'activity', label: 'Activity', icon: 'activity', description: 'Recent updates' },
  { id: 'settings', label: 'Settings', icon: 'settings', description: 'Preferences' },
]

const DIRECTORY_SAMPLE_PLACES: readonly FramePlace[] = [
  ...PLACES,
  { id: 'catalog', label: 'Catalog', icon: 'library' },
  { id: 'vendors', label: 'Vendors', icon: 'building' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
]

const RAIL_SPACES: readonly FramePlace[] = [
  { id: 'product', label: 'Product', icon: 'rocket' },
  { id: 'design', label: 'Design', icon: 'layers' },
  { id: 'release', label: 'Release', icon: 'package' },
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

type Tile = WidgetGridItem & {
  figure?: { label: string; value: string; delta: MetricDelta; trend: readonly number[]; facts: readonly (readonly [string, string])[] }
}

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

function Tiles({ label, tiles, onTilesChange, onOpen }: { label: string; tiles: readonly Tile[]; onTilesChange: (tiles: Tile[]) => void; onOpen: (row: number) => void }) {
  return (
    <Column pad="lg">
      <WidgetGrid aria-label={label} items={tiles} onLayoutChange={onTilesChange} rowHeight={160} renderItem={(tile, size) => <TileBody tile={tile} size={size} onOpen={onOpen} />} />
    </Column>
  )
}

const Chosen = React.createContext<readonly [number, (row: number) => void]>([0, () => {}])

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

function layPanels(api: DockviewApi) {
  const side = { initialWidth: Math.min(240, Math.round(api.width / 4)), minimumWidth: 208 }
  api.addPanel({ id: 'main', title: 'Main', component: 'main', params: { icon: 'stats', closable: false } })
  api.addPanel({ id: 'list', title: 'List', component: 'list', params: { icon: 'all' }, position: { referencePanel: 'main', direction: 'left' }, ...side })
  api.addPanel({ id: 'details', title: 'Details', component: 'details', params: { icon: 'info' }, position: { referencePanel: 'main', direction: 'right' }, ...side })
  api.addPanel({ id: 'log', title: 'Log', component: 'log', params: { icon: 'activity' }, position: { direction: 'below' }, initialHeight: 144 })
  api.addPanel({ id: 'history', title: 'History', component: 'history', params: { icon: 'history' }, position: { referencePanel: 'log', direction: 'within' } })
  api.getPanel('log')?.api.setActive()
  api.getPanel('main')?.api.setActive()
}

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

function ExplorerBody({ onMenu, onResults, onNarrow }: { onMenu: () => void; onResults: () => void; onNarrow: (narrow: boolean) => void }) {
  const narrow = useAppShell().sidebar === 'drawer'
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

/** One of the fifteen patterns, live: neutral content in the frame its app chose. */
export function AppPatternFrame({ id, animated }: { id: AppPatternId; animated: boolean }) {
  const [place, setPlace] = React.useState('overview')
  const [space, setSpace] = React.useState('product')
  const [query, setQuery] = React.useState('')
  const [tool, setTool] = React.useState('move')
  const [ribbonTab, setRibbonTab] = React.useState('edit')
  const [pane, setPane] = React.useState<'aside' | 'main'>('main')
  const [checked, setChecked] = React.useState<readonly number[]>([0])
  const [inspectorOpen, setInspectorOpen] = React.useState(true)
  const [tiles, setTiles] = React.useState<readonly Tile[]>(TILES)
  const [desk, setDesk] = React.useState<SerializedDockview>()
  const [item, setItem] = React.useState(0)
  const rows = React.useRef<HTMLDivElement>(null)
  const opened = React.useRef(false)
  React.useEffect(() => {
    if (!opened.current) return
    opened.current = false
    focusCurrent(rows.current)
  }, [place])

  if (id === 'explorer') return <Explorer animated={animated} />

  const activePlaces = id === 'directory' ? DIRECTORY_SAMPLE_PLACES : PLACES
  const label = activePlaces.find((entry) => entry.id === place)?.label ?? 'Overview'
  const chosenRow = ROWS[item] ?? ROWS[0]!
  const quietCards = id === 'canvas' || id === 'scoreboard'

  return (
    <FrameShell
      frame={FRAMES[id]}
      desktop
      brand={id === 'spaces' ? { name: 'App', mark: <Icon name="compass" /> } : 'App'}
      railPlaces={id === 'spaces' ? RAIL_SPACES : undefined}
      railPlace={id === 'spaces' ? space : undefined}
      onRailPlaceChange={id === 'spaces' ? setSpace : undefined}
      places={activePlaces}
      place={place}
      onPlaceChange={setPlace}
      sidebarSearch={id === 'spaces' || id === 'directory'}
      sidebarExtraLabel="Categories"
      sidebarExtra={
        id === 'suite' || id === 'spaces' ? (
          <SidebarGroup label="Groups" icon={<Icon name="folder" />}>
            <NavItem current icon={<Dot color="blue" />} onClick={() => setPlace('overview')}>Core</NavItem>
            <NavItem icon={<Dot color="emerald" />} onClick={() => setPlace('items')}>Review</NavItem>
          </SidebarGroup>
        ) : undefined
      }
      menusLabel="App menu"
      menus={[
        { id: 'file', label: 'File', icon: 'file', items: <DropdownMenuItem>New item</DropdownMenuItem> },
        { id: 'view', label: 'View', icon: 'layout', items: activePlaces.map((entry) => <DropdownMenuItem key={entry.id} onSelect={() => setPlace(entry.id)}>{entry.label}</DropdownMenuItem>) },
      ]}
      keys={
        id === 'scoreboard' ? (
          <ToolbarButton label="Refresh" layout="stacked" keepWord icon={<Icon name="refresh" />}>
            Sync
          </ToolbarButton>
        ) : undefined
      }
      search={
        id === 'report' || id === 'studio' || id === 'dashboard' || id === 'directory'
          ? { label: 'Search', placeholder: 'Search…', value: query, onValueChange: setQuery }
          : undefined
      }
      tools={
        <>
          {id === 'directory' ? (
            <ToolbarButton label="Toggle details" icon={<Icon name="info" />} pressed={inspectorOpen} onClick={() => setInspectorOpen((v) => !v)} animated={animated} />
          ) : null}
          <ToolbarButton label="New item" variant="outline" icon={<Icon name="plus" />} animated={animated}>New</ToolbarButton>
        </>
      }
      status={
        <StatusBar>
          <StatusCell>Saved 2 min ago</StatusCell>
          <StatusCell end tone="success">Online</StatusCell>
        </StatusBar>
      }
      inspectorAt={id === 'directory' ? 'sidebar' : 'end'}
      inspector={
        id === 'directory' ? (
          <Inspector title="Details" open={inspectorOpen} onOpenChange={setInspectorOpen} defaultWidth={220} animated={animated}>
            <Column gap="sm">
              <Text variant="strong">{chosenRow[0]}</Text>
              <Text variant="soft">{chosenRow[1]}</Text>
            </Column>
          </Inspector>
        ) : undefined
      }
      actions={
        id === 'directory' ? (
          <SelectionToolbar
            aria-label="Selected items"
            summary={checked.length > 0 ? `${checked.length} selected` : null}
            clearLabel="Clear selection"
            onClear={() => setChecked([])}
          >
            <ToolbarButton label="Archive selected" variant="default" icon={<Icon name="archive" />} onClick={() => setChecked([])}>
              Archive
            </ToolbarButton>
          </SelectionToolbar>
        ) : undefined
      }
      footer={
        id === 'dashboard' || id === 'feed' || id === 'spaces' || id === 'canvas' || id === 'sections' || id === 'reading' || id === 'directory'
          ? undefined
          : <StatusCell>4 items</StatusCell>
      }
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
      ) : id === 'spaces' ? (
        <ContentSplit
          asideLabel="Items"
          show={pane}
          aside={<Panel title={label} subtitle="4"><Rows label={label} chosen={item} onChoose={(r) => { setItem(r); setPane('main') }} /></Panel>}
        >
          <Column gap="sm" pad="lg">
            <Heading level={3} size="section">{chosenRow[0]}</Heading>
            <Text variant="soft">{chosenRow[1]}</Text>
          </Column>
        </ContentSplit>
      ) : id === 'canvas' ? (
        <Cluster gap="md" pad="md" align="start" wrap={false}>
          <ToolRail aria-label="Stage tools" size="sm">
            {(['move', 'layout', 'penTool', 'comment'] as const).map((icon) => (
              <ToolbarButton key={icon} label={icon} icon={<Icon name={icon} />} pressed={tool === icon} onClick={() => setTool(icon)} animated={animated} />
            ))}
          </ToolRail>
          <Cell grow>
            <Column gap="sm">
              {ROWS.slice(0, 3).map(([title, about, when]) => (
                <Card key={title} title={title} description={about} end={<Badge variant="secondary">{when}</Badge>} />
              ))}
            </Column>
          </Cell>
        </Cluster>
      ) : id === 'studio' ? (
        <Column gap="md" pad="md">
          <Ribbon
            aria-label="Studio tools"
            wrap
            value={ribbonTab}
            onValueChange={setRibbonTab}
            animated={animated}
            tabs={[
              { id: 'edit', label: 'Edit', tools: <><ToolbarButton label="Split" icon={<Icon name="scissors" />}>Split</ToolbarButton><ToolbarButton label="Flag" icon={<Icon name="flag" />}>Flag</ToolbarButton></> },
              { id: 'audio', label: 'Audio', tools: <ToolbarButton label="Voice" icon={<Icon name="mic" />}>Normalise</ToolbarButton> },
            ]}
          />
          <Rows label={label} chosen={item} onChoose={setItem} />
        </Column>
      ) : id === 'reading' ? (
        <Column pad="lg">
          <ReadingLayout
            header={<ArticleHeader headingLevel={3} kicker="Guide" title="A page set on the reading measure" lead="Sixty-five characters wide, with its outline docked beside it where there is room." />}
            index={<OnThisPage items={[{ id: 'pat-read-1', title: 'Measure and margin' }, { id: 'pat-read-2', title: 'Narrow folding' }]} />}
            aside={<Infobox title="Facts" items={[{ name: 'Measure', value: '65 ch' }, { name: 'Beside', value: '840 px' }]} />}
          >
            <Prose size="lg">
              <h2 id="pat-read-1">Measure and margin</h2>
              <p>Long text stays in a steady column so the eye finds the next line without effort.</p>
              <h2 id="pat-read-2">Narrow folding</h2>
              <p>Under 840 pixels the outline folds above the prose and the facts sit below it.</p>
            </Prose>
          </ReadingLayout>
        </Column>
      ) : id === 'directory' ? (
        <ItemList aria-label={label} className="p-2" divided>
          {ROWS.map(([title, about, when], i) => (
            <ItemRow
              key={title}
              control={
                <Checkbox
                  aria-label={`Select ${title}`}
                  checked={checked.includes(i)}
                  onCheckedChange={(on) => setChecked((prev) => (on === true ? [...prev, i] : prev.filter((x) => x !== i)))}
                />
              }
              title={title}
              description={about}
              meta={when}
              current={i === item}
              onClick={() => {
                setItem(i)
                setInspectorOpen(true)
              }}
            />
          ))}
        </ItemList>
      ) : id === 'sections' ? (
        <Column pad="md">
          <ItemList aria-label={label}>
            <ItemGroup title={label} count={ROWS.length} variant="raised">
              {ROWS.map(([title, about, when], i) => (
                <ItemRow key={title} title={title} ledger={{ start: when, text: about }} current={i === item} onClick={() => setItem(i)} />
              ))}
            </ItemGroup>
          </ItemList>
        </Column>
      ) : quietCards ? (
        <Column gap="sm" pad="md">
          {ROWS.slice(0, 3).map(([title, about, when]) => (
            <Card key={title} title={title} description={about} end={<Badge variant="secondary">{when}</Badge>} />
          ))}
        </Column>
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
  const bar = id !== 'explorer' && id !== 'feed' && id !== 'spaces'
  const side = id === 'explorer' || id === 'feed' || id === 'dashboard' || id === 'reading' || id === 'directory' || id === 'suite'
  const sheet = id === 'suite' || id === 'workstation' || id === 'panels' || id === 'studio'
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
    <div className={`flex h-16 w-full flex-col overflow-hidden rounded-md outline-1 -outline-offset-1 outline-(--image-outline) ${sheet ? 'bg-sidebar-paper' : 'bg-paper'}`}>
      {bar ? (
        <div className={`flex shrink-0 items-center gap-1 px-2 ${sheet ? '' : 'border-b border-line'} ${id === 'report' ? 'h-4' : 'h-3'}`}>
          {id === 'canvas' ? <span className="size-1.5 rounded-sm bg-ink/35" /> : null}
          <span className="size-1.5 rounded-sm bg-primary" />
          {id === 'studio' ? (
            <span className="h-1.5 w-5 rounded-sm bg-selected" />
          ) : id === 'hud' || id === 'canvas' || id === 'sections' || id === 'scoreboard' || id === 'reading' ? null : (
            <>
              <span className={`ms-1 h-1 w-3 rounded-sm ${id === 'dashboard' || id === 'directory' ? 'bg-ink/20' : 'bg-accent-mark'}`} />
              <span className="h-1 w-3 rounded-sm bg-ink/20" />
              <span className="h-1 w-3 rounded-sm bg-ink/20" />
            </>
          )}
        </div>
      ) : null}
      {id === 'sections' ? (
        <div className="flex shrink-0 gap-1 border-b border-line px-1 py-0.5">
          <span className="h-1.5 flex-1 rounded-sm bg-selected" />
          <span className="h-1.5 flex-1 rounded-sm bg-paper-2" />
          <span className="h-1.5 flex-1 rounded-sm bg-paper-2" />
        </div>
      ) : id === 'scoreboard' ? (
        <div className="flex shrink-0 gap-1 border-b border-line px-2 py-0.5">
          <span className="h-2 w-3 rounded-sm bg-selected" />
          <span className="h-2 w-3 rounded-sm bg-ink/15" />
          <span className="h-2 w-3 rounded-sm bg-ink/15" />
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {id === 'spaces' ? (
          <div className="flex shrink-0 border-e border-line bg-sidebar-paper">
            <div className="flex w-3 shrink-0 flex-col items-center gap-1 border-e border-sidebar-ink/12 py-1.5">
              <span className="size-1.5 rounded-sm bg-sidebar-selected-accent" />
              <span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
            </div>
            <div className="flex w-6 shrink-0 flex-col gap-1 p-1.5">
              <span className="h-1.5 w-full rounded-sm bg-sidebar-selected" />
              <span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
            </div>
          </div>
        ) : null}
        {side ? (
          <div className={`flex w-7 shrink-0 flex-col gap-1 bg-sidebar-paper p-2 ${sheet ? '' : 'border-e border-line'}`}>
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
        ) : id === 'directory' ? (
          <>
            <div className="flex w-6 shrink-0 flex-col gap-1 border-e border-line p-1.5">
              <span className="h-1.5 w-full rounded-sm bg-ink/30" />
              <span className="h-1 w-2/3 rounded-sm bg-ink/15" />
            </div>
            {lines}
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
          <div className="flex min-w-0 flex-1 flex-col gap-1 border-t border-line bg-paper-2 p-1">
            <div className="flex min-h-0 flex-1 gap-1">
              {pane('w-5 shrink-0')}
              {pane('min-w-0 flex-1')}
              {pane('w-5 shrink-0')}
            </div>
            {pane('h-2.5 shrink-0', 2)}
          </div>
        ) : id === 'canvas' ? (
          <div className="flex min-w-0 flex-1 gap-1 bg-paper-2 p-1.5">
            <span className="w-2.5 shrink-0 rounded-sm bg-raised shadow-xs" />
            <div className="flex flex-1 flex-col gap-1">
              <span className="h-3 rounded-sm bg-raised shadow-xs" />
              <span className="h-3 rounded-sm bg-raised shadow-xs" />
            </div>
          </div>
        ) : id === 'scoreboard' ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1 bg-paper-2 p-1.5">
            <span className="h-3 rounded-sm bg-raised shadow-xs" />
            <span className="h-3 rounded-sm bg-raised shadow-xs" />
          </div>
        ) : id === 'reading' ? (
          <div className="flex min-w-0 flex-1 justify-center gap-2 p-2">
            <div className="flex w-1/2 flex-col gap-1">
              <span className="h-1.5 w-3/4 rounded-sm bg-ink/40" />
              <span className="h-1 w-full rounded-sm bg-ink/15" />
              <span className="h-1 w-5/6 rounded-sm bg-ink/15" />
            </div>
            <div className="flex w-5 flex-col gap-1">
              <span className="h-1 rounded-sm bg-accent-mark" />
              <span className="h-1 rounded-sm bg-ink/15" />
            </div>
          </div>
        ) : (
          <div className={`flex min-w-0 flex-1 flex-col ${sheet ? 'rounded-ss-sm border-s border-t border-line bg-paper' : ''}`}>
            {id === 'studio' ? <span className="mx-2 mt-1 h-2 rounded-sm bg-paper-2" /> : null}
            {lines}
          </div>
        )}
      </div>
      {id === 'canvas' ? (
        <span className="mx-auto mb-0.5 flex shrink-0 gap-1 rounded-sm border border-line bg-raised p-0.5 shadow-xs">
          <span className="size-1 rounded-sm bg-accent-mark" />
          <span className="size-1 rounded-sm bg-ink/25" />
          <span className="size-1 rounded-sm bg-ink/25" />
        </span>
      ) : id === 'workstation' || id === 'report' || id === 'hud' || id === 'panels' || id === 'scoreboard' || id === 'directory' ? (
        <div className="h-2 shrink-0 border-t border-line bg-paper-2" />
      ) : null}
    </div>
  )
}
