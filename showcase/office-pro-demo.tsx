// Relay, a local event inspector that demonstrates a Workbench with document tabs and a resizable results pane.
import * as React from 'react'
import { CommandsProvider, formatKeys, useCommand } from '../src/assemblies'
import {
  Dialog, Empty, FormField, InputGroup, InputGroupButton, ItemList, ItemRow, SearchField, Tree, type TreeNode,
} from '../src/components'
import {
  Breadcrumbs, DocumentTab, DocumentTabs, SidebarGroup, SplitPane, StatusCell, ThemeShell, ToolbarButton,
  ToolbarSeparator, useAppShell, type ThemePlace,
} from '../src/layout'
import {
  Button, Cell, Cluster, Column, Grid, Icon, Input, Select, Separator, Shortcut, Tabs, TabsContent, TabsList,
  TabsTrigger, Text, ToggleGroup, ToggleGroupItem,
} from '../src/primitives'
import { useExampleState } from './example-state'
import type { BenchAppProps } from './theme-bench-apps'

export const OFFICE_PRO_PLACES = [
  { id: 'requests', label: 'Collections', icon: 'layers' },
  { id: 'recent', label: 'Recent runs', icon: 'history' },
  { id: 'saved', label: 'Pinned requests', icon: 'pin' },
] as const satisfies readonly ThemePlace[]

function RelayMark({ large = false }: { large?: boolean }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox={large ? '-33 -16 110 60' : '0 0 44 44'} fill="none">
      <path d="M5 10c0-4 3-7 7-7h20c4 0 7 3 7 7v17c0 4-3 7-7 7H20L9 41v-8a7 7 0 0 1-4-6z" fill="var(--color-accent-mark)" />
      <path d="M12 19h5l4-8 4 15 3-7h4" stroke="var(--color-accent-mark-foreground)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {large && <path d="M44 7h8m-10-6 6-5m-8 17 7 4M0 25l-6 4m5-10h-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55" />}
    </svg>
  )
}

// Relay only reads these local samples. Each tab owns a draft, never a connection.
const EVENTS = [
  { id: 'orders', name: 'Order received', group: 'Orders', exchange: 'orders', key: 'order.created', text: 'Order 1842 received' },
  { id: 'dispatch', name: 'Dispatch update', group: 'Orders', exchange: 'orders', key: 'order.sent', text: 'Order 1842 dispatched' },
  { id: 'heartbeat', name: 'Service heartbeat', group: 'System', exchange: 'system', key: 'service.pulse', text: 'All services online' },
  { id: 'deploy', name: 'Release notes', group: 'System', exchange: 'system', key: 'release.ready', text: 'Version 4.2 ready' },
]
const ENVIRONMENTS = [{ value: 'development', label: 'Development' }, { value: 'staging', label: 'Staging' }]
const MODES = [{ value: 'consume', label: 'Consume' }, { value: 'peek', label: 'Peek' }]
const REQUESTS = EVENTS.map(({ id, name, group, exchange, key }) => ({
  id, name, group, exchange, key, mode: 'consume', source: 'exchange', filter: '', pinned: id === 'orders',
}))
type Request = (typeof REQUESTS)[number]
type Run = { title: string; details: string }
const runKeys = 'Ctrl+Enter'
const title = (request: Request) => request.name.trim() || 'Untitled request'

function preview(request: Request, environment: string, check: boolean): Run {
  const name = request.exchange.trim()
  const source = EVENTS.filter((event) => event.exchange === name)
  if (!source.length) return { title: 'Source unavailable', details: 'Choose orders or system to read local messages.' }
  if (check) return { title: 'Source available', details: name + ' · ' + environment + ' · ' + source.length + ' local messages' }
  const matches = source.filter((event) =>
    (request.source === 'queue' || !request.key.trim() || request.key.trim() === event.key) &&
    event.text.toLowerCase().includes(request.filter.trim().toLowerCase()))
  if (!matches.length) return { title: 'No matching messages', details: 'Clear the filter or change the binding key.' }
  const messages = request.mode === 'peek' ? matches.slice(-1) : matches
  return {
    title: messages.length === 1 ? '1 message' : messages.length + ' messages',
    details: messages.map(({ key, text }) => JSON.stringify({ environment, key, text }, null, 2)).join('\n\n'),
  }
}

