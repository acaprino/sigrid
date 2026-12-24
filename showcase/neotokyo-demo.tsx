// Live Neo-Tokyo HUD example ("Relay HUD"): multi-agent AI engineering studio built exclusively from
// Sigrid's `ThemeShell theme="neotokyo"` and standard primitives, components, layout, code, terminal and assemblies.
import * as React from 'react'
import { ComparisonCopy, useExampleState } from './example-state'
import { PlaceTitle, useTitleLevel } from './title-level'
import { DEFAULT_WORDS, WordsProvider, type ThemeScheme } from '../src/index'
import {
  Attention,
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Page,
  ScrollArea,
  Separator,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  PinInput,
  SlideToConfirm,
} from '../src/primitives'
import {
  ChangeSummary,
  CopyButton,
  Message,
  Metric,
  PermissionRequest,
  Reasoning,
  SaveStatus,
  Suggestions,
  Toasts,
  ToolCallCard,
  ToolCallGroup,
  Conversation,
  PromptInput,
  Tree,
  type MetricChange,
  type ToastItem,
  type ToolCallCardStatus,
  type TreeNode,
} from '../src/components'
import {
  StatusBar,
  StatusCell,
  ThemeShell,
  ToolbarButton,
  WindowControls,
  type ThemePlace,
} from '../src/layout'
import {
  AgentHandoff,
  AgentSteering,
  CommandPalette,
  CommandsProvider,
  KeyHints,
  TraceWaterfall,
  UNDO_COMMAND,
  useCommand,
  useCommandPalette,
  useInteractionUndo,
  AgentTrail,
  DecisionInbox,
  ResponseStream,
  type Handoff,
  type HandoffAgent,
  type HandoffTask,
  type SteeringNote,
  type SteeringStep,
  type TraceSpan,
  type DecisionItem,
  type ResponseBend,
  type ResponseSteer,
  type TrailStep,
} from '../src/assemblies'
import { CodeView } from '../src/code'
import { OverviewStrip, Terminal, textExtent, type OverviewMark, type TerminalBufferView, type TerminalHandle } from '../src/terminal'

export type NeoTokyoPlaceId = 'session' | 'relay' | 'code' | 'traces' | 'gates'

const PLACES: readonly ThemePlace[] = [
  { id: 'session', label: 'Session', icon: 'ai' },
  { id: 'relay', label: 'Relay', icon: 'branch' },
  { id: 'code', label: 'Code', icon: 'terminal' },
  { id: 'traces', label: 'Traces', icon: 'stats' },
  { id: 'gates', label: 'Gates', icon: 'key' },
]

const STREAM_PART_A =
  'Isolated the session-lock race in src/relay/checkpoint.ts: two workers wrote handoff.lock without atomic rename. Switching the writer to writeFileAtomic with a monotonic revision tag keeps concurrent sub-agents conflict-free.'
const STREAM_PART_B =
  '\n\nPatch applied (+28 −9 lines) and verified across 42 unit cases.'
const ALL_STREAM_WORDS = (STREAM_PART_A + STREAM_PART_B).match(/\S+\s*|\n+/g) ?? []
const BEND_AT = STREAM_PART_A.length

const INITIAL_STEER_STEPS: readonly SteeringStep[] = [
  { id: 'scan', label: 'Inspect lock call sites', status: 'done', meta: '4 files' },
  { id: 'patch', label: 'Write atomic checkpoint swap', status: 'running', meta: '2 of 3', progress: 68 },
  { id: 'vitest', label: 'Run relay regression suite', status: 'todo', meta: '42 cases' },
  { id: 'receipt', label: 'Sign handoff receipt #84', status: 'todo' },
]

const INITIAL_TRAIL: readonly TrailStep[] = [
  { id: 'parse', title: 'Index workspace symbol graph', state: 'done', duration: 2400, tool: { name: 'AST', icon: 'fileText' } },
  { id: 'plan', title: 'Synthesize atomic lock patch', state: 'done', duration: 6100, tool: { name: 'Planner', icon: 'branch' } },
  {
    id: 'verify',
    title: 'Execute sandboxed test matrix',
    state: 'running',
    status: 'Running',
    startedAt: Date.now() - 9000,
    tool: { name: 'Runner', icon: 'terminal' },
    substeps: [
      { id: 'sub-1', title: 'Typecheck relay package', detail: '0 errors' },
      { id: 'sub-2', title: 'Verify lock contention under 8 workers', detail: '8/8 ok' },
      { id: 'sub-3', title: 'Replay interrupted handoff #84', detail: 'running', state: 'running' },
      { id: 'sub-4', title: 'Export trace receipt', detail: 'pending', state: 'pending' },
    ],
  },
  {
    id: 'deploy',
    title: 'Publish checkpoint schema v3',
    state: 'waiting',
    gate: true,
    ask: 'Update shared checkpoint schema and invalidate 2 stale worker caches.',
  },
]

const DELTA_METRICS: readonly MetricChange[] = [
  { id: 'lock', label: 'Lock retries', change: 'Down from 14/min to 0', tone: 'good', direction: 'down' },
  { id: 'lat', label: 'Handoff p95', change: 'Down 34% to 180 ms', tone: 'good', direction: 'down' },
  { id: 'ctx', label: 'Retained context', change: '98.4% across 3 agents', tone: 'good', direction: 'up' },
]

