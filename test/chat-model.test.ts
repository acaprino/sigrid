// The same ordered data drives the DOM and the plain-text clipboard.
import { expect, test } from 'vitest'
import { copyOf, defineChatCard, partsOf, pendingRequests, type ChatPart } from '../src/assemblies/chat-model'
import type { ChatMessage } from '../src/assemblies/chat'

import { approvalTime, warningAt } from '../src/internal/approval-time'
import { fromSDK, fromAGUI, fromJSON } from '../docs/examples/chat-adapters'
import type { PermissionRequestProps } from '../src/components'
import type { ChatProps } from '../src/assemblies'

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

test('pending requests keep chronology, exclude expired items and count a linked permission once', () => {
  const messages: ChatMessage[] = [legacy, { id: 'm2', from: 'assistant', text: '', parts: [
    { type: 'trail', id: 't', steps: [{ id: 'gate', state: 'waiting', title: 'Send', approvalId: 'live' }] },
    { type: 'permission', id: 'past', title: 'Too late', expiresAt: 20 },
    { type: 'permission', id: 'live', title: 'Send?', expiresAt: 21 },
    { type: 'card', id: 'pick', card: 'offer', data: null, waiting: true },
  ] }]
  const cards = { offer: defineChatCard({ label: 'Choose', component: () => null }) }
  const pending = pendingRequests(messages, { now: 20, cards })
  expect(pending.map(r => r.id)).toEqual(['g', 'a', 'd', 'live', 'pick'])
  expect(pending[4]).toEqual({ id: 'pick', type: 'card', label: 'Choose', messageId: 'm2' })
  expect(pendingRequests(messages, { now: 21 }).some(r => r.id === 'live')).toBe(false)
})

test('deadlines wake on a minute, warning and expiry with at least twenty seconds to extend', () => {
  expect(warningAt(600_000, 0)).toBe(480_000)
  expect(warningAt(70_000, 0)).toBe(35_000)
  expect(warningAt(30_000, 0)).toBe(10_000)
  expect(warningAt(10_000, 0)).toBeUndefined()
  expect(approvalTime(70_000, 0, 35_000).next).toBe(10_000)
  expect(approvalTime(70_000, 10_000, 35_000).next).toBe(35_000)
  expect(approvalTime(70_000, 35_000, 35_000)).toMatchObject({ warn: true, next: 70_000 })
  expect(approvalTime(70_000, 70_000, 35_000)).toMatchObject({ warn: false, expired: true, next: Infinity })
})

test('legacy non-void handlers still type-check', () => {
  const request: PermissionRequestProps = { title: 'Send', onAllow: () => 1, onDeny: async () => new Response() }
  const chat: ChatProps = { messages: [], onSend: () => {}, onAllowPermission: async () => new Response(), onSkipInquiry: () => 1 }
  expect(request.onAllow && chat.onAllowPermission).toBeDefined()
})

const host: Parameters<typeof fromSDK>[1] = {
  quote: (id, revision) => ({ type: 'card', id, card: 'offer', data: { price: revision === 2 ? 140 : 120 } }),
  request: id => ({ id, title: 'Book Arno?', expiresAt: 123 }),
  booking: id => ({ type: 'card', id, card: 'booking', data: { room: 'Arno' } }),
  question: () => 'Arrival?',
}

test('AI SDK 7, AG-UI 1.0 and validated host JSON yield the same ordered turn', () => {
  const json = fromJSON({ parts: [
    { type: 'reasoning', id: '1', text: 'Read' },
    { type: 'text', id: '2', text: 'Today' },
    { type: 'card', id: 'a', card: 'offer', data: { price: 140 } },
    { type: 'permission', id: 'p', title: 'Book Arno?', expiresAt: 123, decision: { allowed: true, status: 'queued', text: 'Booking' } },
    { type: 'card', id: 'b', card: 'booking', data: { room: 'Arno' } },
    { type: 'inquiry', id: 'i', question: 'Arrival?' },
  ] })
  expect(fromSDK([
    { type: 'reasoning', text: 'Read' }, { type: 'text', text: 'Today' },
    { type: 'data-quote', id: 'a', data: { revision: 1 } }, { type: 'data-quote', id: 'a', data: { revision: 2 } },
    { type: 'dynamic-tool', toolCallId: 'b', state: 'approval-responded', approval: { id: 'p', approved: true } },
    { type: 'tool-ask', toolCallId: 'i' },
  ], host)).toEqual(json)
  expect(fromAGUI([
    { type: 'REASONING_MESSAGE_CONTENT', messageId: '1', delta: 'Read' },
    { type: 'TEXT_MESSAGE_CONTENT', messageId: '2', delta: 'To' },
    { type: 'TEXT_MESSAGE_CONTENT', messageId: '2', delta: 'day' },
    { type: 'ACTIVITY_SNAPSHOT', messageId: 'a', content: { revision: 1 } },
    { type: 'ACTIVITY_DELTA', messageId: 'a', patch: [{ op: 'replace', path: '/revision', value: 2 }] },
    { type: 'TOOL_CALL_START', toolCallId: 'b' },
    { type: 'RUN_FINISHED', interrupts: [
      { type: 'tool_call', id: 'p', toolCallId: 'b', decision: { allowed: true, status: 'queued', text: 'Booking' } },
      { type: 'input_required', id: 'i' },
    ] },
  ], host)).toEqual(json)
})
