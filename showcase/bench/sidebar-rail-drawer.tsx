// Isolated bench for `DrawerButton`, `MorphIcon`, `Drawer`, `Sidebar`, `SidebarGroup`, `SidebarRow`,
// `SidebarAccount`, `Rail`, `Panel`, `StatusBar`, and `StatusCell` (zero inline styles, zero custom classes,
// single solid primary button on the page (R3), zero nested raised cards (R4)).
import * as React from 'react'
import {
  Avatar,
  Button,
  Cell,
  Cluster,
  Column,
  Count,
  Dot,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuHeader,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Heading,
  Icon,
  MorphIcon,
  Progress,
  Separator,
  Text,
  type IconName,
} from '../../src/primitives'
import { ItemList, ItemRow, SearchField } from '../../src/components'
import {
  AppShellContext,
  Drawer,
  DrawerButton,
  NavItem,
  Panel,
  Rail,
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarRow,
  WorkspaceSwitcher,
  StatusBar,
  StatusCell,
  Toolbar,
  ToolbarBrand,
  type AppShellLayout,
} from '../../src/layout'

type DrawerPlaceId = 'inbox' | 'today' | 'projects' | 'completed'
type SidebarPlaceId = 'inbox' | 'tasks' | 'projects' | 'roadmap' | 'specs' | 'archive'
type RailPlaceId = 'home' | 'inbox' | 'activity' | 'threads' | 'settings'

type QueueJob = {
  readonly id: string
  readonly title: string
  readonly detail: string
  readonly failing: boolean
}

const DOCKED_SHELL: AppShellLayout = { sidebar: 'full', inspector: 'docked' }

const DRAWER_LABELS: Readonly<Record<DrawerPlaceId, string>> = {
  inbox: 'Inbox',
  today: 'Today',
  projects: 'Projects',
  completed: 'Completed',
}

