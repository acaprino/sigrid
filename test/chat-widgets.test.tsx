// Unit and accessible component contract tests for Block 2 AI workflow widgets (`MatchReview`, `ActionChecklist`,
// `ArtifactCard`, `ActionReceipt`) and `ChangeSummary variant="plain"`: initialization, filtering, searchable picker
// switching, locked and added checklist steps, async double-submit locks and error recovery, surface variants, R3
// non-primary action constraints, and English/Italian localization.
import * as React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_WORDS, ITALIAN_WORDS, WordsProvider } from '../src'
import { MatchReview, type MatchItem, type MatchTarget, type MatchValues } from '../src/assemblies'
import {
  ActionChecklist,
  ActionReceipt,
  ArtifactCard,
  ChangeSummary,
  type ActionReceiptStatus,
  type AnswerResult,
  type ArtifactStatus,
  type ChecklistItem,
  type MetricChange,
} from '../src/components'

afterEach(() => {
  cleanup()
})

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function queryRequired<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector)
  if (!el) throw new Error(`Expected element matching ${selector}`)
  return el
}

async function flushZag() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function clickControl(element: Element) {
  await flushZag()
  await act(async () => {
    fireEvent.click(element)
    await Promise.resolve()
    await Promise.resolve()
  })
}

const MATCH_TARGETS: readonly MatchTarget[] = [
  { value: 'travel', label: 'Travel', group: 'Expenses' },
  { value: 'meals', label: 'Meals', group: 'Expenses' },
  { value: 'software', label: 'Software', description: 'Cloud & SaaS' },
]

const MATCH_ITEMS: readonly MatchItem[] = [
  {
    id: 'row-1',
    label: 'Air France',
    detail: 'Paris CDG',
    meta: '€420.00',
    suggested: 'travel',
    confidence: 0.94,
    reason: 'Airline merchant',
  },
  {
    id: 'row-2',
    label: 'Linear Inc.',
    detail: 'Monthly seats',
    meta: '€80.00',
    suggested: 'software',
    confidence: 0.62,
  },
]

