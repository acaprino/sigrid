// Live interactive showcase for `@acaprino/sigrid/generative`: progressive top-down streaming in `GenerativeSurface`,
// inline ```sigrid-ui and ```sigrid-diagram Markdown fences inside `Chat` via `generativePlugin` and `diagramPlugin`,
// optional `/chart` and `/graph` extensions with `createGenerativeCharts` and `createGenerativeDiagrams`, layout
// corrections, and host-defined confirmation for simulated actions.
import * as React from 'react'
import { BarChart, ComboChart, Heatmap, LineChart, PieChart, RadialGauge, Treemap } from '../src/chart'
import { Diagram, diagramPlugin } from '../src/graph'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
} from '../src/primitives'
import { CopyButton, Disclosure } from '../src/components'
import { Chat, type ChatMessage } from '../src/assemblies'
import {
  GenerativeSurface,
  SIGRID_GENERATIVE,
  createGenerativeCharts,
  createGenerativeDiagrams,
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

const EXTENDED_LIBRARY = extendGenerativeLibrary(SIGRID_GENERATIVE, [
  ...createGenerativeCharts({ BarChart, LineChart, ComboChart, PieChart, RadialGauge, Treemap, Heatmap }),
  ...createGenerativeDiagrams({ Diagram }),
])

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

const CHAT_DIAGRAM_JSON = JSON.stringify(
  {
    type: 'c4-container',
    nodes: [
      { id: 'edge', label: 'Edge proxy', role: 'container', detail: 'eu-west' },
      { id: 'checkout', label: 'Checkout worker', role: 'container', detail: '430 ms p95' },
      { id: 'ledger', label: 'Orders DB', role: 'database', detail: 'PostgreSQL' },
      { id: 'psp', label: 'Payment gateway', role: 'system', external: true },
    ],
    edges: [
      { from: 'edge', to: 'checkout', label: 'HTTPS', flow: true },
      { from: 'checkout', to: 'ledger', label: 'SQL' },
      { from: 'checkout', to: 'psp', label: 'Charge API', style: 'dashed' },
    ],
  },
  null,
  2,
)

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
  {
    id: 'u-2',
    from: 'user',
    text: 'Map the affected staging request path as a C4 container diagram.',
    time: '14:49',
  },
  {
    id: 'a-2',
    from: 'assistant',
    time: '14:49',
    text: [
      'Here is the `eu-west` checkout request path rendered with `diagramPlugin`. Use the toolbar above it to zoom, inspect the JSON source, or export SVG and PNG:',
      '',
      '```sigrid-diagram',
      CHAT_DIAGRAM_JSON,
      '```',
    ].join('\n'),
  },
]

