// Menubar shares the dropdown engine, including virtual focus, and owns focus across the desktop menu triggers.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Menubar } from '../src/layout/menubar'
import { DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '../src/primitives'

const trigger = (name: string) => within(screen.getByRole('menubar', { name: 'Application menu' })).getByRole('menuitem', { name })

function Bar({ save = () => {} }: { save?: () => void } = {}) {
  return (
    <Menubar aria-label="Application menu" menus={[
      { id: 'file', label: 'File', items: <><DropdownMenuItem>Open</DropdownMenuItem><DropdownMenuItem onSelect={save}>Save</DropdownMenuItem></> },
      { id: 'edit', label: 'Edit', items: <><DropdownMenuItem disabled>Undo</DropdownMenuItem><DropdownMenuItem>Copy</DropdownMenuItem><DropdownMenuItem>Paste</DropdownMenuItem></> },
      { id: 'view', label: 'View', disabled: true, items: <DropdownMenuItem>Zoom in</DropdownMenuItem> },
      { id: 'help', label: 'Help', items: <DropdownMenuSub>
        <DropdownMenuSubTrigger>Manual</DropdownMenuSubTrigger>
        <DropdownMenuSubContent><DropdownMenuItem>Keyboard shortcuts</DropdownMenuItem></DropdownMenuSubContent>
      </DropdownMenuSub> },
    ]} />
  )
}

test('one Tab stop follows the horizontal arrows and Home/End, including a disabled menu', () => {
  render(<Bar />)
  const file = trigger('File')
  const help = trigger('Help')
  const view = trigger('View')
  act(() => file.focus())
  fireEvent.keyDown(file, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(help)
  expect([file, trigger('Edit'), view, help].filter((item) => item.tabIndex === 0)).toEqual([help])
  fireEvent.keyDown(help, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(view)
  expect(view.getAttribute('aria-disabled')).toBe('true')
  fireEvent.keyDown(view, { key: 'Enter' })
  expect(screen.queryByRole('menu')).toBeNull()
  fireEvent.keyDown(view, { key: 'Home' })
  expect(document.activeElement).toBe(file)
  document.querySelector<HTMLElement>('[role="menubar"]')!.style.direction = 'rtl'
  fireEvent.keyDown(file, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(trigger('Edit'))
})

test('arrows enter the first or last item, switch popups and respect nested submenus', async () => {
  render(<Bar />)
  const file = trigger('File')
  act(() => file.focus())
  fireEvent.keyDown(file, { key: 'ArrowUp' })
  const fileMenu = await screen.findByRole('menu', { name: 'File' })
  await waitFor(() => expect(fileMenu.getAttribute('aria-activedescendant')).toBe(screen.getByRole('menuitem', { name: 'Save' }).id))
  fireEvent.keyDown(fileMenu, { key: 'ArrowRight' })
  const editMenu = await screen.findByRole('menu', { name: 'Edit' })
  await waitFor(() => {
    expect(document.activeElement).toBe(editMenu)
    expect(editMenu.getAttribute('aria-activedescendant')).toBe(screen.getByRole('menuitem', { name: 'Copy' }).id)
  })
  expect(screen.queryByRole('menu', { name: 'File' })).toBeNull()
  fireEvent.keyDown(editMenu, { key: 'ArrowDown' })
  await waitFor(() => expect(editMenu.getAttribute('aria-activedescendant')).toBe(screen.getByRole('menuitem', { name: 'Paste' }).id))
  fireEvent.keyDown(editMenu, { key: 'ArrowRight' })
  const helpMenu = await screen.findByRole('menu', { name: 'Help' })
  await waitFor(() => expect(helpMenu.getAttribute('aria-activedescendant')).toBe(screen.getByRole('menuitem', { name: 'Manual' }).id))
  fireEvent.keyDown(helpMenu, { key: 'ArrowRight' })
  expect(await screen.findByRole('menuitem', { name: 'Keyboard shortcuts' })).toBeTruthy()
  expect(screen.queryByRole('menu', { name: 'File' })).toBeNull()
})

test('click, pointer switching, Escape and item selection reuse the same menus', async () => {
  const save = vi.fn()
  render(<Bar save={save} />)
  const file = trigger('File')
  const edit = trigger('Edit')
  fireEvent.click(file)
  await screen.findByRole('menu', { name: 'File' })
  fireEvent.pointerOver(edit, { pointerType: 'mouse' })
  const editMenu = await screen.findByRole('menu', { name: 'Edit' })
  fireEvent.keyDown(editMenu, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(edit))
  fireEvent.click(file)
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Save' }))
  expect(save).toHaveBeenCalledTimes(1)
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
})

test.each([['Tab', false, 'After'], ['Shift+Tab', true, 'Before']] as const)('%s leaves the popup in the order of the menubar', async (_key, shiftKey, destination) => {
  render(<><button>Before</button><Bar /><button>After</button></>)
  const file = trigger('File')
  act(() => file.focus())
  fireEvent.keyDown(file, { key: 'ArrowDown' })
  const menu = await screen.findByRole('menu', { name: 'File' })
  await waitFor(() => expect(document.activeElement).toBe(menu))
  fireEvent.keyDown(menu, { key: 'Tab', shiftKey })
  const next = screen.getByRole('button', { name: destination })
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(next))
})
