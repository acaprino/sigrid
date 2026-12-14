// Regression coverage for source selection, late answers and the integrity of text prepared for sharing.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src'
import { CitedAnswer, DocumentSearch, RedactionPreview, redactText, type AnswerPart } from '../src/components'
import { applyDocumentEdits, DocumentAssistant, ExtractionReview, RevisionReview, searchPassages, PromptTemplate, type DocumentQuestion } from '../src/assemblies'
import { diffText } from '../src/internal/document-edits'

const sources = [
  { id: 'a', title: 'Print', text: 'Il caffè costa €4.' },
  { id: 'b', title: 'Food', text: 'Lunch for two.' },
]
const original = '📚 Print by 14 May'
const edits = [
  { id: 'date', start: original.indexOf('14'), before: '14', after: '16' },
  { id: 'period', start: original.length, before: '', after: '.' },
]

function checkDocumentModels() {
  expect(searchPassages('CAFFE', sources)).toEqual([{ text: sources[0]!.text, cite: ['a'] }])
  expect(searchPassages('☁️', sources)).toEqual([])
  expect(searchPassages('print lunch two', sources, 1)[0]?.cite).toEqual(['b'])
  expect(applyDocumentEdits(original, [...edits].reverse(), { date: 'accepted', period: 'accepted' })).toBe('📚 Print by 16 May.')
  expect(applyDocumentEdits(original, edits, { period: 'accepted', date: 'rejected' })).toBe(original + '.')
  expect(applyDocumentEdits(original.replace('14', '17'), edits, {})).toBeNull()
  for (const edit of [
    { ...edits[1]!, start: 1 }, { ...edits[1]!, start: -1 }, { ...edits[1]!, start: NaN },
    { ...edits[1]!, start: original.indexOf('14') + 1 }, { ...edits[1]!, id: 'date' },
  ]) expect(applyDocumentEdits(original, [edits[0]!, edit], {})).toBeNull()
  for (const [before, after] of [
    ['one  two\nthree 📚', 'one two\nfour 📖'], ['abc', ''], ['', 'a\nb'], ['a '.repeat(1000), 'b '.repeat(1000)],
  ] as const) {
    const diff = diffText(before, after)
    expect(diff.filter(s => s.kind !== 'added').map(s => s.text).join('')).toBe(before)
    expect(diff.filter(s => s.kind !== 'removed').map(s => s.text).join('')).toBe(after)
  }
  expect(redactText('a+b@example.org a+b@example.org +39 123 456 7890 [MASK_1]')).toEqual({
    count: 3, text: '[MASK_2] [MASK_2] [MASK_3] [MASK_1]',
  })
  expect(redactText('Ada@example.org ababa', { terms: ['Ada', 'aba', ''] }).text).toBe('[MASK_1] [MASK_2]')
  expect(redactText('a@example.org', { email: false }).count).toBe(0)
  expect(redactText('+39 06 1234 5678. 14 maggio, ore 9.').text).toBe('[MASK_1]. 14 maggio, ore 9.')
  expect(redactText("d'anna@example.org +39.06.1234.5678. 25/05/2027").text).toBe('[MASK_1] [MASK_2]. 25/05/2027')
}

test('document edits, verification and clipboard feedback follow the current text', async ({ onTestFinished }) => {
  checkDocumentModels()
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  let finishWrite!: () => void
  const writeText = vi.fn().mockImplementationOnce(() => new Promise<void>(resolve => { finishWrite = resolve }))
    .mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  onTestFinished(() => {
    if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor)
    else Reflect.deleteProperty(navigator, 'clipboard')
  })
  const use = vi.fn()
  const { rerender, unmount } = render(<PromptTemplate template="{{who}} and {{who}}" onUse={use} />)
  const insert = screen.getByRole('button', { name: 'Use prompt' }) as HTMLButtonElement
  expect(insert.disabled).toBe(true)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '$& {{who}}' } })
  fireEvent.click(insert)
  expect(use).toHaveBeenCalledWith('$& {{who}} and $& {{who}}')

  const clipboard = () => screen.getByRole('button', { name: 'Copy' })
  fireEvent.click(clipboard())
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'New' } })
  await act(async () => finishWrite())
  expect(clipboard().getAttribute('data-state')).toBe('idle')

  const match = vi.fn()
  rerender(<DocumentSearch text="€[A] 👋[a]" onMatch={match} />)
  const field = screen.getByRole('searchbox')
  fireEvent.change(field, { target: { value: '[a]' } })
  expect(match).toHaveBeenLastCalledWith({ start: 1, end: 4 })
  fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
  expect(match).toHaveBeenLastCalledWith({ start: 7, end: 10 })

  const change = vi.fn()
  rerender(<RevisionReview original={original} edits={edits} onChange={change} />)
  await act(async () => { fireEvent.click(clipboard()) })
  expect(writeText).toHaveBeenLastCalledWith(original)
  expect(clipboard().getAttribute('data-state')).toBe('copied')
  fireEvent.click(screen.getAllByRole('button', { name: 'Accept' })[0]!)
  expect(clipboard().getAttribute('data-state')).toBe('idle')
  rerender(<RevisionReview original={original} edits={edits.map(edit => ({ ...edit }))} onChange={change} />)
  expect(change).toHaveBeenLastCalledWith('📚 Print by 16 May', { date: 'accepted' })
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(change).toHaveBeenLastCalledWith(original, { date: 'pending' })
  fireEvent.click(screen.getAllByRole('button', { name: 'Reject' })[0]!)
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo' }))
  rerender(<RevisionReview original={original} edits={edits} revision="updated" />)
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  rerender(<RevisionReview original="Changed" edits={edits} />)
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()

  rerender(<ExtractionReview fields={[{ id: 'cost', label: 'Cost', value: '45' }]} />)
  const copy = () => screen.getByRole('button', { name: 'JSON' }) as HTMLButtonElement
  expect(copy().disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Verify Cost' }))
  await waitFor(() => expect(copy().disabled).toBe(false))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '46' } })
  expect(copy().disabled).toBe(true)
  rerender(<RedactionPreview text="Send to dana@example.org" />)
  expect(document.body.innerHTML).not.toContain('dana@example.org')
  expect(screen.getByText('Send to [MASK_1]')).toBeTruthy()

  unmount()
})

