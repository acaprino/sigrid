// Isolated bench for chat and AI conversation components:
// `Chat`, `Conversation`, `VirtualConversation` (`../../src/virtual`), `Message`, `ResponseFeedback`, `PromptInput`,
// `PromptTemplate`, `ResponseStream`, `ModelSelector`, `ContextMeter`, `ResponseBranches`, `TokenAlternatives`,
// and `Suggestions`.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src/index'
import {
  Avatar,
  Button,
  Cluster,
  Column,
  Heading,
  Input,
  ScrollArea,
  Separator,
  Text,
} from '../../src/primitives'
import {
  ChainOfThought,
  ContextMeter,
  Conversation,
  Dialog,
  formatInquiryAnswer,
  Inquiry,
  MarkdownBlocks,
  PermissionRequest,
  type PermissionDecision,
  type AnswerResult,
  Message,
  ModelSelector,
  PromptInput,
  ResponseBranches,
  ResponseFeedback,
  Suggestions,
  TokenAlternatives,
  type ContextSegment,
  type InquiryDecision,
  type MessageVote,
  type ModelOption,
  type ModelSelection,
  type PromptInputMark,
  type ResponseBranch,
  type Suggestion,
  type TokenPiece,
} from '../../src/components'
import {
  Chat,
  defineChatCard,
  PromptTemplate,
  ResponseStream,
  type ChatHandle,
  type ChatMessage,
  type ResponseBend,
  type ResponseSteer,
  type ResponseStreamStatus,
} from '../../src/assemblies'
import { VirtualConversation, type VirtualConversationHandle } from '../../src/virtual'

const INITIAL_CHAT_MESSAGES: readonly ChatMessage[] = [
  { id: 'm1', from: 'user', text: 'Which invoices are still open?', time: '10:41' },
  {
    id: 'm2',
    from: 'assistant',
    time: '10:42',
    reasoning: 'Checking sent invoices that have no recorded payment yet.',
    reasoningSeconds: 3,
    tools: [
      {
        id: 't1',
        name: 'Search invoices',
        summary: '2 results',
        input: '{ "paid": false }',
        output: '[{ "number": 104 }, { "number": 107 }]',
      },
    ],
    text: 'Two invoices are open:\n\n- **104**, Acme, due Friday\n- **107**, Globex, due next week',
  },
  { id: 'm3', from: 'user', text: 'Send a reminder for 104.', time: '10:43' },
  {
    id: 'm4',
    from: 'assistant',
    text: '',
    tools: [{ id: 't2', name: 'Send email', status: 'error', summary: 'no connection' }],
    error: 'The reminder was not sent',
  },
]

const CHAT_SUGGESTIONS: readonly Suggestion[] = [
  { id: 's1', label: 'What is due this week?', icon: 'date' },
  { id: 's2', label: 'Draft a reminder', icon: 'mail' },
]

const STANDALONE_SUGGESTIONS: readonly Suggestion[] = [
  { id: 'f1', label: 'Summarize blockers', icon: 'tasks' },
  { id: 'f2', label: 'List owners', icon: 'account' },
  { id: 'f3', label: 'Export notes', icon: 'file' },
]

const STANDALONE_TURNS = [
  { id: 'st-1', from: 'user' as const, time: '11:00', text: 'Summarize the Q4 rollout checklist.' },
  {
    id: 'st-2',
    from: 'assistant' as const,
    time: '11:01',
    text: 'Three items remain: canary telemetry, database index backfill, and support handoff.',
  },
  { id: 'st-3', from: 'user' as const, time: '11:02', text: 'Who owns the index backfill?' },
  { id: 'st-4', from: 'assistant' as const, time: '11:02', text: 'Platform team — scheduled for Thursday 09:00 UTC.' },
  { id: 'st-5', from: 'user' as const, time: '11:03', text: 'Any rollback trigger?' },
  { id: 'st-6', from: 'assistant' as const, time: '11:04', text: 'Abort if p95 latency rises above 180 ms for 5 minutes.' },
  { id: 'st-7', from: 'user' as const, time: '11:04', text: 'Confirm support handoff link.' },
  {
    id: 'st-8',
    from: 'assistant' as const,
    time: '11:05',
    text: 'Runbook published and shared with the on-call rotation.',
  },
] as const

const INITIAL_VIRTUAL_COUNT = 120

const MARKS_TEXT = 'Call Ada tomorrow\n'
const MIXED_MARKS: readonly PromptInputMark[] = [
  { start: 9, end: 17 },
  { start: Number.NaN, end: 3 },
  { start: 5, end: 8, color: '#297abc' },
  { start: 0, end: 4, color: '#00857a' },
  { start: 6, end: 12, color: 'red' },
  { start: 17, end: 17 },
  { start: -1, end: 2 },
  { start: 18, end: 30 },
]
const CLIPPED_MARKS: readonly PromptInputMark[] = [
  { start: 0, end: 4 },
  { start: 5, end: 8, color: 'blue' },
]

type MarksMode = 'empty' | 'mixed' | 'clipped' | 'none'

const PROMPT_TEMPLATE_TEXT = 'Summarize {{Document}} for {{Audience}}. Quote {{Document}} when giving figures.'
const PROMPT_TEMPLATE_DEFAULTS = { Document: 'Print estimate', Audience: 'the publisher' } as const