const RELAY_AGENTS: readonly HandoffAgent[] = [
  { id: 'architect', name: 'Architect', model: 'Gemini 3.1 Pro', description: 'Maps symbol graph and invariants.' },
  { id: 'coder', name: 'Coder', model: 'Claude Opus 4.6', description: 'Writes atomic lock patch and unit tests.' },
  { id: 'auditor', name: 'Auditor', model: 'Codex 5.3', description: 'Verifies race conditions and signs receipt.' },
]

const INITIAL_RELAY_TASKS: readonly HandoffTask[] = [
  { id: 'task-84', title: 'Lock swap #84', status: 'working', agent: 'coder', note: 'Ready' },
  { id: 'task-85', title: 'Prune sockets', status: 'todo' },
]

const INITIAL_HANDOFFS: readonly Handoff[] = [
  {
    id: 'ho-84',
    from: 'architect',
    to: 'coder',
    task: 'Lock swap #84',
    command: 'relay resume sess_84f2 --receipt checkpoint-v3.json',
    items: [
      { id: 'f1', label: 'checkpoint.ts', kind: 'file' },
      { id: 'f2', label: 'relay-lock.test.ts', kind: 'file' },
      { id: 'sa1', label: 'race-fuzzer', kind: 'subagent' },
      {
        id: 'lost-log',
        label: 'strace (18 MB)',
        kind: 'note',
        lost: true,
        why: 'Trimmed to fit 64k fast-tier budget; summary metrics preserved.',
      },
    ],
  },
]

const REPO_TREE: readonly TreeNode[] = [
  {
    id: 'src',
    name: 'src',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [
      {
        id: 'src/relay',
        name: 'relay',
        icon: 'folder',
        openIcon: 'folderOpen',
        children: [
          { id: 'checkpoint.ts', name: 'checkpoint.ts', icon: 'file' },
          { id: 'handoff.ts', name: 'handoff.ts', icon: 'file' },
        ],
      },
      { id: 'config.json', name: 'config.json', icon: 'file' },
    ],
  },
  {
    id: 'test',
    name: 'test',
    icon: 'folder',
    openIcon: 'folderOpen',
    children: [{ id: 'relay-lock.test.ts', name: 'relay-lock.test.ts', icon: 'file' }],
  },
]

const REPO_FILES: Readonly<Record<string, string>> = {
  'checkpoint.ts': `import { rename, writeFile } from 'node:fs/promises'

export interface CheckpointReceipt {
  readonly sessionId: string
  readonly revision: number
  readonly digest: string
}

export async function writeCheckpointAtomic(
  path: string,
  receipt: CheckpointReceipt,
): Promise<void> {
  const staging = \`\${path}.\${receipt.revision}.tmp\`
  await writeFile(staging, JSON.stringify(receipt, null, 2), 'utf8')
  await rename(staging, path)
}
`,
  'handoff.ts': `import { writeCheckpointAtomic, type CheckpointReceipt } from './checkpoint'

export async function commitRelayHandoff(
  targetDir: string,
  receipt: CheckpointReceipt,
) {
  await writeCheckpointAtomic(\`\${targetDir}/handoff.json\`, receipt)
  return { ok: true, revision: receipt.revision }
}
`,
  'config.json': `{
  "cluster": "neotokyo-eu-1",
  "workers": 8,
  "atomicCheckpoints": true,
  "maxContextTokens": 65536
}
`,
  'relay-lock.test.ts': `import { expect, test } from 'vitest'
import { commitRelayHandoff } from '../src/relay/handoff'

test('commits monotonic checkpoint revisions atomically', async () => {
  const res = await commitRelayHandoff('/tmp/relay', {
    sessionId: 's84',
    revision: 12,
    digest: 'sha256:9f2c',
  })
  expect(res.ok).toBe(true)
})
`,
}

const TRACE_ROOT: TraceSpan = {
  id: 'root',
  name: 'Relay Session #84',
  kind: 'agent',
  status: 'done',
  start: 0,
  end: 7840,
  input: 'Eliminate handoff.lock contention under parallel sub-agents',
  children: [
    {
      id: 'llm-plan',
      name: 'Analyze symbol graph & lock trace',
      kind: 'llm',
      model: 'Gemini 3.1 Pro',
      detail: 'Gemini 3.1 Pro',
      status: 'done',
      start: 120,
      end: 2350,
      tokensIn: 4820,
      tokensOut: 910,
      cost: 0.042,
      input: 'Inspect concurrent writers on handoff.lock',
      output: 'Pinpointed non-atomic writeFile in src/relay/checkpoint.ts',
    },
    {
      id: 'sub-patch',
      name: 'Coder sub-agent',
      kind: 'subagent',
      status: 'done',
      start: 2400,
      end: 6500,
      children: [
        {
          id: 'tool-edit',
          name: 'edit_file',
          kind: 'tool',
          detail: 'src/relay/checkpoint.ts',
          status: 'done',
          start: 2500,
          end: 3200,
          output: '+28 -9 lines (atomic staging rename)',
        },
        {
          id: 'tool-vitest',
          name: 'run_vitest',
          kind: 'tool',
          detail: 'test/relay-lock.test.ts',
          status: 'done',
          start: 3300,
          end: 6420,
          input: 'vitest run test/relay-lock.test.ts',
          output: '42 passed (3.12s)',
        },
      ],
    },
    {
      id: 'llm-sign',
      name: 'Sign handoff receipt v3',
      kind: 'llm',
      model: 'Claude Opus 4.6',
      detail: 'Opus 4.6',
      status: 'done',
      start: 6580,
      end: 7800,
      tokensIn: 1840,
      tokensOut: 340,
      cost: 0.028,
      output: 'relay resume sess_84f2 --receipt checkpoint-v3.json',
    },
  ],
}

