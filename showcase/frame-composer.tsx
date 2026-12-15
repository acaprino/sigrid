// The frame composer of the Layouts chapter: a frame is put together region by region (the device, the form of the
// frame, where the places are, what the content is, what stands around it) from the toolkit's own parts, drawn live
// on a computer or on a phone, with the code of the combination in sight. The five patterns under it are five of
// the combinations made here.
import * as React from 'react'
import { PortalContainerProvider, densityVariables, usePhone, type DensityId } from '../src/index'
import { Badge, Button, Card, Cluster, Column, DropdownMenuItem, Grid, Heading, Icon, ProgressRing, Switch, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { ArticleHeader, CopyButton, Disclosure, ItemList, ItemRow, Metric, OnThisPage, Prose, SettingRow } from '../src/components'
import {
  AppMenu, AppShell, BottomTab, BottomTabs, DocumentTab, DocumentTabs, DrawerButton, Inspector, NavDock, NavItem, NavStrip, PageHead, Panel, PillBar, PlaceSwitcher, Rail, ReadingLayout, Sidebar, SidebarGroup,
  SplitPane, StatusBar, StatusCell, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer, ToolbarTab, ToolbarTabs,
} from '../src/layout'
import { cn } from '../src/lib/utils'
import { ChoiceGallery, Section, Step } from './parts'
import { MultiPaneSample } from './demos/layouts'
import { touchDensity } from './phone'

type Device = 'computer' | 'phone'
type Form = 'line' | 'sheet' | 'unified'
type Nav = 'sidebar' | 'rail' | 'rail-sidebar' | 'tabs-bar' | 'tabs-under' | 'switcher' | 'strip' | 'dock' | 'none'
type PhoneNav = 'dock' | 'strip' | 'switcher' | 'bottom' | 'pill' | 'drawer'
type Content = 'list' | 'details' | 'board' | 'page' | 'focus' | 'feed' | 'figure' | 'reading' | 'panels' | 'columns'
type Extras = { status: boolean; actions: boolean; footer: boolean }
type Spec = { appMenu: boolean; device: Device; form: Form; nav: Nav; phoneNav: PhoneNav; content: Content } & Extras

const FORMS: Record<Form, { name: string; use: string }> = {
  line: { name: 'Lines', use: 'One surface, a line between the regions' },
  sheet: { name: 'Sheet', use: 'The work area is one sheet on the window’s ground' },
  unified: { name: 'Sheet, one top row', use: 'No bar of its own: the row over the sheet is the bar' },
}
const NAVS: Record<Nav, { name: string; use: string }> = {
  sidebar: { name: 'Sidebar', use: 'Many places, or places with counts' },
  rail: { name: 'Icon rail', use: 'A few places, all the room to the work' },
  'rail-sidebar': { name: 'Rail + sidebar', use: 'Spaces in a rail beside the active sidebar' },
  'tabs-bar': { name: 'Tabs in the bar', use: 'Two to five views of one thing' },
  'tabs-under': { name: 'Tabs under the bar', use: 'Views, with the bar left to the tools' },
  switcher: { name: 'Place switcher', use: 'The current place opens the full list' },
  strip: { name: 'Section strip', use: 'A scrollable index under the bar' },
  dock: { name: 'Navigation dock', use: 'A short row of places at the foot' },
  none: { name: 'None', use: 'One place: nothing to move between' },
}
const PHONE_NAVS: Record<PhoneNav, { name: string; use: string }> = {
  bottom: { name: 'Tabs at the foot', use: 'Two to five places of the same weight' },
  dock: { name: 'Navigation dock', use: 'A centred group of labelled icons' },
  strip: NAVS.strip,
  switcher: NAVS.switcher,
  pill: { name: 'Floating pill', use: 'The steps of one flow, in order' },
  drawer: { name: 'Drawer', use: 'Six places or more, opened from the head' },
}
const CONTENTS: Record<Content, { name: string; use: string }> = {
  list: { name: 'List', use: 'Things to scan and open' },
  details: { name: 'List and details', use: 'Read and act without leaving the list' },
  board: { name: 'Board', use: 'Work that moves through stages' },
  page: { name: 'Page', use: 'Settings, a form, a document' },
  focus: { name: 'One thing', use: 'One task, one action' },
  feed: { name: 'Feed of cards', use: 'A card each, on the quiet ground' },
  figure: { name: 'One figure', use: 'A number the screen is about' },
  reading: { name: 'Reading', use: 'Long text on a measure, its index beside' },
  columns: { name: 'Adaptive columns', use: 'Places, queue, work and optional facts' },
  panels: { name: 'Two panels', use: 'A list and its work, side by side' },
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
// The composer draws its frame beside the choices, narrower than a window: its steps are lowered so that the choice
// made is the one drawn. How a frame gives way to a narrow window is the patterns' part, under this one.
const STEPS = { inspector: 800, sidebar: 640, rail: 480 }

/** Under the one top row the places are the sidebar's (whole, or its rail): tabs belong to the two frames with a bar. */
const navAllowed = (form: Form, nav: Nav) => form !== 'unified' || nav === 'sidebar' || nav === 'rail'

/** A small drawing of a whole combination: what the frame is with this choice, before it is chosen. */
function FrameMini({ spec }: { spec: Spec }) {
  const bar = 'rounded-sm bg-ink/20'
  const content = (() => {
    switch (spec.content) {
      case 'list': return <div className="flex flex-1 flex-col gap-1 p-2"><span className="h-1.5 rounded-sm bg-selected" /><span className={cn('h-1.5', bar)} /><span className={cn('h-1.5', bar)} /></div>
      case 'details': return (
        <>
          <div className="flex flex-1 flex-col gap-1 p-2"><span className="h-1.5 rounded-sm bg-selected" /><span className={cn('h-1.5', bar)} /><span className={cn('h-1.5', bar)} /></div>
          {spec.device === 'computer' ? <div className="flex w-1/3 flex-col gap-1 border-s border-line p-1"><span className="h-1 rounded-sm bg-ink/30" /><span className="h-1 w-2/3 rounded-sm bg-ink/15" /></div> : null}
        </>
      )
      case 'board': return <div className="grid flex-1 grid-cols-3 gap-1 p-2"><span className="rounded-sm bg-paper-2" /><span className="rounded-sm bg-paper-2" /><span className="rounded-sm bg-paper-2" /></div>
      case 'page': return <div className="mx-auto flex w-2/3 flex-col gap-1 py-2"><span className="h-1.5 w-1/2 rounded-sm bg-ink/30" /><span className="h-1 rounded-sm bg-ink/15" /><span className="h-1 rounded-sm bg-ink/15" /></div>
      case 'focus': return <div className="m-auto flex w-2/3 flex-col gap-1"><span className="h-1.5 rounded-sm bg-ink/30" /><span className="h-2 w-1/2 rounded-sm bg-primary" /></div>
      case 'feed': return <div className="flex flex-1 flex-col gap-1 bg-paper-2 p-2"><span className="h-3 rounded-sm bg-raised" /><span className="h-3 rounded-sm bg-raised" /></div>
      case 'figure': return <div className="flex flex-1 items-center justify-center gap-2 p-1"><span className="size-5 shrink-0 rounded-full border-2 border-accent-mark" /><span className="flex w-1/3 flex-col gap-1"><span className={cn('h-1', bar)} /><span className={cn('h-1', bar)} /></span></div>
      case 'reading': return (
        <>
          <div className="mx-auto flex w-1/2 flex-col gap-1 py-2"><span className="h-2 w-2/3 rounded-sm bg-ink/40" /><span className="h-1 rounded-sm bg-ink/15" /><span className="h-1 rounded-sm bg-ink/15" /></div>
          {spec.device === 'computer' ? <div className="flex w-1/5 flex-col gap-1 py-2 pe-1"><span className="h-1 rounded-sm bg-accent-mark" /><span className="h-1 rounded-sm bg-ink/15" /></div> : null}
        </>
      )
      case 'columns': return <div className="grid flex-1 grid-cols-[1fr_2fr_3fr] divide-x divide-line"><div className="bg-sidebar-paper" /><div className="p-1"><span className={cn('block h-1.5', bar)} /></div><div className="bg-paper-2" /></div>
      case 'panels': return <div className="grid flex-1 grid-cols-[2fr_3fr] divide-x divide-line"><div className="flex flex-col gap-1 p-1"><span className="h-1.5 rounded-sm bg-selected" /><span className={cn('h-1.5', bar)} /></div><div className="p-1"><span className="block h-full rounded-sm bg-paper-2" /></div></div>
    }
  })()
  const foot = (
    <>
      {spec.actions ? <div className="flex h-2.5 shrink-0 items-center justify-end border-t border-line px-1"><span className="h-1.5 w-3 rounded-sm bg-primary" /></div> : null}
      {spec.footer ? <div className="flex h-1.5 shrink-0 items-center border-t border-line px-1"><span className="h-0.5 w-4 rounded-sm bg-ink/25" /></div> : null}
    </>
  )
  const status = spec.status ? <div className="flex h-1.5 shrink-0 items-center border-b border-line px-1"><span className="h-0.5 w-5 rounded-sm bg-ink/25" /></div> : null
  const dock = <span className="mx-auto mb-0.5 flex shrink-0 gap-1 rounded-sm border border-line bg-raised p-0.5 shadow-xs"><span className="size-1 rounded-sm bg-accent-mark" /><span className="size-1 rounded-sm bg-ink/25" /><span className="size-1 rounded-sm bg-ink/25" /></span>
  if (spec.device === 'phone') {
    return (
      <div className="flex h-16 w-full items-center justify-center rounded-md bg-paper-2 p-1 outline-1 -outline-offset-1 outline-(--image-outline)">
        <div className="relative flex h-full w-10 flex-col overflow-hidden rounded-sm border border-line bg-paper">
          <div className="flex h-3 shrink-0 items-center gap-0.5 px-1">
            {spec.phoneNav === 'drawer' ? <span className="size-1 rounded-sm bg-ink/40" /> : null}
            <span className={cn('h-1.5 w-4 rounded-sm', spec.phoneNav === 'switcher' ? 'bg-selected outline-1 outline-accent-mark' : 'bg-ink/40')} />
            {spec.appMenu && <span className="ms-auto size-1 rounded-sm bg-ink/50" />}
          </div>
          {spec.phoneNav === 'strip' && <div className="flex shrink-0 gap-0.5 border-b border-line px-0.5 py-0.5"><span className="h-1 flex-1 rounded-sm bg-selected" /><span className="flex-1 rounded-sm bg-paper-2" /><span className="flex-1 rounded-sm bg-paper-2" /></div>}
          {status}
          <div className="flex min-h-0 flex-1">{content}</div>
          {foot}
          {spec.phoneNav === 'dock' ? dock : spec.phoneNav === 'bottom' ? (
            <div className="flex h-2.5 shrink-0 items-center justify-around border-t border-line"><span className="size-1 rounded-full bg-accent-mark" /><span className="size-1 rounded-full bg-ink/25" /><span className="size-1 rounded-full bg-ink/25" /></div>
          ) : spec.phoneNav === 'pill' ? (
            <span className="absolute inset-x-2 bottom-1 h-2 rounded-full bg-ink/70" />
          ) : null}
        </div>
      </div>
    )
  }
  const sheet = spec.form !== 'line'
  const tabs = <span className="flex items-center gap-0.5"><span className="h-1 w-3 rounded-sm bg-accent-mark" /><span className="h-1 w-2 rounded-sm bg-ink/25" /><span className="h-1 w-2 rounded-sm bg-ink/25" /></span>
  return (
    <div className={cn('flex h-16 w-full flex-col overflow-hidden rounded-md outline-1 -outline-offset-1 outline-(--image-outline)', sheet ? 'bg-paper-2' : 'bg-paper')}>
      <div className={cn('flex h-3 shrink-0 items-center gap-1 px-2', !sheet && 'border-b border-line')}>
        <span className="size-1.5 rounded-sm bg-primary" />
        {spec.appMenu && <span className="size-1.5 rounded-sm bg-ink/50" />}
        {spec.nav === 'switcher' && <span className="h-2 w-6 rounded-sm bg-selected" />}
        {spec.nav === 'tabs-bar' ? tabs : null}
        {spec.form === 'unified' ? <span className="ms-3 h-2 w-6 self-end rounded-t-sm bg-paper" /> : null}
        <span className="ms-auto h-1 w-3 rounded-sm bg-ink/25" />
      </div>
      {spec.nav === 'strip' && <div className="flex shrink-0 gap-1 border-b border-line px-1 py-0.5"><span className="h-2 flex-1 rounded-sm bg-selected" /><span className="flex-1 rounded-sm bg-paper-2" /><span className="flex-1 rounded-sm bg-paper-2" /></div>}
      {spec.nav === 'tabs-under' ? <div className={cn('flex h-2 shrink-0 items-center px-2', !sheet && 'border-b border-line')}>{tabs}</div> : null}
      <div className="flex min-h-0 flex-1">
        {spec.nav === 'sidebar' ? (
          <div className={cn('flex w-7 shrink-0 flex-col gap-1 p-1', sheet ? '' : 'border-e border-line bg-sidebar-paper')}>
            <span className="h-1.5 rounded-sm bg-sidebar-selected" /><span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" /><span className="h-1 w-2/3 rounded-sm bg-sidebar-ink/20" />
          </div>
        ) : spec.nav === 'rail-sidebar' ? (
          <div className={cn('flex shrink-0', sheet ? '' : 'border-e border-line bg-sidebar-paper')}>
            <div className="flex w-3 shrink-0 flex-col items-center gap-1 border-e border-sidebar-ink/12 py-1">
              <span className="size-1.5 rounded-sm bg-accent-mark" /><span className="size-1.5 rounded-sm bg-sidebar-ink/25" /><span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
            </div>
            <div className="flex w-6 shrink-0 flex-col gap-1 p-1">
              <span className="h-1.5 rounded-sm bg-sidebar-selected" /><span className="h-1 w-3/4 rounded-sm bg-sidebar-ink/25" />
            </div>
          </div>
        ) : spec.nav === 'rail' ? (
          <div className={cn('flex w-3 shrink-0 flex-col items-center gap-1 py-1', sheet ? '' : 'border-e border-line bg-sidebar-paper')}>
            <span className="size-1.5 rounded-sm bg-accent-mark" /><span className="size-1.5 rounded-sm bg-sidebar-ink/25" /><span className="size-1.5 rounded-sm bg-sidebar-ink/25" />
          </div>
        ) : null}
        <div className={cn('flex min-w-0 flex-1 flex-col bg-paper', sheet && 'rounded-ss-sm')}>
          {status}
          <div className="flex min-h-0 flex-1">{content}</div>
          {foot}
        </div>
      </div>
      {spec.nav === 'dock' && dock}
    </div>
  )
}

const List = ({ label = 'Tasks', onOpen = noop }: { label?: string; onOpen?: () => void }) => (
  <ItemList aria-label={label}>
    {ROWS.map(([title, description, meta], index) => <ItemRow key={title} title={title} description={description} meta={meta} current={index === 0} onClick={onOpen} />)}
  </ItemList>
)

/** The content of the frame: nine things a screen can be, each made of the toolkit's parts. */
function Body({ place, content, phone, solid, onOpen }: { place: string; content: Content; phone: boolean; solid: boolean; onOpen: () => void }) {
  const title = phone ? null : <Heading level={3}>{place}</Heading>
  switch (content) {
    case 'list':
    case 'details': return <Column gap="lg" pad="lg" width="page">{title}<List onOpen={onOpen} /></Column>
    case 'board': return (
      <Column gap="lg" pad="lg">
        {title}
        <Grid min="sm">
          {([['To do', ROWS.slice(0, 2)], ['Doing', ROWS.slice(2, 3)], ['Done', ROWS.slice(3, 5)]] as const).map(([lane, cards]) => (
            <Column key={lane} as="section" aria-label={lane} gap="sm">
              <Text variant="strong">{lane}</Text>
              {cards.map(([name]) => <Card key={name} pad="sm">{name}</Card>)}
            </Column>
          ))}
        </Grid>
      </Column>
    )
    case 'page': return (
      <Column gap="lg" pad="lg" width="prose">
        {phone ? null : <Heading level={3}>Settings</Heading>}
        <Column gap="xs">
          <SettingRow label="Reminders" description="A notice at 9:00 for what is due" control={<Switch aria-label="Reminders" defaultChecked />} />
          <SettingRow label="Weekly summary" description="On Monday morning" control={<Switch aria-label="Weekly summary" />} />
          <SettingRow label="Advanced" onClick={noop} />
        </Column>
      </Column>
    )
    case 'focus': return (
      <Column gap="lg" pad="lg" width="prose">
        <Text variant="note">Up next · 4 left</Text>
        <Heading size="page" level={3}>Compare the electricity offers</Heading>
        <Text variant="muted">Electricity contract · about 20 minutes</Text>
        <Cluster><Button variant={solid ? 'default' : 'outline'}>Complete</Button><Button variant="ghost">Next task</Button></Cluster>
      </Column>
    )
    case 'feed': return (
      <Column gap="md" pad="lg" width="prose">
        {title}
        {ROWS.slice(0, 4).map(([name, description, meta]) => <Card key={name} title={name} description={description} end={<Badge variant="secondary">{meta}</Badge>} onClick={onOpen} />)}
      </Column>
    )
    case 'figure': return (
      <Column gap="lg" pad="lg" width="page">
        {phone ? null : <Heading level={3}>This week</Heading>}
        <Cluster gap="xl" align="center">
          <ProgressRing size="lg" value={32} max={40} aria-label="Distance this week" valueText="32 km" showValue />
          <Text variant="muted">8 km to the week’s target</Text>
        </Cluster>
        {phone ? (
          <ItemList aria-label="This week in figures">
            <ItemRow title="Pace" meta="5:12 /km" />
            <ItemRow title="Runs" meta="4" />
            <ItemRow title="Climb" meta="410 m" />
          </ItemList>
        ) : (
          <Grid min="sm"><Metric label="Pace" value="5:12 /km" /><Metric label="Runs" value="4" /><Metric label="Climb" value="410 m" /></Grid>
        )}
      </Column>
    )
    case 'reading': return (
      <ReadingLayout
        header={<ArticleHeader headingLevel={2} kicker="Notes" title="Comparing the electricity offers" lead="Three offers, one table, and what to ask before signing." meta="Updated today · 4 min" />}
        index={<OnThisPage items={[{ id: 'composer-a', title: 'The three offers' }, { id: 'composer-b', title: 'What to ask' }]} currentId="composer-a" />}
      >
        <Prose size="lg">
          <h2 id="composer-a">The three offers</h2>
          <p>The fixed price is the dearest today and the only one that says what next winter costs. The other two follow the market and differ in the monthly fee.</p>
          <h2 id="composer-b">What to ask</h2>
          <p>How long the price holds, what leaving costs, and whether the fee changes after the first year.</p>
        </Prose>
      </ReadingLayout>
    )
    case 'columns': return <MultiPaneSample animated={false} />
    case 'panels': return phone ? (
      <Panel title="Queue" subtitle="5"><List label="Queue" onOpen={onOpen} /></Panel>
    ) : (
      <SplitPane startLabel="Queue" endLabel="Selected task" label="Resize the queue" defaultSize={300} start={<Panel title="Queue" subtitle="5"><List label="Queue" /></Panel>}>
        <Panel title="Compare the electricity offers" subtitle="Today">
          <Column gap="md" pad="lg"><Text variant="soft">Fixed against market price, before Friday.</Text></Column>
        </Panel>
      </SplitPane>
    )
  }
}

/** The frame itself, as an app would write it. */
function Frame({ spec, animated, change }: { spec: Spec; animated: boolean; change: (next: Partial<Spec>) => void }) {
  const phone = spec.device === 'phone'
  const [place, setPlace] = React.useState('today')
  const [doc, setDoc] = React.useState('tasks')
  const [drawer, setDrawer] = React.useState(false)
  const [details, setDetails] = React.useState(!phone)
  const current = PLACES.find((item) => item.id === place) ?? PLACES[0]!
  const rows = PLACES.map((item) => (
    <NavItem key={item.id} current={item.id === place} icon={<Icon name={item.icon} />} onClick={() => { setPlace(item.id); setDoc('tasks'); setDrawer(false) }}>{item.label}</NavItem>
  ))
  const tabs = (
    <ToolbarTabs aria-label="Views" value={place} onValueChange={setPlace}>
      {PLACES.map((item) => <ToolbarTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</ToolbarTab>)}
    </ToolbarTabs>
  )
  const navigation = { 'aria-label': 'Places', places: PLACES, value: place, onValueChange: setPlace }
  const menu = spec.appMenu ? (
    <AppMenu label="Workspace menu" menus={[{
      id: 'view', label: 'View', icon: 'layout', items: <>
        <DropdownMenuItem onSelect={() => change({ status: !spec.status })}>{spec.status ? 'Hide status' : 'Show status'}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => change({ actions: !spec.actions })}>{spec.actions ? 'Hide actions' : 'Show actions'}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => change({ footer: !spec.footer })}>{spec.footer ? 'Hide footer' : 'Show footer'}</DropdownMenuItem>
      </>,
    }]} />
  ) : null
  // One solid action in the frame (R3): in the action bar where there is one, otherwise the content's own.
  const tool = <ToolbarButton label="New task" icon={<Icon name="plus" />} variant="outline" onClick={noop}>New</ToolbarButton>
  const contract = !phone && spec.form === 'unified' && doc === 'contract'
  const around = {
    contentLabel: contract ? 'Electricity contract' : current.label,
    ground: spec.content === 'feed' ? 'quiet' as const : 'paper' as const,
    status: spec.status ? <Text variant="note">Synced 2 min ago · 5 tasks · 2 due today</Text> : undefined,
    actions: spec.actions ? <Cluster justify="end"><Button variant="outline">Postpone</Button><Button>Done</Button></Cluster> : undefined,
    footer: spec.footer ? <StatusBar><StatusCell>Online</StatusCell><StatusCell end mono>v2.4.0</StatusCell></StatusBar> : undefined,
    inspector: !contract && spec.content === 'details' ? (
      <Inspector title="Details" open={details} onOpenChange={setDetails} defaultWidth={260} resizable={false}>
        <Column gap="sm"><Text variant="strong">Compare the electricity offers</Text><Text variant="muted">Electricity contract · due today</Text></Column>
      </Inspector>
    ) : undefined,
  }
  const body = <Body place={current.label} content={spec.content} phone={phone} solid={!spec.actions} onOpen={() => setDetails(true)} />
  if (phone) {
    return (
      <AppShell
        {...around}
        titleBar={
          <PageHead
            level={2}
            title={spec.phoneNav === 'switcher' ? <PlaceSwitcher {...navigation} /> : current.label}
            description="Thursday 10 December"
            start={spec.phoneNav === 'drawer' ? <DrawerButton onOpen={() => setDrawer(true)} /> : undefined}
            end={menu ?? <Button variant="ghost" size="icon" aria-label="New task"><Icon name="plus" /></Button>}
          />
        }
        tabs={spec.phoneNav === 'strip' ? <NavStrip {...navigation} /> : undefined}
        sidebar={spec.phoneNav === 'drawer' ? <Sidebar aria-label="Places" open={drawer} onOpenChange={setDrawer} animated={animated}><SidebarGroup>{rows}</SidebarGroup></Sidebar> : undefined}
        bottomBar={
          spec.phoneNav === 'dock' ? <NavDock {...navigation} /> : spec.phoneNav === 'bottom' ? (
            <BottomTabs aria-label="Places" value={place} onValueChange={setPlace}>
              {PLACES.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
            </BottomTabs>
          ) : undefined
        }
      >
        {body}
        {spec.phoneNav === 'pill' ? (
          <PillBar aria-label="Places" value={place} onValueChange={setPlace} animated={animated} items={PLACES.slice(0, 3).map((item) => ({ value: item.id, label: item.label, icon: <Icon name={item.icon} /> }))} />
        ) : null}
      </AppShell>
    )
  }
  const sidebar =
    spec.nav === 'rail-sidebar'
      ? (
        <div className="flex h-full shrink-0">
          <Rail aria-label="Spaces" animated={animated} className="border-e border-sidebar-ink/12">{rows}</Rail>
          <Sidebar aria-label="Projects" search resizable={false} open={drawer} onOpenChange={setDrawer} animated={animated}>
            <SidebarGroup label="Projects">
              <NavItem current icon={<Icon name="folder" />} onClick={noop}>Electricity contract</NavItem>
              <NavItem icon={<Icon name="folder" />} onClick={noop}>Kitchen renovation</NavItem>
            </SidebarGroup>
          </Sidebar>
        </div>
      )
      : spec.nav === 'sidebar' || spec.nav === 'rail'
        ? <Sidebar aria-label="Places" collapsed={spec.nav === 'rail'} resizable={false} open={drawer} onOpenChange={setDrawer} animated={animated}><SidebarGroup>{rows}</SidebarGroup></Sidebar>
        : undefined
  if (spec.form === 'unified') {
    return (
      <AppShell
        {...around}
        steps={STEPS}
        sidebar={sidebar}
        frame="sheet"
        top="unified"
        sidebarCollapsed={spec.nav === 'rail'}
        sidebarHead={<ToolbarBrand name="Workspace" />}
        tabs={
          <DocumentTabs aria-label="Open documents" value={doc} onValueChange={setDoc} animated={animated}>
            <DocumentTab value="tasks" closable={false}>{current.label}</DocumentTab>
            <DocumentTab value="contract" closable={false}>Contract</DocumentTab>
          </DocumentTabs>
        }
        topActions={<Toolbar aria-label="Tools">{menu}{tool}</Toolbar>}
      >
        {doc === 'tasks' ? body : <Column gap="md" pad="lg" width="prose"><Heading level={3}>Electricity contract</Heading><Text>Compare fixed and market prices before Friday.</Text></Column>}
      </AppShell>
    )
  }
  return (
    <AppShell
      {...around}
      steps={STEPS}
      sidebar={sidebar}
      frame={spec.form}
      bottomBar={spec.nav === 'dock' ? <NavDock {...navigation} /> : undefined}
      tabs={spec.nav === 'strip' ? <NavStrip {...navigation} /> : spec.nav === 'tabs-under' ? <Toolbar aria-label="Views">{tabs}</Toolbar> : undefined}
      titleBar={
        <TitleBar>
          <Toolbar aria-label="Workspace">
            {menu}
            <ToolbarBrand name="Workspace" page={spec.nav === 'tabs-bar' || spec.nav === 'switcher' ? undefined : current.label} />
            {spec.nav === 'switcher' ? <PlaceSwitcher {...navigation} /> : null}
            {spec.nav === 'tabs-bar' ? tabs : null}
            <ToolbarSpacer />
            {tool}
          </Toolbar>
        </TitleBar>
      }
    >
      {body}
    </AppShell>
  )
}

const CONTENT_CODE: Record<Content, string> = {
  list: '<Column pad="lg" width="page"><ItemList>…</ItemList></Column>',
  details: '<Column pad="lg" width="page"><ItemList>…</ItemList></Column>',
  board: '<Grid min="sm">{lanes}</Grid>',
  page: '<Column pad="lg" width="prose">{settings}</Column>',
  focus: '<Column pad="lg" width="prose">{task}</Column>',
  feed: '<Column pad="lg" width="prose">{cards}</Column>',
  figure: '<Column pad="lg" width="page"><ProgressRing size="lg" … />{metrics}</Column>',
  reading: '<ReadingLayout header={<ArticleHeader … />} index={<OnThisPage … />}><Prose size="lg">…</Prose></ReadingLayout>',
  columns: '<MultiPane columns={columns} drawer={drawerId} onDrawerChange={setDrawerId} onVisibleColumnsChange={setVisible} />',
  panels: '<SplitPane start={<Panel title="Queue">…</Panel>} …><Panel title="…">…</Panel></SplitPane>',
}

/** The combination as an app writes it: the regions it fills, and nothing of the ones it leaves out. */
function codeOf(spec: Spec): string {
  const unified = spec.device === 'computer' && spec.form === 'unified'
  const props: string[] = [unified ? "contentLabel={doc === 'tasks' ? place.label : 'Electricity contract'}" : 'contentLabel={place.label}']
  const nav = 'aria-label="Places" places={places} value={place.id} onValueChange={go}'
  const menu = spec.appMenu ? '<AppMenu label="Workspace menu" menus={menus} />' : ''
  if ((spec.device === 'phone' ? spec.phoneNav : spec.nav) === 'dock') props.push(`bottomBar={<NavDock ${nav} />}`)
  if (spec.device === 'phone') {
    const title = spec.phoneNav === 'switcher' ? `<PlaceSwitcher ${nav} />` : 'place.label'
    props.push(`titleBar={<PageHead title={${title}}${spec.phoneNav === 'drawer' ? ' start={<DrawerButton onOpen={openDrawer} />}' : ''}${menu ? ` end={${menu}}` : ''} />}`)
    if (spec.phoneNav === 'strip') props.push(`tabs={<NavStrip ${nav} />}`)
    if (spec.phoneNav === 'drawer') props.push('sidebar={<Sidebar aria-label="Places" open={drawer} onOpenChange={setDrawer}>{places}</Sidebar>}')
    if (spec.phoneNav === 'bottom') props.push('bottomBar={<BottomTabs aria-label="Places" value={place.id} onValueChange={go}>{tabs}</BottomTabs>}')
  } else {
    if (spec.form !== 'line') props.push('frame="sheet"')
    if (spec.form === 'unified') props.push('top="unified"', 'tabs={<DocumentTabs aria-label="Open documents" value={doc} onValueChange={setDoc}>{documents}</DocumentTabs>}', 'sidebarHead={<ToolbarBrand name="Workspace" />}', `topActions={<Toolbar aria-label="Tools">${menu}{tools}</Toolbar>}`)
    else props.push(`titleBar={<TitleBar><Toolbar aria-label="Workspace">${menu}<ToolbarBrand name="Workspace" />${spec.nav === 'switcher' ? `<PlaceSwitcher ${nav} />` : ''}${spec.nav === 'tabs-bar' ? '{tabs}' : ''}<ToolbarSpacer />{tools}</Toolbar></TitleBar>}`)
    if (spec.nav === 'strip') props.push(`tabs={<NavStrip ${nav} />}`)
    if (spec.nav === 'tabs-under') props.push('tabs={<Toolbar aria-label="Views">{tabs}</Toolbar>}')
    if (spec.nav === 'sidebar') props.push('sidebar={<Sidebar aria-label="Places">{places}</Sidebar>}')
    if (spec.nav === 'rail-sidebar') props.push('sidebar={<div className="flex h-full shrink-0"><Rail aria-label="Spaces">{spaces}</Rail><Sidebar aria-label="Projects" search>{projects}</Sidebar></div>}')
    if (spec.nav === 'rail') props.push(spec.form === 'unified' ? 'sidebarCollapsed' : '', `sidebar={<Sidebar aria-label="Places" collapsed>{places}</Sidebar>}`)
  }
  if (spec.status) props.push('status={<Text variant="note">{summary}</Text>}')
  if (spec.content === 'details') props.push(`inspector={${unified ? "doc === 'tasks' && " : ''}<Inspector title="Details" open={open} onOpenChange={setOpen}>{details}</Inspector>}`)
  if (spec.content === 'feed') props.push('ground="quiet"')
  if (spec.actions) props.push('actions={<Cluster justify="end"><Button variant="outline">Postpone</Button><Button>Done</Button></Cluster>}')
  if (spec.footer) props.push('footer={<StatusBar><StatusCell>{state}</StatusCell></StatusBar>}')
  const pill = spec.device === 'phone' && spec.phoneNav === 'pill' ? '\n  <PillBar aria-label="Places" items={steps} value={place.id} onValueChange={go} />' : ''
  const content = CONTENT_CODE[spec.content]
  const body = unified
    ? `{doc === 'tasks' ? (\n    ${content}\n  ) : (\n    <Column gap="md" pad="lg" width="prose">\n      <Heading level={3}>Electricity contract</Heading>\n      <Text>Compare fixed and market prices before Friday.</Text>\n    </Column>\n  )}`
    : content
  return `<AppShell\n${props.filter(Boolean).map((prop) => `  ${prop}`).join('\n')}\n>\n  ${body}${pill}\n</AppShell>`
}

const START: Spec = { appMenu: false, device: 'computer', form: 'line', nav: 'sidebar', phoneNav: 'bottom', content: 'list', status: false, actions: false, footer: false }

/** How many frames the choices on screen make, said beside the title so the number is the composer's, not a claim. */
const COUNT = (() => {
  const forms = Object.keys(FORMS) as Form[]
  const navs = Object.keys(NAVS) as Nav[]
  const computer = forms.reduce((sum, form) => sum + navs.filter((nav) => navAllowed(form, nav)).length, 0)
  return (computer + Object.keys(PHONE_NAVS).length) * Object.keys(CONTENTS).length * 16
})()

export function FrameComposer({ animated, density }: { animated: boolean; density: DensityId }) {
  // On a phone the showcase starts from the phone's frame: a computer's would not fit the screen it is read on.
  const narrow = usePhone()
  const [spec, setSpec] = React.useState<Spec>(() => (narrow ? { ...START, device: 'phone' } : START))
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const phone = spec.device === 'phone'
  const set = (next: Partial<Spec>) => setSpec((now) => {
    const merged = { ...now, ...next }
    return navAllowed(merged.form, merged.nav) ? merged : { ...merged, nav: 'sidebar' }
  })
  React.useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measures = phone ? touchDensity(density) : null
    for (const [name, value] of Object.entries(densityVariables(touchDensity(density)))) {
      if (measures) el.style.setProperty(name, value)
      else el.style.removeProperty(name)
    }
  }, [phone, density])
  const code = codeOf(spec)
  const options = <T extends string>(names: Record<T, { name: string; use: string }>, with_: (value: T) => Partial<Spec>, off: (value: T) => boolean = () => false) =>
    (Object.keys(names) as T[]).map((value) => ({
      value,
      label: names[value].name,
      description: names[value].use,
      disabled: off(value),
      preview: <FrameMini spec={{ ...spec, ...with_(value) }} />,
    }))
  return (
    <Section
      id="compose"
      icon="layout"
      title="Compose a frame"
      note={`A frame is not one fixed layout: it is regions you fill or leave out. Put one together here, on a computer or on a phone. These choices alone make ${COUNT.toLocaleString('en')} frames, every one from the toolkit's own parts.`}
    >
      <div className="flex min-w-0 flex-col gap-6 @5xl/showcase:flex-row @5xl/showcase:items-start">
        {/* The frame first, kept in sight on a wide page; its steps beside it at the end, below it on a phone. */}
        <div className="flex min-w-0 flex-1 flex-col gap-3 @5xl/showcase:sticky @5xl/showcase:top-4">
          <div className="max-w-full overflow-x-auto p-1 pb-2">
            <div
              ref={stage}
              data-sample="composed-frame"
              data-device={spec.device}
              data-touch-text={phone ? '' : undefined}
              style={{ '--app-height': '100%' } as React.CSSProperties}
              className={cn('relative transform-gpu overflow-hidden rounded-lg bg-paper text-ink shadow-lg', phone ? 'mx-auto h-160 w-full max-w-97.5' : 'h-128 w-full min-w-220 @5xl/showcase:min-w-0')}
            >
              <PortalContainerProvider container={layer}>
                <Frame key={spec.device} spec={spec} animated={animated} change={set} />
              </PortalContainerProvider>
              <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 *:pointer-events-auto" />
            </div>
          </div>
          <Disclosure label="The code of this frame" animated={animated}>
            <div className="flex items-start justify-between gap-3 rounded-lg bg-paper-2 p-3">
              <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-xs text-ink"><code data-sample="composed-code">{code}</code></pre>
              <CopyButton size="xs" label="Copy the code" value={code} />
            </div>
          </Disclosure>
        </div>
        <div className="flex min-w-0 flex-col gap-6 @5xl/showcase:w-66 @5xl/showcase:shrink-0">
          <Step n={1} title="Where it runs" hint={phone ? 'A phone with the screen name at the top and touch controls.' : 'A computer: a bar, the places beside or in it, details docked.'}>
            <ToggleGroup aria-label="Device" value={spec.device} onValueChange={(value) => (value === 'computer' || value === 'phone') && set({ device: value })} animated={animated}>
              <ToggleGroupItem value="computer">Computer</ToggleGroupItem>
              <ToggleGroupItem value="phone">Phone</ToggleGroupItem>
            </ToggleGroup>
          </Step>
          {phone ? (
            <Step n={2} title="Where the places are" hint={PHONE_NAVS[spec.phoneNav].use}>
              <ChoiceGallery<PhoneNav> label="Navigation on a phone" value={spec.phoneNav} onValueChange={(phoneNav) => set({ phoneNav })} options={options(PHONE_NAVS, (phoneNav) => ({ phoneNav }))} />
            </Step>
          ) : (
            <>
              <Step n={2} title="The form of the frame" hint={FORMS[spec.form].use}>
                <ChoiceGallery<Form> label="Form of the frame" value={spec.form} onValueChange={(form) => set({ form })} options={options(FORMS, (form) => ({ form, nav: navAllowed(form, spec.nav) ? spec.nav : 'sidebar' }))} />
              </Step>
              <Step n={3} title="Where the places are" hint={spec.form === 'unified' ? 'The one top row holds the sidebar’s head: tabs go with the other two forms.' : NAVS[spec.nav].use}>
                <ChoiceGallery<Nav> label="Navigation" value={spec.nav} onValueChange={(nav) => set({ nav })} options={options(NAVS, (nav) => ({ nav }), (nav) => !navAllowed(spec.form, nav))} />
              </Step>
            </>
          )}
          <Step n={phone ? 3 : 4} title="What the content is" hint={CONTENTS[spec.content].use}>
            <ChoiceGallery<Content> label="Content" value={spec.content} onValueChange={(content) => set({ content })} options={options(CONTENTS, (content) => ({ content }))} />
          </Step>
          <Step n={phone ? 4 : 5} title="What stands around it" hint="Leave out what the screen does not need: an empty region is not kept for symmetry.">
            <Column gap="sm">
              <Switch checked={spec.appMenu} onCheckedChange={(appMenu) => set({ appMenu })} animated={animated}>Application menu</Switch>
              <Switch checked={spec.status} onCheckedChange={(status) => set({ status })} animated={animated}>Status under the bar</Switch>
              <Switch checked={spec.actions} onCheckedChange={(actions) => set({ actions })} animated={animated}>Actions at the foot</Switch>
              <Switch checked={spec.footer} onCheckedChange={(footer) => set({ footer })} animated={animated}>Footer</Switch>
            </Column>
          </Step>
        </div>
      </div>
    </Section>
  )
}