const INITIAL_STREAM_STEER: readonly ResponseSteer[] = [
  { id: 's1', kind: 'steer', text: 'Keep it shorter' },
  { id: 'q1', kind: 'queued', text: 'Draft email to finance' },
  { id: 'q2', kind: 'queued', text: 'List feature flags' },
  { id: 'q3', kind: 'queued', text: 'Add rollback thresholds' },
]
const STREAM_TEXT_STREAMING = 'Roll out behind a flag. Watch error rate '
const STREAM_TEXT_WITH_BEND = 'Roll out behind a flag.\nIn short: flag it first.'
const STREAM_BEND_OFFSET = STREAM_TEXT_WITH_BEND.indexOf('In short:')
const STREAM_BENDS: readonly ResponseBend[] = [{ at: STREAM_BEND_OFFSET, text: 'Keep it shorter' }]
const STREAM_TEXT_DONE = 'Ready to ship.\n```ts\nexport const flag = true\n```\n```\nplain snippet\n```'

const MODEL_OPTIONS: readonly ModelOption[] = [
  {
    value: 'reader',
    label: 'Reader',
    description: 'Short passages · 8,192 tokens',
    efforts: [
      { value: 'low', label: 'Fast' },
      { value: 'high', label: 'Thorough' },
    ],
  },
  {
    value: 'editor',
    label: 'Editor',
    description: 'Long documents · 32,768 tokens',
    efforts: [
      { value: 'quick', label: 'Quick' },
      { value: 'balanced', label: 'Balanced' },
      { value: 'deep', label: 'Deep' },
    ],
  },
  {
    value: 'local',
    label: 'Local',
    description: 'Fixed effort · 4,096 tokens',
  },
]

const INITIAL_BRANCHES: readonly ResponseBranch[] = [
  { id: 'first', label: 'Brief', text: 'Night Atlas launches on 16 May at 18:30. Seats are limited to 70.' },
  {
    id: 'second',
    label: 'Invitation',
    text: 'Join us on 16 May at 18:30 for the first reading of Night Atlas. Reserve one of 70 seats.',
  },
  {
    id: 'third',
    label: 'Reminder',
    text: 'See you at 18:30 on 16 May for Night Atlas. Please bring your booking confirmation.',
  },
]

const TOKEN_WORDING: readonly TokenPiece[] = [
  'Our ',
  {
    id: 'tone',
    label: 'Tone',
    options: [
      { text: 'first', probability: 0.62 },
      { text: 'inaugural', probability: 0.31 },
    ],
  },
  ' edition ',
  {
    id: 'verb',
    label: 'Verb',
    options: [
      { text: 'includes', probability: 0.54 },
      { text: 'contains', probability: 0.38 },
    ],
  },
  ' 800 copies of Night Atlas.',
]

const HIL_INITIAL_MESSAGES: readonly ChatMessage[] = [
  { id: 'h1', from: 'user', text: 'Prepare the Q3 rollout brief.' },
  {
    id: 'h2',
    from: 'assistant',
    reasoningSeconds: 2,
    thoughtSteps: [
      { id: 'hs1', label: 'Scan Q3 milestones', status: 'done', meta: '0.8 s', sources: ['roadmap-q3'] },
      { id: 'hs2', label: 'Check audience scope', status: 'done', meta: '1.2 s' },
    ],
    inquiries: [
      {
        id: 'inq-audience',
        question: 'Who is the primary audience?',
        context: 'Used to set technical depth.',
        placeholder: 'e.g. Engineering leads',
        suggestions: ['Exec team', 'Eng leads'],
        skippable: true,
        changeable: true,
      },
    ],
    text: '',
  },
]

const MULTI_CHOICE_OPTIONS = [
  { value: 'canary', label: 'Canary 5 %', description: 'Internal first' },
  { value: 'flag', label: 'Feature flag', description: 'Fast rollback' },
  { value: 'slo', label: 'SLO alert', description: 'Latency guard' },
] as const

const SIX_REGIONS = [
  { value: 'eu-w', label: 'EU West' },
  { value: 'eu-c', label: 'EU Central' },
  { value: 'eu-s', label: 'EU South' },
  { value: 'us-e', label: 'US East' },
  { value: 'us-w', label: 'US West' },
  { value: 'ap-n', label: 'AP North' },
] as const

const faultCards = {
  broken: defineChatCard<boolean>({
    label: 'Delivery',
    component: ({ data }) => {
      if (data) throw new Error('Expected extension failure')
      return <Text>Restored delivery</Text>
    },
  }),
}

const benchPlugins = [{
  languages: ['sample'],
  render({ code }: { code: string }) {
    if (code === 'fault') throw new Error('Expected plugin failure')
    return <Input aria-label="Plugin draft" />
  },
}]
const receipts = ['queued', 'running', 'done', 'partial', 'failed', 'unknown', 'expired', 'replaced', 'withdrawn'] as const

