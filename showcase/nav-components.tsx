// Standalone component demos in the showcase's Components view for every navigation form:
// `Rail`, `Drawer`, `ToolbarTabs`, `BottomTabs`, `HubGrid`, `NavPages`, `PillBar`, `SheetPile`,
// `SwipePager`, `OnThisPage`, `CommandPalette` and `ToolbarPager`.
// Each lives on its own section so every form named in Practices («Navigation: which form» and «Eleven ways to move
// around») can be tried directly as an independent component.
import * as React from 'react'
import { PortalContainerProvider } from '../src/index'
import { Avatar, Button, Card, Column, Count, DropdownMenu, DropdownMenuContent, DropdownMenuHeader, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Heading, Icon, Switch, Text, Tooltip, type IconName } from '../src/primitives'
import { DayStrip, HubGrid, ItemList, ItemRow, OnThisPage, SettingRow, SwipePager } from '../src/components'
import {
  AppShell,
  BottomTab,
  BottomTabs,
  Drawer,
  DrawerButton,
  NavItem,
  NavPages,
  PageHead,
  PillBar,
  Rail,
  SheetPile,
  SidebarAccount,
  SidebarGroup,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarButton,
  ToolbarPager,
  ToolbarSpacer,
  ToolbarTab,
  ToolbarTabs,
  type NavPage,
} from '../src/layout'
import { CommandPalette, type Command } from '../src/assemblies'
import { Code, Row, Section } from './parts'

