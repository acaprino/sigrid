// Live Schedule showcase demonstrating Month, Week (7-day and 5-day workweek), Day (with optional companion Day details
// side panel), Year, Agenda and Timeline views with single-day, all-day, multi-day spanning events, participant avatar
// stacks, sibling meeting join actions, rows by date, drag-to-move, bottom-edge resize, standalone event components, a
// tray of events without a date (dragged onto the calendar and back), a checkbox that marks an event done and
// invitations that are not accepted.
import { useState } from 'react'
import { COLORS, useLocale, useWords } from '../src'
import {
  Schedule,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleSlot,
  type ScheduleWeekDays,
} from '../src/assemblies'
import { Button, Card, Cluster, Column, Icon, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Code, Row, Section } from './parts'

const ANCHOR = '2026-12-03'

// The rows of Timeline view: here the axis is the team an event belongs to.
const TEAMS: readonly ScheduleRow[] = [
  { id: 'product', label: 'Product', color: COLORS[4] },
  { id: 'design', label: 'Design', color: COLORS[3] },
  { id: 'engineering', label: 'Engineering', color: COLORS[6] },
]

const INITIAL_EVENTS: readonly ScheduleEvent[] = [
  { id: 'offsite', title: 'Product planning offsite', start: '2026-12-02', end: '2026-12-04', allDay: true, color: COLORS[4], row: 'product' },
  { id: 'release', title: 'v2.4 release window', start: '2026-12-05', end: '2026-12-08', allDay: true, color: COLORS[1], row: 'engineering' },
  { id: 'standup', title: 'Daily standup', start: '2026-12-03T09:00', end: '2026-12-03T09:30', color: COLORS[5], meta: 'Studio B', row: 'engineering' },
  {
    id: 'design',
    title: 'Design critique',
    start: '2026-12-03T10:00',
    end: '2026-12-03T11:30',
    color: COLORS[3],
    meta: 'Figma room',
    row: 'design',
    people: [
      { name: 'Elena Rossi' },
      { name: 'Marco Bianchi' },
      { name: 'Sara Conti' },
      { name: 'Luca Ferri' },
    ],
    join: { label: 'Google Meet', href: 'https://meet.google.com' },
  },
  {
    id: 'sync',
    title: 'API schema sync',
    start: '2026-12-03T10:30',
    end: '2026-12-03T11:30',
    color: COLORS[6],
    meta: 'Call',
    row: 'engineering',
    people: [{ name: 'Nadia Okafor' }, { name: 'Tomas Lindqvist' }],
    join: { label: 'Zoom', href: 'https://zoom.us' },
  },
  { id: 'lunch', title: 'Team lunch', start: '2026-12-03T12:30', end: '2026-12-03T13:30', color: COLORS[2] },
  { id: 'review', title: 'Accessibility pass', start: '2026-12-04T14:00', end: '2026-12-04T15:30', color: COLORS[0], done: true, row: 'design' },
  {
    id: 'retro',
    title: 'Sprint retrospective',
    start: '2026-12-04T16:00',
    end: '2026-12-04T17:00',
    color: COLORS[5],
    row: 'product',
    people: [{ name: 'Elena Rossi' }, { name: 'Nadia Okafor' }, { name: 'Sara Conti' }],
    join: { label: 'Google Meet', href: 'https://meet.google.com' },
  },
  // Invitations half an hour long, one for each answer that is not a yes.
  { id: 'budget-call', title: 'Budget call', start: '2026-12-01T09:30', end: '2026-12-01T10:00', color: COLORS[4], meta: 'Room 2', response: 'pending', row: 'product' },
  { id: 'vendor-demo', title: 'Vendor demo', start: '2026-12-02T11:00', end: '2026-12-02T11:30', color: COLORS[4], meta: 'Call', response: 'tentative', row: 'product' },
  { id: 'hiring-panel', title: 'Hiring panel', start: '2026-12-04T09:00', end: '2026-12-04T09:30', color: COLORS[4], response: 'declined', row: 'product' },
]

// Events without a date yet: they wait in the tray under the view until one is dragged onto a day or an hour.
const INITIAL_UNSCHEDULED: readonly ScheduleEvent[] = [
  { id: 'budget', title: 'Draft the budget', start: '', color: COLORS[2], meta: 'Finance' },
  { id: 'onboarding', title: 'Onboarding notes', start: '', color: COLORS[3] },
]

