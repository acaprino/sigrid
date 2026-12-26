// Isolated bench for Sigrid's charting & diagram components:
// statistical charts (`LineChart`, `BarChart`, `ComboChart`, `PieChart`, `RadialGauge`),
// `Sparkline` tones, `Treemap`, `FileMap` (kinds, a neutral kind, and actors at work on the files), `Heatmap`, and `MermaidDiagram`.
import * as React from 'react'
import {
  Button,
  Cluster,
  Column,
  Grid,
  Heading,
  Separator,
  Sparkline,
  Text,
  type SparklineTone,
} from '../../src/primitives'
import {
  BarChart,
  ComboChart,
  FileMap,
  Heatmap,
  LineChart,
  PieChart,
  RadialGauge,
  Treemap,
  type ChartSeries,
  type FileMapFile,
  type HeatmapDay,
  type TreemapActor,
  type TreemapItem,
} from '../../src/chart'
import { MermaidDiagram } from '../../src/mermaid'

const formatCompactEuro = (value: number): string => {
  if (value === 0) return '€0'
  if (Math.abs(value) >= 1000) return `€${Math.round(value / 1000)}k`
  return `€${value}`
}

const formatPreciseEuro = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'EUR',
}).format

const formatPercent = (value: number): string => `${value}%`

const REVENUE_DATA = [
  { month: 'Jan', actual: 9400, forecast: 9000 },
  { month: 'Feb', actual: 10840, forecast: 10500 },
  { month: 'Mar', actual: 12150, forecast: 12000 },
  { month: 'Apr', actual: 13600, forecast: 13400 },
  { month: 'May', actual: 15100, forecast: 14800 },
  { month: 'Jun', actual: 16800, forecast: 16200 },
] as const

const CHANNEL_QUARTERS = [
  { quarter: 'Q1', direct: 8400, partners: 4200 },
  { quarter: 'Q2', direct: 9600, partners: 5100 },
  { quarter: 'Q3', direct: 11200, partners: 5800 },
  { quarter: 'Q4', direct: 12800, partners: 6400 },
] as const

const BOOKINGS_DATA = [
  { month: 'Jan', revenue: 12000, costs: 8200, occupancy: 54 },
  { month: 'Feb', revenue: 13800, costs: 8600, occupancy: 61 },
  { month: 'Mar', revenue: 15400, costs: 9100, occupancy: 68 },
  { month: 'Apr', revenue: 17200, costs: 9600, occupancy: 74 },
  { month: 'May', revenue: 19600, costs: 10400, occupancy: 82 },
  { month: 'Jun', revenue: 21400, costs: 11000, occupancy: 88 },
] as const

const CHANNEL_SHARE = [
  { name: 'Direct', value: 6400 },
  { name: 'Subscriptions', value: 5200 },
  { name: 'Partners', value: 4400 },
] as const

const SPARKLINES: readonly {
  readonly id: string
  readonly title: string
  readonly label: string
  readonly tone: SparklineTone
  readonly values: readonly number[]
  readonly area?: boolean
  readonly highlightLast?: boolean
}[] = [
  {
    id: 'orders',
    title: 'Orders',
    label: 'Orders trend from 12 to 28',
    tone: 'accent',
    values: [12, 16, 15, 21, 18, 24, 28],
    highlightLast: true,
  },
  {
    id: 'uptime',
    title: 'Uptime',
    label: 'Uptime trend from 94 to 99',
    tone: 'success',
    values: [94, 95, 96, 97, 98, 99, 99],
    area: true,
    highlightLast: true,
  },
  {
    id: 'errors',
    title: 'Error rate',
    label: 'Error rate trend from 2 to 9',
    tone: 'danger',
    values: [2, 3, 2, 5, 6, 8, 9],
    area: true,
  },
  {
    id: 'backlog',
    title: 'Backlog',
    label: 'Backlog trend from 22 to 12',
    tone: 'neutral',
    values: [22, 23, 18, 14, 17, 15, 12],
  },
]

const LANGUAGE_ITEMS: readonly TreemapItem[] = [
  { id: 'ts', label: 'TypeScript', value: 420, hue: 'blue' },
  { id: 'py', label: 'Python', value: 270, hue: 'teal' },
  { id: 'rs', label: 'Rust', value: 150, hue: 'amber' },
  { id: 'md', label: 'Markdown', value: 95, hue: 'violet' },
  { id: 'css', label: 'CSS', value: 65, hue: 'coral' },
  { id: 'json', label: 'JSON', value: 30 },
  { id: 'toml', label: 'TOML', value: 15 },
]

