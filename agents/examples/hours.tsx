// Hours: a calendar read a day at a time. The head of the screen holds the month, the way to look for an event and the
// A whole app in the toolkit's frame, written by hand (showcase/written/hours.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// one solid action (a new event), and under them the week as a strip of its days, each with how many events it holds.
// Under the strip the chosen day hour by hour (`Schedule` in its Day view), with the line of the time now; a press on an
// event opens it as a page. Choosing a day in the strip changes the hours below it, and the strip stays where it is.
// On a phone the screen begins with its own name (`PageHead`); in a window the app keeps its title bar, and the whole
// calendar has its views (month, week, day, agenda).
import { useState, type ReactNode } from 'react'
import { COLORS } from '@acaprino/sigrid'
import { Button, Cell, Column, Heading, Icon, Input, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Text, ToggleGroup, ToggleGroupItem } from '@acaprino/sigrid/primitives'
import { DayStrip, DescriptionList, FormField, SearchField, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, Inspector, PageHead, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'
import { CommandsProvider, Schedule, useInteractionUndo, type ScheduleEvent } from '@acaprino/sigrid/assemblies'

const APP_NAME = 'Hours'
const TODAY = '2026-11-03'
// 10:20, the time of the sample: the line of now falls between two events.
const NOW = 10 * 60 + 20

const WEEK = [
  { date: '2026-11-02', label: 'Mon', name: 'Monday 2 November', day: 2 },
  { date: '2026-11-03', label: 'Tue', name: 'Tuesday 3 November', day: 3 },
  { date: '2026-11-04', label: 'Wed', name: 'Wednesday 4 November', day: 4 },
  { date: '2026-11-05', label: 'Thu', name: 'Thursday 5 November', day: 5 },
  { date: '2026-11-06', label: 'Fri', name: 'Friday 6 November', day: 6 },
  { date: '2026-11-07', label: 'Sat', name: 'Saturday 7 November', day: 7 },
  { date: '2026-11-08', label: 'Sun', name: 'Sunday 8 November', day: 8 },
] as const

// The calendars are the person's colours, from the toolkit's palette: a dot beside each event, never a fill (R10).
const [BLUE, ORANGE, GREEN, GRAY] = [COLORS[10], COLORS[2], COLORS[7], COLORS[11]]
const EVENTS: readonly ScheduleEvent[] = [
  { id: 'standup', title: 'Team stand-up', start: '2026-11-02T09:30', end: '2026-11-02T09:45', color: BLUE, meta: 'Video call' },
  { id: 'critique', title: 'Design critique', start: '2026-11-03T09:00', end: '2026-11-03T10:00', color: BLUE, meta: 'Onboarding flow, v3' },
  { id: 'interview', title: 'User interview · Priya', start: '2026-11-03T10:30', end: '2026-11-03T11:15', color: ORANGE, meta: 'Video call' },
  { id: 'lunch', title: 'Lunch with Sam', start: '2026-11-03T12:30', end: '2026-11-03T13:15', color: GREEN, meta: 'Corner café' },
  { id: 'focus', title: 'Focus · Prototype the checkout', start: '2026-11-03T13:30', end: '2026-11-03T15:00', color: GRAY, meta: 'Notifications off' },
  { id: 'usability', title: 'Usability test', start: '2026-11-03T15:30', end: '2026-11-03T16:30', color: ORANGE, meta: 'Lab B' },
  { id: 'ana', title: '1:1 with Ana', start: '2026-11-03T16:30', end: '2026-11-03T17:15', color: GREEN, meta: 'Room 4' },
  { id: 'review', title: 'Sprint review', start: '2026-11-03T17:30', end: '2026-11-03T18:00', color: BLUE, meta: 'Main room' },
  { id: 'dentist', title: 'Dentist', start: '2026-11-04T08:30', end: '2026-11-04T09:15', color: ORANGE, meta: 'Via Roma 12' },
  { id: 'plan', title: 'Plan the quarter', start: '2026-11-05T10:00', end: '2026-11-05T12:00', color: BLUE, meta: 'Main room' },
  { id: 'gym', title: 'Climbing', start: '2026-11-05T18:30', end: '2026-11-05T20:00', color: GREEN, meta: 'Bouldering hall' },
  { id: 'demo', title: 'Demo day', start: '2026-11-06T15:00', end: '2026-11-06T16:00', color: BLUE, meta: 'All hands' },
]

const LENGTHS = [
  { id: '30', label: '30 min' },
  { id: '60', label: '1 hour' },
  { id: '90', label: '1 h 30' },
] as const
type LengthId = typeof LENGTHS[number]['id']

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
const minutesOf = (stamp: string) => Number(stamp.slice(11, 13)) * 60 + Number(stamp.slice(14, 16))
const when = (event: ScheduleEvent) => `${event.start.slice(11)} – ${event.end?.slice(11) ?? ''}`

// The commands of the app, and with them Undo: Z, or the notice's button, takes back what was just done (R12).
export function App() {
  return (
    <CommandsProvider palette={false}>
      <Hours />
    </CommandsProvider>
  )
}

function Hours() {
  const [events, setEvents] = useState<readonly ScheduleEvent[]>(EVENTS)
  const [date, setDate] = useState(TODAY)
  const [opened, setOpened] = useState<ScheduleEvent>(EVENTS[1]!)
  const [detail, setDetail] = useState(false)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [length, setLength] = useState<LengthId>('60')
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The number of the next event added: its id is known before it is added, so its Undo can name it.
  const [added, setAdded] = useState(0)
  const dismiss = (id: string) => setNotices((list) => list.filter((item) => item.id !== id))
  useInteractionUndo({
    onOffer: (entry) => setNotices((list) => [...list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
    onFailed: ({ id, label, undo }) => setNotices((list) => {
      const failure: ToastItem = { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry undo', onClick: undo } }
      return list.some((notice) => notice.id === id) ? list.map((notice) => notice.id === id ? failure : notice) : [...list, failure]
    }),
  })

  const day = WEEK.find((item) => item.date === date) ?? WEEK[1]
  const ofDay = (on: string) => events.filter((event) => event.start.startsWith(on))
  // The first hour of the chosen day from now on (or from 9:00 on another day) that no event takes.
  const free = (() => {
    let at = date === TODAY ? Math.ceil(NOW / 30) * 30 : 9 * 60
    for (const event of [...ofDay(date)].sort((a, b) => a.start.localeCompare(b.start))) {
      const start = minutesOf(event.start)
      const end = event.end ? minutesOf(event.end) : start + 60
      if (start < at + Number(length) && end > at) at = Math.ceil(end / 30) * 30
    }
    return at
  })()

  const draft: ScheduleEvent = { id: `new-${added}`, title: title.trim() || 'New event', start: `${date}T${clock(free)}`, end: `${date}T${clock(free + Number(length))}`, color: BLUE }
  function add() {
    setEvents((list) => [...list, draft])
    setAdded((count) => count + 1)
    setAdding(false)
    setTitle('')
  }

  const found = query.trim() ? events.filter((event) => event.title.toLowerCase().includes(query.trim().toLowerCase())) : []
  const strip = (
    <DayStrip
      aria-label="Day of the week"
      value={date}
      onValueChange={setDate}
      items={WEEK.map((item) => {
        const count = ofDay(item.date).length
        return { value: item.date, label: <>{item.label}<br />{item.day}</>, note: count > 0 ? String(count) : '–', name: `${item.name}, ${count === 0 ? 'no events' : count === 1 ? 'one event' : `${count} events`}`, today: item.date === TODAY }
      })}
    />
  )
  const actions = (
    <>
      <Button variant="ghost" size="icon" aria-label="Find an event" aria-pressed={searching} onAction={() => setSearching((now) => !now)}><Icon name="search" /></Button>
      <Button size="icon" aria-label="New event" onAction={() => setAdding(true)}><Icon name="plus" /></Button>
    </>
  )
  const search = searching ? (
    <Column gap="sm">
      <SearchField aria-label="Find an event" value={query} onValueChange={setQuery} placeholder="Find an event" />
      {query.trim() ? <Text variant="note">{found.length === 0 ? 'No event has these words.' : found.map((event) => `${event.title}, ${event.start.slice(8, 10)} Nov`).join(' · ')}</Text> : null}
    </Column>
  ) : null

  return (
    <>
      <AppShell
        contentLabel={day.name}
        inspector={
          <Inspector
            title={opened.title}
            open={detail}
            onOpenChange={setDetail}
            footer={
              <Button
                variant="outline"
                onAction={() => {
                  setEvents((list) => list.filter((event) => event.id !== opened.id))
                  setDetail(false)
                }}
                undo={{ label: `${opened.title} removed`, run: () => setEvents((now) => [...now, opened]) }}
              >
                <Icon name="delete" /> Remove
              </Button>
            }
          >
            <DescriptionList
              values="end"
              aria-label={`About ${opened.title}`}
              items={[
                { name: 'Day', value: WEEK.find((item) => opened.start.startsWith(item.date))?.name ?? opened.start.slice(0, 10) },
                { name: 'Time', value: when(opened) },
                { name: 'Where', value: opened.meta ?? '—' },
              ]}
            />
          </Inspector>
        }
        titleBar={
          <ByWidth
            wide={<TitleBar><Toolbar aria-label={APP_NAME}><ToolbarBrand name={APP_NAME} page="November 2026" /><ToolbarSpacer /></Toolbar></TitleBar>}
            narrow={
              <PageHead title={<>November <Text variant="muted">2026</Text></>} end={actions}>
                {search}
                {strip}
                <Text variant="note">{day.name} · {ofDay(date).length === 1 ? 'one event' : `${ofDay(date).length} events`}</Text>
              </PageHead>
            }
          />
        }
      >
        <ByWidth
          wide={
            // In a window the month's name opens the content, the screen's one h1; on a phone it is the screen's head.
            <Column fill gap="md" pad="lg">
              <Heading size="page">November 2026</Heading>
              <Cell grow>
                <Schedule
                  aria-label="Calendar"
                  events={events}
                  date={date}
                  onDateChange={setDate}
                  today={TODAY}
                  nowMinutes={NOW}
                  scrollToHour={8}
                  locale="en-GB"
                  onEventSelect={(event) => { setOpened(event); setDetail(true) }}
                  actions={<Button onAction={() => setAdding(true)}><Icon name="plus" /> New event</Button>}
                />
              </Cell>
            </Column>
          }
          narrow={
            <Schedule
              aria-label={day.name}
              events={events}
              view="day"
              views={['day']}
              header={false}
              locale="en-GB"
              date={date}
              onDateChange={setDate}
              today={TODAY}
              nowMinutes={NOW}
              startHour={7}
              endHour={21}
              scrollToHour={8}
              onEventSelect={(event) => { setOpened(event); setDetail(true) }}
            />
          }
        />
      </AppShell>
      <Sheet open={adding} onOpenChange={setAdding}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>New event</SheetTitle>
            <SheetDescription>{day.name}, at {clock(free)}: the first free time.</SheetDescription>
          </SheetHeader>
          <Column gap="md" pad="lg">
            <FormField label="What">
              <Input value={title} placeholder="e.g. Call the printer" onChange={(event) => setTitle(event.target.value)} />
            </FormField>
            <FormField label="How long">
              <ToggleGroup aria-label="How long" fill value={length} onValueChange={(value) => setLength(value as LengthId)}>
                {LENGTHS.map((item) => <ToggleGroupItem key={item.id} value={item.id}>{item.label}</ToggleGroupItem>)}
              </ToggleGroup>
            </FormField>
          </Column>
          <SheetFooter>
            <Button variant="ghost" onAction={() => setAdding(false)}>Cancel</Button>
            <Button onAction={add} undo={{ label: `${draft.title} at ${clock(free)}`, run: () => setEvents((now) => now.filter((item) => item.id !== draft.id)) }}>Add event</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Toasts items={notices} onDismiss={dismiss} />
    </>
  )
}

// One thing in a window, another on a phone: the whole calendar under the title bar, or the screen's own head with the
// week over the hours of one day. The frame tells which (`useAppShell`), so the app follows its own width.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