// A second axis: places to stay, grouped by house. A stay that ends in the morning and one that starts in the
// afternoon of the same day share the day on one lane.
const ROOMS: readonly ScheduleRow[] = [
  { id: 'garden', label: 'Garden room', meta: '2 guests', group: 'Harbour house' },
  { id: 'attic', label: 'Attic', meta: '3 guests', group: 'Harbour house' },
  { id: 'studio', label: 'Studio', meta: '2 guests', group: 'Mill cottage' },
  { id: 'loft', label: 'Loft', meta: '4 guests', group: 'Mill cottage' },
]

const INITIAL_STAYS: readonly ScheduleEvent[] = [
  { id: 'okafor', title: 'Okafor', start: '2026-11-30T15:00', end: '2026-12-03T10:00', color: COLORS[1], row: 'garden' },
  { id: 'lindqvist', title: 'Lindqvist', start: '2026-12-03T15:00', end: '2026-12-07T10:00', color: COLORS[5], row: 'garden' },
  { id: 'moreau', title: 'Moreau', start: '2026-12-02T15:00', end: '2026-12-05T10:00', color: COLORS[3], row: 'attic' },
  { id: 'tanaka', title: 'Tanaka', start: '2026-12-04T15:00', end: '2026-12-09T10:00', color: COLORS[6], row: 'studio' },
  { id: 'cleaning', title: 'Deep cleaning', start: '2026-12-03', end: '2026-12-03', allDay: true, tone: 'neutral', row: 'studio' },
  { id: 'reyes', title: 'Reyes', start: '2026-12-01T15:00', end: '2026-12-04T10:00', color: COLORS[0], row: 'loft' },
  { id: 'haddad', title: 'Haddad', start: '2026-12-06T15:00', end: '2026-12-12T10:00', color: COLORS[2], row: 'loft' },
]

// When an event is, in words for people: «Thu 3 Dec, 10:00 – 11:30», «Wed 2 Dec – Fri 4 Dec», not the ISO strings
// the events are kept in.
function whenOf(event: ScheduleEvent, locale: string | undefined, unscheduled: string): string {
  if (!event.start) return unscheduled
  const dayOf = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' })
  const day = (iso: string) => dayOf.format(new Date(`${iso.slice(0, 10)}T12:00`))
  const time = (iso: string) => (iso.length > 10 ? iso.slice(11, 16) : '')
  const end = event.end ?? event.start
  const [startDay, endDay, startTime, endTime] = [day(event.start), day(end), time(event.start), time(end)]
  if (!startTime) return startDay === endDay ? startDay : `${startDay} – ${endDay}`
  if (startDay === endDay) return endTime && endTime !== startTime ? `${startDay}, ${startTime} – ${endTime}` : `${startDay}, ${startTime}`
  return `${startDay}, ${startTime} – ${endDay}, ${endTime}`
}

