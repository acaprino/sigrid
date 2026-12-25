// Triage: Sorting what came in, one item at a time, on one screen whose page never scrolls: how many are left in the row under the bar, a two-state switch and the item in a body that gives way, the answers at the foot.
// A whole app in the toolkit's frame, written by hand (showcase/written/triage.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState, type ReactNode } from 'react'
import { focusContent, useDesktopGuard, useMedia } from '@acaprino/sigrid'
import {
  Button, Card, Cluster, Column, Heading, Icon, Input, Page, Progress, Text, Textarea, ToggleGroup,
  ToggleGroupItem,
} from '@acaprino/sigrid/primitives'
import { DateField, Empty, FormField, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import {
  AppShell, BottomTab, BottomTabs, Places, TitleBar, Toolbar, ToolbarBrand, ToolbarTab, ToolbarTabs,
  WindowControls,
} from '@acaprino/sigrid/layout'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Screen = 'sort' | 'write'
export const SCREENS: Record<Screen, string> = { sort: 'Sort', write: 'Write' }
// Where the app runs: a Tauri window of its own on a computer, or a browser (or a phone, where the system draws the window).
const HOST = readHost()

type Item = { id: string; title: string; where: string; day: string | null }
// A date as `DateField` holds it («2026-12-24»), so many days from today: Swedish writes dates that way.
const dayFrom = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('sv')
}
const item = (title: string, where = 'home', id = title): Item => ({ id, title, where, day: null })
const FIRST_ITEMS: Item[] = [
  item('Call the plumber about the leak'),
  item('Send the slides to Priya', 'work'),
  item('Learn to bake sourdough', 'someday'),
  item('Book the dentist'),
  item('Close the October report', 'work'),
  item('Return the library books'),
  item('Compare bike insurance'),
  item('Plan the team lunch', 'work'),
  item('Look at pottery classes', 'someday'),
]

