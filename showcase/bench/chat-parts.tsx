// Isolated bench for what a `Chat` holds besides text: ordered `parts`, cards of the app (`cards`), and requests that
// wait, fail, get lost, expire, are renewed and are read again. `chat.tsx` is the bench of the thread and its field.
import * as React from 'react'
import {
  Chat,
  defineChatCard,
  pendingRequests,
  type ChatCardProps,
  type ChatCards,
  type ChatHandle,
  type ChatMessage,
  type ChatPart,
  type ChatPermission,
} from '../../src/assemblies'
import type { AnswerResult, MarkdownPlugin } from '../../src/components'
import { Button, Card, Cluster, Column, Input, Text } from '../../src/primitives'

type Quote = { title: string; total: string; broken?: boolean }

function QuoteCard({ data, writing }: ChatCardProps<Quote>) {
  const [note, setNote] = React.useState('')
  if (data.broken) throw new Error('quote-broken')
  return (
    <Card title={data.title} level={4}>
      <Column gap="sm">
        <Text>{`${data.total}${writing ? ' (writing)' : ''}`}</Text>
        <Input aria-label="Note on the quote" value={note} onChange={(event) => setNote(event.target.value)} />
      </Column>
    </Card>
  )
}

const LateCard = React.lazy(async () => {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { default: ({ data }: ChatCardProps<string>) => <Card title={data} level={4}>{Array.from({ length: 30 }, (_, i) => <Text key={i}>{`Line ${i + 1}`}</Text>)}</Card> }
})

const CARDS: ChatCards = {
  quote: defineChatCard<Quote>({ label: 'Quote', component: QuoteCard, copyText: (quote) => `${quote.title}: ${quote.total}` }),
  mute: defineChatCard<Quote>({
    label: 'Mute',
    component: QuoteCard,
    copyText: () => {
      throw new Error('no words')
    },
  }),
  late: defineChatCard<string>({ label: 'Late card', component: LateCard }),
}

function CountBlock({ code }: { code: string }) {
  const [count, setCount] = React.useState(0)
  return <Button size="sm" onClick={() => setCount((n) => n + 1)}>{`${code} ${count}`}</Button>
}
const PLUGINS: readonly MarkdownPlugin[] = [
  { languages: ['count'], render: ({ code }) => <CountBlock code={code} /> },
  { languages: ['boom'], render: ({ code }) => { if (code.includes('bad')) throw new Error('plugin-broken'); return <Text>{`Fine: ${code}`}</Text> } },
]
const FENCE = '```'
const slowly = () => new Promise<void>((resolve) => setTimeout(resolve, 400))

const text = (id: string, value: string): ChatPart => ({ type: 'text', id, text: value })
const quote = (id: string, data: Quote, card = 'quote', waiting = false): ChatPart => ({ type: 'card', id, card, data, waiting })
const permission = (id: string, title: string, more: Partial<ChatPermission> = {}): ChatPart => ({
  type: 'permission',
  id,
  title,
  items: [{ id: 'pay', label: 'Payment', facts: [{ name: 'Supplier', value: 'Northwind' }, { name: 'Amount', value: '€ 400' }] }],
  ...more,
})
const answer = (id: string, parts: ChatPart[], more: Partial<ChatMessage> = {}): ChatMessage => ({ id, from: 'assistant', text: '', parts, time: '10:42', ...more })
const filler = (from: number, count: number): ChatMessage[] =>
  Array.from({ length: count }, (_, i) => ({ id: `f${from + i}`, from: 'assistant', text: `Paragraph ${from + i}. The order is ready and the supplier has confirmed the dates of the delivery.` }))