export function ScheduleExample({ animated }: { animated: boolean }) {
  const [events, setEvents] = useState<readonly ScheduleEvent[]>(INITIAL_EVENTS)
  const [unscheduled, setUnscheduled] = useState<readonly ScheduleEvent[]>(INITIAL_UNSCHEDULED)
  const [selectedId, setSelectedId] = useState<string | null>('design')
  const [weekDaysCount, setWeekDaysCount] = useState<ScheduleWeekDays>(7)
  const [dayPanel, setDayPanel] = useState(true)
  const [counter, setCounter] = useState(1)
  const words = useWords().schedule
  const locale = useLocale()

  const selected = events.find((e) => e.id === selectedId) ?? unscheduled.find((e) => e.id === selectedId) ?? null

  const addFromSlot = (slot: ScheduleSlot) => {
    const id = `new-${counter}`
    setCounter((n) => n + 1)
    const created: ScheduleEvent = slot.allDay
      ? { id, title: `New all-day event ${counter}`, start: slot.date, end: slot.date, allDay: true, color: COLORS[counter % COLORS.length] }
      : {
          id,
          title: `New event ${counter}`,
          start: `${slot.date}T${slot.startTime ?? '10:00'}`,
          end: `${slot.date}T${slot.endTime ?? '11:00'}`,
          color: COLORS[counter % COLORS.length],
        }
    if (slot.row) created.row = slot.row
    setEvents((cur) => [...cur, created])
    setSelectedId(id)
  }

  // `row` comes only from Timeline view: the row the event was dropped on, `null` for the one of events without.
  // An event from the tray leaves it and joins the calendar with the date it was dropped on.
  const moveEvent = (event: ScheduleEvent, next: { start: string; end: string; allDay: boolean; row?: string | null | undefined }) => {
    const place = (item: ScheduleEvent): ScheduleEvent =>
      ({ ...item, start: next.start, end: next.end, allDay: next.allDay, row: next.row === undefined ? item.row : next.row ?? undefined })
    if (unscheduled.some((item) => item.id === event.id)) {
      setUnscheduled((cur) => cur.filter((item) => item.id !== event.id))
      setEvents((cur) => [...cur, place(event)])
      return
    }
    setEvents((cur) => cur.map((item) => (item.id === event.id ? place(item) : item)))
  }

  // A dated event dropped on the tray loses its date and waits there again.
  const unscheduleEvent = (event: ScheduleEvent) => {
    setEvents((cur) => cur.filter((item) => item.id !== event.id))
    setUnscheduled((cur) => [...cur, { ...event, start: '', end: undefined, allDay: undefined }])
  }

  const setDone = (event: ScheduleEvent, done: boolean) => {
    const mark = (cur: readonly ScheduleEvent[]) => cur.map((item) => (item.id === event.id ? { ...item, done } : item))
    setEvents(mark)
    setUnscheduled(mark)
  }

  const resizeEvent = (event: ScheduleEvent, next: { start: string; end: string }) => {
    setEvents((cur) => cur.map((item) => (item.id === event.id ? { ...item, start: next.start, end: next.end } : item)))
  }

  return (
    <Column gap="md">
      <Cluster gap="sm" wrap>
        <ToggleGroup
          aria-label="Week columns"
          value={String(weekDaysCount)}
          onValueChange={(next) => setWeekDaysCount(next === '5' ? 5 : 7)}
          animated={animated}
        >
          <ToggleGroupItem value="7">7-day week</ToggleGroupItem>
          <ToggleGroupItem value="5">5-day workweek</ToggleGroupItem>
        </ToggleGroup>
        <Button
          size="sm"
          variant="outline"
          aria-pressed={dayPanel}
          onClick={() => setDayPanel((cur) => !cur)}
        >
          Day details panel
        </Button>
      </Cluster>
      <div className="h-[36rem] overflow-hidden rounded-lg border border-line">
        <Schedule
          aria-label="Team schedule"
          events={events}
          rows={TEAMS}
          rowsLabel="Team"
          defaultView="week"
          weekDays={weekDaysCount}
          dayPanel={dayPanel}
          defaultDate={ANCHOR}
          today={ANCHOR}
          nowMinutes={9 * 60 + 45}
          startHour={8}
          endHour={19}
          scrollToHour={8}
          selectedEventId={selectedId}
          onEventSelect={(event) => setSelectedId(event.id)}
          onSlotSelect={addFromSlot}
          onEventMove={moveEvent}
          onEventResize={resizeEvent}
          unscheduled={unscheduled}
          onEventUnschedule={unscheduleEvent}
          onEventDoneChange={setDone}
          animated={animated}
          actions={
            <Button size="sm" onClick={() => addFromSlot({ date: ANCHOR, startTime: '15:00', endTime: '16:00', allDay: false })}>
              <Icon name="plus" />
              New event
            </Button>
          }
        />
      </div>
      {selected ? (
        <Card pad="sm">
          <Cluster justify="between" gap="sm">
            <Text variant="strong">{selected.title}</Text>
            <Text variant="note" numeric>{whenOf(selected, locale, words.unscheduled)}</Text>
          </Cluster>
        </Card>
      ) : null}
    </Column>
  )
}

export function ScheduleTimelineExample() {
  const [stays, setStays] = useState<readonly ScheduleEvent[]>(INITIAL_STAYS)
  const [selectedId, setSelectedId] = useState<string | null>('lindqvist')

  return (
    <div className="h-80 overflow-hidden rounded-lg border border-line">
      <Schedule
        aria-label="Stays by room"
        events={stays}
        rows={ROOMS}
        rowsLabel="Room"
        views={['timeline']}
        timelineDays={14}
        defaultDate="2026-11-30"
        today={ANCHOR}
        selectedEventId={selectedId}
        onEventSelect={(event) => setSelectedId(event.id)}
        onEventMove={(event, next) =>
          setStays((cur) => cur.map((item) => (item.id === event.id
            ? { ...item, start: next.start, end: next.end, allDay: next.allDay, row: next.row ?? item.row }
            : item)))
        }
      />
    </div>
  )
}

