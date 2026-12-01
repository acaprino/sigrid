// `PillBar`: floating steps at the foot, current page marked, counts shown above zero, optional trailing action.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { PillBar } from '../src/layout'

const ITEMS = [
  { value: 'capture', label: 'Capture', count: 0 },
  { value: 'decide', label: 'Decide', count: 4 },
  { value: 'do', label: 'Do', count: 2 },
]

test('marks the active step with aria-current="page" and notifies on click', () => {
  const onValueChange = vi.fn()
  render(<PillBar aria-label="Steps" items={ITEMS} value="decide" onValueChange={onValueChange} />)
  const nav = screen.getByRole('navigation', { name: 'Steps' })
  const buttons = within(nav).getAllByRole('button')
  expect(buttons.map((b) => b.getAttribute('aria-current'))).toEqual([null, 'page', null])
  expect(buttons[0]!.textContent).toBe('Capture')
  expect(buttons[1]!.textContent).toContain('4')
  fireEvent.click(buttons[2]!)
  expect(onValueChange).toHaveBeenCalledWith('do')
})

test('trailing action triggers its handler and reflects active state when browsing outside the steps', () => {
  const onMore = vi.fn()
  render(
    <PillBar
      aria-label="Steps"
      items={ITEMS}
      value="other"
      onValueChange={() => {}}
      action={{ label: 'More', icon: <span aria-hidden="true">+</span>, active: true, onClick: onMore }}
    />,
  )
  const more = screen.getByRole('button', { name: 'More' })
  expect(more.getAttribute('aria-current')).toBe('page')
  expect(more.getAttribute('aria-haspopup')).toBe('dialog')
  fireEvent.click(more)
  expect(onMore).toHaveBeenCalledTimes(1)
})
