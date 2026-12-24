// Live interactive showcase for `@acaprino/sigrid/generative`: progressive top-down streaming in `GenerativeSurface`,
// inline ```sigrid-ui Markdown fences inside `Chat` via `generativePlugin`, optional `/chart` extension with
// `createGenerativeCharts`, layout corrections and host-defined confirmation for simulated actions.
import * as React from 'react'
import { BarChart } from '../src/chart'
import { Badge, Button, Cluster, Column, Text } from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { Chat, type ChatMessage } from '../src/assemblies'
import {
  GenerativeSurface,
  SIGRID_GENERATIVE,
  createGenerativeCharts,
  extendGenerativeLibrary,
  generativePlugin,
  type GenDiagnostic,
  type GenerativeActions,
  type GenerativeActionEvent,
} from '../src/generative'
import { Row, Section, See } from './parts'

const CHART_LIBRARY = extendGenerativeLibrary(
  SIGRID_GENERATIVE,
  createGenerativeCharts({ BarChart }),
)

const STREAM_LINES = [
  'root = Column([kpis, basis, trend, approval])',
  'kpis = Grid([m1, m2], columns=2)',
  'm1 = Metric("Net revenue", "€24,800", delta="+14.2%", direction="up", caption="vs last month", sparkline=[16, 18, 17, 21, 23, 25])',
  'm2 = Metric("Pending payouts", "3", delta="Due Friday", direction="flat", caption="Studio & print partners")',
  'basis = Popover("How is revenue calculated?", "Paid invoices minus refunds and processing fees. Pending payouts are listed separately.")',
  'trend = Card([chart], title="Quarterly breakdown", badge="Q4")',
  'chart = BarChart(label="Quarterly revenue", xKey="quarter", height=180, data=[{ quarter: "Q1", eur: 16200 }, { quarter: "Q2", eur: 19400 }, { quarter: "Q3", eur: 21700 }, { quarter: "Q4", eur: 24800 }], series=[{ key: "eur", label: "Revenue (€)" }])',
  'approval = Card([form], title="Release payout batch", description="Simulation only. No transfers or emails will be sent.")',
  'form = Form([tier, notify, memo], intent="payouts.release", submit="Release payouts")',
  'tier = ChoiceField("schedule", "Settlement window", [{ value: "instant", label: "Instant SEPA", note: "Arrives in under 10 seconds", detail: "€0" }, { value: "endOfDay", label: "End of day", note: "Batched at 18:00 CET", detail: "€0" }], defaultValue="instant")',
  'notify = SwitchField("notifyPartners", "Email receipts to partners", defaultValue=true)',
  'memo = TextField("memo", "Audit note", placeholder="Optional reference for ledger")',
]

const PAYOUT_ACTIONS = {
  'payouts.release': {
    validate: ({ schedule, notifyPartners, memo }) =>
      (schedule === 'instant' || schedule === 'endOfDay') && typeof notifyPartners === 'boolean' && typeof memo === 'string',
    confirm: {
      title: 'Simulate releasing three payouts?',
      description: 'This demo only records your choices on this page.',
      confirmLabel: 'Simulate release',
      destructive: false,
    },
  },
} satisfies GenerativeActions

const PAYOUT_PROMPT = CHART_LIBRARY.prompt({
  instructions: 'Use only payouts.release. Collect schedule (instant or endOfDay), notifyPartners (boolean) and memo (text).',
})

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
      'notice = Note("Checkout worker latency above threshold", "p95 jumped from 110 ms to 430 ms over the last 15 minutes.", tone="warning", detailsLabel="Measurement window", details="Staging requests in eu-west, sampled once a minute.")',
      'services = DescriptionList([{ name: "Desktop updater", value: "Healthy (0.02%)" }, { name: "Checkout worker", value: "430 ms p95 (2.4% errors)" }, { name: "Artifact hash", value: "sha256:9f4c2a1b", code: true }])',
      'actions = Cluster([rollback, inspect], justify="end")',
      'inspect = Popover("Worker logs", "14:46 · Two checkout requests timed out. Both succeeded on the second attempt.")',
      'rollback = Button("Roll back to 0.52.4", "release.rollback", destructive=true, confirm="Roll back staging to 0.52.4?", confirmDescription="Active staging sessions will reconnect to 0.52.4 within 15 seconds.")',
      '```',
    ].join('\n'),
  },
]