export function Schedules({ animated }: { animated: boolean }) {
  return (
    <Section
      id="schedule"
      title="Schedule"
      icon="date"
      unframed
      note={<>Import <Code>Schedule</Code>, <Code>ScheduleEventItem</Code>, <Code>ScheduleSpanBar</Code> and <Code>ScheduleTimeBlock</Code> from <Code>@acaprino/sigrid/assemblies</Code>. Switch between Month, Week (<Code>weekDays</Code> <Code>7</Code> or <Code>5</Code>), Day (with optional <Code>dayPanel</Code> mini-calendar and upcoming-event inspector), Year and Agenda views, attach <Code>people</Code> avatar stacks and sibling <Code>join</Code> links (<Code>onEventJoin</Code>), drag events between days or hours via <Code>onEventMove</Code>, and resize timed blocks via <Code>onEventResize</Code> (pointer or ArrowUp/ArrowDown). Events without a date wait in the tray of <Code>unscheduled</Code> under the view: drag one onto a day or an hour, or a dated one onto the tray (<Code>onEventUnschedule</Code>). An invitation that is not accepted says so with <Code>response</Code> (<Code>pending</Code>, <Code>tentative</Code> or <Code>declined</Code>): a mark of its own after the title, and its word before <Code>meta</Code> where there is room, always said to a screen reader. With <Code>onEventDoneChange</Code> each event has a checkbox that marks it done; with <Code>onNavigate</Code> the arrows and Today ask the app for the period instead of moving the date. With <Code>rows</Code> the Timeline view lays the same events on one row for each value of an axis the app chooses (a team, a calendar, a room) against one column for each date.</>}
    >
      <ScheduleExample animated={animated} />
      <Row label="Timeline alone: rows in groups, fourteen dates">
        <div className="w-full min-w-0">
          <ScheduleTimelineExample />
        </div>
      </Row>
      <Row label="Choose nights with two presses. The occupied night cannot be crossed.">
        <div className="h-80 w-full min-w-0">
          <Schedule aria-label="Choose a stay" views={['timeline']} defaultView="timeline"
            defaultDate="2026-11-11" today="2026-11-11" timelineDays={7} rows={[{ id: 'arno', label: 'Arno' }]}
            events={[{ id: 'guest', title: 'Booked', row: 'arno', start: '2026-11-14' }]}
            rangeUnit="nights" isUnavailable={date => date === '2026-11-14'} onRangeSelect={() => {}} />
        </div>
      </Row>
      <Row label="Composable event primitives">
        <div className="w-64">
          <ScheduleEventItem title="Design critique" time="10:00" color={COLORS[3]} meta="Figma room" size="comfortable" />
        </div>
        <div className="w-64">
          <ScheduleSpanBar title="Product planning offsite" detail="Day 2 of 3" color={COLORS[4]} continuesBefore continuesAfter />
        </div>
        <div className="h-24 w-64">
          <ScheduleTimeBlock
            title="API schema sync"
            startTime="10:30"
            timeRange="10:30 – 11:30"
            color={COLORS[6]}
            meta="Call"
            people={[{ name: 'Nadia Okafor' }, { name: 'Tomas Lindqvist' }]}
            join={{ label: 'Zoom', href: 'https://zoom.us' }}
            selected
          />
        </div>
      </Row>
      <Row label="Answers to an invitation: half an hour in a week column, then with room for the word">
        <div className="h-7 w-44">
          <ScheduleTimeBlock compact title="Budget call" startTime="09:30" timeRange="09:30 – 10:00" color={COLORS[4]} meta="Room 2" response="pending" />
        </div>
        <div className="h-7 w-44">
          <ScheduleTimeBlock compact title="Vendor demo" startTime="11:00" timeRange="11:00 – 11:30" color={COLORS[4]} meta="Call" response="tentative" />
        </div>
        <div className="h-7 w-44">
          <ScheduleTimeBlock compact title="Hiring panel" startTime="09:00" timeRange="09:00 – 09:30" color={COLORS[4]} response="declined" />
        </div>
        <div className="h-7 w-96">
          <ScheduleTimeBlock compact title="Budget call" startTime="09:30" timeRange="09:30 – 10:00" color={COLORS[4]} meta="Room 2" response="pending" />
        </div>
      </Row>
    </Section>
  )
}