const RAIL_PLACES: readonly { readonly id: RailPlaceId; readonly label: string; readonly icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'activity', label: 'Activity', icon: 'stats' },
  { id: 'threads', label: 'Threads', icon: 'threads' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const QUEUE_JOBS: readonly QueueJob[] = [
  { id: 'build', title: 'Build assets', detail: 'Bundle dist entries and stylesheets', failing: false },
  { id: 'contrast', title: 'Verify contrast', detail: 'Failed on dark sidebar badge token', failing: true },
  { id: 'archive', title: 'Sign archive', detail: 'Generate release tarball checksums', failing: false },
]

export default function SidebarRailDrawerBench() {
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [drawerPlace, setDrawerPlace] = React.useState<DrawerPlaceId>('inbox')

  const [sidebarPlace, setSidebarPlace] = React.useState<SidebarPlaceId>('inbox')
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [workspace, setWorkspace] = React.useState('studio')
  const spaces = (
    <WorkspaceSwitcher aria-label="Workspace" value={workspace} onValueChange={setWorkspace} workspaces={[
      { id: 'studio', label: 'Studio Venti', icon: <Icon name="layers" /> },
      { id: 'home', label: 'Personal', icon: <Icon name="home" /> },
      { id: 'guest', label: 'Guest', disabled: true },
    ]} />
  )
  const [sidebarInboxCount, setSidebarInboxCount] = React.useState(5)
  const [projectsExpanded, setProjectsExpanded] = React.useState(false)
  const [rowActions, setRowActions] = React.useState(0)
  const [accountAction, setAccountAction] = React.useState('none')
  const [accountAlerts, setAccountAlerts] = React.useState(0)

  const [railPlace, setRailPlace] = React.useState<RailPlaceId>('home')

  const [panelQuery, setPanelQuery] = React.useState('')
  const [panelFilter, setPanelFilter] = React.useState<'all' | 'failing'>('all')
  const [selectedJob, setSelectedJob] = React.useState('build')
  const [panelApplies, setPanelApplies] = React.useState(0)

  const [statusSyncs, setStatusSyncs] = React.useState(0)
  const [syncProgress, setSyncProgress] = React.useState(40)

  const filteredJobs = React.useMemo(() => {
    const q = panelQuery.trim().toLowerCase()
    return QUEUE_JOBS.filter((job) => {
      if (panelFilter === 'failing' && !job.failing) return false
      if (q !== '' && !job.title.toLowerCase().includes(q) && !job.detail.toLowerCase().includes(q)) return false
      return true
    })
  }, [panelFilter, panelQuery])

  const railCurrent = RAIL_PLACES.find((item) => item.id === railPlace) ?? RAIL_PLACES[0]!
  const syncTone = syncProgress === 70 ? 'warning' : 'success'
  const syncLabel = syncProgress === 100 ? 'Synced' : syncProgress === 70 ? 'Syncing' : 'Connected'

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Sidebar, rail and drawer bench</Heading>
        <Text variant="muted" data-testid="nav-bench-telemetry">
          drawer:{String(drawerOpen)} drawerPlace:{drawerPlace} sidebarPlace:{sidebarPlace} sidebarCollapsed:{String(sidebarCollapsed)} inboxCount:{sidebarInboxCount} railPlace:{railPlace} rowActions:{rowActions} accountAction:{accountAction} accountAlerts:{accountAlerts} panelApplies:{panelApplies} statusSyncs:{statusSyncs} syncProgress:{syncProgress}
        </Text>
      </Column>

      {/* 1. DrawerButton and standalone MorphIcon inherit the motion settings. */}
      <Column gap="md" data-testid="drawer-section">
        <Heading level={2}>Drawer button and morph icon</Heading>
        <Column gap="sm">
          <Toolbar aria-label="Drawer controls">
            <DrawerButton
              always
              open={drawerOpen}
              onOpen={() => setDrawerOpen((open) => !open)}
            />
            <ToolbarBrand name="Studio" page={DRAWER_LABELS[drawerPlace]} />
          </Toolbar>
          <Cluster gap="sm" align="center" data-testid="morph-standalone-wrap">
            <MorphIcon name="plus" active={drawerOpen} />
            <Text variant="note">
              Drawer state: {drawerOpen ? 'open' : 'closed'} · Place: {DRAWER_LABELS[drawerPlace]}
            </Text>
          </Cluster>
        </Column>

        <Drawer
          aria-label="Workspace drawer"
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          search
          header={
            <SidebarRow
              leading={<Icon name="layers" />}
              end={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Drawer quick add"
                  onClick={() => setRowActions((n) => n + 1)}
                >
                  <Icon name="plus" />
                </Button>
              }
            >
              Workspace menu
            </SidebarRow>
          }
          footer={
            <>
              <SidebarRow>No network: what you write waits here until the connection is back.</SidebarRow>
              <SidebarAccount
                name="Elena Rossi"
                description="elena@studio.example"
                onClick={() => setAccountAction('drawer-account')}
              />
            </>
          }
        >
          <SidebarGroup label="Main" icon={<Icon name="inbox" />}>
            <NavItem
              current={drawerPlace === 'inbox'}
              icon={<Icon name="inbox" />}
              end={<Count value={6} label={(n) => (n === 1 ? 'unread item' : 'unread items')} />}
              onClick={() => setDrawerPlace('inbox')}
            >
              Inbox
            </NavItem>
            <NavItem
              current={drawerPlace === 'today'}
              icon={<Icon name="now" />}
              end={<Count value={3} label={(n) => (n === 1 ? 'task due' : 'tasks due')} />}
              onClick={() => setDrawerPlace('today')}
            >
              Today
            </NavItem>
            <NavItem
              current={drawerPlace === 'projects'}
              icon={<Icon name="folder" />}
              onClick={() => setDrawerPlace('projects')}
            >
              Projects
            </NavItem>
          </SidebarGroup>
          <SidebarGroup label="Archive" icon={<Icon name="archive" />} collapsible defaultOpen={false}>
            <NavItem
              current={drawerPlace === 'completed'}
              icon={<Icon name="check" />}
              onClick={() => setDrawerPlace('completed')}
            >
              Completed
            </NavItem>
          </SidebarGroup>
        </Drawer>
      </Column>

      <Separator decorative />

      {/* 2. Docked Sidebar with SidebarRow header, search, SidebarGroup (collapsible + actions), NavItem + Count, and SidebarAccount */}
      <Column gap="md" data-testid="sidebar-section">
        <Heading level={2}>Sidebar navigation</Heading>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSidebarInboxCount((n) => (n > 0 ? n - 1 : 5))}
          >
            Clear one unread
          </Button>
        </Cluster>
        <Column align="start" gap="sm" data-testid="sidebar-host">
          <AppShellContext.Provider value={DOCKED_SHELL}>
            <Sidebar
              aria-label="Primary sidebar"
              collapsed={sidebarCollapsed}
              onCollapsedChange={setSidebarCollapsed}
              defaultWidth={196}
              minWidth={180}
              maxWidth={260}
              search="adaptive"
              railHeader={spaces}
              animated
              header={
                <SidebarRow
                  end={
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label="New workspace item"
                      onClick={() => setRowActions((n) => n + 1)}
                    >
                      <Icon name="plus" />
                    </Button>
                  }
                >
                  {spaces}
                </SidebarRow>
              }
              footer={
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <SidebarAccount
                      name="Elena Rossi"
                      description="elena@studio.example"
                      animated
                      end={
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Account alerts"
                          onClick={() => setAccountAlerts((n) => n + 1)}
                        >
                          <Icon name="notifications" />
                        </Button>
                      }
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="top" align="start">
                    <DropdownMenuHeader
                      leading={<Avatar name="Elena Rossi" size="sm" decorative />}
                      title="Elena Rossi"
                      lines={['@elena', 'elena@studio.example']}
                    />
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setAccountAction('profile')}>
                      <Icon name="profile" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setAccountAction('preferences')}>
                      <Icon name="settings" />
                      Preferences
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setAccountAction('sign-out')}>
                      <Icon name="signOut" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            >
              <SidebarGroup label="Workspace" icon={<Icon name="inbox" />}>
                <NavItem
                  railIndicator
                  current={sidebarPlace === 'inbox'}
                  icon={<Icon name="inbox" />}
                  end={
                    <Count
                      value={sidebarInboxCount}
                      label={(n) => (n === 1 ? 'unread message' : 'unread messages')}
                    />
                  }
                  onClick={() => setSidebarPlace('inbox')}
                >
                  Inbox
                </NavItem>
                <NavItem
                  current={sidebarPlace === 'tasks'}
                  icon={<Icon name="tasks" />}
                  end={<Count value={4} label={(n) => (n === 1 ? 'open task' : 'open tasks')} />}
                  onClick={() => setSidebarPlace('tasks')}
                >
                  Tasks
                </NavItem>
                <NavItem
                  current={sidebarPlace === 'projects'}
                  icon={<Icon name="folder" />}
                  expanded={projectsExpanded}
                  onExpandedChange={setProjectsExpanded}
                  items={
                    <NavItem level={1} current={sidebarPlace === 'roadmap'} icon={<Icon name="file" />} onClick={() => setSidebarPlace('roadmap')}>
                      Roadmap
                    </NavItem>
                  }
                  onClick={() => setSidebarPlace('projects')}
                >
                  Projects
                </NavItem>
              </SidebarGroup>
              <SidebarGroup
                label="Library"
                rail="menu"
                icon={<Icon name="folder" />}
                collapsible
                defaultOpen
                actions={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Add to library"
                    onClick={() => setRowActions((n) => n + 1)}
                  >
                    <Icon name="plus" />
                  </Button>
                }
              >
                <NavItem
                  current={sidebarPlace === 'specs'}
                  icon={<Icon name="file" />}
                  onClick={() => setSidebarPlace('specs')}
                >
                  Specs
                </NavItem>
                <NavItem
                  current={sidebarPlace === 'archive'}
                  icon={<Icon name="archive" />}
                  onClick={() => setSidebarPlace('archive')}
                >
                  Archive
                </NavItem>
              </SidebarGroup>
            </Sidebar>
          </AppShellContext.Provider>
        </Column>
      </Column>

      <Separator decorative />

      {/* 3. Standalone icon Rail */}
      <Column gap="md" data-testid="rail-section">
        <Heading level={2}>Icon rail</Heading>
        <Cluster gap="md" align="start" wrap>
          <Rail
            aria-label="Spaces rail"
            animated
            header={
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Rail quick create"
                onClick={() => setRowActions((n) => n + 1)}
              >
                <Icon name="plus" />
              </Button>
            }
            footer={
              <SidebarAccount
                name="Marco Bianchi"
                onClick={() => setAccountAction('rail-account')}
              />
            }
          >
            {RAIL_PLACES.map((item) => (
              <NavItem
                key={item.id}
                current={railPlace === item.id}
                icon={<Icon name={item.icon} />}
                onClick={() => setRailPlace(item.id)}
              >
                {item.label}
              </NavItem>
            ))}
          </Rail>
          <Cell grow>
            <Column gap="xs" data-testid="rail-summary">
              <Text variant="strong">Active space: {railCurrent.label}</Text>
              <Text variant="muted">
                Compact icon rail that keeps its icons and accessible labels at every viewport width.
              </Text>
            </Column>
          </Cell>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 4. Panel (header/tools/body/footer — holds the ONLY solid button on the page, R3) and StatusBar + StatusCell */}
      <Column gap="md" data-testid="panel-status-section">
        <Heading level={2}>Panel and status bar</Heading>
        <Panel
          level={3}
          title="Release queue"
          contextualActions
          details={{ label: 'Build source', children: 'Main branch' }}
          subtitle={`${filteredJobs.length === 1 ? '1 item' : `${filteredJobs.length} items`} · ${panelFilter}`}
          actions={
            <Button
              variant="outline"
              size="sm"
              aria-pressed={panelFilter === 'failing'}
              onClick={() => setPanelFilter((f) => (f === 'all' ? 'failing' : 'all'))}
            >
              Failing only
            </Button>
          }
          tools={
            <>
              <SearchField
                variant="inset"
                value={panelQuery}
                onValueChange={setPanelQuery}
                aria-label="Filter queue"
                placeholder="Filter queue"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPanelQuery('')
                  setPanelFilter('all')
                }}
              >
                Reset
              </Button>
            </>
          }
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setPanelQuery('')}>
                Clear
              </Button>
              <Button size="sm" onClick={() => setPanelApplies((n) => n + 1)}>
                Apply queue
              </Button>
            </>
          }
        >
          <Column pad="lg" gap="sm">
            {filteredJobs.length > 0 ? (
              <ItemList aria-label="Release items">
                {filteredJobs.map((job) => (
                  <ItemRow
                    key={job.id}
                    title={job.title}
                    description={job.detail}
                    current={selectedJob === job.id}
                    onClick={() => setSelectedJob(job.id)}
                  />
                ))}
              </ItemList>
            ) : (
              <Text variant="muted" role="status">
                No matching queue items
              </Text>
            )}
          </Column>
        </Panel>

        <Column pad="lg" data-testid="status-bar-wrap">
          <StatusBar aria-label="Session status">
            <StatusCell>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setStatusSyncs((n) => n + 1)
                  setSyncProgress((p) => (p >= 100 ? 40 : Math.min(100, p + 30)))
                }}
              >
                <Icon name="refresh" />
                Sync
              </Button>
            </StatusCell>
            <StatusCell tone={syncTone}>
              <Dot tone={syncTone} />
              <Text role="status" aria-live="polite">
                {syncLabel}
              </Text>
            </StatusCell>
            <StatusCell>
              <Progress
                inline
                size="sm"
                value={syncProgress}
                aria-label="Sync progress"
                showValue
              />
            </StatusCell>
            <StatusCell tone="warning">2 warnings</StatusCell>
            <StatusCell end mono>
              v0.0.41
            </StatusCell>
          </StatusBar>
        </Column>
      </Column>
    </Column>
  )
}
