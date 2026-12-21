// A trial page for a classic desktop program: a menu bar and a labelled toolbar drawn from the registry of commands, a
// status bar in cells, and a dock of panels the person arranges (a tree, tables, a chart, a feed, figures), each
// opened and closed from the View menu, with a detail beside them; the layout is kept between visits. `?look=classic` (the default) is the dense chrome; `?look=plain` is the same
// app with the toolkit's usual bar, to compare. `?scheme=light|dark`, `?env=prod` for the cell that must not be missed.
import './full-window.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { applyDensity, applyFont, colorPalette, densityWith, type ThemeDef } from '../src/index'
import { Badge, Dot, Heading, Icon, Text } from '../src/primitives'
import { DataTable, type DataColumn } from '../src/table'
import { AppShell, Inspector, StatusBar, StatusCell, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, WindowControls } from '../src/layout'
import { ConfirmButton, DescriptionList, Disclosure, Empty, ItemList, ItemRow, Metric, Steps, Tree, type StepItem, type TreeNode } from '../src/components'
import { LineChart } from '../src/chart'
import { CommandMenubar, CommandToolbarItems, CommandsProvider, KeyHints, useCommand, useSchemeCommands, type CommandMenu, type CommandToolbarNode } from '../src/assemblies'
import { Dock, DockTab, type DockviewApi, type IDockviewPanelHeaderProps, type IDockviewPanelProps } from '../src/dock'
import type { IconName } from '../src/icons'

const params = new URLSearchParams(location.search)
const classic = params.get('look') !== 'plain'
const production = params.get('env') === 'prod'
const scheme = params.get('scheme')
if (scheme === 'light' || scheme === 'dark') localStorage.setItem('chrome-lab.scheme', scheme)

// Warm paper and one blue accent, with square corners: the look of a trading terminal, as a theme of the engine.
const THEME: ThemeDef = { ...colorPalette({ id: 'ledger', label: 'Ledger', color: '#0b62c4' }), hue: 85, chroma: 0.006, shape: 'sharp' }
// Menu rows of 24px and controls of 28px: the measures of a classic desktop program, at the floor the toolkit allows.
const DENSE = densityWith('compact', { id: 'dense', label: 'Dense', control: { md: 28, sm: 24, xs: 24 }, pad: { md: 10, sm: 8, xs: 6 }, row: { height: 24, pad: 2 } })

type Service = { name: string; region: string; state: 'Running' | 'Degraded' | 'Stopped'; checks: number; latency: number; restarts: number; seen: string }
const TONE = { Running: 'success', Degraded: 'warning', Stopped: 'danger' } as const
const SERVICES: readonly Service[] = [
  { name: 'gateway', region: 'eu-west-1', state: 'Running', checks: 5, latency: 12, restarts: 0, seen: '09:41:07' },
  { name: 'scheduler', region: 'eu-west-1', state: 'Running', checks: 5, latency: 31, restarts: 1, seen: '09:41:06' },
  { name: 'ledger-writer', region: 'eu-south-1', state: 'Degraded', checks: 3, latency: 184, restarts: 3, seen: '09:40:58' },
  { name: 'notifier', region: 'eu-south-1', state: 'Running', checks: 5, latency: 22, restarts: 0, seen: '09:41:07' },
  { name: 'archive', region: 'eu-west-1', state: 'Stopped', checks: 0, latency: 0, restarts: 7, seen: '09:12:44' },
  { name: 'reports', region: 'eu-west-1', state: 'Running', checks: 4, latency: 48, restarts: 0, seen: '09:41:05' },
  { name: 'auth', region: 'eu-south-1', state: 'Running', checks: 5, latency: 9, restarts: 0, seen: '09:41:07' },
]

