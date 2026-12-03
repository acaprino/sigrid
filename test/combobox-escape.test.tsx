// Esc in a combo box whose list is open closes the list, and only the list: the dialog or the popover that holds the
// field stays open with the focus in the box, and a second Esc closes it. This covers the race where the list
// has appeared and Ark registers its layer on the following frame.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Combobox, DateField, SearchableSelect } from '../src/components'
import { DialogContent, DialogRoot, DialogTitle, Popover, PopoverContent, PopoverTrigger, Select } from '../src/primitives'
import { settle } from './helpers'

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
]

function Owner() {
  const [owner, setOwner] = useState<string | null>(null)
  return <Combobox aria-label="Owner" options={PEOPLE} value={owner} onValueChange={setOwner} />
}

function InDialog({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(true)
  return (
    <DialogRoot
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        setOpen(next)
      }}
    >
      <DialogContent>
        <DialogTitle>Edit event</DialogTitle>
        <Owner />
      </DialogContent>
    </DialogRoot>
  )
}

function InPopover({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(true)
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>
        <button type="button">Filters</button>
      </PopoverTrigger>
      <PopoverContent aria-label="Filters">
        <Owner />
        <button type="button">Save</button>
      </PopoverContent>
    </Popover>
  )
}

describe.each<[string, typeof InDialog]>([
  ['dialog', InDialog],
  ['popover', InPopover],
])('a combo box in a %s', (_surface, Surface) => {
  const box = () => screen.getByRole('combobox', { name: 'Owner' }) as HTMLInputElement

  test('an immediate Escape closes the list and the next closes the surface', async () => {
    const onOpenChange = vi.fn()
    render(<Surface onOpenChange={onOpenChange} />)
    await settle(120)
    act(() => box().focus())
    fireEvent.change(box(), { target: { value: 'a' } })
    await screen.findByRole('listbox')
    fireEvent.keyDown(box(), { key: 'Escape' })
    await settle(120)
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(box())
    fireEvent.keyDown(box(), { key: 'Escape' })
    await settle(120)
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })
})


test('pickers support compact sm sizing, quiet borderless variant, and portal popups outside their container', async () => {
  const { container } = render(
    <div data-testid="card">
      <Select aria-label="Role" size="sm" variant="quiet" options={PEOPLE} value="ada" onValueChange={() => {}} />
      <Combobox aria-label="Assignee" size="sm" variant="quiet" options={PEOPLE} value="ada" onValueChange={() => {}} />
      <DateField aria-label="Due" size="sm" variant="quiet" value="2026-12-03" onChange={() => {}} />
      <SearchableSelect aria-label="Owner" size="sm" variant="quiet" options={PEOPLE} value="ada" onValueChange={() => {}} />
    </div>,
  )
  for (const slot of ['select-trigger', 'combobox-input', 'date-field', 'searchable-select-trigger']) {
    const el = container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
    expect(el).not.toBeNull()
    expect(el?.getAttribute('data-variant')).toBe('quiet')
    expect(el?.className).toContain('h-(--control-sm)')
    expect(el?.className).toContain('border-transparent')
    expect(el?.className).not.toContain('[:where([data-controls=strong])_&]:border-input')
  }
  fireEvent.click(screen.getByRole('button', { name: 'Due' }))
  await screen.findByRole('grid')
  const card = screen.getByTestId('card')
  const datePositioner = document.querySelector('[data-slot="date-field-positioner"]')
  expect(datePositioner).not.toBeNull()
  expect(card.contains(datePositioner)).toBe(false)
})
