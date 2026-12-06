// Grouped inset form rows (`FieldGroup` + `FieldRow`), light/borderless field variants (`soft` / `quiet`),
// coarse-pointer 44px height parity across pickers, and phone bottom-sheet positioning.
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ChipsInput, Combobox, DateField, Dialog, FieldDefaults, FieldGroup, FieldRow, FormField, InputGroup, SearchableSelect } from '../src/components'
import { Card, Checkbox, Heading, Icon, Input, Select, SheetBody, Textarea } from '../src/primitives'
import { GROUP_LABEL } from '../src/lib/rows'
import { surfaceConflicts } from '../src/internal/surfaces'

const OPTIONS = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'work', label: 'Work' },
]

describe('FieldGroup and FieldRow', () => {
  test('wires labels, alerts, quiet defaults, explicit variant overrides, and icon deduplication', () => {
    render(
      <FieldGroup label="Schedule">
        <FieldRow label="Title" required error="Title is required">
          <Input defaultValue="" />
        </FieldRow>
        <FieldRow label="Place" icon={<Icon name="inbox" />}>
          <Select options={OPTIONS} value="inbox" onValueChange={() => {}} />
        </FieldRow>
        <FieldRow label="Due date" icon={<Icon name="date" />}>
          <DateField value="2026-12-08" onChange={() => {}} />
        </FieldRow>
        <FieldRow label="Start date" icon={<Icon name="date" />} end={<button type="button">Clear</button>}>
          <DateField value="2026-12-01" onChange={() => {}} />
        </FieldRow>
        <FieldRow label="Explicit outline">
          <Input variant="outline" defaultValue="Kept" />
        </FieldRow>
        <FieldRow label="Notes" layout="stack" help="Markdown is supported.">
          <Textarea defaultValue="Hello" />
        </FieldRow>
      </FieldGroup>,
    )

    const group = screen.getByRole('group', { name: 'Schedule' })
    expect(group.getAttribute('data-slot')).toBe('field-group')

    const title = screen.getByRole('textbox', { name: 'Title' })
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('Title is required')
    expect(title.getAttribute('aria-invalid')).toBe('true')
    expect(title.getAttribute('aria-describedby')).toBe(alert.id)
    expect(title.getAttribute('data-variant')).toBe('quiet')

    const place = screen.getByRole('combobox', { name: 'Place' })
    expect(place.getAttribute('data-variant')).toBe('quiet')

    // DateField inside a row with an icon suppresses its duplicate leading calendar icon and shows a chevron instead.
    const due = screen.getByRole('button', { name: 'Due date' })
    expect(due.getAttribute('data-variant')).toBe('quiet')
    expect(due.querySelectorAll('svg').length).toBe(1)
    // A row whose `end` holds an accessory: the accessory stands where the chevron would, so the picker draws none.
    expect(screen.getByRole('button', { name: 'Start date' }).querySelectorAll('svg').length).toBe(0)

    const explicit = screen.getByRole('textbox', { name: 'Explicit outline' })
    expect(explicit.getAttribute('data-variant')).toBeNull()

    const notes = screen.getByRole('textbox', { name: 'Notes' })
    expect(notes.getAttribute('data-variant')).toBe('quiet')
    expect(notes.getAttribute('aria-describedby')).toBeTruthy()
  })

  test('a fill row keeps the label as a margin and the control filling the rest, read from the start', () => {
    render(
      <FieldGroup variant="quiet" aria-label="Message header">
        <FieldRow layout="fill" label="From">
          <Select options={OPTIONS} value="inbox" onValueChange={() => {}} />
        </FieldRow>
        <FieldRow layout="fill" label="To" end={<button type="button">Cc</button>}>
          <ChipsInput value={[]} onChange={() => {}} />
        </FieldRow>
        <FieldRow layout="fill" label="Subject">
          <Input defaultValue="Quote" />
        </FieldRow>
        <FieldRow label="Inline">
          <Input defaultValue="End" />
        </FieldRow>
        <FieldRow label="Tags">
          <ChipsInput value={[]} onChange={() => {}} placeholder="No labels" />
        </FieldRow>
      </FieldGroup>,
    )
    const subject = screen.getByRole('textbox', { name: 'Subject' })
    const row = subject.closest<HTMLElement>('[data-slot="field-row"]')!
    expect(row.getAttribute('data-layout')).toBe('fill')
    const label = row.querySelector('[data-slot="field-row-label"]')!
    expect(label.className).toContain('w-16')
    expect(label.className).toContain('text-ink-mute')
    expect(subject.getAttribute('data-variant')).toBe('quiet')
    // Read from the start, with the field's own padding: the texts of the rows share one column.
    expect(subject.className).not.toContain('text-end')
    expect(subject.className).not.toContain('px-0')
    expect(screen.getByRole('textbox', { name: 'Inline' }).className).toContain('text-end')
    const from = screen.getByRole('combobox', { name: 'From' })
    expect(from.className).toContain('justify-between')
    expect(from.className).toContain('text-start')
    // The accessory stays at the row's end, beside the control that fills the rest.
    const cc = screen.getByRole('button', { name: 'Cc' })
    const control = cc.closest('[data-slot="field-row-control"]')!
    expect(control.firstElementChild!.className).toContain('flex-1')
    expect(control.querySelector('[data-slot="chips-control"]')!.className).toContain('ps-[calc(var(--pad-sm)_-_0.25rem)]')
    const to = control.querySelector<HTMLInputElement>('[data-slot="chips-control"] input')!
    expect(to.className).toContain('flex-1')
    expect(to.className).not.toContain('text-end')
    // Labels beside their name sit at the row's end as a field's value does: the chips, and a box as wide as its text,
    // whose text ends where an Input's does (the field padding).
    const tags = screen.getByRole('textbox', { name: 'Tags' })
    expect(tags.className).toContain('text-end')
    expect(tags.className).toContain('field-sizing-content')
    expect(tags.className).not.toContain('flex-1')
    const tagsControl = tags.closest('[data-slot="chips-control"]')!
    expect(tagsControl.className).toContain('justify-end')
    expect(tagsControl.className).toContain('pe-[calc(var(--pad-sm)_-_0.25rem)]')
  })

  test('supports soft and quiet variants across all fields and unifies 44px coarse-pointer height on pickers', () => {
    render(
      <div>
        <Input aria-label="Soft input" variant="soft" />
        <Textarea aria-label="Soft notes" variant="soft" />
        <Select aria-label="Soft select" variant="soft" options={OPTIONS} value="inbox" onValueChange={() => {}} />
        <SearchableSelect aria-label="Soft search" variant="soft" options={OPTIONS} value="inbox" onValueChange={() => {}} />
        <DateField aria-label="Soft date" variant="soft" value="2026-12-08" onChange={() => {}} />
        <Combobox aria-label="Soft combo" variant="soft" options={OPTIONS} value="inbox" onValueChange={() => {}} />
        <ChipsInput aria-label="Soft labels" variant="soft" value={['Design']} onChange={() => {}} />
        <InputGroup aria-label="Soft group" variant="soft" />
      </div>,
    )

    const softControls: HTMLElement[] = [
      screen.getByRole('textbox', { name: 'Soft input' }),
      screen.getByRole('textbox', { name: 'Soft notes' }),
      screen.getByRole('combobox', { name: 'Soft select' }),
      screen.getByRole('button', { name: 'Soft search' }),
      screen.getByRole('button', { name: 'Soft date' }),
      screen.getByRole('combobox', { name: 'Soft combo' }),
    ]
    for (const el of softControls) {
      expect(el.getAttribute('data-variant')).toBe('soft')
      expect(el.className).toContain('bg-ink/6')
      expect(el.className).toContain('border-transparent')
    }

    // All single-line pickers share 44px touch height parity with Input and Combobox.
    for (const picker of [
      screen.getByRole('combobox', { name: 'Soft select' }),
      screen.getByRole('button', { name: 'Soft search' }),
      screen.getByRole('button', { name: 'Soft date' }),
      screen.getByRole('combobox', { name: 'Soft combo' }),
    ]) {
      expect(picker.className).toContain('pointer-coarse:min-h-11')
    }

    const chipsBox = screen.getByRole('textbox', { name: 'Soft labels' }).parentElement!
    expect(chipsBox.getAttribute('data-variant')).toBe('soft')
    expect(chipsBox.className).toContain('pointer-coarse:min-h-11')

    const groupWrapper = screen.getByRole('textbox', { name: 'Soft group' }).parentElement!
    expect(groupWrapper.getAttribute('data-variant')).toBe('soft')
    expect(groupWrapper.className).toContain('bg-ink/6')
  })

  test('Select and SearchableSelect mount phone bottom-sheet positioners and keep popup search input outlined inside FieldRow', async () => {
    render(
      <FieldGroup label="Pickers">
        <FieldRow label="Project">
          <SearchableSelect options={OPTIONS} value="inbox" onValueChange={() => {}} />
        </FieldRow>
        <FieldRow label="Repeat">
          <Select options={OPTIONS} value="inbox" onValueChange={() => {}} />
        </FieldRow>
      </FieldGroup>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Project' }))
    const searchInput = await screen.findByRole('combobox', { name: 'Search options' })
    // Popup search box explicitly keeps outline styling even though SearchableSelect lives inside FieldRow.
    expect(searchInput.getAttribute('data-variant')).toBeNull()
    expect(searchInput.className).toContain('border-input')
    const searchContent = screen.getByRole('listbox').closest('[data-slot="searchable-select-content"]')!
    expect(searchContent.parentElement?.className).toContain('max-md:pointer-coarse:bottom-0!')
    expect(searchContent.className).toContain('max-md:pointer-coarse:w-full!')

    fireEvent.keyDown(searchInput, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())

    fireEvent.click(screen.getByRole('combobox', { name: 'Repeat' }))
    const selectListbox = await screen.findByRole('listbox')
    expect(selectListbox.parentElement?.className).toContain('max-md:pointer-coarse:bottom-0!')
    expect(selectListbox.className).toContain('max-md:pointer-coarse:w-full!')
  })

  test('FieldGroup variant="quiet" renders flush without a card inside Card, and FieldDefaults + FormField variant cascade with local overrides', () => {
    render(
      <div>
        <Card>
          <FieldGroup variant="quiet" label="Quiet metadata">
            <FieldRow label="Place">
              <Select options={OPTIONS} value="inbox" onValueChange={() => {}} />
            </FieldRow>
            <FieldRow label="Notes" layout="stack">
              <Textarea defaultValue="Flush note" />
            </FieldRow>
          </FieldGroup>
        </Card>
        <FieldDefaults variant="quiet">
          <FormField label="Inherited quiet">
            <Input defaultValue="A" />
          </FormField>
          <FormField label="FormField soft" variant="soft">
            <Select options={OPTIONS} value="inbox" onValueChange={() => {}} />
          </FormField>
          <FormField label="Explicit outline">
            <Input variant="outline" defaultValue="B" />
          </FormField>
        </FieldDefaults>
      </div>,
    )

    const quietGroup = screen.getByRole('group', { name: 'Quiet metadata' })
    expect(quietGroup.getAttribute('data-variant')).toBe('quiet')
    expect(quietGroup.className).toContain('bg-transparent')
    expect(quietGroup.className).not.toContain('shadow-xs')
    expect(surfaceConflicts()).toEqual([])

    const quietSelect = screen.getByRole('combobox', { name: 'Place' })
    expect(quietSelect.getAttribute('data-variant')).toBe('quiet')
    expect(quietSelect.className).toContain('pe-0')

    const flushNotes = screen.getByRole('textbox', { name: 'Notes' })
    expect(flushNotes.className).toContain('px-0')

    expect(screen.getByRole('textbox', { name: 'Inherited quiet' }).getAttribute('data-variant')).toBe('quiet')
    expect(screen.getByRole('combobox', { name: 'FormField soft' }).getAttribute('data-variant')).toBe('soft')
    expect(screen.getByRole('textbox', { name: 'Explicit outline' }).getAttribute('data-variant')).toBeNull()
  })
})

test('InputGroup draws each side from a list of parts: icon buttons, switches and a single choice among pills', async () => {
  const choose = vi.fn()
  const press = vi.fn()
  const { rerender } = render(
    <InputGroup
      aria-label="Find a file"
      start={[{ label: 'Filters', icon: <Icon name="filter" />, pressed: true, onPress: press }]}
      end={[{ label: 'Search in', pills: [{ value: 'name', label: 'Name' }, { value: 'content', label: 'Content' }], value: 'name', onValueChange: choose }]}
    />,
  )

  const filters = screen.getByRole('button', { name: 'Filters' })
  expect(filters.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(filters)
  expect(press).toHaveBeenCalledTimes(1)

  const pills = screen.getByRole('group', { name: 'Search in' })
  expect(pills.closest('[data-slot=input-group-end]')).not.toBeNull()
  expect(screen.getByRole('button', { name: 'Name' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Content' }))
  await waitFor(() => expect(choose).toHaveBeenCalledWith('content'))

  rerender(<InputGroup aria-label="Find a file" disabled start={[]} end={[{ label: 'Search in', pills: [{ value: 'name', label: 'Name' }], value: 'name', onValueChange: choose }]} />)
  expect(screen.getByRole('button', { name: 'Name' })).toHaveProperty('disabled', true)
  expect(document.querySelector('[data-slot=input-group-start]')).toBeNull()
})


describe('the parts of a side sheet', () => {
  test('SheetBody is the scrolling element; SheetBar holds the one close button on its line; a quiet Select with edge stands on the line', async () => {
    const ref = { current: null as HTMLDivElement | null }
    render(
      <SheetBody ref={ref} aria-label="Details">
        <p>Content</p>
      </SheetBody>,
    )
    const scroller = screen.getByLabelText('Details')
    expect(ref.current).toBe(scroller)
    expect(scroller.getAttribute('data-slot')).toBe('sheet-scroll')
    expect(scroller.parentElement?.getAttribute('data-slot')).toBe('sheet-scroll-frame')
    expect(scroller.hasAttribute('data-more-above')).toBe(false)
    // A containing block, so what is only for screen readers (absolute, 1px) stays inside what scrolls.
    expect(scroller.classList.contains('relative')).toBe(true)

    // A quiet select with `edge` moves out by its padding and its border on that side; one with a border keeps its box.
    render(
      <>
        <Select aria-label="Status" variant="quiet" edge="start" options={OPTIONS} value="inbox" onValueChange={() => {}} />
        <Select aria-label="Outlined" edge="start" options={OPTIONS} value="inbox" onValueChange={() => {}} />
      </>,
    )
    const status = screen.getByRole('combobox', { name: 'Status' })
    expect(status.getAttribute('data-edge')).toBe('start')
    expect(status.className).toContain('-ms-[calc(var(--pad-sm)_+_1px)]')
    expect(screen.getByRole('combobox', { name: 'Outlined' }).hasAttribute('data-edge')).toBe(false)

    // The drawer's title line holds the sheet's one close button at its end, in place of the corner's: a toolkit button
    // (its `data-slot`, which the `edge` rules need) on the end line, that does not take the first focus.
    render(<Dialog drawer open onOpenChange={() => {}} title="Task details"><p>Body</p></Dialog>)
    const close = await screen.findByRole('button', { name: 'Close' })
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1)
    expect(close.closest('[data-slot="sheet-bar"]')?.textContent).toContain('Task details')
    expect(close.getAttribute('data-slot')).toBe('button')
    expect(close.getAttribute('data-edge')).toBe('end')
    expect(close.hasAttribute('data-no-autofocus')).toBe(true)
    expect(close.className).not.toContain('absolute')

    // The label over a group of the sheet («When», «Subtasks») is written as every group label is (a FieldGroup's, a
    // menu's, the attachments'): one look for one role.
    render(<Heading size="label">Subtasks</Heading>)
    const label = screen.getByRole('heading', { name: 'Subtasks' })
    for (const token of GROUP_LABEL.split(' ')) expect(label.className.split(' ')).toContain(token)
  })

  test('Dialog body and labeled Checkbox stay containing blocks for hidden inputs', async () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Start cleaning?">
        <Checkbox label="I have read the warnings" />
      </Dialog>,
    )
    const checkbox = await screen.findByRole('checkbox', { name: 'I have read the warnings' })
    const checkboxRoot = checkbox.closest('[data-slot="checkbox-label"]')
    const dialogBody = checkbox.closest('[data-slot="dialog-body"]')
    expect(checkboxRoot).not.toBeNull()
    expect(dialogBody).not.toBeNull()
    // Both must be containing blocks (`relative`) so Ark UI's 1px `position: absolute` hidden input does not scroll
    // an outer `overflow-hidden` dialog container when focused.
    expect(checkboxRoot?.classList.contains('relative')).toBe(true)
    expect(dialogBody?.classList.contains('relative')).toBe(true)
  })
})