// Columns with a width each, so the table is laid out by its columns: text at the start, figures at the end in
// tabular digits, the unit in the heading and not in every cell.
const COLUMNS: readonly DataColumn<Service>[] = [
  { id: 'name', header: 'Service', cell: (row) => row.name, sortValue: (row) => row.name, grow: true, minWidth: 140 },
  { id: 'region', header: 'Region', cell: (row) => row.region, sortValue: (row) => row.region },
  { id: 'state', header: 'State', cell: (row) => <span className="inline-flex items-center gap-2"><Dot tone={TONE[row.state]} />{row.state}</span>, sortValue: (row) => row.state },
  { id: 'checks', header: 'Checks', align: 'end', cell: (row) => `${row.checks} / 5`, sortValue: (row) => row.checks },
  { id: 'latency', header: 'Latency (ms)', align: 'end', cell: (row) => (row.latency ? row.latency : '—'), sortValue: (row) => row.latency },
  { id: 'restarts', header: 'Restarts', align: 'end', cell: (row) => row.restarts, sortValue: (row) => row.restarts },
]
const WIDTHS = { region: 110, state: 120, checks: 96, latency: 120, restarts: 96 }

// The checks a service passes in order, as steps: those passed are done, the next one is the one awaited, the rest are
// owed. A stopped service failed at the first.
const CHECKS = ['Process up', 'Port open', 'Health endpoint', 'Latency under the line', 'Queue drained']
const checkSteps = (service: Service): StepItem[] =>
  CHECKS.map((label, index) => ({
    label,
    status: index < service.checks ? 'done' : index > service.checks ? 'todo' : service.state === 'Stopped' ? 'error' : 'running',
    ...(index === service.checks && service.state === 'Degraded' ? { meta: `${service.latency} ms`, description: 'Waiting for 150 ms or less' } : {}),
  }))

type Incident = { id: string; service: string; severity: 'High' | 'Low'; what: string; opened: string }
const INCIDENTS: readonly Incident[] = [
  { id: 'INC-204', service: 'ledger-writer', severity: 'Low', what: 'Write latency above 150 ms', opened: '09:32' },
  { id: 'INC-203', service: 'archive', severity: 'High', what: 'Process exits at start', opened: '09:12' },
]
const INCIDENT_COLUMNS: readonly DataColumn<Incident>[] = [
  { id: 'id', header: 'Id', cell: (row) => row.id, sortValue: (row) => row.id },
  { id: 'severity', header: 'Severity', cell: (row) => <Badge tone={row.severity === 'High' ? 'danger' : 'warning'}>{row.severity}</Badge>, sortValue: (row) => row.severity },
  { id: 'service', header: 'Service', cell: (row) => row.service, sortValue: (row) => row.service },
  { id: 'what', header: 'What', cell: (row) => row.what, grow: true, minWidth: 160 },
  { id: 'opened', header: 'Opened', align: 'end', cell: (row) => row.opened, sortValue: (row) => row.opened },
]
const INCIDENT_WIDTHS = { id: 90, severity: 100, service: 130, opened: 80 }

const REGIONS: readonly TreeNode[] = ['eu-west-1', 'eu-south-1'].map((region) => ({
  id: region,
  name: region,
  icon: 'globe',
  count: SERVICES.filter((service) => service.region === region && service.state !== 'Running').length,
  children: SERVICES.filter((service) => service.region === region).map((service) => ({ id: service.name, name: service.name, icon: 'service', meta: service.state === 'Running' ? undefined : service.state })),
}))

const LATENCY = ['09:35', '09:36', '09:37', '09:38', '09:39', '09:40', '09:41'].map((minute, index) => ({ minute, median: [20, 22, 21, 26, 31, 29, 27][index]!, slowest: [61, 64, 70, 118, 171, 190, 184][index]! }))

const FEED = [
  { id: 'f1', tone: 'warning', title: 'ledger-writer is degraded', description: 'Write latency 184 ms, above the 150 ms line', time: '09:40' },
  { id: 'f2', tone: 'success', title: 'scheduler restarted', description: 'Back in 4 s, no job lost', time: '09:38' },
  { id: 'f3', tone: 'danger', title: 'archive stopped', description: 'Exit code 137 at start, seventh time', time: '09:12' },
  { id: 'f4', tone: 'neutral', title: 'ada.moretti signed in', description: 'From the office network', time: '09:02' },
] as const

