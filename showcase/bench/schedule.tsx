// Isolated fullscreen bench for `Schedule` (Month/Week/Day/Year/Agenda/Timeline views, `weekDays={5}` workweek,
// opt-in `dayPanel` companion inspector, `people` avatars & sibling `join` controls, controlled `onNavigate` vs
// `onDateChange` & smart disabled `Today`, unscheduled tray bidirectional HTML5 DnD, event completion checkbox without
// selecting, locale-default vs explicit `weekStart`, Timeline meta & roving keyboard `onSlotSelect`, Day timed block
// line budgets & pointer resize cancel/Escape/commit, invitations with every `response` beside events with `meta` alone,
// `WordsProvider` Italian locale, `headingLevel={3}`, and mobile).
import * as React from 'react'
import { WordsProvider, type WeekDay } from '../../src/index'
import {
  Schedule,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleSlot,
  type ScheduleStep,
  type ScheduleView,
} from '../../src/assemblies'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'

const ANCHOR = '2026-12-03'

const PLAN_EVENTS: readonly ScheduleEvent[] = [
  { id: 'review', title: 'Review', start: '2026-12-08', allDay: true },
  { id: 'offsite', title: 'Offsite', start: '2026-12-14', end: '2026-12-16', allDay: true, meta: 'Harbour house', row: 'team' },
]

const PLAN_UNSCHEDULED: readonly ScheduleEvent[] = [
  { id: 'draft', title: 'Draft budget', start: '' },
]

const PLAN_ROWS: readonly ScheduleRow[] = [{ id: 'team', label: 'Team' }]

const TIMED_EVENTS: readonly ScheduleEvent[] = [
  { id: 't30', title: 'Stand-up', start: '2026-12-03T09:00', end: '2026-12-03T09:30', meta: 'Zoom' },
  { id: 't45', title: 'Interview', start: '2026-12-03T10:00', end: '2026-12-03T10:45', meta: 'Room 2' },
  { id: 't60', title: 'Critique', start: '2026-12-03T11:00', end: '2026-12-03T12:00', meta: 'Lab A' },
  {
    id: 't90',
    title: 'Deep work',
    start: '2026-12-03T13:00',
    end: '2026-12-03T14:30',
    meta: 'Quiet',
    people: [{ name: 'Ada Lovelace' }, { name: 'Grace Hopper' }],
    join: { label: 'Google Meet', href: 'https://meet.google.com' },
  },
]

// Half-hour invitations, an hour whose join link takes the line of its detail, and an all-day bar.
const INVITE_EVENTS: readonly ScheduleEvent[] = [
  { id: 'plain', title: 'Stand-up', start: '2026-12-01T09:00', end: '2026-12-01T09:30', meta: 'Zoom' },
  { id: 'tentative', title: 'Vendor demo', start: '2026-12-02T09:00', end: '2026-12-02T09:30', response: 'tentative' },
  { id: 'fair', title: 'Trade fair', start: '2026-12-03', allDay: true, meta: 'Milan', response: 'pending', row: 'team' },
  { id: 'pending', title: 'Budget call', start: '2026-12-03T09:00', end: '2026-12-03T09:30', meta: 'Room 2', response: 'pending' },
  {
    id: 'joined',
    title: 'Critique',
    start: '2026-12-03T11:00',
    end: '2026-12-03T12:00',
    meta: 'Studio B',
    join: { label: 'Google Meet', href: 'https://meet.google.com' },
  },
  { id: 'declined', title: 'Hiring panel', start: '2026-12-04T09:00', end: '2026-12-04T09:30', meta: 'Lab A', response: 'declined' },
]

type MoveEntry = {
  readonly id: string
  readonly start: string
  readonly end: string
  readonly allDay: boolean
  readonly row?: string | null | undefined
}

type ResizeEntry = {
  readonly id: string
  readonly start: string
  readonly end: string
}

type ScheduleBenchLog = {
  readonly nav: readonly ScheduleStep[]
  readonly dateChanges: readonly string[]
  readonly done: readonly { readonly id: string; readonly done: boolean }[]
  readonly selected: readonly string[]
  readonly moves: readonly MoveEntry[]
  readonly unschedules: readonly string[]
  readonly slots: readonly ScheduleSlot[]
  readonly resizes: readonly ResizeEntry[]
  readonly joins: readonly string[]
}

const EMPTY_LOG: ScheduleBenchLog = {
  nav: [],
  dateChanges: [],
  done: [],
  selected: [],
  moves: [],
  unschedules: [],
  slots: [],
  resizes: [],
  joins: [],
}

