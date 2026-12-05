// A trial page for the chrome of a classic desktop program: a menu bar and a labelled toolbar drawn from the registry
// of commands, and a status bar in cells. `?look=classic` (the default) is the dense chrome; `?look=plain` is the same
// app with the toolkit's usual bar, to compare. `?scheme=light|dark`, `?env=prod` for the cell that must not be missed.
import './run.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { applyDensity, applyFont, colorTheme, densityWith, type ThemeDef } from '../src/index'
import { Badge, Dot, Icon, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, type BadgeTone } from '../src/primitives'
import { AppShell, Inspector, StatusBar, StatusCell, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, WindowControls } from '../src/layout'
import { DescriptionList } from '../src/components'
import { CommandMenubar, CommandToolbarItems, CommandsProvider, KeyHints, useCommand, useSchemeCommands, type CommandMenu, type CommandToolbarNode } from '../src/assemblies'

const params = new URLSearchParams(location.search)
const classic = params.get('look') !== 'plain'
const production = params.get('env') === 'prod'
const scheme = params.get('scheme')
if (scheme === 'light' || scheme === 'dark') localStorage.setItem('chrome-lab.scheme', scheme)

// Warm paper and one blue accent, with square corners: the look of a trading terminal, as a theme of the engine.
const THEME: ThemeDef = { ...colorTheme({ id: 'ledger', label: 'Ledger', color: '#0b62c4' }), hue: 85, chroma: 0.006, shape: 'sharp' }
// Menu rows of 24px and controls of 28px: the measures of a classic desktop program, at the floor the toolkit allows.
const DENSE = densityWith('compact', { id: 'dense', label: 'Dense', control: { md: 28, sm: 24, xs: 24 }, pad: { md: 10, sm: 8, xs: 6 }, row: { height: 24, pad: 2 } })

type Service = { name: string; region: string; state: 'Running' | 'Degraded' | 'Stopped'; latency: number; restarts: number; seen: string }
const TONE: Record<Service['state'], BadgeTone> = { Running: 'success', Degraded: 'warning', Stopped: 'danger' }
const SERVICES: readonly Service[] = [
  { name: 'gateway', region: 'eu-west-1', state: 'Running', latency: 12, restarts: 0, seen: '09:41:07' },
  { name: 'scheduler', region: 'eu-west-1', state: 'Running', latency: 31, restarts: 1, seen: '09:41:06' },
  { name: 'ledger-writer', region: 'eu-south-1', state: 'Degraded', latency: 184, restarts: 3, seen: '09:40:58' },
  { name: 'notifier', region: 'eu-south-1', state: 'Running', latency: 22, restarts: 0, seen: '09:41:07' },
  { name: 'archive', region: 'eu-west-1', state: 'Stopped', latency: 0, restarts: 7, seen: '09:12:44' },
  { name: 'reports', region: 'eu-west-1', state: 'Running', latency: 48, restarts: 0, seen: '09:41:05' },
  { name: 'auth', region: 'eu-south-1', state: 'Running', latency: 9, restarts: 0, seen: '09:41:07' },
]

const MENUS: readonly CommandMenu[] = [
  { id: 'file', label: 'File', items: [{ kind: 'command', id: 'file.export' }, { kind: 'separator' }, { kind: 'command', id: 'file.signOut' }] },
  {
    id: 'view',
    label: 'View',
    items: [
      { kind: 'checkbox', id: 'view.details' },
      { kind: 'checkbox', id: 'view.failing' },
      { kind: 'separator' },
      { kind: 'choice', label: 'Look', ids: ['sigrid.scheme.system', 'sigrid.scheme.light', 'sigrid.scheme.dark'] },
    ],
  },
  { id: 'tools', label: 'Tools', items: [{ kind: 'checkbox', id: 'tools.mute' }, { kind: 'separator' }, { kind: 'command', id: 'tools.refresh' }] },
  { id: 'service', label: 'Service', items: [{ kind: 'command', id: 'service.reconnect' }, { kind: 'command', id: 'service.restart' }] },
  { id: 'help', label: 'Help', items: [{ kind: 'command', id: 'help.about' }] },
]

const TOOLS: readonly CommandToolbarNode[] = [
  { kind: 'toggle', id: 'view.details', label: 'Details' },
  { kind: 'toggle', id: 'view.failing', label: 'Failing' },
  { kind: 'separator' },
  { kind: 'toggle', id: 'tools.mute', label: 'Mute' },
  { kind: 'command', id: 'tools.refresh', label: 'Refresh' },
  { kind: 'command', id: 'service.reconnect', label: 'Reconnect' },
  { kind: 'command', id: 'service.restart', label: 'Restart' },
]