const GUARDRAIL_CODE = [
  'root = Card([innerCard, form, exportButton], title="Deployment settings")',
  'form = Form([manyChoices], intent="config.save", submit="Save configuration")',
  'innerCard = Card([nestedMetric], title="Runtime", badge="Normalized")',
  'nestedMetric = Metric("Memory footprint", "41 MB", delta="-6 MB", direction="down", tone="success")',
  'manyChoices = ChoiceField("region", "Target region", [',
  '  { value: "eu-central", label: "Frankfurt" },',
  '  { value: "eu-west", label: "Dublin" },',
  '  { value: "eu-south", label: "Milan" },',
  '  { value: "us-east", label: "Virginia" },',
  '  { value: "us-west", label: "Oregon" },',
  '  { value: "ap-northeast", label: "Tokyo" },',
  '  { value: "ap-southeast", label: "Singapore" }',
  '], required=true)',
  'exportButton = Button("Export settings", "config.export", primary=true)',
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
    <div data-sample="generative-live" className="@container flex w-full min-w-0 flex-col gap-4">
      <Cluster justify="between" gap="sm" wrap>
        <Cluster gap="xs" wrap>
          <Button
            variant="outline"
            size="sm"
            animated={animated}
            onClick={() => {
              setLastAction(null)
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

      <div className="grid min-w-0 grid-cols-1 items-start gap-6 @4xl:grid-cols-2">
        <Column gap="md">
          <GenerativeSurface
            code={code}
            streaming={streaming}
            library={CHART_LIBRARY}
            animated={animated}
            actions={PAYOUT_ACTIONS}
            onAction={setLastAction}
          />
          <Text as="p" variant="note" mono pre role="status">
            {streaming ? 'Actions unlock when the program is complete.' : formatEvent(lastAction)}
          </Text>
        </Column>
        <Column gap="sm">
          <Cluster justify="between" gap="sm" wrap>
            <Text variant="strong" mono>sigrid-ui</Text>
            <Cluster gap="xs" wrap>
              <CopyButton size="sm" label="Copy program" value={code} />
              <CopyButton size="sm" label="Copy prompt" value={PAYOUT_PROMPT} showLabel />
            </Cluster>
          </Cluster>
          <pre dir="ltr" className="min-w-0 rounded-lg bg-paper-2 p-3 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">
            {STREAM_LINES.slice(0, lineCount).map((line, index) => (
              <code key={line} className={streaming && index === lineCount - 1 ? 'block bg-raised text-ink' : 'block text-ink-soft'}>
                {line}
              </code>
            ))}
          </pre>
          <Disclosure label="System prompt" animated={animated}>
            <Text as="div" variant="note" mono pre>{PAYOUT_PROMPT}</Text>
          </Disclosure>
        </Column>
      </div>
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
        actions: {
          'release.rollback': {
            confirm: { title: 'Simulate rolling staging back to 0.52.4?', confirmLabel: 'Simulate rollback' },
          },
        },
        onAction: setLastAction,
      }),
    ],
    [animated],
  )

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex h-128 flex-col rounded-lg border border-line p-3">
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
      <Text as="p" variant="note" mono pre role="status">
        {formatEvent(lastAction)}
      </Text>
    </div>
  )
}

export function GenerativeUIShowcase({ animated }: { animated: boolean }) {
  const [diagnostics, setDiagnostics] = React.useState<readonly GenDiagnostic[]>([])
  const [guardAction, setGuardAction] = React.useState<GenerativeActionEvent | null>(null)

  return (
    <Section
      id="generative-ui"
      title="GenerativeSurface"
      icon="ai"
      example={<LiveStreamingDemo animated={animated} />}
      note="Replay the model’s output or step through one line at a time. Sigrid resolves each reference as it arrives. When the program is complete, try a simulated payout and inspect the event the app receives."
    >
      <Row label="Chat keeps the warning visible. Worker logs open on demand. Only the simulated rollback asks for confirmation.">
        <ChatFenceDemo animated={animated} />
      </Row>
      <Row label="Automatic layout corrections">
        <div className="flex w-full max-w-xl flex-col gap-3">
          <GenerativeSurface code={GUARDRAIL_CODE} animated={animated} onAction={setGuardAction} onDiagnostics={setDiagnostics} />
          <Disclosure label="Layout diagnostics" summary={String(diagnostics.length)} animated={animated}>
            <Column gap="xs">
              {diagnostics.map(({ target, message, code }) => (
                <Text key={`${target}-${code}`} as="p" variant="note">{target} · {message}</Text>
              ))}
            </Column>
          </Disclosure>
          <Text as="p" variant="note" mono pre role="status">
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