function ApprovalBench() {
  const chat = React.useRef<ChatHandle>(null)
  const [expires, setExpires] = React.useState<number>()
  const [mode, setMode] = React.useState('wait')
  const [count, setCount] = React.useState(0)
  const [decision, setDecision] = React.useState<PermissionDecision>()
  const [broken, setBroken] = React.useState(false)
  const [reported, setReported] = React.useState('')
  const [held, setHeld] = React.useState(0)
  const [examples, setExamples] = React.useState(false)
  const [prefix, setPrefix] = React.useState(false)
  const [fault, setFault] = React.useState(false)
  const settle = React.useRef<((result: AnswerResult) => void) | undefined>(undefined)
  const reject = React.useRef<(() => void) | undefined>(undefined)
  const messages: ChatMessage[] = [{
    id: 'check', from: 'assistant', text: '', parts: [
      { type: 'permission', id: 'release', title: 'Release the room?', target: 'Arno', reason: 'Room change',
        items: [{ id: 'rate', label: '€140' }], scope: 'now', scopes: [{ id: 'now', label: 'Tonight' }],
        expiresAt: expires, caution: { title: 'The room will be sold again.' }, decision },
      { type: 'text', id: 'tail', text: Array(12).fill('Another offer').join('\n\n') },
      { type: 'card', id: 'delivery', card: 'broken', data: broken },
    ],
  }]
  return <Column data-primary-region="" data-testid="approval-bench">
    <Chat ref={chat} messages={messages} cards={faultCards} busy label="Room" onStop={() => {}} onQueue={() => {}}
      onSend={() => {}} onRetry={() => {}} className="h-152 flex-none" onCardError={(_, info) => setReported(info.id)}
      onRenewPermission={() => setExpires(Date.now() + 180_000)}
      onFollowUpPermission={async (_, __, id) => {
        if (mode === 'wait') return { problem: 'Still offline' }
        setDecision({ allowed: true, status: 'partial', text: id, detail: '**One** update left.' })
      }}
      onAllowPermission={() => {
        setCount(c => c + 1)
        if (mode === 'sync') return
        return new Promise<AnswerResult>((resolve, fail) => { settle.current = resolve; reject.current = fail })
      }} onDenyPermission={async () => { throw Error('Offline') }} />
    <Text>Calls {count} · Holds {held} · Report {reported}</Text>
    <Cluster wrap gap="sm">
      <Button variant="outline" onClick={() => chat.current?.reveal('release')}>Reveal room</Button>
      <Button variant="outline" onClick={() => { setExpires(Date.now() + 60_000); setMode('wait') }}>Start deadline</Button>
      <Button variant="outline" onClick={() => settle.current?.({ problem: 'Sign in again' })}>Reject safely</Button>
      <Button variant="outline" onClick={() => settle.current?.()}>Cancel window</Button>
      <Button variant="outline" onClick={() => reject.current?.()}>Lose response</Button>
      <Button variant="outline" onClick={() => setDecision({ allowed: true, status: 'unknown', text: 'Read it back',
        followUp: { id: 'Checked', label: 'Verify' } })}>Reconcile</Button>
      <Button variant="outline" onClick={() => setMode('sync')}>Use sync</Button>
      <Button variant="outline" onClick={() => setBroken(!broken)}>Toggle fault</Button>
      <Button variant="outline" onClick={() => setExamples(!examples)}>Inspect receipts</Button>
    </Cluster>
    <PermissionRequest title="Cancel the reservation?" holdToAllow allowLabel="Cancel booking"
      caution={{ title: 'This cannot be undone.' }} onAllow={() => setHeld(c => c + 1)} />
    {examples && <Column data-testid="receipt-list">
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        {receipts.map(status => <PermissionRequest key={status} title="Camera Arno"
          decision={{ status, text: 'Arno', allowed: !['expired', 'withdrawn', 'replaced'].includes(status) }} />)}
      </WordsProvider>
      <Button variant="outline" onClick={() => setPrefix(!prefix)}>Insert paragraph</Button>
      <Button variant="outline" onClick={() => setFault(!fault)}>Toggle plugin</Button>
      <MarkdownBlocks plugins={benchPlugins}
        text={(prefix ? 'Earlier paragraph\n\n' : '') + '```sample\n' + (fault ? 'fault' : 'working') + '\n```'} />
    </Column>}
  </Column>
}

const CARDS = {
  quote: defineChatCard<number>({
    label: 'Estimate',
    copyText: amount => 'Total ' + amount,
    component: function Quote({ data }) {
      const draws = React.useRef(0)
      return <Column><Text>Total {data} · render {++draws.current}</Text><Input aria-label="Reference" /></Column>
    },
  }),
}

function PartsBench() {
  const [draft, setDraft] = React.useState('')
  const [result, setResult] = React.useState('')
  const [error, setError] = React.useState('')
  const messages = React.useMemo<ChatMessage[]>(() => [{
    id: 'ordered', from: 'assistant', text: '', time: '12:00', parts: [
      { type: 'text', id: '1', text: 'Offer' },
      { type: 'card', card: 'quote', id: '2', data: 25 },
      { type: 'text', id: '3', text: 'Includes delivery' },
      { type: 'permission', id: '4', title: 'Confirm estimate?', decision: result ? { allowed: true, text: result } : null },
      { type: 'card', card: 'constructor', id: '5', data: 'private value' },
    ],
  }], [result])
  return <Column data-primary-region="" data-testid="parts-bench">
    <Chat cards={CARDS} messages={messages} draft={draft} onDraftChange={setDraft} onSend={() => {}}
      onRetry={() => {}} onVote={() => {}} onAllowPermission={() => setResult('Sent ' + draft)}
      onCardError={(_, info) => setError(info.messageId + '/' + info.id)} className="h-128" />
    <Text>{error}</Text>
  </Column>
}

function ExtensionBench() {
  const [before, setBefore] = React.useState(false)
  const [sends, setSends] = React.useState(0)
  const complete = React.useRef<() => void>(undefined)
  return <Column data-testid="extension-bench">
    <MarkdownBlocks text={(before ? 'Intro\n\n' : '') + '```demo\nexample\n```'}
      plugins={[{ languages: ['demo'], render: () => <Input aria-label="Draft" /> }]} />
    <Button variant="outline" onClick={() => setBefore(true)}>Insert paragraph</Button>
    <Inquiry question="Which folder?" defaultValue="Inbox" onSubmit={() => {
      setSends(count => count + 1)
      return new Promise<void>(resolve => { complete.current = resolve })
    }} />
    <Button variant="outline" onClick={() => complete.current?.()}>Complete {sends}</Button>
  </Column>
}

