// Behavioral tests for `Schedule`, its standalone event components (`ScheduleEventItem`, `ScheduleSpanBar`,
// `ScheduleTimeBlock`), and pure date/layout algorithms in `schedule-model.ts`.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { WordsProvider } from '../src'
import {
  SCHEDULE_EVENT_TYPE,
  Schedule,
  ScheduleEventItem,
  ScheduleSpanBar,
  ScheduleTimeBlock,
  addMonths,
  buildAgendaDays,
  layoutDayTimedEvents,
  layoutMonthWeek,
  layoutWeekSpans,
  monthWeeks,
  normalizeScheduleEvent,
  parseScheduleDate,
  resizeEventEnd,
  shiftEventToDate,
  weekDays,
  type ScheduleEvent,
} from '../src/assemblies'

const SAMPLE_EVENTS: readonly ScheduleEvent[] = [
  { id: 'offsite', title: 'Product offsite', start: '2026-12-02', end: '2026-12-04', allDay: true },
  { id: 'cross-week', title: 'Release freeze', start: '2026-12-05', end: '2026-12-09', allDay: true },
  { id: 'standup', title: 'Daily standup', start: '2026-12-03T09:00', end: '2026-12-03T09:30' },
  { id: 'design', title: 'Design critique', start: '2026-12-03T10:00', end: '2026-12-03T11:30', meta: 'Studio B' },
  { id: 'sync', title: 'API sync', start: '2026-12-03T10:30', end: '2026-12-03T11:30' },
]

describe('schedule-model date math and layout algorithms', () => {
  test('validates calendar dates and clamps month-end arithmetic', () => {
    expect(parseScheduleDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 })
    expect(parseScheduleDate('2026-02-29')).toBeNull()
    expect(parseScheduleDate('2026-04-31')).toBeNull()
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28')
  })

  test('normalizes single-day, midnight-ending, all-day and multi-day events consistently', () => {
    const midnight = normalizeScheduleEvent({ id: 'm', title: 'Late deploy', start: '2026-12-03T22:00', end: '2026-12-04T00:00' })
    expect(midnight).toMatchObject({ startDate: '2026-12-03', endDate: '2026-12-03', startMinutes: 1320, endMinutes: 1440, multiDay: false, span: false })

    const overnight = normalizeScheduleEvent({ id: 'o', title: 'Maintenance', start: '2026-12-03T22:00', end: '2026-12-04T02:00' })
    expect(overnight).toMatchObject({ startDate: '2026-12-03', endDate: '2026-12-04', multiDay: true, span: true })

    const badEnd = normalizeScheduleEvent({ id: 'b', title: 'Invalid end', start: '2026-12-03T10:00', end: '2026-12-03T09:00' })
    expect(badEnd).toMatchObject({ startMinutes: 600, endMinutes: 660 })
  })

  test('packs multi-day spanning events across week boundaries with continuation flags', () => {
    const week1 = weekDays('2026-12-03', 1) // 2026-11-30 .. 2026-12-06
    const week2 = weekDays('2026-12-10', 1) // 2026-12-07 .. 2026-12-13

    const spans1 = layoutWeekSpans(week1, SAMPLE_EVENTS)
    expect(spans1).toHaveLength(2)
    expect(spans1[0]).toMatchObject({ event: { id: 'offsite' }, startCol: 2, span: 3, lane: 0, continuesBefore: false, continuesAfter: false })
    expect(spans1[1]).toMatchObject({ event: { id: 'cross-week' }, startCol: 5, span: 2, lane: 0, continuesBefore: false, continuesAfter: true })

    const spans2 = layoutWeekSpans(week2, SAMPLE_EVENTS)
    expect(spans2).toHaveLength(1)
    expect(spans2[0]).toMatchObject({ event: { id: 'cross-week' }, startCol: 0, span: 3, lane: 0, continuesBefore: true, continuesAfter: false })
  })

  test('layoutMonthWeek keeps single-day events visible on days that have no spanning bars', () => {
    const week = weekDays('2026-12-03', 1) // Mon Nov 30 .. Sun Dec 6
    const events: ScheduleEvent[] = [
      { id: 's1', title: 'Span 1', start: '2026-11-30', end: '2026-12-01', allDay: true },
      { id: 's2', title: 'Span 2', start: '2026-11-30', end: '2026-12-01', allDay: true },
      { id: 's3', title: 'Span 3', start: '2026-11-30', end: '2026-12-01', allDay: true },
      { id: 'w1', title: 'Wed meeting 1', start: '2026-12-02T09:00', end: '2026-12-02T10:00' },
      { id: 'w2', title: 'Wed meeting 2', start: '2026-12-02T11:00', end: '2026-12-02T12:00' },
    ]
    const layout = layoutMonthWeek(week, events, 3)
    const wed = layout.days.find((d) => d.date === '2026-12-02')!
    expect(layout.spanLaneCount).toBe(3)
    expect(wed.occupiedLanes).toBe(0)
    expect(wed.visibleSingles.map((s) => s.event.id)).toEqual(['w1', 'w2'])
    expect(wed.hiddenCount).toBe(0)
  })

  test('packs overlapping timed events into side-by-side columns and reuses free columns', () => {
    const placements = layoutDayTimedEvents('2026-12-03', SAMPLE_EVENTS, 8, 18)
    const standup = placements.find((p) => p.event.id === 'standup')!
    const design = placements.find((p) => p.event.id === 'design')!
    const sync = placements.find((p) => p.event.id === 'sync')!

    expect(standup).toMatchObject({ column: 0, columns: 1, compact: true })
    expect(design).toMatchObject({ column: 0, columns: 2, compact: false })
    expect(sync).toMatchObject({ column: 1, columns: 2, compact: false })
  })

  test('buildAgendaDays expands multi-day events with 1-based day indices', () => {
    const days = buildAgendaDays('2026-12-02', 3, SAMPLE_EVENTS)
    expect(days.map((d) => d.date)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04'])
    expect(days[0]!.items[0]).toMatchObject({ event: { id: 'offsite' }, dayIndex: 1, totalDays: 3 })
    expect(days[1]!.items[0]).toMatchObject({ event: { id: 'offsite' }, dayIndex: 2, totalDays: 3 })
    expect(days[2]!.items[0]).toMatchObject({ event: { id: 'offsite' }, dayIndex: 3, totalDays: 3 })
  })

  test('shiftEventToDate and resizeEventEnd preserve span/duration and clamp bounds', () => {
    expect(shiftEventToDate(SAMPLE_EVENTS[0]!, '2026-12-10')).toEqual({ start: '2026-12-10', end: '2026-12-12' })
    expect(shiftEventToDate(SAMPLE_EVENTS[3]!, '2026-12-05', 14 * 60)).toEqual({
      start: '2026-12-05T14:00',
      end: '2026-12-05T15:30',
    })
    expect(resizeEventEnd(SAMPLE_EVENTS[3]!, 12 * 60, 30)).toEqual({
      start: '2026-12-03T10:00',
      end: '2026-12-03T12:00',
    })
    expect(resizeEventEnd(SAMPLE_EVENTS[3]!, 9 * 60, 30)).toEqual({
      start: '2026-12-03T10:00',
      end: '2026-12-03T10:30',
    })
    expect(monthWeeks('2026-12-03', 1).length).toBeGreaterThanOrEqual(5)
  })
})