const REPO_FILES: readonly FileMapFile[] = [
  { path: 'src/app/main.ts', size: 480, kind: 'TypeScript' },
  { path: 'src/app/router.ts', size: 260, kind: 'TypeScript' },
  { path: 'src/app/state.ts', size: 190, kind: 'TypeScript' },
  { path: 'src/ui/chart.tsx', size: 340, kind: 'TypeScript' },
  { path: 'src/ui/theme.css', size: 170, kind: 'CSS' },
  { path: 'docs/guide.md', size: 240, kind: 'Markdown', hue: 'neutral' },
  { path: 'docs/api.md', size: 160, kind: 'Markdown' },
]

// Two agents on those files, step by step: where each is, what it does there, and what it changed when it leaves.
// A third is at no file, then at one the map does not hold: it has no disc and no move is said of it.
const AGENTS: readonly Pick<TreemapActor, 'id' | 'name' | 'task'>[] = [
  { id: 'auth', name: 'Auth agent', task: 'Adding token refresh' },
  { id: 'ui', name: 'UI agent' },
  { id: 'docs', name: 'Docs agent' },
]
type AgentStop = readonly [path: string, action: 'edit' | 'read']
const AGENT_STEPS: readonly Record<string, AgentStop>[] = [
  { auth: ['src/app/main.ts', 'edit'], ui: ['src/ui/chart.tsx', 'read'] },
  { auth: ['src/app/router.ts', 'edit'], ui: ['src/ui/chart.tsx', 'edit'], docs: ['notes/todo.md', 'edit'] },
  { auth: ['src/app/router.ts', 'edit'], ui: ['src/app/router.ts', 'edit'] },
]

// 5 full weeks (Sun 2026-02-08 to Sat 2026-03-14): 2 labeled month headers, levels 0..4, fits cleanly even at 240px and 390px touch.
const HEATMAP_DATA: readonly HeatmapDay[] = [
  { date: '2026-02-09', value: 2 },
  { date: '2026-02-10', value: 5 },
  { date: '2026-02-11', value: 8 },
  { date: '2026-02-12', value: 12 },
  { date: '2026-02-16', value: 3 },
  { date: '2026-02-18', value: 7 },
  { date: '2026-02-20', value: 11 },
  { date: '2026-02-24', value: 4 },
  { date: '2026-02-25', value: 9 },
  { date: '2026-02-27', value: 12 },
  { date: '2026-03-02', value: 6 },
  { date: '2026-03-04', value: 10 },
  { date: '2026-03-09', value: 3 },
  { date: '2026-03-11', value: 12 },
  { date: '2026-03-13', value: 7 },
]

const FLOWCHART_CODE = [
  'flowchart LR',
  '  A[Ingest] --> B[Validate]',
  '  B --> C[Publish]',
].join('\n')