function Lab() {
  const [details, setDetails] = React.useState(true)
  const [failing, setFailing] = React.useState(false)
  const [muted, setMuted] = React.useState(false)
  const [connected, setConnected] = React.useState(true)
  const [chosen, setChosen] = React.useState('ledger-writer')
  useSchemeCommands({ theme: THEME, storageKey: 'chrome-lab.scheme' })
  React.useLayoutEffect(() => {
    applyDensity(document.documentElement, classic ? DENSE : 'normal')
    applyFont(document.documentElement, 'plex')
  }, [])

  const shown = failing ? SERVICES.filter((service) => service.state !== 'Running') : SERVICES
  const service = SERVICES.find((item) => item.name === chosen)

  useCommand({ id: 'file.export', label: 'Export as CSV', group: 'File', keys: 'Ctrl+E', icon: <Icon name="download" />, run: () => {} })
  useCommand({ id: 'file.signOut', label: 'Sign out', group: 'File', icon: <Icon name="signOut" />, run: () => {} })
  useCommand({ id: 'view.details', label: 'Details panel', group: 'View', keys: 'Ctrl+I', icon: <Icon name="info" />, checked: details, run: () => setDetails((on) => !on) })
  useCommand({ id: 'view.failing', label: 'Only failing services', group: 'View', keys: 'Ctrl+Shift+F', icon: <Icon name="filter" />, checked: failing, run: () => setFailing((on) => !on) })
  useCommand({ id: 'tools.mute', label: 'Mute alerts', group: 'Tools', keys: 'Ctrl+M', icon: <Icon name="notifications" />, checked: muted, run: () => setMuted((on) => !on) })
  useCommand({ id: 'tools.refresh', label: 'Refresh now', group: 'Tools', keys: 'F5', icon: <Icon name="refresh" />, run: () => {} })
  // Can be done only while the link is down: dimmed in the menu, in the bar and in the palette alike.
  useCommand({ id: 'service.reconnect', label: 'Reconnect', group: 'Service', icon: <Icon name="link" />, when: !connected, run: () => setConnected(true) })
  useCommand({ id: 'service.restart', label: 'Restart service', group: 'Service', keys: 'Ctrl+R', icon: <Icon name="rotate-right" />, when: service !== undefined && connected, run: () => setConnected(false) })
  useCommand({ id: 'help.about', label: 'About', group: 'Help', icon: <Icon name="help" />, run: () => {} })

  const controls = <WindowControls maximized={false} onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
  const titleBar = classic ? (
    <TitleBar size="compact" windowControls={controls} className="gap-0">
      <span aria-hidden="true" className="ms-2.5 me-1 flex size-4 items-center justify-center bg-primary text-2xs leading-none font-semibold text-primary-foreground">F</span>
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
      contentLabel="Services"
      className="h-full"
      titleBar={titleBar}
      tabs={classic ? (
        <Toolbar aria-label="Main toolbar" className="py-1">
          <CommandToolbarItems items={TOOLS} layout="stacked" />
        </Toolbar>
      ) : undefined}
      inspector={
        <Inspector open={details && service !== undefined} onOpenChange={setDetails} title={service?.name ?? ''}>
          {service ? (
            <DescriptionList
              items={[
                { name: 'Region', value: service.region },
                { name: 'State', value: service.state },
                { name: 'Latency', value: `${service.latency} ms` },
                { name: 'Restarts', value: String(service.restarts) },
                { name: 'Last seen', value: service.seen },
              ]}
            />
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
          <KeyHints aria-label="Keys" ids={['view.details', 'tools.refresh']} />
        </>
      )}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Service</TableHead>
            <TableHead>Region</TableHead>
            <TableHead>State</TableHead>
            <TableHead align="end">Latency</TableHead>
            <TableHead align="end">Restarts</TableHead>
            <TableHead align="end">Last seen</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((item) => (
            <TableRow key={item.name} current={item.name === chosen} onClick={() => setChosen(item.name)}>
              <TableCell grow>{item.name}</TableCell>
              <TableCell className="whitespace-nowrap">{item.region}</TableCell>
              <TableCell><Badge tone={TONE[item.state]}>{item.state}</Badge></TableCell>
              <TableCell align="end" className="font-mono tabular-nums">{item.latency ? `${item.latency} ms` : '—'}</TableCell>
              <TableCell align="end" className="font-mono tabular-nums">{item.restarts}</TableCell>
              <TableCell align="end" className="font-mono tabular-nums">{item.seen}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <CommandsProvider>
    <Lab />
  </CommandsProvider>,
)
