// Five layout patterns taken from the showcase's example apps, as structures alone: neutral content in the frame each
// app chose, so the layout can be judged apart from the app and from any theme. Four are a named frame given to
// `FrameShell`; the Explorer has four columns, which no named frame has, and is composed on `AppShell`.
import * as React from 'react'
import { extendFrame, type FrameDef, type FrameId } from '../src/index'
import { Button, Column, DropdownMenuItem, Heading, Icon, Input, Text } from '../src/primitives'
import { FormField, ItemList, ItemRow, Metric } from '../src/components'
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

/** One of the five patterns, live: neutral content in the frame its app chose. */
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
      <Rows label={label} />
    </FrameShell>
  )
}

/** A small drawing of an app pattern's regions, shown inside its option before it is chosen. */
export function AppPatternMiniPreview({ id }: { id: AppPatternId }) {
  const bar = id === 'workstation' || id === 'report' || id === 'hud'
  const side = id === 'explorer' || id === 'feed'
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
        ) : (
          lines
        )}
      </div>
      {id === 'feed' || id === 'explorer' ? null : <div className="h-2 shrink-0 border-t border-line bg-paper-2" />}
    </div>
  )
}
