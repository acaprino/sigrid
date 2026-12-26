// Live interactive showcase demos for the six agent-workflow patterns: `ChangeSummary`, `DecisionInbox`,
// `ToolCallCard` / `ToolCallGroup`, `AgentTrail`, `AgentHandoff` and `TraceWaterfall`.
import { ReturnSummary } from './demos/return-summary'
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text } from '../src/primitives'
import {
  ChangeSummary,
  ToolCallCard,
  ToolCallGroup,
  type MetricChange,
  type ToolCallCardStatus,
} from '../src/components'
import {
  AgentHandoff,
  TraceWaterfall,
  AgentTrail,
  DecisionInbox,
  type Handoff,
  type HandoffAgent,
  type HandoffTask,
  type TraceSpan,
  type DecisionItem,
  type TrailStep,
} from '../src/assemblies'
import { Code, Row, Section } from './parts'

const SCAN_CHANGES: readonly MetricChange[] = [
  { id: 'copies', label: 'Discovered installs', change: 'Up to 14 copies (+3 new)', tone: 'good', direction: 'up' },
  { id: 'active', label: 'Active version', change: 'v2.4.1 (latest available)', tone: 'good', direction: 'up' },
  { id: 'shadowed', label: 'PATH conflicts', change: '2 copies shadowed by earlier entries', detail: '/usr/local/bin/tool before ~/.local/bin/tool', tone: 'warning' },
  { id: 'broken', label: 'Broken shims', change: 'Down to 1 stale symlink', tone: 'bad', direction: 'down' },
  { id: 'config', label: 'Profiles checked', change: '4 unchanged since last scan', tone: 'neutral' },
]

const WEEKLY_CHANGES: readonly MetricChange[] = [
  { id: 'rev', label: 'Completed runs', change: 'Up 12.4% to 1,420', tone: 'good', direction: 'up' },
  { id: 'lat', label: 'Median latency', change: 'Down 18% to 1.9 s', tone: 'good', direction: 'down' },
  { id: 'err', label: 'Tool timeouts', change: 'Up 2 cases on search', tone: 'bad', direction: 'up' },
]

export function ChangeSummaryShowcase({ animated }: { animated: boolean }) {
  const [view, setView] = React.useState<'scan' | 'weekly'>('scan')
  const items = view === 'scan' ? SCAN_CHANGES : WEEKLY_CHANGES

  return (
    <Section
      id="change-summary"
      title="ChangeSummary"
      note={
        <>
          Compact delta card imported from <Code>@acaprino/sigrid/components</Code>. Pairs each label with a tinted
          semantic direction mark and tabular figures, stacking cleanly below 400px containers.
        </>
      }
    >
      <Row label="Interactive scan and metrics delta">
        <div className="w-full max-w-lg">
          <Column gap="sm">
            <Cluster gap="xs">
              <Button variant={view === 'scan' ? 'outline' : 'ghost'} size="xs" animated={animated} onClick={() => setView('scan')}>
                Inventory scan
              </Button>
              <Button variant={view === 'weekly' ? 'outline' : 'ghost'} size="xs" animated={animated} onClick={() => setView('weekly')}>
                Weekly metrics
              </Button>
            </Cluster>
            <ChangeSummary
              title={view === 'scan' ? 'Scan summary' : "What's changed"}
              period={view === 'scan' ? 'Just now' : 'This week'}
              icon={view === 'scan' ? 'search' : 'stats'}
              changes={items}
              animated={animated}
            />
          </Column>
        </div>
      </Row>
    </Section>
  )
}

const INITIAL_DECISIONS: readonly DecisionItem[] = [
  {
    id: 'replace-hook',
    title: 'Replace legacy post-install hook',
    detail: 'Rewrites the manifest entry to use the unified verification script across both harnesses.',
    tags: ['plugin-audit', 'codex'],
    tone: 'warning',
    primary: 'Replace hook',
    secondary: 'Keep current',
  },
  {
    id: 'remove-dup',
    title: 'Remove shadowed skill duplicate',
    detail: 'Deletes the obsolete local override so the shared registry version takes precedence.',
    tags: ['skill-sync', 'claude-code'],
    tone: 'danger',
    primary: 'Remove duplicate',
    secondary: 'Skip for now',
  },
  {
    id: 'enable-strict',
    title: 'Enable strict schema validation on save',
    detail: 'Blocks malformed rule manifests before writing them to disk.',
    tags: ['validator', 'all'],
    primary: 'Enable strict',
    secondary: 'Leave advisory',
    collapsed: true,
  },
]

