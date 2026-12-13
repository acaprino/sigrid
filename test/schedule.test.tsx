// Schedule for an app that pages its periods from a server and completes its events: the header's buttons tell the
// app where to go, events without a date wait in a tray and are dragged on and off the calendar, an event is ticked
// done from where it is drawn, and a Timeline bar says its detail.
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { SCHEDULE_EVENT_TYPE, Schedule, type ScheduleEvent, type ScheduleRow } from '../src/assemblies'
import { WordsProvider } from '../src/words'

/** jsdom has no `DataTransfer`: what the drag handlers of Schedule read and write, one store for a whole drag. */
function dataTransfer() {
  const store = new Map<string, string>()
  const types: string[] = []
  return {
    types,
    setData(type: string, value: string) {
      if (!store.has(type)) types.push(type)
      store.set(type, value)
    },
    getData(type: string) {
      return store.get(type) ?? ''
    },
  }
}

describe('Schedule', () => {
  test('the header asks the app to navigate, the tray of events without a date takes drops both ways, a checkbox completes an event and a Timeline bar names its detail', async () => {
    const review: ScheduleEvent = { id: 'review', title: 'Review', start: '2026-12-08', allDay: true }
    const offsite: ScheduleEvent = { id: 'offsite', title: 'Offsite', start: '2026-12-14', end: '2026-12-16', allDay: true, meta: 'Harbour house', row: 'team' }
    const draft: ScheduleEvent = { id: 'draft', title: 'Draft budget', start: '' }
    const rows: readonly ScheduleRow[] = [{ id: 'team', label: 'Team' }]
    const onNavigate = vi.fn()
    const onDateChange = vi.fn()
    const onEventMove = vi.fn()
    const onEventUnschedule = vi.fn()
    const onEventDoneChange = vi.fn()
    const onEventSelect = vi.fn()
    const props = {
      'aria-label': 'Plan',
      locale: 'en-US',
      today: '2026-12-03',
      date: '2026-12-03',
      events: [review, offsite],
      unscheduled: [draft],
      rows,
      onNavigate,
      onDateChange,
      onEventMove,
      onEventUnschedule,
      onEventDoneChange,
      onEventSelect,
    }
    const { container, rerender } = render(<Schedule {...props} view="month" />)

    // The arrows and Today are an intent: the app is told, the date stays until the app passes another.
    fireEvent.click(screen.getByRole('button', { name: 'Previous period' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next period' }))
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(onNavigate.mock.calls).toEqual([['previous'], ['next'], ['today']])
    expect(onDateChange).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeTruthy()

    // The tray under the view is named and lists the events without a date.
    const tray = screen.getByRole('group', { name: 'No date' })
    expect(within(tray).getByRole('button', { name: 'Draft budget' })).toBeTruthy()

    // The checkbox beside an event completes it, and nothing else: the event is not selected. The checkbox's machine
    // reports the change a microtask after the click.
    fireEvent.click(screen.getByRole('checkbox', { name: 'Complete Review' }))
    await waitFor(() => expect(onEventDoneChange).toHaveBeenCalledWith(review, true))
    expect(onEventSelect).not.toHaveBeenCalled()

    // An event of the tray dropped on a day of Month view gets that date, the whole day.
    const toDay = dataTransfer()
    const trayItem = within(tray).getByRole('button', { name: 'Draft budget' })
    fireEvent.dragStart(trayItem, { dataTransfer: toDay })
    expect(toDay.getData(SCHEDULE_EVENT_TYPE)).toBe('draft')
    const day = container.querySelector('[data-slot="schedule-month-day"][data-date="2026-12-10"]')!
    fireEvent.dragOver(day, { dataTransfer: toDay })
    fireEvent.drop(day, { dataTransfer: toDay })
    fireEvent.dragEnd(trayItem, { dataTransfer: toDay })
    expect(onEventMove).toHaveBeenCalledWith(draft, { start: '2026-12-10', end: '2026-12-10', allDay: true })

    // A dated event dropped on the tray loses its date; while it is over the tray, the tray is marked as a target.
    const toTray = dataTransfer()
    fireEvent.dragStart(screen.getByRole('button', { name: 'Review' }), { dataTransfer: toTray })
    fireEvent.dragOver(tray, { dataTransfer: toTray })
    expect(tray.getAttribute('data-drop-target')).toBe('true')
    fireEvent.drop(tray, { dataTransfer: toTray })
    expect(onEventUnschedule).toHaveBeenCalledWith(review)
    expect(onEventMove).toHaveBeenCalledTimes(1)

    // An event of the tray dropped back on the tray changes nothing.
    const back = dataTransfer()
    fireEvent.dragStart(within(tray).getByRole('button', { name: 'Draft budget' }), { dataTransfer: back })
    fireEvent.dragOver(tray, { dataTransfer: back })
    fireEvent.drop(tray, { dataTransfer: back })
    expect(onEventUnschedule).toHaveBeenCalledTimes(1)
    expect(onEventMove).toHaveBeenCalledTimes(1)

    // On an hourly slot of Week view it starts there and lasts the toolkit's hour (jsdom measures no height: the first slot).
    rerender(<Schedule {...props} view="week" />)
    const toSlot = dataTransfer()
    fireEvent.dragStart(within(screen.getByRole('group', { name: 'No date' })).getByRole('button', { name: 'Draft budget' }), { dataTransfer: toSlot })
    const column = container.querySelector('[data-slot="schedule-day-column"][data-date="2026-12-04"]')!
    // jsdom has no DragEvent: the drop is a plain event, given the pointer's height by hand (the top of the column).
    const atTop = createEvent.drop(column, { dataTransfer: toSlot })
    Object.defineProperty(atTop, 'clientY', { value: 0 })
    fireEvent.dragOver(column, { dataTransfer: toSlot })
    fireEvent(column, atTop)
    expect(onEventMove).toHaveBeenLastCalledWith(draft, { start: '2026-12-04T00:00', end: '2026-12-04T01:00', allDay: false })

    // The week starts where the locale starts it (Sunday in the United States), unless the app names its first day.
    const firstDay = () => container.querySelector('[data-slot="schedule-day-column"]')?.getAttribute('data-date')
    expect(firstDay()).toBe('2026-11-29')
    rerender(<Schedule {...props} view="week" weekStart={1} />)
    expect(firstDay()).toBe('2026-11-30')

    // A Timeline bar draws the event's detail after its title and says both in its name.
    const onSlotSelect = vi.fn()
    rerender(<Schedule {...props} events={[offsite]} view="timeline" onSlotSelect={onSlotSelect} />)
    const bar = screen.getByRole('button', { name: 'Offsite, Harbour house' })
    expect(within(bar).getByText('Harbour house')).toBeTruthy()

    // On a Timeline cell it gets that date and that row.
    const toRow = dataTransfer()
    fireEvent.dragStart(within(screen.getByRole('group', { name: 'No date' })).getByRole('button', { name: 'Draft budget' }), { dataTransfer: toRow })
    const cell = container.querySelector('[data-slot="schedule-timeline-row"][data-row="team"] [data-slot="schedule-timeline-cell"][data-date="2026-12-20"]')!
    const currentCell = () => container.querySelector('[data-slot="schedule-timeline-cell"][tabindex="0"]')!
    expect(currentCell().getAttribute('data-date')).toBe('2026-12-03')
    fireEvent.keyDown(currentCell(), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(currentCell())
    fireEvent.keyDown(currentCell(), { key: 'Enter' })
    expect(onSlotSelect).toHaveBeenLastCalledWith({ date: '2026-12-04', allDay: true, row: 'team' })
    fireEvent.keyDown(currentCell(), { key: ' ' })
    expect(onSlotSelect).toHaveBeenCalledTimes(2)
    fireEvent.dragOver(cell, { dataTransfer: toRow })
    fireEvent.drop(cell, { dataTransfer: toRow })
    expect(onEventMove).toHaveBeenLastCalledWith(draft, { start: '2026-12-20', end: '2026-12-20', allDay: true, row: 'team' })

    rerender(<WordsProvider locale="it-IT"><Schedule {...props} locale={undefined} view="month" /></WordsProvider>)
    expect(screen.getByRole('heading', { name: /dicembre 2026/i })).toBeTruthy()
    rerender(<WordsProvider locale="it-IT"><Schedule {...props} view="month" headingLevel={3} /></WordsProvider>)
    expect(screen.getByRole('heading', { name: 'December 2026', level: 3 })).toBeTruthy()

    // Timed blocks match their line budget to slot duration (<=35m: 1 line, 36..74m: 2 lines, >=75m: 3 lines) so text never clips.
    const timed: readonly ScheduleEvent[] = [
      { id: 't30', title: 'Stand-up', start: '2026-12-03T09:00', end: '2026-12-03T09:30', meta: 'Zoom' },
      { id: 't45', title: 'Interview', start: '2026-12-03T10:00', end: '2026-12-03T10:45', meta: 'Room 2' },
      { id: 't60', title: 'Critique', start: '2026-12-03T11:00', end: '2026-12-03T12:00', meta: 'Lab A' },
      { id: 't90', title: 'Deep work', start: '2026-12-03T13:00', end: '2026-12-03T14:30', meta: 'Quiet' },
    ]
    const resize = vi.fn()
    rerender(<Schedule aria-label="Day" locale="en-GB" today="2026-12-03" date="2026-12-03" view="day" events={timed} onEventResize={resize} />)
    const blocks = [...container.querySelectorAll<HTMLElement>('[data-slot="schedule-time-block"]')]
    expect(blocks.map((block) => block.getAttribute('data-lines'))).toEqual(['1', '2', '2', '3'])
    expect(blocks[1]!.textContent).toContain('Room 2')
    expect(blocks[2]!.textContent).toContain('Lab A')
    expect(blocks[3]!.textContent).toContain('Quiet')

    // Preview the drag, then cancel it. A later pointerup must never commit a cancelled edit.
    const handle = within(blocks[0]!).getByRole('separator')
    const dayColumn = handle.closest<HTMLElement>('[data-slot="schedule-day-column"]')!
    vi.spyOn(dayColumn, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 960))
    const dragEnd = () => {
      fireEvent.pointerDown(handle, { pointerId: 7, button: 0, isPrimary: true })
      fireEvent.pointerMove(window, { pointerId: 7, clientY: 820 })
      expect(Number(handle.getAttribute('aria-valuenow'))).toBeGreaterThan(30)
    }
    dragEnd()
    fireEvent.pointerCancel(window, { pointerId: 7 })
    fireEvent.pointerUp(window, { pointerId: 7 })
    expect(handle.getAttribute('aria-valuenow')).toBe('30')
    dragEnd()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(resize).not.toHaveBeenCalled()
    dragEnd()
    fireEvent.pointerUp(window, { pointerId: 7 })
    expect(resize).toHaveBeenCalledTimes(1)
  })
})
