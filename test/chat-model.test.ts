// The pure side of `Chat`: the parts of a turn, what waits for the person, the words Copy takes, the time a request
// has left, and one turn built from three sources. What is drawn is in `test/browser/components/chat-parts.spec.ts`.
import { describe, expect, expectTypeOf, test } from 'vitest'
import { artCraftFileName, defineChatCard, partsOf, pendingRequests, type ChatMessage, type ChatPart, type ChatProps } from '../src/assemblies'
import { copyTextOf, hasApproval } from '../src/assemblies/chat-model'
import { timeLeft, warnAt } from '../src/internal/approval-time'
import type { AnswerHandler } from '../src/components'
import { fromAgUi, fromAiSdk, fromJson, type SdkPart } from './fixtures/chat-conversions'

const NOW = 1_000_000
const turn = (parts: ChatPart[], more: Partial<ChatMessage> = {}): ChatMessage => ({ id: 'a', from: 'assistant', text: '', parts, ...more })
const keys = (message: ChatMessage) => partsOf(message).map((part) => `${part.type}:${part.id}`)
const step = (id: string, state: 'waiting' | 'done' | 'running' | 'pending', more = {}) => ({ id, title: id, state, gate: true, ...more }) as const

describe('partsOf', () => {
  test('files in both directions and inline attachments use the same format detection without loading bytes', () => {
    const pdf = { name: 'Report', type: 'application/pdf', load: async () => { throw Error('unexpected load') } }
    expect(artCraftFileName(pdf)).toBe('Report.pdf')
    for (const ext of ['PDF', 'DOCX', 'xlsx', 'XLSM', 'pptx', 'pptm']) {
      const file = { name: 'A.' + ext }
      expect(artCraftFileName(file)).toEqual(file.name)
    }
    expect(artCraftFileName({ ...pdf, name: 'a.pdf.html' })).toBeUndefined()
    expect(keys({ id: '1', from: 'user', text: '', attachments: [pdf] })).toEqual(['attachment:file-0'])
    expect(keys(turn([{ type: 'attachment', id: 'bill', attachment: pdf }], { attachments: [pdf] }))).toEqual(['attachment:bill', 'attachment:file-0'])
  })
  test('reads the fields of before in the order they were always drawn', () => {
    const message: ChatMessage = {
      id: 'a', from: 'assistant', text: 'Hello', reasoning: 'Hm', reasoningSeconds: 3,
      thoughtSteps: [{ id: 't', label: 'Look' }] as unknown as ChatMessage['thoughtSteps'],
      trail: [step('s', 'done')],
      tools: [{ id: 'x', name: 'read' }],
      steers: [{ id: 'n', text: 'Shorter' }],
      permissions: [{ id: 'open', title: 'Open' }, { id: 'given', title: 'Given', decision: { allowed: true, text: 'Yes' } }],
      inquiries: [{ id: 'ask', question: 'Ask?' }, { id: 'told', question: 'Told?', decision: { answered: true, text: 'Blue' } }],
    }
    expect(keys(message)).toEqual([
      'reasoning:reasoning', 'steps:steps', 'trail:trail', 'tool:x', 'permission:given', 'inquiry:told', 'steer:n', 'text:text', 'permission:open', 'inquiry:ask',
    ])
  })
  test('with parts only the parts count, and an empty turn has none', () => {
    const parts: ChatPart[] = [{ type: 'text', id: '1', text: 'A' }]
    expect(partsOf(turn(parts, { reasoning: 'ignored', permissions: [{ id: 'p', title: 'ignored' }] }))).toBe(parts)
    expect(partsOf({ id: 'a', from: 'assistant', text: '' })).toEqual([])
    expect(partsOf({ id: 'u', from: 'user', text: '', reasoning: 'not of a user' })).toEqual([])
  })
})

