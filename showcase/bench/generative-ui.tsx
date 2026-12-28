// Isolated bench for `@acaprino/sigrid/generative`: progressive top-down streaming, R3/R4/ADHD auto-normalization,
// required form validation + `ConfirmDialog` destructive action gating, inline ```sigrid-ui fences in `Chat` via
// `generativePlugin`, optional `/chart` integration via `createGenerativeCharts`, invalid syntax source fallback, and
// English/Italian `WordsProvider` localization.
import * as React from 'react'
import { DEFAULT_WORDS, ITALIAN_WORDS, WordsProvider } from '../../src'
import { BarChart, ComboChart, Heatmap, Treemap } from '../../src/chart'
import { Diagram, diagramPlugin } from '../../src/graph'
import { Chat, type ChatMessage } from '../../src/assemblies'
import { Button, Cluster, Column, Heading, Text } from '../../src/primitives'
import {
  GenerativeSurface,
  SIGRID_GENERATIVE,
  createGenerativeCharts,
  createGenerativeDiagrams,
  extendGenerativeLibrary,
  generativePlugin,
  type GenDiagnostic,
  type GenerativeActionEvent,
} from '../../src/generative'

const BENCH_LIBRARY = extendGenerativeLibrary(
  SIGRID_GENERATIVE,
  createGenerativeCharts({ BarChart }),
)

const EXTENDED_LIBRARY = extendGenerativeLibrary(SIGRID_GENERATIVE, [
  ...createGenerativeCharts({ BarChart, ComboChart, Treemap, Heatmap }),
  ...createGenerativeDiagrams({ Diagram }),
])

const STREAM_CHUNKS: readonly string[] = [
  'root = Column([summary, reviewForm])\nsummary = Grid([m1, m2], columns=2)\nm1 = Metric("Revenue", "€18,400", delta="+12%", direction="up")',
  'root = Column([summary, reviewForm])\nsummary = Grid([m1, m2], columns=2)\nm1 = Metric("Revenue", "€18,400", delta="+12%", direction="up")\nm2 = Metric("Invoices", "4", delta="Due Friday", direction="flat")\nreviewForm = Card([chart, details, form, dangerRow], title="Batch payout")\ndetails = Popover("Settlement times", "All times are local.")\nform = Form([noteField], intent="payout.approve", submit="Approve payout")',
  [
    'root = Column([summary, reviewForm])',
    'summary = Grid([m1, m2], columns=2)',
    'm1 = Metric("Revenue", "€18,400", delta="+12%", direction="up")',
    'm2 = Metric("Invoices", "4", delta="Due Friday", direction="flat")',
    'reviewForm = Card([chart, details, form, dangerRow], title="Batch payout", badge="Ready")',
    'details = Popover("Settlement times", "All times are local.")',
    'chart = BarChart(label="Monthly volume", xKey="month", height=160, data=[{ month: "Jan", total: 12400 }, { month: "Feb", total: 15200 }, { month: "Mar", total: 18400 }], series=[{ key: "total", label: "Total (€)" }])',
    'form = Form([noteField, windowField, notifyField], intent="payout.approve", submit="Approve payout")',
    'noteField = TextField("reference", "Audit reference", placeholder="INV-2026", required=true)',
    'windowField = ChoiceField("window", "Window", [{ value: "now", label: "Immediate", note: "Instant SEPA" }, { value: "eod", label: "End of day", note: "18:00 CET" }], defaultValue="now")',
    'notifyField = SwitchField("notify", "Send partner receipt", defaultValue=true)',
    'dangerRow = Cluster([cancelBtn], justify="end")',
    'cancelBtn = Button("Void batch", "payout.void", destructive=true, confirm="Void payout batch?", confirmDescription="All 4 queued transfers will be permanently cancelled.")',
  ].join('\n'),
]

