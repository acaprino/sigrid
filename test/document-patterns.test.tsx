// @vitest-environment node
// Pure document model contracts (`searchPassages`, `applyDocumentEdits`, `diffText`, `redactText`).
// Interactive DocumentAssistant, DocumentSearch, RevisionReview, ExtractionReview, RedactionReview and PromptTemplate
// E2E coverage lives in `test/browser/components/document-review.spec.ts` and `test/browser/components/chat.spec.ts`.
import { expect, test } from 'vitest'
import { redactText } from '../src/components'
import { applyDocumentEdits, searchPassages } from '../src/assemblies'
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

test('pure document search, edit application, diff and PII redaction models preserve text integrity', () => {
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
})