export function DecisionInboxShowcase({ animated }: { animated: boolean }) {
  const [key, setKey] = React.useState(0)
  const [log, setLog] = React.useState<readonly string[]>([])

  return (
    <Section
      id="decision-inbox"
      title="DecisionInbox"
      note={
        <>
          Use <Code>@acaprino/sigrid/assemblies</Code>. Open a request for review or offer quick answers. Answering confirms
          inline, folds the row away, and opens the next folded decision while keeping R3 action weight calm.
        </>
      }
    >
      <Row label="Triage decisions">
        <div className="w-full max-w-md">
          <Column gap="sm">
            <DecisionInbox
              key={key}
              label="Plugin decisions"
              decisions={INITIAL_DECISIONS}
              animated={animated}
              onDecide={(decision, answer) => {
                const label = answer === 'primary' ? decision.primary : decision.secondary
                setLog((prev) => [`${decision.title} → ${label}`, ...prev].slice(0, 4))
              }}
            />
            <Cluster justify="between" align="center">
              <Text variant="note">{log[0] ?? 'Pick an answer to see inline confirmation and auto-fold.'}</Text>
              <Button
                variant="outline"
                size="xs"
                animated={animated}
                onClick={() => {
                  setKey((prev) => prev + 1)
                  setLog([])
                }}
              >
                <Icon name="refresh" />
                Reset queue
              </Button>
            </Cluster>
          </Column>
        </div>
      </Row>
      <Row label="While you were away · open a request, correct it or jump to the report">
        <ReturnSummary animated={animated} />
      </Row>
    </Section>
  )
}

export function ToolCallCardShowcase({ animated }: { animated: boolean }) {
  const [retryStatus, setRetryStatus] = React.useState<ToolCallCardStatus>('error')

  const retryCall = () => {
    setRetryStatus('running')
    window.setTimeout(() => setRetryStatus('success'), 600)
  }

  return (
    <Section
      id="tool-call-card"
      title="ToolCallCard and ToolCallGroup"
      note={
        <>
          Expandable tool invocation cards and collapsible group summaries imported from{' '}
          <Code>@acaprino/sigrid/components</Code>. Pretty-prints JSON arguments and results with token coloring, copy
          buttons, height caps and inline error retry.
        </>
      }
    >
      <Row label="Grouped under an assistant turn">
        <div className="w-full max-w-xl">
          <Column gap="sm">
            <ToolCallGroup defaultOpen animated={animated}>
              <ToolCallCard
                name="read_file"
                icon="fileText"
                summary="src/handoff/receipt.ts (142 lines)"
                status="success"
                duration={180}
                args={{ path: 'src/handoff/receipt.ts', startLine: 1, endLine: 142 }}
                result={{ ok: true, lines: 142, subagents: ['researcher', 'verifier'] }}
                animated={animated}
              />
              <ToolCallCard
                name="search_registry"
                icon="search"
                summary="Matched 4 session checkpoints"
                status="success"
                duration={940}
                args={{ query: 'session-handoff', includeLostContext: true, limit: 10 }}
                result={{
                  total: 4,
                  checkpoints: [
                    { id: 'cp-01', agent: 'claude-code', status: 'exported' },
                    { id: 'cp-02', agent: 'codex', status: 'ready' },
                  ],
                }}
                animated={animated}
              />
              <ToolCallCard
                name="verify_resume_cmd"
                icon="terminal"
                summary={retryStatus === 'error' ? 'Exited with code 1' : retryStatus === 'running' ? 'Re-checking…' : 'Session token verified'}
                status={retryStatus}
                duration={retryStatus === 'success' ? 410 : undefined}
                error="Session lock file was busy; retry once the writer finishes."
                args={{ command: 'codex resume sess_9a41f --attach-handoff' }}
                result={retryStatus === 'success' ? { verified: true, resumeReady: true } : undefined}
                onRetry={retryCall}
                animated={animated}
              />
            </ToolCallGroup>
            {retryStatus === 'success' ? (
              <Button variant="ghost" size="xs" animated={animated} className="self-start" onClick={() => setRetryStatus('error')}>
                Simulate failure again
              </Button>
            ) : null}
          </Column>
        </div>
      </Row>
    </Section>
  )
}

