// Live Schedule showcase demonstrating Month, Week, Day, Agenda and Timeline views with single-day, all-day,
// multi-day spanning events, rows by date, drag-to-move, bottom-edge resize and standalone event components.
import { useState } from 'react'
import { COLORS } from '../src'
import {
  Schedule,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleSlot,
} from '../src/assemblies'
import { Button, Card, Cluster, Column, Icon, Text } from '../src/primitives'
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
  { id: 'design', title: 'Design critique', start: '2026-12-03T10:00', end: '2026-12-03T11:30', color: COLORS[3], meta: 'Figma room', row: 'design' },
  { id: 'sync', title: 'API schema sync', start: '2026-12-03T10:30', end: '2026-12-03T11:30', color: COLORS[6], meta: 'Call', row: 'engineering' },
  { id: 'lunch', title: 'Team lunch', start: '2026-12-03T12:30', end: '2026-12-03T13:30', color: COLORS[2] },
  { id: 'review', title: 'Accessibility pass', start: '2026-12-04T14:00', end: '2026-12-04T15:30', color: COLORS[0], done: true, row: 'design' },
  { id: 'retro', title: 'Sprint retrospective', start: '2026-12-04T16:00', end: '2026-12-04T17:00', color: COLORS[5], row: 'product' },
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

export function ScheduleExample({ animated }: { animated: boolean }) {
  const [events, setEvents] = useState<readonly ScheduleEvent[]>(INITIAL_EVENTS)
  const [selectedId, setSelectedId] = useState<string | null>('design')
  const [counter, setCounter] = useState(1)

  const selected = events.find((e) => e.id === selectedId) ?? null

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
  const moveEvent = (event: ScheduleEvent, next: { start: string; end: string; allDay: boolean; row?: string | null | undefined }) => {
    setEvents((cur) =>
      cur.map((item) => (item.id === event.id
        ? { ...item, start: next.start, end: next.end, allDay: next.allDay, row: next.row === undefined ? item.row : next.row ?? undefined }
        : item)),
    )
  }

  const resizeEvent = (event: ScheduleEvent, next: { start: string; end: string }) => {
    setEvents((cur) => cur.map((item) => (item.id === event.id ? { ...item, start: next.start, end: next.end } : item)))
  }

  return (
    <Column gap="md">
      <div className="h-[36rem] overflow-hidden rounded-lg border border-line">
        <Schedule
          aria-label="Team schedule"
          events={events}
          rows={TEAMS}
          rowsLabel="Team"
          defaultView="week"
          defaultDate={ANCHOR}
          today={ANCHOR}
          nowMinutes={10 * 60 + 45}
          startHour={8}
          endHour={19}
          scrollToHour={8}
          selectedEventId={selectedId}
          onEventSelect={(event) => setSelectedId(event.id)}
          onSlotSelect={addFromSlot}
          onEventMove={moveEvent}
          onEventResize={resizeEvent}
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
            <Text variant="note">{selected.start}{selected.end && selected.end !== selected.start ? ` → ${selected.end}` : ''}</Text>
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
      note={<>Import <Code>Schedule</Code>, <Code>ScheduleEventItem</Code>, <Code>ScheduleSpanBar</Code> and <Code>ScheduleTimeBlock</Code> from <Code>@acaprino/sigrid/assemblies</Code>. Switch between Month, Week, Day and Agenda views, drag events between days or hours via <Code>onEventMove</Code>, and resize timed blocks via <Code>onEventResize</Code> (pointer or ArrowUp/ArrowDown). With <Code>rows</Code> the Timeline view lays the same events on one row for each value of an axis the app chooses (a team, a calendar, a room) against one column for each date.</>}
    >
      <ScheduleExample animated={animated} />
      <Row label="Timeline alone: rows in groups, fourteen dates">
        <div className="w-full min-w-0">
          <ScheduleTimelineExample />
        </div>
      </Row>
      <Row label="Composable event primitives">
        <div className="w-64">
          <ScheduleEventItem title="Design critique" time="10:00" color={COLORS[3]} meta="Figma room" size="comfortable" />
        </div>
        <div className="w-64">
          <ScheduleSpanBar title="Product planning offsite" detail="Day 2 of 3" color={COLORS[4]} continuesBefore continuesAfter />
        </div>
        <div className="h-20 w-64">
          <ScheduleTimeBlock title="API schema sync" startTime="10:30" timeRange="10:30 – 11:30" color={COLORS[6]} meta="Call" selected />
        </div>
      </Row>
    </Section>
  )
}
