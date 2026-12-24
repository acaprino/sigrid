// Mail: A mail client: folders in a sidebar that is a drawer on a phone, a list, the message beside it, its actions under it.
// A whole app in the toolkit's frame, written by hand (showcase/written/mail.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState, type ReactNode } from 'react'
import { focusContent, useDesktopGuard, useMedia } from '@acaprino/sigrid'
import {
  Avatar, Button, Cluster, Column, Count, Heading, Icon, Switch, Text,
} from '@acaprino/sigrid/primitives'
import { Empty, ItemList, ItemRow, SettingRow, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import {
  AppShell, DrawerButton, Inspector, NavItem, Places, Sidebar, SidebarGroup, SidebarRow, TitleBar, Toolbar,
  ToolbarBrand, ToolbarButton, ToolbarSearch, ToolbarSpacer, ToolbarTab, ToolbarTabs, WindowControls,
} from '@acaprino/sigrid/layout'
import { KeyHints } from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Screen = 'inbox' | 'settings'
export const SCREENS: Record<Screen, string> = { inbox: 'Inbox', settings: 'Settings' }
// Where the app runs: a Tauri window of its own on a computer, or a browser (or a phone, where the system draws the window).
const HOST = readHost()

type Message = { id: string; from: string; address: string; subject: string; time: string; unread: boolean; body: string }
const FIRST_MESSAGES: Message[] = [
  { id: 'proposal', from: 'Maria Rossi', address: 'maria.rossi@studio-example.com', subject: 'Q4 proposal: can you review by Thursday?', time: '09:42', unread: true, body: 'I attached the draft of the Q4 proposal. Two numbers on page 3 still need your eye: the travel budget and the cost of the two new licences.' },
  { id: 'review', from: 'Luca Bianchi', address: 'luca.bianchi@studio-example.com', subject: 'Design review moved to 3 pm', time: '08:15', unread: true, body: 'The room was taken at two, so the design review starts at 3 pm in the small one. The agenda stays the same.' },
  { id: 'dinner', from: 'Sofia', address: 'sofia@example.com', subject: 'Dinner on Saturday?', time: 'Sun', unread: false, body: 'We are thinking of the place by the river, around eight. Tell me if you can come and I will book the table.' },
  { id: 'invoice', from: 'Accounting', address: 'accounting@studio-example.com', subject: 'Invoice 2291 for October', time: 'Fri', unread: false, body: 'Invoice 2291 is ready. It is due in thirty days from the date of issue.' },
]

export function App({ initialScreen = 'inbox' }: { initialScreen?: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen)
  const [menu, setMenu] = useState(false)
  // The details start open only where they are docked beside the content: on a narrow frame they would cover it.
  const [details, setDetails] = useState(() => window.matchMedia('(min-width: 1000px)').matches)
  const [notices, setNotices] = useState<ToastItem[]>([])
  const [search, setSearch] = useState('')
  const [view, setView] = useState('smart')
  const [messages, setMessages] = useState(FIRST_MESSAGES)
  const [selected, setSelected] = useState('proposal')
  // Under this width the frame is laid out as on a phone: the sidebar is a drawer, the tabs are at the foot.
  const narrow = useMedia('(width < 620px)')
  // A window of its own on a computer: the app draws the window's bar, and takes the browser's own keys away.
  const ownWindow = HOST.ownWindow && !narrow
  useDesktopGuard(ownWindow)
  // The window's three buttons, wired to the Tauri window; in a browser they do nothing and are not drawn.
  const windowControls = useWindowControls({ enabled: ownWindow })
  const go = (next: Screen) => {
    setScreen(next)
    setMenu(false)
  }
  const say = (text: string, undo?: () => void) => {
    const id = crypto.randomUUID()
    const dismiss = () => setNotices((list) => list.filter((notice) => notice.id !== id))
    setNotices((list) => [...list, undo ? { id, text, undo: { onClick: () => { undo(); dismiss() } } } : { id, text }])
  }
  // The message beside the list, and what its actions act on, is the row that is chosen.
  const message = messages.find((entry) => entry.id === selected) ?? messages[0]
  const toRead = messages.filter((entry) => entry.unread).length
  const show = (id: string) => {
    setMessages((list) => list.map((entry) => (entry.id === id ? { ...entry, unread: false } : entry)))
    setSelected(id)
    setDetails(true)
  }
  const archive = (entry: Message) => {
    const at = messages.indexOf(entry)
    const left = messages.filter((other) => other !== entry)
    setMessages(left)
    setSelected(left[Math.min(at, left.length - 1)]?.id ?? '')
    // The button leaves with the last message.
    if (!left.length) focusContent()
    say('Archived', () => {
      setMessages((list) => [...list.slice(0, at), entry, ...list.slice(at)])
      setSelected(entry.id)
    })
  }

  const content: Record<Screen, ReactNode> = {
    inbox: message ? (
      <Column gap="lg" pad="sm">
        <ItemList aria-label="Messages">
          {messages.map((entry) => (
            <ItemRow
              key={entry.id}
              title={entry.from}
              description={entry.subject}
              meta={entry.time}
              unread={entry.unread}
              current={entry === message}
              onClick={() => show(entry.id)}
            />
          ))}
        </ItemList>
      </Column>
    ) : (
      <Empty fill title="Nothing left in the inbox" action={<Button variant="outline" onClick={() => say('A new message would open here')}>New message</Button>} />
    ),
    settings: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading>Accounts</Heading>
        <Column gap="xs">
          <SettingRow label="Work" description="alex@studio-example.com" onClick={() => {}} />
          <SettingRow
            label="Notices of new mail"
            details={{ label: 'Delivery', children: 'Only messages in the inbox trigger a notification.' }}
            control={<Switch aria-label="Notices of new mail" defaultChecked />}
          />
        </Column>
      </Column>
    ),
  }
  const inspector: Partial<Record<Screen, ReactNode>> = {
    inbox: message && (
      <Inspector title="Message" open={details} onOpenChange={setDetails}>
        <Column gap="lg">
          <Heading size="small">{message.subject}</Heading>
          <Cluster gap="md" wrap={false}>
            <Avatar name={message.from} size="sm" decorative />
            <Column gap="xs">
              <Text variant="strong">{message.from}</Text>
              <Text variant="note">{message.address}, to you</Text>
            </Column>
          </Cluster>
          <Text as="p" variant="soft">{message.body}</Text>
        </Column>
      </Inspector>
    ),
  }
  const actions: Partial<Record<Screen, ReactNode>> = {
    inbox: message && (
      <>
        <Button variant="outline" onClick={() => archive(message)}>Archive</Button>
        <Button onClick={() => say('A reply would open here')}>Reply</Button>
      </>
    ),
  }

  return (
    <>
      <AppShell
        desktop={ownWindow}
        contentLabel={SCREENS[screen]}
        titleBar={
          <TitleBar
            dragProps={ownWindow ? DRAG_REGION : undefined}
            windowControls={ownWindow ? <WindowControls {...windowControls} /> : undefined}
          >
            <Toolbar aria-label="Mail">
              <DrawerButton onOpen={() => setMenu(true)} />
              <ToolbarBrand name="Mail" page={SCREENS[screen]} />
              <ToolbarSpacer />
              <ToolbarSearch
                label="Search the mail"
                value={search}
                onValueChange={setSearch}
                closed="field"
                shortcut="Ctrl K"
              />
              <ToolbarButton
                label="New message"
                icon={<Icon name="plus" />}
                shortcut="N"
                variant="outline"
                onClick={() => say('A new message would open here')}
              >
                New message
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        }
        tabs={
          <Toolbar aria-label="Views">
            <ToolbarTabs aria-label="Views" value={view} onValueChange={setView}>
              <ToolbarTab value="smart">Smart</ToolbarTab>
              <ToolbarTab value="all">All</ToolbarTab>
              <ToolbarTab value="unread">Unread</ToolbarTab>
            </ToolbarTabs>
          </Toolbar>
        }
        sidebar={
          <Sidebar
            aria-label="Places"
            open={menu}
            onOpenChange={setMenu}
            footer={<SidebarRow leading={<Avatar name="Alex" size="xs" decorative />}>Alex</SidebarRow>}
          >
            <SidebarGroup label="Folders" icon={<Icon name="inbox" />}>
              <NavItem
                current={screen === 'inbox'}
                icon={<Icon name="inbox" />}
                railIndicator
                end={<Count value={toRead} label="items" reserve />}
                onClick={() => go('inbox')}
              >
                Inbox
              </NavItem>
              <NavItem icon={<Icon name="clock" />}>Snoozed</NavItem>
              <NavItem icon={<Icon name="rename" />}>Drafts</NavItem>
              <NavItem icon={<Icon name="send" />}>Sent</NavItem>
              <NavItem icon={<Icon name="archive" />}>Archive</NavItem>
            </SidebarGroup>
            <SidebarGroup>
              <NavItem
                current={screen === 'settings'}
                icon={<Icon name="settings" />}
                onClick={() => go('settings')}
              >
                Settings
              </NavItem>
            </SidebarGroup>
          </Sidebar>
        }
        inspector={inspector[screen]}
        actions={actions[screen]}
        footer={
          !narrow ? (
            <>
              <Text>Connected</Text>
              <Text>{toRead} to read</Text>
              <ToolbarSpacer />
              <KeyHints ids={[{ keys: 'R', label: 'reply' }]} />
              <KeyHints ids={[{ keys: 'E', label: 'archive' }]} />
            </>
          ) : undefined
        }
      >
        <Places current={screen} screens={content} />
      </AppShell>
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((notice) => notice.id !== id))} />
    </>
  )
}
