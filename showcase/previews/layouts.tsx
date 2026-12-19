// Compact thumbnails of the shell parts and navigation controls in their resting states.
import type { ReactNode } from 'react'
import {
  AppMenu, Breadcrumbs, HistoryButtons, FullscreenMenu, NavDock, NavStrip, PlaceSwitcher, Ribbon, SelectionToolbar, ToolbarMenu, ToolbarSplitButton, ToolRail,
  AppShellContext, BottomTab, BottomTabs, CoverLayout, DocumentTab, DocumentTabs, DrawerButton,
  NavItem, NavList, NavPages, PageHead, PillBar, Rail, SheetPile, Sidebar, SidebarAccount, SidebarGroup,
  MultiPane, ThemeShell, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarPager, ToolbarSpacer, WorkspaceSwitcher,
  ToolbarTab, ToolbarTabs, WindowControls,
} from '../../src/layout'
import { Button, Card, Cluster, Column, Count, DropdownMenuItem, Heading, Icon, Text } from '../../src/primitives'
import { SAMPLE_PICTURE } from '../demos/shared'
import { DayStrip } from '../../src/components'
import { DocumentMenus } from '../interaction-examples'

const noop = () => {}
const fullFrame = { sidebar: 'full', inspector: 'docked' } as const
const destinations = [
  { value: 'inbox', label: 'Inbox', icon: <Icon name="inbox" /> },
  { value: 'archive', label: 'Archive', icon: <Icon name="archive" /> },
  { value: 'saved', label: 'Saved', icon: <Icon name="pin" /> },
] as const
const rows = destinations.map(({ value, label, icon }) =>
  <NavItem key={value} current={value === 'inbox'} icon={icon}>{label}</NavItem>,
)
const message = (
  <Column gap="xs">
    <Text variant="strong">Project brief</Text>
    <Text variant="note">Ready for your review.</Text>
  </Column>
)

const nav = { 'aria-label': 'Folders', places: destinations.map(({ value, ...place }) => ({ ...place, id: value })), value: 'inbox', onValueChange: noop }
const marks = <><ToolbarButton label="Bold" icon={<Icon name="bold" />} pressed /><ToolbarButton label="Italic" icon={<Icon name="italic" />} /></>
const options = <DropdownMenuItem>New folder</DropdownMenuItem>

