// Tasks: A to-do list: a sidebar on a computer, tabs at the foot on a phone, a list with its details, a board and a settings page.
// A whole app in the toolkit's frame, written by hand (showcase/written/tasks.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState, type ReactNode } from 'react'
import { focusContent, useDesktopGuard, useMedia } from '@acaprino/sigrid'
import {
  Avatar, Button, Card, Cluster, Column, Count, Grid, Heading, Icon, Input, Switch, Text, Textarea,
  ToggleGroup, ToggleGroupItem,
} from '@acaprino/sigrid/primitives'
import {
  DateField, Empty, FormField, ItemList, ItemRow, SettingRow, Toasts, type ToastItem,
} from '@acaprino/sigrid/components'
import {
  AppShell, BottomTab, BottomTabs, Inspector, NavItem, Places, Sidebar, SidebarGroup, SidebarRow, TitleBar,
  Toolbar, ToolbarBrand, ToolbarButton, ToolbarSearch, ToolbarSpacer, WindowControls,
} from '@acaprino/sigrid/layout'
import { KeyHints } from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Screen = 'today' | 'board' | 'settings'
export const SCREENS: Record<Screen, string> = { today: 'Today', board: 'Board', settings: 'Settings' }
// Where the app runs: a Tauri window of its own on a computer, or a browser (or a phone, where the system draws the window).
const HOST = readHost()

type Task = { id: string; title: string; project: string; due: string | null; notes: string; priority: string; unread: boolean; done: boolean }
// A date as `DateField` holds it («2026-12-24»), so many days from today: Swedish writes dates that way.
const dayFrom = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('sv')
}
const dueLabel = (due: string | null) =>
  !due ? undefined : due === dayFrom(0) ? 'Today' : new Date(`${due}T00:00`).toLocaleDateString('en', { weekday: 'short', day: 'numeric' })
const FIRST_TASKS: Task[] = [
  { id: 'contract', title: 'Read the terms of the new contract', project: 'Electricity contract', due: dayFrom(0), notes: 'Check the notice period.', priority: 'p1', unread: true, done: false },
  { id: 'carpenter', title: 'Ask the carpenter for a quote', project: 'Kitchen renovation', due: dayFrom(0), notes: '', priority: 'p2', unread: false, done: false },
  { id: 'pass', title: 'Renew the transit pass', project: 'No project', due: dayFrom(3), notes: '', priority: 'none', unread: false, done: false },
]

