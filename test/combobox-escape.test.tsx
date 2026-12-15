// Remaining picker jsdom checks for Select, DateField and SearchableSelect (Combobox tests moved to
// `test/browser/components/combobox.spec.ts` and pure Italian dictionary checks moved to `test/words.test.ts`).
// Retire this file once Select, DateField and SearchableSelect each have their Playwright E2E component spec.
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { DateField, SearchableSelect } from '../src/components'
import { LOCALE_BY_LANGUAGE, WORDS_BY_LANGUAGE } from '../src/languages'
import { Select } from '../src/primitives'
import { WordsProvider } from '../src/words'
import { settle } from './helpers'

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
]

test('Select, DateField and SearchableSelect support compact sm sizing, quiet borderless variant, portal popups and Italian labels', async () => {
  const { container, unmount } = render(
    <div data-testid="card">
      <Select aria-label="Role" size="sm" variant="quiet" options={PEOPLE} value="ada" onValueChange={() => {}} />
      <DateField aria-label="Due" size="sm" variant="quiet" value="2026-12-03" onChange={() => {}} />
      <SearchableSelect aria-label="Owner" size="sm" variant="quiet" options={PEOPLE} value="ada" onValueChange={() => {}} />
    </div>,
  )
  for (const slot of ['select-trigger', 'date-field', 'searchable-select-trigger']) {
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
  unmount()

  const picked = vi.fn()
  const previewRender = render(
    <Select
      aria-label="Direction"
      value="focus"
      onValueChange={picked}
      options={[
        { value: 'focus', label: 'Focus', description: 'ADHD calm' },
        { value: 'kinetic', label: 'Kinetic', description: 'Sport & nutrition' },
      ]}
      renderPreview={(o) => <span data-preview-id={o.value}>{o.label}</span>}
    />,
  )
  fireEvent.click(screen.getByRole('combobox', { name: 'Direction' }))
  const listbox = await screen.findByRole('listbox', { name: 'Direction' })
  expect(listbox.getAttribute('data-layout')).toBe('cards')
  expect(listbox.className).toContain('--available-height')
  expect(listbox.className).toContain('@container')
  expect(listbox.className).toContain('max-md:pointer-coarse:min-w-0!')
  expect(listbox.className).toContain('max-md:pointer-coarse:max-w-full!')
  expect(listbox.className).not.toContain('100vw')
  const cardItems = listbox.querySelectorAll('[data-slot="select-item"][data-card]')
  expect(cardItems.length).toBe(2)
  expect(cardItems[0]?.className).toContain('data-highlighted:outline-ring')
  expect(cardItems[0]?.className).toContain('data-highlighted:outline-solid')
  expect(cardItems[0]?.className).not.toContain('data-[state=checked]:bg-selected')
  const previewBox = listbox.querySelector('[data-slot="select-item-preview"][data-primary-free][data-surface-free]')
  expect(previewBox?.tagName).toBe('DIV')
  expect(previewBox?.className).toContain('bg-paper')
  const desc = screen.getByText('Sport & nutrition')
  expect(desc.getAttribute('title')).toBe('Sport & nutrition')
  expect(desc.className).toContain('line-clamp-2')
  expect(listbox.textContent).toContain('Sport & nutrition')
  fireEvent.click(screen.getByRole('option', { name: /Kinetic/ }))
  await settle(20)
  expect(picked).toHaveBeenCalledWith('kinetic')
  previewRender.unmount()

  render(
    <WordsProvider words={WORDS_BY_LANGUAGE.it} locale={LOCALE_BY_LANGUAGE.it}>
      <DateField value={null} onChange={() => {}} />
    </WordsProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Nessuna data/ }))
  await screen.findByRole('grid')
  expect(screen.getByRole('button', { name: 'Mese precedente' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Mese successivo' })).toBeTruthy()
  expect(screen.getByRole('button', { name: /, scegli il mese$/ })).toBeTruthy()
})
