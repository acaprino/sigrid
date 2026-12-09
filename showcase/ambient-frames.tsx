// A decision aid, not a page of the showcase: one sample app drawn in each ambient as it is today and as it would be
// if the ambient also chose the frame (`?option=1|2|3`), to compare before deciding.
import './showcase.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { AMBIENTS, IconProvider, applyAmbient, applyTheme, colorTheme, type AmbientId } from '../src/index'
import { Badge, Button, Card, Cluster, Column, Grid, Heading, Icon, ProgressRing, Text, type IconName } from '../src/primitives'
import { ArticleHeader, ItemList, ItemRow, Metric, OnThisPage, Prose } from '../src/components'
import { AppShell, Inspector, NavItem, Panel, Rail, ReadingLayout, Sidebar, SidebarGroup, SplitPane, StatusBar, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer, ToolbarTab, ToolbarTabs } from '../src/layout'
import { AMBIENT_PACKS } from './hosts'

type Nav = 'sidebar' | 'rail' | 'tabs' | 'none'
type Body = 'list' | 'panels' | 'grid' | 'inspector' | 'feed' | 'focus' | 'reading' | 'hero'
type Spec = { frame: 'line' | 'sheet'; unified?: boolean; nav: Nav; body: Body; status?: boolean; say: string }

const AS_IS: Spec = { frame: 'line', nav: 'sidebar', body: 'list', say: 'Line frame · sidebar · list (the app’s choice)' }

const OPTIONS: Record<string, { title: string; specs: Record<AmbientId, Spec> }> = {
  '1': {
    title: 'Option 1 · The ambient chooses the form of the frame',
    specs: {
      neotokyo: { ...AS_IS, status: true, say: 'Line frame + status strip' },
      desk: { ...AS_IS, status: true, say: 'Line frame + status strip' },
      corporate: { ...AS_IS, frame: 'sheet', say: 'Sheet frame' },
      warm: { ...AS_IS, frame: 'sheet', say: 'Sheet frame' },
      focus: { ...AS_IS, frame: 'sheet', unified: true, say: 'Sheet frame, one top row' },
      editorial: { ...AS_IS, frame: 'sheet', unified: true, say: 'Sheet frame, one top row' },
      kinetic: { ...AS_IS, say: 'Line frame (unchanged)' },
    },
  },
  '2': {
    title: 'Option 2 · The ambient also chooses the navigation',
    specs: {
      neotokyo: { frame: 'line', nav: 'rail', body: 'list', status: true, say: 'Line frame · icon rail · status strip' },
      desk: { frame: 'line', nav: 'tabs', body: 'list', status: true, say: 'Line frame · tabs in the bar · status strip' },
      corporate: { frame: 'sheet', nav: 'sidebar', body: 'list', say: 'Sheet frame · full sidebar' },
      warm: { frame: 'sheet', nav: 'tabs', body: 'list', say: 'Sheet frame · tabs in the bar' },
      focus: { frame: 'sheet', nav: 'none', body: 'list', say: 'Sheet frame · navigation folded away' },
      editorial: { frame: 'sheet', unified: true, nav: 'sidebar', body: 'list', say: 'Sheet frame, one top row · sidebar' },
      kinetic: { frame: 'line', nav: 'rail', body: 'list', say: 'Line frame · icon rail' },
    },
  },
  '3': {
    title: 'Option 3 · A frame of its own for each ambient (mock-up from today’s parts)',
    specs: {
      neotokyo: { frame: 'line', nav: 'rail', body: 'panels', status: true, say: 'HUD: rail · two panels · inspector · status' },
      desk: { frame: 'line', nav: 'tabs', body: 'grid', status: true, say: 'Workstation: tabs · four panels · status' },
      corporate: { frame: 'sheet', nav: 'sidebar', body: 'inspector', say: 'Workspace: sidebar · list · details beside' },
      warm: { frame: 'sheet', nav: 'tabs', body: 'feed', say: 'Feed: tabs · cards on the quiet ground' },
      focus: { frame: 'sheet', nav: 'none', body: 'focus', say: 'One thing: no navigation in sight, one action' },
      editorial: { frame: 'sheet', unified: true, nav: 'sidebar', body: 'reading', say: 'Reading: text on a measure, index beside' },
      kinetic: { frame: 'line', nav: 'rail', body: 'hero', say: 'Scoreboard: rail · one large figure · facts' },
    },
  },
}