test('only selected sources reach the provider and only current answers can be restored', async () => {
  let late!: (parts: AnswerPart[]) => void
  const onAsk = vi.fn<(request: DocumentQuestion) => Promise<AnswerPart[]>>()
    .mockImplementationOnce(() => new Promise(resolve => { late = resolve }))
    .mockRejectedValueOnce(new Error('private error'))
    .mockResolvedValue([{ text: 'Current', cite: ['a', 'a', 'b'] }])
  const { rerender, unmount } = render(<DocumentAssistant sources={sources} onAsk={onAsk} defaultQuestion="Cost?" />)
  const ask = () => screen.getByRole('button', { name: 'Ask' }) as HTMLButtonElement
  expect(ask().disabled).toBe(true)
  fireEvent.click(screen.getAllByRole('checkbox')[0]!)
  await waitFor(() => expect(ask().disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
  const first = onAsk.mock.calls[0]![0]
  expect(first.sources).toEqual([sources[0]])
  fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
  expect(first.signal.aborted).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Could not retrieve an answer')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('Current')
  await act(async () => late([{ text: 'Late answer' }]))
  expect(screen.queryByText('Late answer')).toBeNull()
  expect(screen.getByText('[Source unavailable]')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /Citation/ })).toHaveLength(1)
  const more = [...sources, { id: 'notes', title: 'Private', text: 'Private budget' }]
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Next draft' } })
  rerender(<DocumentAssistant sources={more} onAsk={onAsk} />)
  expect(screen.getByText('Current')).toBeTruthy()
  expect(screen.getAllByRole('checkbox').map(item => item.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false'])
  expect(screen.getByDisplayValue('Next draft')).toBeTruthy()
  rerender(<DocumentAssistant sources={[{ ...sources[0]!, text: 'New edition' }]} onAsk={onAsk} />)
  expect(screen.queryByText('Current')).toBeNull()
  onAsk.mockImplementationOnce(() => new Promise(resolve => { late = resolve }))
  fireEvent.click(ask())
  const pending = onAsk.mock.calls.at(-1)![0]
  rerender(<DocumentAssistant sources={[]} onAsk={onAsk} />)
  expect(pending.signal.aborted).toBe(true)
  rerender(<DocumentAssistant sources={sources} onAsk={onAsk} />)
  await act(async () => late([{ text: 'Obsolete' }]))
  expect(screen.queryByText('Obsolete')).toBeNull()
  expect(ask().disabled).toBe(true)
  const onResultChange = vi.fn()
  const saved = { question: 'Cost?', sources, parts: [{ text: 'Current', cite: ['a'] }] }
  rerender(<DocumentAssistant sources={sources} selectedIds={['a', 'b']} result={saved} onResultChange={onResultChange} />)
  expect(screen.getByText('Current')).toBeTruthy()
  rerender(<DocumentAssistant sources={sources} selectedIds={['b']} result={saved} onResultChange={onResultChange} />)
  expect(onResultChange).toHaveBeenCalledWith(null)
  expect(screen.queryByText('Current')).toBeNull()
  rerender(<DocumentAssistant sources={[sources[0]!, sources[0]!]} onAsk={onAsk} />)
  expect(screen.getByRole('alert').textContent).toContain('unique identifier')
  expect(screen.queryByRole('button', { name: 'Ask' })).toBeNull()
  rerender(<WordsProvider words={ITALIAN_WORDS}><CitedAnswer parts={[{ text: 'Testo', cite: ['a'] }]} sources={[sources[0]!, sources[0]!]} /></WordsProvider>)
  expect(within(document.body).getByText('[Fonte non disponibile]')).toBeTruthy()
  unmount()
})