type PanelId = 'regions' | 'services' | 'incidents' | 'jobs' | 'latency' | 'feed' | 'figures'
// `near`: the panels whose group a panel joins when it is opened again, the first one open.
const PANELS: Record<PanelId, { title: string; short: string; icon: IconName; near: readonly PanelId[]; keys?: string }> = {
  regions: { title: 'Regions', short: 'Regions', icon: 'structure', near: [], keys: 'Ctrl+1' },
  services: { title: 'Services', short: 'Services', icon: 'service', near: ['incidents', 'jobs'], keys: 'Ctrl+2' },
  incidents: { title: 'Incidents', short: 'Incidents', icon: 'alert', near: ['services', 'jobs'], keys: 'Ctrl+3' },
  jobs: { title: 'Jobs', short: 'Jobs', icon: 'tasks', near: ['services', 'incidents'] },
  latency: { title: 'Latency', short: 'Latency', icon: 'stats', near: [] },
  feed: { title: 'Live feed', short: 'Feed', icon: 'feed', near: ['figures'] },
  figures: { title: 'Figures', short: 'Figures', icon: 'calculator', near: ['feed'] },
}
const PANEL_IDS = Object.keys(PANELS) as PanelId[]
const isPanelId = (id: string): id is PanelId => Object.prototype.hasOwnProperty.call(PANELS, id)
const LAYOUT_KEY = 'chrome-lab.layout'

/** Opens a panel where it lives: in the group of a panel near it, or at the side of the layout. */
function openPanel(api: DockviewApi, id: PanelId, position?: Parameters<DockviewApi['addPanel']>[0]['position']) {
  const near = PANELS[id].near.find((other) => api.getPanel(other))
  api.addPanel({ id, title: PANELS[id].title, component: 'panel', params: { icon: PANELS[id].icon }, position: position ?? (near ? { referencePanel: near, direction: 'within' } : undefined) })
}

// The layout a new person gets, and the one Reset layout gives back.
function lay(api: DockviewApi) {
  openPanel(api, 'regions')
  openPanel(api, 'services', { referencePanel: 'regions', direction: 'right' })
  openPanel(api, 'incidents')
  openPanel(api, 'jobs')
  openPanel(api, 'feed', { referencePanel: 'services', direction: 'right' })
  openPanel(api, 'latency', { referencePanel: 'services', direction: 'below' })
  openPanel(api, 'figures', { referencePanel: 'feed', direction: 'below' })
  api.getPanel('regions')?.group.api.setSize({ width: 220 })
  api.getPanel('feed')?.group.api.setSize({ width: 320 })
  api.getPanel('services')?.api.setActive()
}