export const layoutPreviews = {
  'app-menu': <Toolbar aria-label="Files"><AppMenu label="File manager" menus={[{ id: 'new', label: 'New', items: options }]} /><ToolbarBrand name="Files" /></Toolbar>,
  'toolbar-menu': <Toolbar aria-label="File actions"><ToolbarMenu label="Sort">{options}</ToolbarMenu><ToolbarSpacer /><ToolbarSplitButton label="New" menuLabel="Other formats" onClick={noop}>{options}</ToolbarSplitButton></Toolbar>,
  'tool-rail': <Cluster align="center"><ToolRail aria-label="Formatting">{marks}<ToolbarMenu label="Text size" icon={<Icon name="more" />} iconOnly><DropdownMenuItem>Large</DropdownMenuItem></ToolbarMenu></ToolRail>{message}</Cluster>,
  ribbon: <Ribbon aria-label="Text tools" value="format" onValueChange={noop} tabs={[{ id: 'format', label: 'Format', tools: marks }, { id: 'size', label: 'Size', tools: null }]} />,
  'selection-toolbar': <SelectionToolbar aria-label="Files" summary="2 selected" clearLabel="Clear selection" onClear={noop}><ToolbarButton label="Pin" icon={<Icon name="pin" />} /></SelectionToolbar>,
  'fullscreen-menu': <FullscreenMenu {...nav} trigger="pill" animated={false} />,
  'nav-dock': <NavDock {...nav} />,
  'nav-strip': <NavStrip {...nav} places={nav.places.slice(0, 2)} />,
  'place-switcher': <Toolbar aria-label="Studio"><PlaceSwitcher {...nav} /></Toolbar>,
  breadcrumbs: <Column gap="xs"><Toolbar aria-label="Folders"><HistoryButtons aria-label="Visit history" entries={['Files', 'Artwork']} index={1} onNavigate={noop} /></Toolbar><Breadcrumbs items={[{ id: 'files', label: 'Files' }, { id: 'print', label: 'Artwork' }]} onNavigate={noop} /></Column>,
  'theme-shell': (
    <div className="h-28 w-full overflow-hidden rounded-lg border border-line bg-paper">
      <ThemeShell
        frame="suite"
        brand="Ops"
        places={[
          { id: 'today', label: 'Today', icon: 'now' },
          { id: 'inbox', label: 'Inbox', icon: 'inbox' },
          { id: 'activity', label: 'Activity', icon: 'activity' },
        ]}
        place="today"
        onPlaceChange={noop}
        status={<Text variant="caption">Synced · 2 due</Text>}
        className="h-full"
      >
        <Column pad="sm">{message}</Column>
      </ThemeShell>
    </div>
  ),
  places: (
    <div className="flex h-28 w-full overflow-hidden rounded-lg border border-line bg-paper">
      <NavList aria-label="Places" className="w-28 shrink-0 p-1">{rows}</NavList>
      <Column gap="xs" pad="sm">
        <Text variant="strong">Inbox</Text>
        <Text variant="note">Kept as it was left</Text>
      </Column>
    </div>
  ),
  'cover-layout': (
    <div className="h-32 w-full overflow-hidden rounded-lg border border-line bg-paper">
      <CoverLayout picture={SAMPLE_PICTURE} alt="" ink="dark" name="Farther" title="Walk a quiet path." headingLevel={2}>
        <Button size="xs" className="w-full">Continue</Button>
      </CoverLayout>
    </div>
  ),
  menubar: <DocumentMenus />,
  toolbar: (
    <div className="w-full overflow-hidden rounded-lg border border-line bg-paper">
      <TitleBar size="compact" windowControls={<WindowControls onMinimize={noop} onClose={noop} />}>
        <Toolbar aria-label="Project tools">
          <ToolbarBrand name="Projects" />
        </Toolbar>
      </TitleBar>
      <Toolbar aria-label="File actions">
        <ToolbarButton label="Search" icon={<Icon name="search" />} />
        <ToolbarSpacer />
        <ToolbarButton label="New file" variant="outline" icon={<Icon name="plus" />}>New file</ToolbarButton>
      </Toolbar>
    </div>
  ),
  'composition-panes': (
    <div className="h-28 w-full overflow-hidden rounded-lg border border-line bg-paper">
      <MultiPane columns={[
        { id: 'files', label: 'Files', defaultWidth: 96, minWidth: 84, children: <NavList aria-label="Files"><NavItem icon={<Icon name="file" />} current>Brief</NavItem><NavItem icon={<Icon name="file" />}>Notes</NavItem></NavList> },
        { id: 'document', label: 'Document', grow: true, minWidth: 96, children: <Column pad="sm">{message}</Column> },
        { id: 'info', label: 'Details', defaultWidth: 88, minWidth: 80, children: <Column pad="sm"><Text variant="note">Today</Text></Column> },
      ]} />
    </div>
  ),
  sidebar: (
    <AppShellContext.Provider value={fullFrame}>
      <Sidebar aria-label="Mailboxes" width={156} minWidth={120} resizable={false} animated={false}>
        <SidebarGroup label="Mail" icon={<Icon name="mail" />}>{rows}</SidebarGroup>
      </Sidebar>
    </AppShellContext.Provider>
  ),
  'sidebar-controls': (
    <div className="w-full overflow-hidden rounded-lg bg-sidebar-paper">
      <WorkspaceSwitcher aria-label="Workspace" workspaces={[{ id: 'studio', label: 'Studio' }, { id: 'home', label: 'Personal' }]} value="studio" onValueChange={noop} />
      <SidebarAccount name="Ada Moretti" description="ada.moretti@example.com" />
      <Toolbar aria-label="Files navigation">
        <DrawerButton always onOpen={noop} />
        <ToolbarBrand name="Files" />
      </Toolbar>
    </div>
  ),
  rail: (
    <div className="flex items-center gap-3">
      <Rail aria-label="Mailboxes" animated={false} className="rounded-lg">{rows}</Rail>
      {message}
    </div>
  ),
  drawer: (
    // The drawer surface is drawn in the tile. The real Drawer portals out of it and takes focus.
    <div className="flex w-full overflow-hidden rounded-lg bg-paper-2">
      <AppShellContext.Provider value={fullFrame}>
        <Sidebar aria-label="Open drawer" width={122} minWidth={112} resizable={false} animated={false} className="shadow-sm">
          <SidebarGroup>{rows}</SidebarGroup>
        </Sidebar>
      </AppShellContext.Provider>
      <Column gap="xs" pad="sm">
        <Heading size="small">Inbox</Heading>
        <Text variant="note">Project brief</Text>
      </Column>
    </div>
  ),
  'nav-list': (
    <div className="w-full">
      <NavList aria-label="Mailboxes">
        <NavItem current icon={<Icon name="inbox" />} end={<Count value={4} />}>Inbox</NavItem>
        <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
        <NavItem icon={<Icon name="pin" />}>Saved</NavItem>
      </NavList>
    </div>
  ),
  'toolbar-tabs': (
    <div className="w-full">
      <ToolbarTabs aria-label="Views" value="list" onValueChange={noop} scrollTopOnReselect={false}>
        <ToolbarTab value="list" icon={<Icon name="all" />}>List</ToolbarTab>
        <ToolbarTab value="board" icon={<Icon name="column" />}>Board</ToolbarTab>
      </ToolbarTabs>
    </div>
  ),
  'bottom-tabs': (
    <div className="w-full overflow-hidden rounded-lg bg-paper">
      <Column pad="sm">{message}</Column>
      <BottomTabs aria-label="Mailboxes" value="inbox" onValueChange={noop} scrollTopOnReselect={false}>
        {destinations.map(({ value, label, icon }) => <BottomTab key={value} value={value} icon={icon}>{label}</BottomTab>)}
      </BottomTabs>
    </div>
  ),
  'page-head': (
    <div className="w-full overflow-hidden rounded-lg">
      <PageHead level={2} title="Week of walks" description="2 – 8 November">
        <DayStrip aria-label="Day" value="tue" onValueChange={noop} items={[{ value: 'mon', label: 'Mon' }, { value: 'tue', label: 'Tue', today: true }, { value: 'wed', label: 'Wed' }, { value: 'thu', label: 'Thu' }, { value: 'fri', label: 'Fri' }]} />
      </PageHead>
    </div>
  ),
  'document-tabs': (
    <div className="w-full overflow-hidden rounded-lg bg-paper">
      <DocumentTabs aria-label="Open files" appearance="attached" value="brief" onValueChange={noop} onAdd={noop} animated={false}>
        <DocumentTab value="brief" icon={<Icon name="file" />} onClose={noop}>Brief</DocumentTab>
        <DocumentTab value="notes" icon={<Icon name="file" />} onClose={noop}>Notes</DocumentTab>
      </DocumentTabs>
    </div>
  ),
  'nav-pages': (
    <div className="flex h-28 w-full flex-col overflow-hidden rounded-lg border border-line bg-paper">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2 text-xs text-ink-soft">
        <Icon name="back" className="size-3.5 text-ink-mute" />
        <span>Projects</span>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-1 px-3 py-2">
        <Heading size="small" level={3}>Project brief</Heading>
        <Text variant="note">Ready for your review.</Text>
      </div>
    </div>
  ),
  'pill-bar': (
    <div className="w-full">
      <PillBar aria-label="Mailboxes" items={destinations} value="inbox" onValueChange={noop} scrollTopOnReselect={false} animated={false} className="static" />
    </div>
  ),
  'sheet-pile': (
    <div className="h-32 w-full overflow-hidden rounded-lg bg-paper">
      <SheetPile aria-label="Project steps" items={[{ value: 'plan', title: 'Plan', icon: <Icon name="tasks" /> }, { value: 'review', title: 'Review', icon: <Icon name="check" />, tone: 'soft' }]} value="plan" onValueChange={noop} animated={false}>
        <Column pad="sm">{message}</Column>
      </SheetPile>
    </div>
  ),
  'toolbar-pager': (
    <Card pad="sm">
      <Cluster gap="md">
        <Text variant="strong">Messages</Text>
        <ToolbarPager position={2} total={6} direction="horizontal" onPrevious={noop} onNext={noop} />
      </Cluster>
    </Card>
  ),
} as const satisfies Record<string, ReactNode>
