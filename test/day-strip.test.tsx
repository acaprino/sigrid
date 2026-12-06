// The strip of the days of a week (one of them chosen, the arrows move the choice), the head of a screen on a phone,
// and the second figure of a list of what is counted.
import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { expect, test } from 'vitest'
import { DayStrip, DescriptionList } from '../src/components'
import { AppShell, PageHead } from '../src/layout'

const DAYS = [
  { value: 'mon', label: 'Mon', note: '2,079', name: 'Monday, 2,079 kcal', today: true },
  { value: 'tue', label: 'Tue', note: '1,869' },
  { value: 'wed', label: 'Wed', note: '2,079', disabled: true },
  { value: 'thu', label: 'Thu' },
]

function Week({ first = 'mon' }: { first?: string }) {
  const [day, setDay] = React.useState(first)
  return <DayStrip aria-label="Day" items={DAYS} value={day} onValueChange={setDay} />
}

test('the days are one choice: a radio group with one tab stop, the chosen day', () => {
  render(<Week />)
  const group = screen.getByRole('radiogroup', { name: 'Day' })
  expect(group.getAttribute('data-slot')).toBe('day-strip')
  const days = screen.getAllByRole('radio')
  expect(days).toHaveLength(4)
  expect(days.map((day) => day.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false', 'false'])
  expect(days.map((day) => day.tabIndex)).toEqual([0, -1, -1, -1])
  // Its whole name when one is given, otherwise what is written on it.
  expect(screen.getByRole('radio', { name: 'Monday, 2,079 kcal' })).toBe(days[0])
  // (A browser reads the two lines apart, «Tue 1,869»: checked there; this DOM joins them.)
  expect(screen.getByRole('radio', { name: /^Tue\s*1,869$/ })).toBe(days[1])
  // Today carries a dot; a day with no figure has one line.
  expect(days[0]!.querySelector('[data-slot="day-strip-today"]')).toBeTruthy()
  expect(days[1]!.querySelector('[data-slot="day-strip-today"]')).toBeNull()
  expect(days[3]!.textContent).toBe('Thu')
})

test('a press chooses a day, and the arrows move the choice past a day that cannot be chosen', () => {
  render(<Week />)
  const days = screen.getAllByRole('radio')
  fireEvent.click(days[1]!)
  expect(days[1]!.getAttribute('aria-checked')).toBe('true')
  expect(days[1]!.tabIndex).toBe(0)
  fireEvent.keyDown(days[1]!, { key: 'ArrowRight' })
  expect(days[3]!.getAttribute('aria-checked')).toBe('true')
  expect(document.activeElement).toBe(days[3])
  // From the last day forward is the first; back from the first is the last.
  fireEvent.keyDown(days[3]!, { key: 'ArrowRight' })
  expect(days[0]!.getAttribute('aria-checked')).toBe('true')
  fireEvent.keyDown(days[0]!, { key: 'ArrowLeft' })
  expect(days[3]!.getAttribute('aria-checked')).toBe('true')
  fireEvent.keyDown(days[3]!, { key: 'Home' })
  expect(days[0]!.getAttribute('aria-checked')).toBe('true')
  fireEvent.keyDown(days[0]!, { key: 'End' })
  expect(days[3]!.getAttribute('aria-checked')).toBe('true')
})

test('with no day chosen the first that can be takes the tab stop', () => {
  render(<Week first="none" />)
  expect(screen.getAllByRole('radio').map((day) => day.tabIndex)).toEqual([0, -1, -1, -1])
})

test('the head of a screen is the frame\'s title bar, and its title the page\'s first heading', () => {
  render(
    <AppShell contentLabel="Plan" titleBar={<PageHead title="Weekly plan" description="2 – 8 November" start={<button type="button">Back</button>} end={<button type="button">Add</button>}><Week /></PageHead>}>
      Content
    </AppShell>,
  )
  const head = document.querySelector('[data-slot="title-bar"]')!
  expect(head.tagName).toBe('HEADER')
  expect(head.getAttribute('data-head')).toBe('page')
  expect(screen.getByRole('heading', { level: 1, name: 'Weekly plan' })).toBeTruthy()
  expect(screen.getByText('2 – 8 November').getAttribute('data-slot')).toBe('page-head-description')
  expect(head.querySelector('[data-slot="page-head-start"]')!.textContent).toBe('Back')
  expect(head.querySelector('[data-slot="page-head-end"]')!.textContent).toBe('Add')
  expect(head.querySelector('[data-slot="day-strip"]')).toBeTruthy()
})

test('a head with a title alone draws nothing else', () => {
  render(<PageHead title="Today" />)
  const head = document.querySelector('[data-slot="title-bar"]')!
  expect(head.querySelector('[data-slot="page-head-description"], [data-slot="page-head-start"], [data-slot="page-head-end"]')).toBeNull()
})

test('a second figure after the amounts is a column every fact keeps', () => {
  const { container, rerender } = render(<DescriptionList values="end" items={[{ name: 'Banana', value: '100 g', note: 99 }, { name: 'Almonds', value: '15 g' }]} />)
  expect(container.querySelectorAll('[data-slot="description-note"]')).toHaveLength(2)
  expect(container.querySelector('dl')!.className).toContain('grid-cols-[minmax(0,1fr)_auto_auto]')
  rerender(<DescriptionList values="end" items={[{ name: 'Banana', value: '100 g' }]} />)
  expect(container.querySelector('[data-slot="description-note"]')).toBeNull()
  // Beside its name a value has no second figure.
  rerender(<DescriptionList items={[{ name: 'Banana', value: '100 g', note: 99 }]} />)
  expect(container.querySelector('[data-slot="description-note"]')).toBeNull()
})
