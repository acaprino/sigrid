// Live interactive showcase for `@acaprino/sigrid/generative`: progressive top-down streaming in `GenerativeSurface`,
// inline ```sigrid-ui Markdown fences inside `Chat` via `generativePlugin`, optional `/chart` extension with
// `createGenerativeCharts`, and R1-R14 + ADHD auto-normalization with `ConfirmDialog` host/Tauri action gating.
import * as React from 'react'
import { BarChart } from '../src/chart'
import { Badge, Button, Cluster, Column, Text } from '../src/primitives'
import { Chat, type ChatMessage } from '../src/assemblies'
import {
  GenerativeSurface,
  SIGRID_GENERATIVE,
  createGenerativeCharts,
  extendGenerativeLibrary,
  generativePlugin,
  type GenerativeActionEvent,
} from '../src/generative'
import { Row, Section, See } from './parts'

const CHART_LIBRARY = extendGenerativeLibrary(
  SIGRID_GENERATIVE,
  createGenerativeCharts({ BarChart }),
)

const STREAM_LINES = [
  'root = Column([kpis, trend, approval])',
  'kpis = Grid([m1, m2], columns=2)',
  'm1 = Metric("Net revenue", "€24,800", delta="+14.2%", direction="up", caption="vs last month", sparkline=[16, 18, 17, 21, 23, 25])',
  'm2 = Metric("Pending payouts", "3", delta="Due Friday", direction="flat", caption="Studio & print partners")',
  'trend = Card([chart], title="Quarterly breakdown", badge="Q4")',
  'chart = BarChart(label="Quarterly revenue", xKey="quarter", height=180, data=[{ quarter: "Q1", eur: 16200 }, { quarter: "Q2", eur: 19400 }, { quarter: "Q3", eur: 21700 }, { quarter: "Q4", eur: 24800 }], series=[{ key: "eur", label: "Revenue (€)" }])',
  'approval = Card([form], title="Release payout batch", description="Dispatches signed Tauri IPC command after review")',
  'form = Form([tier, notify, memo], intent="payouts.release", submit="Release payouts")',
  'tier = ChoiceField("schedule", "Settlement window", [{ value: "instant", label: "Instant SEPA", note: "Arrives in under 10 seconds", detail: "€0" }, { value: "endOfDay", label: "End of day", note: "Batched at 18:00 CET", detail: "€0" }], defaultValue="instant")',
  'notify = SwitchField("notifyPartners", "Email receipts to partners", defaultValue=true)',
  'memo = TextField("memo", "Audit note", placeholder="Optional reference for ledger")',
]

const FULL_STREAM_CODE = STREAM_LINES.join('\n')

const CHAT_INITIAL: readonly ChatMessage[] = [
  {
    id: 'u-1',
    from: 'user',
    text: 'Check the staging build health and give me a rollback control if error rate spiked.',
    time: '14:48',
  },
  {
    id: 'a-1',
    from: 'assistant',
    time: '14:48',
    text: [
      'Staging error rate rose to **2.4%** on `eu-west` after build `0.53.0-rc2`. Review the affected services below before rolling back:',
      '',
      '```sigrid-ui',
      'root = Card([notice, services, actions], title="Build 0.53.0-rc2", badge="Degraded", badgeTone="warning")',
      'notice = Note("Checkout worker latency above threshold", "p95 jumped from 110 ms to 430 ms over the last 15 minutes.", tone="warning")',
      'services = DescriptionList([{ name: "Desktop updater", value: "Healthy (0.02%)" }, { name: "Checkout worker", value: "430 ms p95 (2.4% errors)" }, { name: "Artifact hash", value: "sha256:9f4c2a1b", code: true }])',
      'actions = Cluster([rollback, inspect], justify="end")',
      'inspect = Button("Inspect logs", "logs.open", values={ service: "checkout" })',
      'rollback = Button("Roll back to 0.52.4", "release.rollback", destructive=true, confirm="Roll back staging to 0.52.4?", confirmDescription="Active staging sessions will reconnect to 0.52.4 within 15 seconds.")',
      '```',
    ].join('\n'),
  },
]

const GUARDRAIL_CODE = [
  'root = Card([innerCard, manyChoices, extraButtons], title="Outer raised card", description="R3, R4 and ADHD <= 5 choice normalization")',
  'innerCard = Card([nestedMetric], title="Nested card flattened to Section (R4)", badge="Normalized")',
  'nestedMetric = Metric("Memory footprint", "41 MB", delta="-6 MB", direction="down", tone="success")',
  'manyChoices = ChoiceField("region", "Target region (7 choices compacted to Select)", [',
  '  { value: "eu-central", label: "Frankfurt" },',
  '  { value: "eu-west", label: "Dublin" },',
  '  { value: "eu-south", label: "Milan" },',
  '  { value: "us-east", label: "Virginia" },',
  '  { value: "us-west", label: "Oregon" },',
  '  { value: "ap-northeast", label: "Tokyo" },',
  '  { value: "ap-southeast", label: "Singapore" }',
  '])',
  'extraButtons = Cluster([b1, b2])',
  'b1 = Button("Save configuration", "config.save", primary=true)',
  'b2 = Button("Second primary demoted (R3)", "config.export", primary=true)',
].join('\n')

