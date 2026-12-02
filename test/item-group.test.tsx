// `ItemGroup`: a group of rows under a small heading, with its count, its actions beside the heading, and a heading
// that folds the rows when the group is `collapsible`.
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Button } from '../src/primitives'
import { ItemGroup, ItemList, ItemRow } from '../src/components'

function Group(props: Partial<React.ComponentProps<typeof ItemGroup>>) {
  return (
    <ItemGroup title="Kitchen renovation" count={2} actions={<Button aria-label="Actions: Kitchen renovation">…</Button>} {...props}>
      <ItemList aria-label="Kitchen renovation">
        <ItemRow title="Ask for a quote" onClick={() => {}} />
        <ItemRow title="Choose the tiles" onClick={() => {}} />
      </ItemList>
    </ItemGroup>
  )
}

test('the group is a region named by its heading, with the count beside the name and its rows under it', () => {
  render(<Group />)
  const region = screen.getByRole('region', { name: /Kitchen renovation/ })
  expect(within(region).getByRole('heading', { level: 2 }).textContent).toContain('Kitchen renovation')
  expect(within(region).getByRole('heading', { level: 2 }).textContent).toContain('2')
  expect(within(region).getAllByRole('button', { name: /Ask for a quote|Choose the tiles/ })).toHaveLength(2)
  // Not collapsible: no button folds it.
  expect(within(region).queryByRole('button', { expanded: true })).toBeNull()
})

test('collapsible: the heading is a button that folds and unfolds the rows, and the actions stay outside it', () => {
  const onOpenChange = vi.fn()
  render(<Group collapsible onOpenChange={onOpenChange} />)
  const fold = screen.getByRole('button', { expanded: true })
  const actions = screen.getByRole('button', { name: 'Actions: Kitchen renovation' })
  expect(fold.contains(actions)).toBe(false)
  expect(fold.closest('h2')).not.toBeNull()
  const rows = document.getElementById(fold.getAttribute('aria-controls')!)!
  expect(rows.hidden).toBe(false)
  fireEvent.click(fold)
  expect(onOpenChange).toHaveBeenLastCalledWith(false)
  expect(fold.getAttribute('aria-expanded')).toBe('false')
  expect(rows.hidden).toBe(true)
  fireEvent.click(fold)
  expect(rows.hidden).toBe(false)
  fireEvent.click(actions)
  expect(fold.getAttribute('aria-expanded')).toBe('true')
})

test('held by the app: open follows the prop, and a press only asks', () => {
  const onOpenChange = vi.fn()
  const { rerender } = render(<Group collapsible open={false} onOpenChange={onOpenChange} />)
  const fold = screen.getByRole('button', { expanded: false })
  fireEvent.click(fold)
  expect(onOpenChange).toHaveBeenCalledWith(true)
  expect(fold.getAttribute('aria-expanded')).toBe('false')
  rerender(<Group collapsible open onOpenChange={onOpenChange} />)
  expect(fold.getAttribute('aria-expanded')).toBe('true')
})

test('the attributes and handlers the app gives go on the group\'s own element', () => {
  const onDrop = vi.fn()
  render(<Group data-group-id="g1" onDrop={onDrop} level={3} />)
  const region = screen.getByRole('region', { name: /Kitchen renovation/ })
  expect(region.getAttribute('data-group-id')).toBe('g1')
  expect(region.getAttribute('data-slot')).toBe('item-group')
  expect(within(region).getByRole('heading', { level: 3 })).toBeTruthy()
  fireEvent.drop(region)
  expect(onDrop).toHaveBeenCalledTimes(1)
})