function makeInitialTrail(now: number): readonly TrailStep[] {
  return [
    { id: 'inspect', title: 'Validate input manifests', state: 'done', duration: 3200, tool: { name: 'Schema', icon: 'fileText' } },
    { id: 'diff', title: 'Compute harmonization plan', state: 'done', duration: 9400, tool: { name: 'Planner', icon: 'branch' } },
    {
      id: 'apply',
      title: 'Apply plugin updates',
      state: 'running',
      status: 'Syncing',
      startedAt: now - 14_000,
      tool: { name: 'Sync', icon: 'package' },
      substeps: [
        { id: 's1', title: 'Backed up existing registry', detail: 'backup-1209.json' },
        { id: 's2', title: 'Updated codex skill pointers', detail: '4 files' },
        { id: 's3', title: 'Reconciled hook permissions', detail: '+12 -4' },
        { id: 's4', title: 'Verified workspace links', detail: '8/8 ok' },
        { id: 's5', title: 'Checking stale overrides', detail: '2 warnings' },
        { id: 's6', title: 'Writing harmonized index', detail: 'index.json', state: 'running' },
        { id: 's7', title: 'Flush integrity checksum', detail: 'pending', state: 'pending' },
      ],
    },
    {
      id: 'save',
      title: 'Write final config to both harnesses',
      state: 'waiting',
      gate: true,
      ask: 'Overwrite 2 local hook definitions and remove 1 shadowed copy across claude-code and codex.',
    },
    { id: 'summary', title: 'Emit audit receipt', state: 'pending' },
  ]
}

export function AgentTrailShowcase({ animated }: { animated: boolean }) {
  const [steps, setSteps] = React.useState<readonly TrailStep[]>(() => makeInitialTrail(Date.now()))

  const handleApprove = (target: TrailStep) => {
    setSteps((prev) =>
      prev.map((step) => {
        if (step.id === target.id) return { ...step, state: 'done', duration: 1800 }
        if (step.id === 'summary') return { ...step, state: 'done', duration: 600 }
        if (step.id === 'apply') {
          return {
            ...step,
            state: 'done',
            duration: 16_000,
            substeps: step.substeps?.map((sub) => ({ ...sub, state: 'done' as const })),
          }
        }
        return step
      }),
    )
  }

  const handleDecline = (target: TrailStep) => {
    setSteps((prev) => prev.map((step) => (step.id === target.id ? { ...step, state: 'declined' } : step)))
  }

  return (
    <Section
      id="agent-trail"
      title="AgentTrail"
      note={
        <>
          Quiet vertical execution trail imported from <Code>@acaprino/sigrid/components</Code>. Expands live substeps
          (auto-folding long substep runs to 5 around the active item) and gates risky phases behind an inline «Needs
          you» approval panel.
        </>
      }
    >
      <Row label="Harmonization trail with approval gate">
        <div className="w-full max-w-lg">
          <Column gap="sm">
            <AgentTrail
              title="Harmonize workspace plugins"
              agent={{ name: 'Orchestrator', logo: <Icon name="ai" className="size-4" /> }}
              steps={steps}
              onApprove={handleApprove}
              onDecline={handleDecline}
              animated={animated}
            />
            <Button
              variant="outline"
              size="xs"
              animated={animated}
              className="self-start"
              onClick={() => setSteps(makeInitialTrail(Date.now()))}
            >
              <Icon name="refresh" />
              Reset trail
            </Button>
          </Column>
        </div>
      </Row>
    </Section>
  )
}

const HANDOFF_AGENTS: readonly HandoffAgent[] = [
  { id: 'claude', name: 'Claude Code', model: 'Opus 4.6', description: 'Explores codebase and prepares migration plan.' },
  { id: 'codex', name: 'Codex', model: 'GPT-5.3', description: 'Applies edits, runs tests and verifies build.' },
  { id: 'reviewer', name: 'Verifier', model: 'Sonnet 4.6', description: 'Checks final diff and signs off receipt.' },
]

const INITIAL_HANDOFF_TASKS: readonly HandoffTask[] = [
  { id: 't-handoff', title: 'Session handoff #42', status: 'working', agent: 'codex', note: 'Applying patch' },
  { id: 't-next', title: 'Audit CLI flags', status: 'todo' },
]

const INITIAL_HANDOFFS: readonly Handoff[] = [
  {
    id: 'h-1',
    from: 'claude',
    to: 'codex',
    task: 'Session handoff #42',
    command: 'codex resume sess_9a41f --from-receipt handoff-42.json',
    items: [
      { id: 'sub-1', label: 'Subagent: schema-researcher (complete)', kind: 'subagent' },
      { id: 'sub-2', label: 'Subagent: test-auditor (attached)', kind: 'subagent' },
      { id: 'file-1', label: 'src/receipt/handoff.ts', kind: 'file' },
      {
        id: 'lost-1',
        label: '3 raw terminal transcripts',
        kind: 'note',
        lost: true,
        why: 'Exceeded target context budget; condensed into summary notes instead.',
      },
    ],
  },
]

