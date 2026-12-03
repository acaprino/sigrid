// A tooltip stays visible when the pointer leaves its trigger for the hint, preserves its label, and dismisses before its containing dialog.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { CommandsProvider, useCommand } from '../src/assemblies'
import { DialogContent, DialogRoot, DialogTitle, Tooltip } from '../src/primitives'
import { MOTION_TIMING } from '../src/internal/motion-registry'
import { settle } from './helpers'

const hint = () => document.querySelector<HTMLElement>('[data-slot="tooltip-content"]')

function EditHint() {
  return (
    <Tooltip label="Edit" shortcut="Ctrl E" delay={0}>
      <button type="button" aria-label="Edit" />
    </Tooltip>
  )
}

test('the pointer can cross to the hint and read the shortcut after the close delay', async () => {
  render(<EditHint />)
  const button = screen.getByRole('button', { name: 'Edit' })
  fireEvent.pointerOver(button, { pointerType: 'mouse' })
  await waitFor(() => expect(hint()?.textContent).toContain('Ctrl E'))
  const content = hint()!
  expect(content.className).toContain('pointer-events-auto')
  fireEvent.pointerOut(button, { pointerType: 'mouse' })
  fireEvent.pointerOver(content, { pointerType: 'mouse' })
  await settle(MOTION_TIMING.tooltip.close + 30)
  expect(hint()).toBe(content)
  expect(button.hasAttribute('aria-describedby')).toBe(false)
  expect(content.getAttribute('aria-hidden')).toBe('true')
  fireEvent.pointerOut(content, { pointerType: 'mouse' })
  await waitFor(() => expect(hint()).toBeNull())
})

test('Escape dismisses the hint while it is in its close delay, before the owning dialog', async () => {
  const onOpenChange = vi.fn()
  const appEscape = vi.fn()
  function EscapeCommand() {
    useCommand({ id: 'dismiss', label: 'Dismiss', keys: 'Escape', run: appEscape })
    return null
  }

  render(
    <CommandsProvider>
      <EscapeCommand />
      <DialogRoot defaultOpen onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Edit event</DialogTitle>
          <EditHint />
        </DialogContent>
      </DialogRoot>
    </CommandsProvider>,
  )
  const button = await screen.findByRole('button', { name: 'Edit' })
  await settle(120)
  act(() => button.focus())
  fireEvent.pointerOver(button, { pointerType: 'mouse' })
  await waitFor(() => expect(hint()).not.toBeNull())
  fireEvent.pointerDown(hint()!, { pointerType: 'mouse' })
  await settle(30)
  expect(onOpenChange).not.toHaveBeenCalled()
  fireEvent.pointerOut(button, { pointerType: 'mouse' })
  fireEvent.keyDown(button, { key: 'Escape' })
  await waitFor(() => expect(hint()).toBeNull())
  expect(onOpenChange).not.toHaveBeenCalled()
  expect(appEscape).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(button)

  fireEvent.keyDown(button, { key: 'Escape' })
  await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false))
  expect(appEscape).not.toHaveBeenCalled()
})
