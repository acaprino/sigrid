// Esc in a combo box whose list is open closes the list, and only the list: the dialog or the popover that holds the
// field stays open with the focus in the box, and a second Esc closes it. This covers the race where the list
// has appeared and Ark registers its layer on the following frame.
// The pickers' sizes and variants, and their popups outside the container. The same case holds the toolkit's Italian
// words (`ITALIAN_WORDS`) to a whole language: every word the English has (each group, each key, each colour of the
// palette and each movement of the registry), each said in Italian but for the few that Italian says in English too,
// its numbers agreeing with their nouns, and a date field under it speaking Italian.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { COLORS } from '../src/colors'
import { Combobox, DateField, SearchableSelect } from '../src/components'
import { MOVEMENT_NAMES } from '../src/internal/motion-registry'
import { LOCALE_BY_LANGUAGE, WORDS_BY_LANGUAGE } from '../src/languages'
import { DialogContent, DialogRoot, DialogTitle, Popover, PopoverContent, PopoverTrigger, Select } from '../src/primitives'
import { DEFAULT_WORDS, WordsProvider } from '../src/words'
import { ITALIAN_WORDS } from '../src/words-it'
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

/** The words Italian says as English does: the names on the keys, words of a developer's interface, the CSS curves. */
const SAME_IN_ITALIAN = new Set([
  'keys.ctrl', 'keys.cmd', 'keys.alt', 'keys.escape', 'keys.backspace', 'keys.tab',
  'kinds.file', 'kinds.email', 'kinds.link', 'attachments.link', 'viewer.zoom', 'mail.cc',
  'contact.email', 'auth.email', 'auth.password', 'chat.toolInput', 'chat.toolOutput', 'schedule.agenda',
  'colors.names.#c64fb5',
  'motionChoice.ease.options.ease', 'motionChoice.ease.options.ease-in', 'motionChoice.ease.options.ease-out', 'motionChoice.ease.options.ease-in-out',
])

/** What differs between two packs: a key one has and the other lacks, a word of another kind, a word left in English. */
function differences(english: unknown, italian: unknown, path: string): string[] {
  if (typeof english === 'function' || typeof italian === 'function') return typeof english === typeof italian ? [] : [`${path}: not a function in both`]
  if (typeof english === 'string' || typeof italian === 'string') {
    if (typeof english !== typeof italian) return [`${path}: not a string in both`]
    return english === italian && !SAME_IN_ITALIAN.has(path) ? [`${path}: still «${english}»`] : []
  }
  if (typeof english !== 'object' || english === null || typeof italian !== 'object' || italian === null) return [`${path}: not a group in both`]
  const own = Object.keys(english).sort()
  const theirs = Object.keys(italian).sort()
  const keys = [...new Set([...own, ...theirs])]
  return keys.flatMap((key) => {
    const at = path ? `${path}.${key}` : key
    if (!own.includes(key)) return [`${at}: only in Italian`]
    if (!theirs.includes(key)) return [`${at}: missing in Italian`]
    return differences((english as Record<string, unknown>)[key], (italian as Record<string, unknown>)[key], at)
  })
}

test('pickers support compact sm sizing, quiet borderless variant, portal popups outside their container, and Italian words', async () => {
  const { container, unmount } = render(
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

  // The Italian words are a whole language: every key of the English, said in Italian, and the colours and the
  // movements by name, as the parts look them up.
  expect(differences(DEFAULT_WORDS, ITALIAN_WORDS, '')).toEqual([])
  expect(COLORS.filter((hex) => !ITALIAN_WORDS.colors.names[hex])).toEqual([])
  expect(MOVEMENT_NAMES.filter((name) => !ITALIAN_WORDS.motionChoice.advanced.movements?.[name])).toEqual([])
  expect([WORDS_BY_LANGUAGE.en, WORDS_BY_LANGUAGE.it]).toEqual([DEFAULT_WORDS, ITALIAN_WORDS])

  // One and two, and the noun's gender in the adjective.
  const italian = ITALIAN_WORDS
  expect([italian.labels.count(1), italian.labels.count(2)]).toEqual(['1 etichetta', '2 etichette'])
  expect([italian.labels.pasted(1), italian.labels.pasted(2)]).toEqual(['1 etichetta aggiunta', '2 etichette aggiunte'])
  expect([italian.attachments.count(1), italian.attachments.count(2)]).toEqual(['1 allegato', '2 allegati'])
  expect([italian.deck.left(1), italian.deck.left(2)]).toEqual(['1 carta rimasta', '2 carte rimaste'])
  expect(italian.chart.heatmapSummary(1, 2)).toBe('1 giorno attivo su 2 giorni')
  expect((['month', 'year', 'decade'] as const).map(italian.date.previous)).toEqual(['Mese precedente', 'Anno precedente', 'Decennio precedente'])
  expect(italian.graph.onPath('Copia', [1, 2, 3])).toBe('Copia, passaggi 1, 2 e 3')

  // A date field under the Italian words: its button, and the calendar it opens.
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
