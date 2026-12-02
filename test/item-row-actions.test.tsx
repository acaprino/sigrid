// A row of the list of things with more to do than open and tick (`ItemRow actions`: a menu beside the row's button)
// and with parts that are rows themselves under it (`ItemRow below`: the steps of a task).
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Button, Checkbox } from '../src/primitives'
import { ItemList, ItemRow } from '../src/components'

function Task({ onOpen = () => {}, onMore = () => {}, onDone = () => {}, steps = false, boxed = true }: { onOpen?: () => void; onMore?: () => void; onDone?: () => void; steps?: boolean; boxed?: boolean }) {
  return (
    <ItemList aria-label="Today">
      <ItemRow
        title="Pay the rent"
        onClick={onOpen}
        control={boxed ? <Checkbox aria-label="Complete «Pay the rent»" checked={false} onCheckedChange={() => {}} /> : undefined}
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="More actions: Pay the rent" onClick={onMore}>
            …
          </Button>
        }
        swipe={{ start: { label: 'Done', icon: 'check', onAction: onDone } }}
        below={
          steps ? (
            <ItemList aria-label="Steps of «Pay the rent»">
              <ItemRow title="Find the IBAN" onClick={() => {}} />
            </ItemList>
          ) : undefined
        }
      />
    </ItemList>
  )
}

test('the actions are beside the row\'s button, after it, in the same list item, and a press on one does not open the row', () => {
  const onOpen = vi.fn()
  const onMore = vi.fn()
  render(<Task onOpen={onOpen} onMore={onMore} />)
  const row = screen.getByRole('button', { name: 'Pay the rent' })
  const more = screen.getByRole('button', { name: 'More actions: Pay the rent' })
  const box = screen.getByRole('checkbox', { name: 'Complete «Pay the rent»' })
  // Not a button in a button; the order of the page is the box, the row, the actions.
  expect(row.contains(more)).toBe(false)
  expect(row.closest('li')?.contains(more)).toBe(true)
  expect(box.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(row.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(more)
  expect(onMore).toHaveBeenCalledTimes(1)
  expect(onOpen).not.toHaveBeenCalled()
  fireEvent.click(row)
  expect(onOpen).toHaveBeenCalledTimes(1)
})

test('a row with actions and no control is still a button with the actions beside it', () => {
  render(<Task boxed={false} />)
  const row = screen.getByRole('button', { name: 'Pay the rent' })
  const more = screen.getByRole('button', { name: 'More actions: Pay the rent' })
  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(row.contains(more)).toBe(false)
  expect(row.closest('li')?.contains(more)).toBe(true)
})

test('a swipe does not start from the actions, and does from the row', () => {
  const onDone = vi.fn()
  render(<Task onDone={onDone} />)
  const swipeFrom = (el: Element) => {
    fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 60, clientY: 10 })
    fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 120, clientY: 10 })
    fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 10 })
    fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 10 })
  }
  swipeFrom(screen.getByRole('button', { name: 'More actions: Pay the rent' }))
  expect(onDone).not.toHaveBeenCalled()
  swipeFrom(screen.getByRole('button', { name: 'Pay the rent' }))
  expect(onDone).toHaveBeenCalledTimes(1)
})

test('what is below is in the row\'s list item, outside its button and outside its swipe', () => {
  render(<Task steps />)
  const row = screen.getByRole('button', { name: 'Pay the rent' })
  const steps = screen.getByRole('list', { name: 'Steps of «Pay the rent»' })
  const item = row.closest('li')!
  expect(item.contains(steps)).toBe(true)
  expect(row.contains(steps)).toBe(false)
  expect(item.querySelector('[data-slot="item-row-swipe"]')!.contains(steps)).toBe(false)
  expect(within(steps).getByRole('button', { name: 'Find the IBAN' })).toBeTruthy()
  // The list around has one item of its own: the step is an item of the list below, not of the list of tasks.
  expect(screen.getByRole('list', { name: 'Today' }).querySelectorAll(':scope > li')).toHaveLength(1)
})

test('a fact with onClick is a button of its own, outside the row\'s button, after the facts that are only read', () => {
  const onOpen = vi.fn()
  const onFilter = vi.fn()
  render(
    <ItemList aria-label="Today">
      <ItemRow title="Pay the rent" onClick={onOpen} facts={[{ text: '@home', onClick: onFilter, label: 'Filter by @home' }, { text: 'today' }]} />
    </ItemList>,
  )
  const row = screen.getByRole('button', { name: /Pay the rent/ })
  const label = screen.getByRole('button', { name: 'Filter by @home' })
  expect(row.contains(label)).toBe(false)
  expect(row.closest('li')?.contains(label)).toBe(true)
  // What is only read stays in the row's button; the control follows it.
  expect(within(row).getByText('today')).toBeTruthy()
  expect(within(row).queryByText('@home')).toBeNull()
  expect(row.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(label)
  expect(onFilter).toHaveBeenCalledTimes(1)
  expect(onOpen).not.toHaveBeenCalled()
})

test('on a plain row a fact is only read, whatever it carries', () => {
  render(
    <ItemList aria-label="Caught">
      <ItemRow plain title="Pay the rent" facts={[{ text: '@home', onClick: () => {} }]} />
    </ItemList>,
  )
  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.getByText('@home')).toBeTruthy()
})

test('done marks the title, and data attributes are on the row\'s list item whatever the row holds', () => {
  const { rerender } = render(
    <ItemList aria-label="Today">
      <ItemRow done data-task-id="t1" title="Pay the rent" onClick={() => {}} />
    </ItemList>,
  )
  const item = () => screen.getByRole('list', { name: 'Today' }).querySelector(':scope > li')!
  expect(item().getAttribute('data-task-id')).toBe('t1')
  expect(screen.getByText('Pay the rent').closest('[data-slot="item-row-title"]')!.hasAttribute('data-done')).toBe(true)
  rerender(
    <ItemList aria-label="Today">
      <ItemRow
        data-task-id="t1"
        title="Pay the rent"
        onClick={() => {}}
        control={<Checkbox aria-label="Complete «Pay the rent»" checked={false} onCheckedChange={() => {}} />}
        swipe={{ start: { label: 'Done', icon: 'check', onAction: () => {} } }}
        below={<p>steps</p>}
      />
    </ItemList>,
  )
  expect(item().getAttribute('data-task-id')).toBe('t1')
  expect(screen.getByText('Pay the rent').closest('[data-slot="item-row-title"]')!.hasAttribute('data-done')).toBe(false)
})