export default function ChatBench() {
  // 1. Full Chat assembly state
  const chatSeqRef = React.useRef(10)
  const [chatMessages, setChatMessages] = React.useState<readonly ChatMessage[]>(INITIAL_CHAT_MESSAGES)
  const [chatBusy, setChatBusy] = React.useState(false)
  const [pendingAssistantId, setPendingAssistantId] = React.useState<string | null>(null)
  const [chatStoppedCount, setChatStoppedCount] = React.useState(0)
  const [chatRetryCount, setChatRetryCount] = React.useState(0)

  // 2. Standalone Conversation, Message, ResponseFeedback & Suggestions state
  const [standaloneVote, setStandaloneVote] = React.useState<MessageVote | null>(null)
  const [standaloneRetryCount, setStandaloneRetryCount] = React.useState(0)
  const [pickedSuggestion, setPickedSuggestion] = React.useState('none')

  // 3. VirtualConversation state
  const virtualRef = React.useRef<VirtualConversationHandle>(null)
  const [virtualCount, setVirtualCount] = React.useState(INITIAL_VIRTUAL_COUNT)

  // 4. Standalone PromptInput state (marks/mirror & enter="newline")
  const [marksMode, setMarksMode] = React.useState<MarksMode>('empty')
  const [marksSubmits, setMarksSubmits] = React.useState(0)
  const [linesReadOnly, setLinesReadOnly] = React.useState(false)
  const [linesSubmitted, setLinesSubmitted] = React.useState<readonly string[]>([])
  const [linesSubmittedNow, setLinesSubmittedNow] = React.useState<readonly string[]>([])

  // 5. PromptTemplate state
  const [usedPrompt, setUsedPrompt] = React.useState('')

  // 6. ResponseStream state (English + Italian)
  const [streamStatus, setStreamStatus] = React.useState<ResponseStreamStatus>('streaming')
  const [streamText, setStreamText] = React.useState(STREAM_TEXT_STREAMING)
  const [streamError, setStreamError] = React.useState<string | undefined>(undefined)
  const [streamBends, setStreamBends] = React.useState<readonly ResponseBend[] | undefined>(undefined)
  const [streamSteer, setStreamSteer] = React.useState<readonly ResponseSteer[]>(INITIAL_STREAM_STEER)
  const [streamMeta, setStreamMeta] = React.useState<{ ms: number; tokens: number } | undefined>(undefined)
  const [guardModalOpen, setGuardModalOpen] = React.useState(false)
  const [draftBoxValue, setDraftBoxValue] = React.useState('')
  const [streamStops, setStreamStops] = React.useState(0)
  const [streamContinues, setStreamContinues] = React.useState(0)
  const [streamRetries, setStreamRetries] = React.useState(0)
  const [streamDismisses, setStreamDismisses] = React.useState(0)
  const [streamRegenerates, setStreamRegenerates] = React.useState(0)
  const [streamCopied, setStreamCopied] = React.useState('')
  const [removedSteerIds, setRemovedSteerIds] = React.useState<readonly string[]>([])
  const [italianStops, setItalianStops] = React.useState(0)

  // 7. ModelSelector + ContextMeter state
  const [modelSelection, setModelSelection] = React.useState<ModelSelection>({ model: 'reader', effort: 'high' })
  const [compacted, setCompacted] = React.useState(false)
  const [overLimit, setOverLimit] = React.useState(false)

  // 8. ResponseBranches state
  const [branches, setBranches] = React.useState<readonly ResponseBranch[]>(INITIAL_BRANCHES)
  const [activeBranchId, setActiveBranchId] = React.useState('second')

  // 9. TokenAlternatives state
  const [tokenChoices, setTokenChoices] = React.useState<Record<string, number>>({})
  const [tokenText, setTokenText] = React.useState('Our first edition includes 800 copies of Night Atlas.')

  // 10. Agent Chat with ChainOfThought, while-busy steering, and HIL Inquiry state
  const [hilMessages, setHilMessages] = React.useState<readonly ChatMessage[]>(HIL_INITIAL_MESSAGES)
  const [hilBusy, setHilBusy] = React.useState(false)
  const [hilSteer, setHilSteer] = React.useState<readonly ResponseSteer[]>([])
  const [hilQueues, setHilQueues] = React.useState(0)
  const [hilSteers, setHilSteers] = React.useState(0)
  const [hilStops, setHilStops] = React.useState(0)
  const [hilAnswers, setHilAnswers] = React.useState(0)
  const [hilSkips, setHilSkips] = React.useState(0)
  const [multiDecision, setMultiDecision] = React.useState<InquiryDecision | null>(null)
  const [regionDecision, setRegionDecision] = React.useState<InquiryDecision | null>(null)
  const [itDecision, setItDecision] = React.useState<InquiryDecision | null>(null)

  const handleChatSend = React.useCallback((text: string) => {
    const userId = `u-${++chatSeqRef.current}`
    const assistantId = `a-${++chatSeqRef.current}`
    setChatMessages((prev) => [
      ...prev,
      { id: userId, from: 'user', text, time: '10:44' },
      { id: assistantId, from: 'assistant', text: '', reasoning: 'Reading the request…' },
    ])
    setPendingAssistantId(assistantId)
    setChatBusy(true)
  }, [])

  const handleFinishChatReply = React.useCallback(() => {
    if (!pendingAssistantId) return
    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === pendingAssistantId
          ? {
              ...m,
              reasoning: 'Verified open invoices and drafted a follow-up summary.',
              reasoningSeconds: 2,
              text: 'Invoice **104** is due Friday and ready for a follow-up.',
              time: '10:45',
            }
          : m,
      ),
    )
    setPendingAssistantId(null)
    setChatBusy(false)
  }, [pendingAssistantId])

  const handleChatStop = React.useCallback(() => {
    setChatBusy(false)
    setPendingAssistantId(null)
    setChatStoppedCount((n) => n + 1)
  }, [])

  const handleChatRetry = React.useCallback((message: ChatMessage) => {
    setChatRetryCount((n) => n + 1)
    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === message.id
          ? {
              ...m,
              error: undefined,
              text: 'Reminder queued for invoice **104**.',
              time: '10:46',
            }
          : m,
      ),
    )
  }, [])

  const handleChatVote = React.useCallback((message: ChatMessage, vote: MessageVote | null) => {
    setChatMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, vote } : m)))
  }, [])

  const enterStreamStreaming = React.useCallback(() => {
    setStreamStatus('streaming')
    setStreamText(STREAM_TEXT_STREAMING)
    setStreamError(undefined)
    setStreamBends(undefined)
    setStreamMeta(undefined)
  }, [])

  const enterStreamStopped = React.useCallback(() => {
    setStreamStatus('stopped')
    setStreamText(STREAM_TEXT_WITH_BEND)
    setStreamError(undefined)
    setStreamBends(STREAM_BENDS)
    setStreamMeta(undefined)
  }, [])

  const handleStreamStop = React.useCallback(() => {
    setStreamStops((n) => n + 1)
    enterStreamStopped()
  }, [enterStreamStopped])

  const enterStreamFailed = React.useCallback((withError: boolean) => {
    setStreamStatus('failed')
    setStreamText(STREAM_TEXT_WITH_BEND)
    setStreamBends(undefined)
    setStreamMeta(undefined)
    setStreamError(withError ? 'Rate limit – the model is busy.' : undefined)
  }, [])

  const enterStreamDone = React.useCallback(() => {
    setStreamStatus('done')
    setStreamText(STREAM_TEXT_DONE)
    setStreamError(undefined)
    setStreamBends(undefined)
    setStreamMeta({ ms: 6400, tokens: 182 })
  }, [])

  const marksValue = marksMode === 'empty' || marksMode === 'mixed' ? MARKS_TEXT : 'Call'
  const activeMarks: readonly PromptInputMark[] | undefined =
    marksMode === 'empty'
      ? []
      : marksMode === 'mixed'
        ? MIXED_MARKS
        : marksMode === 'clipped'
          ? CLIPPED_MARKS
          : undefined

  const contextLimit = modelSelection.model === 'reader' ? 8192 : modelSelection.model === 'editor' ? 32768 : 4096
  const contextSegments: readonly ContextSegment[] = React.useMemo(
    () => [
      { label: 'Instructions', tokens: 512 },
      { label: 'Conversation', tokens: compacted ? 460 : overLimit ? contextLimit + 240 : 3200 },
      { label: 'Documents', tokens: 1920 },
    ],
    [compacted, overLimit, contextLimit],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Chat bench</Heading>
        <Text variant="muted" data-testid="chat-telemetry">
          {`chatMsgs:${chatMessages.length} chatBusy:${String(chatBusy)} chatStops:${chatStoppedCount} chatRetries:${chatRetryCount} standaloneVote:${standaloneVote ?? 'none'} standaloneRetry:${standaloneRetryCount} suggestion:${pickedSuggestion} vCount:${virtualCount} marksMode:${marksMode} marksSub:${marksSubmits} linesSub:${linesSubmitted.map((s) => s.replace(/\n/g, '\\n')).join('|') || 'none'} linesNow:${linesSubmittedNow.map((s) => s.replace(/\n/g, '\\n')).join('|') || 'none'} stream:${streamStatus} sStops:${streamStops} sCont:${streamContinues} sRetry:${streamRetries} sDismiss:${streamDismisses} sRegen:${streamRegenerates} sRemoved:${removedSteerIds.join(',') || 'none'} sCopiedLen:${streamCopied.length} itStops:${italianStops} model:${modelSelection.model}:${modelSelection.effort ?? 'none'} compact:${String(compacted)} branch:${activeBranchId} hilBusy:${String(hilBusy)} hilQ:${hilQueues} hilSt:${hilSteers} hilAns:${hilAnswers} hilSkip:${hilSkips} hilStop:${hilStops} reg:${regionDecision ? 'set' : 'none'} itInq:${itDecision ? 'set' : 'none'}`}
        </Text>
      </Column>

      {/* 1. Full Chat assembly inside a scrollable padded preview so composer focus halo never clips */}
      <Column as="section" gap="md" data-testid="chat-section" data-primary-region="">
        <Heading level={2}>Full chat</Heading>
        <ScrollArea aria-label="Chat preview" pad="sm">
          <Chat
            label="Invoice assistant"
            assistantName="Atlas"
            messages={chatMessages}
            busy={chatBusy}
            onSend={handleChatSend}
            onStop={handleChatStop}
            onRetry={handleChatRetry}
            onVote={handleChatVote}
            suggestions={CHAT_SUGGESTIONS}
            placeholder="Ask about the invoices"
            maxLength={240}
            className="h-96"
          />
        </ScrollArea>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" disabled={!chatBusy} onClick={handleFinishChatReply}>
            Finish chat reply
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 2. Standalone Conversation, Message, ResponseFeedback and Suggestions */}
      <Column as="section" gap="md" data-testid="conversation-section">
        <Heading level={2}>Conversation, message and feedback</Heading>
        <Conversation label="Standalone thread" className="h-56 flex-none">
          {STANDALONE_TURNS.map((turn, idx) => (
            <Message
              key={turn.id}
              from={turn.from}
              name={turn.from === 'assistant' ? 'Atlas' : undefined}
              avatar={turn.from === 'assistant' ? <Avatar name="Atlas" size="sm" /> : undefined}
              time={turn.time}
              copyText={turn.from === 'assistant' && idx === STANDALONE_TURNS.length - 1 ? turn.text : undefined}
              onRetry={
                turn.from === 'assistant' && idx === STANDALONE_TURNS.length - 1
                  ? () => setStandaloneRetryCount((n) => n + 1)
                  : undefined
              }
            >
              {turn.text}
            </Message>
          ))}
        </Conversation>
        <Cluster gap="sm" align="center" wrap data-testid="standalone-feedback-row">
          <Text variant="note">Standalone feedback</Text>
          <ResponseFeedback value={standaloneVote} onValueChange={setStandaloneVote} />
        </Cluster>
        <Suggestions
          label="Quick follow-ups"
          items={STANDALONE_SUGGESTIONS}
          onSelect={(item) => setPickedSuggestion(item.id)}
        />
      </Column>

      <Separator decorative />

      {/* 3. VirtualConversation (120 turns, opens at end, imperative scrollToStart/Index/End) */}
      <Column as="section" gap="md" data-testid="virtual-conversation-section">
        <Heading level={2}>Virtual conversation</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => virtualRef.current?.scrollToStart()}>
            Scroll to start
          </Button>
          <Button variant="outline" size="sm" onClick={() => virtualRef.current?.scrollToIndex(39, 'start')}>
            Jump to #40
          </Button>
          <Button variant="outline" size="sm" onClick={() => virtualRef.current?.scrollToEnd()}>
            Scroll to end
          </Button>
          <Button variant="outline" size="sm" onClick={() => setVirtualCount((n) => n + 1)}>
            Append virtual turn
          </Button>
        </Cluster>
        <VirtualConversation
          ref={virtualRef}
          label="Archived conversation"
          count={virtualCount}
          rowKey={(index) => `vturn-${index}`}
          estimateSize={84}
          overscan={5}
          className="h-64 flex-none"
        >
          {(index) => (
            <Message from={index % 2 === 0 ? 'user' : 'assistant'} time={`12:${String(index % 60).padStart(2, '0')}`}>
              {`Virtual turn #${index + 1}: rollout verification note for milestone ${index + 1}.`}
            </Message>
          )}
        </VirtualConversation>
      </Column>

      <Separator decorative />

      {/* 4. Standalone PromptInput: marks/mirror overlay & enter="newline" + readOnly */}
      <Column as="section" gap="md" data-testid="prompt-input-section">
        <Heading level={2}>Prompt input modes</Heading>

        <Column gap="sm" data-testid="prompt-marks-region" data-primary-region="">
          <Heading level={3}>Marks mirror overlay</Heading>
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={marksMode === 'empty'}
              onClick={() => setMarksMode('empty')}
            >
              Marks: empty
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={marksMode === 'mixed'}
              onClick={() => setMarksMode('mixed')}
            >
              Marks: mixed
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={marksMode === 'clipped'}
              onClick={() => setMarksMode('clipped')}
            >
              Marks: clipped
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={marksMode === 'none'}
              onClick={() => setMarksMode('none')}
            >
              Marks: none
            </Button>
          </Cluster>
          <PromptInput
            label="Marked message"
            value={marksValue}
            onValueChange={() => {}}
            marks={activeMarks}
            onSubmit={() => setMarksSubmits((n) => n + 1)}
          />
        </Column>

        <Column gap="sm" data-testid="prompt-lines-region" data-primary-region="">
          <Heading level={3}>Line capture composer</Heading>
          <Cluster gap="sm" align="center" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={linesReadOnly}
              onClick={() => setLinesReadOnly((v) => !v)}
            >
              Toggle read-only
            </Button>
            <Text id="capture-keys" variant="caption">
              Enter adds a line; Ctrl+Enter sends; Ctrl+Shift+Enter sends immediately.
            </Text>
          </Cluster>
          <PromptInput
            label="Line message"
            enter="newline"
            defaultValue="Buy milk"
            describedBy="capture-keys"
            readOnly={linesReadOnly}
            onSubmit={(text) => setLinesSubmitted((prev) => [...prev, text])}
            onSubmitNow={(text) => setLinesSubmittedNow((prev) => [...prev, text])}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 5. PromptTemplate */}
      <Column as="section" gap="md" data-testid="prompt-template-section">
        <Heading level={2}>Prompt template</Heading>
        <PromptTemplate
          template={PROMPT_TEMPLATE_TEXT}
          defaults={PROMPT_TEMPLATE_DEFAULTS}
          onUse={setUsedPrompt}
        />
        <Text variant="note" data-testid="prompt-template-output">
          {usedPrompt ? `Used: ${usedPrompt}` : 'Used: none'}
        </Text>
      </Column>

      <Separator decorative />

      {/* 6. ResponseStream: all 4 states, steer chips, Esc guards, bend, Dismiss, Copy/Regenerate, Italian words */}
      <Column as="section" gap="md" data-testid="response-stream-section">
        <Heading level={2}>Response stream</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={enterStreamStreaming}>
            Stream: streaming
          </Button>
          <Button variant="outline" size="sm" onClick={enterStreamStopped}>
            Stream: stopped
          </Button>
          <Button variant="outline" size="sm" onClick={() => enterStreamFailed(false)}>
            Stream: failed
          </Button>
          <Button variant="outline" size="sm" onClick={() => enterStreamFailed(true)}>
            Stream: late error
          </Button>
          <Button variant="outline" size="sm" onClick={enterStreamDone}>
            Stream: done
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setStreamText((prev) => `${prev}slo`)}
          >
            Append partial word
          </Button>
          <Button variant="outline" size="sm" onClick={() => setGuardModalOpen(true)}>
            Open guard modal
          </Button>
        </Cluster>

        <Input
          aria-label="Draft box"
          placeholder="Esc inside input never stops stream"
          short="md"
          value={draftBoxValue}
          onChange={(event) => setDraftBoxValue(event.target.value)}
        />

        <Dialog
          open={guardModalOpen}
          onOpenChange={setGuardModalOpen}
          title="Settings modal"
          description="Escape closes this modal without stopping the streaming response."
        >
          <Button variant="outline" size="sm" onClick={() => setGuardModalOpen(false)}>
            Close settings
          </Button>
        </Dialog>

        <div data-testid="response-stream-en">
          <ResponseStream
            agent={{ id: 'atlas', name: 'Atlas', color: 'teal' }}
            text={streamText}
            status={streamStatus}
            error={streamError}
            steer={streamStatus === 'streaming' ? streamSteer : undefined}
            bends={streamBends}
            meta={streamMeta}
            onStop={handleStreamStop}
            onContinue={() => setStreamContinues((n) => n + 1)}
            onRetry={() => setStreamRetries((n) => n + 1)}
            onDismiss={() => setStreamDismisses((n) => n + 1)}
            onRemoveSteer={(id) => {
              setRemovedSteerIds((prev) => [...prev, id])
              setStreamSteer((prev) => prev.filter((chip) => chip.id !== id))
            }}
            onCopy={setStreamCopied}
            onRegenerate={() => setStreamRegenerates((n) => n + 1)}
          />
        </div>

        <div data-testid="response-stream-it">
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <ResponseStream
              agent={{ id: 'atlas', name: 'Atlas' }}
              text=""
              status="streaming"
              escToStop={false}
              onStop={() => setItalianStops((n) => n + 1)}
            />
          </WordsProvider>
        </div>
      </Column>

      <Separator decorative />

      {/* 7. ModelSelector and ContextMeter */}
      <Column as="section" gap="md" data-testid="model-context-section">
        <Heading level={2}>Model selector and context meter</Heading>
        <ModelSelector
          models={MODEL_OPTIONS}
          value={modelSelection}
          onValueChange={setModelSelection}
        />
        <ContextMeter
          limit={contextLimit}
          defaultOpen
          segments={contextSegments}
          onCompact={compacted ? undefined : () => setCompacted(true)}
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={overLimit}
            onClick={() => {
              setCompacted(false)
              setOverLimit((v) => !v)
            }}
          >
            Toggle over-limit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCompacted(false)
              setOverLimit(false)
            }}
          >
            Reset context
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 8. ResponseBranches */}
      <Column as="section" gap="md" data-testid="response-branches-section">
        <Heading level={2}>Response branches</Heading>
        <ResponseBranches
          branches={branches}
          value={activeBranchId}
          onValueChange={setActiveBranchId}
          onFeedback={(id, vote) =>
            setBranches((prev) => prev.map((branch) => (branch.id === id ? { ...branch, vote } : branch)))
          }
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={branches.length > INITIAL_BRANCHES.length}
            onClick={() =>
              setBranches((prev) =>
                prev.length > INITIAL_BRANCHES.length
                  ? prev.slice(0, INITIAL_BRANCHES.length)
                  : [...prev, ...Array.from({ length: 9 }, (_, index) => ({ id: `draft-${index}`, label: 'Draft', text: 'Night Atlas, 16 May.' }))],
              )
            }
          >
            Nine more versions
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 9. TokenAlternatives */}
      <Column as="section" gap="md" data-testid="token-alternatives-section">
        <Heading level={2}>Token alternatives</Heading>
        <TokenAlternatives
          pieces={TOKEN_WORDING}
          value={tokenChoices}
          onValueChange={(choices, text) => {
            setTokenChoices(choices)
            setTokenText(text)
          }}
        />
        <Text variant="note" data-testid="token-alternatives-output">
          {tokenText}
        </Text>
      </Column>

      <Separator decorative />

      {/* 10. Agent Chat with ChainOfThought, while-busy steering/queueing, and HIL Inquiry */}
      <Column as="section" gap="md" data-testid="agent-chat-hil-section">
        <Heading level={2}>Agent chat, CoT and HIL</Heading>

        <Column gap="sm" data-testid="hil-chat-region" data-primary-region="">
          <ScrollArea aria-label="Agent chat preview" pad="sm">
            <Chat
              label="Rollout agent"
              assistantName="Atlas"
              messages={hilMessages}
              busy={hilBusy}
              steer={hilSteer}
              onSend={(text) => {
                setHilMessages((prev) => [
                  ...prev,
                  { id: `hu-${prev.length + 1}`, from: 'user', text },
                  {
                    id: `ha-${prev.length + 2}`,
                    from: 'assistant',
                    text: '',
                    thoughtSteps: [
                      { id: 'live-1', label: 'Analyze constraints', status: 'done', meta: '0.5 s' },
                      { id: 'live-2', label: 'Draft rollout matrix', status: 'running' },
                    ],
                  },
                ])
                setHilBusy(true)
              }}
              onQueue={(text) => {
                setHilQueues((n) => n + 1)
                setHilSteer((prev) => [...prev, { id: `hq-${prev.length + 1}`, kind: 'queued', text }])
              }}
              onSteer={(text, queuedId) => {
                setHilSteers((n) => n + 1)
                setHilSteer((prev) =>
                  queuedId
                    ? prev.map((c) => (c.id === queuedId ? { ...c, kind: 'steer' } : c))
                    : [...prev, { id: `hs-${prev.length + 1}`, kind: 'steer', text }],
                )
                setHilMessages((prev) =>
                  prev.map((m, idx) =>
                    idx === prev.length - 1 && m.from === 'assistant'
                      ? { ...m, steers: [...(m.steers ?? []), { id: `bend-${(m.steers?.length ?? 0) + 1}`, text }] }
                      : m,
                  ),
                )
              }}
              onRemoveSteer={(id) => setHilSteer((prev) => prev.filter((c) => c.id !== id))}
              onStop={() => {
                setHilBusy(false)
                setHilStops((n) => n + 1)
              }}
              onAnswerInquiry={(message, inquiry, answer) => {
                const summary = formatInquiryAnswer(answer)
                setHilAnswers((n) => n + 1)
                setHilMessages((prev) =>
                  prev.map((m) =>
                    m.id === message.id
                      ? {
                          ...m,
                          inquiries: (m.inquiries ?? []).map((i) =>
                            i.id === inquiry.id ? { ...i, decision: { answered: true, text: summary } } : i,
                          ),
                          text: `Brief tailored for **${summary}**.`,
                          time: '11:10',
                        }
                      : m,
                  ),
                )
              }}
              onSkipInquiry={(message, inquiry) => {
                setHilSkips((n) => n + 1)
                setHilMessages((prev) =>
                  prev.map((m) =>
                    m.id === message.id
                      ? {
                          ...m,
                          inquiries: (m.inquiries ?? []).map((i) =>
                            i.id === inquiry.id ? { ...i, decision: { answered: false, text: 'Skipped' } } : i,
                          ),
                          text: 'Brief drafted with default assumptions.',
                          time: '11:10',
                        }
                      : m,
                  ),
                )
              }}
              onChangeInquiry={(message, inquiry) => {
                setHilMessages((prev) =>
                  prev.map((m) =>
                    m.id === message.id
                      ? {
                          ...m,
                          inquiries: (m.inquiries ?? []).map((i) => (i.id === inquiry.id ? { ...i, decision: null } : i)),
                        }
                      : m,
                  ),
                )
              }}
              placeholder="Ask or steer the rollout agent"
              className="h-96"
            />
          </ScrollArea>
        </Column>

        <PartsBench />
        <ApprovalBench />
        <ExtensionBench />
        <Column gap="sm" data-testid="hil-standalone-choices">
          <Heading level={3}>Choice and custom inquiries</Heading>
          <Inquiry
            question="Select rollout safeguards"
            options={MULTI_CHOICE_OPTIONS}
            multiple
            allowCustom
            defaultSelected={['canary', 'canary']}
            decision={multiDecision}
            onSubmit={(answer) => setMultiDecision({ answered: true, text: formatInquiryAnswer(answer) })}
            onChange={() => setMultiDecision(null)}
          />
          <Inquiry
            question="Choose target region"
            options={SIX_REGIONS}
            defaultSelected={['missing', 'eu-c', 'eu-w']}
            decision={regionDecision}
            onSubmit={(answer) => setRegionDecision({ answered: true, text: formatInquiryAnswer(answer) })}
            onChange={() => setRegionDecision(null)}
          />
        </Column>

        <Column data-testid="hil-partial-handlers" data-primary-region="">
          <Chat
            onSend={() => {}}
            onDenyPermission={() => {}}
            messages={[{
              id: 'paused', from: 'assistant', text: '',
              thoughtSteps: [{ id: 'step', label: 'Checking', status: 'running' }],
              inquiries: [{ id: 'i', question: 'Where?', defaultValue: 'Here' }],
              permissions: [{ id: 'p', title: 'May I send?', allowLabel: 'Approve', denyLabel: 'Decline' }],
            }]}
            className="h-128"
          />
        </Column>

        <div data-testid="hil-italian">
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <Column gap="sm">
              <ChainOfThought
                seconds={3}
                steps={[
                  { id: 'it-1', label: 'Verifica fatture aperte', meta: '1,2 s' },
                  { id: 'it-2', label: 'Prepara sintesi', meta: '1,8 s' },
                ]}
              />
              <Inquiry
                question="Quale tono preferisci?"
                decision={itDecision}
                onSubmit={(answer) => setItDecision({ answered: true, text: formatInquiryAnswer(answer) })}
                onSkip={() => setItDecision({ answered: false, text: '' })}
                onChange={() => setItDecision(null)}
              />
            </Column>
          </WordsProvider>
        </div>
      </Column>
    </Column>
  )
}