const SCENES: Record<string, () => ChatMessage[]> = {
  parts: () => [
    { id: 'u1', from: 'user', text: '', parts: [text('t', 'Compare these'), quote('uq', { title: 'My draft', total: '€ 90' })] },
    { id: 'u2', from: 'user', text: '', parts: [quote('only', { title: 'Only a card', total: '€ 1' })] },
    answer('a1', [
      text('before', 'Here is the quote.'),
      quote('q1', { title: 'Quote 12', total: '€ 400' }),
      permission('p1', 'Pay the invoice'),
      quote('q2', { title: 'Hidden', total: '€ 0' }, 'mute'),
      text('after', 'I can **pay** it today.'),
    ]),
  ],
  broken: () => [answer('a1', [text('before', 'Before the card.'), quote('q1', { title: 'Quote 12', total: '€ 400', broken: true }, 'quote', true), { type: 'card', id: 'x', card: 'constructor', data: { secret: 'raw-data' } }, text('after', 'After the card.')])],
  expiring: () => [answer('a1', [permission('p1', 'Pay the invoice', { expiresAt: Date.now() + 5 * 60_000 })])],
  hold: () => [answer('a1', [permission('p1', 'Delete the archive', { holdToAllow: true, caution: { title: 'It cannot be undone' } })])],
  outcomes: () => [
    answer('a1', (['queued', 'running', 'done', 'partial', 'failed', 'unknown', 'expired', 'replaced', 'withdrawn'] as const).map((status) => permission(`p-${status}`, `Send ${status}`, { decision: { allowed: true, text: `Payment ${status}`, status, by: 'Ada', at: Date.UTC(2027, 0, 4, 9, 30) } }))),
    answer('a2', [permission('p-no', 'Send no', { decision: { allowed: false, text: 'Not sent' } })]),
  ],
  defects: () => [
    { id: 'm1', from: 'assistant', text: `Start.\n\n${FENCE}count\nPressed\n${FENCE}\n\n${FENCE}boom\nbad one\n${FENCE}\n\nEnd.` },
    { id: 'm2', from: 'assistant', text: '', trail: [{ id: 'gate', title: 'Publish', state: 'waiting', gate: true }], inquiries: [{ id: 'color', question: 'Which colour?', skippable: true }] },
  ],
  long: () => [
    ...filler(1, 4),
    answer('a1', [permission('p1', 'First request')]),
    ...filler(5, 14),
    answer('a2', [{ type: 'inquiry', id: 'i1', question: 'Second request?', options: [{ value: 'y', label: 'Yes' }, { value: 'n', label: 'No' }] }]),
    ...filler(19, 14),
    answer('a3', [{ type: 'trail', id: 'tr', steps: [{ id: 's1', title: 'Collect', state: 'done' }, { id: 's2', title: 'Third request', state: 'waiting', gate: true }, { id: 's3', title: 'Linked', state: 'waiting', gate: true, approvalId: 'p1' }] }]),
    ...filler(33, 14),
  ],
}