const GUARDRAIL_PROGRAM = [
  'root = Card([nestedCard, regionField, actions], title="Guardrail check")',
  'nestedCard = Card([innerMetric], title="Flattened inner card")',
  'innerMetric = Metric("Latency", "42 ms", delta="-8 ms", direction="down", tone="success")',
  'regionField = ChoiceField("region", "Region", [',
  '  { value: "r1", label: "Milan" },',
  '  { value: "r2", label: "Frankfurt" },',
  '  { value: "r3", label: "Dublin" },',
  '  { value: "r4", label: "Paris" },',
  '  { value: "r5", label: "Stockholm" },',
  '  { value: "r6", label: "Madrid" }',
  '], defaultValue="r1", intent="region.pick")',
  'actions = Cluster([p1, p2])',
  'p1 = Button("Apply region", "region.apply", primary=true)',
  'p2 = Button("Export JSON", "region.export", primary=true)',
].join('\n')

const CHAT_MESSAGES: readonly ChatMessage[] = [
  { id: 'm1', from: 'user', text: 'Summarize the build status.' },
  {
    id: 'm2',
    from: 'assistant',
    text: [
      'Build `0.53.0` is green across desktop targets:',
      '',
      '```sigrid-ui',
      'root = Card([facts, quick], title="Release 0.53.0", badge="Verified", badgeTone="success")',
      'facts = DescriptionList([{ name: "Windows x64", value: "Passed" }, { name: "macOS universal", value: "Passed" }])',
      'quick = Cluster([details, promote])',
      'details = Popover("Build details", "Tests ran on two platforms.")',
      'promote = Button("Promote to stable", "release.promote", primary=true)',
      '```',
    ].join('\n'),
  },
  {
    id: 'm3',
    from: 'assistant',
    text: [
      'Deployment topology:',
      '',
      '```sigrid-diagram',
      JSON.stringify({
        type: 'c4-context',
        nodes: [
          { id: 'user', label: 'Operator', role: 'person' },
          { id: 'app', label: 'Release service' },
          { id: 'cdn', label: 'Edge CDN', external: true },
        ],
        edges: [
          { from: 'user', to: 'app', label: 'Promotes' },
          { from: 'app', to: 'cdn', label: 'Publishes' },
        ],
      }),
      '```',
    ].join('\n'),
  },
]

