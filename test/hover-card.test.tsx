// Hover is an optional shortcut to a preview whose disclosure and actions also work by keyboard or touch.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { Dialog } from '../src/components/Dialog'
import { HoverCard } from '../src/components/hover-card'
import { MOTION_TIMING } from '../src/internal/motion-registry'
import { Button } from '../src/primitives/button'

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))

function ContactPreview() {
  return (
    <HoverCard label="Contact details" trigger={<Button variant="ghost">Nora Costa</Button>}>
      <Button variant="outline">View profile</Button>
    </HoverCard>
  )
}

test('a pointer can cross from the trigger to the preview and leave without moving focus', async () => {
  render(<><input aria-label="Search contacts" /><ContactPreview /></>)
  const search = screen.getByRole('textbox')
  const trigger = screen.getByRole('button', { name: 'Nora Costa' })
  act(() => search.focus())
  fireEvent.pointerEnter(trigger, { pointerType: 'mouse', buttons: 0 })
  const card = await screen.findByRole('dialog', { name: 'Contact details' })
  expect(document.activeElement).toBe(search)
  fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })
  fireEvent.pointerEnter(card, { pointerType: 'mouse', buttons: 0 })
  await wait(MOTION_TIMING.tooltip.close + 20)
  expect(screen.queryByRole('button', { name: 'View profile' })).not.toBeNull()
  fireEvent.pointerLeave(card, { pointerType: 'mouse' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(search)
})

test('pressing the trigger while hovered makes the preview stay open for keyboard use', async () => {
  render(<ContactPreview />)
  const trigger = screen.getByRole('button', { name: 'Nora Costa' })
  fireEvent.pointerEnter(trigger, { pointerType: 'mouse', buttons: 0 })
  const card = await screen.findByRole('dialog', { name: 'Contact details' })
  fireEvent.click(trigger, { detail: 0 })
  fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })
  await wait(MOTION_TIMING.tooltip.close + 20)
  expect(document.activeElement).toBe(card)
  const action = screen.getByRole('button', { name: 'View profile' })
  act(() => action.focus())
  fireEvent.keyDown(action, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(trigger)
})

test('a tap opens the preview and Escape closes that layer before its containing dialog', async () => {
  const onOpenChange = vi.fn()
  render(<Dialog open onOpenChange={onOpenChange} title="Contacts"><ContactPreview /></Dialog>)
  const trigger = await screen.findByRole('button', { name: 'Nora Costa' })
  fireEvent.pointerEnter(trigger, { pointerType: 'touch', buttons: 0 })
  await wait(MOTION_TIMING.tooltip.open + 20)
  expect(screen.queryByRole('dialog', { name: 'Contact details' })).toBeNull()
  fireEvent.click(trigger, { detail: 1 })
  const card = await screen.findByRole('dialog', { name: 'Contact details' })
  await waitFor(() => expect(document.activeElement).toBe(card))
  fireEvent.keyDown(card, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Contact details' })).toBeNull())
  expect(onOpenChange).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(trigger)
})