const FORMS_DECISIONS_CODE = [
  'root = Column([scheduleCard, checklist, matches, followUps], gap="md")',
  'scheduleCard = Card([form, policyNotes], title="Rollout schedule", description="Simulation only. Collects typed field values without sending requests.")',
  'form = Form([regions, sizingRow, datesRow, acknowledge], intent="rollout.schedule", submit="Save rollout plan")',
  'regions = ChoiceField("regions", "Target regions", [{ value: "eu-west", label: "Dublin", note: "Primary EU cluster", detail: "12 ms" }, { value: "eu-central", label: "Frankfurt", note: "Failover replica", detail: "18 ms" }, { value: "us-east", label: "Virginia", note: "North America edge", detail: "84 ms" }], multiple=true, defaultValues=["eu-west", "eu-central"], required=true)',
  'sizingRow = Grid([batchSize, canaryPct], columns=2, min="sm")',
  'batchSize = NumberField("batchSize", "Worker concurrency", min=1, max=32, step=1, defaultValue=6, help="Instances updated in parallel.")',
  'canaryPct = SliderField("canaryPct", "Canary traffic share", min=5, max=50, step=5, defaultValue=15, unit="%", help="Initial share routed to the candidate.")',
  'datesRow = Grid([targetDate, freezeWindow], columns=2, min="md")',
  'targetDate = DateField("targetDate", "Release date", defaultValue="2026-11-12", min="2026-11-01", max="2026-12-31", required=true)',
  'freezeWindow = DateRangeField("freezeWindow", "Freeze window", defaultStart="2026-11-24", defaultEnd="2026-11-27", min="2026-11-01", max="2026-12-31", rangeUnit="days", help="Pause automatic promotions during peak traffic.")',
  'acknowledge = CheckboxField("acknowledge", "Confirm staging health checks passed", defaultValue=true, required=true)',
  'policyNotes = Disclosure("Rollout policy notes", [policyText], summary="Canary & freeze limits")',
  'policyText = Text("Canary traffic starts below 25%, and freeze windows block automatic promotion until cleared.", variant="note")',
  'checklist = Checklist("preflight", [{ id: "backup", label: "Snapshot primary orders database", detail: "Verified automatic restore point", meta: "2 min", checked: true, locked: true, lockedReason: "Required by production policy" }, { id: "canary", label: "Verify checkout worker p95 under 150 ms", detail: "15-minute staging burn-in", meta: "15 min", checked: true }, { id: "notify", label: "Post release note in #ops-releases", meta: "Optional", checked: false }], title="Pre-flight checklist", allowAdd=true, intent="rollout.checklist", confirmLabel="Confirm checklist")',
  'matches = MatchReview([{ id: "svc-1", label: "checkout-worker", detail: "Elevated p95 latency alert", meta: "eu-west", suggested: "payments", confidence: 0.94, reason: "Matches checkout namespace" }, { id: "svc-2", label: "desktop-updater", detail: "Signed release manifest", meta: "global", suggested: "release-eng", confidence: 0.88, reason: "Maintained by release pipeline" }, { id: "svc-3", label: "invoice-webhook", detail: "Unclassified retry queue", meta: "eu-central", suggested: null, confidence: 0.42, reason: "Low confidence — choose owner" }], [{ value: "payments", label: "Payments platform", description: "Checkout and settlement workers", group: "Core" }, { value: "release-eng", label: "Release engineering", description: "Desktop and mobile distribution", group: "Core" }, { value: "billing", label: "Billing & invoicing", description: "Ledger exports and webhooks", group: "Finance" }], "rollout.matches", title="Assign incident owners", confirmLabel="Confirm assignments", allowUnmatched=true)',
  'followUps = Section("Quick actions", [suggestions])',
  'suggestions = Suggestions([{ label: "Draft status update", value: "Draft a brief status update for #ops-releases" }, { label: "Compare 0.52.4 metrics", value: "Compare error rates against 0.52.4" }, { label: "Notify on-call", intent: "rollout.notify", value: "Page primary on-call" }], intent="rollout.suggest")',
].join('\n')

const FORMS_ACTIONS = {
  'rollout.schedule': {
    validate: ({ regions, batchSize, canaryPct, targetDate, acknowledge }) =>
      Array.isArray(regions) &&
      regions.length > 0 &&
      typeof batchSize === 'number' &&
      typeof canaryPct === 'number' &&
      typeof targetDate === 'string' &&
      acknowledge === true,
  },
  'rollout.checklist': {
    validate: ({ preflight }) => Array.isArray(preflight),
  },
  'rollout.matches': {
    validate: ({ matches }) => typeof matches === 'object' && matches !== null,
  },
  'rollout.suggest': {},
  'rollout.notify': {
    confirm: {
      title: 'Simulate notifying the on-call engineer?',
      description: 'This demo only records the intent on this page.',
      confirmLabel: 'Simulate notification',
      destructive: false,
    },
  },
} satisfies GenerativeActions