function Editor({ request, update, undo, result, run, browse, environment, onEnvironmentChange, blocked }: {
  request: Request
  update: (patch: Partial<Request>) => void
  undo: (() => void) | undefined
  result: Run | undefined
  run: (check: boolean) => void
  blocked: boolean
  browse: (id: string) => void
  environment: string
  onEnvironmentChange: (value: string) => void
}) {
  const narrow = useAppShell().sidebar === 'drawer'
  const [tab, setTab] = React.useState('source')
  const sectionsId = React.useId()
  const sectionId = (value: string) => sectionsId + '-' + value
  function goToSection(value: string) {
    setTab(value)
    document.getElementById(sectionId(value))?.focus()
  }
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [show, setShow] = React.useState<'start' | 'end'>('start')
  const action = request.mode === 'consume' ? 'Consume' : 'Peek'
  const exchange = request.source === 'exchange'
  const execute = (check = false) => { run(check); setShow('end') }
  useCommand({ id: 'relay.run', label: action, keys: runKeys, when: !blocked, run: () => execute() })
  const mode = (
    <Select aria-label="Read mode" size="sm" variant="quiet" options={MODES}
      value={request.mode} onValueChange={(mode) => update({ mode })} />
  )
  const filter = (
    <InputGroup variant="soft" aria-label="Message filter" placeholder="Filter message content"
      value={request.filter} onChange={(e) => update({ filter: e.target.value })}
      start={!narrow && <>
        <Cluster gap="xs" wrap={false}><Icon name="layers" /><Text variant="strong">RabbitMQ</Text></Cluster>
        <ToolbarSeparator />{mode}<ToolbarSeparator />
      </>}
      end={!narrow && <InputGroupButton label="Check source" onClick={() => execute(true)} />}
    />
  )
  const submit = <Button actionDisplay="both" icon={<Icon name="play" />} onClick={() => execute()}>{action}</Button>
  const trail = [
    { id: 'all', label: 'RabbitMQ' },
    { id: request.group, label: request.group },
    { id: request.id, label: title(request) },
  ]
  return (
    <Column fill gap="xs" onKeyDown={(event) => {
      // Commands leave modified Enter to the focused input.
      if (!blocked && event.target instanceof HTMLInputElement && event.key === 'Enter' && (event.ctrlKey || event.metaKey)
        && !event.nativeEvent.isComposing && !event.shiftKey && !event.altKey && !event.defaultPrevented) {
        event.preventDefault()
        execute()
      }
    }}>
      <Column pad="md" gap="sm">
        <Cluster justify="between" wrap={false}>
          <Cell grow>
            {narrow ? mode : <Breadcrumbs items={trail} onNavigate={browse} />}
          </Cell>
          {narrow ? submit : <Cluster gap="xs" wrap={false}>
            <ToolbarButton label="Undo last edit" icon={<Icon name="undo" />} disabled={!undo} onClick={undo} />
            <ToolbarButton label={request.pinned ? 'Unpin request' : 'Pin request'} icon={<Icon name="pin" />}
              pressed={request.pinned} onClick={() => update({ pinned: !request.pinned })} />
            <Text variant="note">In memory</Text>
          </Cluster>}
        </Cluster>
        <Cluster wrap={false}>
          <Cell grow>{filter}</Cell>
          {!narrow && submit}
        </Cluster>
        {panes === 1 && <ToggleGroup aria-label="Pane" value={show} onValueChange={(v) => (v === 'start' || v === 'end') && setShow(v)}>
          <ToggleGroupItem value="start">Editor</ToggleGroupItem>
          <ToggleGroupItem value="end">Results</ToggleGroupItem>
        </ToggleGroup>}
      </Column>
      <Separator decorative />
      <Cell grow>
        <SplitPane direction="column" startLabel="Request editor" endLabel="Messages" label="Resize editor"
          defaultSize={narrow ? 356 : 280} minStart={152} minEnd={144} show={show} onPanesChange={setPanes}
          start={<Tabs value={tab} onValueChange={setTab} ids={{ trigger: sectionId }}>
            <TabsList aria-label="Request sections" scroll>
              <TabsTrigger value="docs">Docs</TabsTrigger>
              <TabsTrigger value="source">Source</TabsTrigger>
              <TabsTrigger value="keys">Routing keys</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="source">
              <Column pad="md" gap="sm">
                <Cell align="start">
                  <ToggleGroup aria-label="Source type" value={request.source} onValueChange={(source) => source && update({ source })}>
                    <ToggleGroupItem value="exchange">Exchange</ToggleGroupItem>
                    <ToggleGroupItem value="queue">Queue</ToggleGroupItem>
                  </ToggleGroup>
                </Cell>
                <Text variant="note">{exchange ? 'Leave the binding key empty to read every message from the exchange.' : 'Read the entire queue in arrival order.'}</Text>
                <Grid stretch={false} min="md">
                  <FormField label={exchange ? 'Exchange' : 'Queue'}>
                    <Input variant="soft" value={request.exchange} onChange={(e) => update({ exchange: e.target.value })} />
                  </FormField>
                </Grid>
                {exchange && <FormField label="Binding key">
                  <InputGroup variant="soft" value={request.key} onChange={(e) => update({ key: e.target.value })}
                    placeholder="All keys" end={request.key && <InputGroupButton icon={<Icon name="close" />} label="Clear binding key" onClick={() => update({ key: '' })} />} />
                </FormField>}
                <Cell align="start">
                  <Button size="sm" variant="ghost" edge="start" icon={<Icon name="search" />} actionDisplay="both"
                    onClick={() => goToSection('keys')}>Browse keys</Button>
                </Cell>
              </Column>
            </TabsContent>
            <TabsContent value="docs">
              <Column pad="md">
                <Text variant="strong">{title(request)}</Text>
                <Text>Relay reads local samples. The development and staging environments never contact a broker.</Text>
                <Text>Choose Consume for all matches or Peek for the most recent one. Both leave the samples intact.</Text>
                <Text variant="note">Edits and pinned requests last until you reload this page.</Text>
              </Column>
            </TabsContent>
            <TabsContent value="keys">
              <ItemList aria-label="Available routing keys">
                {EVENTS.map((event) => <ItemRow key={event.id} title={event.key} description={event.exchange} leading={<Icon name="file" />}
                  onClick={() => { update({ source: 'exchange', key: event.key, exchange: event.exchange }); goToSection('source') }} />)}
              </ItemList>
            </TabsContent>
            <TabsContent value="settings">
              <Column pad="md">
                <FormField label="Request name"><Input value={request.name} variant="soft" onChange={(e) => update({ name: e.target.value })} /></FormField>
                {narrow && <FormField label="Environment"><Select value={environment} options={ENVIRONMENTS} onValueChange={onEnvironmentChange} /></FormField>}
                <Cluster>
                  <Button variant="outline" icon={<Icon name="pin" />} actionDisplay="both" onClick={() => update({ pinned: !request.pinned })}>{request.pinned ? 'Unpin' : 'Pin'}</Button>
                  <Button variant="outline" disabled={!undo} onClick={undo}>Undo last edit</Button>
                  <Button variant="outline" onClick={() => execute(true)}>Check source</Button>
                </Cluster>
              </Column>
            </TabsContent>
          </Tabs>}
        >
          {result ? <Column pad="md" role="status"><Text variant="strong">{result.title}</Text><Text mono pre>{result.details}</Text></Column> :
            <Empty fill art={<RelayMark large />} title={action + ' to see messages'}
              description={narrow ? 'Local samples only' : <Cluster justify="center" gap="xs"><Shortcut keys={formatKeys(runKeys).split(' ')} separator={null} /> to run this request</Cluster>} />}
        </SplitPane>
      </Cell>
    </Column>
  )
}