const EXTENDED_PROGRAM = [
  'root = Tabs("Extended workspace", [{ id: "form", label: "Plan & inputs", children: [planForm] }, { id: "insights", label: "Visuals & review", children: [insightsCol] }], defaultValue="form")',
  'planForm = Form([channelsField, seatsField, budgetField, launchField, windowField, stepsField], intent="plan.save", submit="Save plan")',
  'channelsField = ChoiceField("channels", "Delivery channels", [{ value: "email", label: "Email" }, { value: "slack", label: "Slack" }, { value: "sms", label: "SMS" }, { value: "webhook", label: "Webhook" }, { value: "push", label: "Push" }, { value: "digest", label: "Weekly digest" }, { value: "audit", label: "Audit log" }], multiple=true, defaultValues=["email"])',
  'seatsField = NumberField("seats", "Extra seats", min=0, max=20, defaultValue=0, required=true)',
  'budgetField = SliderField("budget", "Budget cap", min=0, max=100, step=5, defaultValue=40, unit="%")',
  'launchField = DateField("launch", "Launch date", defaultValue="2026-11-12", required=true)',
  'windowField = DateRangeField("window", "Rollout window", defaultStart="2026-11-14", defaultEnd="2026-11-18", required=true)',
  'stepsField = Checklist("steps", [{ id: "prep", label: "Freeze schema", checked: true, locked: true }, { id: "qa", label: "Run smoke checks", checked: true }, { id: "notify", label: "Email subscribers", checked: false }], title="Rollout checklist", allowAdd=true)',
  'insightsCol = Column([compare, summaryCard, prog, combo, tree, heat, arch, matches, artifact], gap="md")',
  'compare = ComparisonList("Hosting plans", ["Starter", "Scale"], [{ id: "sla", label: "Uptime SLA", values: ["99.5%", "99.95%"], difference: "Higher guarantee on Scale", differenceTone: "good" }, { id: "sso", label: "SAML SSO", values: [null, "Included"], difference: "Available on Scale only", differenceTone: "neutral" }])',
  'summaryCard = Card([delta], title="Weekly delta")',
  'delta = ChangeSummary([{ id: "p95", label: "API p95", change: "Down 18 ms to 94 ms", tone: "good", direction: "down" }, { id: "err", label: "Error rate", change: "Up 0.2% to 0.4%", tone: "warning" }], title="Service health", period="Last 7 days")',
  'prog = Progress("Rollout progress", 68, max=100, showValue=true)',
  'combo = ComboChart(label="Revenue vs margin", xKey="month", height=180, data=[{ month: "Jan", revenue: 120, margin: 32 }, { month: "Feb", revenue: 148, margin: 35 }, { month: "Mar", revenue: 172, margin: 38 }], series=[{ key: "revenue", label: "Revenue (k€)", as: "bar", hue: "blue" }, { key: "margin", label: "Margin (%)", as: "line", axis: "end", hue: "teal" }])',
  'tree = Treemap(label="Storage by bucket", height=180, items=[{ id: "media", label: "Media", value: 420, hue: "blue" }, { id: "backups", label: "Backups", value: 260, hue: "teal" }, { id: "logs", label: "Logs", value: 120, hue: "amber" }])',
  'heat = Heatmap(label="Deploy activity", from="2026-10-01", to="2026-10-28", hue="teal", data=[{ date: "2026-10-03", value: 2 }, { date: "2026-10-10", value: 5 }, { date: "2026-10-18", value: 8 }, { date: "2026-10-24", value: 3 }])',
  'arch = Diagram("c4-container", "Order pipeline", [{ id: "web", label: "Web app", detail: "React" }, { id: "api", label: "Orders API", detail: "Node" }, { id: "db", label: "Ledger DB", role: "database" }], [{ from: "web", to: "api", label: "HTTPS", flow: true }, { from: "api", to: "db", label: "SQL", flow: true }])',
  'matches = MatchReview([{ id: "inv-1", label: "Cloudflare EU", meta: "€90", suggested: "dns", confidence: 0.91 }, { id: "inv-2", label: "Linear Orbit", meta: "€160", suggested: "tools", confidence: 0.85 }], [{ value: "dns", label: "Domains & DNS" }, { value: "tools", label: "Engineering tools" }, { value: "ops", label: "Operations" }], "matches.apply", title="Suggested accounts")',
  'artifact = ArtifactCard("Q4 rollout brief", kind="document", summary="Summary of rollout schedule and risks.", version="v2", meta="14 KB", status="ready", openIntent="artifact.open", downloadIntent="artifact.download")',
].join('\n')

// The host can replace a program while its dialog is open, or reject an asynchronous action.
const HOST_PROGRAM = [
  'root = Column([other, form, choices])',
  'other = Button("Unsupported", "toString")',
  'form = Form([plan, memo], intent="save", submit="Review")',
  'plan = ChoiceField("id", "Plan", [{value:"a", label:"A"}, {value:"b", label:"B"}], display="cards", required=true, defaultValue="gone")',
  'memo = TextField("memo", "Note")',
  'choices = Suggestions([{ label: "Open", intent: "one" }, { label: "Open", intent: "two", value: "B" }])',
].join('\n')

function HostBench() {
  const [revision, setRevision] = React.useState(0)
  const [attempts, setAttempts] = React.useState<GenerativeActionEvent[]>([])
  const [reject, setReject] = React.useState<(() => void) | null>(null)
  return (
    <Column gap="sm" data-testid="host" data-primary-region="">
      <Button variant="outline" onClick={() => setRevision(n => n + 1)}>Replace program</Button>
      <GenerativeSurface
        code={HOST_PROGRAM + `\n# Revision ${revision}`}
        actions={{
          one: {}, two: {},
          save: {
            validate: values => values['memo'] === 'approved',
            confirm: { title: 'Send payment?', confirmLabel: 'Send' },
          },
        }}
        onAction={event => {
          setAttempts(prev => [...prev, event])
          return new Promise<void>((_, fail) => setReject(() => () => {
            setReject(null)
            fail(new Error('Offline'))
          }))
        }}
      />
      <Text data-testid="attempts" mono pre>{JSON.stringify(attempts)}</Text>
      {reject ? <Button variant="outline" onClick={reject}>Reject request</Button> : null}
    </Column>
  )
}

const INVALID_PROGRAM = '=== not valid sigrid-ui ==='