const TABLES_STATUS_CODE = [
  'root = Column([summaryCard, tableCard, comparisonCard, telemetryCard, eventsList, auditArtifact], gap="md")',
  'summaryCard = Card([headSplit, sep1, progressSec, sep2, changes])',
  'headSplit = Split([headTitle, headBadges])',
  'headTitle = Text("Staging release 0.53.0-rc2", variant="strong")',
  'headBadges = Cluster([envBadge, stateBadge], gap="xs")',
  'envBadge = Badge("eu-west", variant="outline")',
  'stateBadge = Badge("Degraded", tone="warning")',
  'sep1 = Separator()',
  'progressSec = Section("Rollout progress", [progressGrid, pipelineSteps], badge="3 of 4")',
  'progressGrid = Grid([progBarCol, progRingCol, progSegCol], columns=3, min="xs")',
  'progBarCol = Column([progBarLabel, progBar], gap="xs")',
  'progBarLabel = Text("Cluster sync", variant="note")',
  'progBar = Progress("Cluster sync progress", 72, valueText="72% synced", display="bar")',
  'progRingCol = Column([progRingLabel, progRing], gap="xs")',
  'progRingLabel = Text("Canary pass rate", variant="note")',
  'progRing = Progress("Canary pass rate", 94, valueText="94%", display="ring", color="emerald")',
  'progSegCol = Column([progSegLabel, progSegments], gap="xs")',
  'progSegLabel = Text("Verification gates", variant="note")',
  'progSegments = Progress("Verification gates", 7, max=10, valueText="7 / 10 gates", display="segments")',
  'pipelineSteps = Steps([{ label: "Build signed artifacts", status: "done", meta: "1m 14s" }, { label: "Deploy eu-west canary", status: "done", meta: "2m 08s" }, { label: "Monitor error budget", status: "running", description: "Watching checkout worker p95", progress: 65 }, { label: "Promote to production", status: "todo" }], current=2, label="Release pipeline")',
  'sep2 = Separator()',
  'changes = ChangeSummary([{ id: "p95", label: "Checkout p95 latency", change: "+320 ms (430 ms)", detail: "eu-west worker pool", tone: "bad", direction: "up", intent: "status.inspect" }, { id: "mem", label: "Worker RSS memory", change: "-18 MB (142 MB)", detail: "After allocator tuning", tone: "good", direction: "down" }, { id: "queue", label: "Webhook retry backlog", change: "14 jobs queued", detail: "Draining steadily", tone: "warning" }], title="Since build 0.52.4", period="Last 15 min", icon="trend", variant="plain")',
  'tableCard = Card([serviceTabs], title="Service metrics")',
  'serviceTabs = Tabs("Service detail views", [{ id: "services", label: "Service breakdown", children: [serviceTable] }, { id: "slo", label: "SLO targets", children: [sloSummary] }], defaultValue="services")',
  'serviceTable = Table([{ key: "service", label: "Service" }, { key: "p95", label: "p95 latency", numeric: true }, { key: "errors", label: "Error rate", numeric: true }, { key: "status", label: "Status" }], [{ service: "Checkout worker", p95: "430 ms", errors: "2.40%", status: "Degraded" }, { service: "Desktop updater", p95: "42 ms", errors: "0.02%", status: "Healthy" }, { service: "Ledger sync", p95: "88 ms", errors: "0.00%", status: "Healthy" }], caption="Live eu-west staging metrics", columnLines=false)',
  'sloSummary = Column([sloNote, sloMeta], gap="xs")',
  'sloNote = Text("Production promotion requires checkout p95 under 150 ms and error rate below 0.25% across a 15-minute window.", variant="soft")',
  'sloMeta = Text("build: 0.53.0-rc2 · commit: 9f4c2a1b", variant="note", mono=true)',
  'comparisonCard = Card([comparison], title="Build comparison", description="Unavailable baselines render explicitly instead of blank cells.")',
  'comparison = ComparisonList("Compare staging build 0.52.4 and 0.53.0-rc2", ["0.52.4 (stable)", "0.53.0-rc2 (canary)"], [{ id: "lat", label: "Checkout p95", detail: "15-minute window", values: ["110 ms", "430 ms"], difference: "+320 ms slower on rc2", differenceTone: "bad" }, { id: "mem", label: "Memory footprint", values: ["160 MB", "142 MB"], difference: "18 MB lower on rc2", differenceTone: "good" }, { id: "edge", label: "Edge cold start", detail: "Telemetry added in 0.53.0", values: [null, "28 ms"], difference: "Baseline not recorded in 0.52.4", differenceTone: "neutral" }])',
  'telemetryCard = Card([sparkSec, sep3, barListSec, sep4, quotaBar, sep5, uptime], title="Cluster telemetry")',
  'sparkSec = Section("Error-budget net delta", [spark], badge="10 intervals")',
  'spark = Sparkbars([12, 18, -4, 22, 15, -8, 29, 34, 19, 41], "Hourly error-budget net delta", tone="success", negativeTone="danger", highlightLast=true, height=36)',
  'sep3 = Separator()',
  'barListSec = Section("Slow requests by service", [barList])',
  'barList = BarList([{ id: "checkout", label: "Checkout worker", value: 184, icon: "service", hue: "amber" }, { id: "webhooks", label: "Invoice webhooks", value: 62, icon: "queue", hue: "blue" }, { id: "updater", label: "Desktop updater", value: 14, icon: "package", hue: "teal" }], label="Slow requests by service", sortOrder="descending", showShare=true, intent="status.inspectService")',
  'sep4 = Separator()',
  'quotaBar = CategoryBar([{ id: "ok", label: "Healthy", value: 78, hue: "emerald" }, { id: "slow", label: "Slow", value: 16, hue: "amber" }, { id: "err", label: "Errors", value: 6, hue: "coral" }], label="Request health distribution", markerValue=85, markerLabel="SLO 85%", showLabels=true, showLegend=true)',
  'sep5 = Separator()',
  'uptime = Tracker([{ id: "d1", label: "Mon", status: "ok", detail: "99.99%" }, { id: "d2", label: "Tue", status: "ok", detail: "100%" }, { id: "d3", label: "Wed", status: "ok", detail: "99.98%" }, { id: "d4", label: "Thu", status: "degraded", detail: "Elevated p95" }, { id: "d5", label: "Fri", status: "ok", detail: "99.97%" }, { id: "d6", label: "Sat", status: "ok", detail: "100%" }, { id: "d7", label: "Sun", status: "down", detail: "4 min outage" }, { id: "d8", label: "Today", status: "degraded", detail: "2.4% errors" }], label="8-day staging availability", title="Staging availability", summary="99.4% uptime", startLabel="8 days ago", endLabel="Today")',
  'eventsList = ItemList([{ id: "ev-1", title: "Canary 0.53.0-rc2 deployed to eu-west", description: "Triggered by release pipeline #418", meta: "14:32", badge: "Canary", badgeTone: "info", icon: "rocket" }, { id: "ev-2", title: "Checkout worker latency crossed 300 ms", description: "Auto-paused promotion gate", meta: "14:46", badge: "Alert", badgeTone: "warning", icon: "alert", unread: true }, { id: "ev-3", title: "Rollback snapshot verified", description: "Build 0.52.4 artifacts warm in cache", meta: "14:48", badge: "Ready", badgeTone: "success", icon: "checkCircle", done: true }], title="Recent deployment events", collapsible=true, defaultOpen=true, summary="3 events", divided=true, intent="status.openEvent")',
  'auditArtifact = ArtifactCard("staging-0.53.0-rc2-audit.md", kind="document", summary="Latency profile, error breakdown, and rollback checklist for eu-west.", version="v2", meta="14.2 KB", status="ready", openIntent="artifact.open", downloadIntent="artifact.download")',
].join('\n')

