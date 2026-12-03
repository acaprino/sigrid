// A sheet's `initialFocus` is where the focus goes when the sheet opens, once: typing in another field of the sheet (a
// render of its content) leaves the focus in that field.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as React from 'react'
import { expect, test, vi } from 'vitest'
import { Sheet, SheetContent, SheetTitle } from '../src/primitives'

function Host() {
  const title = React.useRef<HTMLInputElement>(null)
  const [notes, setNotes] = React.useState('')
  return (
    <Sheet open>
      <SheetContent initialFocus={title}>
        <SheetTitle>Task</SheetTitle>
        <input ref={title} aria-label="Title" defaultValue="Call Anna" />
        <textarea aria-label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
      </SheetContent>
    </Sheet>
  )
}

test('the sheet opens on its initial field, and typing in another field keeps the focus there', async () => {
  render(<Host />)
  const title = await screen.findByRole('textbox', { name: 'Title' })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  expect(document.activeElement).toBe(title)
  const notes = screen.getByRole('textbox', { name: 'Notes' })
  await act(async () => notes.focus())
  fireEvent.change(notes, { target: { value: 'a' } })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  fireEvent.change(notes, { target: { value: 'ab' } })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  expect(document.activeElement).toBe(notes)
  expect((notes as HTMLTextAreaElement).value).toBe('ab')
})

test('a bottom sheet renders an interactive drag grabber handle', async () => {
  render(
    <Sheet open>
      <SheetContent side="bottom">
        <SheetTitle>Quick actions</SheetTitle>
        <p>Body</p>
      </SheetContent>
    </Sheet>,
  )
  await screen.findByRole('dialog', { name: 'Quick actions' })
  const grabber = document.querySelector<HTMLElement>('[data-slot="sheet-handle"]')
  expect(grabber).toBeTruthy()
  expect(grabber?.getAttribute('data-part')).toBe('grabber')
  expect(grabber?.querySelector('[data-part="grabber-indicator"]')).toBeTruthy()
})

test('only the final close restores focus when a sheet reopens before its exit completes', async () => {
  const closeFocus = vi.fn()

  function Controlled({ open }: { open: boolean }) {
    const first = React.useRef<HTMLInputElement>(null)
    return (
      <>
        <button>Opener</button>
        <Sheet open={open}>
          <SheetContent initialFocus={first} onCloseAutoFocus={closeFocus}>
            <SheetTitle>Task</SheetTitle>
            <input ref={first} aria-label="First field" />
            <input aria-label="Second field" />
          </SheetContent>
        </Sheet>
      </>
    )
  }

  const { rerender } = render(<Controlled open={false} />)
  const opener = screen.getByRole('button', { name: 'Opener' })
  act(() => opener.focus())
  rerender(<Controlled open />)
  const panel = await screen.findByRole('dialog', { name: 'Task' })
  act(() => screen.getByRole('textbox', { name: 'Second field' }).focus())

  rerender(<Controlled open={false} />)
  await waitFor(() => expect(panel.hasAttribute('inert')).toBe(true))
  rerender(<Controlled open />)
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'First field' })))
  expect(closeFocus).not.toHaveBeenCalled()

  rerender(<Controlled open={false} />)
  await waitFor(() => expect(document.activeElement).toBe(opener))
  expect(closeFocus).toHaveBeenCalledTimes(1)
})