describe('MatchReview', () => {
  test('initializes rows from item.suggested, shows locale-formatted confidence and progress, and swaps confidence to Corrected while unchecking confirmed and clearing prior row errors', async () => {
    const onValueChange = vi.fn<(next: MatchValues) => void>()
    const onConfirm = vi.fn<(values: MatchValues) => Promise<AnswerResult>>(() =>
      Promise.resolve({
        problem: 'Check category',
        fields: { 'row-1': 'Archived account' },
      }),
    )
    const expectedPct = new Intl.NumberFormat('en-US', { style: 'percent' }).format(0.94)

    const { container } = render(
      <WordsProvider locale="en-US">
        <MatchReview
          items={MATCH_ITEMS}
          targets={MATCH_TARGETS}
          onValueChange={onValueChange}
          onConfirm={onConfirm}
        />
      </WordsProvider>,
    )

    expect(screen.getByRole('region', { name: DEFAULT_WORDS.matchReview.defaultTitle })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('0 of 2 confirmed')
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)

    const airFranceTrigger = screen.getByRole('combobox', { name: 'Air France' })
    const linearTrigger = screen.getByRole('combobox', { name: 'Linear Inc.' })
    expect(airFranceTrigger.textContent).toContain('Travel')
    expect(linearTrigger.textContent).toContain('Software')

    const row1 = queryRequired<HTMLLIElement>(container, '[data-slot="match-review-row"][data-item-id="row-1"]')
    const confidenceCell = queryRequired<HTMLSpanElement>(row1, '[data-slot="match-review-confidence"]')
    const confidenceLabel = within(confidenceCell).getByText(`Confidence · ${expectedPct}`)
    const correctedLabel = within(confidenceCell).getByText('Corrected')
    expect(confidenceLabel.getAttribute('aria-hidden')).toBeNull()
    expect(confidenceLabel.classList.contains('invisible')).toBe(false)
    expect(correctedLabel.getAttribute('aria-hidden')).toBe('true')
    expect(correctedLabel.classList.contains('invisible')).toBe(true)
    expect(row1.getAttribute('data-corrected')).toBeNull()

    // Check row-1, then trigger a server row error on row-1.
    const row1Check = screen.getByRole('checkbox', { name: 'Confirm Air France' }) as HTMLInputElement
    await clickControl(row1Check)
    expect(row1Check.checked).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('1 of 2 confirmed')
    expect(onValueChange).toHaveBeenLastCalledWith({
      'row-1': { target: 'travel', confirmed: true },
      'row-2': { target: 'software', confirmed: false },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Confirm matches' }))
    await waitFor(() => {
      expect(within(row1).getByRole('alert').textContent).toBe('Archived account')
    })
    expect(airFranceTrigger.getAttribute('aria-invalid')).toBe('true')

    // Changing row-1's target swaps confidence to Corrected, unchecks confirmed, and clears the prior row error.
    fireEvent.click(airFranceTrigger)
    const mealsOption = await screen.findByRole('option', { name: 'Meals' })
    fireEvent.click(mealsOption)

    await waitFor(() => {
      expect(airFranceTrigger.textContent).toContain('Meals')
    })
    expect(row1.getAttribute('data-corrected')).toBe('')
    expect(confidenceLabel.getAttribute('aria-hidden')).toBe('true')
    expect(confidenceLabel.classList.contains('invisible')).toBe(true)
    expect(correctedLabel.getAttribute('aria-hidden')).toBeNull()
    expect(correctedLabel.classList.contains('invisible')).toBe(false)
    expect(row1Check.checked).toBe(false)
    expect(screen.getByRole('status').textContent).toBe('0 of 2 confirmed')
    expect(within(row1).queryByRole('alert')).toBeNull()
    expect(airFranceTrigger.getAttribute('aria-invalid')).toBeNull()
    expect(onValueChange).toHaveBeenLastCalledWith({
      'row-1': { target: 'meals', confirmed: false },
      'row-2': { target: 'software', confirmed: false },
    })
  })

  test('filters rows across All, Needs review and Confirmed', async () => {
    render(<MatchReview items={MATCH_ITEMS} targets={MATCH_TARGETS} />)

    await clickControl(screen.getByRole('checkbox', { name: 'Confirm Air France' }))
    expect(screen.getByRole('status').textContent).toBe('1 of 2 confirmed')

    await clickControl(screen.getByRole('button', { name: 'Needs review' }))
    expect(screen.queryByRole('combobox', { name: 'Air France' })).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Linear Inc.' })).toBeTruthy()

    await clickControl(screen.getByRole('button', { name: 'Confirmed' }))
    expect(screen.getByRole('combobox', { name: 'Air France' })).toBeTruthy()
    expect(screen.queryByRole('combobox', { name: 'Linear Inc.' })).toBeNull()

    await clickControl(screen.getByRole('button', { name: 'All' }))
    expect(screen.getByRole('combobox', { name: 'Air France' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Linear Inc.' })).toBeTruthy()
  })

  test('supports Mark all confirmed, shows informative empty filter states with Show all, and marks Corrected without confidence', async () => {
    render(
      <MatchReview
        items={[
          { id: 'row-1', label: 'Air France', suggested: 'travel' },
          { id: 'row-2', label: 'Linear Inc.', suggested: 'software' },
        ]}
        targets={MATCH_TARGETS}
        onConfirm={() => {}}
      />,
    )

    // Empty Confirmed filter explains the state and offers Show all.
    await clickControl(screen.getByRole('button', { name: 'Confirmed' }))
    expect(screen.getByText(DEFAULT_WORDS.matchReview.noneConfirmed)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.matchReview.showAll }))
    expect(screen.getByRole('combobox', { name: 'Air France' })).toBeTruthy()

    // Editing a row with no confidence still displays Corrected at legible size.
    const airFranceTrigger = screen.getByRole('combobox', { name: 'Air France' })
    fireEvent.click(airFranceTrigger)
    fireEvent.click(await screen.findByRole('option', { name: 'Meals' }))
    await waitFor(() => {
      expect(screen.getByText(DEFAULT_WORDS.aiDocuments.corrected)).toBeTruthy()
    })

    // Batch Mark all confirmed checks all eligible rows and hides itself once done.
    const markAll = screen.getByRole('button', { name: DEFAULT_WORDS.matchReview.markAllConfirmed })
    fireEvent.click(markAll)
    expect(screen.getByRole('status').textContent).toBe('2 of 2 confirmed')
    expect(screen.queryByRole('button', { name: DEFAULT_WORDS.matchReview.markAllConfirmed })).toBeNull()

    // Empty Needs review filter confirms all items are reviewed and offers Show all.
    await clickControl(screen.getByRole('button', { name: 'Needs review' }))
    expect(screen.getByText(DEFAULT_WORDS.matchReview.allConfirmed)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.matchReview.showAll }))
    expect(screen.getByRole('combobox', { name: 'Air France' })).toBeTruthy()
    expect(screen.getByRole('combobox', { name: 'Linear Inc.' })).toBeTruthy()
  })

  test('renders SearchableSelect when targets exceed 12 or searchable is enabled', async () => {
    const manyTargets: readonly MatchTarget[] = Array.from({ length: 13 }, (_, index) => ({
      value: `target-${index + 1}`,
      label: `Target ${index + 1}`,
    }))
    const onValueChange = vi.fn<(next: MatchValues) => void>()

    const { container, unmount } = render(
      <MatchReview
        items={[{ id: 'row-1', label: 'Air France', suggested: 'target-1' }]}
        targets={manyTargets}
        onValueChange={onValueChange}
      />,
    )

    expect(container.querySelector('[data-slot="select-trigger"]')).toBeNull()
    const trigger = screen.getByRole('button', { name: 'Air France' })
    expect(trigger.getAttribute('data-slot')).toBe('searchable-select-trigger')

    fireEvent.click(trigger)
    const searchField = await screen.findByRole('combobox', { name: DEFAULT_WORDS.searchableSelect.search })
    expect(searchField.getAttribute('data-slot')).toBe('searchable-select-search')

    fireEvent.change(searchField, { target: { value: 'Target 13' } })
    const matchOption = await screen.findByRole('option', { name: 'Target 13' })
    fireEvent.click(matchOption)

    await waitFor(() => {
      expect(trigger.textContent).toContain('Target 13')
    })
    expect(onValueChange).toHaveBeenLastCalledWith({
      'row-1': { target: 'target-13', confirmed: false },
    })
    unmount()

    // Explicit `searchable` also forces SearchableSelect with 12 or fewer targets.
    const explicit = render(
      <MatchReview
        items={[{ id: 'row-1', label: 'Air France', suggested: 'travel' }]}
        targets={MATCH_TARGETS}
        searchable
      />,
    )
    expect(explicit.container.querySelector('[data-slot="select-trigger"]')).toBeNull()
    const explicitTrigger = screen.getByRole('button', { name: 'Air France' })
    expect(explicitTrigger.getAttribute('data-slot')).toBe('searchable-select-trigger')

    fireEvent.click(explicitTrigger)
    expect(await screen.findByRole('combobox', { name: DEFAULT_WORDS.searchableSelect.search })).toBeTruthy()
  })

  test('supports allowUnmatched to clear a match to null and confirm unmatched rows', async () => {
    const onValueChange = vi.fn<(next: MatchValues) => void>()
    const onConfirm = vi.fn<(values: MatchValues) => void>()

    // Without allowUnmatched, an unmatched row cannot be confirmed.
    const { rerender } = render(
      <MatchReview
        items={[{ id: 'row-u', label: 'Unknown charge', suggested: null }]}
        targets={MATCH_TARGETS}
      />,
    )
    expect((screen.getByRole('checkbox', { name: 'Confirm Unknown charge' }) as HTMLInputElement).disabled).toBe(true)

    rerender(
      <MatchReview
        items={MATCH_ITEMS}
        targets={MATCH_TARGETS}
        allowUnmatched
        onValueChange={onValueChange}
        onConfirm={onConfirm}
      />,
    )

    const airFranceTrigger = screen.getByRole('combobox', { name: 'Air France' })
    fireEvent.click(airFranceTrigger)
    fireEvent.click(await screen.findByRole('option', { name: 'Unmatched' }))

    await waitFor(() => {
      expect(airFranceTrigger.textContent).toContain('Unmatched')
    })
    expect(onValueChange).toHaveBeenLastCalledWith({
      'row-1': { target: null, confirmed: false },
      'row-2': { target: 'software', confirmed: false },
    })

    const row1Check = screen.getByRole('checkbox', { name: 'Confirm Air France' }) as HTMLInputElement
    expect(row1Check.disabled).toBe(false)
    await clickControl(row1Check)
    expect(row1Check.checked).toBe(true)
    expect(screen.getByRole('status').textContent).toBe('1 of 2 confirmed')

    fireEvent.click(screen.getByRole('button', { name: 'Confirm matches' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith({
      'row-1': { target: null, confirmed: true },
      'row-2': { target: 'software', confirmed: false },
    })
  })

  test('locks duplicate async onConfirm presses, surfaces banner and row alerts, resets filter for hidden error rows, and preserves edits', async () => {
    const pending = deferred<void | AnswerResult>()
    const onConfirm = vi.fn<(values: MatchValues) => Promise<void | AnswerResult>>(() => pending.promise)

    const { container } = render(
      <MatchReview items={MATCH_ITEMS} targets={MATCH_TARGETS} onConfirm={onConfirm} />,
    )

    // Edit row-2 target first to verify user edits survive a validation failure.
    const linearTrigger = screen.getByRole('combobox', { name: 'Linear Inc.' })
    fireEvent.click(linearTrigger)
    fireEvent.click(await screen.findByRole('option', { name: 'Meals' }))
    await waitFor(() => {
      expect(linearTrigger.textContent).toContain('Meals')
    })

    // Confirm row-1 and filter to Needs review so row-1 is hidden when validation fails on row-1.
    await clickControl(screen.getByRole('checkbox', { name: 'Confirm Air France' }))
    await clickControl(screen.getByRole('button', { name: 'Needs review' }))
    expect(screen.queryByRole('combobox', { name: 'Air France' })).toBeNull()

    const submitButton = screen.getByRole('button', { name: 'Confirm matches' })
    fireEvent.click(submitButton)
    fireEvent.click(submitButton)

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(submitButton.getAttribute('aria-busy')).toBe('true')
    expect(submitButton.getAttribute('aria-disabled')).toBe('true')

    await act(async () => {
      pending.resolve({ problem: 'Check category', fields: { 'row-1': 'Archived account' } })
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(submitButton.getAttribute('aria-busy')).toBeNull()
      expect(screen.getByRole('combobox', { name: 'Air France' })).toBeTruthy()
    })

    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Needs review' }).getAttribute('aria-pressed')).toBe('false')

    const note = queryRequired<HTMLDivElement>(container, '[data-slot="note"][data-tone="error"]')
    expect(note.getAttribute('role')).toBe('alert')
    expect(note.textContent).toContain('Check category')

    const row1 = queryRequired<HTMLLIElement>(container, '[data-slot="match-review-row"][data-item-id="row-1"]')
    expect(within(row1).getByRole('alert').textContent).toBe('Archived account')
    expect((screen.getByRole('checkbox', { name: 'Confirm Air France' }) as HTMLInputElement).checked).toBe(true)

    const row2 = queryRequired<HTMLLIElement>(container, '[data-slot="match-review-row"][data-item-id="row-2"]')
    expect(row2.getAttribute('data-corrected')).toBe('')
    expect(screen.getByRole('combobox', { name: 'Linear Inc.' }).textContent).toContain('Meals')
  })

  test('supports variant="plain" without raised surface and localizes controls in Italian', () => {
    const { container, rerender } = render(
      <MatchReview items={MATCH_ITEMS} targets={MATCH_TARGETS} onConfirm={() => {}} />,
    )

    const raisedRoot = queryRequired<HTMLElement>(container, '[data-slot="match-review"]')
    expect(raisedRoot.getAttribute('data-variant')).toBe('raised')
    expect(raisedRoot.classList.contains('bg-raised')).toBe(true)
    expect(raisedRoot.classList.contains('shadow-xs')).toBe(true)

    const expectedItalianPct = new Intl.NumberFormat('it-IT', { style: 'percent' }).format(0.94)
    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <MatchReview items={MATCH_ITEMS} targets={MATCH_TARGETS} variant="plain" onConfirm={() => {}} />
      </WordsProvider>,
    )

    const plainRoot = queryRequired<HTMLElement>(container, '[data-slot="match-review"]')
    expect(plainRoot.getAttribute('data-variant')).toBe('plain')
    expect(plainRoot.classList.contains('bg-raised')).toBe(false)
    expect(plainRoot.classList.contains('shadow-xs')).toBe(false)

    expect(screen.getByRole('region', { name: ITALIAN_WORDS.matchReview.defaultTitle })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe(ITALIAN_WORDS.matchReview.progress(0, 2))
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.matchReview.all })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.matchReview.needsReview })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.matchReview.confirmed })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.matchReview.markAllConfirmed })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.matchReview.confirmAll })).toBeTruthy()
    expect(screen.getByText(`${ITALIAN_WORDS.aiDocuments.confidence} · ${expectedItalianPct}`)).toBeTruthy()
  })
})

