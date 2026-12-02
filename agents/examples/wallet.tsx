// Wallet: One model of navigation on a computer and on a phone: the parts of the app are a sidebar on a wide window and a hub on a narrow one, and a part inside a part is a page with the way back on both (docs/patterns.md, «Choosing how to move around»).
// A whole app in the toolkit's frame, written by hand (showcase/written/wallet.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState } from 'react'
import { useMedia } from '@acaprino/sigrid'
import { Column, Icon, Switch, Text, type IconName } from '@acaprino/sigrid/primitives'
import { Empty, HubGrid, ItemList, ItemRow, SettingRow } from '@acaprino/sigrid/components'
import { AppShell, NavItem, NavPages, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, type NavPage } from '@acaprino/sigrid/layout'

type Place = { id: string; title: string; icon?: IconName; inside?: readonly string[] }
// The places of the app: the five parts, and the places inside them. The same on every window.
const PLACES: Readonly<Record<string, Place>> = {
  pay: { id: 'pay', title: 'Pay', icon: 'send' },
  bills: { id: 'bills', title: 'Bills', icon: 'tasks' },
  rewards: { id: 'rewards', title: 'Rewards', icon: 'thumbUp' },
  history: { id: 'history', title: 'History', icon: 'history' },
  settings: { id: 'settings', title: 'Settings', icon: 'settings', inside: ['notifications', 'security'] },
  notifications: { id: 'notifications', title: 'Notifications', inside: ['push', 'email'] },
  security: { id: 'security', title: 'Security' },
  push: { id: 'push', title: 'Push notifications' },
  email: { id: 'email', title: 'Email' },
}
const PARTS = ['pay', 'bills', 'rewards', 'history', 'settings'] as const
const HOME: NavPage = { id: 'home', title: 'Wallet' }
const BILLS = [
  { id: 'power', title: 'Electricity', due: 'Friday', amount: '€ 64' },
  { id: 'water', title: 'Water', due: '12 December', amount: '€ 31' },
  { id: 'net', title: 'Internet', due: '20 December', amount: '€ 29' },
] as const

export function App() {
  // Where the person is: the part, then the places inside it. Empty: the home (on a narrow window only).
  const [path, setPath] = useState<readonly string[]>([])
  const [on, setOn] = useState<Readonly<Record<string, boolean>>>({ push: true, email: false, security: true })
  // Under this width the parts are a hub and every place is a page; over it they are the sidebar.
  const narrow = useMedia('(width < 620px)')
  // A wide window always shows a part: the first, when none was chosen.
  const shown = !narrow && path.length === 0 ? ['pay'] : path
  const here = PLACES[shown[shown.length - 1] ?? '']
  const pages: readonly NavPage[] = [...(narrow ? [HOME] : []), ...shown.map((id) => ({ id, title: PLACES[id]!.title }))]
  const back = (to: NavPage) => setPath(to.id === HOME.id ? [] : shown.slice(0, shown.indexOf(to.id) + 1))

  const page = !here ? (
    // The home of a narrow window: every part, one press away.
    <HubGrid aria-label="Parts of the wallet" items={PARTS.map((id) => ({ id, label: PLACES[id]!.title, icon: <Icon name={PLACES[id]!.icon ?? 'all'} /> }))} onSelect={(id) => setPath([id])} />
  ) : here.inside ? (
    // A place that holds places: each row goes a level deeper.
    <Column>
      {here.inside.map((id) => (
        <SettingRow key={id} label={PLACES[id]!.title} onClick={() => setPath([...shown, id])} />
      ))}
    </Column>
  ) : here.id === 'bills' ? (
    <ItemList aria-label="Bills to pay">
      {BILLS.map((bill) => (
        <ItemRow key={bill.id} title={bill.title} facts={[{ text: `Due ${bill.due}` }, { text: bill.amount }]} />
      ))}
    </ItemList>
  ) : here.id in on ? (
    // The last level: one choice, which takes effect at once.
    <Column>
      <SettingRow label={here.title} description={on[here.id] ? 'On' : 'Off'} control={<Switch aria-label={here.title} checked={on[here.id] ?? false} onCheckedChange={(checked) => setOn({ ...on, [here.id]: checked })} />} />
    </Column>
  ) : (
    <Empty fill title={`Nothing in ${here.title} yet`} description="What you do here will show in this place." />
  )

  return (
    <AppShell
      contentLabel={here?.title ?? HOME.title}
      titleBar={
        narrow ? undefined : (
          <TitleBar>
            <Toolbar aria-label="Wallet">
              <ToolbarBrand name="Wallet" page={PLACES[shown[0] ?? '']?.title} />
            </Toolbar>
          </TitleBar>
        )
      }
      sidebar={
        narrow ? undefined : (
          <Sidebar aria-label="Parts of the wallet">
            <SidebarGroup>
              {PARTS.map((id) => (
                <NavItem key={id} current={shown[0] === id} onClick={() => setPath([id])} icon={<Icon name={PLACES[id]!.icon ?? 'all'} />}>
                  {PLACES[id]!.title}
                </NavItem>
              ))}
            </SidebarGroup>
          </Sidebar>
        )
      }
    >
      <NavPages pages={pages} onBack={back}>
        {page}
      </NavPages>
      {narrow && path.length === 0 ? (
        <Column pad="lg">
          <Text variant="muted">The same five parts are the sidebar of a wide window.</Text>
        </Column>
      ) : null}
    </AppShell>
  )
}
