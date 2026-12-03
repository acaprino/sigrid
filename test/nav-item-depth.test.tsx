// `NavItem level`, `expanded` and `drop`: a place inside a place, a place that holds places and opens with its arrow, and
// the mark of where a dragged thing would land.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { NavItem, NavList } from '../src/layout'

function Area({ open, onOpen, drop }: { open: boolean; onOpen?: (open: boolean) => void; drop?: 'before' | 'after' | 'inside' }) {
  return (
    <NavList aria-label="Areas">
      <NavItem expanded={open} onExpandedChange={onOpen} drop={drop} actions={<button type="button" aria-label="Actions: Home">…</button>}>
        Home
      </NavItem>
      {open ? (
        <NavItem level={1} onClick={() => {}}>
          Kitchen
        </NavItem>
      ) : null}
    </NavList>
  )
}

test('a place that holds places has its arrow beside it, named for the place, before its other controls', () => {
  const onOpen = vi.fn()
  const { rerender } = render(<Area open={false} onOpen={onOpen} />)
  const arrow = screen.getByRole('button', { name: 'Open Home' })
  const row = screen.getByRole('button', { name: 'Home' })
  expect(arrow.getAttribute('aria-expanded')).toBe('false')
  expect(row.contains(arrow)).toBe(false)
  expect(arrow.compareDocumentPosition(screen.getByRole('button', { name: 'Actions: Home' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(arrow)
  expect(onOpen).toHaveBeenCalledWith(true)
  rerender(<Area open onOpen={onOpen} />)
  expect(screen.getByRole('button', { name: 'Close Home' }).getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('button', { name: 'Kitchen' })).toBeTruthy()
})

test('the arrow takes the app\'s name when it gives one; a row that holds nothing has no arrow', () => {
  render(
    <NavList aria-label="Areas">
      <NavItem expanded={false} expandLabel="Open list of Home">Home</NavItem>
      <NavItem>Inbox</NavItem>
    </NavList>,
  )
  expect(screen.getByRole('button', { name: 'Open list of Home' })).toBeTruthy()
  expect(screen.getAllByRole('button', { expanded: false })).toHaveLength(1)
})

test('where a dragged thing would land is said on the row, and a drag on the row reaches the app', () => {
  const onDrop = vi.fn()
  const { rerender } = render(<Area open={false} drop="inside" />)
  const item = screen.getByRole('button', { name: 'Home' }).closest('li')!
  expect(item.getAttribute('data-drop')).toBe('inside')
  rerender(<Area open={false} />)
  expect(item.hasAttribute('data-drop')).toBe(false)
  render(
    <NavList aria-label="Projects">
      <NavItem onDrop={onDrop} draggable>
        Kitchen
      </NavItem>
    </NavList>,
  )
  const kitchen = screen.getByRole('button', { name: 'Kitchen' })
  expect(kitchen.getAttribute('draggable')).toBe('true')
  fireEvent.drop(kitchen)
  expect(onDrop).toHaveBeenCalledTimes(1)
})

test('a group of the sidebar has its actions at the end of its heading, outside the button that opens and closes it', async () => {
  const { Sidebar, SidebarGroup } = await import('../src/layout')
  const onAdd = vi.fn()
  render(
    <Sidebar aria-label="Main">
      <SidebarGroup label="Areas" collapsible actions={<button type="button" aria-label="New area" onClick={onAdd}>+</button>}>
        <NavItem>Home</NavItem>
      </SidebarGroup>
    </Sidebar>,
  )
  const heading = screen.getByRole('button', { name: /Areas/ })
  const add = screen.getByRole('button', { name: 'New area' })
  expect(heading.contains(add)).toBe(false)
  fireEvent.click(add)
  expect(onAdd).toHaveBeenCalledTimes(1)
  expect(heading.getAttribute('aria-expanded')).toBe('true')
})