const NAV_PLACES: readonly { id: string; label: string; icon: IconName; count?: number }[] = [
  { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 4 },
  { id: 'tasks', label: 'Tasks', icon: 'tasks', count: 12 },
  { id: 'calendar', label: 'Calendar', icon: 'date' },
  { id: 'archive', label: 'Archive', icon: 'archive' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const HUB_ITEMS: readonly { id: string; label: string; icon: IconName; disabled?: boolean }[] = [
  { id: 'pay', label: 'Pay', icon: 'send' },
  { id: 'scan', label: 'Scan', icon: 'search' },
  { id: 'bills', label: 'Bills', icon: 'tasks' },
  { id: 'top-up', label: 'Top up', icon: 'plus' },
  { id: 'bank', label: 'Bank', icon: 'key' },
  { id: 'rewards', label: 'Rewards', icon: 'thumbUp' },
  { id: 'travel', label: 'Travel', icon: 'globe' },
  { id: 'loans', label: 'Loans', icon: 'history', disabled: true },
]

const STACK_PAGES: Readonly<Record<string, { title: string; rows: readonly string[] }>> = {
  settings: { title: 'Settings', rows: ['Notifications', 'Look', 'Account'] },
  Notifications: { title: 'Notifications', rows: ['Push notifications', 'Email', 'Sound'] },
  Look: { title: 'Look', rows: [] },
  Account: { title: 'Account', rows: [] },
  'Push notifications': { title: 'Push notifications', rows: [] },
  Email: { title: 'Email', rows: [] },
  Sound: { title: 'Sound', rows: [] },
}

// The one setting at the end of each path: what it turns on, in the words a person reads.
const STACK_LEAVES: Readonly<Record<string, { label: string; description: string }>> = {
  Look: { label: 'Follow the system', description: 'Light or dark, as the device is set' },
  Account: { label: 'Show my name', description: 'The team sees who made each change' },
  'Push notifications': { label: 'Push notifications', description: 'On this device, for messages and mentions' },
  Email: { label: 'Email', description: 'A summary of the day, each morning' },
  Sound: { label: 'Sound', description: 'A soft sound for each new message' },
}

const SWIPE_CLIPS = [
  { id: 'a', title: 'Set a quote so its edge reads straight', by: 'Typography', text: 'A line that opens with a quotation mark hangs it into the margin by half its width.' },
  { id: 'b', title: 'Put a window a little above the middle', by: 'Composition', text: 'Set at exactly half it reads as sagging: the eye takes the upper half for the larger one.' },
  { id: 'c', title: 'Take 4px off the side of an icon', by: 'Buttons', text: 'An icon is lighter than a word, so with equal padding the words read as pushed aside.' },
] as const

/**
 * The account at the foot of a sidebar: one row across the foot that opens its menu, headed by who is signed in, with the
 * bell beside it and outside it. On the rail it is the avatar alone, the name its hint.
 */
export function AccountMenu({ name, handle, email, animated }: { name: string; handle: string; email: string; animated: boolean }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <SidebarAccount
          name={name}
          description={email}
          animated={animated}
          end={
            <Tooltip label="Notifications" animated={animated}>
              <Button variant="ghost" size="icon-sm" aria-label="Notifications">
                <Icon name="notifications" />
              </Button>
            </Tooltip>
          }
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" animated={animated}>
        <DropdownMenuHeader leading={<Avatar name={name} size="sm" decorative />} title={name} lines={[`@${handle}`, email]} />
        <DropdownMenuSeparator />
        <DropdownMenuItem><Icon name="profile" />Profile</DropdownMenuItem>
        <DropdownMenuItem><Icon name="settings" />Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem><Icon name="signOut" />Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function RailSample({ animated }: { animated: boolean }) {
  const [place, setPlace] = React.useState('inbox')
  const current = NAV_PLACES.find((p) => p.id === place) ?? NAV_PLACES[0]!
  return (
    <Section
      id="rail"
      title="Rail"
      note="A standalone icon rail on the sidebar surface: stays compact at every width and never turns into a drawer. Every `NavItem` shows its icon with its name as a tooltip beside it and kept for screen readers (R6)."
    >
      <Row label="standalone">
        <div data-sample="rail" className="flex h-88 w-full max-w-2xl overflow-hidden rounded-lg border border-line bg-paper">
          <Rail
            aria-label="Primary rail"
            animated={animated}
            header={
              <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-md bg-sidebar-accent text-xs font-semibold text-sidebar-accent-ink">
                I
              </span>
            }
            footer={<AccountMenu name="Ada Lovelace" handle="ada" email="ada.lovelace@example.com" animated={animated} />}
          >
            {NAV_PLACES.map((p) => (
              <NavItem key={p.id} current={place === p.id} icon={<Icon name={p.icon} />} onClick={() => setPlace(p.id)}>
                {p.label}
              </NavItem>
            ))}
          </Rail>
          <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
            <Heading size="section">{current.label}</Heading>
            <Text variant="muted">Hover or focus any icon on the rail to read its label. Unlike <Code>Sidebar</Code>, <Code>Rail</Code> stays an icon rail at every width.</Text>
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function DrawerSample({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [place, setPlace] = React.useState('inbox')
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const current = NAV_PLACES.find((p) => p.id === place) ?? NAV_PLACES[0]!
  return (
    <Section
      id="drawer"
      title="Drawer"
      note="A standalone slide-over navigation drawer on the sidebar surface: opens from the edge at any window width, aligns its brand header, search magnifier, group titles, icons and account on one 0px vertical axis, and closes when a place is chosen. Pair with `DrawerButton always` when the drawer is used on desktop too."
    >
      <Row label="in a window">
        <div data-sample="drawer" className="relative flex h-96 w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-line bg-paper">
          <PortalContainerProvider container={layer}>
            <AppShell
              className="h-full"
              contentLabel={current.label}
              titleBar={
                <TitleBar>
                  <Toolbar aria-label="Mail">
                    <DrawerButton always open={open} onOpen={() => setOpen((was) => !was)} animated={animated} />
                    <ToolbarBrand name="Mail" page={current.label} />
                    <ToolbarSpacer />
                  </Toolbar>
                </TitleBar>
              }
            >
              <Column pad="lg" gap="md">
                <Button variant="outline" onClick={() => setOpen(true)} className="self-start">
                  Open drawer
                </Button>
                <Text variant="muted">Current place: {current.label}. Choosing a row inside the drawer closes it automatically.</Text>
              </Column>
            </AppShell>
            <Drawer
              aria-label="Mail places"
              open={open}
              onOpenChange={setOpen}
              search
              animated={animated}
              header={<ToolbarBrand name="Mail" />}
              footer={<AccountMenu name="Ada Lovelace" handle="ada" email="ada.lovelace@example.com" animated={animated} />}
            >
              <SidebarGroup label="Places">
                {NAV_PLACES.slice(0, 4).map((p) => (
                  <NavItem
                    key={p.id}
                    current={place === p.id}
                    icon={<Icon name={p.icon} />}
                    end={p.count !== undefined ? <Count value={p.count} label={(n) => (n === 1 ? 'item' : 'items')} reserve /> : undefined}
                    onClick={() => setPlace(p.id)}
                  >
                    {p.label}
                  </NavItem>
                ))}
              </SidebarGroup>
              <SidebarGroup label="More" icon={<Icon name="settings" />} collapsible>
                <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => setPlace('settings')}>
                  Settings
                </NavItem>
              </SidebarGroup>
            </Drawer>
          </PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </div>
      </Row>
    </Section>
  )
}

export function ToolbarTabsSample() {
  const [view, setView] = React.useState('cleanup')
  const [filter, setFilter] = React.useState('all')
  const [pane, setPane] = React.useState('output')
  return (
    <Section
      id="toolbar-tabs"
      title="ToolbarTabs"
      note="Up to five views of the same weight as words in a toolbar: in the title bar right after the app, in a strip under the bar for filters of the current place, or compact (`size=&quot;sm&quot;`, `edge=&quot;top&quot;`) in a status bar."
    >
      <Row label="in the title bar">
        <div data-sample="toolbar-tabs-bar" className="w-full max-w-2xl overflow-hidden rounded-lg bg-paper shadow-sm">
          <TitleBar>
            <Toolbar aria-label="Xiox">
              <ToolbarBrand name="Xiox" />
              <ToolbarTabs aria-label="Views" value={view} onValueChange={setView}>
                <ToolbarTab value="cleanup">Cleanup</ToolbarTab>
                <ToolbarTab value="registry">Registry</ToolbarTab>
                <ToolbarTab value="developers">Developers</ToolbarTab>
                <ToolbarTab value="settings">Settings</ToolbarTab>
              </ToolbarTabs>
              <ToolbarSpacer />
            </Toolbar>
          </TitleBar>
          <div className="p-4 text-sm text-ink-soft">Showing: {view}</div>
        </div>
      </Row>
      <Row label="under the bar">
        <div data-sample="toolbar-tabs-under" className="w-full max-w-2xl overflow-hidden rounded-lg bg-paper shadow-sm">
          <div className="flex min-h-10 items-stretch border-b border-line px-2">
            <Toolbar aria-label="Filters">
              <ToolbarTabs aria-label="Message filters" value={filter} onValueChange={setFilter}>
                <ToolbarTab value="all">All</ToolbarTab>
                <ToolbarTab value="unread">Unread</ToolbarTab>
                <ToolbarTab value="flagged">Flagged</ToolbarTab>
              </ToolbarTabs>
            </Toolbar>
          </div>
          <div className="p-4 text-sm text-ink-soft">Filter: {filter}</div>
        </div>
      </Row>
      <Row label="compact in footer">
        <div data-sample="toolbar-tabs-footer" className="w-full max-w-2xl overflow-hidden rounded-lg bg-paper shadow-sm">
          <div className="p-4 text-sm text-ink-soft">Active console pane: {pane}</div>
          <div className="flex min-h-8 items-stretch border-t border-line px-2">
            <Toolbar aria-label="Console panes" size="sm">
              <ToolbarTabs aria-label="Panes" value={pane} onValueChange={setPane} edge="top" size="sm">
                <ToolbarTab value="output">Output</ToolbarTab>
                <ToolbarTab value="problems">Problems</ToolbarTab>
                <ToolbarTab value="terminal">Terminal</ToolbarTab>
              </ToolbarTabs>
            </Toolbar>
          </div>
        </div>
      </Row>
    </Section>
  )
}

const SAMPLE_WEEK = [
  { value: 'mon', label: 'Mon', note: '6 km', name: 'Monday, 6 kilometres' },
  { value: 'tue', label: 'Tue', note: '11 km', name: 'Tuesday, 11 kilometres' },
  { value: 'wed', label: 'Wed', note: '4 km', name: 'Wednesday, 4 kilometres', today: true },
  { value: 'thu', label: 'Thu', note: '9 km', name: 'Thursday, 9 kilometres' },
  { value: 'fri', label: 'Fri', note: 'rest', name: 'Friday, rest', disabled: true },
  { value: 'sat', label: 'Sat', note: '14 km', name: 'Saturday, 14 kilometres' },
  { value: 'sun', label: 'Sun', note: '7 km', name: 'Sunday, 7 kilometres' },
]

// The places of the walking app the head belongs to: the tabs at its foot are its own, not a mailbox's.
const WALK_PLACES = [
  { id: 'week', label: 'Week', icon: 'date' as IconName },
  { id: 'routes', label: 'Routes', icon: 'map' as IconName },
  { id: 'stats', label: 'Stats', icon: 'stats' as IconName },
  { id: 'profile', label: 'Profile', icon: 'account' as IconName },
]

export function PageHeadSample() {
  const [day, setDay] = React.useState('wed')
  const [place, setPlace] = React.useState('week')
  const items = WALK_PLACES
  const chosen = SAMPLE_WEEK.find((item) => item.value === day) ?? SAMPLE_WEEK[0]!
  return (
    <Section
      id="page-head"
      title="PageHead and DayStrip"
      note="The head of a screen on a phone: its name, large, a quiet line under it, an action at the end of the title's line, and under them what belongs to the whole screen. It stands where the `TitleBar` does when the frame is narrow (`AppShell titleBar`, chosen with `useAppShell()`). `DayStrip` is a week in one row, one day chosen: a radio group, the arrows move the choice."
    >
      <Row label="in a phone frame">
        <div data-sample="page-head" className="flex h-112 w-96 max-w-full flex-col overflow-hidden rounded-lg shadow-lg">
          <AppShell
            className="h-full"
            contentLabel="Week of walks"
            titleBar={
              <PageHead level={2} title="Week of walks" description="2 – 8 November" end={<Button size="icon" aria-label="Add a walk"><Icon name="plus" /></Button>}>
                <DayStrip aria-label="Day" items={SAMPLE_WEEK} value={day} onValueChange={setDay} />
              </PageHead>
            }
            bottomBar={
              <BottomTabs aria-label="Places" value={place} onValueChange={setPlace}>
                {items.map((p) => (
                  <BottomTab key={p.id} value={p.id} icon={<Icon name={p.icon} />}>
                    {p.label}
                  </BottomTab>
                ))}
              </BottomTabs>
            }
          >
            <Column pad="lg" gap="md">
              <ItemList aria-label={`Walks of ${chosen.name.split(',')[0]}`}>
                <ItemRow title="Ridge path" description="Open ground, wind in the afternoon" meta={chosen.note} />
                <ItemRow title="Back by the lake" description="Flat, in the shade after four" meta="3 km" />
              </ItemList>
            </Column>
          </AppShell>
        </div>
      </Row>
      <Row label="a title alone, and one with the way back">
        <div className="flex w-96 max-w-full flex-col gap-3">
          <div className="overflow-hidden rounded-lg shadow-sm"><PageHead level={2} title="Today" /></div>
          <div className="overflow-hidden rounded-lg shadow-sm">
            <PageHead level={2} title="Ridge path" description="11 km · 640 m of climb" start={<Button variant="ghost" size="icon" aria-label="Back to the week"><Icon name="back" /></Button>} />
          </div>
        </div>
      </Row>
      <Row label="the days alone: names only, and with a figure under each">
        <div className="flex w-96 max-w-full flex-col gap-3">
          <DayStrip aria-label="Day, names only" items={SAMPLE_WEEK.map(({ value, label, today }) => ({ value, label, today }))} value={day} onValueChange={setDay} />
          <DayStrip aria-label="Day, with a figure" items={SAMPLE_WEEK} value={day} onValueChange={setDay} />
        </div>
      </Row>
    </Section>
  )
}

export function BottomTabsSample() {
  const [place, setPlace] = React.useState('inbox')
  const items = NAV_PLACES.slice(0, 4)
  const current = items.find((p) => p.id === place) ?? items[0]!
  return (
    <Section
      id="bottom-tabs"
      title="BottomTabs"
      note="Bottom navigation bar for two to five primary places on phones and narrow windows: icon over label, equal-width tabs, accent bar on the top edge, and roving arrow keys. Works standalone or inside `AppShell bottomBar`. Its one central `action` is solid, or `quiet` when the screens have a solid action of their own (R3)."
    >
      <Row label="in a phone frame">
        <div data-sample="bottom-tabs" className="flex h-96 w-96 max-w-full flex-col overflow-hidden rounded-lg shadow-lg">
          <AppShell
            className="h-full"
            contentLabel={current.label}
            titleBar={
              <TitleBar>
                <Toolbar aria-label="Shop">
                  <ToolbarBrand name="Shop" page={current.label} />
                  <ToolbarSpacer />
                </Toolbar>
              </TitleBar>
            }
            bottomBar={
              <BottomTabs aria-label="Places" value={place} onValueChange={setPlace}>
                {items.map((p) => (
                  <BottomTab key={p.id} value={p.id} icon={<Icon name={p.icon} />}>
                    {p.label}
                  </BottomTab>
                ))}
              </BottomTabs>
            }
          >
            <Column pad="lg" gap="md">
              <ItemList aria-label={current.label}>
                <ItemRow title={`First of ${current.label.toLowerCase()}`} facts={[{ text: 'Today' }]} />
                <ItemRow title={`Second of ${current.label.toLowerCase()}`} facts={[{ text: 'Today' }]} />
              </ItemList>
            </Column>
          </AppShell>
        </div>
      </Row>
      <Row label="standalone">
        <div className="w-96 max-w-full overflow-hidden rounded-lg bg-paper shadow-sm">
          <BottomTabs aria-label="Standalone places" value={place} onValueChange={setPlace}>
            {items.map((p) => (
              <BottomTab key={p.id} value={p.id} icon={<Icon name={p.icon} />}>
                {p.label}
              </BottomTab>
            ))}
          </BottomTabs>
        </div>
      </Row>
      <Row label="with a central action, solid and quiet">
        {(['primary', 'quiet'] as const).map((emphasis) => (
          <div key={emphasis} className="w-96 max-w-full overflow-hidden rounded-lg bg-paper shadow-sm">
            <BottomTabs aria-label={`Places, ${emphasis} action`} value={place} onValueChange={setPlace} action={{ label: 'New order', emphasis, onClick: () => undefined }}>
              {items.map((p) => (
                <BottomTab key={p.id} value={p.id} icon={<Icon name={p.icon} />}>
                  {p.label}
                </BottomTab>
              ))}
            </BottomTabs>
          </div>
        ))}
      </Row>
    </Section>
  )
}

export function HubGridSample() {
  const [selected, setSelected] = React.useState<string | null>(null)
  return (
    <Section
      id="hub-grid"
      title="HubGrid"
      unframed
      note="A home of equal-weight destinations arranged in a self-sizing grid of 44px+ tiles (a wallet, a bank, a set of small tools). Icons take the accent on the soft accent ground (R2, R10); group under headings when there are more than twelve."
    >
      <Row label="services">
        <div data-sample="hub-grid" className="flex w-96 max-w-full flex-col gap-4 rounded-lg bg-paper p-4 shadow-sm">
          <HubGrid
            aria-label="Services"
            items={HUB_ITEMS.map((item) => ({ id: item.id, label: item.label, icon: <Icon name={item.icon} />, disabled: item.disabled }))}
            onSelect={setSelected}
          />
          <Card>
            <Heading size="label">Last opened</Heading>
            <Text>{HUB_ITEMS.find((i) => i.id === selected)?.label ?? 'Choose any tile'}</Text>
          </Card>
        </div>
      </Row>
    </Section>
  )
}

export function NavPagesSample({ animated }: { animated: boolean }) {
  const [stack, setStack] = React.useState<readonly NavPage[]>([{ id: 'settings', title: 'Settings' }])
  const [push, setPush] = React.useState(true)
  const top = stack[stack.length - 1]!
  const page = STACK_PAGES[top.id] ?? STACK_PAGES['settings']!
  return (
    <Section
      id="nav-pages"
      title="NavPages"
      note="A stack of pages for places inside places: shows one page at a time with a back button named after the parent page, a clickable trail above the title, `Alt+ArrowLeft` keyboard back, and focus moved to the new page title."
    >
      <Row label="multi-level stack">
        <div data-sample="nav-pages" className="flex h-96 w-96 max-w-full flex-col overflow-hidden rounded-lg bg-paper shadow-lg">
          <NavPages headingLevel={2} pages={stack} onBack={(to) => setStack((now) => now.slice(0, now.findIndex((p) => p.id === to.id) + 1))}>
            {page.rows.length > 0 ? (
              page.rows.map((row) => <SettingRow key={row} label={row} onClick={() => setStack((now) => [...now, { id: row, title: row }])} />)
            ) : (
              <SettingRow
                label={STACK_LEAVES[top.id]?.label ?? top.title}
                description={STACK_LEAVES[top.id]?.description}
                control={<Switch aria-label={STACK_LEAVES[top.id]?.label ?? top.title} checked={push} onCheckedChange={setPush} animated={animated} />}
              />
            )}
          </NavPages>
        </div>
      </Row>
    </Section>
  )
}

const PILL_STEPS = [
  { value: 'inbox', label: 'Inbox', icon: 'inbox' as IconName, count: 4 },
  { value: 'tasks', label: 'Tasks', icon: 'tasks' as IconName, count: 2 },
  { value: 'done', label: 'Done', icon: 'check' as IconName },
]

export function PillBarSample({ animated }: { animated: boolean }) {
  const [step, setStep] = React.useState('inbox')
  const [more, setMore] = React.useState(false)
  return (
    <Section
      id="pill-bar"
      title="PillBar"
      unframed
      note="A floating pill bar at the foot of a narrow screen for two to four steps of one flow, with optional rolling counts and a round trailing action button. On very narrow widths icons hide automatically so labels never clip."
    >
      <Row label="in a phone frame">
        <div data-sample="pill-bar" className="relative h-72 w-96 max-w-full overflow-hidden rounded-lg bg-paper-2 shadow-lg transform-gpu">
          <Column pad="lg" gap="sm">
            <Heading size="section">{more ? 'More options' : PILL_STEPS.find((item) => item.value === step)?.label ?? step}</Heading>
            <Text variant="muted">Floating pill navigator pinned to the foot of the viewport.</Text>
          </Column>
          <PillBar
            aria-label="Workflow steps"
            value={more ? 'more' : step}
            onValueChange={(next) => {
              setMore(false)
              setStep(next)
            }}
            animated={animated}
            items={PILL_STEPS.map(({ icon, ...item }) => ({ ...item, icon: <Icon name={icon} /> }))}
            action={{
              label: 'More',
              icon: <Icon name="more" />,
              active: more,
              onClick: () => setMore((prev) => !prev),
            }}
          />
        </div>
      </Row>
    </Section>
  )
}

export function SwipePagerSample({ animated }: { animated: boolean }) {
  const [index, setIndex] = React.useState(0)
  return (
    <Section
      id="swipe-pager"
      title="SwipePager"
      note="Swipe, use the scroll wheel, or press the fixed Previous and Next buttons to move one full-height page at a time. The keyboard supports `ArrowUp`, `ArrowDown`, `PageUp`, `PageDown`, `Home` and `End`."
    >
      <Row label="vertical pages">
        <div data-sample="swipe-pager" className="flex h-96 w-96 max-w-full flex-col overflow-hidden rounded-lg bg-paper shadow-sm">
          <SwipePager
            aria-label="Reading clips"
            items={SWIPE_CLIPS}
            getKey={(clip) => clip.id}
            index={index}
            onIndexChange={setIndex}
            animated={animated}
            renderPage={(clip, { index: at }) => (
              <Column pad="xl" gap="md" fill>
                <Heading size="label">
                  {clip.by} · {at + 1} of {SWIPE_CLIPS.length}
                </Heading>
                <Heading size="page" level={2}>
                  {clip.title}
                </Heading>
                <Text variant="muted">{clip.text}</Text>
              </Column>
            )}
          />
        </div>
      </Row>
    </Section>
  )
}

// Each sheet's count and summary are counted from its rows, so the head of a sheet and what it holds agree.
const PILE_STEPS = [
  { value: 'inbox', title: 'Inbox', icon: 'inbox' as IconName, tone: 'paper' as const, fact: 'Captured today', rows: ['Ask Marta about the venue', 'A shared shopping list', 'Train times to Turin'], summary: (n: number) => `${n} ${n === 1 ? 'thought waits' : 'thoughts wait'} for a place` },
  { value: 'today', title: 'Today', icon: 'date' as IconName, tone: 'soft' as const, fact: 'Today', rows: ['Send the invoice to Acme', 'Book the dentist'], summary: (n: number) => `${n} ${n === 1 ? 'task' : 'tasks'} planned for today` },
  { value: 'waiting', title: 'Waiting', icon: 'waiting' as IconName, tone: 'accent' as const, fact: 'This week', rows: ['Reply from the landlord'], summary: (n: number) => `${n} ${n === 1 ? 'reply' : 'replies'} expected this week` },
].map((step) => ({ ...step, description: step.summary(step.rows.length), count: step.rows.length }))

export function SheetPileSample({ animated }: { animated: boolean }) {
  const [step, setStep] = React.useState('inbox')
  const current = PILE_STEPS.find((s) => s.value === step) ?? PILE_STEPS[0]!
  return (
    <Section
      id="sheet-pile"
      title="SheetPile"
      unframed
      note="Two to four pages of one mobile flow: one sheet is open and the others wait stacked at the foot with their title, one-line summary and count. Tapping a stacked head (or swiping sideways when `swipe` is on) raises that sheet on the spring."
    >
      <Row label="stacked sheets">
        <div data-sample="sheet-pile" className="flex h-112 w-96 max-w-full flex-col overflow-hidden rounded-lg bg-paper-2 shadow-lg">
          <SheetPile
            aria-label="Flow steps"
            value={step}
            onValueChange={setStep}
            animated={animated}
            swipe
            items={PILE_STEPS.map((s) => ({
              value: s.value,
              title: s.title,
              description: s.description,
              icon: <Icon name={s.icon} />,
              count: s.count,
              tone: s.tone,
            }))}
          >
            <Column pad="lg" gap="md">
              <Heading size="section">{current.title}</Heading>
              <Text variant="muted">{current.description}</Text>
              <ItemList aria-label={current.title}>
                {current.rows.map((row) => <ItemRow key={row} title={row} facts={[{ text: current.fact }]} />)}
              </ItemList>
            </Column>
          </SheetPile>
        </div>
      </Row>
    </Section>
  )
}

const ARTICLE_SECTIONS = [
  { id: 'otp-overview', title: 'Overview', level: 2 as const, body: 'OnThisPage lists the headings of a reading page or wiki article in order, marking the section currently in view with aria-current and the accent.' },
  { id: 'otp-placement', title: 'Where it lives', level: 2 as const, body: 'Place it in the inspector of an AppShell beside a Prose column, or inside a Disclosure above the text on narrow screens.' },
  { id: 'otp-markdown', title: 'With MarkdownBlocks', level: 3 as const, body: 'Pass markdownHeadings(source) directly so the index always matches the rendered article anchors.' },
  { id: 'otp-scroll', title: 'Active heading tracking', level: 2 as const, body: 'Without currentId, an IntersectionObserver follows headings across the reading line automatically.' },
] as const

export function OnThisPageSample() {
  const pane = React.useRef<HTMLDivElement>(null)
  const navRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const onClick = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      const link = (event.target as Element).closest('a[href^="#otp-"]')
      const panel = pane.current
      const heading = document.getElementById(link?.getAttribute('href')?.slice(1) ?? '')
      if (!panel || !heading || !panel.contains(heading)) return
      event.preventDefault()
      panel.scrollTop += heading.getBoundingClientRect().top - panel.getBoundingClientRect().top
      heading.focus({ preventScroll: true })
    }
    nav.addEventListener('click', onClick)
    return () => nav.removeEventListener('click', onClick)
  }, [])
  return (
    <Section
      id="on-this-page"
      title="OnThisPage"
      note="Scroll the article or use its index. The progress bar follows the article pane, and the index marks the current heading."
    >
      <Row label="reading index">
        <div
          data-sample="on-this-page"
          className="grid w-full max-w-2xl grid-cols-1 gap-4 rounded-lg bg-paper p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_12rem]"
        >
          <div ref={pane} className="max-h-64 overflow-auto overscroll-x-contain overscroll-held sm:order-first" tabIndex={0} role="region" aria-label="Sample article" data-sample="reading-pane">
            <Column gap="lg" pad="sm">
              {ARTICLE_SECTIONS.map(({ id, title, body }) => (
                <Column key={id} gap="xs">
                  <Heading id={id} size="section" tabIndex={-1}>{title}</Heading>
                  <Text as="p" variant="soft">{body}</Text>
                </Column>
              ))}
            </Column>
          </div>
          <div ref={navRef} className="order-first border-b border-line pb-4 sm:order-none sm:border-s sm:border-b-0 sm:ps-4 sm:pb-0">
            <OnThisPage items={ARTICLE_SECTIONS.map(({ id, title, level }) => ({ id, title, level }))} progress />
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function CommandPaletteSample({ animated }: { animated: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [schemePick, setSchemePick] = React.useState<'light' | 'dark' | 'system'>('light')
  const [lastRun, setLastRun] = React.useState('Press Commands to open the palette. Try typing “arch”, “dark”, or opening Move to…')
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const commands = React.useMemo<readonly Command[]>(
    () => [
      { id: 'act.new', group: 'Actions', label: 'New document', shortcut: 'Ctrl N', icon: <Icon name="plus" />, keywords: ['create', 'page', 'file'], onSelect: () => setLastRun('Created a new document') },
      { id: 'act.copyLink', group: 'Actions', label: 'Copy link', shortcut: 'Ctrl L', icon: <Icon name="link" />, keywords: ['url', 'share'], onSelect: () => setLastRun('Copied link to clipboard') },
      {
        id: 'act.move',
        group: 'Actions',
        label: 'Move to…',
        icon: <Icon name="folder" />,
        keywords: ['folder', 'file', 'archive'],
        placeholder: 'Move to which folder?',
        children: [
          { id: 'move.inbox', label: 'Inbox', icon: <Icon name="inbox" />, onSelect: () => setLastRun('Moved to Inbox') },
          { id: 'move.projects', label: 'Projects', icon: <Icon name="folder" />, onSelect: () => setLastRun('Moved to Projects') },
          { id: 'move.archive', label: 'Archive', icon: <Icon name="archive" />, onSelect: () => setLastRun('Moved to Archive') },
        ],
      },
      {
        id: 'look.theme',
        group: 'Actions',
        label: 'Change appearance',
        icon: <Icon name="appearance" />,
        keywords: ['theme', 'dark', 'light', 'mode'],
        placeholder: 'Choose an appearance…',
        children: [
          { id: 'look.light', label: 'Light theme', checked: schemePick === 'light', icon: <Icon name="sun" />, onSelect: () => { setSchemePick('light'); setLastRun('Appearance set to Light') } },
          { id: 'look.dark', label: 'Dark theme', checked: schemePick === 'dark', icon: <Icon name="moon" />, onSelect: () => { setSchemePick('dark'); setLastRun('Appearance set to Dark') } },
          { id: 'look.system', label: 'Match system', checked: schemePick === 'system', icon: <Icon name="appearance" />, onSelect: () => { setSchemePick('system'); setLastRun('Appearance set to Match system') } },
        ],
      },
      {
        id: 'act.sync',
        group: 'Actions',
        label: 'Sync workspace',
        icon: <Icon name="refresh" />,
        keywords: ['async', 'save', 'cloud'],
        onSelect: () =>
          new Promise<void>((resolve) => {
            window.setTimeout(() => {
              setLastRun('Workspace synced')
              resolve()
            }, 650)
          }),
      },
      { id: 'act.archive', group: 'Actions', label: 'Archive selection', shortcut: 'E', icon: <Icon name="archive" />, disabled: true, onSelect: () => {} },
      { id: 'link.docs', group: 'Links', label: 'Documentation', icon: <Icon name="journal" />, keywords: ['help', 'guide'], href: '#guidelines', onSelect: () => setLastRun('Opened Documentation') },
      { id: 'go.settings', group: 'Links', label: 'Go to Settings', shortcut: 'G S', icon: <Icon name="settings" />, keywords: ['preferences'], onSelect: () => setLastRun('Navigated to Settings') },
    ],
    [schemePick],
  )
  return (
    <Section
      id="command-palette"
      title="CommandPalette"
      note="Jump-by-name navigation and action launcher (`Ctrl K`): fuzzy matches labels, camelCase initials and nested pages with inline emphasis, tracks recent commands, opens nested sub-pages with breadcrumbs (`Backspace` to go back), shows calm in-row progress and completion for async actions, and keeps keyboard hints in the footer."
    >
      <Row label="in a window">
        <div data-sample="command-palette" className="relative flex h-136 w-full max-w-2xl flex-col @xl/showcase:h-112 overflow-hidden rounded-lg border border-line bg-paper">
          <PortalContainerProvider container={layer}>
            <TitleBar>
              <Toolbar aria-label="Sample app">
                <ToolbarBrand name="Inbox" />
                <ToolbarSpacer />
                {/* No key here: Ctrl K on this page opens the showcase's own palette. */}
                <ToolbarButton label="Open command palette" variant="outline" onClick={() => setOpen(true)}>
                  Commands
                </ToolbarButton>
              </Toolbar>
            </TitleBar>
            <Column pad="lg" gap="md">
              <Button variant="outline" onClick={() => setOpen(true)} className="self-start">
                Open palette
              </Button>
              <Text variant="muted">{lastRun}</Text>
            </Column>
            <CommandPalette
              open={open}
              onOpenChange={setOpen}
              commands={commands}
              renderPreview={(command, path) => [...path, command].map(item => item.label).join(' / ')}
              renderActions={(command, close) => <Button size="sm" variant="outline" onClick={() => { setLastRun('Inspected ' + command.label); close() }}>Inspect command</Button>}
              defaultRecent={['act.copyLink', 'look.dark']}
              animated={animated}
            />
          </PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </div>
      </Row>
    </Section>
  )
}

const MESSAGES = [
  { subject: 'Q4 budget sign-off', from: 'Clara Bellini', preview: 'Attached are the revised figures for next quarter.' },
  { subject: 'Design review notes', from: 'Marco Conti', preview: 'Navigation forms are now standalone components in layout.' },
  { subject: 'Release v1.0.1 checklist', from: 'Elena Ferri', preview: 'All checks and browser tests are green.' },
  { subject: 'Invoice #2048', from: 'Billing', preview: 'Payment settled on 2 December.' },
] as const

export function ToolbarPagerSample() {
  const [message, setMessage] = React.useState(1)
  const [page, setPage] = React.useState(1)
  const current = MESSAGES[message - 1] ?? MESSAGES[0]
  return (
    <Section
      id="toolbar-pager"
      title="ToolbarPager"
      note="Sequential item navigation inside a toolbar («2 of 4»): moves to the previous or next item without returning to the list, disables at the ends while staying reachable by arrow keys, and announces position changes politely."
    >
      <Row label="vertical (list items)">
        <div data-sample="toolbar-pager-vertical" className="w-full max-w-2xl overflow-hidden rounded-lg bg-paper shadow-sm">
          <TitleBar>
            <Toolbar aria-label="Message reader">
              <ToolbarBrand name="Mail" page={current.subject} />
              <ToolbarSpacer />
              <ToolbarPager
                position={message}
                total={MESSAGES.length}
                onPrevious={() => setMessage((n) => Math.max(1, n - 1))}
                onNext={() => setMessage((n) => Math.min(MESSAGES.length, n + 1))}
                previousLabel="Previous message"
                nextLabel="Next message"
                previousShortcut="K"
                nextShortcut="J"
              />
            </Toolbar>
          </TitleBar>
          <Column pad="lg" gap="xs">
            <Heading size="small">{current.subject}</Heading>
            <Text variant="caption">{current.from}</Text>
            <Text variant="soft">{current.preview}</Text>
          </Column>
        </div>
      </Row>
      <Row label="horizontal (pages)">
        <div data-sample="toolbar-pager-horizontal" className="w-full max-w-2xl overflow-hidden rounded-lg bg-paper shadow-sm">
          <TitleBar>
            <Toolbar aria-label="Document pages">
              <ToolbarBrand name="Handbook" page={`Page ${page}`} />
              <ToolbarSpacer />
              <ToolbarPager
                direction="horizontal"
                position={page}
                total={6}
                onPrevious={() => setPage((n) => Math.max(1, n - 1))}
                onNext={() => setPage((n) => Math.min(6, n + 1))}
                previousLabel="Previous page"
                nextLabel="Next page"
              />
            </Toolbar>
          </TitleBar>
          <div className="p-4 text-sm text-ink-soft">Viewing page {page} of 6.</div>
        </div>
      </Row>
    </Section>
  )
}