function formatEvent(event: GenerativeActionEvent | null): string {
  if (!event) return 'No action triggered yet'
  return `${event.intent} (${event.part}${event.confirmed ? ', confirmed' : ''}) → ${JSON.stringify(event.values)}`
}

function LiveStreamingDemo({ animated }: { animated: boolean }) {
  const [lineCount, setLineCount] = React.useState(STREAM_LINES.length)
  const [playing, setPlaying] = React.useState(false)
  const [lastAction, setLastAction] = React.useState<GenerativeActionEvent | null>(null)

  React.useEffect(() => {
    if (!playing) return
    if (lineCount >= STREAM_LINES.length) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => {
      setLineCount((c) => Math.min(STREAM_LINES.length, c + 1))
    }, 260)
    return () => clearTimeout(timer)
  }, [playing, lineCount])

  const code = STREAM_LINES.slice(0, lineCount).join('\n')
  const streaming = playing || lineCount < STREAM_LINES.length

  return (
    <div data-sample="generative-live" className="flex w-full max-w-2xl flex-col gap-4">
      <Cluster justify="between" gap="sm">
        <Cluster gap="xs">
          <Button
            variant="outline"
            size="sm"
            animated={animated}
            onClick={() => {
              setLineCount(1)
              setPlaying(true)
            }}
          >
            Replay stream
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={lineCount >= STREAM_LINES.length}
            animated={animated}
            onClick={() => {
              setPlaying(false)
              setLineCount((c) => Math.min(STREAM_LINES.length, c + 1))
            }}
          >
            Step line
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={lineCount === STREAM_LINES.length && !playing}
            animated={animated}
            onClick={() => {
              setPlaying(false)
              setLineCount(STREAM_LINES.length)
            }}
          >
            Finish
          </Button>
        </Cluster>
        <Badge variant="secondary" tone={streaming ? 'spot' : 'success'}>
          {streaming ? `Streaming ${lineCount}/${STREAM_LINES.length}` : 'Ready'}
        </Badge>
      </Cluster>

      <GenerativeSurface
        code={lineCount === STREAM_LINES.length ? FULL_STREAM_CODE : code}
        streaming={streaming}
        library={CHART_LIBRARY}
        animated={animated}
        onAction={setLastAction}
      />

      <Text as="p" variant="note" mono>
        {formatEvent(lastAction)}
      </Text>
    </div>
  )
}

function ChatFenceDemo({ animated }: { animated: boolean }) {
  const [messages, setMessages] = React.useState<readonly ChatMessage[]>(CHAT_INITIAL)
  const [lastAction, setLastAction] = React.useState<GenerativeActionEvent | null>(null)

  const plugins = React.useMemo(
    () => [
      generativePlugin({
        animated,
        onAction: (event) => setLastAction(event),
      }),
    ],
    [animated],
  )

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex h-[32rem] flex-col rounded-lg border border-line p-3">
        <Chat
          messages={messages}
          plugins={plugins}
          animated={animated}
          onSend={(text) =>
            setMessages((prev) => [
              ...prev,
              { id: `u-${prev.length + 1}`, from: 'user', text, time: '14:49' },
            ])
          }
        />
      </div>
      <Text as="p" variant="note" mono>
        {formatEvent(lastAction)}
      </Text>
    </div>
  )
}

export function GenerativeUIShowcase({ animated }: { animated: boolean }) {
  const [guardAction, setGuardAction] = React.useState<GenerativeActionEvent | null>(null)

  return (
    <Section
      id="generative-ui"
      title="GenerativeSurface"
      icon="ai"
      example={<LiveStreamingDemo animated={animated} />}
      note="Sigrid's zero-dependency streaming generative UI runtime (@acaprino/sigrid/generative), inspired by OpenUI Lang. Models stream top-down variable bindings (root = Column([kpis, form])) that resolve progressively as lines arrive — either inside a standalone GenerativeSurface or embedded in Chat and MarkdownBlocks via generativePlugin and ```sigrid-ui fences. Every tree renders authentic Sigrid components in the active theme, icon pack, MotionProvider and Tauri native host while auto-enforcing R3 (at most one solid primary action), R4 (flattening nested cards and metrics inside raised cards), ADHD <= 5 choice compaction, and ConfirmDialog gating on destructive intents."
    >
      <Row label="inside Chat via generativePlugin (inline R3 demotion + ConfirmDialog gate)">
        <ChatFenceDemo animated={animated} />
      </Row>
      <Row label="automatic R3, R4 and ADHD <= 5 choice guardrails on unconstrained model output">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <GenerativeSurface code={GUARDRAIL_CODE} animated={animated} onAction={setGuardAction} />
          <Text as="p" variant="note" mono>
            {formatEvent(guardAction)}
          </Text>
        </div>
      </Row>
      <Row label="related chat and agent parts">
        <Cluster gap="sm" wrap>
          <See view="assemblies" id="chat">Chat and AI</See>
          <See view="assemblies" id="response-stream">ResponseStream</See>
          <See view="assemblies" id="agent-trail">AgentTrail</See>
        </Cluster>
      </Row>
    </Section>
  )
}
