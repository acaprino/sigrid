// `Board`: columns of cards, a card carried to another column, a column carried by its heading, what comes from outside,
// the column that is only a place to drop, and on a phone the chips that take the person to a column. `BoardCard`: the
// parts of a card, its controls outside the button that opens it.
import { createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Board, BoardCard, BOARD_COLUMN_TYPE, BOARD_ITEM_TYPE, type BoardColumn } from '../src/assemblies'
import { Button, Checkbox } from '../src/primitives'

type Item = { id: string; title: string }
const COLUMNS: BoardColumn<Item>[] = [
  { id: 'todo', title: 'To do', count: 2, items: [{ id: 'a', title: 'Ask for a quote' }, { id: 'b', title: 'Choose the tiles' }], movable: true },
  { id: 'doing', title: 'Doing', count: 0, items: [], empty: 'Drag a card here', movable: true },
  { id: 'done', title: 'Done', count: 1, items: [{ id: 'c', title: 'Measure the room' }], movable: true },
]

/** A drag's data, as the browser keeps it between dragstart and drop. */
function transfer(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start))
  return {
    get types() {
      return [...data.keys()]
    },
    setData: (type: string, value: string) => void data.set(type, value),
    getData: (type: string) => data.get(type) ?? '',
    effectAllowed: '',
    dropEffect: '',
    files: [] as File[],
  }
}

function narrow(on: boolean) {
  vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: on, addEventListener() {}, removeEventListener() {} }))
}
afterEach(() => vi.unstubAllGlobals())

const board = (over: Partial<React.ComponentProps<typeof Board<Item>>> = {}) =>
  render(<Board<Item> aria-label="Kitchen, board" columns={COLUMNS} getKey={(i) => i.id} renderItem={(i) => <BoardCard title={i.title} />} {...over} />)

const lane = (name: string) => screen.getByRole('region', { name })
/** The surface of a card, what is carried: inside its list item. */
const surfaces = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('[data-slot="board-item"]'))

test('each column is a region named by its heading, with its count and its cards in a list; an empty one says so', () => {
  board()
  expect(screen.getByRole('group', { name: 'Kitchen, board' })).toBeTruthy()
  expect(within(lane('To do')).getByRole('heading', { name: 'To do' })).toBeTruthy()
  expect(within(lane('To do')).getAllByRole('listitem')).toHaveLength(2)
  expect(within(lane('To do')).getByText('2')).toBeTruthy()
  expect(within(lane('Doing')).queryByRole('list')).toBeNull()
  expect(within(lane('Doing')).getByText('Drag a card here')).toBeTruthy()
})

test('a card dragged to another column asks the app to move it, and carries the data the app adds', () => {
  const onItemMove = vi.fn()
  board({ onItemMove, itemData: (i) => ({ 'application/x-task': i.id }) })
  const card = surfaces(lane('To do'))[0]!
  expect(card.closest('li')).not.toBeNull()
  expect(card.getAttribute('draggable')).toBe('true')
  const data = transfer()
  fireEvent.dragStart(card, { dataTransfer: data })
  expect(data.getData(BOARD_ITEM_TYPE)).toBe('a')
  expect(data.getData('application/x-task')).toBe('a')
  fireEvent.dragOver(lane('Done'), { dataTransfer: data })
  fireEvent.drop(lane('Done'), { dataTransfer: data })
  expect(onItemMove).toHaveBeenCalledWith('a', 'done')
})

test('without onItemMove the cards are not dragged', () => {
  board()
  for (const card of surfaces(document.body)) expect(card.hasAttribute('draggable')).toBe(false)
})

test('a movable column dragged by its heading goes before the column it is dropped on, or after it, and not onto itself', () => {
  const onColumnMove = vi.fn()
  board({ onColumnMove })
  const heading = lane('To do').querySelector('[data-slot="board-column-heading"]')!
  const data = transfer()
  fireEvent.dragStart(heading, { dataTransfer: data })
  expect(data.getData(BOARD_COLUMN_TYPE)).toBe('todo')
  // jsdom lays nothing out and its drag events carry no coordinates: each lane is given a box 100px wide and each drop a
  // pointer, on the start half (x 20) or the end half (x 80).
  for (const name of ['To do', 'Doing', 'Done']) lane(name).getBoundingClientRect = () => ({ left: 0, width: 100, top: 0, height: 400, right: 100, bottom: 400, x: 0, y: 0, toJSON() {} })
  const dropAt = (name: string, x: number) => {
    const event = createEvent.drop(lane(name), { dataTransfer: data })
    Object.defineProperty(event, 'clientX', { value: x })
    fireEvent(lane(name), event)
  }
  dropAt('Done', 20)
  expect(onColumnMove).toHaveBeenLastCalledWith('todo', 'done')
  dropAt('Done', 80)
  expect(onColumnMove).toHaveBeenLastCalledWith('todo', null)
  onColumnMove.mockClear()
  // Onto itself, or just before the column that already follows it: it would not move.
  dropAt('To do', 20)
  dropAt('To do', 80)
  expect(onColumnMove).not.toHaveBeenCalled()
  dropAt('Doing', 80)
  expect(onColumnMove).toHaveBeenLastCalledWith('todo', 'done')
})