export function App({ initialScreen = 'sort' }: { initialScreen?: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen)
  const [notices, setNotices] = useState<ToastItem[]>([])
  const [choice, setChoice] = useState('new')
  // The first item is the one in sight. An answer takes it off or sends it to the end, and the count follows.
  const [items, setItems] = useState(FIRST_ITEMS)
  const [sorted, setSorted] = useState(3)
  const [draft, setDraft] = useState('')
  // Under this width the frame is laid out as on a phone: the sidebar is a drawer, the tabs are at the foot.
  const narrow = useMedia('(width < 620px)')
  // A window of its own on a computer: the app draws the window's bar, and takes the browser's own keys away.
  const ownWindow = HOST.ownWindow && !narrow
  useDesktopGuard(ownWindow)
  // The window's three buttons, wired to the Tauri window; in a browser they do nothing and are not drawn.
  const windowControls = useWindowControls({ enabled: ownWindow })
  const go = (next: Screen) => {
    setScreen(next)
  }
  const say = (text: string, undo: () => void) => {
    const id = crypto.randomUUID()
    const dismiss = () => setNotices((list) => list.filter((notice) => notice.id !== id))
    setNotices((list) => [...list, { id, text, undo: { onClick: () => { undo(); dismiss() } } }])
  }
  const next = items[0]
  const total = sorted + items.length
  const lines = draft.split('\n').map((line) => line.trim()).filter(Boolean)
  const change = (values: Partial<Item>) => setItems(([first, ...rest]) => (first ? [{ ...first, ...values }, ...rest] : rest))
  // Undo puts the item back in sight, whatever was answered since.
  const putBack = (entry: Item) => setItems((list) => [entry, ...list.filter((other) => other.id !== entry.id)])
  const accept = (entry: Item) => {
    setItems((list) => list.slice(1))
    setSorted((count) => count + 1)
    // The answers leave with the last item.
    if (items.length === 1) focusContent()
    say('Sorted', () => {
      putBack(entry)
      setSorted((count) => count - 1)
    })
  }
  const later = (entry: Item) => {
    setItems(([, ...rest]) => [...rest, entry])
    say('Moved to the end', () => putBack(entry))
  }
  const addLines = () => {
    setItems((list) => [...list, ...lines.map((line) => item(line, 'home', crypto.randomUUID()))])
    setDraft('')
    go('sort')
  }

  const content: Record<Screen, ReactNode> = {
    sort: next ? (
      <Page fit>
        <ToggleGroup aria-label="Which items" value={choice} onValueChange={setChoice}>
          <ToggleGroupItem value="new">New</ToggleGroupItem>
          <ToggleGroupItem value="waiting">Waiting</ToggleGroupItem>
        </ToggleGroup>
        <Progress aria-label="Sorted" value={sorted} max={total} showValue />
        <Card>
          <FormField label="Title">
            <Input value={next.title} autoComplete="off" onChange={(event) => change({ title: event.target.value })} />
          </FormField>
          <ToggleGroup aria-label="Where it goes" value={next.where} onValueChange={(where) => change({ where })}>
            <ToggleGroupItem value="home">Home</ToggleGroupItem>
            <ToggleGroupItem value="work">Work</ToggleGroupItem>
            <ToggleGroupItem value="someday">Someday</ToggleGroupItem>
          </ToggleGroup>
          <FormField label="When"><DateField value={next.day} onChange={(day) => change({ day })} /></FormField>
          <Cluster>
            <Button variant="outline" size="sm" onClick={() => change({ day: dayFrom(0) })}>Today</Button>
            <Button variant="outline" size="sm" onClick={() => change({ day: dayFrom(1) })}>Tomorrow</Button>
            <Button variant="outline" size="sm" onClick={() => change({ day: dayFrom(7) })}>Next week</Button>
          </Cluster>
        </Card>
      </Page>
    ) : (
      <Empty fill title="Everything is sorted" description={`${sorted} items have a place.`} action={<Button variant="outline" onClick={() => go('write')}>Write more down</Button>} />
    ),
    write: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading>Write it all down</Heading>
        <FormField label="What is on your mind" help="Each line is an item to sort.">
          <Textarea value={draft} placeholder="One thing on each line" onChange={(event) => setDraft(event.target.value)} />
        </FormField>
      </Column>
    ),
  }
  const actions: Partial<Record<Screen, ReactNode>> = {
    sort: next && (
      <>
        <Button variant="outline" disabled={items.length === 1} disabledReason="This is the last one" onClick={() => later(next)}>Later</Button>
        <Button onClick={() => accept(next)}>Looks good</Button>
      </>
    ),
    write: (
      <><Button disabled={lines.length === 0} disabledReason="Write at least one line" onClick={addLines}>Add items to triage</Button></>
    ),
  }
  const status: Partial<Record<Screen, ReactNode>> = {
    sort: (
      <><Text>{sorted} of {total} sorted</Text></>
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
            <Toolbar aria-label="Triage"><ToolbarBrand name="Triage" page={SCREENS[screen]} /></Toolbar>
          </TitleBar>
        }
        tabs={
          !narrow ? (
            <Toolbar aria-label="Views">
              <ToolbarTabs aria-label="Views" value={screen} onValueChange={(next) => go(next as Screen)}>
                <ToolbarTab value="sort">Sort</ToolbarTab>
                <ToolbarTab value="write">Write</ToolbarTab>
              </ToolbarTabs>
            </Toolbar>
          ) : undefined
        }
        status={status[screen]}
        actions={actions[screen]}
        bottomBar={
          narrow ? (
            <BottomTabs aria-label="Views" value={screen} onValueChange={(next) => go(next as Screen)}>
              <BottomTab value="sort" icon={<Icon name="inbox" />}>Sort</BottomTab>
              <BottomTab value="write" icon={<Icon name="rename" />}>Write</BottomTab>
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
