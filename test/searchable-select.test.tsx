import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { DialogContent, DialogRoot, DialogTitle } from '../src/primitives'
import { FormField } from '../src/components/form-field'
import { SearchableSelect } from '../src/components/searchable-select'
import { noop, settle } from './helpers'

const countries = [
  { value: 'it', label: 'Italy' },
  { value: 'is', label: 'Iceland', disabled: true },
  { value: 'es', label: 'Spain', detail: 'Madrid' },
]

function Country({ onChange }: { onChange: (value: string) => void }) {
  const [country, setCountry] = useState('it')
  return (
    <SearchableSelect
      aria-label="Country"
      options={countries}
      value={country}
      onValueChange={(value) => {
        setCountry(value)
        onChange(value)
      }}
    />
  )
}

test('focus moves from the stable trigger to search, then back after choosing with the keyboard', async () => {
  const onChange = vi.fn()
  render(<Country onChange={onChange} />)
  const trigger = screen.getByRole('button', { name: 'Country' })
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.textContent).toBe('Italy')

  trigger.focus()
  fireEvent.keyDown(trigger, { key: 'ArrowDown' })
  const search = await screen.findByRole('combobox', { name: 'Search options' })
  await waitFor(() => expect(document.activeElement).toBe(search))
  const list = screen.getByRole('listbox', { name: 'Country' })
  expect(search.getAttribute('aria-controls')).toBe(list.id)
  expect(screen.getByRole('option', { name: 'Italy' }).getAttribute('aria-selected')).toBe('true')
  expect(screen.getByRole('option', { name: 'Iceland' }).getAttribute('aria-disabled')).toBe('true')

  fireEvent.change(search, { target: { value: 'madrid' } })
  await waitFor(() => expect(screen.queryByRole('option', { name: 'Italy' })).toBeNull())
  const option = screen.getByRole('option', { name: /Spain/ })
  await waitFor(() => expect(search.getAttribute('aria-activedescendant')).toBe(option.id))
  expect(fireEvent.keyDown(search, { key: 'Home' })).toBe(true)
  fireEvent.keyDown(search, { key: 'Enter' })

  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(onChange).toHaveBeenCalledExactlyOnceWith('es')
  expect(trigger.textContent).toBe('Spain')
})

test('Escape closes one layer, restores the trigger, and resets the search on reopening', async () => {
  const onOpenChange = vi.fn()
  render(
    <DialogRoot open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Address</DialogTitle>
        <Country onChange={noop} />
      </DialogContent>
    </DialogRoot>,
  )
  await settle(60)
  const trigger = screen.getByRole('button', { name: 'Country' })
  fireEvent.click(trigger)
  let search = await screen.findByRole('combobox', { name: 'Search options' }) as HTMLInputElement
  await waitFor(() => expect(document.activeElement).toBe(search))
  fireEvent.change(search, { target: { value: 'missing' } })
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('No results'))
  fireEvent.keyDown(search, { key: 'Escape' })
  await waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(onOpenChange).not.toHaveBeenCalled()

  fireEvent.click(trigger)
  search = await screen.findByRole('combobox', { name: 'Search options' }) as HTMLInputElement
  expect(search.value).toBe('')
  expect(screen.getByRole('option', { name: 'Italy' })).toBeTruthy()
})

test('FormField names and describes the control, and native forms validate and submit the selected key', async () => {
  const { rerender } = render(
    <form aria-label="Address">
      <FormField label="Country" help="Where the recipient lives" required>
        <SearchableSelect name="country" options={countries} value={null} onValueChange={noop} />
      </FormField>
    </form>,
  )
  const form = screen.getByRole('form', { name: 'Address' }) as HTMLFormElement
  const trigger = screen.getByRole('button', { name: 'Country' })
  expect(trigger.getAttribute('aria-describedby')?.split(' ').map((id) => document.getElementById(id)?.textContent))
    .toContain('Where the recipient lives')
  act(() => expect(form.checkValidity()).toBe(false))
  expect(document.activeElement).toBe(trigger)

  rerender(
    <form aria-label="Address">
      <FormField label="Country" error="Unavailable for this address" required>
        <SearchableSelect name="country" options={countries} value="es" onValueChange={noop} />
      </FormField>
    </form>,
  )
  expect(form.checkValidity()).toBe(true)
  expect(new FormData(form).get('country')).toBe('es')
  expect(trigger.getAttribute('aria-invalid')).toBe('true')
  expect(trigger.getAttribute('aria-describedby')?.split(' ').map((id) => document.getElementById(id)?.textContent))
    .toContain('Unavailable for this address')
  fireEvent.click(trigger)
  expect(await screen.findByRole('listbox', { name: 'Country' })).toBeTruthy()
})

test('an empty search announces the missing options and preserves the committed form value', async () => {
  const onValueChange = vi.fn()
  render(
    <form aria-label="Address">
      <SearchableSelect aria-label="Country" name="country" options={countries} value="es" onValueChange={onValueChange} />
    </form>,
  )
  const trigger = screen.getByRole('button', { name: 'Country' })
  fireEvent.click(trigger)
  const search = await screen.findByRole('combobox', { name: 'Search options' })
  await waitFor(() => expect(document.activeElement).toBe(search))
  fireEvent.change(search, { target: { value: 'Atlantis' } })
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('No results'))
  expect(screen.queryByRole('option')).toBeNull()
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(onValueChange).not.toHaveBeenCalled()
  expect(new FormData(screen.getByRole<HTMLFormElement>('form', { name: 'Address' })).get('country')).toBe('es')
  fireEvent.keyDown(search, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
  expect(trigger.textContent).toBe('Spain')
})