const CHECKLIST_ITEMS: readonly ChecklistItem[] = [
  { id: 'step-1', label: 'Back up database', detail: 'Snapshot production', meta: '~2m' },
  { id: 'step-2', label: 'Run schema migration', checked: true },
  { id: 'step-3', label: 'Warm cache', checked: false },
]

describe('ActionChecklist', () => {
  test('initializes from item.checked !== false, shows selectedCount, and updates onCheckedIdsChange on click', async () => {
    const onCheckedIdsChange = vi.fn<(ids: string[]) => void>()

    render(
      <ActionChecklist
        title="Deployment steps"
        items={CHECKLIST_ITEMS}
        onCheckedIdsChange={onCheckedIdsChange}
      />,
    )

    expect(screen.getByRole('region', { name: 'Deployment steps' })).toBeTruthy()
    expect(screen.getByText('2 of 3 selected')).toBeTruthy()

    const step1 = screen.getByRole('checkbox', { name: 'Back up database' }) as HTMLInputElement
    const step2 = screen.getByRole('checkbox', { name: 'Run schema migration' }) as HTMLInputElement
    const step3 = screen.getByRole('checkbox', { name: 'Warm cache' }) as HTMLInputElement
    expect(step1.checked).toBe(true)
    expect(step2.checked).toBe(true)
    expect(step3.checked).toBe(false)

    await clickControl(step3)
    expect(step3.checked).toBe(true)
    expect(screen.getByText('3 of 3 selected')).toBeTruthy()
    expect(onCheckedIdsChange).toHaveBeenLastCalledWith(['step-1', 'step-2', 'step-3'])

    await clickControl(step1)
    expect(step1.checked).toBe(false)
    expect(screen.getByText('2 of 3 selected')).toBeTruthy()
    expect(onCheckedIdsChange).toHaveBeenLastCalledWith(['step-2', 'step-3'])
  })

  test('keeps locked items disabled with visible lockedReason and preserves them in onConfirm', async () => {
    const onCheckedIdsChange = vi.fn<(ids: string[]) => void>()
    const onConfirm = vi.fn<(checkedIds: readonly string[], added: readonly string[]) => void>()
    const items: readonly ChecklistItem[] = [
      {
        id: 'audit',
        label: 'Write audit entry',
        checked: true,
        locked: true,
        lockedReason: 'Required by compliance policy',
      },
      { id: 'notify', label: 'Notify channel', checked: true },
    ]

    const { container } = render(
      <ActionChecklist
        title="Release checks"
        items={items}
        onCheckedIdsChange={onCheckedIdsChange}
        onConfirm={onConfirm}
      />,
    )

    const lockedCheckbox = screen.getByRole('checkbox', { name: 'Write audit entry' }) as HTMLInputElement
    expect(lockedCheckbox.disabled).toBe(true)
    expect(lockedCheckbox.checked).toBe(true)
    expect(screen.getByText('Required by compliance policy')).toBeTruthy()

    const lockedRow = queryRequired<HTMLLIElement>(container, '[data-slot="action-checklist-row"][data-locked]')
    const reasonEl = queryRequired<HTMLParagraphElement>(lockedRow, '[data-slot="action-checklist-locked-reason"]')
    expect(lockedCheckbox.getAttribute('aria-describedby')).toContain(reasonEl.id)

    await clickControl(lockedCheckbox.closest('label') ?? lockedCheckbox)
    expect(lockedCheckbox.checked).toBe(true)
    expect(lockedCheckbox.getAttribute('aria-checked')).toBe('true')
    expect(onCheckedIdsChange).not.toHaveBeenCalled()

    const notifyCheckbox = screen.getByRole('checkbox', { name: 'Notify channel' }) as HTMLInputElement
    await clickControl(notifyCheckbox)
    expect(onCheckedIdsChange).toHaveBeenCalledWith(['audit'])
    expect(screen.getByText('1 of 2 selected')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.actionChecklist.confirm }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith(['audit'], [])
  })

  test('supports allowAdd: ignores whitespace, appends checked items via Enter and Add button, clears input, and passes added labels to onConfirm', () => {
    const onCheckedIdsChange = vi.fn<(ids: string[]) => void>()
    const onConfirm = vi.fn<(checkedIds: readonly string[], added: readonly string[]) => void>()

    render(
      <ActionChecklist
        title="Launch plan"
        items={[{ id: 'step-1', label: 'Smoke test', checked: true }]}
        allowAdd
        onCheckedIdsChange={onCheckedIdsChange}
        onConfirm={onConfirm}
      />,
    )

    const input = screen.getByRole('textbox', { name: DEFAULT_WORDS.actionChecklist.addLabel }) as HTMLInputElement
    const addButton = screen.getByRole('button', { name: DEFAULT_WORDS.actionChecklist.addLabel }) as HTMLButtonElement
    expect(addButton.disabled).toBe(true)

    fireEvent.change(input, { target: { value: '   ' } })
    expect(addButton.disabled).toBe(true)
    fireEvent.click(addButton)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onCheckedIdsChange).not.toHaveBeenCalled()
    expect(screen.getByText('1 of 1 selected')).toBeTruthy()

    fireEvent.change(input, { target: { value: '  Verify rollback  ' } })
    expect(addButton.disabled).toBe(false)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(input.value).toBe('')
    expect(addButton.disabled).toBe(true)
    const firstAdded = screen.getByRole('checkbox', { name: 'Verify rollback' }) as HTMLInputElement
    expect(firstAdded.checked).toBe(true)
    expect(onCheckedIdsChange).toHaveBeenLastCalledWith(['step-1', 'added-1'])

    fireEvent.change(input, { target: { value: 'Tag release' } })
    fireEvent.click(addButton)
    expect(input.value).toBe('')
    const secondAdded = screen.getByRole('checkbox', { name: 'Tag release' }) as HTMLInputElement
    expect(secondAdded.checked).toBe(true)
    expect(screen.getByText('3 of 3 selected')).toBeTruthy()

    // User-added items can be removed to recover from typos and stay out of onConfirm.
    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.actionChecklist.removeItem('Verify rollback') }))
    expect(screen.queryByRole('checkbox', { name: 'Verify rollback' })).toBeNull()
    expect(screen.getByText('2 of 2 selected')).toBeTruthy()
    expect(onCheckedIdsChange).toHaveBeenLastCalledWith(['step-1', 'added-2'])

    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.actionChecklist.confirm }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith(['step-1', 'added-2'], ['Tag release'])
  })

  test('locks duplicate async onConfirm presses and shows inline error Note on { problem } or rejection while preserving checkmarks', async () => {
    const firstAttempt = deferred<void | AnswerResult>()
    const secondAttempt = deferred<void | AnswerResult>()
    let attempt = 0
    const onConfirm = vi.fn<(checkedIds: readonly string[], added: readonly string[]) => Promise<void | AnswerResult>>(() => {
      attempt += 1
      return attempt === 1 ? firstAttempt.promise : secondAttempt.promise
    })

    const { container } = render(
      <ActionChecklist
        title="Apply updates"
        items={[
          { id: 'step-1', label: 'Pause queue', checked: true },
          { id: 'step-2', label: 'Purge CDN', checked: false },
        ]}
        onConfirm={onConfirm}
      />,
    )

    const step2 = screen.getByRole('checkbox', { name: 'Purge CDN' }) as HTMLInputElement
    await clickControl(step2)
    expect(step2.checked).toBe(true)
    expect(screen.getByText('2 of 2 selected')).toBeTruthy()

    const confirmButton = screen.getByRole('button', { name: DEFAULT_WORDS.actionChecklist.confirm })
    fireEvent.click(confirmButton)
    fireEvent.click(confirmButton)

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(confirmButton.getAttribute('aria-busy')).toBe('true')
    expect(confirmButton.getAttribute('aria-disabled')).toBe('true')

    await act(async () => {
      firstAttempt.resolve({ problem: 'Approval window closed' })
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(confirmButton.getAttribute('aria-busy')).toBeNull()
      const note = queryRequired<HTMLDivElement>(container, '[data-slot="note"][data-tone="error"]')
      expect(note.getAttribute('role')).toBe('alert')
      expect(note.textContent).toContain('Approval window closed')
    })
    expect((screen.getByRole('checkbox', { name: 'Pause queue' }) as HTMLInputElement).checked).toBe(true)
    expect(step2.checked).toBe(true)

    // Retry and reject the promise: fallback localized failure message appears while checkmarks remain intact.
    fireEvent.click(confirmButton)
    expect(onConfirm).toHaveBeenCalledTimes(2)

    await act(async () => {
      secondAttempt.reject(new Error('Network down'))
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(confirmButton.getAttribute('aria-busy')).toBeNull()
      expect(screen.getByRole('alert').textContent).toContain(DEFAULT_WORDS.actionChecklist.failed)
    })
    expect((screen.getByRole('checkbox', { name: 'Pause queue' }) as HTMLInputElement).checked).toBe(true)
    expect(step2.checked).toBe(true)
  })

  test('supports variant="plain", omits solid primary buttons, and localizes labels in Italian', () => {
    const { container, rerender } = render(
      <ActionChecklist title="Plan" items={CHECKLIST_ITEMS} allowAdd onConfirm={() => {}} />,
    )

    const raisedRoot = queryRequired<HTMLElement>(container, '[data-slot="action-checklist"]')
    expect(raisedRoot.getAttribute('data-variant')).toBe('raised')
    expect(raisedRoot.classList.contains('bg-raised')).toBe(true)
    expect(raisedRoot.classList.contains('shadow-xs')).toBe(true)
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)

    rerender(
      <WordsProvider words={ITALIAN_WORDS}>
        <ActionChecklist title="Piano" items={CHECKLIST_ITEMS} allowAdd variant="plain" onConfirm={() => {}} />
      </WordsProvider>,
    )

    const plainRoot = queryRequired<HTMLElement>(container, '[data-slot="action-checklist"]')
    expect(plainRoot.getAttribute('data-variant')).toBe('plain')
    expect(plainRoot.classList.contains('bg-raised')).toBe(false)
    expect(plainRoot.classList.contains('shadow-xs')).toBe(false)
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)
    expect(screen.getByText(ITALIAN_WORDS.actionChecklist.selectedCount(2, 3))).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.actionChecklist.addLabel })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.actionChecklist.confirm })).toBeTruthy()
  })
})

