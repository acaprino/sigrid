import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { FormField } from '../src/components/form-field'
import { Select } from '../src/primitives/select'
import { Sheet, SheetContent, SheetTitle } from '../src/primitives/sheet'
import { noop, settle } from './helpers'

afterEach(() => vi.useRealTimers())

const OPTS = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

test('a named required Select participates in native validation and submits its selected value', async () => {
  const field = (value: string) => (
    <form aria-label="Edit task">
      <FormField label="Status" help="Choose the next status." required>
        <Select name="status" options={OPTS} value={value} onValueChange={noop} />
      </FormField>
    </form>
  )
  const { rerender } = render(field(''))
  const form = screen.getByRole<HTMLFormElement>('form', { name: 'Edit task' })
  const trigger = screen.getByRole('combobox', { name: 'Status', description: 'Choose the next status.' })
  expect(trigger.getAttribute('aria-required')).toBe('true')
  expect(form.checkValidity()).toBe(false)
  rerender(field('done'))
  await waitFor(() => expect(form.checkValidity()).toBe(true))
  expect(new FormData(form).get('status')).toBe('done')
  rerender(field(''))
  await waitFor(() => expect(form.checkValidity()).toBe(false))
})

// A real mouse click: Base UI picks an item only if the pointer went down on it (a synthetic `click` without
// `pointerdown`, `detail` 0, counts as a virtual click and picks only the highlighted item).
async function mouseClick(el: Element) {
  fireEvent.pointerDown(el, { pointerType: 'mouse', button: 0 })
  fireEvent.mouseDown(el, { button: 0 })
  fireEvent.pointerUp(el, { pointerType: 'mouse', button: 0 })
  fireEvent.mouseUp(el, { button: 0 })
  fireEvent.click(el, { button: 0, detail: 1 })
  await settle(0)
}

async function press(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key })
  await settle(0)
}

test('the open list has the name of the select, so a screen reader reads «Status, list»', async () => {
  render(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={noop} />)
  fireEvent.click(screen.getByRole('combobox', { name: 'Status' }))
  await settle(0)
  expect(screen.getByRole('listbox', { name: 'Status' })).toBeTruthy()
})

test('accessible name, shown value, opening with a click and picking with the mouse', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={onValueChange} />)
  const trigger = screen.getByRole('combobox', { name: 'Status' })
  expect(trigger.textContent).toContain('In progress')
  fireEvent.click(trigger)
  await settle(0)
  const listbox = await screen.findByRole('listbox')
  expect(listbox).toBeTruthy()
  await mouseClick(screen.getByRole('option', { name: 'Done' }))
  expect(onValueChange).toHaveBeenCalledWith('done')
  expect(onValueChange).toHaveBeenCalledTimes(1)
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
})

test('keyboard: arrow down opens, arrow down moves, Enter picks and closes', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="todo" onValueChange={onValueChange} />)
  const trigger = screen.getByRole('combobox', { name: 'Status' })
  trigger.focus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  await settle(0)
  await screen.findByRole('listbox')
  await press('ArrowDown')
  await press('Enter')
  expect(onValueChange).toHaveBeenCalledTimes(1)
  expect(onValueChange).toHaveBeenCalledWith('doing')
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
})

test('type-ahead: with the list open “d” highlights “Done” and Enter picks it', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="todo" onValueChange={onValueChange} />)
  const trigger = screen.getByRole('combobox', { name: 'Status' })
  trigger.focus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  await settle(0)
  await screen.findByRole('listbox')
  await press('d')
  expect(screen.getByRole('option', { name: 'Done' }).hasAttribute('data-highlighted')).toBe(true)
  await press('Enter')
  expect(onValueChange).toHaveBeenCalledTimes(1)
  expect(onValueChange).toHaveBeenCalledWith('done')
})

test('picking the already chosen item does not call onValueChange', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={onValueChange} />)
  fireEvent.click(screen.getByRole('combobox', { name: 'Status' }))
  await settle(0)
  await screen.findByRole('listbox')
  await mouseClick(screen.getByRole('option', { name: 'In progress' }))
  expect(onValueChange).not.toHaveBeenCalled()
})