const PLACES: readonly { id: string; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'now' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
]
const ROWS = [
  ['Compare the electricity offers', 'Electricity contract', 'Today'],
  ['Send the kitchen measurements', 'Kitchen renovation', 'Today'],
  ['Renew the transit pass', 'No project', 'Fri'],
  ['Draft the quarterly report', 'Work', 'Mon'],
  ['Book the train to Rome', 'Travel', 'Tue'],
] as const
const noop = () => {}

const List = ({ label = 'Tasks' }: { label?: string }) => (
  <ItemList aria-label={label}>
    {ROWS.map(([title, description, meta], index) => <ItemRow key={title} title={title} description={description} meta={meta} current={index === 0} onClick={noop} />)}
  </ItemList>
)

function BodyOf({ body }: { body: Body }) {
  switch (body) {
    case 'list':
    case 'inspector': return (
      <Column gap="lg" pad="lg" width="page">
        <Heading>Today</Heading>
        <List />
      </Column>
    )
    case 'panels': return (
      <SplitPane startLabel="Queue" endLabel="Run" label="Resize the queue" defaultSize={260} start={<Panel title="Queue" subtitle="5"><List label="Queue" /></Panel>}>
        <Panel title="Run 42" subtitle="running">
          <Column gap="md" pad="md">
            <Grid min="sm"><Metric label="Latency p95" value="182 ms" /><Metric label="Errors" value="0.4%" /></Grid>
            <Text mono>build ok · 214 tests · 38 s</Text>
          </Column>
        </Panel>
      </SplitPane>
    )
    case 'grid': return (
      <div className="grid size-full grid-cols-2 grid-rows-2 divide-x divide-y divide-line">
        <Panel title="Watchlist" subtitle="5"><List label="Watchlist" /></Panel>
        <Panel title="Position"><Column pad="md" gap="md"><Metric label="Open P&L" value="+1,284.20" sparkline={[3, 4, 3, 6, 5, 8, 9]} /></Column></Panel>
        <Panel title="Orders" subtitle="2"><List label="Orders" /></Panel>
        <Panel title="Book"><Column pad="md" gap="md"><Metric label="Spread" value="0.02" /></Column></Panel>
      </div>
    )
    case 'feed': return (
      <Column gap="md" pad="lg" width="prose">
        <Heading>Today</Heading>
        {ROWS.slice(0, 3).map(([title, description, meta]) => <Card key={title} title={title} description={description} end={<Badge variant="secondary">{meta}</Badge>} onClick={noop} />)}
      </Column>
    )
    case 'focus': return (
      <Column gap="lg" pad="lg" width="prose">
        <Text variant="note">Up next</Text>
        <Heading size="page">Compare the electricity offers</Heading>
        <Text variant="muted">Electricity contract · about 20 minutes</Text>
        <Cluster><Button>Complete</Button><Button variant="ghost">Next task</Button></Cluster>
      </Column>
    )
    case 'reading': return (
      <ReadingLayout
        header={<ArticleHeader kicker="Notes" title="Comparing the electricity offers" lead="Three offers, one table, and what to ask before signing." meta="Updated today · 4 min" />}
        index={<OnThisPage items={[{ id: 'a', title: 'The three offers' }, { id: 'b', title: 'What to ask' }, { id: 'c', title: 'Decision' }]} currentId="a" />}
      >
        <Prose size="lg">
          <h2 id="a">The three offers</h2>
          <p>The fixed price is the dearest today and the only one that says what next winter costs. The other two follow the market and differ in the monthly fee.</p>
          <h2 id="b">What to ask</h2>
          <p>How long the price holds, what leaving costs, and whether the fee changes after the first year.</p>
        </Prose>
      </ReadingLayout>
    )
    case 'hero': return (
      <Column gap="lg" pad="lg" width="page">
        <Heading>This week</Heading>
        <Cluster gap="xl" align="center">
          <ProgressRing size="lg" value={32} max={40} aria-label="Distance this week" valueText="32 km" showValue />
          <Grid min="sm"><Metric label="Pace" value="5:12 /km" /><Metric label="Runs" value="4" /><Metric label="Climb" value="410 m" /></Grid>
        </Cluster>
        <List label="Runs" />
      </Column>
    )
  }
}