describe('pendingRequests', () => {
  const cards = { quote: defineChatCard<string>({ label: 'Quote', component: () => null }) }
  test('lists what waits from the oldest, without what expired, was answered or does not wait', () => {
    const messages = [
      turn([
        { type: 'permission', id: 'p1', title: 'Pay', expiresAt: NOW + 1 },
        { type: 'permission', id: 'p2', title: 'Late', expiresAt: NOW },
        { type: 'permission', id: 'p3', title: 'Done', decision: { allowed: false, text: '' } },
      ]),
      turn([
        { type: 'card', id: 'c1', card: 'quote', data: '', waiting: true },
        { type: 'card', id: 'c2', card: 'quote', data: '' },
        { type: 'card', id: 'c3', card: 'toString', data: '', waiting: true },
      ], { id: 'b' }),
      { id: 'c', from: 'assistant', text: 'x', inquiries: [{ id: 'i', question: 'Which?' }] } satisfies ChatMessage,
    ]
    expect(pendingRequests(messages, { now: NOW, cards })).toEqual([
      { id: 'p1', messageId: 'a', type: 'permission', label: 'Pay', expiresAt: NOW + 1 },
      { id: 'c1', messageId: 'b', type: 'card', label: 'Quote' },
      { id: 'c3', messageId: 'b', type: 'card', label: 'toString' },
      { id: 'i', messageId: 'c', type: 'inquiry', label: 'Which?' },
    ])
    expect(pendingRequests([], { now: NOW })).toEqual([])
  })
  test('a step that points to a permission of the conversation is not counted twice', () => {
    const trail = (approvalId?: string): ChatPart => ({ type: 'trail', id: 't', steps: [step('s', 'waiting', { approvalId }), step('later', 'pending')] })
    const permission: ChatPart = { type: 'permission', id: 'p', title: 'Pay' }
    const ids = (messages: ChatMessage[]) => pendingRequests(messages, { now: NOW }).map((request) => request.id)
    // The permission may stand in a later message.
    expect(ids([turn([trail('p')]), turn([permission], { id: 'b' })])).toEqual(['p'])
    expect(ids([turn([trail('gone')])])).toEqual(['s'])
    expect(ids([turn([trail()])])).toEqual(['s'])
  })
})

describe('copy and trying again', () => {
  const cards = {
    quote: defineChatCard<{ total: number }>({ label: 'Quote', component: () => null, copyText: ({ total }) => `Total ${total}` }),
    bad: defineChatCard<null>({ label: 'Bad', component: () => null, copyText: () => { throw new Error('no') } }),
    silent: defineChatCard<null>({ label: 'Silent', component: () => null }),
  }
  const parts: ChatPart[] = [
    { type: 'text', id: '1', text: 'Before' },
    { type: 'card', id: 'q', card: 'quote', data: { total: 4 } },
    { type: 'card', id: 'b', card: 'bad', data: null },
    { type: 'card', id: 's', card: 'silent', data: { secret: 1 } },
    { type: 'card', id: 'n', card: 'nowhere', data: { secret: 1 } },
    { type: 'permission', id: 'p', title: 'Pay' },
    { type: 'text', id: '2', text: 'After\n' },
  ]
  test('Copy takes the texts and what a card says of itself, never its data', () => {
    expect(copyTextOf(turn(parts), cards)).toBe('Before\n\nTotal 4\n\nAfter')
    expect(copyTextOf(turn(parts, { text: 'All of it' }), cards)).toBe('All of it')
    expect(copyTextOf({ id: 'a', from: 'assistant', text: 'Old' }, undefined)).toBe('Old')
  })
  test('an answer with something approved in it is not asked again', () => {
    expect(hasApproval(turn(parts))).toBe(false)
    expect(hasApproval(turn([{ type: 'permission', id: 'p', title: 'Pay', decision: { allowed: false, text: '' } }]))).toBe(false)
    expect(hasApproval(turn([{ type: 'permission', id: 'p', title: 'Pay', decision: { allowed: true, text: '' } }]))).toBe(true)
    expect(hasApproval(turn([{ type: 'trail', id: 't', steps: [step('s', 'running')] }]))).toBe(true)
    expect(hasApproval(turn([{ type: 'trail', id: 't', steps: [step('s', 'done', { gate: false })] }]))).toBe(false)
  })
})