describe('Schedule component views, accessibility and interactions', () => {
  test('switches views and navigates periods with Today, Previous and Next', async () => {
    render(
      <Schedule
        aria-label="Team schedule"
        events={SAMPLE_EVENTS}
        defaultView="month"
        defaultDate="2026-12-03"
        today="2026-12-03"
        locale="en-US"
      />,
    )

    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/December 2026/)

    fireEvent.click(screen.getByRole('button', { name: 'Next period' }))
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/January 2027/)

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/December 2026/)

    fireEvent.click(screen.getByRole('button', { name: 'Agenda' }))
    expect(await screen.findByText('Day 2 of 3')).toBeTruthy()
    expect(screen.getByText('Design critique')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Day' }))
    expect((await screen.findByRole('heading', { level: 2 })).textContent).toMatch(/December 3, 2026/)
  })

  test('Month view owns weekday columnheaders inside role="grid" and opens overflow popover with renderEvent', async () => {
    const crowded: ScheduleEvent[] = [
      { id: 'e1', title: 'Alpha', start: '2026-12-03T08:00', end: '2026-12-03T09:00' },
      { id: 'e2', title: 'Beta', start: '2026-12-03T09:00', end: '2026-12-03T10:00' },
      { id: 'e3', title: 'Gamma', start: '2026-12-03T10:00', end: '2026-12-03T11:00' },
      { id: 'e4', title: 'Delta', start: '2026-12-03T11:00', end: '2026-12-03T12:00' },
    ]
    const onSelect = vi.fn()
    render(
      <Schedule
        aria-label="Team schedule"
        events={crowded}
        defaultView="month"
        defaultDate="2026-12-03"
        today="2026-12-03"
        maxMonthRows={2}
        locale="en-US"
        onEventSelect={onSelect}
        renderEvent={(ev, ctx) => (
          <div data-custom-event={ev.id}>{ctx.defaultNode}</div>
        )}
      />,
    )

    const grid = screen.getByRole('grid', { name: 'December 2026' })
    expect(within(grid).getAllByRole('columnheader')).toHaveLength(7)

    const more = screen.getByRole('button', { name: '+2 more' })
    fireEvent.click(more)

    const deltaBtn = await screen.findByRole('button', { name: /Delta/ })
    expect(deltaBtn.closest('[data-custom-event="e4"]')).toBeTruthy()
    fireEvent.click(deltaBtn)
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'e4' }))
  })

  test('Week view handles selection, slot activation and keyboard resize on separator', () => {
    const onEventSelect = vi.fn()
    const onSlotSelect = vi.fn()
    const onEventResize = vi.fn()

    render(
      <Schedule
        aria-label="Team schedule"
        events={SAMPLE_EVENTS}
        defaultView="week"
        defaultDate="2026-12-03"
        today="2026-12-03"
        startHour={8}
        endHour={14}
        stepMinutes={30}
        locale="en-US"
        selectedEventId="design"
        onEventSelect={onEventSelect}
        onSlotSelect={onSlotSelect}
        onEventResize={onEventResize}
      />,
    )

    const designBtn = screen.getByRole('button', { name: /Design critique/ })
    expect(designBtn.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(designBtn)
    expect(onEventSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'design' }))

    const resizeHandle = screen.getByRole('separator', { name: 'Change duration of Design critique' })
    fireEvent.keyDown(resizeHandle, { key: 'ArrowDown' })
    expect(onEventResize).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'design' }),
      { start: '2026-12-03T10:00', end: '2026-12-03T12:00' },
    )

    fireEvent.keyDown(resizeHandle, { key: 'ArrowUp' })
    expect(onEventResize).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'design' }),
      { start: '2026-12-03T10:00', end: '2026-12-03T11:00' },
    )

    const slotBtn = screen.getByRole('button', { name: /Add event for Dec 3 8:00 AM/i })
    fireEvent.click(slotBtn)
    expect(onSlotSelect).toHaveBeenCalledWith({
      date: '2026-12-03',
      startTime: '08:00',
      endTime: '09:00',
      allDay: false,
    })
  })

  test('Month drag-and-drop handles DOMStringList-like dataTransfer.types and shifts multi-day events', () => {
    const onEventMove = vi.fn()
    render(
      <Schedule
        aria-label="Team schedule"
        events={SAMPLE_EVENTS}
        defaultView="month"
        defaultDate="2026-12-03"
        today="2026-12-03"
        locale="en-US"
        onEventMove={onEventMove}
      />,
    )

    const targetCell = screen.getAllByRole('gridcell').find((cell) => cell.getAttribute('data-date') === '2026-12-10')!
    // Simulate a DOMStringList (array-like without Array.prototype.includes).
    const domStringList = { 0: SCHEDULE_EVENT_TYPE, length: 1, [Symbol.iterator]: function* () { yield SCHEDULE_EVENT_TYPE } }
    const dataTransfer = {
      types: domStringList,
      dropEffect: 'none',
      getData: (type: string) => (type === SCHEDULE_EVENT_TYPE ? 'offsite' : ''),
    }

    fireEvent.dragOver(targetCell, { dataTransfer })
    fireEvent.drop(targetCell, { dataTransfer })

    expect(onEventMove).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'offsite' }),
      { start: '2026-12-10', end: '2026-12-12', allDay: true },
    )
  })

  test('Agenda shows empty state when no events fall in range and respects WordsProvider overrides', () => {
    render(
      <WordsProvider
        words={{
          schedule: {
            today: 'Oggi',
            month: 'Mese',
            week: 'Settimana',
            day: 'Giorno',
            agenda: 'Agenda',
            empty: 'Nessun evento in programma',
          },
        }}
      >
        <Schedule
          aria-label="Calendario"
          events={[]}
          defaultView="agenda"
          defaultDate="2026-12-03"
          today="2026-12-03"
          locale="it-IT"
        />
      </WordsProvider>,
    )

    expect(screen.getByRole('button', { name: 'Oggi' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Settimana' })).toBeTruthy()
    expect(screen.getByText('Nessun evento in programma')).toBeTruthy()
  })

  test('standalone event components expose accessible state and explicit compact startTime', () => {
    render(
      <div>
        <ScheduleEventItem title="Check-in" time="09:00" selected />
        <ScheduleSpanBar title="Conference" detail="Day 1 of 3" continuesAfter />
        <ScheduleTimeBlock title="Quick sync" startTime="9:30 AM" timeRange="9:30 AM - 9:45 AM" compact />
      </div>,
    )

    expect(screen.getByRole('button', { name: /Check-in/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /Conference/ })).toBeTruthy()
    const quick = screen.getByRole('button', { name: /Quick sync/ })
    expect(quick.textContent).toContain('9:30 AM')
    expect(quick.textContent).not.toContain('9:45 AM')
  })
})