export default function GenerativeUIBench() {
  const [testHost, setTestHost] = React.useState(false)
  const [step, setStep] = React.useState(2)
  const [lang, setLang] = React.useState<'en' | 'it'>('en')
  const [lastEvent, setLastEvent] = React.useState<GenerativeActionEvent | null>(null)
  const [guardDiagnostics, setGuardDiagnostics] = React.useState<readonly GenDiagnostic[]>([])
  const [chatMessages, setChatMessages] = React.useState<readonly ChatMessage[]>(CHAT_MESSAGES)

  const streaming = step < STREAM_CHUNKS.length - 1
  const code = STREAM_CHUNKS[step] ?? STREAM_CHUNKS[0]!

  const chatPlugins = React.useMemo(
    () => [
      generativePlugin({
        onAction: (ev) => setLastEvent(ev),
      }),
      diagramPlugin,
    ],
    [],
  )

  return (
    <WordsProvider words={lang === 'it' ? ITALIAN_WORDS : DEFAULT_WORDS} locale={lang === 'it' ? 'it-IT' : 'en-US'}>
      <Column gap="lg" data-testid="generative-bench">
        <Heading level={1}>Generative UI bench</Heading>
        <Cluster gap="xs" wrap>
          <Button variant="outline" size="sm" onClick={() => setStep(0)}>
            Stream start
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setStep((s) => Math.min(STREAM_CHUNKS.length - 1, s + 1))}
          >
            Stream next
          </Button>
          <Button variant="outline" size="sm" onClick={() => setStep(STREAM_CHUNKS.length - 1)}>
            Stream complete
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLang((l) => (l === 'en' ? 'it' : 'en'))}>
            Toggle language
          </Button>
        </Cluster>

        <Text as="div" variant="note" mono data-testid="generative-telemetry">
          {`step:${step} streaming:${streaming} lang:${lang} event:${lastEvent ? `${lastEvent.intent}:${Boolean(lastEvent.confirmed)}:${JSON.stringify(lastEvent.values)}` : 'none'} guards:${guardDiagnostics.map((d) => d.code).join(',')}`}
        </Text>

        <div data-testid="generative-stream-section">
          <GenerativeSurface
            aria-label={lang === 'it' ? 'Pannello pagamenti' : 'Payout panel'}
            code={code}
            streaming={streaming}
            library={BENCH_LIBRARY}
            onAction={setLastEvent}
          />
        </div>

        <div data-testid="generative-guardrails-section">
          <GenerativeSurface
            aria-label={lang === 'it' ? 'Controllo regole' : 'Guardrail surface'}
            code={GUARDRAIL_PROGRAM}
            onAction={setLastEvent}
            onDiagnostics={setGuardDiagnostics}
          />
        </div>

        <div data-primary-region="" data-testid="generative-chat-section">
          <Chat
            label={lang === 'it' ? 'Assistente rilascio' : 'Release assistant'}
            messages={chatMessages}
            plugins={chatPlugins}
            onSend={(text) =>
              setChatMessages((prev) => [...prev, { id: `u-${prev.length + 1}`, from: 'user', text }])
            }
          />
        </div>

        <div data-testid="generative-extended-section">
          <GenerativeSurface
            aria-label={lang === 'it' ? 'Pannello esteso' : 'Extended surface'}
            code={EXTENDED_PROGRAM}
            library={EXTENDED_LIBRARY}
            onAction={setLastEvent}
          />
        </div>

        <Button variant="outline" onClick={() => {
          setTestHost(!testHost)
          setChatMessages(testHost ? CHAT_MESSAGES : [{
            id: 'm2', from: 'assistant', text: '```sigrid-ui\nroot = Button("Run", "run")',
          }])
        }}>Toggle host scenario</Button>
        {testHost ? <HostBench /> : null}
        <div data-testid="generative-invalid-section">
          <GenerativeSurface
            aria-label={lang === 'it' ? 'Blocco non valido' : 'Invalid surface'}
            code={testHost
              ? 'root = Form([Column([sub])], intent="outer")\nsub = Form([TextField("id","ID")], intent="inner")'
              : INVALID_PROGRAM}
          />
        </div>
      </Column>
    </WordsProvider>
  )
}