describe('the time left', () => {
  const MIN = 60_000
  test('changes unit and says when it is next untrue', () => {
    expect(timeLeft(0)).toEqual({ left: null, changesIn: 0 })
    expect(timeLeft(MIN)).toEqual({ left: null, changesIn: MIN })
    expect(timeLeft(MIN + 1)).toEqual({ left: { count: 2, unit: 'minute' }, changesIn: 1 })
    expect(timeLeft(12 * MIN)).toEqual({ left: { count: 12, unit: 'minute' }, changesIn: MIN })
    expect(timeLeft(5 * 60 * MIN).left).toEqual({ count: 5, unit: 'hour' })
    expect(timeLeft(3 * 24 * 60 * MIN).left).toEqual({ count: 3, unit: 'day' })
  })
  test('always moves on: waiting `changesIn` gives another text', () => {
    for (let ms = 1; ms < 9 * 24 * 60 * MIN; ms = Math.ceil(ms * 1.37) + 1) {
      const { left, changesIn } = timeLeft(ms)
      expect(changesIn, String(ms)).toBeGreaterThan(0)
      if (left) expect(timeLeft(ms - changesIn).left, String(ms)).not.toEqual(left)
    }
  })
  test('warns two minutes before, halfway when there is less, and never under twenty seconds', () => {
    expect(warnAt(10 * MIN, 0)).toBe(8 * MIN)
    expect(warnAt(2 * MIN, 0)).toBe(MIN)
    expect(warnAt(30_000, 0)).toBe(10_000)
  })
})

describe('one turn from three sources', () => {
  const quote = { supplier: 'Northwind', amount: 400 }
  const sdk = (state: Extract<SdkPart, { type: 'tool-pay' }>['state'], more = {}): SdkPart[] => [
    { type: 'text', text: 'Shall I pay it?' },
    { type: 'tool-pay', toolCallId: 'call-1', state, input: quote, approval: { id: 'ask-1' }, ...more },
  ]
  const json = fromJson([{ kind: 'text', text: 'Shall I pay it?' }, { kind: 'pay', id: 'call-1', quote, approval: 'ask-1' }])
  test('AI SDK, AG-UI and plain JSON give the same parts', () => {
    expect(json.map((part) => `${part.type}:${part.id}`)).toEqual(['text:text-0', 'permission:ask-1', 'card:call-1'])
    expect(fromAiSdk(sdk('approval-requested'))).toEqual(json)
    expect(
      fromAgUi(
        { id: 'm', role: 'assistant', content: 'Shall I pay it?', toolCalls: [{ id: 'call-1', type: 'function', function: { name: 'pay', arguments: JSON.stringify(quote) } }] },
        [{ id: 'ask-1', reason: 'tool_call', toolCallId: 'call-1' }],
      ),
    ).toEqual(json)
  })
  test('a state that moves on keeps the ids and changes the decision', () => {
    const decisionOf = (parts: ChatPart[]) => parts.flatMap((part) => (part.type === 'permission' ? [part.decision] : []))[0]
    const yes = { approval: { id: 'ask-1', approved: true } }
    expect(decisionOf(fromAiSdk(sdk('approval-responded', yes)))).toMatchObject({ allowed: true, status: 'queued' })
    expect(decisionOf(fromAiSdk(sdk('output-available', { ...yes, preliminary: true })))).toMatchObject({ status: 'running' })
    expect(decisionOf(fromAiSdk(sdk('output-available', yes)))).toMatchObject({ status: 'done' })
    expect(decisionOf(fromAiSdk(sdk('output-error', { ...yes, errorText: 'Closed' })))).toMatchObject({ status: 'failed', detail: 'Closed' })
    expect(decisionOf(fromAiSdk(sdk('output-denied', { approval: { id: 'ask-1', approved: false, reason: 'No' } })))).toEqual({ allowed: false, text: 'No' })
    expect(fromAiSdk(sdk('output-available', yes)).map((part) => part.id)).toEqual(json.map((part) => part.id))
    expect(fromAiSdk(sdk('input-streaming', { input: { supplier: 'No' } }))).toHaveLength(1)
  })
})

test('an answer may be a plain function, an async one or one that returns something else', () => {
  type Send = AnswerHandler<[id: string]>
  expectTypeOf<(id: string) => void>().toExtend<Send>()
  expectTypeOf<(id: string) => number>().toExtend<Send>()
  expectTypeOf<(id: string) => Promise<void>>().toExtend<Send>()
  expectTypeOf<(id: string) => Promise<Response>>().toExtend<Send>()
  expectTypeOf<(id: string) => Promise<{ problem: string }>>().toExtend<Send>()
  expectTypeOf<(message: ChatMessage) => void>().toExtend<NonNullable<ChatProps['onAllowPermission']>>()
})