export default function ScheduleBench() {
  const [view, setView] = React.useState<ScheduleView>('month')
  const [date, setDate] = React.useState(ANCHOR)
  const [mode, setMode] = React.useState<'plan' | 'timed' | 'invites'>('plan')
  const [planEvents, setPlanEvents] = React.useState<ScheduleEvent[]>(() => [...PLAN_EVENTS])
  const [timedEvents, setTimedEvents] = React.useState<ScheduleEvent[]>(() => [...TIMED_EVENTS])
  const [weekStart, setWeekStart] = React.useState<WeekDay | undefined>(undefined)
  const [workweek, setWorkweek] = React.useState(false)
  const [dayPanel, setDayPanel] = React.useState(false)
  const [italianProvider, setItalianProvider] = React.useState(false)
  const [headingLevel, setHeadingLevel] = React.useState<2 | 3>(2)
  const [log, setLog] = React.useState<ScheduleBenchLog>(EMPTY_LOG)

  const handleReset = () => {
    setView('month')
    setDate(ANCHOR)
    setMode('plan')
    setPlanEvents([...PLAN_EVENTS])
    setTimedEvents([...TIMED_EVENTS])
    setWeekStart(undefined)
    setWorkweek(false)
    setDayPanel(false)
    setItalianProvider(false)
    setHeadingLevel(2)
    setLog(EMPTY_LOG)
  }

  // With `italianProvider` on and default `headingLevel={2}`, omit `locale` so `Schedule` inherits `it-IT` from
  // `WordsProvider`; turning `headingLevel={3}` on keeps explicit `en-US` to verify prop precedence over provider.
  const planLocale = italianProvider && headingLevel === 2 ? undefined : 'en-US'

  const scheduleNode =
    mode === 'timed' ? (
      <Schedule
        aria-label="Day"
        locale="en-GB"
        today={ANCHOR}
        nowMinutes={12 * 60 + 30}
        date={ANCHOR}
        view="day"
        dayPanel={dayPanel}
        events={timedEvents}
        headingLevel={headingLevel}
        onEventJoin={(event) => {
          setLog((current) => ({ ...current, joins: [...current.joins, event.id] }))
        }}
        onEventResize={(event, next) => {
          setTimedEvents((current) =>
            current.map((item) => (item.id === event.id ? { ...item, start: next.start, end: next.end } : item)),
          )
          setLog((current) => ({
            ...current,
            resizes: [...current.resizes, { id: event.id, start: next.start, end: next.end }],
          }))
        }}
      />
    ) : mode === 'invites' ? (
      <Schedule
        key="invites"
        aria-label="Invitations"
        locale="en-GB"
        today={ANCHOR}
        nowMinutes={12 * 60 + 30}
        date={ANCHOR}
        defaultView="week"
        events={INVITE_EVENTS}
        rows={PLAN_ROWS}
      />
    ) : (
      <Schedule
        aria-label="Plan"
        locale={planLocale}
        today={ANCHOR}
        date={date}
        view={view}
        onViewChange={setView}
        weekStart={weekStart}
        weekDays={workweek ? 5 : 7}
        dayPanel={dayPanel}
        headingLevel={headingLevel}
        events={planEvents}
        unscheduled={PLAN_UNSCHEDULED}
        rows={PLAN_ROWS}
        onNavigate={(step) => {
          setLog((current) => ({ ...current, nav: [...current.nav, step] }))
        }}
        onDateChange={(next) => {
          setDate(next)
          setLog((current) => ({ ...current, dateChanges: [...current.dateChanges, next] }))
        }}
        onEventSelect={(event) => {
          setLog((current) => ({ ...current, selected: [...current.selected, event.id] }))
        }}
        onEventJoin={(event) => {
          setLog((current) => ({ ...current, joins: [...current.joins, event.id] }))
        }}
        onEventDoneChange={(event, done) => {
          setPlanEvents((current) => current.map((item) => (item.id === event.id ? { ...item, done } : item)))
          setLog((current) => ({ ...current, done: [...current.done, { id: event.id, done }] }))
        }}
        onEventMove={(event, next) => {
          const entry: MoveEntry = {
            id: event.id,
            start: next.start,
            end: next.end,
            allDay: next.allDay,
            ...(next.row !== undefined ? { row: next.row } : {}),
          }
          setLog((current) => ({ ...current, moves: [...current.moves, entry] }))
        }}
        onEventUnschedule={(event) => {
          setLog((current) => ({ ...current, unschedules: [...current.unschedules, event.id] }))
        }}
        onSlotSelect={
          view === 'timeline'
            ? (slot) => {
                setLog((current) => ({ ...current, slots: [...current.slots, slot] }))
              }
            : undefined
        }
      />
    )

  return (
    <Column fill pad="md" gap="md" data-testid="schedule-bench" data-log={JSON.stringify(log)}>
      <Column gap="xs">
        <Heading level={1}>Schedule bench</Heading>
        <Text variant="muted" data-testid="schedule-telemetry">
          {`mode:${mode} view:${mode === 'timed' ? 'day' : view} nav:${log.nav.length} moves:${log.moves.length} unsched:${log.unschedules.length} done:${log.done.length} sel:${log.selected.length} slots:${log.slots.length} resizes:${log.resizes.length} joins:${log.joins.length}`}
        </Text>
      </Column>

      {/* Bench controls use outline buttons only (zero solid primary buttons, R3). */}
      <Cluster gap="md" wrap>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={weekStart === 1}
          onClick={() => setWeekStart((current) => (current === 1 ? undefined : 1))}
        >
          Monday start
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={workweek}
          onClick={() => setWorkweek((value) => !value)}
        >
          Workweek 5d
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={dayPanel}
          onClick={() => setDayPanel((value) => !value)}
        >
          Day panel
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={italianProvider}
          onClick={() => setItalianProvider((value) => !value)}
        >
          Italian locale
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={headingLevel === 3}
          onClick={() => setHeadingLevel((current) => (current === 3 ? 2 : 3))}
        >
          Heading h3
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={mode === 'timed'}
          onClick={() => {
            setMode((current) => (current === 'timed' ? 'plan' : 'timed'))
          }}
        >
          Timed day
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={mode === 'invites'}
          onClick={() => {
            setMode((current) => (current === 'invites' ? 'plan' : 'invites'))
          }}
        >
          Invitations
        </Button>
        <Button variant="outline" size="sm" onClick={handleReset}>
          Reset
        </Button>
      </Cluster>

      <Column fill>
        {italianProvider ? <WordsProvider locale="it-IT">{scheduleNode}</WordsProvider> : scheduleNode}
      </Column>
    </Column>
  )
}
