// Live demos for @acaprino/sigrid/assemblies.
import * as React from 'react'
import { WordsProvider } from '../../src/index'
import {
  Button, Card, Cluster, Column, Heading, Input, RadioGroup, RadioGroupItem, Text, Thumbnail, ToggleGroup, ToggleGroupItem,
} from '../../src/primitives'
import {
  ActionReceipt, ArtifactCard, ComparisonList, DescriptionList, Empty, formatInquiryAnswer, FormField, SnapshotCard, Toasts, ToolCall,
  type ActionReceiptStatus, type InquiryAnswer, type ToastItem,
} from '../../src/components'
import { diagramPlugin } from '../../src/graph'
import {
  AgentSteering, AttachmentsSection, AttachmentViewer, AuthForm, Chat, ContactForm, defineChatCard, SwipeDeck, type AttachmentView,
  type AuthMode, type ChatCardProps, type ChatCards, type ChatInquiry, type ChatMessage, type ChatPart, type ChatPermission, type ResponseSteer, type SteeringNote, type SteeringStep, type SwipeDeckLayout, Wizard,
} from '../../src/assemblies'
import { Cell, Row, Section, See } from '../parts'
import { isOpenDemo } from '../look-state'
import { ATTACHMENTS, PICTURES, PIXEL } from './shared'
import { SETUP_STEPS } from './components'

import { ChatDocumentsDemo } from './chat-documents'

const FIRST_TURNS: ChatMessage[] = [
  { id: 'm1', from: 'user', text: 'Audit open Q4 invoices and prepare a collection plan.' },
  {
    id: 'm2',
    from: 'assistant',
    time: '10:42',
    reasoningSeconds: 3,
    thoughtSteps: [
      { id: 'c1', label: 'Query unpaid Q4 invoices', meta: '1.1 s', sources: ['paid: false', 'quarter: Q4'] },
      { id: 'c2', label: 'Cross-check Friday bank feed', meta: '1.9 s', detail: 'Matched 14 settlements; **#104** (€4,800) and **#107** (€1,950) remain open.' },
    ],
    tools: [{ id: 't1', name: 'Search invoices', summary: '2 open', input: '{ "paid": false }', output: '[{ "number": 104, "client": "Acme" }, { "number": 107, "client": "Globex" }]' }],
    text: 'Two invoices are still open:\n\n- **#104** · Acme (€4,800, due Friday)\n- **#107** · Globex (€1,950, due next week)',
    inquiries: [
      {
        id: 'inq-tone',
        question: 'How should I word the Acme reminder?',
        placeholder: 'Mention PO-884',
        suggestions: ['Warm follow-up', 'Firm notice', 'Offer a split invoice'],
        skippable: true,
        changeable: true,
      },
    ],
  },
]