describe('ArtifactCard', () => {
  test('renders title, kind label, optional version/meta/summary, and explicit localized status badges', () => {
    const statuses: readonly { readonly status: ArtifactStatus; readonly tone: string }[] = [
      { status: 'drafting', tone: 'info' },
      { status: 'ready', tone: 'success' },
      { status: 'updated', tone: 'spot' },
      { status: 'error', tone: 'danger' },
    ]

    for (const entry of statuses) {
      const { container, unmount } = render(
        <ArtifactCard
          title="Q4 Forecast"
          kind="table"
          version="v2"
          meta="48 rows"
          summary="Updated revenue assumptions by region."
          status={entry.status}
        />,
      )

      const card = screen.getByRole('article', { name: 'Q4 Forecast' })
      expect(card.getAttribute('data-kind')).toBe('table')
      expect(card.getAttribute('data-status')).toBe(entry.status)
      expect(screen.getByText(DEFAULT_WORDS.artifactCard.kinds.table)).toBeTruthy()
      expect(screen.getByText('v2')).toBeTruthy()
      expect(screen.getByText('48 rows')).toBeTruthy()
      expect(screen.getByText('Updated revenue assumptions by region.')).toBeTruthy()

      const badge = queryRequired<HTMLSpanElement>(container, '[data-slot="badge"]')
      expect(badge.getAttribute('data-tone')).toBe(entry.tone)
      expect(badge.textContent).toBe(DEFAULT_WORDS.artifactCard.statuses[entry.status])
      unmount()
    }

    render(
      <WordsProvider words={ITALIAN_WORDS}>
        <ArtifactCard title="Preventivo Q4" kind="table" status="drafting" />
      </WordsProvider>,
    )
    expect(screen.getByText(ITALIAN_WORDS.artifactCard.kinds.table)).toBeTruthy()
    expect(screen.getByText(ITALIAN_WORDS.artifactCard.statuses.drafting)).toBeTruthy()
  })

  test('disables Download while status="drafting" while keeping Open clickable', () => {
    const onOpen = vi.fn<() => void>()
    const onDownload = vi.fn<() => void>()

    render(
      <ArtifactCard
        title="Architecture spec"
        status="drafting"
        onOpen={onOpen}
        onDownload={onDownload}
      />,
    )

    const openButton = screen.getByRole('button', { name: DEFAULT_WORDS.artifactCard.open }) as HTMLButtonElement
    const downloadButton = screen.getByRole('button', { name: DEFAULT_WORDS.artifactCard.download }) as HTMLButtonElement
    expect(openButton.disabled).toBe(false)
    expect(downloadButton.disabled).toBe(true)

    fireEvent.click(downloadButton)
    expect(onDownload).not.toHaveBeenCalled()

    fireEvent.click(openButton)
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('triggers Open, locks async Download while pending, renders CopyButton for copyText, omits solid primary buttons, and supports variant="plain"', async () => {
    const originalClipboard = navigator.clipboard
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    try {
      const pendingDownload = deferred<void>()
      let calls = 0
      const onOpen = vi.fn<() => void>()
      const onDownload = vi.fn<() => Promise<void>>(() => {
        calls += 1
        return calls === 1 ? pendingDownload.promise : Promise.resolve()
      })

      const { container, rerender } = render(
        <ArtifactCard
          title="schema.sql"
          kind="code"
          status="ready"
          onOpen={onOpen}
          onDownload={onDownload}
          copyText="SELECT 1;"
        />,
      )

      const raisedCard = queryRequired<HTMLElement>(container, '[data-slot="artifact-card"]')
      expect(raisedCard.getAttribute('data-variant')).toBe('raised')
      expect(raisedCard.classList.contains('bg-raised')).toBe(true)
      expect(raisedCard.classList.contains('shadow-xs')).toBe(true)
      expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)

      fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.artifactCard.open }))
      expect(onOpen).toHaveBeenCalledTimes(1)

      const downloadButton = screen.getByRole('button', { name: DEFAULT_WORDS.artifactCard.download })
      fireEvent.click(downloadButton)
      fireEvent.click(downloadButton)
      expect(onDownload).toHaveBeenCalledTimes(1)
      expect(downloadButton.getAttribute('aria-busy')).toBe('true')
      expect(downloadButton.getAttribute('aria-disabled')).toBe('true')

      await act(async () => {
        pendingDownload.resolve()
        await pendingDownload.promise
      })
      await waitFor(() => {
        expect(downloadButton.getAttribute('aria-busy')).toBeNull()
      })

      fireEvent.click(downloadButton)
      expect(onDownload).toHaveBeenCalledTimes(2)
      await waitFor(() => {
        expect(downloadButton.getAttribute('aria-busy')).toBeNull()
      })

      const copyButton = screen.getByRole('button', { name: DEFAULT_WORDS.copy.copy })
      expect(copyButton.getAttribute('data-slot')).toBe('copy-button')
      fireEvent.click(copyButton)
      await waitFor(() => {
        expect(writeText).toHaveBeenCalledWith('SELECT 1;')
      })

      rerender(
        <ArtifactCard
          title="schema.sql"
          kind="code"
          status="ready"
          variant="plain"
          onOpen={onOpen}
          onDownload={onDownload}
          copyText="SELECT 1;"
        />,
      )
      const plainCard = queryRequired<HTMLElement>(container, '[data-slot="artifact-card"]')
      expect(plainCard.getAttribute('data-variant')).toBe('plain')
      expect(plainCard.classList.contains('bg-raised')).toBe(false)
      expect(plainCard.classList.contains('shadow-xs')).toBe(false)
      expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      })
    }
  })

  test('surfaces recoverable inline error Note when onDownload throws synchronously or rejects asynchronously', async () => {
    let mode: 'throw' | 'reject' | 'ok' = 'throw'
    const onDownload = vi.fn<() => void | Promise<void>>(() => {
      if (mode === 'throw') throw new Error('disk full')
      if (mode === 'reject') return Promise.reject(new Error('network'))
      return Promise.resolve()
    })

    render(<ArtifactCard title="export.csv" kind="table" status="ready" onDownload={onDownload} />)
    const downloadButton = screen.getByRole('button', { name: DEFAULT_WORDS.artifactCard.download })

    fireEvent.click(downloadButton)
    expect(screen.getByRole('alert').textContent).toContain(DEFAULT_WORDS.artifactCard.downloadFailed)

    mode = 'reject'
    fireEvent.click(downloadButton)
    await waitFor(() => {
      expect(downloadButton.getAttribute('aria-busy')).toBeNull()
      expect(screen.getByRole('alert').textContent).toContain(DEFAULT_WORDS.artifactCard.downloadFailed)
    })

    mode = 'ok'
    fireEvent.click(downloadButton)
    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull()
    })
  })
})