test('keyboard: arrow opens, Esc closes without picking', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="todo" onValueChange={onValueChange} />)
  const trigger = screen.getByRole('combobox', { name: 'Status' })
  trigger.focus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  await settle(0)
  await screen.findByRole('listbox')
  // Ark hears Esc only once its layer is in place, a moment after the list is drawn: a key pressed before that is
  // lost, and a fixed wait is not long enough on a busy machine. The key is pressed until the list answers; if Esc
  // did not close it, this still fails.
  await waitFor(() => {
    fireEvent.keyDown(document.activeElement ?? trigger, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
  })
  expect(onValueChange).not.toHaveBeenCalled()
})

test('renderMark draws the app\'s mark before the label of each option in the list; without it there is none', async () => {
  type Marked = { value: string; label: string; tone?: string }
  const options: Marked[] = [{ value: 'a', label: 'Alpha', tone: 'warm' }, { value: 'b', label: 'Beta' }]
  const { unmount } = render(
    <Select<Marked> aria-label="Place" options={options} value="a" onValueChange={noop} renderMark={(o) => (o.tone ? <span data-testid="mark" aria-hidden="true">{o.tone}</span> : null)} />,
  )
  fireEvent.click(screen.getByRole('combobox', { name: 'Place' }))
  await settle(0)
  const listbox = await screen.findByRole('listbox')
  const alpha = within(listbox).getByRole('option', { name: 'Alpha' })
  expect(within(alpha).getByTestId('mark').textContent).toBe('warm')
  expect(within(within(listbox).getByRole('option', { name: 'Beta' })).queryByTestId('mark')).toBeNull()
  unmount()
  render(<Select aria-label="Plain" options={options} value="a" onValueChange={noop} />)
  fireEvent.click(screen.getByRole('combobox', { name: 'Plain' }))
  await settle(0)
  expect(within(await screen.findByRole('listbox')).queryByTestId('mark')).toBeNull()
})

test('disabled: Base UI disabled (no opening, out of the Tab order) with the standard disabled look', async () => {
  const onValueChange = vi.fn()
  render(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={onValueChange} disabled />)
  const trigger = screen.getByRole('combobox', { name: 'Status' })
  expect(trigger.className.split(' ')).toEqual(expect.arrayContaining(['opacity-50', 'pointer-events-none', 'cursor-not-allowed']))
  expect(trigger.hasAttribute('data-disabled')).toBe(true)
  expect(trigger.tabIndex).toBe(-1)
  fireEvent.click(trigger)
  await settle(0)
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(onValueChange).not.toHaveBeenCalled()
})

test('invalid: aria-invalid and the destructive border, also while open; without it the light divider border', async () => {
  const { rerender } = render(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={noop} />)
  const trigger = () => screen.getByRole('combobox', { name: 'Status' })
  expect(trigger().getAttribute('aria-invalid')).toBeNull()
  // The border is the light divider at rest; the destructive one and the ink of the open state hang on `aria-invalid`,
  // so the open state never paints the ink over the invalid border.
  expect(trigger().className.split(' ')).toEqual(expect.arrayContaining(['border-line', 'aria-invalid:border-destructive', 'not-aria-invalid:data-[state=open]:border-ring']))
  expect(trigger().className).not.toMatch(/(^| )(border-destructive|data-\[state=open\]:border-ring|opacity-50)( |$)/)
  rerender(<Select aria-label="Status" options={OPTS} value="doing" onValueChange={noop} invalid />)
  expect(trigger().getAttribute('aria-invalid')).toBe('true')
  // Still usable: it opens and picks.
  fireEvent.click(trigger())
  await settle(0)
  expect(await screen.findByRole('listbox')).toBeTruthy()
})

test('inside a sheet: picking an option in the portaled list never closes the sheet as outside', async () => {
  const onOpenChange = vi.fn()
  const onValueChange = vi.fn()
  render(
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetTitle>Edit</SheetTitle>
        <Select aria-label="Status" options={OPTS} value="todo" onValueChange={onValueChange} />
      </SheetContent>
    </Sheet>,
  )
  await waitFor(() => expect(document.querySelector('[data-aria-hidden]')).not.toBeNull())
  await settle(20)
  fireEvent.click(screen.getByRole('combobox', { name: 'Status' }))
  await settle(0)
  await screen.findByRole('listbox')
  await mouseClick(screen.getByRole('option', { name: 'Done' }))
  expect(onValueChange).toHaveBeenCalledWith('done')
  expect(onOpenChange).not.toHaveBeenCalledWith(false, expect.anything())
  expect(onOpenChange).not.toHaveBeenCalledWith(false)
})