function savedLayout(): unknown {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

/** What the panels draw and count: the app's state, read by each panel and tab where Dockview puts it. */
const LabPanels = React.createContext<{ draw: (id: PanelId) => React.ReactNode; counts: Partial<Record<PanelId, number>> }>({ draw: () => null, counts: {} })

function LabPanel({ api }: IDockviewPanelProps) {
  const { draw } = React.useContext(LabPanels)
  return isPanelId(api.id) ? draw(api.id) : null
}

function LabTab(props: IDockviewPanelHeaderProps) {
  const { counts } = React.useContext(LabPanels)
  return <DockTab {...props} count={isPanelId(props.api.id) ? counts[props.api.id] : undefined} />
}

const COMPONENTS = { panel: LabPanel }

const MENUS: readonly CommandMenu[] = [
  { id: 'file', label: 'File', items: [{ kind: 'command', id: 'file.export' }, { kind: 'separator' }, { kind: 'command', id: 'file.signOut' }] },
  {
    id: 'view',
    label: 'View',
    items: [
      ...PANEL_IDS.map((id) => ({ kind: 'checkbox', id: `view.panel.${id}` }) as const),
      { kind: 'separator' },
      { kind: 'checkbox', id: 'view.failing' },
      { kind: 'choice', label: 'Look', ids: ['sigrid.scheme.system', 'sigrid.scheme.light', 'sigrid.scheme.dark'] },
      { kind: 'separator' },
      { kind: 'command', id: 'view.resetLayout' },
    ],
  },
  { id: 'tools', label: 'Tools', items: [{ kind: 'checkbox', id: 'tools.mute' }, { kind: 'separator' }, { kind: 'command', id: 'tools.refresh' }] },
  { id: 'service', label: 'Service', items: [{ kind: 'command', id: 'service.reconnect' }, { kind: 'command', id: 'service.disconnect' }] },
  { id: 'help', label: 'Help', items: [{ kind: 'command', id: 'help.about' }] },
]

const TOOLS: readonly CommandToolbarNode[] = [
  ...(['regions', 'services', 'incidents', 'latency', 'feed', 'figures'] as const).map((id) => ({ kind: 'toggle', id: `view.panel.${id}`, label: PANELS[id].short }) as const),
  { kind: 'separator' },
  { kind: 'toggle', id: 'view.failing', label: 'Failing' },
  { kind: 'toggle', id: 'tools.mute', label: 'Mute' },
  { kind: 'command', id: 'tools.refresh', label: 'Refresh' },
  { kind: 'command', id: 'service.reconnect', label: 'Reconnect' },
]

/** One command for each panel: on while the panel is in the layout, and a press opens it where it lives or closes it. */
function PanelCommand({ id, open, onToggle }: { id: PanelId; open: boolean; onToggle: (id: PanelId) => void }) {
  const panel = PANELS[id]
  useCommand({ id: `view.panel.${id}`, label: panel.title, group: 'Panels', keys: panel.keys, icon: <Icon name={panel.icon} />, checked: open, run: () => onToggle(id) })
  return null
}

function Lab() {
  const [dock, setDock] = React.useState<DockviewApi | null>(null)
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set())
  const [kept] = React.useState(savedLayout)
  const [failing, setFailing] = React.useState(false)
  const [muted, setMuted] = React.useState(false)
  const [connected, setConnected] = React.useState(params.get('link') !== 'down')
  const [chosen, setChosen] = React.useState<string | null>('ledger-writer')
  const [restarted, setRestarted] = React.useState<string | null>(null)
  useSchemeCommands({ theme: THEME, storageKey: 'chrome-lab.scheme' })
  React.useLayoutEffect(() => {
    applyDensity(document.documentElement, classic ? DENSE : 'normal')
    applyFont(document.documentElement, 'plex')
  }, [])

  const shown = failing ? SERVICES.filter((service) => service.state !== 'Running') : SERVICES
  const service = SERVICES.find((item) => item.name === chosen)
  const counts: Partial<Record<PanelId, number>> = { services: shown.length, incidents: INCIDENTS.length }

  // Which panels are open, for the checks of the View menu: read from the dock at every panel added or closed.
  React.useEffect(() => {
    if (!dock) return
    const read = () => setOpen(new Set(dock.panels.map((item) => item.id)))
    read()
    const subscriptions = [dock.onDidAddPanel(read), dock.onDidRemovePanel(read), dock.onDidLayoutFromJSON(read)]
    return () => subscriptions.forEach((subscription) => subscription.dispose())
  }, [dock])

  const togglePanel = (id: PanelId) => {
    if (!dock) return
    const there = dock.getPanel(id)
    if (there) there.api.close()
    else openPanel(dock, id)
  }

  useCommand({ id: 'file.export', label: 'Export as CSV', group: 'File', keys: 'Ctrl+E', icon: <Icon name="download" />, run: () => {} })
  useCommand({ id: 'file.signOut', label: 'Sign out', group: 'File', icon: <Icon name="signOut" />, run: () => {} })
  useCommand({ id: 'view.failing', label: 'Only failing services', group: 'View', keys: 'Ctrl+Shift+F', icon: <Icon name="filter" />, checked: failing, run: () => setFailing((on) => !on) })
  // The way back from any layout: it is in the menu, outside the panels, so it is there when every panel is closed.
  useCommand({ id: 'view.resetLayout', label: 'Reset layout', group: 'View', icon: <Icon name="layout" />, run: () => { if (dock) { dock.clear(); lay(dock) } } })
  useCommand({ id: 'tools.mute', label: 'Mute alerts', group: 'Tools', keys: 'Ctrl+M', icon: <Icon name="notifications" />, checked: muted, run: () => setMuted((on) => !on) })
  useCommand({ id: 'tools.refresh', label: 'Refresh now', group: 'Tools', keys: 'F5', icon: <Icon name="refresh" />, run: () => {} })
  // Can be done only while the link is down: dimmed in the menu, in the bar and in the palette alike.
  useCommand({ id: 'service.reconnect', label: 'Reconnect', group: 'Service', icon: <Icon name="link" />, when: !connected, run: () => setConnected(true) })
  useCommand({ id: 'service.disconnect', label: 'Disconnect', group: 'Service', icon: <Icon name="offline" />, when: connected, run: () => setConnected(false) })
  useCommand({ id: 'help.about', label: 'About', group: 'Help', icon: <Icon name="help" />, run: () => {} })

  const panel = (id: PanelId): React.ReactNode => {
    switch (id) {
      case 'regions':
        return <Tree aria-label="Regions and services" nodes={REGIONS} defaultExpanded={['eu-west-1', 'eu-south-1']} selected={chosen} onSelect={(picked, node) => { if (!node.children) setChosen(picked) }} fill />
      case 'services':
        return <DataTable aria-label="Services" columns={COLUMNS} rows={shown} rowId={(row) => row.name} current={chosen} onRowPress={(row) => setChosen(row.name)} resizable columnLines={classic} defaultColumnWidths={WIDTHS} fill />
      case 'incidents':
        return <DataTable aria-label="Incidents" columns={INCIDENT_COLUMNS} rows={INCIDENTS} rowId={(row) => row.id} onRowPress={(row) => setChosen(row.service)} resizable columnLines={classic} defaultColumnWidths={INCIDENT_WIDTHS} fill />
      case 'jobs':
        return <Empty title="No job is running" description="A job shows here from its start to its last line." />
      case 'latency':
        return (
          <div className="p-3">
            <LineChart aria-label="Latency of ledger-writer by minute, in milliseconds" data={LATENCY} xKey="minute" height={170} series={[{ key: 'median', label: 'Median' }, { key: 'slowest', label: 'Slowest 5%', dashed: true }]} referenceLines={[{ value: 150, label: 'Line' }]} formatValue={(value) => `${value} ms`} />
          </div>
        )
      case 'feed':
        return (
          <ItemList aria-label="Live feed">
            {FEED.map((item) => (
              <ItemRow key={item.id} leading={<Dot tone={item.tone} />} title={item.title} description={item.description} meta={item.time} />
            ))}
          </ItemList>
        )
      case 'figures':
        return (
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-3">
            <Metric variant="plain" label="Running" value="5 of 7" />
            <Metric variant="plain" label="Open incidents" value={INCIDENTS.length} />
            <Metric variant="plain" label="Median latency" value="27 ms" delta={{ value: '+4 ms', direction: 'up', tone: 'danger' }} />
            <Metric variant="plain" label="Restarts today" value={11} delta={{ value: '+3', direction: 'up', tone: 'danger' }} />
          </div>
        )
    }
  }

  const controls = <WindowControls maximized={false} onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
  const titleBar = classic ? (
    <TitleBar size="compact" windowControls={controls} className="gap-0">
      <span aria-hidden="true" className="ms-3 me-1 flex size-4 items-center justify-center bg-primary text-2xs leading-none font-semibold text-primary-foreground">F</span>
      <CommandMenubar aria-label="Application menu" variant="flush" windowKeys menus={MENUS} />
      <Toolbar aria-label="Window"><ToolbarSpacer /></Toolbar>
    </TitleBar>
  ) : (
    <TitleBar windowControls={controls}>
      <Toolbar aria-label="Fleet">
        <ToolbarBrand name="Fleet" />
        <CommandMenubar aria-label="Application menu" menus={MENUS} />
        <ToolbarSpacer />
        <CommandToolbarItems items={TOOLS} iconOnly />
      </Toolbar>
    </TitleBar>
  )

  return (
    <AppShell
      desktop
      contentLabel="Panels"
      className="h-full"
      titleBar={titleBar}
      tabs={classic ? (
        <Toolbar aria-label="Main toolbar" className="py-1">
          <CommandToolbarItems items={TOOLS} layout="stacked" />
        </Toolbar>
      ) : undefined}
      status={connected ? undefined : (
        <>
          <Dot tone="warning" />
          <Text variant="strong">The link to the fleet is down.</Text>
          <span>What you see is from 09:41:07. Service › Reconnect tries again.</span>
        </>
      )}
      inspector={
        <Inspector
          open={service !== undefined}
          onOpenChange={(open) => { if (!open) setChosen(null) }}
          title={service?.name ?? ''}
          footer={service ? (
            <ConfirmButton size="sm" disabled={!connected} confirmLabel={`Restart ${service.name}?`} onConfirm={() => setRestarted(service.name)}>
              <Icon name="rotate-right" /> Restart
            </ConfirmButton>
          ) : undefined}
        >
          {service ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Badge tone={TONE[service.state]}>{service.state}</Badge>
                <Text variant="note">{service.region}</Text>
              </div>
              <div className="flex flex-col gap-2">
                <Heading size="label">Checks · {service.checks} of 5</Heading>
                <Steps aria-label={`Checks of ${service.name}`} steps={checkSteps(service)} current={-1} />
              </div>
              {restarted === service.name ? <Text variant="note">Restart asked at 09:41:12.</Text> : null}
              <Disclosure label="Details" defaultOpen>
                <DescriptionList
                  items={[
                    { name: 'Latency', value: service.latency ? `${service.latency} ms` : '—' },
                    { name: 'Restarts', value: String(service.restarts) },
                    { name: 'Last seen', value: service.seen },
                  ]}
                />
              </Disclosure>
              <Disclosure label="History" summary="3 events">
                <DescriptionList items={[{ name: '09:40', value: 'Degraded' }, { name: '09:38', value: 'Restarted' }, { name: '08:02', value: 'Deployed 2.4.1' }]} />
              </Disclosure>
            </div>
          ) : null}
        </Inspector>
      }
      footer={classic ? (
        <StatusBar>
          <StatusCell tone={production ? 'danger' : 'neutral'}>{production ? 'PROD' : 'DEV'}</StatusCell>
          <StatusCell tone={connected ? 'neutral' : 'warning'}>
            <Dot tone={connected ? 'success' : 'warning'} />
            {connected ? 'Connected' : 'Reconnecting'}
          </StatusCell>
          <StatusCell>ada.moretti</StatusCell>
          <StatusCell>{shown.length} services</StatusCell>
          <StatusCell end mono>09:41:07 UTC</StatusCell>
          <StatusCell mono>v2.4.1</StatusCell>
        </StatusBar>
      ) : (
        <>
          <span>{connected ? 'Connected' : 'Reconnecting'} · {shown.length} services</span>
          <KeyHints aria-label="Keys" ids={['view.panel.services', 'tools.refresh']} />
        </>
      )}
    >
      {PANEL_IDS.map((id) => (
        <PanelCommand key={id} id={id} open={open.has(id)} onToggle={togglePanel} />
      ))}
      <LabPanels.Provider value={{ draw: panel, counts }}>
        <Dock
          label="Panels"
          components={COMPONENTS}
          defaultTabComponent={LabTab}
          layout={kept}
          defaultLayout={lay}
          onLayoutChange={(layout) => localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout))}
          onReady={setDock}
        />
      </LabPanels.Provider>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <CommandsProvider>
    <Lab />
  </CommandsProvider>,
)