const DATA_ACTIONS = {
  'status.inspect': {},
  'status.inspectService': {},
  'status.openEvent': {},
  'artifact.open': {},
  'artifact.download': {},
} satisfies GenerativeActions

const CHARTS_DIAGRAMS_CODE = [
  'root = Column([topCharts, polarCharts, treemapCard, heatmapCard, diagramCard], gap="md")',
  'topCharts = Grid([comboCard, lineCard], columns=2, min="md")',
  'comboCard = Card([comboChart], title="Throughput & p95 latency", badge="Dual axis")',
  'comboChart = ComboChart(label="Monthly request throughput and p95 latency", xKey="month", height=220, data=[{ month: "Jul", reqs: 420, p95: 118 }, { month: "Aug", reqs: 465, p95: 124 }, { month: "Sep", reqs: 510, p95: 132 }, { month: "Oct", reqs: 548, p95: 141 }, { month: "Nov", reqs: 590, p95: 129 }, { month: "Dec", reqs: 635, p95: 122 }], series=[{ key: "reqs", label: "Requests (k)", as: "bar", hue: "blue" }, { key: "p95", label: "p95 latency (ms)", as: "line", axis: "end", hue: "amber", dashed: true }])',
  'lineCard = Card([lineChart], title="Weekly error budget", badge="Area")',
  'lineChart = LineChart(label="Weekly remaining error budget versus target", xKey="week", area=true, yDomain="auto", height=220, data=[{ week: "W44", budget: 96, target: 90 }, { week: "W45", budget: 94, target: 90 }, { week: "W46", budget: 92, target: 90 }, { week: "W47", budget: 89, target: 90 }, { week: "W48", budget: 91, target: 90 }, { week: "W49", budget: 95, target: 90 }], series=[{ key: "budget", label: "Remaining (%)", hue: "teal" }, { key: "target", label: "Target (%)", hue: "slate", dashed: true }])',
  'polarCharts = Grid([pieCard, gaugeCard], columns=2, min="sm")',
  'pieCard = Card([pieChart], title="Traffic by region", badge="Donut")',
  'pieChart = PieChart(label="Traffic share by cluster region", donut=true, centerValue="1.8M", centerLabel="req / day", height=210, data=[{ name: "eu-west", value: 780, hue: "blue" }, { name: "eu-central", value: 540, hue: "teal" }, { name: "us-east", value: 360, hue: "violet" }, { name: "ap-southeast", value: 120, hue: "amber" }])',
  'gaugeCard = Card([gaugeChart], title="SLO compliance", badge="270° arc")',
  'gaugeChart = RadialGauge(label="Current SLO compliance gauge", max=100, arc=true, centerValue="96%", centerLabel="30-day SLO", height=210, data=[{ name: "Availability", value: 96, hue: "emerald" }, { name: "Latency", value: 84, hue: "blue" }])',
  'treemapCard = Card([treemapChart], title="Runtime memory footprint", badge="Selectable")',
  'treemapChart = Treemap(label="Service memory footprint by subsystem", height=220, intent="charts.selectSubsystem", items=[{ id: "checkout", label: "Checkout worker", value: 420, kind: "Compute", group: "eu-west", hue: "blue", detail: "eu-west / checkout-worker (420 MB)" }, { id: "webhooks", label: "Webhook queue", value: 240, kind: "Compute", group: "eu-west", hue: "blue", detail: "eu-west / webhook-queue (240 MB)" }, { id: "postgres", label: "Orders DB cache", value: 380, kind: "Storage", group: "Data", hue: "teal", detail: "Data / orders-db-cache (380 MB)" }, { id: "redis", label: "Session store", value: 190, kind: "Storage", group: "Data", hue: "teal", detail: "Data / session-store (190 MB)" }, { id: "edge", label: "Edge gateway", value: 140, kind: "Edge", group: "Ingress", hue: "violet", detail: "Ingress / edge-gateway (140 MB)" }])',
  'heatmapCard = Card([heatmapChart], title="Deployment cadence", badge="Oct–Nov 2026")',
  'heatmapChart = Heatmap(label="Daily deployment activity across October and November 2026", from="2026-10-01", to="2026-11-30", hue="teal", intent="charts.selectDay", data=[{ date: "2026-10-02", value: 2 }, { date: "2026-10-05", value: 5 }, { date: "2026-10-08", value: 3 }, { date: "2026-10-12", value: 7 }, { date: "2026-10-15", value: 4 }, { date: "2026-10-19", value: 9 }, { date: "2026-10-22", value: 6 }, { date: "2026-10-27", value: 3 }, { date: "2026-10-30", value: 8 }, { date: "2026-11-02", value: 5 }, { date: "2026-11-04", value: 10 }, { date: "2026-11-09", value: 7 }, { date: "2026-11-12", value: 4 }, { date: "2026-11-16", value: 11 }, { date: "2026-11-18", value: 6 }, { date: "2026-11-23", value: 8 }, { date: "2026-11-26", value: 3 }, { date: "2026-11-29", value: 5 }])',
  'diagramCard = Card([archDiagram], title="Release architecture", badge="C4 container")',
  'archDiagram = Diagram("c4-container", "Checkout platform C4 container diagram", [{ id: "client", label: "Desktop app", role: "person", detail: "Tauri 2 + React" }, { id: "api", label: "Edge API", role: "container", detail: "Rust / Axum" }, { id: "worker", label: "Checkout worker", role: "container", detail: "Queue consumer" }, { id: "db", label: "Orders DB", role: "database", detail: "PostgreSQL 16" }, { id: "psp", label: "Payment provider", role: "system", external: true, detail: "External HTTPS" }], [{ from: "client", to: "api", label: "HTTPS / JSON", flow: true }, { from: "api", to: "worker", label: "Job queue", flow: true }, { from: "worker", to: "db", label: "SQL writes" }, { from: "worker", to: "psp", label: "Capture charge", style: "dashed" }], direction="right")',
].join('\n')

