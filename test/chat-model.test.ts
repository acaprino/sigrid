// The same ordered data drives the DOM and the plain-text clipboard.
import { expect, test } from 'vitest'
import { copyOf, defineChatCard, partsOf, type ChatPart } from '../src/assemblies/chat-model'
import type { ChatMessage } from '../src/assemblies/chat'

const legacy: ChatMessage = {
  id: 'm', from: 'assistant', text: 'Ready', reasoning: 'Reading',
  thoughtSteps: [{ id: 's', label: 'Read' }], trail: [{ id: 'g', title: 'Send', state: 'waiting' }],
  tools: [{ id: 'a', name: 'Search' }], steers: [{ id: 'b', text: 'Soon' }],
  permissions: [{ id: 'a', title: 'Send?' }, { id: 'c', title: 'Read?', decision: { allowed: true, text: 'Yes' } }],
  inquiries: [{ id: 'd', question: 'Where?' }, { id: 'e', question: 'When?', decision: { answered: true, text: 'Now' } }],
}

test('published turns retain the original order and explicit parts always win', () => {
  expect(partsOf(legacy).map(p => [p.type, p.id])).toEqual([
    ['reasoning', 'reasoning'], ['steps', 'steps'], ['trail', 'trail'], ['tool', 'a'],
    ['permission', 'c'], ['inquiry', 'e'], ['steer', 'b'], ['text', 'text'], ['permission', 'a'], ['inquiry', 'd'],
  ])
  const parts: ChatPart[] = []
  expect(partsOf({ ...legacy, parts })).toBe(parts)
  expect(partsOf({ ...legacy, from: 'user' })).toEqual([{ type: 'text', id: 'text', text: 'Ready' }])
})

test('only app summaries and visible prose contribute to Copy', () => {
  const cards = {
    total: defineChatCard<number>({ label: 'Total', component: () => null, copyText: n => n.toFixed(2) }),
    faulty: defineChatCard({ label: 'Oops', component: () => null, copyText() { throw Error() } }),
  }
  const parts: ChatPart[] = [
    { type: 'text', id: '1', text: 'Cost' },
    { type: 'card', id: '2', card: 'total', data: 4 },
    { type: 'card', id: '3', card: 'faulty', data: 'secret' },
    { type: 'card', id: '4', card: 'constructor', data: 'secret' },
    { type: 'text', id: '5', text: 'Today' },
  ]
  expect(copyOf({ ...legacy, parts }, cards)).toBe('Ready')
  expect(copyOf({ ...legacy, parts, text: '' }, cards)).toBe('Cost\n\n4.00\n\nToday')
})