function Relay({ scheme, onToggleScheme, desktop, place = 'requests', onPlaceChange, animated }: BenchAppProps) {
  const [requests, setRequests] = useExampleState('requests', REQUESTS)
  const [active, setActive] = useExampleState('active', 'heartbeat')
  const [open, setOpen] = useExampleState('tabs', ['heartbeat'])
  const [environment, setEnvironment] = useExampleState('environment', 'development')
  const [outputs, setOutputs] = useExampleState<Record<string, Run | undefined>>('outputs', {})
  const [recent, setRecent] = useExampleState<string[]>('recent', [])
  const [previous, setPrevious] = useExampleState<Record<string, Request | undefined>>('previous', {})
  const [query, setQuery] = React.useState('')
  const [drawer, setDrawer] = React.useState(false)
  const [browse, setBrowse] = React.useState<string | null>(null)
  const index = React.useMemo(() => new Map(requests.map((entry) => [entry.id, entry])), [requests])
  const byId = (id: string) => index.get(id)!
  const request = byId(active)
  const section = OFFICE_PRO_PLACES.find((entry) => entry.id === place) ?? OFFICE_PRO_PLACES[0]
  const visible = place === 'recent' ? recent.map(byId) : place === 'saved' ? requests.filter((r) => r.pinned) : requests
  const leaf = (r: Request): TreeNode => ({ id: r.id, name: title(r), icon: 'file' })
  const nodes: TreeNode[] = place === 'requests' ? [{
    id: 'RabbitMQ', name: 'RabbitMQ', icon: 'layers',
    children: [...new Set(requests.map((r) => r.group))].map((group) => ({
      id: group, name: group, icon: 'folder', children: requests.filter((r) => r.group === group).map(leaf),
    })),
  }] : visible.map(leaf)
  function choose(id: string) {
    if (!index.has(id)) return
    setOpen((tabs) => tabs.includes(id) ? tabs : [...tabs, id])
    setActive(id)
    setDrawer(false)
    setBrowse(null)
    setQuery('')
  }
  function add() {
    const id = 'request-' + requests.length
    setRequests((list) => [...list, { ...request, id, name: 'Request ' + (list.length + 1), pinned: false }])
    setOpen((tabs) => [...tabs, id])
    setActive(id)
    setQuery('')
    setDrawer(false)
    onPlaceChange?.('requests')
  }
  function update(patch: Partial<Request>, undo = false) {
    setPrevious((list) => ({ ...list, [active]: undo ? undefined : request }))
    setRequests((list) => list.map((r) => r.id === active ? { ...r, ...patch } : r))
    if (patch.pinned === undefined || undo) setOutputs((list) => ({ ...list, [active]: undefined }))
  }
  function run(check: boolean) {
    const result = preview(request, environment, check)
    setOutputs((list) => ({ ...list, [active]: result }))
    if (!check) setRecent((list) => [active, ...list.filter((id) => id !== active)])
  }
  function switchEnvironment(value: string) {
    setEnvironment(value)
    setOutputs({})
  }
  const switchScheme = (
    <Button size="icon" variant="ghost" aria-label={scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme'}
      onClick={onToggleScheme}><Icon name={scheme === 'dark' ? 'sun' : 'moon'} /></Button>
  )
  const find = (id: string) => setBrowse(id)
  const blocked = drawer || browse !== null
  useCommand({ id: 'relay.find', label: 'Find request', keys: 'Ctrl+K', when: !blocked, run: () => find('all') })
  return (
    <ThemeShell frame="workbench" brand="Relay" places={OFFICE_PRO_PLACES} place={place}
      onPlaceChange={(id) => { setQuery(''); onPlaceChange?.(id); setDrawer(true) }}
      onPlaceReselect={() => setDrawer(true)}
      desktop={desktop} animated={animated} drawerOpen={drawer} onDrawerOpenChange={setDrawer}
      pageHead={{ end: switchScheme }} railFooter={switchScheme}
      sidebarHeader={<Cluster fill justify="between" wrap={false}>
        <Cluster wrap={false}><RelayMark /><Text variant="strong" truncate>Relay</Text></Cluster>
        <Cell grow><Cluster gap="xs" justify="end" wrap={false}><Icon name="lock" /><Text variant="note" truncate>Local project</Text></Cluster></Cell>
      </Cluster>}
      sidebarExtra={<Column gap="sm">
        <SearchField value={query} onValueChange={setQuery} placeholder="Filter requests" aria-label="Filter requests" />
        <SidebarGroup label={section.label} collapsible contextualActions={false}
          actions={place === 'requests' ? <Button variant="ghost" size="icon-xs" aria-label="New request" onClick={add}><Icon name="plus" /></Button> : undefined}>
          {nodes.length ? <Tree aria-label="Requests" defaultExpanded={['RabbitMQ', 'Orders', 'System']} query={query}
            nodes={nodes} selected={drawer ? null : active} onSelect={choose} /> :
            <Text variant="note">{place === 'recent' ? 'Run a request to see it here.' : 'Pin a request to see it here.'}</Text>}
        </SidebarGroup>
      </Column>}
      sidebarExtraLabel="Browse requests"
      tools={<Select size="sm" variant="quiet" aria-label="Environment" value={environment} options={ENVIRONMENTS} onValueChange={switchEnvironment} renderMark={() => <Icon name="sliders" />} />}
      tabs={<DocumentTabs overflow="shade" value={active} onValueChange={choose} addLabel="New request tab" onAdd={add}>
        {open.map((id) => <DocumentTab key={id} value={id} icon={<Icon name="file" />} closable={open.length > 1}
          onClose={() => {
            const next = open.filter((item) => item !== id)
            setOpen(next)
            if (id === active) setActive(next[next.length - 1]!)
          }}>{title(byId(id))}</DocumentTab>)}
      </DocumentTabs>}
      footer={<>
        <StatusCell><Icon name="folder" />Local samples</StatusCell>
        <StatusCell end>
          <Button size="xs" variant="ghost" icon={<Icon name="search" />} actionDisplay="both" onClick={() => find('all')}>Find request</Button>
        </StatusCell>
        <StatusCell><Icon name="activity" />{environment}</StatusCell>
      </>}
      overlays={<Dialog open={browse !== null} onOpenChange={(value) => !value && setBrowse(null)}
        title={browse === 'all' || !browse ? 'Find request' : browse}>
        <Tree aria-label="Open a request" search searchLabel="Search requests"
          nodes={requests.filter((r) => browse === 'all' || browse === r.group).map(leaf)}
          selected={null} onSelect={choose} />
      </Dialog>}
    >
      <Editor key={active} blocked={blocked} request={request} update={update} result={outputs[active]} run={run}
        environment={environment} onEnvironmentChange={switchEnvironment} browse={find}
        undo={previous[active] ? () => update(previous[active]!, true) : undefined} />
    </ThemeShell>
  )
}

export function OfficeProDemo(props: BenchAppProps) {
  return <CommandsProvider palette={false} keysIn={props.keysIn}><Relay {...props} /></CommandsProvider>
}