const INITIAL_GATES_DECISIONS: readonly DecisionItem[] = [
  {
    id: 'gate-prune',
    title: 'Prune 3 stale worker sockets in /tmp/relay',
    detail: 'Frees orphaned IPC descriptors left by crashed debug sessions older than 24h.',
    tags: ['ipc', 'cleanup'],
    tone: 'warning',
    primary: 'Prune sockets',
    secondary: 'Keep for inspection',
  },
  {
    id: 'gate-pin',
    title: 'Pin checkpoint format to schema v3',
    detail: 'Rejects legacy v2 unlocked handoffs across all 8 local workers.',
    tags: ['schema-v3', 'strict'],
    primary: 'Enforce v3',
    secondary: 'Allow v2 fallback',
  },
]

const ESC = String.fromCharCode(27)
const sgr = (...codes: number[]) => `${ESC}[${codes.join(';')}m`
const RESET = sgr(0)
const TERM_PROMPT = `${sgr(1, 36)}relay@neotokyo${RESET}:${sgr(1, 34)}~/workspace${RESET}$ `
const TERM_BOOT = [
  `${sgr(1)}RELAY HUD v3.4${RESET} · cluster neotokyo-eu-1 · 8 workers online`,
  `${sgr(32)}ok${RESET}  ast-index: 412 modules mapped in 140 ms`,
  `${sgr(32)}ok${RESET}  vitest: 42/42 passed (test/relay-lock.test.ts)`,
  `${sgr(31)}error${RESET}: stale socket /tmp/relay/worker-03.sock awaiting gate approval`,
  '',
].join('\r\n')

export type NeoTokyoDemoProps = {
  scheme: ThemeScheme
  onToggleScheme: () => void
  desktop?: boolean
  place?: NeoTokyoPlaceId
  onPlaceChange?: (place: NeoTokyoPlaceId) => void
  animated?: boolean
  keysIn?: string
}

