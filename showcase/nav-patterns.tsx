// Eleven ways to move around an app on a phone, each shown live in a frame as wide as one and built only with the
// toolkit's parts: tabs at the foot, the drawer, tabs at the top, a sheet from the foot, a hub, pages turned by a
// swipe, a stack of pages, a dock, a section strip and a switcher. The picker above the frame chooses the pattern; under it the table says when each one fits
// and which parts make it (docs/patterns.md, «Eleven ways to move around»). The overlays of the frame (the drawer, the
// sheet) mount into a layer of the frame, so they open inside it.
import * as React from 'react'
import { PortalContainerProvider } from '../src/index'
import { Button, Card, Column, Count, Heading, Icon, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Switch, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { HubGrid, ItemList, ItemRow, SettingRow, SwipePager } from '../src/components'
import { AppShell, FullscreenMenu, NavDock, NavStrip, PlaceSwitcher, DrawerButton, NavItem, NavPages, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, ToolbarTab, ToolbarTabs, type NavPage } from '../src/layout'
import { Section, See } from './parts'

const PATTERNS = [
  { id: 'tabs', name: 'Tabs at the foot', componentId: 'bottom-tabs', componentName: 'BottomTabs', line: 'The key screens, one tap away.', when: 'Two to five places of the same weight, each used every day.', not: 'Six places or more, or places inside places.', parts: 'BottomTabs (and BottomTab) in AppShell bottomBar; PillBar for the steps of one flow' },
  { id: 'drawer', name: 'Drawer', componentId: 'drawer', componentName: 'Drawer', line: 'The extras, tucked away.', when: 'Six places or more, places with counts, or places the person makes (folders, lists).', not: 'The two or three places used all day: out of sight, they are used less.', parts: 'Drawer (or Sidebar with open), DrawerButton, NavItem, SidebarGroup' },
  { id: 'top', name: 'Tabs at the top', componentId: 'toolbar-tabs', componentName: 'ToolbarTabs', line: 'Other views of the same page.', when: 'Two to four views of one set of things: for you, charts, all; list, board.', not: 'Primary destinations already accessible in the frame.', parts: 'ToggleGroup fill (up to four); Tabs for panels; ToolbarTabs in AppShell tabs' },
  { id: 'sheet', name: 'Sheet from the foot', componentId: 'sheet', componentName: 'Sheet', line: 'Make a pick, keep the page.', when: 'A choice or a short form that belongs to what is behind it: a ride on a map, a new task on a list.', not: 'A whole task of several steps, or a text to read: that is a page.', parts: 'Sheet, SheetContent side="bottom"; with modal={false} and disablePointerDismissal the page behind stays in use; ItemList of choices' },
  { id: 'hub', name: 'Hub', componentId: 'hub-grid', componentName: 'HubGrid', line: 'One home that leads to every part.', when: 'Many small parts of equal weight, each opened, used and left: a wallet, a bank, a set of tools.', not: 'An app with one main list: start on the list. More than twelve tiles: group them.', parts: 'HubGrid; each place a page of a NavPages' },
  { id: 'swipe', name: 'Pages by a swipe', componentId: 'swipe-pager', componentName: 'SwipePager', line: 'The swipe itself is the way on.', when: 'Things looked at whole, one a screen, in an order that matters little: clips, cards, a walk-through.', not: 'Things compared or searched: a list shows many at once.', parts: 'SwipePager; SwipeDeck when each card is a decision' },
  { id: 'stack', name: 'Stack', componentId: 'nav-pages', componentName: 'NavPages', line: 'Go a level deeper, then step back.', when: 'Places inside places: settings, a mailbox and its message, a folder and its files.', not: 'More than three levels: flatten, or search.', parts: 'NavPages; SettingRow or ItemRow as the rows that go deeper' },
  { id: 'dock', name: 'Navigation dock', componentId: 'nav-dock', componentName: 'NavDock', line: 'Keep a small set together.', when: 'Two to five frequent destinations near the thumb.', not: 'Queues that need counts or long names.', parts: 'NavDock in AppShell bottomBar' },
  { id: 'strip', name: 'Section strip', componentId: 'nav-strip', componentName: 'NavStrip', line: 'Browse sections horizontally.', when: 'Related sections with summaries or counts.', not: 'A deep hierarchy.', parts: 'NavStrip in AppShell tabs' },
  { id: 'fullscreen', name: 'Full-screen menu', componentId: 'fullscreen-menu', componentName: 'FullscreenMenu', line: 'Browse all places together.', when: 'The current screen needs the full width between visits.', not: 'Constant switching between a few destinations.', parts: 'FullscreenMenu in a Toolbar or PageHead' },
  { id: 'switcher', name: 'Place switcher', componentId: 'place-switcher', componentName: 'PlaceSwitcher', line: 'One place in view at a time.', when: 'Occasional switches in a busy workspace.', not: 'Frequent switching between two places.', parts: 'PlaceSwitcher in a Toolbar' },
] as const
/** Where the places of an app live on each kind of window: the same words as docs/patterns.md, «Choosing how to move around». */
const WHERE: readonly (readonly [string, string, string])[] = [
  ['Two to five places of the same weight', 'ToolbarTabs in the title bar, right after the app', 'Tabs at the foot (bottomBar)'],
  ['Six places or more, places with counts, places the person makes', 'Sidebar (a rail by itself when the width is short)', 'The drawer (Sidebar with open, DrawerButton)'],
  ['A short set at the foot', 'NavDock', 'NavDock or BottomTabs'],
  ['Sections with summaries', 'NavStrip under the title bar', 'NavStrip with horizontal scrolling'],
  ['Browse every destination', 'FullscreenMenu in the toolbar', 'FullscreenMenu in the head'],
  ['Occasional switches', 'PlaceSwitcher in the toolbar', 'PlaceSwitcher in the head'],
  ['Many small parts, each opened, used and left', 'A Sidebar of the parts, or a HubGrid as the first page', 'HubGrid as the home'],
  ['Things opened, closed and kept side by side', 'DocumentTabs in the one top row; Dock when groups are split', 'One thing at a time, and a list to choose it from'],
  ['A place inside a place', 'Beside the list: Inspector, ContentSplit, SplitPane, MultiPane', 'Over it: a page with the way back (NavPages)'],
]
type PatternId = (typeof PATTERNS)[number]['id']

const PLACES: readonly { id: string; label: string; icon: IconName; count?: number }[] = [
  { id: 'home', label: 'Home', icon: 'inbox' },
  { id: 'orders', label: 'Orders', icon: 'package', count: 2 },
  { id: 'saved', label: 'Saved', icon: 'pin' },
  { id: 'offers', label: 'Offers', icon: 'tag' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'help', label: 'Help', icon: 'info' },
]
const FOOT = PLACES.slice(0, 4)
const HUB: readonly { id: string; label: string; icon: IconName }[] = [
  { id: 'pay', label: 'Pay', icon: 'send' },
  { id: 'scan', label: 'Scan', icon: 'search' },
  { id: 'bills', label: 'Bills', icon: 'tasks' },
  { id: 'top-up', label: 'Top up', icon: 'plus' },
  { id: 'bank', label: 'Bank', icon: 'key' },
  { id: 'rewards', label: 'Rewards', icon: 'thumbUp' },
  { id: 'travel', label: 'Travel', icon: 'globe' },
  { id: 'history', label: 'History', icon: 'history' },
]
const RIDES = [
  { id: 'bike', title: 'Bike', price: '€ 5', wait: '3 min' },
  { id: 'car', title: 'Car', price: '€ 9', wait: '5 min' },
  { id: 'van', title: 'Van', price: '€ 16', wait: '9 min' },
] as const
const CLIPS = [
  { id: 'a', title: 'Set a quote so its edge reads straight', by: 'Typography', text: 'A line that opens with a quotation mark hangs it into the margin by half its width.' },
  { id: 'b', title: 'Put a window a little above the middle', by: 'Composition', text: 'Set at exactly half it reads as sagging: the eye takes the upper half for the larger one.' },
  { id: 'c', title: 'Take 4px off the side of an icon', by: 'Buttons', text: 'An icon is lighter than a word, so with equal padding the words read as pushed aside.' },
] as const
const SETTINGS: Readonly<Record<string, { title: string; rows: readonly string[] }>> = {
  settings: { title: 'Settings', rows: ['Notifications', 'Look', 'Account'] },
  Notifications: { title: 'Notifications', rows: ['Push notifications', 'Email', 'Sound'] },
  Look: { title: 'Look', rows: [] },
  Account: { title: 'Account', rows: [] },
  'Push notifications': { title: 'Push notifications', rows: [] },
  Email: { title: 'Email', rows: [] },
  Sound: { title: 'Sound', rows: [] },
}

/** A few rows of made-up content, so a place is not empty. */
const Rows = ({ of }: { of: string }) => (
  <ItemList aria-label={of}>
    {['First', 'Second', 'Third', 'Fourth'].map((n) => (
      <ItemRow key={n} title={`${n} of ${of.toLowerCase()}`} facts={[{ text: 'Today' }]} />
    ))}
  </ItemList>
)

export function NavPatterns({ animated }: { animated: boolean }) {
  const [pattern, setPattern] = React.useState<PatternId>('tabs')
  const [place, setPlace] = React.useState('home')
  const [service, setService] = React.useState('')
  const [menu, setMenu] = React.useState(false)
  const [view, setView] = React.useState('for-you')
  const [picking, setPicking] = React.useState(true)
  const [ride, setRide] = React.useState<string | null>(null)
  const [clip, setClip] = React.useState(0)
  const [stack, setStack] = React.useState<readonly NavPage[]>([{ id: 'settings', title: 'Settings' }])
  const [push, setPush] = React.useState(true)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const chosen = PATTERNS.find((p) => p.id === pattern)!
  const placeLabel = PLACES.find((p) => p.id === place)?.label ?? 'Home'
  const top = stack[stack.length - 1]!
  const page = SETTINGS[top.id] ?? SETTINGS['settings']!

  const bar = (name: string, where: string, start?: React.ReactNode) => (
    <TitleBar>
      <Toolbar aria-label={name}>
        {start}
        <ToolbarBrand name={name} page={where} />
        <ToolbarSpacer />
      </Toolbar>
    </TitleBar>
  )

  const navigation = { 'aria-label': 'Places', places: pattern === 'dock' ? FOOT : PLACES, value: place, onValueChange: setPlace }
  const shell =
    pattern === 'dock' || pattern === 'strip' || pattern === 'switcher' || pattern === 'fullscreen' ? (
      <AppShell
        className="h-full"
        contentLabel={placeLabel}
        titleBar={pattern === 'fullscreen' ? <TitleBar><Toolbar aria-label="Shop"><FullscreenMenu {...navigation} /><ToolbarBrand name="Shop" page={placeLabel} /></Toolbar></TitleBar> : pattern === 'switcher' ? <TitleBar><Toolbar aria-label="Shop"><ToolbarBrand name="Shop" /><PlaceSwitcher {...navigation} /></Toolbar></TitleBar> : bar('Shop', placeLabel)}
        tabs={pattern === 'strip' ? <NavStrip {...navigation} /> : undefined}
        bottomBar={pattern === 'dock' ? <NavDock {...navigation} /> : undefined}
      >
        <Column pad="lg"><Rows of={placeLabel} /></Column>
      </AppShell>
    ) : pattern === 'tabs' ? (
      <AppShell
        className="h-full"
        contentLabel={placeLabel}
        titleBar={bar('Shop', placeLabel)}
        bottomBar={
          <Toolbar aria-label="Places of the shop">
            <ToolbarTabs aria-label="Places" value={FOOT.some((p) => p.id === place) ? place : 'home'} onValueChange={setPlace} edge="top" layout="stacked">
              {FOOT.map((p) => (
                <ToolbarTab key={p.id} value={p.id} icon={<Icon name={p.icon} />}>
                  {p.label}
                </ToolbarTab>
              ))}
            </ToolbarTabs>
          </Toolbar>
        }
      >
        <Column pad="lg">
          <Rows of={placeLabel} />
        </Column>
      </AppShell>
    ) : pattern === 'drawer' ? (
      <AppShell
        className="h-full"
        contentLabel={placeLabel}
        titleBar={bar('Shop', placeLabel, <DrawerButton onOpen={() => setMenu(true)} animated={animated} />)}
        sidebar={
          <Sidebar aria-label="Places" search="adaptive" open={menu} onOpenChange={setMenu} animated={animated}>
            <SidebarGroup>
              {PLACES.map((p) => (
                <NavItem key={p.id} railIndicator current={place === p.id} onClick={() => { setPlace(p.id); setMenu(false) }} icon={<Icon name={p.icon} />} end={p.count ? <Count value={p.count} label={(n) => (n === 1 ? 'order' : 'orders')} reserve /> : undefined}>
                  {p.label}
                </NavItem>
              ))}
            </SidebarGroup>
          </Sidebar>
        }
      >
        <Column pad="lg" gap="lg">
          <Button variant="outline" onClick={() => setMenu(true)}>
            Open the places
          </Button>
          <Rows of={placeLabel} />
        </Column>
      </AppShell>
    ) : pattern === 'top' ? (
      <AppShell className="h-full" contentLabel="Store" titleBar={bar('Store', 'Browse')}>
        <Column pad="lg" gap="lg">
          <ToggleGroup aria-label="Views of the store" value={view} onValueChange={setView} fill animated={animated}>
            <ToggleGroupItem value="for-you">For you</ToggleGroupItem>
            <ToggleGroupItem value="charts">Top charts</ToggleGroupItem>
            <ToggleGroupItem value="kids">Kids</ToggleGroupItem>
          </ToggleGroup>
          <Rows of={view === 'for-you' ? 'For you' : view === 'charts' ? 'Top charts' : 'Kids'} />
        </Column>
      </AppShell>
    ) : pattern === 'sheet' ? (
      <AppShell className="h-full" contentLabel="Ride" titleBar={bar('Ride', 'Via Roma 12')}>
        <Column pad="lg" gap="lg">
          <Card pad="xl">
            <Heading size="small">Via Roma 12</Heading>
            <Text variant="muted">{ride ? `A ${ride} is on its way. The page behind the sheet did not move.` : 'Where the ride starts. The choice opens over this page and leaves it in place.'}</Text>
          </Card>
          <Button variant="outline" onClick={() => setPicking(true)}>
            Choose a ride
          </Button>
        </Column>
        <Sheet open={picking} onOpenChange={setPicking} modal={false} disablePointerDismissal>
          <SheetContent side="bottom" animated={animated}>
            <SheetHeader>
              <SheetTitle>Choose a ride</SheetTitle>
              <SheetDescription>From Via Roma 12.</SheetDescription>
            </SheetHeader>
            <Column pad="lg">
              <ItemList aria-label="Rides">
                {RIDES.map((r) => (
                  <ItemRow key={r.id} title={r.title} facts={[{ text: r.wait }, { text: r.price }]} onClick={() => { setRide(r.title.toLowerCase()); setPicking(false) }} />
                ))}
              </ItemList>
            </Column>
          </SheetContent>
        </Sheet>
      </AppShell>
    ) : pattern === 'hub' ? (
      <AppShell className="h-full" contentLabel="Home" titleBar={bar('Wallet', 'Home')}>
        <Column pad="lg" gap="xl">
          <HubGrid aria-label="Services" items={HUB.map((h) => ({ id: h.id, label: h.label, icon: <Icon name={h.icon} /> }))} onSelect={setService} />
          <Card>
            <Heading size="label">Last opened</Heading>
            <Text>{HUB.find((h) => h.id === service)?.label ?? 'Nothing yet'}</Text>
          </Card>
        </Column>
      </AppShell>
    ) : pattern === 'swipe' ? (
      <AppShell className="h-full" contentLabel="Clips" titleBar={bar('Clips', `${clip + 1} of ${CLIPS.length}`)}>
        <SwipePager
          aria-label="Clips"
          items={CLIPS}
          getKey={(c) => c.id}
          index={clip}
          onIndexChange={setClip}
          animated={animated}
          renderPage={(c) => (
            <Column pad="xl" gap="md" fill>
              <Heading size="label">{c.by}</Heading>
              <Heading size="page" level={2}>
                {c.title}
              </Heading>
              <Text variant="muted">{c.text}</Text>
            </Column>
          )}
        />
      </AppShell>
    ) : (
      <AppShell className="h-full" contentLabel={top.title}>
        <NavPages headingLevel={2} pages={stack} onBack={(to) => setStack(stack.slice(0, stack.findIndex((p) => p.id === to.id) + 1))}>
          {page.rows.length > 0 ? (
            page.rows.map((row) => <SettingRow key={row} label={row} onClick={() => setStack([...stack, { id: row, title: row }])} />)
          ) : (
            <SettingRow label={top.title} description="The last level: a choice, and the way back above." control={<Switch aria-label={top.title} checked={push} onCheckedChange={setPush} animated={animated} />} />
          )}
        </NavPages>
      </AppShell>
    )

  return (
    <Section id="practices-nav-patterns" icon="structure" title="Eleven ways to move around" note="Try each pattern in a phone frame. For primary navigation, choose tabs at the foot, a drawer, a hub, a dock, a strip, a switcher or a full-screen menu.">
      <div className="max-w-4xl overflow-x-auto">
        <table data-sample="nav-places" className="w-full text-sm">
          <caption className="sr-only">Where the places of an app live</caption>
          <thead>
            <tr className="border-b border-line text-start text-2xs font-medium text-ink-mute">
              {['The app has', 'On a computer', 'On a phone'].map((head) => (
                <th key={head} scope="col" className="py-2 pe-4 text-start font-medium">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WHERE.map(([has, computer, phone]) => (
              <tr key={has} className="border-b border-line align-top">
                <th scope="row" className="py-2 pe-4 text-start font-medium text-ink">
                  {has}
                </th>
                <td className="py-2 pe-4 text-ink-soft">{computer}</td>
                <td className="py-2 pe-4 text-ink-soft">{phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        {PATTERNS.map((p, i) => (
          <Button key={p.id} variant={p.id === pattern ? 'secondary' : 'ghost'} size="sm" aria-pressed={p.id === pattern} onClick={() => {
            if ((p.id === 'dock' || p.id === 'tabs') && !FOOT.some((item) => item.id === place)) setPlace('home')
            setPattern(p.id)
          }}>
            {i + 1}. {p.name}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p data-sample="nav-pattern-advice" className="max-w-3xl text-sm text-ink-soft">
          <span className="font-semibold text-ink">{chosen.line}</span> Use it for: {chosen.when} Not for: {chosen.not} Built with: {chosen.parts}.
        </p>
        <See view={pattern === 'sheet' ? 'primitives' : pattern === 'swipe' || pattern === 'hub' ? 'components' : 'layouts'} id={chosen.componentId}>
          {chosen.componentName}
        </See>
      </div>
      <div className="max-w-full overflow-x-auto p-1 pb-6">
        <div data-sample="nav-pattern" data-pattern={pattern} className="relative flex h-[42rem] w-[24.375rem] max-w-full flex-col overflow-hidden rounded-lg shadow-lg">
          <PortalContainerProvider container={layer}>{shell}</PortalContainerProvider>
          <div ref={setLayer} className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto" />
        </div>
      </div>
    </Section>
  )
}