const CHARTS_ACTIONS = {
  'charts.selectSubsystem': {},
  'charts.selectDay': {},
} satisfies GenerativeActions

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
      diagramPlugin,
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
              { id: `u-${prev.length + 1}`, from: 'user', text, time: '14:50' },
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

type ExtendedTab = 'forms' | 'data' | 'charts'

function ExtendedWidgetsDemo({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState<ExtendedTab>('forms')
  const [lastAction, setLastAction] = React.useState<GenerativeActionEvent | null>(null)

  return (
    <div className="flex w-full min-w-0 max-w-4xl flex-col gap-4">
      <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-full">
        <TabsList aria-label="Extended generative widgets" scroll>
          <TabsTrigger value="forms">Forms & decisions</TabsTrigger>
          <TabsTrigger value="data">Tables, lists & status</TabsTrigger>
          <TabsTrigger value="charts">Extended charts & diagrams</TabsTrigger>
        </TabsList>

        <TabsContent value="forms">
          <GenerativeSurface
            aria-label="Forms and decisions example"
            code={FORMS_DECISIONS_CODE}
            animated={animated}
            actions={FORMS_ACTIONS}
            onAction={setLastAction}
          />
        </TabsContent>

        <TabsContent value="data">
          <GenerativeSurface
            aria-label="Tables, lists and status example"
            code={TABLES_STATUS_CODE}
            animated={animated}
            actions={DATA_ACTIONS}
            onAction={setLastAction}
          />
        </TabsContent>

        <TabsContent value="charts">
          <GenerativeSurface
            aria-label="Extended charts and diagrams example"
            code={CHARTS_DIAGRAMS_CODE}
            library={EXTENDED_LIBRARY}
            animated={animated}
            actions={CHARTS_ACTIONS}
            onAction={setLastAction}
          />
        </TabsContent>
      </Tabs>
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
      <Row label="Extended widgets, charts, and diagrams">
        <ExtendedWidgetsDemo animated={animated} />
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
          <See view="assemblies" id="match-review">MatchReview</See>
          <See view="components" id="action-checklist">ActionChecklist</See>
          <See view="components" id="artifact-card">ArtifactCard</See>
          <See view="components" id="action-receipt">ActionReceipt</See>
          <See view="assemblies" id="diagram">Diagram</See>
        </Cluster>
      </Row>
    </Section>
  )
}