describe('ActionReceipt', () => {
  test('renders title, explicit status words, optional actor/timestamp/detail, and expandable facts via Disclosure', () => {
    const statuses: readonly ActionReceiptStatus[] = ['done', 'partial', 'failed', 'undone']
    for (const status of statuses) {
      const { unmount } = render(<ActionReceipt title="Archived 14 invoices" status={status} />)
      const receipt = screen.getByRole('article', { name: 'Archived 14 invoices' })
      expect(receipt.getAttribute('data-status')).toBe(status)
      expect(screen.getByText(DEFAULT_WORDS.actionReceipt.statuses[status])).toBeTruthy()
      unmount()
    }

    const timestamp = Date.UTC(2026, 4, 15, 14, 30)
    const expectedTime = new Intl.DateTimeFormat('en-US', { timeStyle: 'short' }).format(new Date(timestamp))

    const { container } = render(
      <WordsProvider locale="en-US">
        <ActionReceipt
          title="Moved 14 invoices to Q4 Archive"
          status="done"
          by="Billing bot"
          at={timestamp}
          detail="Skipped 0 locked PDFs"
          facts={[
            { name: 'Folder', value: 'Q4 Archive' },
            { name: 'Run ID', value: 'run_42', code: true },
          ]}
        />
      </WordsProvider>,
    )

    expect(screen.getByText('Billing bot')).toBeTruthy()
    expect(screen.getByText('Skipped 0 locked PDFs')).toBeTruthy()
    const timeEl = queryRequired<HTMLTimeElement>(container, 'time[data-slot="action-receipt-time"]')
    expect(timeEl.getAttribute('datetime')).toBe(new Date(timestamp).toISOString())
    expect(timeEl.textContent).toBe(expectedTime)

    const detailsToggle = screen.getByRole('button', { name: /Details/ })
    expect(detailsToggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText('Q4 Archive').closest('[hidden]')).not.toBeNull()

    fireEvent.click(detailsToggle)
    expect(detailsToggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Q4 Archive').closest('[hidden]')).toBeNull()
    expect(screen.getByText('run_42').closest('[hidden]')).toBeNull()

    cleanup()
    render(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <ActionReceipt
          title="14 fatture archiviate"
          status="partial"
          facts={[{ name: 'Cartella', value: 'Archivio Q4' }]}
          onOpen={() => {}}
          onUndo={() => {}}
        />
      </WordsProvider>,
    )
    expect(screen.getByText(ITALIAN_WORDS.actionReceipt.statuses.partial)).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.actionReceipt.open })).toBeTruthy()
    expect(screen.getByRole('button', { name: ITALIAN_WORDS.actionReceipt.undo })).toBeTruthy()
    expect(screen.getByRole('button', { name: new RegExp(ITALIAN_WORDS.actionReceipt.details) })).toBeTruthy()
  })

  test('locks async Undo while pending, keeps Open independent, surfaces error Note and re-enables Undo on failure, and omits Undo when undone', async () => {
    const firstUndo = deferred<void | AnswerResult>()
    const secondUndo = deferred<void | AnswerResult>()
    let undoCalls = 0
    const onUndo = vi.fn<() => Promise<void | AnswerResult>>(() => {
      undoCalls += 1
      return undoCalls === 1 ? firstUndo.promise : secondUndo.promise
    })
    const onOpen = vi.fn<() => void>()

    const { container, rerender } = render(
      <ActionReceipt
        title="Moved 14 invoices to Q4 Archive"
        status="done"
        onOpen={onOpen}
        onUndo={onUndo}
      />,
    )

    const undoButton = screen.getByRole('button', { name: DEFAULT_WORDS.actionReceipt.undo })
    const openButton = screen.getByRole('button', { name: DEFAULT_WORDS.actionReceipt.open })

    fireEvent.click(undoButton)
    fireEvent.click(undoButton)
    expect(onUndo).toHaveBeenCalledTimes(1)
    expect(undoButton.getAttribute('aria-busy')).toBe('true')
    expect(undoButton.getAttribute('aria-disabled')).toBe('true')

    // Open stays clickable independently while Undo is pending.
    fireEvent.click(openButton)
    expect(onOpen).toHaveBeenCalledTimes(1)

    await act(async () => {
      firstUndo.resolve({ problem: 'Archive is read-only' })
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(undoButton.getAttribute('aria-busy')).toBeNull()
      expect(undoButton.getAttribute('aria-disabled')).toBeNull()
      const note = queryRequired<HTMLDivElement>(container, '[data-slot="note"][data-tone="error"]')
      expect(note.getAttribute('role')).toBe('alert')
      expect(note.textContent).toContain('Archive is read-only')
    })

    // Retry and reject: fallback error Note appears and Undo re-enables.
    fireEvent.click(undoButton)
    expect(onUndo).toHaveBeenCalledTimes(2)

    await act(async () => {
      secondUndo.reject(new Error('Permission revoked'))
      await Promise.resolve()
    })

    await waitFor(() => {
      expect(undoButton.getAttribute('aria-busy')).toBeNull()
      expect(undoButton.getAttribute('aria-disabled')).toBeNull()
      expect(screen.getByRole('alert').textContent).toContain(DEFAULT_WORDS.actionReceipt.undoFailed)
    })

    // Focus Undo before status flips to undone: once Undo unmounts, focus lands on the card and status is announced.
    undoButton.focus()
    expect(document.activeElement).toBe(undoButton)

    rerender(
      <ActionReceipt
        title="Moved 14 invoices to Q4 Archive"
        status="undone"
        onOpen={onOpen}
        onUndo={onUndo}
      />,
    )
    expect(screen.queryByRole('button', { name: DEFAULT_WORDS.actionReceipt.undo })).toBeNull()
    expect(container.querySelector('[data-slot="action-receipt-undo"]')).toBeNull()
    const receiptCard = screen.getByRole('article', { name: 'Moved 14 invoices to Q4 Archive' })
    expect(document.activeElement).toBe(receiptCard)
    expect(screen.getByRole('status').textContent).toBe(
      DEFAULT_WORDS.actionReceipt.news('Moved 14 invoices to Q4 Archive', DEFAULT_WORDS.actionReceipt.statuses.undone),
    )
    fireEvent.click(screen.getByRole('button', { name: DEFAULT_WORDS.actionReceipt.open }))
    expect(onOpen).toHaveBeenCalledTimes(2)
  })

  test('renders zero solid primary buttons and applies quiet, raised and plain surface variants', () => {
    const { container, rerender } = render(
      <ActionReceipt title="Rotated webhook key" onOpen={() => {}} onUndo={() => {}} />,
    )

    const quietRoot = queryRequired<HTMLElement>(container, '[data-slot="action-receipt"]')
    expect(quietRoot.getAttribute('data-variant')).toBe('quiet')
    expect(quietRoot.classList.contains('bg-paper-2')).toBe(true)
    expect(quietRoot.classList.contains('bg-raised')).toBe(false)
    expect(quietRoot.classList.contains('shadow-xs')).toBe(false)
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)

    rerender(
      <ActionReceipt title="Rotated webhook key" variant="raised" onOpen={() => {}} onUndo={() => {}} />,
    )
    const raisedRoot = queryRequired<HTMLElement>(container, '[data-slot="action-receipt"]')
    expect(raisedRoot.getAttribute('data-variant')).toBe('raised')
    expect(raisedRoot.classList.contains('bg-raised')).toBe(true)
    expect(raisedRoot.classList.contains('shadow-xs')).toBe(true)
    expect(raisedRoot.classList.contains('bg-paper-2')).toBe(false)
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)

    rerender(
      <ActionReceipt title="Rotated webhook key" variant="plain" onOpen={() => {}} onUndo={() => {}} />,
    )
    const plainRoot = queryRequired<HTMLElement>(container, '[data-slot="action-receipt"]')
    expect(plainRoot.getAttribute('data-variant')).toBe('plain')
    expect(plainRoot.classList.contains('bg-paper-2')).toBe(false)
    expect(plainRoot.classList.contains('bg-raised')).toBe(false)
    expect(plainRoot.classList.contains('shadow-xs')).toBe(false)
    expect(container.querySelectorAll('button[data-variant="default"]')).toHaveLength(0)
  })
})

describe('ChangeSummary variant="plain"', () => {
  test('applies bg-raised and shadow-xs by default and omits them when variant="plain"', () => {
    const changes: readonly MetricChange[] = [
      { id: 'lat', label: 'P95 latency', change: 'Down 12% to 38 ms', tone: 'good' },
    ]

    const { container, rerender } = render(<ChangeSummary changes={changes} />)
    const raised = queryRequired<HTMLElement>(container, '[data-slot="change-summary"]')
    expect(raised.getAttribute('data-variant')).toBe('raised')
    expect(raised.classList.contains('bg-raised')).toBe(true)
    expect(raised.classList.contains('shadow-xs')).toBe(true)

    rerender(<ChangeSummary changes={changes} variant="plain" />)
    const plain = queryRequired<HTMLElement>(container, '[data-slot="change-summary"]')
    expect(plain.getAttribute('data-variant')).toBe('plain')
    expect(plain.classList.contains('bg-raised')).toBe(false)
    expect(plain.classList.contains('shadow-xs')).toBe(false)
    expect(screen.getByText('P95 latency')).toBeTruthy()
    expect(screen.getByText('Down 12% to 38 ms')).toBeTruthy()
  })
})