export function AgentHandoffShowcase({ animated }: { animated: boolean }) {
  const [tasks, setTasks] = React.useState<readonly HandoffTask[]>(INITIAL_HANDOFF_TASKS)
  const [handoffs, setHandoffs] = React.useState<readonly Handoff[]>(INITIAL_HANDOFFS)

  const handleAssign = (task: HandoffTask, targetAgent: HandoffAgent) => {
    setTasks((prev) =>
      prev.map((entry) =>
        entry.id === task.id ? { ...entry, agent: targetAgent.id, status: 'working', note: 'Assigned' } : entry,
      ),
    )
    setHandoffs((prev) => {
      if (targetAgent.id !== 'reviewer' || prev.some((h) => h.id === 'h-2')) return prev
      return [
        ...prev,
        {
          id: 'h-2',
          from: 'codex',
          to: 'reviewer',
          task: task.title,
          items: [
            { id: 'patch', label: '4 edited files (+186 -14)', kind: 'file' },
            { id: 'tests', label: 'Unit tests passing (38/38)', kind: 'fact' },
          ],
        },
      ]
    })
  }

  const handleRestore = (handoff: Handoff, item: Handoff['items'][number]) => {
    setHandoffs((prev) =>
      prev.map((entry) =>
        entry.id !== handoff.id
          ? entry
          : {
              ...entry,
              items: entry.items.map((it) => (it.id === item.id ? { ...it, lost: false, why: undefined } : it)),
            },
      ),
    )
  }

  return (
    <Section
      id="agent-handoff"
      title="AgentHandoff"
      note={
        <>
          Multi-agent relay imported from <Code>@acaprino/sigrid/assemblies</Code>. Displays linked agents, transferred
          files and subagents, expandable lost-context explanations with «Add back», copyable resume commands, and
          forward-only drag or keyboard assignment.
        </>
      }
    >
      <Row label="Session handoff receipt and forward relay">
        <div className="w-full">
          <Column gap="sm">
            <AgentHandoff
              agents={HANDOFF_AGENTS}
              handoffs={handoffs}
              tasks={tasks}
              onAssign={handleAssign}
              onRestore={handleRestore}
              animated={animated}
            />
            <Button
              variant="outline"
              size="xs"
              animated={animated}
              className="self-start"
              onClick={() => {
                setTasks(INITIAL_HANDOFF_TASKS)
                setHandoffs(INITIAL_HANDOFFS)
              }}
            >
              <Icon name="refresh" />
              Reset relay
            </Button>
          </Column>
        </div>
      </Row>
    </Section>
  )
}

const SAMPLE_TRACE: TraceSpan = {
  id: 'run',
  name: 'Orchestrator',
  kind: 'agent',
  status: 'done',
  start: 0,
  end: 9600,
  input: 'Transfer Claude Code session #42 to Codex and verify tests',
  children: [
    {
      id: 'plan',
      name: 'Build handoff summary',
      kind: 'llm',
      model: 'Opus 4.6',
      detail: 'Opus 4.6',
      status: 'done',
      start: 200,
      end: 3400,
      tokensIn: 3240,
      tokensOut: 880,
      cost: 0.084,
      input: 'Summarize active files, decisions and subagent outputs.',
      output: 'Prepared 3 files, 2 subagents and 1 omitted transcript.',
    },
    {
      id: 'sub-verify',
      name: 'Schema & test verifier',
      kind: 'subagent',
      status: 'done',
      start: 3500,
      end: 8200,
      children: [
        {
          id: 'tool-read',
          name: 'read_receipt',
          kind: 'tool',
          detail: 'handoff-42.json',
          status: 'done',
          start: 3600,
          end: 4100,
          output: '{ "valid": true, "entries": 4 }',
        },
        {
          id: 'tool-test',
          name: 'run_vitest',
          kind: 'tool',
          detail: 'test/handoff.test.ts',
          status: 'done',
          start: 4200,
          end: 8100,
          input: 'vitest run test/handoff.test.ts',
          output: '38 passed (3.9s)',
        },
      ],
    },
    {
      id: 'final-llm',
      name: 'Format resume receipt',
      kind: 'llm',
      model: 'Sonnet 4.6',
      detail: 'Sonnet 4.6',
      status: 'done',
      start: 8300,
      end: 9550,
      tokensIn: 1420,
      tokensOut: 310,
      cost: 0.019,
      output: 'codex resume sess_9a41f --from-receipt handoff-42.json',
    },
  ],
}

export function TraceWaterfallShowcase({ animated }: { animated: boolean }) {
  return (
    <Section
      id="trace-waterfall"
      title="TraceWaterfall"
      note={
        <>
          Hierarchical execution timeline imported from <Code>@acaprino/sigrid/assemblies</Code>. Plots every agent,
          sub-agent, LLM call and tool span with recursive cost/token roll-ups, slowest-call marking, WAI-ARIA tree
          keyboard navigation, and an inspectable details dialog.
        </>
      }
    >
      <Row label="Completed multi-step run (click or press Enter on any row)">
        <div className="w-full">
          <TraceWaterfall root={SAMPLE_TRACE} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}