test('what comes from outside reaches the app with the column, and with the card when it fell on one', () => {
  const onExternalDrop = vi.fn()
  board({ onExternalDrop })
  const files = transfer({ Files: '' })
  fireEvent.drop(lane('Doing'), { dataTransfer: files })
  expect(onExternalDrop).toHaveBeenLastCalledWith({ column: 'doing' }, expect.anything())
  fireEvent.drop(surfaces(lane('To do'))[1]!, { dataTransfer: files })
  expect(onExternalDrop).toHaveBeenLastCalledWith({ column: 'todo', item: 'b' }, expect.anything())
  expect(onExternalDrop).toHaveBeenCalledTimes(2)
})

test('a column that is only a place to drop shows no cards and takes a card', () => {
  const onItemMove = vi.fn()
  board({ onItemMove, columns: [{ id: 'none', title: 'No section', items: [], dropOnly: true }, ...COLUMNS] })
  const strip = screen.getByRole('region', { name: 'No section' })
  expect(within(strip).queryByRole('list')).toBeNull()
  const data = transfer({ [BOARD_ITEM_TYPE]: 'c' })
  fireEvent.drop(strip, { dataTransfer: data })
  expect(onItemMove).toHaveBeenCalledWith('c', 'none')
})

test('on a phone the chips name the columns and take the person to one; the cards are not dragged there', () => {
  narrow(true)
  const onColumnChange = vi.fn()
  board({ onItemMove: vi.fn(), onColumnChange, columns: [{ id: 'none', title: 'No section', items: [], dropOnly: true }, ...COLUMNS] })
  const chips = screen.getByRole('group', { name: 'Columns' })
  expect(within(chips).getAllByRole('button').map((b) => b.textContent)).toEqual(['To do', 'Doing', 'Done'])
  expect(within(chips).getByRole('button', { name: 'To do' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(within(chips).getByRole('button', { name: 'Done' }))
  expect(onColumnChange).toHaveBeenCalledWith('done')
  expect(within(chips).getByRole('button', { name: 'Done' }).getAttribute('aria-pressed')).toBe('true')
  for (const card of surfaces(document.body)) expect(card.hasAttribute('draggable')).toBe(false)
})

test('BoardCard: the card opens with one press, and its controls and actions are outside that button', () => {
  const onOpen = vi.fn()
  const onFilter = vi.fn()
  const onMenu = vi.fn()
  render(
    <BoardCard
      title="Ask for a quote"
      onClick={onOpen}
      done
      control={<Checkbox aria-label="Complete: Ask for a quote" checked={false} onCheckedChange={() => {}} />}
      facts={[{ text: 'tomorrow' }, { text: '@home', onClick: onFilter, label: 'All with @home' }]}
      actions={<Button aria-label="More actions: Ask for a quote" onClick={onMenu}>…</Button>}
      below={<p>3 steps</p>}
    />,
  )
  const open = screen.getByRole('button', { name: 'Ask for a quote' })
  expect(open.hasAttribute('data-done')).toBe(true)
  for (const name of ['All with @home', 'More actions: Ask for a quote']) expect(open.contains(screen.getByRole('button', { name }))).toBe(false)
  expect(open.contains(screen.getByRole('checkbox'))).toBe(false)
  expect(open.contains(screen.getByText('tomorrow'))).toBe(false)
  fireEvent.click(open)
  fireEvent.click(screen.getByRole('button', { name: 'All with @home' }))
  fireEvent.click(screen.getByRole('button', { name: 'More actions: Ask for a quote' }))
  expect([onOpen, onFilter, onMenu].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
  expect(screen.getByText('3 steps')).toBeTruthy()
})