export default function ChartsBench() {
  const [showForecast, setShowForecast] = React.useState(true)
  const [barsMode, setBarsMode] = React.useState<'grouped' | 'stacked' | 'percent'>('grouped')
  const [selectedBarSeries, setSelectedBarSeries] = React.useState<string | null>(null)
  const [selectedSlice, setSelectedSlice] = React.useState<string | null>(null)
  const [gaugeValue, setGaugeValue] = React.useState(60)
  const [selectedLang, setSelectedLang] = React.useState<string | null>('ts')
  const [selectedFile, setSelectedFile] = React.useState<string | null>('src/app/main.ts')
  const [selectedDay, setSelectedDay] = React.useState<string | null>('2026-02-11')
  const [agentStep, setAgentStep] = React.useState(0)
  // Each edit of the steps before this one is a change of 64 lines added and 12 removed, by who made it.
  const agentFiles = React.useMemo<readonly FileMapFile[]>(
    () =>
      REPO_FILES.map(({ path, size }) => ({
        path,
        size,
        changes: AGENT_STEPS.slice(0, agentStep).flatMap((stops) => Object.entries(stops).flatMap(([by, [at, action]]) => (at === path && action === 'edit' ? [{ by, added: 64, removed: 12 }] : []))),
      })),
    [agentStep],
  )
  const agents = React.useMemo<readonly TreemapActor[]>(() => AGENTS.map((agent) => ({ ...agent, at: AGENT_STEPS[agentStep]![agent.id]?.[0], action: AGENT_STEPS[agentStep]![agent.id]?.[1] })), [agentStep])
  const [showMermaidSource, setShowMermaidSource] = React.useState(false)

  const lineSeries = React.useMemo<readonly ChartSeries[]>(
    () =>
      showForecast
        ? [
            { key: 'actual', label: 'Actual revenue' },
            { key: 'forecast', label: 'Forecast', dashed: true },
          ]
        : [{ key: 'actual', label: 'Actual revenue' }],
    [showForecast],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Charts bench</Heading>
        <Text variant="muted" data-testid="charts-telemetry">
          forecast:{showForecast ? 'on' : 'off'} bars:{barsMode} barSel:{selectedBarSeries ?? 'none'} pieSel:{selectedSlice ?? 'none'} gauge:{gaugeValue}% treemap:{selectedLang ?? 'none'} filemap:{selectedFile ?? 'none'} agents:{agentStep} heatmap:{selectedDay ?? 'none'} mermaid:{showMermaidSource ? 'source' : 'diagram'}
        </Text>
      </Column>

      {/* 1a. LineChart: multi-series with dashed forecast, reference line, reference band and series toggle. */}
      <Column gap="md" data-testid="line-chart-section">
        <Heading level={2}>Line chart</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            aria-pressed={showForecast}
            onClick={() => setShowForecast((v) => !v)}
          >
            Forecast series
          </Button>
        </Cluster>
        <LineChart
          aria-label="Monthly revenue trend"
          data={REVENUE_DATA}
          xKey="month"
          height={240}
          showLegend
          formatAxis={formatCompactEuro}
          formatValue={formatPreciseEuro}
          series={lineSeries}
          referenceLines={[{ value: 16000, label: 'Target €16k' }]}
          referenceBands={[{ from: 11000, to: 14000, label: 'Plan band' }]}
        />
      </Column>

      <Separator decorative />

      {/* 1b. BarChart: grouped, stacked and 100%-percent bars with series isolation and datum tooltips. */}
      <Column gap="md" data-testid="bar-chart-section">
        <Heading level={2}>Bar chart</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            aria-pressed={barsMode === 'stacked'}
            onClick={() => setBarsMode((m) => (m === 'stacked' ? 'grouped' : 'stacked'))}
          >
            Stacked bars
          </Button>
          <Button
            variant="outline"
            aria-pressed={barsMode === 'percent'}
            onClick={() => setBarsMode((m) => (m === 'percent' ? 'grouped' : 'percent'))}
          >
            Percent stack
          </Button>
        </Cluster>
        <BarChart
          aria-label="Quarterly channel sales"
          data={CHANNEL_QUARTERS}
          xKey="quarter"
          stacked={barsMode === 'percent' ? 'percent' : barsMode === 'stacked'}
          selected={selectedBarSeries}
          onSelect={setSelectedBarSeries}
          height={240}
          formatAxis={barsMode === 'percent' ? undefined : formatCompactEuro}
          formatValue={formatPreciseEuro}
          series={[
            { key: 'direct', label: 'Direct sales' },
            { key: 'partners', label: 'Partners' },
          ]}
        />
      </Column>

      <Separator decorative />

      {/* 1c. ComboChart: bar + line with dual value axis (axis="end"). */}
      <Column gap="md" data-testid="combo-chart-section">
        <Heading level={2}>Combo chart</Heading>
        <ComboChart
          aria-label="Revenue and occupancy"
          data={BOOKINGS_DATA}
          xKey="month"
          height={240}
          formatAxis={formatCompactEuro}
          formatEndAxis={formatPercent}
          formatValue={(value, key) =>
            key === 'occupancy' ? formatPercent(value) : formatPreciseEuro(value)
          }
          series={[
            { key: 'revenue', label: 'Revenue', as: 'bar' },
            { key: 'costs', label: 'Costs', as: 'bar' },
            { key: 'occupancy', label: 'Occupancy', as: 'line', axis: 'end' },
          ]}
          referenceLines={[{ value: 65, label: 'Target 65%', axis: 'end' }]}
        />
      </Column>

      <Separator decorative />

      {/* 1d. PieChart (donut) and RadialGauge (interactive live value step). */}
      <Column gap="md" data-testid="polar-charts-section">
        <Heading level={2}>Donut and radial gauge</Heading>
        <Grid min="sm" gap="lg">
          <Column gap="sm" data-testid="pie-chart-box">
            <Heading level={3}>June revenue split</Heading>
            <PieChart
              aria-label="June revenue split"
              data={CHANNEL_SHARE}
              donut
              centerValue={formatCompactEuro(16000)}
              centerLabel="Total"
              formatValue={formatPreciseEuro}
              selected={selectedSlice}
              onSelect={setSelectedSlice}
              height={220}
            />
          </Column>
          <Column gap="sm" data-testid="radial-gauge-box">
            <Heading level={3}>Quarterly goal</Heading>
            <RadialGauge
              aria-label="Quarterly goal completion"
              arc
              needle
              data={[{ name: 'Goal', value: gaugeValue }]}
              max={100}
              centerValue={`${gaugeValue}%`}
              centerLabel="Goal"
              formatValue={formatPercent}
              height={220}
            />
            <Cluster gap="md" wrap>
              <Button
                variant="outline"
                onClick={() => setGaugeValue((v) => (v >= 100 ? 20 : v + 10))}
              >
                Step gauge +10%
              </Button>
              <Button variant="outline" onClick={() => setGaugeValue(60)}>
                Reset gauge
              </Button>
            </Cluster>
          </Column>
        </Grid>
      </Column>

      <Separator decorative />

      {/* 2. Sparkline tones (accent, success, danger, neutral) with accessible labels. */}
      <Column gap="md" data-testid="sparkline-section">
        <Heading level={2}>Sparklines</Heading>
        <Grid min="xs" gap="md">
          {SPARKLINES.map((item) => (
            <Column key={item.id} gap="xs" data-testid={`sparkline-${item.id}`}>
              <Text variant="note">{item.title}</Text>
              <Sparkline
                values={item.values}
                label={item.label}
                tone={item.tone}
                area={item.area}
                highlightLast={item.highlightLast}
              />
            </Column>
          ))}
        </Grid>
      </Column>

      <Separator decorative />

      {/* 3. Treemap and FileMap proportional tiles with click selection. */}
      <Column gap="md" data-testid="treemap-section">
        <Heading level={2}>Treemap and file map</Heading>
        <Column gap="sm" data-testid="treemap-box">
          <Heading level={3}>Files by language</Heading>
          <Treemap
            aria-label="Files by language"
            items={LANGUAGE_ITEMS}
            maxItems={5}
            formatValue={(v) => `${v} files`}
            selected={selectedLang}
            onSelect={setSelectedLang}
            height={220}
          />
        </Column>
        <Column gap="sm" data-testid="filemap-box">
          <Heading level={3}>Repository files</Heading>
          <FileMap
            aria-label="Repository files"
            files={REPO_FILES}
            formatValue={(v) => `${v} lines`}
            selected={selectedFile}
            onSelect={setSelectedFile}
            height={240}
          />
        </Column>
        <Column gap="sm" data-testid="agentmap-box">
          <Heading level={3}>Agents at work</Heading>
          <Cluster gap="md">
            <Button variant="outline" size="sm" onClick={() => setAgentStep((step) => (step + 1) % AGENT_STEPS.length)}>
              Next agent step
            </Button>
          </Cluster>
          <FileMap aria-label="Agents at work" files={agentFiles} actors={agents} formatValue={(v) => `${v} lines`} height={240} />
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. Heatmap interactive cells, floating tooltip, keyboard navigation and RTL positioning. */}
      <Column gap="md" data-testid="heatmap-section">
        <Heading level={2}>Activity heatmap</Heading>
        <Heatmap
          aria-label="Commit activity"
          data={HEATMAP_DATA}
          from="2026-02-08"
          to="2026-03-14"
          weekStart={0}
          locale="en-US"
          formatValue={(v) => (v === 0 ? 'No commits' : v === 1 ? '1 commit' : `${v} commits`)}
          selected={selectedDay}
          onSelect={setSelectedDay}
        />
      </Column>

      <Separator decorative />

      {/* 5. MermaidDiagram real flowchart rendering with diagram/source view toggle. */}
      <Column gap="md" data-testid="mermaid-section">
        <Heading level={2}>Mermaid diagram</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            aria-pressed={showMermaidSource}
            onClick={() => setShowMermaidSource((v) => !v)}
          >
            {showMermaidSource ? 'Show diagram' : 'Show source'}
          </Button>
        </Cluster>
        {showMermaidSource ? (
          <Text as="div" mono pre data-testid="mermaid-source">
            {FLOWCHART_CODE}
          </Text>
        ) : (
          <MermaidDiagram
            code={FLOWCHART_CODE}
            aria-label="Release pipeline"
            fallback={
              <Text as="div" mono pre data-testid="mermaid-fallback">
                {FLOWCHART_CODE}
              </Text>
            }
          />
        )}
      </Column>
    </Column>
  )
}