function NeoTokyoDemoInner({
  scheme,
  onToggleScheme,
  desktop = true,
  place: controlledPlace,
  onPlaceChange,
  animated = true,
}: NeoTokyoDemoProps) {
  const [internalPlace, setInternalPlace] = React.useState<NeoTokyoPlaceId>('session')
  const place = controlledPlace ?? internalPlace
  const setPlace = React.useCallback((next: NeoTokyoPlaceId) => {
    setInternalPlace(next)
    onPlaceChange?.(next)
  }, [onPlaceChange])

  const palette = useCommandPalette()
  const [notices, setNotices] = React.useState<ToastItem[]>([])

  // Session (Chat + ResponseStream + AgentSteering) state
  const [prompts, setPrompts] = useExampleState<readonly { id: string; text: string }[]>('prompts', [
    { id: 'u1', text: 'Fix the intermittent lock failure during multi-agent session handoffs.' },
  ])
  const [chatDraft, setChatDraft] = useExampleState('chatDraft', '')
  const [toolStatus, setToolStatus] = useExampleState<ToolCallCardStatus>('toolStatus', 'success')
  const [streamCount, setStreamCount] = useExampleState('streamCount', ALL_STREAM_WORDS.length)
  const [streamStatus, setStreamStatus] = useExampleState<'streaming' | 'stopped' | 'done'>('streamStatus', 'done')
  const [streamChips, setStreamChips] = useExampleState<readonly ResponseSteer[]>('streamChips', [])
  const [streamBends] = useExampleState<readonly ResponseBend[]>('streamBends', [
    { at: BEND_AT, text: 'Keep summary concise with test count' },
  ])

  const [runStatus, setRunStatus] = useExampleState<'running' | 'paused' | 'done'>('runStatus', 'running')
  const [steerSteps, setSteerSteps] = useExampleState<readonly SteeringStep[]>('steerSteps', INITIAL_STEER_STEPS)
  const [steerQueue, setSteerQueue] = useExampleState<readonly SteeringNote[]>('steerQueue', [
    { id: 'n-init', text: 'Preserve backwards-compatible CLI exit codes' },
  ])
  const [steerDraft, setSteerDraft] = useExampleState('steerDraft', '')

  // Relay (AgentTrail + AgentHandoff) state
  const [trailSteps, setTrailSteps] = useExampleState<readonly TrailStep[]>('trailSteps', INITIAL_TRAIL)
  const [relayTasks, setRelayTasks] = useExampleState<readonly HandoffTask[]>('relayTasks', INITIAL_RELAY_TASKS)
  const [handoffs, setHandoffs] = useExampleState<readonly Handoff[]>('handoffs', INITIAL_HANDOFFS)

  // Code + Terminal state
  const [selectedFile, setSelectedFile] = useExampleState<string>('selectedFile', 'checkpoint.ts')
  const [files, setFiles] = useExampleState<Record<string, string>>('files', () => ({ ...REPO_FILES }))
  const [saveState, setSaveState] = React.useState<'saved' | 'saving' | 'unsaved'>('saved')
  const [codePane, setCodePane] = useExampleState<'split' | 'editor' | 'terminal'>('codePane', 'split')
  const terminalRef = React.useRef<TerminalHandle>(null)
  const terminalId = React.useId()
  const typedRef = React.useRef('')
  const [termBuffer, setTermBuffer] = React.useState<TerminalBufferView | null>(null)
  const [termTick, setTermTick] = React.useState(0)

  // Gates (PermissionRequest + DecisionInbox) state
  const [netDecision, setNetDecision] = useExampleState<{ allowed: boolean; text: string } | undefined>('netDecision', undefined)
  const [netScope, setNetScope] = useExampleState('netScope', 'session')
  const [fsDecision, setFsDecision] = useExampleState<{ allowed: boolean; text: string } | undefined>('fsDecision', undefined)
  const [decisionLog, setDecisionLog] = useExampleState<string>('decisionLog', '2 open gates awaiting operator decision')
  const [schemaLive, setSchemaLive] = useExampleState('schemaLive', false)
  const [operatorPin, setOperatorPin] = React.useState('')
  const [pinError, setPinError] = React.useState<string | null>(null)
  const [pinAttempts, setPinAttempts] = React.useState(0)
  const [pinVerified, setPinVerified] = useExampleState('pinVerified', false)
  const toolTimerRef = React.useRef<number | null>(null)
  const saveTimerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (toolTimerRef.current !== null) window.clearTimeout(toolTimerRef.current)
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
    }
  }, [])

  const copy = React.useContext(ComparisonCopy)
  React.useEffect(() => {
    if (copy || streamStatus !== 'streaming') return
    if (streamCount >= ALL_STREAM_WORDS.length) {
      setStreamStatus('done')
      return
    }
    const timer = window.setInterval(() => {
      setStreamCount((prev) => Math.min(ALL_STREAM_WORDS.length, prev + 1))
    }, 35)
    return () => window.clearInterval(timer)
  }, [copy, streamStatus, streamCount, setStreamCount, setStreamStatus])

  React.useEffect(() => {
    if (place !== 'code') return
    const id = window.setTimeout(() => {
      terminalRef.current?.clear()
      terminalRef.current?.write(`${TERM_BOOT}\r\n${TERM_PROMPT}`)
    }, 40)
    return () => window.clearTimeout(id)
  }, [place])

  useInteractionUndo({
    onOffer: (entry) =>
      setNotices((list) => [
        ...list.filter((n) => n.id !== entry.id),
        { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
      ]),
    onConsumed: (entry) => setNotices((list) => list.filter((n) => n.id !== entry.id)),
  })

  useCommand({ id: 'neotokyo.go.session', label: 'Open Session', group: 'Navigation', icon: <Icon name="ai" />, when: place !== 'session', run: () => setPlace('session') })
  useCommand({ id: 'neotokyo.go.relay', label: 'Open Relay', group: 'Navigation', icon: <Icon name="branch" />, when: place !== 'relay', run: () => setPlace('relay') })
  useCommand({ id: 'neotokyo.go.code', label: 'Open Code', group: 'Navigation', icon: <Icon name="terminal" />, when: place !== 'code', run: () => setPlace('code') })
  useCommand({ id: 'neotokyo.go.traces', label: 'Open Traces', group: 'Navigation', icon: <Icon name="stats" />, when: place !== 'traces', run: () => setPlace('traces') })
  useCommand({ id: 'neotokyo.go.gates', label: 'Open Gates', group: 'Navigation', icon: <Icon name="key" />, when: place !== 'gates', run: () => setPlace('gates') })

  useCommand({
    id: 'neotokyo.replay',
    label: 'Replay agent response stream',
    group: 'Session',
    keys: 'R',
    icon: <Icon name="refresh" />,
    run: () => {
      setPlace('session')
      setStreamCount(0)
      setStreamStatus('streaming')
    },
  })

  useCommand({
    id: 'neotokyo.scheme',
    label: scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme',
    group: 'View',
    icon: <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />,
    run: onToggleScheme,
  })

  const advanceSteerStep = () => {
    const prevSteps = steerSteps
    const prevQueue = steerQueue
    const currentIdx = steerSteps.findIndex((s) => s.status === 'running')
    if (currentIdx < 0) return
    const nextSteps: readonly SteeringStep[] = steerSteps.map((step, idx) => {
      if (idx === currentIdx) return { ...step, status: 'done' as const, progress: undefined }
      if (idx === currentIdx + 1) {
        return {
          ...step,
          status: 'running' as const,
          progress: 45,
          notes: [...(step.notes ?? []), ...steerQueue],
        }
      }
      return step
    })
    const allDone = !nextSteps.some((s) => s.status === 'running')
    setSteerSteps(nextSteps)
    setSteerQueue([])
    if (allDone) setRunStatus('done')
    return { prevSteps, prevQueue }
  }

  const handleTerminalData = (data: string) => {
    for (const ch of data) {
      if (ch === '\r') {
        const cmd = typedRef.current.trim()
        typedRef.current = ''
        const reply =
          cmd === 'help'
            ? 'commands: status, test, handoff, clear'
            : cmd === 'status'
              ? `${sgr(32)}8/8 workers healthy${RESET} · lock retries: 0`
              : cmd === 'test'
                ? `${sgr(32)}PASS${RESET} test/relay-lock.test.ts (42 tests in 1.18s)`
                : cmd === 'clear'
                  ? ''
                  : cmd
                    ? `executed: ${sgr(33)}${cmd}${RESET}`
                    : ''
        if (cmd === 'clear') {
          terminalRef.current?.clear()
          terminalRef.current?.write(TERM_PROMPT)
        } else {
          terminalRef.current?.write(`\r\n${reply ? `${reply}\r\n` : ''}${TERM_PROMPT}`)
        }
      } else if (ch === '\x7f') {
        if (typedRef.current) {
          typedRef.current = typedRef.current.slice(0, -1)
          terminalRef.current?.write('\b \b')
        }
      } else if (ch >= ' ') {
        typedRef.current += ch
        terminalRef.current?.write(ch)
      }
    }
  }

  const termMarks = React.useMemo<OverviewMark[]>(() => {
    if (!termBuffer) return []
    return Array.from({ length: termBuffer.length }, (_, i) => i)
      .filter((i) => /error/i.test(termBuffer.line(i)))
      .map((line) => ({ line, tone: 'destructive' as const }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termBuffer, termTick])

  const titleLevel = useTitleLevel()
  const openGatesCount = (netDecision === undefined ? 1 : 0) + (fsDecision === undefined ? 1 : 0)
  const placesWithCounts = React.useMemo<readonly ThemePlace[]>(
    () => PLACES.map((p) => (p.id === 'gates' && openGatesCount > 0 ? { ...p, count: openGatesCount } : p)),
    [openGatesCount],
  )

  const streamText = ALL_STREAM_WORDS.slice(0, streamCount).join('')


  return (
    <>
      <ThemeShell
        frame="hud"
        pageHead={{ level: titleLevel }}
        desktop={desktop}
        animated={animated}
        brand={{ name: 'Relay HUD', page: [PLACES.find((p) => p.id === place)?.label ?? 'Session'] }}
        places={placesWithCounts}
        place={place}
        onPlaceChange={(id) => setPlace(id as NeoTokyoPlaceId)}
        contentLabel={PLACES.find((p) => p.id === place)?.label ?? 'Relay HUD'}
        windowControls={
          desktop ? (
            <div inert aria-hidden="true" className="flex self-stretch">
              <WindowControls onMinimize={() => {}} onMaximizeToggle={() => {}} onClose={() => {}} />
            </div>
          ) : undefined
        }
        tools={
          <>
            <ToolbarButton
              variant="quiet"
              label="Command palette"
              shortcut="Ctrl K"
              icon={<Icon name="search" />}
              onClick={() => palette.setOpen(true)}
            >
              Commands
            </ToolbarButton>
            <ToolbarButton
              variant="quiet"
              label="Replay stream"
              icon={<Icon name="refresh" />}
              onClick={() => {
                setPlace('session')
                setStreamCount(0)
                setStreamStatus('streaming')
              }}
            />
            <ToolbarButton
              variant="quiet"
              label={scheme === 'dark' ? 'Switch to light scheme' : 'Switch to dark scheme'}
              icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />}
              onClick={onToggleScheme}
            />
          </>
        }
        status={
          <StatusBar aria-label="Cluster telemetry">
            <StatusCell tone="success">NEOTOKYO-EU-1</StatusCell>
            <StatusCell mono>WORKERS 8/8</StatusCell>
            <StatusCell mono><Count figure value={openGatesCount} showZero /> GATES OPEN</StatusCell>
            <StatusCell mono tone="success">RETRIES 0/M</StatusCell>
            <StatusCell mono>P95 180MS</StatusCell>
            <StatusCell mono>7.9K · $0.070</StatusCell>
            <StatusCell end>
              <KeyHints ids={['neotokyo.replay', UNDO_COMMAND]} />
            </StatusCell>
          </StatusBar>
        }
      >
        {desktop ? <PlaceTitle>{PLACES.find((p) => p.id === place)?.label}</PlaceTitle> : null}
        {place === 'session' ? (
          <ScrollArea aria-label="Relay HUD workspace" fill>
            <Page wide>
              <div className="@container">
                <div className="grid items-start gap-4 @2xl:grid-cols-[minmax(0,1.35fr)_minmax(19rem,0.92fr)]">
                  <div data-primary-region="" className="min-w-0">
                    <Column gap="md">
                      <Cluster justify="between" align="center">
                        <Column gap="xs">
                          <Text variant="caption" mono>Opus 4.6 · atomic-checkpoint-v3</Text>
                          <Heading level={2} size="card">Active agent thread</Heading>
                        </Column>
                        {/* The answer was verified: the theme's laser passes once over the badge, which stays as the still mark. */}
                        <Attention trigger={streamStatus === 'done'} animated={animated}>
                          {streamStatus === 'done' ? <Badge tone="success">Verified</Badge>
                            : streamStatus === 'streaming' ? <Badge tone="spot">Streaming</Badge>
                              : <Badge variant="secondary">Stopped</Badge>}
                        </Attention>
                      </Cluster>
                      <Separator decorative />
                      <Conversation label="Relay engineering session" busy={streamStatus === 'streaming'}>
                        {prompts.map((p) => (
                          <Message key={p.id} from="user">
                            {p.text}
                          </Message>
                        ))}
                        <Reasoning seconds={2}>
                          Traced concurrent handoff failures to unlocked <code className="font-mono text-accent">writeFile</code> calls in <code className="font-mono text-accent">src/relay/checkpoint.ts</code>. Verifying atomic staging rename across 8 worker processes.
                        </Reasoning>
                        <ToolCallGroup defaultOpen={false} animated={animated}>
                          <ToolCallCard
                            name="read_file"
                            icon="fileText"
                            summary="src/relay/checkpoint.ts (48 lines)"
                            status="success"
                            duration={95}
                            args={{ path: 'src/relay/checkpoint.ts' }}
                            result={{ lines: 48, writers: 2 }}
                            animated={animated}
                          />
                          <ToolCallCard
                            name="run_vitest"
                            icon="terminal"
                            summary={toolStatus === 'error' ? '1 lock timeout' : toolStatus === 'running' ? 'Re-running…' : '42/42 passed'}
                            status={toolStatus}
                            duration={toolStatus === 'success' ? 1180 : undefined}
                            error="Worker #3 held stale socket lock."
                            args={{ suite: 'test/relay-lock.test.ts', workers: 8 }}
                            result={toolStatus === 'success' ? { passed: 42, failed: 0 } : undefined}
                            onRetry={() => {
                              setToolStatus('running')
                              if (toolTimerRef.current !== null) window.clearTimeout(toolTimerRef.current)
                              toolTimerRef.current = window.setTimeout(() => setToolStatus('success'), 450)
                            }}
                            animated={animated}
                          />
                        </ToolCallGroup>
                        <ResponseStream
                          agent={{ id: 'coder', name: 'Coder · Opus 4.6' }}
                          text={streamText}
                          status={streamStatus}
                          bends={streamCount >= ALL_STREAM_WORDS.length ? streamBends : []}
                          steer={streamChips}
                          meta={{ tokens: 1250, ms: 3120 }}
                          onStop={() => setStreamStatus('stopped')}
                          onContinue={() => setStreamStatus('streaming')}
                          onRegenerate={() => {
                            setStreamCount(0)
                            setStreamStatus('streaming')
                          }}
                          animated={animated}
                        />
                      </Conversation>

                      <Column width="page" pad="lg" gap="md">
                        <Suggestions
                          label="Quick follow-ups"
                          items={[
                            { id: 's-bench', label: 'Benchmark 16 workers' },
                            { id: 's-diff', label: 'Schema v3 diff' },
                            { id: 's-handoff', label: 'Auditor handoff' },
                          ]}
                          onSelect={(item) => setChatDraft(item.label)}
                        />

                        <PromptInput
                          value={chatDraft}
                          onValueChange={setChatDraft}
                          label="Ask or instruct Relay agent"
                          placeholder="Steer active run or dispatch command…"
                          onSubmit={(text) => {
                            if (!text.trim()) return
                            setPrompts((prev) => [...prev, { id: `u-${Date.now()}`, text }])
                            setChatDraft('')
                            setStreamChips((prev) => [...prev, { id: `c-${Date.now()}`, kind: 'steer', text }])
                            setStreamCount(0)
                            setStreamStatus('streaming')
                          }}
                        />
                      </Column>
                    </Column>
                  </div>

                  <Card data-primary-region="">
                    <Column gap="md">
                    <AgentSteering
                      title="Atomic checkpoint migration"
                      agent="Coder · Opus 4.6"
                      elapsed="1 min 42 s"
                      status={runStatus}
                      steps={steerSteps}
                      queue={steerQueue}
                      draft={steerDraft}
                      onDraftChange={setSteerDraft}
                      placeholder="Queue instruction for next step…"
                      onQueue={(text) => {
                        setSteerQueue((prev) => [...prev, { id: `q-${Date.now()}`, text }])
                        setSteerDraft('')
                      }}
                      onInterrupt={(text, queuedId) => {
                        const note = { id: queuedId ?? `now-${Date.now()}`, text }
                        if (queuedId) setSteerQueue((prev) => prev.filter((q) => q.id !== queuedId))
                        else setSteerDraft('')
                        setSteerSteps((prev) =>
                          prev.map((s) => (s.status === 'running' ? { ...s, notes: [...(s.notes ?? []), note] } : s)),
                        )
                      }}
                      onRemove={(id) => setSteerQueue((prev) => prev.filter((q) => q.id !== id))}
                      onPause={() => setRunStatus('paused')}
                      onResume={() => setRunStatus('running')}
                      animated={animated}
                    />
                    <Cluster justify="between" align="center">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={runStatus === 'done'}
                        disabledReason="All plan steps have completed"
                        onAction={() => {
                          advanceSteerStep()
                        }}
                        undo={{
                          label: 'Advanced steering plan step',
                          run: () => {
                            setSteerSteps(INITIAL_STEER_STEPS)
                            setRunStatus('running')
                          },
                        }}
                      >
                        <Icon name="play" />
                        Advance step
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSteerSteps(INITIAL_STEER_STEPS)
                          setSteerQueue([{ id: 'n-init', text: 'Preserve backwards-compatible CLI exit codes' }])
                          setRunStatus('running')
                        }}
                      >
                        <Icon name="refresh" />
                        Reset
                      </Button>
                    </Cluster>
                    </Column>
                  </Card>
                </div>
              </div>
            </Page>
          </ScrollArea>
        ) : place === 'relay' ? (
          <ScrollArea aria-label="Relay HUD workspace" fill>
            <Page>
              <div className="@container">
                <Column gap="lg">
                  <div className="grid items-start gap-3 @2xl:grid-cols-2">
                  <AgentTrail
                    title="Harmonize checkpoint protocol v3"
                    agent={{ name: 'Orchestrator', logo: <Icon name="ai" className="size-4" /> }}
                    steps={trailSteps}
                    onApprove={(target) =>
                      setTrailSteps((prev) =>
                        prev.map((s) =>
                          s.id === target.id
                            ? { ...s, state: 'done', duration: 920 }
                            : s.id === 'verify'
                              ? { ...s, state: 'done', duration: 11_400, substeps: s.substeps?.map((sub) => ({ ...sub, state: 'done' as const })) }
                              : s,
                        ),
                      )
                    }
                    onDecline={(target) =>
                      setTrailSteps((prev) => prev.map((s) => (s.id === target.id ? { ...s, state: 'declined' } : s)))
                    }
                    animated={animated}
                  />
                  <ChangeSummary
                    title="Telemetry delta after patch"
                    period="Last 15 min"
                    icon="stats"
                    changes={DELTA_METRICS}
                    animated={animated}
                  />
                </div>

                <Separator decorative />

                <AgentHandoff
                  agents={RELAY_AGENTS}
                  handoffs={handoffs}
                  tasks={relayTasks}
                  onAssign={(task, agent) => {
                    setRelayTasks((prev) =>
                      prev.map((t) => (t.id === task.id ? { ...t, agent: agent.id, status: 'working', note: `Routed to ${agent.name}` } : t)),
                    )
                    if (agent.id === 'auditor' && !handoffs.some((h) => h.id === 'ho-85')) {
                      setHandoffs((prev) => [
                        ...prev,
                        {
                          id: 'ho-85',
                          from: 'coder',
                          to: 'auditor',
                          task: task.title,
                          items: [
                            { id: 'p1', label: 'Atomic staging rename (+28 −9)', kind: 'file' },
                            { id: 'p2', label: '42/42 Vitest cases green', kind: 'fact' },
                          ],
                        },
                      ])
                    }
                  }}
                  onRestore={(handoff, item) =>
                    setHandoffs((prev) =>
                      prev.map((h) =>
                        h.id !== handoff.id
                          ? h
                          : { ...h, items: h.items.map((it) => (it.id === item.id ? { ...it, lost: false, why: undefined } : it)) },
                      ),
                    )
                  }
                  animated={animated}
                />
                </Column>
              </div>
            </Page>
          </ScrollArea>
        ) : place === 'code' ? (
          <ScrollArea aria-label="Relay HUD workspace" fill>
            <Page>
              <div className="@container">
                <Column gap="md">
                  <Cluster justify="between" align="center" wrap>
                  <Cluster gap="sm" align="center">
                    <Heading level={2} size="card">{selectedFile}</Heading>
                    <SaveStatus
                      state={saveState}
                      onRetry={() => {
                        setSaveState('saving')
                        if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
                        saveTimerRef.current = window.setTimeout(() => setSaveState('saved'), 280)
                      }}
                    />
                    <CopyButton
                      value={files[selectedFile] ?? ''}
                      label="Copy file"
                      copiedLabel="Copied"
                      showLabel
                      confirmFill
                      variant="outline"
                      size="xs"
                    />
                  </Cluster>
                  <ToggleGroup
                    aria-label="Workspace panes"
                    value={codePane}
                    onValueChange={(v) => v && setCodePane(v as 'split' | 'editor' | 'terminal')}
                    animated={animated}
                  >
                    <ToggleGroupItem value="split">Split</ToggleGroupItem>
                    <ToggleGroupItem value="editor">Editor</ToggleGroupItem>
                    <ToggleGroupItem value="terminal">Terminal</ToggleGroupItem>
                  </ToggleGroup>
                </Cluster>

                <div className="grid gap-3 @2xl:grid-cols-[15.5rem_minmax(0,1fr)]">
                  <div className="flex h-64 flex-col border border-line bg-raised p-2 @2xl:h-116">
                    <Tree
                      aria-label="Repository files"
                      nodes={REPO_TREE}
                      selected={selectedFile}
                      defaultExpanded={['src', 'src/relay', 'test']}
                      onSelect={(id) => {
                        if (id && REPO_FILES[id]) setSelectedFile(id)
                      }}
                      animated={animated}
                      className="h-full"
                    />
                  </div>

                  <Column gap="sm">
                    {codePane !== 'terminal' ? (
                      <div className={codePane === 'split' ? 'h-60 border border-line' : 'h-112 border border-line'}>
                        <CodeView
                          className="h-full"
                          fileName={selectedFile}
                          docId={selectedFile}
                          value={files[selectedFile] ?? ''}
                          lineNumbers
                          aria-label={`Editor for ${selectedFile}`}
                          onChange={(next) => {
                            setFiles((prev) => ({ ...prev, [selectedFile]: next }))
                            setSaveState('unsaved')
                          }}
                        />
                      </div>
                    ) : null}

                    {codePane !== 'editor' ? (
                      <div className={codePane === 'split' ? 'flex h-48 gap-1 border border-line bg-paper p-1' : 'flex h-112 gap-1 border border-line bg-paper p-1'}>
                        <Terminal
                          ref={terminalRef}
                          id={terminalId}
                          aria-label="Relay HUD shell"
                          className="min-w-0 flex-1"
                          onData={handleTerminalData}
                          onBufferChange={(buf) => {
                            setTermBuffer(buf)
                            setTermTick((t) => t + 1)
                          }}
                        />
                        {termBuffer ? (
                          <OverviewStrip
                            aria-controls={terminalId}
                            count={termBuffer.length}
                            extent={(index) => textExtent(termBuffer.line(index))}
                            viewport={{ start: termBuffer.viewportY, size: termBuffer.rows }}
                            columns={Math.min(termBuffer.cols, 80)}
                            marks={termMarks}
                            revision={termTick}
                            onSeek={(line) => terminalRef.current?.scrollToLine(line)}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </Column>
                </div>
                </Column>
              </div>
            </Page>
          </ScrollArea>
        ) : place === 'traces' ? (
          <ScrollArea aria-label="Relay HUD workspace" fill>
            <Page>
              <Column gap="lg">
                <Grid min="sm" gap="md">
                  <Metric label="Total span duration" value="7.84 s" delta={{ value: '34% faster', direction: 'down', tone: 'success' }} />
                  <Metric label="Prompt + output tokens" value="7,910" caption="6,660 in · 1,250 out" />
                  <Metric label="Run cost" value="$0.070" caption="2 LLM calls · 2 tools" />
                </Grid>
                <TraceWaterfall root={TRACE_ROOT} animated={animated} />
              </Column>
            </Page>
          </ScrollArea>
        ) : (
          <ScrollArea aria-label="Relay HUD workspace" fill>
            <Page>
              <div className="@container">
                <Column gap="lg">
                  <div className="grid items-start gap-3 @2xl:grid-cols-2">
                  <PermissionRequest
                    title="Coder agent wants to reach telemetry registry"
                    target="Cluster neotokyo-eu-1"
                    icon="globe"
                    reason="Upload signed checkpoint receipt #84 and fetch peer worker checksums."
                    caution={{ title: 'External HTTPS egress', text: 'Sends digest hashes only; source files stay local.' }}
                    items={[
                      {
                        id: 'host-1',
                        label: 'telemetry.relay.internal:443',
                        code: true,
                        facts: [
                          { name: 'Protocol', value: 'TLS 1.3 · mTLS' },
                          { name: 'Payload', value: 'checkpoint-v3.json (1.2 KB)', code: true },
                        ],
                      },
                    ]}
                    scopes={[
                      { id: 'once', label: 'This run' },
                      { id: 'session', label: 'This session' },
                      { id: 'always', label: 'Always' },
                    ]}
                    scope={netScope}
                    onScopeChange={setNetScope}
                    decision={netDecision}
                    onAllow={() => setNetDecision({ allowed: true, text: 'Allowed for selected scope' })}
                    onDeny={() => setNetDecision({ allowed: false, text: 'Denied by operator' })}
                    onChange={() => setNetDecision(undefined)}
                  />

                  <PermissionRequest
                    title="Runner wants to remove stale UNIX socket"
                    target="/tmp/relay/worker-03.sock"
                    icon="terminal"
                    reason="Unblocks worker #3 before running the 8-process stress suite."
                    items={[
                      {
                        id: 'sock-1',
                        label: 'rm -f /tmp/relay/worker-03.sock',
                        code: true,
                        facts: [{ name: 'Owner', value: 'relay-daemon (PID 4182, exited)' }],
                      },
                    ]}
                    decision={fsDecision}
                    onAllow={() => setFsDecision({ allowed: true, text: 'Allowed once' })}
                    onDeny={() => setFsDecision({ allowed: false, text: 'Denied by operator' })}
                    onChange={() => setFsDecision(undefined)}
                  />
                </div>

                <Column gap="xs">
                  <Cluster justify="between" align="center">
                    <Heading level={2} size="card">Operator decision queue</Heading>
                    <Text variant="note">{decisionLog}</Text>
                  </Cluster>
                  <DecisionInbox
                    decisions={INITIAL_GATES_DECISIONS}
                    animated={animated}
                    onDecide={(item, answer) => {
                      const pick = answer === 'primary' ? item.primary : item.secondary
                      setDecisionLog(`Resolved: ${item.title} → ${pick}`)
                    }}
                  />
                </Column>

                <div className="grid items-start gap-3 @2xl:grid-cols-2">
                  <Card title="Production rollout gate" description="High-stakes confirmation before writing schema v3 across 8 workers" gap="md">
                    <SlideToConfirm
                      label="Slide to publish schema v3"
                      confirmedLabel="Schema v3 live"
                      confirmed={schemaLive}
                      animated={animated}
                      onConfirm={async () => {
                        await new Promise((resolve) => setTimeout(resolve, 450))
                        setSchemaLive(true)
                        setDecisionLog('Published checkpoint schema v3 across cluster neotokyo-eu-1')
                      }}
                    />
                    <Cluster justify="between" align="center" wrap>
                      <Button
                        variant="destructive"
                        size="sm"
                        hold
                        holdText="Holding worker recycle…"
                        confirmText="Workers recycled"
                        animated={animated}
                        onAction={() => setDecisionLog('Recycled 8 cluster workers cleanly')}
                      >
                        Hold to recycle workers
                      </Button>
                      {schemaLive ? (
                        <Button variant="link" size="sm" onClick={() => setSchemaLive(false)}>Reset gate</Button>
                      ) : null}
                    </Cluster>
                  </Card>

                  <Card title="Operator 2FA token" description="Enter 491307 to authorize signed receipt release — wrong codes shake" gap="md">
                    <PinInput
                      label="Operator authorization code"
                      length={6}
                      otp
                      value={operatorPin}
                      onValueChange={(next) => {
                        setOperatorPin(next)
                        if (pinVerified) setPinVerified(false)
                        if (pinError && next.length < 6) setPinError(null)
                      }}
                      onComplete={(code) => {
                        if (code === '491307') {
                          setPinVerified(true)
                          setPinError(null)
                          setDecisionLog('Operator hardware token verified')
                          return true
                        }
                        setPinVerified(false)
                        setPinAttempts((n) => n + 1)
                        setPinError('Invalid token. Demo code: 491307.')
                        return false
                      }}
                      invalid={Boolean(pinError)}
                      error={pinError ?? undefined}
                      errorKey={pinAttempts}
                      animated={animated}
                    />
                    <Cluster gap="xs" wrap align="center">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          setOperatorPin('111111')
                          setPinVerified(false)
                          setPinAttempts((n) => n + 1)
                          setPinError('Invalid token. Demo code: 491307.')
                        }}
                      >
                        Test wrong token
                      </Button>
                      {pinVerified ? <Badge tone="success">Authorized</Badge> : null}
                    </Cluster>
                  </Card>
                </div>
                </Column>
              </div>
            </Page>
          </ScrollArea>
        )}
      </ThemeShell>
      <CommandPalette animated={animated} />
      <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} animated={animated} />
    </>
  )
}

export function NeoTokyoDemo(props: NeoTokyoDemoProps) {
  return (
    <WordsProvider words={DEFAULT_WORDS}>
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <NeoTokyoDemoInner {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