export default function ChatPartsBench() {
  const [messages, setMessages] = React.useState<readonly ChatMessage[]>(SCENES['parts']!)
  const [busy, setBusy] = React.useState(false)
  const [outcome, setOutcome] = React.useState<'accept' | 'refuse' | 'lose'>('accept')
  const [log, setLog] = React.useState<string[]>([])
  const chat = React.useRef<ChatHandle>(null)
  const say = (line: string) => setLog((before) => [...before, line])

  const change = (id: string, next: (part: ChatPart) => ChatPart) =>
    setMessages((all) => all.map((message) => (message.parts?.some((part) => part.id === id) ? { ...message, parts: message.parts.map((part) => (part.id === id ? next(part) : part)) } : message)))
  const settle = (id: string, decision: ChatPermission['decision']) => change(id, (part) => ({ ...part, decision }) as ChatPart)
  const send = async (id: string, allowed: boolean): Promise<AnswerResult> => {
    say(`${allowed ? 'allow' : 'deny'}:${id}`)
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (outcome === 'lose') throw new Error('network')
    if (outcome === 'refuse') return { problem: 'The bank is closed' }
    settle(id, { allowed, text: allowed ? 'Paid' : 'Not paid', status: allowed ? 'done' : undefined, by: 'Ada', at: Date.UTC(2027, 0, 4, 9, 30), followUp: { id: 'check', label: 'Check' } })
  }
  const add = (message: ChatMessage) => setMessages((all) => [...all, message])

  return (
    <Column gap="md">
      <Cluster gap="sm">
        {Object.keys(SCENES).map((name) => (
          <Button key={name} size="sm" onClick={() => { setMessages(SCENES[name]!()); setLog([]); setBusy(false) }}>{`Scene ${name}`}</Button>
        ))}
        {(['accept', 'refuse', 'lose'] as const).map((name) => (
          <Button key={name} size="sm" aria-pressed={outcome === name} onClick={() => setOutcome(name)}>{`Sends ${name}`}</Button>
        ))}
        <Button size="sm" aria-pressed={busy} onClick={() => setBusy((on) => !on)}>Busy</Button>
        <Button size="sm" onClick={() => change('q1', (part) => ({ ...part, data: { title: 'Quote 13', total: '€ 500' } }) as ChatPart)}>New data</Button>
        <Button size="sm" onClick={() => setMessages((all) => all.map((item) => (item.id === 'm1' ? { ...item, text: `${FENCE}js\nconst a = 1\n${FENCE}\n\n${item.text}` } : item)))}>Block before</Button>
        <Button size="sm" onClick={() => settle('p1', { allowed: true, text: 'Paid', status: 'unknown' })}>Settle elsewhere</Button>
        <Button size="sm" onClick={() => add(answer(`n${messages.length}`, [permission(`np${messages.length}`, 'New request')]))}>Add request</Button>
        <Button size="sm" onClick={() => add(answer(`n${messages.length}`, [permission(`x${messages.length}`, 'Two of these'), permission(`y${messages.length}`, 'And this')]))}>Add two requests</Button>
        <Button size="sm" onClick={() => add(answer(`n${messages.length}`, [permission(`t${messages.length}`, 'Tall request', { items: Array.from({ length: 24 }, (_, i) => ({ id: String(i), label: `Row ${i + 1}` })) })]))}>Add tall request</Button>
        <Button size="sm" onClick={() => add(answer(`n${messages.length}`, [{ type: 'card', id: 'late', card: 'late', data: 'Late', waiting: true }]))}>Add late card</Button>
        <Button size="sm" onClick={() => say(`reveal:${String(chat.current?.reveal('p1', { focus: true }))},${String(chat.current?.reveal('nowhere'))}`)}>Reveal first</Button>
      </Cluster>
      <Text data-testid="log">{log.join(' | ') || 'nothing yet'}</Text>
      <Text data-testid="pending">{pendingRequests(messages, { now: Date.now(), cards: CARDS }).map((request) => `${request.type}:${request.label}`).join(' | ') || 'none'}</Text>
      <div data-testid="chat-frame" style={{ height: 520 }} className="flex min-w-0 flex-col">
        <Chat
          ref={chat}
          messages={messages}
          busy={busy}
          cards={CARDS}
          onCardError={(error, where) => say(`error:${where.id}:${(error as Error).message}`)}
          onSend={(value) => add({ id: `u${messages.length}`, from: 'user', text: value })}
          onStop={() => setBusy(false)}
          onRetry={(message) => say(`retry:${message.id}`)}
          onVote={(message, vote) => say(`vote:${message.id}:${vote}`)}
          onAllowPermission={(_message, request) => send(request.id, true)}
          onDenyPermission={(_message, request) => send(request.id, false)}
          onRenewPermission={async (_message, request) => {
            say(`renew:${request.id}`)
            change(request.id, (part) => ({ ...part, expiresAt: Date.now() + 10 * 60_000 }) as ChatPart)
          }}
          onFollowUpPermission={(_message, request, id) => say(`follow:${request.id}:${id}`)}
          onAnswerInquiry={async (_message, inquiry, value) => {
            say(`answer:${inquiry.id}:${value.kind === "text" ? value.text : value.values.join()}`)
            await slowly()
          }}
          onSkipInquiry={(message, inquiry) => setMessages((all) => all.map((item) => (item.id === message.id ? { ...item, inquiries: [{ ...inquiry, decision: { answered: false, text: '' } }] } : item)))}
          plugins={PLUGINS}
          onApproveTrailStep={async (_message, step) => {
            say(`approve:${step.id}`)
            await slowly()
          }}
        />
      </div>
    </Column>
  )
}