const RESUMED_PREFIX = '\n\nResumed with '
function stripResumedTail(text: string): string {
  if (text.startsWith('Resumed with ')) return ''
  const idx = text.indexOf(RESUMED_PREFIX)
  return idx >= 0 ? text.slice(0, idx) : text
}
function WholeChat({ animated }: { animated?: boolean | undefined }) {
  const [messages, setMessages] = React.useState<ChatMessage[]>(FIRST_TURNS)
  const [busy, setBusy] = React.useState(false)
  const [steerChips, setSteerChips] = React.useState<ResponseSteer[]>([])
  const [resetCount, setResetCount] = React.useState(0)
  const [showPlan, setShowPlan] = React.useState(false)
  const activeIdRef = React.useRef<string | null>(null)
  const appliedSteersRef = React.useRef<string[]>([])
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  React.useEffect(() => clearTimers, [])

  const patchMessage = (id: string, updater: (msg: ChatMessage) => ChatMessage) => {
    setMessages((all) => all.map((m) => (m.id === id ? updater(m) : m)))
  }

  const streamBlocks = React.useCallback((messageId: string, baseText: string, blocks: readonly string[]) => {
    clearTimers()
    activeIdRef.current = messageId
    setBusy(true)
    const stepMs = 110
    timers.current = blocks.map((_, index) =>
      setTimeout(() => {
        const joined = blocks.slice(0, index + 1).join('\n\n')
        const full = baseText ? `${baseText}\n\n${joined}` : joined
        const isLast = index === blocks.length - 1
        patchMessage(messageId, (m) => ({
          ...m,
          text: full,
          ...(isLast ? { time: 'now' } : {}),
        }))
        if (isLast) {
          activeIdRef.current = null
          setSteerChips((prev) => prev.filter((chip) => chip.kind === 'queued'))
          setBusy(false)
        }
      }, (index + 1) * stepMs),
    )
  }, [])

  const runTurn = React.useCallback((after: ChatMessage[], prompt: string) => {
    clearTimers()
    const id = `a-${Date.now()}`
    activeIdRef.current = id
    setSteerChips((prev) => prev.filter((chip) => chip.kind === 'queued'))
    appliedSteersRef.current = []
    const lower = prompt.toLowerCase()
    const wantsTextInquiry = lower.includes('question') || lower.includes('inquire') || lower.includes('globex')
    const wantsChoice = lower.includes('rollout') || lower.includes('choice') || lower.includes('safeguard')
    const wantsPermission = lower.includes('send') || lower.includes('104') || lower.includes('email')

    const initialSteps = [
      { id: 's1', label: 'Parse request & constraints', status: 'running' as const },
      { id: 's2', label: wantsChoice ? 'Gather rollout options' : wantsPermission ? 'Verify recipient & mail scope' : wantsTextInquiry ? 'Check missing Globex context' : 'Synthesize context', status: 'todo' as const },
      { id: 's3', label: 'Prepare response or human check', status: 'todo' as const },
    ]

    setMessages([
      ...after,
      {
        id,
        from: 'assistant',
        text: '',
        thoughtSteps: initialSteps,
      },
    ])
    setBusy(true)

    timers.current = [
      setTimeout(() => {
        patchMessage(id, (m) => ({
          ...m,
          thoughtSteps: (m.thoughtSteps ?? []).map((s, idx) =>
            idx === 0 ? { ...s, status: 'done', meta: '0.6 s', sources: ['workspace-context'] } : idx === 1 ? { ...s, status: 'running' } : s,
          ),
          tools: [{ id: `tool-${id}`, name: wantsPermission ? 'Lookup contact' : 'Read workspace notes', status: 'running', summary: prompt.slice(0, 32) }],
        }))
      }, 550),
      setTimeout(() => {
        patchMessage(id, (m) => ({
          ...m,
          reasoningSeconds: 1,
          thoughtSteps: (m.thoughtSteps ?? []).map((s, idx) =>
            idx <= 1 ? { ...s, status: 'done', meta: idx === 0 ? '0.6 s' : '0.6 s' } : { ...s, status: 'running' },
          ),
          tools: (m.tools ?? []).map((t) => ({ ...t, status: 'success', output: '{ "ok": true }' })),
        }))
      }, 1100),
      setTimeout(() => {
        const steeredList = [...appliedSteersRef.current]
        const steeredNote =
          steeredList.length > 0
            ? `_Adjusted live via steering:_ ${steeredList.map((s) => `«${s}»`).join(', ')}.`
            : ''
        if (wantsTextInquiry || wantsChoice || wantsPermission) {
          patchMessage(id, (m) => {
            const settledSteps = (m.thoughtSteps ?? []).map((s) => ({ ...s, status: 'done' as const, meta: s.meta ?? '0.5 s' }))
            if (wantsTextInquiry) {
              return {
                ...m,
                reasoningSeconds: 2,
                thoughtSteps: settledSteps,
                inquiries: [
                  {
                    id: `inq-text-${id}`,
                    question: 'Who is the Globex billing contact and payment deadline?',
                    context: 'The agent paused mid-turn to ask for missing context before drafting.',
                    placeholder: 'e.g. Marta Riva · due Friday 17:00',
                    suggestions: ['Marta Riva · net-7', 'Finance desk · end of month', 'Hold until PO confirmed'],
                    skippable: true,
                    changeable: true,
                  },
                ],
              }
            }
            if (wantsChoice) {
              return {
                ...m,
                reasoningSeconds: 2,
                thoughtSteps: settledSteps,
                inquiries: [
                  {
                    id: `inq-${id}`,
                    question: 'Which rollout safeguards should I include in the plan?',
                    context: 'Pick one or more, or add your own.',
                    options: [
                      { value: 'canary', label: 'Canary 5 %', description: 'Internal accounts for 24 h' },
                      { value: 'flag', label: 'Kill-switch flag', description: 'Revert in under 10 s' },
                      { value: 'alerts', label: 'Latency SLO alert', description: 'Page on p95 > 180 ms' },
                    ],
                    multiple: true,
                    allowCustom: true,
                    defaultSelected: ['canary', 'flag'],
                    skippable: true,
                    changeable: true,
                  },
                ],
              }
            }
            return {
              ...m,
              reasoningSeconds: 2,
              thoughtSteps: settledSteps,
              permissions: [
                {
                  id: `perm-${id}`,
                  title: 'Atlas wants to send an external reminder email',
                  target: 'Invoice #104 · billing@acme.example',
                  reason: `Ready to send the collection reminder for €4,800.${steeredList.length > 0 ? ` (${steeredList.join('; ')})` : ''}`,
                  scopes: [
                    { id: 'once', label: 'This reminder' },
                    { id: 'session', label: 'This session' },
                  ],
                  changeable: true,
                },
              ],
            }
          })
          activeIdRef.current = null
          setSteerChips((prev) => prev.filter((chip) => chip.kind === 'queued'))
          setBusy(false)
          return
        }
        patchMessage(id, (m) => ({
          ...m,
          reasoningSeconds: 2,
          thoughtSteps: (m.thoughtSteps ?? []).map((s) => ({ ...s, status: 'done' as const, meta: s.meta ?? '0.5 s' })),
        }))
        streamBlocks(id, '', [
          `Prepared response for **«${prompt}»**:`,
          '- Verified open Q4 balances against Friday’s bank settlement feed.\n- Prepared next collection steps without locking the thread.',
          ...(steeredNote ? [steeredNote] : []),
        ])
      }, 1650),
    ]
  }, [streamBlocks])

  const stopTurn = () => {
    clearTimers()
    const id = activeIdRef.current
    activeIdRef.current = null
    appliedSteersRef.current = []
    setBusy(false)
    setSteerChips([])
    if (!id) return
    patchMessage(id, (message) => ({
      ...message,
      text: message.text ? `${message.text}\n\n_Response stopped._` : 'Response stopped.',
      thoughtSteps: message.thoughtSteps?.map((step) =>
        step.status === 'running' || step.status === 'todo' ? { ...step, status: 'skipped', meta: 'Stopped' } : step,
      ),
      tools: message.tools?.filter((tool) => tool.status !== 'running' && tool.status !== 'pending'),
    }))
  }

  const send = (text: string) => runTurn([...messages, { id: `u-${Date.now()}`, from: 'user', text }], text)
  const retry = (message: ChatMessage) => {
    const history = messages.slice(0, messages.indexOf(message))
    const prompt = [...history].reverse().find((turn) => turn.from === 'user')
    if (prompt) runTurn(history, prompt.text)
  }

  const last = messages[messages.length - 1]
  const waitingOnHuman = last?.from === 'assistant' &&
    (last.inquiries?.some((i) => !i.decision) || last.permissions?.some((p) => !p.decision))

  // Drain the next queued message only once the turn and any human decision have settled.
  React.useEffect(() => {
    if (busy || waitingOnHuman) return
    const nextQueued = steerChips.find((chip) => chip.kind === 'queued')
    if (!nextQueued) return
    setSteerChips((prev) => prev.filter((chip) => chip.id !== nextQueued.id))
    runTurn([...messages, { id: `u-${Date.now()}`, from: 'user', text: nextQueued.text }], nextQueued.text)
  }, [busy, messages, runTurn, steerChips, waitingOnHuman])

  const handleSteer = (text: string, queuedId?: string) => {
    const chipId = queuedId ?? `st-${Date.now()}`
    setSteerChips((prev) =>
      queuedId
        ? prev.map((c) => (c.id === queuedId ? { ...c, kind: 'steer' } : c))
        : [...prev, { id: chipId, kind: 'steer', text }],
    )
    appliedSteersRef.current = [...appliedSteersRef.current, text]
    const targetId = activeIdRef.current ?? messages[messages.length - 1]?.id
    if (targetId) {
      patchMessage(targetId, (m) => ({
        ...m,
        steers: [...(m.steers ?? []), { id: chipId, text }],
      }))
    }
  }

  const handleQueue = (text: string) => {
    setSteerChips((prev) => [...prev, { id: `q-${Date.now()}`, kind: 'queued', text }])
  }

  const handleInquiryDecision = (message: ChatMessage, inquiry: ChatInquiry, answer: InquiryAnswer | null) => {
    const summary = answer ? formatInquiryAnswer(answer) : 'Skipped — using default assumptions'
    const baseText = stripResumedTail(message.text)
    patchMessage(message.id, (m) => ({
      ...m,
      text: baseText,
      inquiries: (m.inquiries ?? []).map((item) =>
        item.id === inquiry.id ? { ...item, decision: { answered: answer !== null, text: summary } } : item,
      ),
    }))
    streamBlocks(message.id, baseText, [
      `Resumed with **${summary}** — drafted the tailored plan:`,
      '> Ready to review: statement summary attached with clear due dates and PO reference.',
      '- Queued follow-up verification for next business day.',
    ])
  }

  const handlePermissionDecision = (message: ChatMessage, permission: ChatPermission, allowed: boolean, scope: string | undefined) => {
    const decisionText = allowed
      ? scope === 'session'
        ? 'Allowed for this session'
        : 'Allowed for this reminder'
      : 'Denied — kept as local draft'
    patchMessage(message.id, (m) => ({
      ...m,
      text: '',
      permissions: (m.permissions ?? []).map((item) =>
        item.id === permission.id ? { ...item, decision: { allowed, text: decisionText } } : item,
      ),
    }))
    streamBlocks(
      message.id,
      '',
      allowed
        ? [
            'Reminder sent to `billing@acme.example` for invoice **#104** (€4,800).',
            '- Logged delivery receipt and scheduled automatic ledger re-check.',
          ]
        : [
            'Left the reminder unsent and saved the draft locally.',
            '- You can revise the wording or re-enable sending at any time.',
          ],
    )
  }

  const lastAssistant = [...messages].reverse().find((m) => m.from === 'assistant')
  const steeringSteps: readonly SteeringStep[] = (lastAssistant?.thoughtSteps ?? []).map((step, idx) => ({
    id: step.id,
    label: step.label,
    status: step.status ?? 'done',
    meta: step.meta,
    notes: idx === (lastAssistant?.thoughtSteps?.length ?? 1) - 1 ? lastAssistant?.steers : undefined,
  }))
  const queuedNotes: readonly SteeringNote[] = steerChips
    .filter((chip) => chip.kind === 'queued')
    .map(({ id, text }) => ({ id, text }))

  return (
    <div className="flex w-full flex-col gap-3">
      <Cluster gap="sm" justify="between" wrap>
        <Cluster gap="xs" wrap>
          <Button
            variant="outline"
            size="xs"
            animated={animated}
            disabled={busy}
            onClick={() => send('Draft Globex follow-up question')}
          >
            Human-in-the-loop text
          </Button>
          <Button
            variant="outline"
            size="xs"
            animated={animated}
            disabled={busy}
            onClick={() => send('Plan rollout safeguards')}
          >
            Human-in-the-loop choices
          </Button>
          <Button
            variant="outline"
            size="xs"
            animated={animated}
            disabled={busy}
            onClick={() => send('Send reminder for 104')}
          >
            Human-in-the-loop permission
          </Button>
          <Button
            variant="ghost"
            size="xs"
            animated={animated}
            onClick={() => {
              stopTurn()
              setMessages(FIRST_TURNS)
              setResetCount((count) => count + 1)
            }}
          >
            Reset demo
          </Button>
        </Cluster>
        <Button
          variant="ghost"
          size="xs"
          aria-pressed={showPlan}
          animated={animated}
          onClick={() => setShowPlan((v) => !v)}
        >
          AgentSteering plan
        </Button>
      </Cluster>

      <div className={showPlan ? 'grid w-full grid-cols-1 gap-4 lg:grid-cols-5' : 'flex w-full flex-col'}>
        <div className={showPlan ? 'flex h-152 min-w-0 flex-col lg:col-span-3' : 'flex h-152 w-full flex-col'}>
          <Chat
            key={resetCount}
            label="Chat about the invoices"
            assistantName="Atlas"
            messages={messages}
            busy={busy}
            steer={steerChips}
            animated={animated}
            onSend={send}
            onQueue={handleQueue}
            onSteer={handleSteer}
            onRemoveSteer={(id) => setSteerChips((prev) => prev.filter((c) => c.id !== id))}
            onStop={stopTurn}
            onAnswerInquiry={(message, inquiry, answer) => handleInquiryDecision(message, inquiry, answer)}
            onSkipInquiry={(message, inquiry) => handleInquiryDecision(message, inquiry, null)}
            onChangeInquiry={(message, inquiry) =>
              patchMessage(message.id, (m) => ({
                ...m,
                text: stripResumedTail(m.text),
                inquiries: (m.inquiries ?? []).map((i) => (i.id === inquiry.id ? { ...i, decision: null } : i)),
              }))
            }
            onAllowPermission={(message, permission, scope) => handlePermissionDecision(message, permission, true, scope)}
            onDenyPermission={(message, permission, scope) => handlePermissionDecision(message, permission, false, scope)}
            onChangePermission={(message, permission) =>
              patchMessage(message.id, (m) => ({
                ...m,
                permissions: (m.permissions ?? []).map((p) => (p.id === permission.id ? { ...p, decision: null } : p)),
              }))
            }
            onRetry={busy ? undefined : retry}
            onVote={(message, vote) => patchMessage(message.id, (m) => ({ ...m, vote }))}
            suggestions={busy || waitingOnHuman ? undefined : [
              { id: 's1', label: 'Plan rollout safeguards' },
              { id: 's2', label: 'Send reminder for 104' },
            ]}
            placeholder={busy ? 'Type to queue (Enter) or steer now (Ctrl+Enter)…' : 'Ask Atlas, or steer while it thinks…'}
          />
        </div>

        {showPlan ? (
          <div className="lg:col-span-2">
            <AgentSteering
              title="Active turn plan"
              agent="Atlas"
              status={busy ? 'running' : waitingOnHuman ? 'paused' : 'done'}
              steps={steeringSteps}
              queue={queuedNotes}
              composer={false}
              animated={animated}
              onInterrupt={handleSteer}
              onRemove={(id) => setSteerChips((prev) => prev.filter((c) => c.id !== id))}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

type Offers = { chosen: string; locked: boolean }
const SUPPLIERS: Readonly<Record<string, { price: string; days: string }>> = {
  Northwind: { price: '€ 400', days: '3 days' },
  Contoso: { price: '€ 360', days: '9 days' },
}
const ChooseOffer = React.createContext<(supplier: string) => void>(() => {})
/** A card of the app: it draws the app's own data and calls the app's own function, taken from a context. */
function OffersCard({ data, animated }: ChatCardProps<Offers>) {
  const choose = React.useContext(ChooseOffer)
  return (
    <Card title="Offers for 200 boxes" level={4}>
      <Column gap="md">
        <ToggleGroup aria-label="Supplier" value={data.chosen} onValueChange={(next) => typeof next === 'string' && next !== '' && choose(next)} animated={animated}>
          {Object.keys(SUPPLIERS).map((name) => <ToggleGroupItem key={name} value={name} disabled={data.locked}>{name}</ToggleGroupItem>)}
        </ToggleGroup>
        <DescriptionList items={[{ name: 'Price', value: SUPPLIERS[data.chosen]!.price }, { name: 'Delivery', value: SUPPLIERS[data.chosen]!.days }]} />
      </Column>
    </Card>
  )
}
const CHAT_CARDS: ChatCards = {
  offers: defineChatCard<Offers>({ label: 'Offers', component: OffersCard, copyText: ({ chosen }) => `${chosen}: ${SUPPLIERS[chosen]!.price}, ${SUPPLIERS[chosen]!.days}` }),
}
const orderFor = (supplier: string): ChatPermission => ({
  id: `order-${supplier}`,
  icon: 'shoppingBag',
  title: `Order 200 boxes from ${supplier}?`,
  items: [{ id: 'order', label: 'Order', facts: [{ name: 'Price', value: SUPPLIERS[supplier]!.price }, { name: 'Delivery', value: SUPPLIERS[supplier]!.days }] }],
  allowLabel: 'Place the order',
  denyLabel: 'Not now',
  expiresAt: Date.now() + 10 * 60_000,
})
const orderTurns = (): ChatMessage[] => [
  { id: 'b1', from: 'user', text: 'Order 200 boxes for the fair.' },
  {
    id: 'b2', from: 'assistant', text: '',
    parts: [
      { type: 'text', id: 'found', text: 'Two suppliers have them. Compare, then approve the order.' },
      { type: 'card', id: 'offers', card: 'offers', data: { chosen: 'Northwind', locked: false } satisfies Offers },
      { type: 'permission', ...orderFor('Northwind') },
      { type: 'text', id: 'after', text: 'I will tell the warehouse once it is placed.' },
    ],
  },
]
/** Text, a card and an approval in one turn, in an order that does not change when the person answers. */
function ChatWithCards({ animated }: { animated?: boolean | undefined }) {
  const [messages, setMessages] = React.useState<readonly ChatMessage[]>(orderTurns)
  const [outcome, setOutcome] = React.useState('done')
  const patch = (next: (part: ChatPart) => ChatPart) => setMessages((all) => all.map((message) => (message.parts ? { ...message, parts: message.parts.map(next) } : message)))
  // Another supplier is another request: the one before is not answered in its place.
  const choose = React.useCallback((supplier: string) => {
    patch((part) => (part.type === 'card' ? { ...part, data: { chosen: supplier, locked: false } satisfies Offers } : part.type === 'permission' ? { type: 'permission', ...orderFor(supplier) } : part))
  }, [])
  const settle = (id: string, decision: NonNullable<ChatPermission['decision']>) =>
    patch((part) => (part.type === 'permission' && part.id === id ? { ...part, decision: { ...decision, at: Date.now(), by: 'You' } } : part.type === 'card' ? { ...part, data: { ...(part.data as Offers), locked: true } } : part))
  return (
    <ChooseOffer value={choose}>
      <Column gap="sm">
        <Cluster gap="sm" wrap>
          <ToggleGroup aria-label="How the order goes" value={outcome} onValueChange={(next) => typeof next === 'string' && next !== '' && setOutcome(next)} animated={animated}>
            <ToggleGroupItem value="done">Goes through</ToggleGroupItem>
            <ToggleGroupItem value="refused">Refused</ToggleGroupItem>
            <ToggleGroupItem value="lost">Gets lost</ToggleGroupItem>
          </ToggleGroup>
          <Button variant="ghost" size="sm" animated={animated} onClick={() => setMessages(orderTurns())}>Start again</Button>
        </Cluster>
        <div className="flex h-152 w-full flex-col">
          <Chat
            label="Chat about the order"
            messages={messages}
            cards={CHAT_CARDS}
            animated={animated}
            onSend={(text) => setMessages((all) => [...all, { id: `b${all.length + 1}`, from: 'user', text }])}
            onAllowPermission={async (_message, permission) => {
              await new Promise((resolve) => setTimeout(resolve, 900))
              if (outcome === 'lost') throw new Error('No answer')
              if (outcome === 'refused') return { problem: 'The supplier is closed today. Nothing was ordered.' }
              settle(permission.id, { allowed: true, status: 'done', text: 'Order placed' })
            }}
            onDenyPermission={(_message, permission) => settle(permission.id, { allowed: false, text: 'Nothing was ordered' })}
            onRenewPermission={(_message, permission) => patch((part) => (part.type === 'permission' && part.id === permission.id ? { ...part, expiresAt: Date.now() + 10 * 60_000 } : part))}
          />
        </div>
      </Column>
    </ChooseOffer>
  )
}

const BOOKING_FLOW_DIAGRAM = JSON.stringify(
  {
    type: 'c4-container',
    nodes: [
      { id: 'web', label: 'Web app', detail: 'React', role: 'container' },
      { id: 'api', label: 'Rates API', detail: 'TypeScript', role: 'container' },
      { id: 'db', label: 'Inventory DB', detail: 'PostgreSQL', role: 'database' },
    ],
    edges: [
      { from: 'web', to: 'api', label: 'HTTPS', flow: true },
      { from: 'api', to: 'db', label: 'SQL', flow: true },
    ],
  },
  null,
  2,
)

const RATE_SHEET_CSV = `channel,guest_pays,hotel_receives
Direct,€140,€140
Travel agency,€150,€127.50
Member rate,€132,€132`

type RateSnapshotData = { readAt: number; rooms: number }
type RateReceiptData = { status: ActionReceiptStatus; at: number; rooms: number }

const RichChatActions = React.createContext<{
  refreshRates: () => Promise<void>
  openArtifact: () => void
  downloadArtifact: () => Promise<void>
  openReceipt: () => void
  undoReceipt: () => Promise<void>
}>({
  refreshRates: async () => {},
  openArtifact: () => {},
  downloadArtifact: async () => {},
  openReceipt: () => {},
  undoReceipt: async () => {},
})

function RateSnapshotCard({ data }: ChatCardProps<RateSnapshotData>) {
  const { refreshRates } = React.useContext(RichChatActions)
  return (
    <SnapshotCard title="Tonight’s rate snapshot" readAt={data.readAt} onRefresh={refreshRates}>
      <Column gap="sm">
        <Text variant="note">{data.rooms} double rooms available</Text>
        <ComparisonList
          label="One night for two"
          sides={['Guest pays', 'Hotel receives']}
          rows={[
            { id: 'direct', label: 'Direct', detail: 'Breakfast included', values: ['€140', '€140'] },
            { id: 'channel', label: 'Travel agency', values: ['€150', '€127.50'], difference: { text: 'Hotel receives €12.50 less', tone: 'warning' } },
            { id: 'member', label: 'Member rate', values: ['€132', '€132'], difference: { text: 'Guest saves €8', tone: 'good' } },
          ]}
        />
      </Column>
    </SnapshotCard>
  )
}

function RateArtifactCard({ animated }: ChatCardProps<null>) {
  const { openArtifact, downloadArtifact } = React.useContext(RichChatActions)
  return (
    <ArtifactCard
      title="tonight-rate-sheet.csv"
      kind="table"
      version="v2"
      meta="3 channels"
      status="ready"
      summary="Direct, agency and member nightly rates verified against live inventory."
      copyText={RATE_SHEET_CSV}
      animated={animated}
      onOpen={openArtifact}
      onDownload={downloadArtifact}
    />
  )
}

function RateSyncReceiptCard({ data, animated }: ChatCardProps<RateReceiptData>) {
  const { openReceipt, undoReceipt } = React.useContext(RichChatActions)
  return (
    <ActionReceipt
      title="Synced direct member rate (€132)"
      status={data.status}
      by="Pricing sync"
      at={data.at}
      detail={
        data.status === 'undone'
          ? 'Reverted by You; direct checkout restored to €136.'
          : 'Published €132 member rate across remaining double rooms.'
      }
      facts={[
        { name: 'Rate', value: '€132 / night' },
        { name: 'Rooms', value: String(data.rooms) },
      ]}
      animated={animated}
      onOpen={openReceipt}
      onUndo={undoReceipt}
    />
  )
}

const RICH_CHAT_CARDS: ChatCards = {
  rates: defineChatCard<RateSnapshotData>({
    label: 'Rate snapshot',
    component: RateSnapshotCard,
    copyText: ({ rooms }) => `Tonight’s rate snapshot: ${rooms} double rooms available.`,
  }),
  artifact: defineChatCard<null>({
    label: 'Rate sheet artifact',
    component: RateArtifactCard,
    copyText: () => RATE_SHEET_CSV,
  }),
  receipt: defineChatCard<RateReceiptData>({
    label: 'Rate sync receipt',
    component: RateSyncReceiptCard,
    copyText: ({ status }) => `Synced direct member rate (€132) — ${status}.`,
  }),
}

const RICH_CHAT_PLUGINS = [diagramPlugin] as const

/** `diagramPlugin`, `Reasoning`, `AgentTrail`, and app cards (`SnapshotCard` + `ComparisonList`, `ArtifactCard`, `ActionReceipt`) inside one `Chat` turn. */
function ChatWithDiagramAndCards({ animated }: { animated?: boolean | undefined }) {
  const [readAt, setReadAt] = React.useState(() => Date.now())
  const [rooms, setRooms] = React.useState(3)
  const [receiptStatus, setReceiptStatus] = React.useState<ActionReceiptStatus>('done')
  const [extraMessages, setExtraMessages] = React.useState<readonly ChatMessage[]>([])
  const [activity, setActivity] = React.useState(
    'Zoom or toggle source on the diagram, refresh the rate snapshot, or press Undo on the host receipt.',
  )

  const actions = React.useMemo(
    () => ({
      refreshRates: async () => {
        await new Promise((resolve) => setTimeout(resolve, 450))
        setRooms((count) => (count === 3 ? 2 : 3))
        setReadAt(Date.now())
        setActivity('Refreshed tonight’s inventory snapshot.')
      },
      openArtifact: () => setActivity('Opened tonight-rate-sheet.csv preview.'),
      downloadArtifact: async () => {
        await new Promise((resolve) => setTimeout(resolve, 350))
        setActivity('Prepared tonight-rate-sheet.csv for download.')
      },
      openReceipt: () => setActivity('Opened pricing audit log for the €132 member rate.'),
      undoReceipt: async () => {
        await new Promise((resolve) => setTimeout(resolve, 450))
        setReceiptStatus('undone')
        setActivity('Reverted direct member rate back to €136.')
      },
    }),
    [],
  )

  const messages = React.useMemo<readonly ChatMessage[]>(
    () => [
      { id: 'd1', from: 'user', text: 'Map the rates pipeline, compare tonight’s channels, and sync the member rate.' },
      {
        id: 'd2',
        from: 'assistant',
        time: '11:08',
        text: '',
        parts: [
          {
            type: 'reasoning',
            id: 'd-reason',
            seconds: 2,
            text: 'Verified live room availability, generated the rate-sheet export, and applied the member rate.',
          },
          {
            type: 'trail',
            id: 'd-trail',
            steps: [
              { id: 'dt-1', title: 'Read tonight’s room inventory', state: 'done', duration: 920, tool: { name: 'Inventory', icon: 'data' } },
              { id: 'dt-2', title: 'Export channel rate sheet', state: 'done', duration: 1340, tool: { name: 'Export', icon: 'fileText' } },
              { id: 'dt-3', title: 'Sync €132 member rate', state: 'done', duration: 610, tool: { name: 'Pricing', icon: 'checkCircle' } },
            ],
          },
          {
            type: 'text',
            id: 'd-diagram',
            text: `Here is the live rates pipeline rendered with \`diagramPlugin\`:\n\n\`\`\`sigrid-diagram\n${BOOKING_FLOW_DIAGRAM}\n\`\`\``,
          },
          { type: 'card', id: 'd-rates', card: 'rates', data: { readAt, rooms } satisfies RateSnapshotData },
          { type: 'card', id: 'd-artifact', card: 'artifact', data: null },
          { type: 'card', id: 'd-receipt', card: 'receipt', data: { status: receiptStatus, at: readAt, rooms } satisfies RateReceiptData },
        ],
      },
      ...extraMessages,
    ],
    [extraMessages, readAt, receiptStatus, rooms],
  )

  return (
    <RichChatActions value={actions}>
      <div className="w-full min-w-0">
        <Column gap="sm">
          <Cluster justify="between" align="center" gap="sm" wrap>
            <Text role="status" variant="note">{activity}</Text>
            <Button
              variant="ghost"
              size="xs"
              animated={animated}
              onClick={() => {
                setRooms(3)
                setReadAt(Date.now())
                setReceiptStatus('done')
                setExtraMessages([])
                setActivity('Reset the diagram and cards thread.')
              }}
            >
              Reset demo
            </Button>
          </Cluster>
          <div className="flex h-152 w-full min-w-0 flex-col">
            <Chat
              label="Chat with diagramPlugin and app cards"
              assistantName="Atlas"
              messages={messages}
              cards={RICH_CHAT_CARDS}
              plugins={RICH_CHAT_PLUGINS}
              animated={animated}
              onSend={(text) =>
                setExtraMessages((prev) => [...prev, { id: `du-${prev.length + 1}`, from: 'user', text }])
              }
            />
          </div>
        </Column>
      </div>
    </RichChatActions>
  )
}

export function ChatParts({ animated }: { animated?: boolean | undefined }) {
  return (
    <Section id="chat" collapsible title="Chat and AI" note="A complete human-in-the-loop AI agent chat built by composing Sigrid's parts (`Conversation`, `Message`, `Reasoning`, `ChainOfThought`, `AgentTrail`, `ToolCall`, `Inquiry`, `PermissionRequest`, `Suggestions`, and `PromptInput` with live `steer`/`onQueue`/`onSteer`). Answer the open human-in-the-loop text inquiry below, trigger choice or permission pauses, or type while a reply is running to queue (`Enter`) or steer immediately (`Ctrl+Enter` / «Now») while `Stop` stays anchored in place (R14).">
      <Row label="human-in-the-loop AI chat with thinking, ChainOfThought, live steering and Inquiry pauses">
        <WholeChat animated={animated} />
      </Row>
      <Row label="cards of the app and an approval in one turn, in an order that stays (`parts`, `cards`)">
        <ChatWithCards animated={animated} />
      </Row>
      <Row label="diagrams (`diagramPlugin`), `Reasoning`, `AgentTrail`, and app cards (`SnapshotCard`, `ComparisonList`, `ArtifactCard`, `ActionReceipt`)">
        <ChatWithDiagramAndCards animated={animated} />
      </Row>
      <Row label="document attachments, preview, manual changes and a live agent on one copy">
        <ChatDocumentsDemo />
      </Row>
      <Row label="a tool's call, its four states">
        <div className="flex w-full max-w-xl flex-col gap-1">
          <ToolCall name="Read the calendar" status="pending" />
          <ToolCall name="Search the web" status="running" summary="sigrid design tokens" />
          <ToolCall name="Read file" status="success" summary="src/app.ts" input="src/app.ts" output={'export function App() {\n  return null\n}'} />
          <ToolCall name="Send the email" status="error" summary="no connection" output="The server did not answer in 30 s." />
        </div>
      </Row>
      <Row label="related agent components">
        <Cluster gap="sm" wrap>
          <See view="components" id="conversation">Conversation and PromptInput</See>
          <See view="components" id="inquiry">Inquiry (HIL text and choice inputs)</See>
          <See view="components" id="chain-of-thought">ChainOfThought and Reasoning</See>
          <See view="components" id="permission-request">PermissionRequest (rights and scopes)</See>
          <See view="assemblies" id="match-review">MatchReview (classification and mapping review)</See>
          <See view="components" id="action-checklist">ActionChecklist (editable rollout plan)</See>
          <See view="components" id="artifact-card">ArtifactCard (generated file summary)</See>
          <See view="assemblies" id="artcraft-document">ArtCraftDocument (preview and edit a file with an agent)</See>
          <See view="components" id="action-receipt">ActionReceipt (host-owned receipt &amp; Undo)</See>
          <See view="components" id="snapshot-card">SnapshotCard (timestamped reading with refresh)</See>
          <See view="components" id="comparison-list">ComparisonList (side-by-side offer comparison)</See>
          <See view="assemblies" id="diagram">Diagram (UML, C4 &amp; diagramPlugin fences)</See>
          <See view="assemblies" id="document-assistant">DocumentAssistant (search selected sources)</See>
          <See view="components" id="model-selector">ModelSelector and context budget</See>
          <See view="components" id="cited-answer">CitedAnswer (check supporting passages)</See>
          <See view="assemblies" id="response-stream">ResponseStream (live streamed answer)</See>
          <See view="assemblies" id="generative-ui">GenerativeSurface (streaming generative UI)</See>
          <See view="components" id="tool-call-card">ToolCallCard &amp; ToolCallGroup (grouped JSON tool calls)</See>
          <See view="assemblies" id="agent-trail">AgentTrail (phased steps and approval gates)</See>
          <See view="assemblies" id="decision-inbox">DecisionInbox (triage queue &amp; ReturnSummary with editable RequestFields)</See>
          <See view="components" id="change-summary">ChangeSummary (compact scan deltas)</See>
          <See view="assemblies" id="agent-steering">AgentSteering (plan and steer queue)</See>
          <See view="assemblies" id="agent-handoff">AgentHandoff (multi-agent relay)</See>
          <See view="assemblies" id="trace-waterfall">TraceWaterfall (span timeline)</See>
        </Cluster>
      </Row>
    </Section>
  )
}

type Request = { id: string; who: string; what: string; when: string }
const REQUESTS: Request[] = [
  { id: 'r1', who: 'Ada Lovelace', what: 'Access to the billing project', when: 'Asked today' },
  { id: 'r2', who: 'Grace Hopper', what: 'A seat in the design tool', when: 'Asked yesterday' },
  { id: 'r3', who: 'Alan Turing', what: 'Two days of leave next week', when: 'Asked on Monday' },
]

export function Deck({ animated }: { animated: boolean }) {
  const [left, setLeft] = React.useState(REQUESTS)
  const [last, setLast] = React.useState('')
  const [layout, setLayout] = React.useState<SwipeDeckLayout>('stack')
  // Each decision is done at once and offers Undo in a notice, which puts the card back on top of the pile (R12).
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  return (
    <Section id="swipe-deck" title="SwipeDeck" note="A pile decided one card at a time, each to one of two sides. In stack layout (default), up to two upcoming cards peek cleanly below the top card and rise live as you drag; flat keeps them flush. Drag the card past the mark (or flick it), press the left or right arrow with the card in focus, or press one of the two fixed buttons below.">
      <Row label="requests to review">
        <div className="flex w-full max-w-sm flex-col gap-3">
          <div>
            <ToggleGroup aria-label="Deck layout" value={layout} onValueChange={(next) => (next === 'stack' || next === 'flat') && setLayout(next)} animated={animated}>
              <ToggleGroupItem value="stack">Stack</ToggleGroupItem>
              <ToggleGroupItem value="flat">Flat</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <SwipeDeck
            label="Requests to review"
            items={left}
            layout={layout}
            animated={animated}
            getKey={(item) => item.id}
            getLabel={(item) => `${item.who}: ${item.what}`}
            leftLabel="Refuse"
            rightLabel="Approve"
            leftIcon="close"
            rightIcon="check"
            onSwipe={(item, direction) => {
              const said = `${item.who}: ${direction === 'left' ? 'refused' : 'approved'}`
              const id = `${item.id}-${Date.now()}`
              setLeft((all) => all.filter((other) => other.id !== item.id))
              setLast(said)
              setNotices([{
                id,
                text: said,
                undo: {
                  onClick: () => {
                    setLeft((all) => [item, ...all.filter((other) => other.id !== item.id)])
                    setLast(`${item.who}: back in the pile`)
                    setNotices((all) => all.filter((notice) => notice.id !== id))
                  },
                },
              }])
            }}
            empty={<Empty title="All reviewed" action={<Button variant="outline" onClick={() => setLeft(REQUESTS)}>Start again</Button>} />}
          >
            {(item) => (
              <>
                <Text variant="note">{item.when}</Text>
                <Heading level={3}>{item.who}</Heading>
                <Text as="p">{item.what}</Text>
              </>
            )}
          </SwipeDeck>
          <Text variant="note">{last || 'Nothing decided yet.'}</Text>
          {notices.length > 0 ? <Toasts items={notices} inline animated={animated} onDismiss={(id) => setNotices((all) => all.filter((notice) => notice.id !== id))} /> : null}
        </div>
      </Row>
    </Section>
  )
}

const STEERING_PLAN: SteeringStep[] = [
  { id: 'list', label: 'List the files', status: 'done', meta: '4 s' },
  { id: 'read', label: 'Read the code', status: 'running', meta: '212 of 640', progress: 33, notes: [{ id: 'n0', text: 'Leave the generated folders out.' }] },
  { id: 'link', label: 'Link the calls' },
  { id: 'report', label: 'Write the report' },
]

/** `AgentSteering` wired to a run that is a button: «Next step» stands for the agent starting its next step. */
export function Steering({ animated }: { animated: boolean }) {
  const [steps, setSteps] = React.useState(STEERING_PLAN)
  const [queue, setQueue] = React.useState<SteeringNote[]>([{ id: 'n1', text: 'Count the tests apart from the code.' }])
  const [paused, setPaused] = React.useState(false)
  const at = steps.findIndex((step) => step.status === 'running')
  const note = (text: string): SteeringNote => ({ id: `n${Date.now()}`, text })
  const give = (index: number, notes: readonly SteeringNote[]) =>
    setSteps((all) => all.map((step, i) => (i === index ? { ...step, notes: [...(step.notes ?? []), ...notes] } : step)))
  const next = () => {
    setSteps((all) => all.map((step, i) => (i === at ? { ...step, status: 'done', progress: undefined } : i === at + 1 ? { ...step, status: 'running', notes: [...(step.notes ?? []), ...queue] } : step)))
    setQueue([])
  }
  return (
    <Section id="agent-steering" title="AgentSteering" note="An agent at work, steered while it runs. Its plan is a path of steps; a note written in the field waits for the next step (Enter, or the solid button: the one primary, R3) or is applied to the step under way at once (Ctrl+Enter, or Now). A note the agent took stays under the step that took it, so a reader sees which instruction changed which step. Pause and Resume are one button in one place; once the run has ended it and the field are off, not left out (R14). The app holds the run as data and says the time in its own words; nothing moves by itself.">
      <Row label="a run under way">
        <div className="flex w-full max-w-md flex-col gap-4">
          <AgentSteering
            title="Map the repository"
            agent="Scanner"
            elapsed="2 min 10 s"
            steps={steps}
            queue={queue}
            status={at === -1 ? 'done' : paused ? 'paused' : 'running'}
            animated={animated}
            onQueue={(text) => setQueue((all) => [...all, note(text)])}
            onInterrupt={(text, id) => {
              if (id !== undefined) setQueue((all) => all.filter((item) => item.id !== id))
              give(at, [id === undefined ? note(text) : { id, text }])
            }}
            onRemove={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
            onPause={() => setPaused(true)}
            onResume={() => setPaused(false)}
          />
          <div>
            <Button variant="outline" size="sm" disabled={at === -1} onClick={next}>
              Next step (the agent's part)
            </Button>
          </div>
        </div>
      </Row>
      <Row label="ended: the field and the button are off, in their places">
        <div className="w-full max-w-md" data-primary-free="">
          <AgentSteering title="Map the repository" agent="Scanner" elapsed="6 min 2 s" status="done" steps={STEERING_PLAN.map((step) => ({ ...step, status: 'done' as const, progress: undefined }))} queue={[]} onQueue={() => {}} onInterrupt={() => {}} onPause={() => {}} onResume={() => {}} />
        </div>
      </Row>
    </Section>
  )
}

const GOALS = [
  { value: 'plan', label: 'Plan my week' },
  { value: 'team', label: 'Work with a team' },
  { value: 'look', label: 'Just looking' },
] as const

export function Wizards({ animated }: { animated: boolean }) {
  const [at, setAt] = React.useState(0)
  const [name, setName] = React.useState('')
  const [goal, setGoal] = React.useState('plan')
  const [busy, setBusy] = React.useState(false)
  const [done, setDone] = React.useState(false)
  return (
    <Section id="wizard" title="Wizard" note="A path of steps taken one at a time: one question on the screen, the path above it, and two buttons at its foot that never move. Back is off on the first step; the solid button says Continue until the last step and then the app's own word. A step not answered yet keeps the person there; a step already done is a button of the path, and going back loses neither the answers, which are the app's, nor the way made: the path leads forward again to the step reached. Enter in a field goes on. When the step changes its title takes the focus, and with motion on the step comes in from the side it was asked from.">
      <Row label="a first setup">
        <div className="w-full max-w-xl">
          {done ? (
            <Empty title={`Welcome, ${name}`} action={<Button variant="outline" onClick={() => { setDone(false); setAt(0) }}>Start again</Button>} />
          ) : (
            <Wizard
              label="Setup"
              animated={animated}
              steps={SETUP_STEPS.map((step) => (step.id === 'who' ? { ...step, canContinue: name.trim() !== '', blockedReason: 'Write a name to go on' } : step))}
              current={at}
              onCurrentChange={setAt}
              finishLabel="Start"
              busy={busy}
              onFinish={() => {
                setBusy(true)
                setTimeout(() => { setBusy(false); setDone(true) }, 900)
              }}
            >
              {(step) =>
                step.id === 'who' ? (
                  <FormField label="Name">
                    <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada" />
                  </FormField>
                ) : step.id === 'what' ? (
                  <RadioGroup aria-label="Goal" value={goal} onValueChange={setGoal}>
                    {GOALS.map((item) => <RadioGroupItem key={item.value} value={item.value}>{item.label}</RadioGroupItem>)}
                  </RadioGroup>
                ) : (
                  <DescriptionList aria-label="What you chose" items={[{ name: 'Name', value: name }, { name: 'Goal', value: GOALS.find((item) => item.value === goal)?.label ?? goal }]} />
                )
              }
            </Wizard>
          )}
        </div>
      </Row>
    </Section>
  )
}

const AUTH_PROVIDERS = [{ id: 'acme', name: 'Acme', icon: 'key' }, { id: 'globex', name: 'Globex', icon: 'globe' }] as const

export function AuthForms({ animated }: { animated: boolean }) {
  const [mode, setMode] = React.useState<AuthMode>('signUp')
  const [busy, setBusy] = React.useState(false)
  const [sentTo, setSentTo] = React.useState<string | undefined>(undefined)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const [last, setLast] = React.useState('Nothing sent yet.')
  return (
    <Section id="auth-form" title="AuthForm" note="The form a person signs in or signs up with, the same in every app, in three forms: an address and a password, the same with a name, or an address alone for a link that opens the account (the form then says where to look). The accounts kept elsewhere come first, each with its logo, then «or», then the fields. One solid button. Signing up, the least length of the password is said before it is sent. What is wrong is said under its field when the form is sent, and the focus goes to the first; a refusal of the server is a note above the fields (sign in with wrong@example.com to see one). It asks for as little as it can: the rest is asked after, in a Wizard.">
      <Row label="the three forms">
        <div className="flex w-full flex-col gap-4">
          {/* Under the page's h1 and the preview's h2: the form's title is an h3. */}
          <AuthForm
            mode={mode}
            headingLevel={3}
            animated={animated}
            onModeChange={(next) => { setMode(next); setSentTo(undefined); setError(undefined) }}
            busy={busy}
            error={error}
            sentTo={sentTo}
            askName
            providers={AUTH_PROVIDERS}
            onProvider={(id) => setLast(`Went on with ${AUTH_PROVIDERS.find((item) => item.id === id)?.name ?? id}.`)}
            onForgot={() => setMode('link')}
            onSubmit={(values, sent) => {
              setBusy(true)
              setError(undefined)
              setTimeout(() => {
                setBusy(false)
                if (sent === 'signIn' && values.email.startsWith('wrong')) setError('That address and password do not match')
                else if (sent === 'link') setSentTo(values.email)
                else setLast(sent === 'signUp' ? `Account made for ${values.name ? `${values.name}, ` : ''}${values.email}.` : `Signed in as ${values.email}.`)
              }, 900)
            }}
          />
          <Text variant="note">{last}</Text>
        </div>
      </Row>
    </Section>
  )
}

export function ContactForms({ animated }: { animated: boolean }) {
  const refused = React.useRef(false)
  return (
    <Section
      id="contact-form"
      title="ContactForm"
      icon="mail"
      note="Try retry@example.com to see how the form keeps your draft when sending fails."
      unframed
      example={
        <WordsProvider words={{ contact: { sent: 'Sample message accepted' } }}>
          <ContactForm
            title="Contact support"
            description="Send a sample message to try the form."
            animated={animated}
            onSubmit={async ({ email }) => {
              await new Promise<void>((resolve) => setTimeout(resolve, 600))
              if (email === 'retry@example.com' && !refused.current) {
                refused.current = true
                return false
              }
            }}
          />
        </WordsProvider>
      }
    />
  )
}

// Small and full versions of the same cover, encoded in Thumbnail's accepted format.
const COVER_PREVIEW = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAgMAAAC5YVYYAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAIElEQVR42mNgYGBgEGBicGDgYGBiamJS0GTcz8D4nwEAExEC7Ga7mv4AAAAASUVORK5CYII='
const COVER_THUMBNAIL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAgMAAAAOFJJnAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAdklEQVR42pXOsQ3CQBBE0Xcrn3QhAQVYRC7DJZiAfg7KcRWURAEIEywEBA6Y6Gu0mv38nQsBxZwwOCRgD54eCZv7z1r73px6bukvRCA6LQQTY2hZhRGTa76I27FYUy2yqqIZSLHzosxirOoyYN0yUT8OZduVfwOb2RSWdiDqewAAAABJRU5ErkJggg=='

export function Files() {
  const [list, setList] = React.useState(ATTACHMENTS)
  const nextId = React.useRef(0)
  const coverReady = list.some(({ id, state }) => id === 'upload-cover' && state === 'ready')
  const attach = (files: readonly File[], confirm: (ids: readonly string[]) => void) => {
    const added = files.map((file): AttachmentView<string> => {
      const id = `selected-${nextId.current++}`
      return { id, kind: 'file', title: file.name, detail: `${Math.ceil(file.size / 1024)} KB`, href: null, state: 'ready', open: null, remove: `remove-${id}` }
    })
    confirm(added.map(({ id }) => id))
    setList((current) => [...current, ...added])
  }
  return (
    <Section id="attachments" title="AttachmentsSection and Thumbnail" note="Choose or drop several files to add them to the list. Simulate an upload error to see a blurred preview, then retry to show the full thumbnail.">
      <Row label="section">
        <div className="w-full max-w-md">
          <Button variant="outline" size="sm" onClick={() => setList((current) => [
            ...current.filter((item) => item.id !== 'upload-notes' && item.id !== 'upload-cover'),
            { id: 'upload-notes', kind: 'file', title: 'Meeting notes.pdf', detail: null, href: null, open: null, remove: 'remove-upload-notes', state: 'ready' },
            { id: 'upload-cover', kind: 'file', title: 'Cover photo.jpg', detail: null, href: null, open: null, remove: 'remove-upload-cover', state: 'failed', retry: 'retry-cover', thumbnail: true },
          ])}>Simulate upload error</Button>
          <AttachmentsSection<string>
            attachments={list}
            onAction={(a) => {
              if (a === 'retry-cover') setList((current) => current.map((item) => item.id === 'upload-cover' ? { ...item, state: 'ready', retry: null } : item))
              if (a.startsWith('remove-')) setList((l) => l.filter((x) => `remove-${x.id}` !== a))
            }}
            onAttach={(payload, confirm) => { if (payload.kind === 'files') attach(payload.files, confirm) }}
            maxFileBytes={50 * 1024 * 1024}
            thumbnails={coverReady ? { 'upload-cover': COVER_THUMBNAIL } : undefined}
            thumbnailPreviews={{ 'upload-cover': COVER_PREVIEW }}
            onNeedThumbnail={undefined}
          />
        </div>
      </Row>
      <Row label="thumbnail">
        <Cell label="sheet, image">
          <Thumbnail src={PIXEL} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="sheet, waiting">
          <Thumbnail src={null} kind="file" size="sheet" label="file" />
        </Cell>
        <Cell label="row, waiting">
          <Thumbnail src={null} kind="link" size="row" label="link" />
        </Cell>
      </Row>
    </Section>
  )
}

export function ViewerDemo({ animated }: { animated: boolean }) {
  const [viewerKind, setViewerKind] = React.useState<'ready' | 'loading' | 'waiting' | 'error' | null>(() => isOpenDemo('viewer') ? 'ready' : isOpenDemo('viewer-loading') ? 'loading' : isOpenDemo('viewer-error') ? 'error' : null)
  const [zoom, setZoom] = React.useState(1)
  const [rotation, setRotation] = React.useState(0)
  const [inlineZoom, setInlineZoom] = React.useState(1)
  const [inlineRotation, setInlineRotation] = React.useState(0)
  React.useEffect(() => {
    if (viewerKind !== 'waiting') return
    const timer = window.setTimeout(() => setViewerKind('ready'), 800)
    return () => window.clearTimeout(timer)
  }, [viewerKind])
  const pages = PICTURES.slice(0, 2).map((picture) => ({ width: 800, height: 500, src: picture.src }))
  return (
    <Section id="attachment-viewer" title="AttachmentViewer" note="Preview an attachment in a sheet or inline inside a pane, with page navigation, zoom, rotation, scroll sync and loading/error states.">
      <Row label="sheet">
        <Button variant="outline" onClick={() => setViewerKind('ready')}>Preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('waiting')}>Load preview</Button>
        <Button variant="outline" onClick={() => setViewerKind('error')}>Error state</Button>
      </Row>
      <Row label="inline">
        <div className="w-full"><div className="max-w-xl">
          <AttachmentViewer
            presentation="inline"
            bounded
            title="Quarterly report (inline).pdf"
            status={{ kind: 'ready' }}
            pages={pages}
            zoom={inlineZoom}
            onZoomChange={setInlineZoom}
            rotation={inlineRotation}
            onRotationChange={setInlineRotation}
            onOpenOriginal={() => {}}
            animated={animated}
          />
        </div></div>
      </Row>
      <See view="assemblies" id="artcraft-document">Open and edit a local Office file or PDF</See>
      <AttachmentViewer
        open={viewerKind !== null}
        onOpenChange={(open) => { if (!open) setViewerKind(null) }}
        title="Quarterly report.pdf"
        status={viewerKind === 'loading' || viewerKind === 'waiting' ? { kind: 'loading', label: 'Opening the document…' } : viewerKind === 'error' ? { kind: 'error', message: 'This file could not be opened here.' } : { kind: 'ready' }}
        pages={pages}
        zoom={zoom}
        onZoomChange={setZoom}
        rotation={rotation}
        onRotationChange={setRotation}
        onOpenOriginal={() => {}}
        animated={animated}
      />
    </Section>
  )
}