export function App({ initialScreen = 'today' }: { initialScreen?: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen)
  const [menu, setMenu] = useState(false)
  // The details start open only where they are docked beside the content: on a narrow frame they would cover it.
  const [details, setDetails] = useState(() => window.matchMedia('(min-width: 1000px)').matches)
  const [notices, setNotices] = useState<ToastItem[]>([])
  const [search, setSearch] = useState('')
  const [tasks, setTasks] = useState(FIRST_TASKS)
  const [selected, setSelected] = useState('contract')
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
  // The list, the card and the details read the same tasks: a change in one place is seen in the others.
  const open = tasks.filter((task) => !task.done)
  const now = open[0]
  const current = open.find((task) => task.id === selected) ?? now
  const change = (id: string, values: Partial<Task>) => setTasks((list) => list.map((task) => (task.id === id ? { ...task, ...values } : task)))
  const show = (id: string) => {
    change(id, { unread: false })
    setSelected(id)
    setDetails(true)
  }
  const add = () => {
    const task: Task = { id: crypto.randomUUID(), title: '', project: 'No project', due: dayFrom(0), notes: '', priority: 'none', unread: false, done: false }
    setTasks((list) => [...list, task])
    setSelected(task.id)
    setDetails(true)
    if (!now) focusContent()
    go('today')
    say('Added to Today', () => setTasks((list) => list.filter((entry) => entry.id !== task.id)))
  }
  const complete = (id: string) => {
    change(id, { done: true })
    // The button leaves with the last task.
    if (open.length === 1) focusContent()
    say('Completed', () => change(id, { done: false }))
  }

  const content: Record<Screen, ReactNode> = {
    today: now ? (
      <Column gap="lg" pad="lg" width="page">
        <Card>
          <Text as="p" variant="note">Now</Text>
          <Heading size="small">{now.title || 'Untitled task'}</Heading>
          <Cluster>
            <Button onClick={() => complete(now.id)}>Complete</Button>
            <Button variant="outline">Focus</Button>
            <Button variant="ghost">Postpone</Button>
          </Cluster>
        </Card>
        <ItemList aria-label="Tasks to do">
          {open.map((task) => (
            <ItemRow
              key={task.id}
              title={task.title || 'Untitled task'}
              description={task.project}
              meta={dueLabel(task.due)}
              unread={task.unread}
              current={task === current}
              onClick={() => show(task.id)}
            />
          ))}
        </ItemList>
      </Column>
    ) : (
      <Empty fill title="Nothing left to do" action={<Button variant="outline" onClick={add}>New task</Button>} />
    ),
    board: (
      <Column gap="lg" pad="lg">
        <Grid min="sm">
          <Column as="section" aria-label="To do" gap="sm">
            <Cluster gap="sm"><Text variant="strong">To do</Text><Count value={2} label="cards" /></Cluster>
            <Card pad="sm">Renew the identity card</Card>
            <Card pad="sm">Book the train to Rome</Card>
          </Column>
          <Column as="section" aria-label="Doing" gap="sm">
            <Cluster gap="sm"><Text variant="strong">Doing</Text><Count value={1} label="card" /></Cluster>
            <Card pad="sm">Draft of the quote</Card>
          </Column>
          <Column as="section" aria-label="Done" gap="sm">
            <Cluster gap="sm"><Text variant="strong">Done</Text><Count value={1} label="card" /></Cluster>
            <Card pad="sm">Pay the waste tax</Card>
          </Column>
        </Grid>
      </Column>
    ),
    settings: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading>Look</Heading>
        <Text as="p" variant="muted">How the app looks on this device.</Text>
        <Column gap="xs">
          <SettingRow
            label="Reminders"
            description="A notice at 9:00 for what is due"
            control={<Switch aria-label="Reminders" defaultChecked />}
          />
          <SettingRow
            label="Sound effects"
            description="Quiet click on task completion"
            control={<Switch aria-label="Sound effects" defaultChecked />}
          />
          <SettingRow label="Advanced" onClick={() => {}} />
        </Column>
      </Column>
    ),
  }
  const inspector: Partial<Record<Screen, ReactNode>> = {
    today: current && (
      <Inspector title="Task" open={details} onOpenChange={setDetails}>
        <Column gap="lg">
          <FormField label="Title">
            <Input value={current.title} placeholder="What needs doing" autoComplete="off" onChange={(event) => change(current.id, { title: event.target.value })} />
          </FormField>
          <FormField label="Notes">
            <Textarea value={current.notes} placeholder="What there is to know" onChange={(event) => change(current.id, { notes: event.target.value })} />
          </FormField>
          <FormField label="Due date"><DateField value={current.due} onChange={(due) => change(current.id, { due })} /></FormField>
          <ToggleGroup aria-label="Priority" value={current.priority} onValueChange={(priority) => change(current.id, { priority })}>
            <ToggleGroupItem value="p1">P1</ToggleGroupItem>
            <ToggleGroupItem value="p2">P2</ToggleGroupItem>
            <ToggleGroupItem value="p3">P3</ToggleGroupItem>
            <ToggleGroupItem value="none">None</ToggleGroupItem>
          </ToggleGroup>
        </Column>
      </Inspector>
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
            <Toolbar aria-label="Tasks">
              <ToolbarBrand name="Tasks" page={SCREENS[screen]} />
              <ToolbarSpacer />
              <ToolbarSearch label="Search the tasks" value={search} onValueChange={setSearch} shortcut="/" />
              <ToolbarButton
                label="New task"
                icon={<Icon name="plus" />}
                variant="outline"
                onClick={add}
              >
                New task
              </ToolbarButton>
            </Toolbar>
          </TitleBar>
        }
        sidebar={
          !narrow ? (
            <Sidebar
              aria-label="Places"
              open={menu}
              onOpenChange={setMenu}
              footer={
                <SidebarRow leading={<Avatar name="Giulia Conti" size="xs" decorative />}>
                  Giulia Conti
                </SidebarRow>
              }
            >
              <SidebarGroup>
                <NavItem
                  current={screen === 'today'}
                  icon={<Icon name="now" />}
                  end={<Count value={open.length} label="items" reserve />}
                  onClick={() => go('today')}
                >
                  Today
                </NavItem>
                <NavItem
                  current={screen === 'board'}
                  icon={<Icon name="structure" />}
                  onClick={() => go('board')}
                >
                  Board
                </NavItem>
                <NavItem
                  current={screen === 'settings'}
                  icon={<Icon name="settings" />}
                  onClick={() => go('settings')}
                >
                  Settings
                </NavItem>
              </SidebarGroup>
            </Sidebar>
          ) : undefined
        }
        inspector={inspector[screen]}
        footer={
          !narrow ? (
            <>
              <Text>Saved</Text>
              <Text>{open.length} to do</Text>
              <ToolbarSpacer />
              <KeyHints ids={[{ keys: '/', label: 'search' }]} />
              <KeyHints ids={[{ keys: 'Z', label: 'undo' }]} />
            </>
          ) : undefined
        }
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Views" value={screen} onValueChange={(next) => go(next as Screen)}>
              <BottomTab value="today" icon={<Icon name="now" />}>Today</BottomTab>
              <BottomTab value="board" icon={<Icon name="structure" />}>Board</BottomTab>
              <BottomTab value="settings" icon={<Icon name="settings" />}>Settings</BottomTab>
            </BottomTabs>
          ) : undefined
        }
      >
        <Places current={screen} screens={content} />
      </AppShell>
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((notice) => notice.id !== id))} />
    </>
  )
}
