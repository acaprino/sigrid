// A row of the list of things with more to do than open and tick (`ItemRow actions`: a menu beside the row's button),
// with parts that are rows themselves under it (`ItemRow below`: the steps of a task), and that can be taken elsewhere
// (`ItemRow drag`); and the plain row, which keeps its actions.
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

test('a plain row is not a button and keeps its actions, which are controls of their own', () => {
  const onJoin = vi.fn()
  const onOpen = vi.fn()
  render(
    <ItemList aria-label="Meetings">
      <ItemRow
        plain
        title="Budget review"
        onClick={onOpen}
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="Join: Budget review" onClick={onJoin}>
            …
          </Button>
        }
        below={<p>agenda</p>}
      />
    </ItemList>,
  )
  const item = screen.getByRole('list', { name: 'Meetings' }).querySelector(':scope > li')!
  const join = screen.getByRole('button', { name: 'Join: Budget review' })
  // The row is nothing to press; what is done to it is, after the words and inside the list item.
  expect(item.hasAttribute('data-plain')).toBe(true)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  expect(item.contains(join)).toBe(true)
  expect(screen.getByText('Budget review').compareDocumentPosition(join) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(join)
  expect(onJoin).toHaveBeenCalledTimes(1)
  expect(onOpen).not.toHaveBeenCalled()
  // `below` is still left out of a plain row.
  expect(screen.queryByText('agenda')).toBeNull()
})

/** A drag's data, as the browser keeps it between dragstart and drop. */
function transfer() {
  const data = new Map<string, string>()
  return { setData: (type: string, value: string) => void data.set(type, value), getData: (type: string) => data.get(type) ?? '', effectAllowed: '', setDragImage: vi.fn() }
}

test('a row with drag is taken by its list item, with what it carries and what the place may do with it', () => {
  render(
    <ItemList aria-label="Mail">
      <ItemRow
        title="Offer"
        onClick={() => {}}
        drag={{ data: { 'application/x-mail': '[12]' }, effect: 'copy' }}
        actions={
          <Button variant="ghost" size="icon-sm" aria-label="More actions: Offer">
            …
          </Button>
        }
      />
    </ItemList>,
  )
  const item = screen.getByRole('button', { name: 'Offer' }).closest('li')!
  expect(item.getAttribute('draggable')).toBe('true')
  expect(item.contains(screen.getByRole('button', { name: 'More actions: Offer' }))).toBe(true)
  const data = transfer()
  fireEvent.dragStart(item, { dataTransfer: data })
  expect(data.getData('application/x-mail')).toBe('[12]')
  expect(data.effectAllowed).toBe('copy')
  // Carrying only itself, the row keeps its own picture.
  expect(data.setDragImage).not.toHaveBeenCalled()
})

test('a row without drag and a plain row are not taken, and the effect is move by default', () => {
  render(
    <ItemList aria-label="Mail">
      <ItemRow title="Offer" onClick={() => {}} />
      <ItemRow plain title="Caught" drag={{ data: { 'application/x-mail': '[1]' } }} />
      <ItemRow title="Invoice" onClick={() => {}} drag={{ data: { 'application/x-mail': '[2]' } }} />
    </ItemList>,
  )
  const items = screen.getByRole('list', { name: 'Mail' }).querySelectorAll(':scope > li')
  expect(items[0]!.hasAttribute('draggable')).toBe(false)
  expect(items[1]!.hasAttribute('draggable')).toBe(false)
  const data = transfer()
  fireEvent.dragStart(items[2]!, { dataTransfer: data })
  expect(data.effectAllowed).toBe('move')
})

test('a row that carries several things shows a badge with the words in place of its picture, and takes it away at once', () => {
  vi.useFakeTimers()
  try {
    render(
      <ItemList aria-label="Mail">
        <ItemRow title="Offer" onClick={() => {}} drag={{ data: { 'application/x-mail': '[12,13,14]' }, label: '3 emails' }} />
      </ItemList>,
    )
    const data = transfer()
    fireEvent.dragStart(screen.getByRole('button', { name: 'Offer' }).closest('li')!, { dataTransfer: data })
    expect(data.setDragImage).toHaveBeenCalledTimes(1)
    const badge = data.setDragImage.mock.calls[0]![0] as HTMLElement
    expect(badge.textContent).toBe('3 emails')
    expect(document.body.contains(badge)).toBe(true)
    vi.runAllTimers()
    expect(document.body.contains(badge)).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

test('a row inside a row that can be dragged takes only itself', () => {
  render(
    <ItemList aria-label="Folders">
      <ItemRow
        title="Inbox"
        onClick={() => {}}
        drag={{ data: { 'application/x-outer': '1' } }}
        below={
          <ItemList aria-label="Parts of «Inbox»">
            <ItemRow title="Part" onClick={() => {}} drag={{ data: { 'application/x-inner': '2' } }} />
          </ItemList>
        }
      />
    </ItemList>,
  )
  const data = transfer()
  fireEvent.dragStart(screen.getByRole('button', { name: 'Part' }).closest('li')!, { dataTransfer: data })
  expect(data.getData('application/x-inner')).toBe('2')
  expect(data.getData('application/x-outer')).toBe('')
})

test('a row that can be dragged is swiped by a finger only: a mouse takes it, it does not swipe it', () => {
  const onDone = vi.fn()
  render(
    <ItemList aria-label="Today">
      <ItemRow
        title="Pay the rent"
        onClick={() => {}}
        drag={{ data: { 'application/x-task': 't1' } }}
        swipe={{ start: { label: 'Done', icon: 'check', onAction: onDone } }}
      />
    </ItemList>,
  )
  const row = screen.getByRole('button', { name: 'Pay the rent' })
  const swipeBy = (pointerType: string) => {
    fireEvent.pointerDown(row, { pointerId: 1, pointerType, button: 0, clientX: 60, clientY: 10 })
    fireEvent.pointerMove(row, { pointerId: 1, pointerType, clientX: 120, clientY: 10 })
    fireEvent.pointerMove(row, { pointerId: 1, pointerType, clientX: 200, clientY: 10 })
    fireEvent.pointerUp(row, { pointerId: 1, pointerType, clientX: 200, clientY: 10 })
  }
  swipeBy('mouse')
  expect(onDone).not.toHaveBeenCalled()
  swipeBy('touch')
  expect(onDone).toHaveBeenCalledTimes(1)
})