function Sample({ spec }: { spec: Spec }) {
  const nav = (item: (typeof PLACES)[number]) => (
    <NavItem key={item.id} current={item.id === 'today'} icon={<Icon name={item.icon} />} onClick={noop}>{item.label}</NavItem>
  )
  const tabs = (
    <ToolbarTabs aria-label="Views" value="today" onValueChange={noop}>
      {PLACES.map((item) => <ToolbarTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</ToolbarTab>)}
    </ToolbarTabs>
  )
  const tools = <ToolbarButton label="New task" icon={<Icon name="plus" />} variant="outline" onClick={noop}>New</ToolbarButton>
  const sidebar = spec.nav === 'sidebar'
    ? <Sidebar aria-label="Places" resizable={false}><SidebarGroup>{PLACES.map(nav)}</SidebarGroup></Sidebar>
    : spec.nav === 'rail' ? <Rail aria-label="Places">{PLACES.map(nav)}</Rail> : undefined
  const shared = {
    contentLabel: 'Today',
    sidebar,
    ground: spec.body === 'feed' ? 'quiet' as const : 'paper' as const,
    status: spec.status ? <StatusBar><Text variant="note">Synced 2 min ago · 5 tasks · 2 due today</Text></StatusBar> : undefined,
    inspector: spec.body === 'inspector' || spec.body === 'panels'
      ? <Inspector title="Details" open defaultWidth={240} resizable={false}><Column gap="sm"><Text variant="strong">Compare the electricity offers</Text><Text variant="muted">Electricity contract · due today</Text></Column></Inspector>
      : undefined,
  }
  if (spec.unified) {
    return (
      <AppShell {...shared} frame="sheet" top="unified" sidebarHead={<ToolbarBrand name="Workspace" />} topActions={<Toolbar aria-label="Tools">{tools}</Toolbar>}>
        <BodyOf body={spec.body} />
      </AppShell>
    )
  }
  return (
    <AppShell
      {...shared}
      frame={spec.frame}
      titleBar={
        <TitleBar>
          <Toolbar aria-label="Workspace">
            <ToolbarBrand name="Workspace" page={spec.nav === 'tabs' ? undefined : 'Today'} />
            {spec.nav === 'tabs' ? tabs : null}
            <ToolbarSpacer />
            {tools}
          </Toolbar>
        </TitleBar>
      }
    >
      <BodyOf body={spec.body} />
    </AppShell>
  )
}

function Frame({ ambient, spec }: { ambient: AmbientId; spec: Spec }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const def = AMBIENTS.find((item) => item.id === ambient)!
  React.useLayoutEffect(() => { if (ref.current) applyAmbient(ref.current, ambient, { scheme }) }, [ambient])
  return (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <div ref={ref} style={{ '--app-height': '100%' } as React.CSSProperties} className="relative h-140 w-full transform-gpu overflow-hidden rounded-lg bg-paper text-ink shadow-md">
        <IconProvider pack={AMBIENT_PACKS[def.iconPack]}><Sample spec={spec} /></IconProvider>
      </div>
      <figcaption className="text-xs text-ink-soft">{spec.say}</figcaption>
    </figure>
  )
}

const params = new URLSearchParams(location.search)
const scheme = params.get('scheme') === 'dark' ? 'dark' as const : 'light' as const
const option = OPTIONS[params.get('option') ?? '1'] ?? OPTIONS['1']!
// design-check-ignore-next-line color-value: the neutral seed of this comparison sheet
applyTheme(document.documentElement, { theme: colorTheme({ id: 'sheet', label: 'Sheet', color: '#00857a', material: 'solid' }), scheme })

createRoot(document.getElementById('root')!).render(
  <div className="min-h-screen bg-paper-2 p-8 text-ink">
    <div className="mx-auto flex w-full max-w-600 flex-col gap-6">
      <h1 className="text-2xl font-semibold">{option.title}</h1>
      <div className="grid grid-cols-[6rem_1fr_1fr] gap-x-6 gap-y-8">
        <span />
        <span className="text-sm font-medium text-ink-soft">As is: the same frame in every ambient</span>
        <span className="text-sm font-medium text-ink-soft">To be</span>
        {AMBIENTS.map((ambient) => (
          <React.Fragment key={ambient.id}>
            <span className="pt-2 text-base font-semibold">{ambient.label}</span>
            <Frame ambient={ambient.id} spec={AS_IS} />
            <Frame ambient={ambient.id} spec={option.specs[ambient.id]} />
          </React.Fragment>
        ))}
      </div>
    </div>
  </div>,
)
