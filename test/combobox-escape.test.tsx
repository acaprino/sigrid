// Esc in a combo box whose list is open closes the list, and only the list: the dialog or the popover that holds the
// field stays open with the focus in the box, and a second Esc closes it. Also when the Esc comes as soon as the list
// is there: in a browser the list's own layer (Ark's) is in place a frame later, and an Esc in that frame closed the
// surface with the list.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Combobox } from '../src/components'
import { DialogContent, DialogRoot, DialogTitle, Popover, PopoverContent, PopoverTrigger } from '../src/primitives'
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

  test.each<[string, boolean]>([
    ['as soon as the list is there', false],
    ['once the list has settled', true],
  ])('Esc %s closes the list only, and a second Esc closes the surface', async (_when, settled) => {
    const onOpenChange = vi.fn()
    render(<Surface onOpenChange={onOpenChange} />)
    await settle(120)
    act(() => box().focus())
    fireEvent.change(box(), { target: { value: 'a' } })
    await screen.findByRole('listbox')
    if (settled) await settle(120)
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
