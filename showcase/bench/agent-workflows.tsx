// Isolated bench for agent workflow assemblies & components (Batch 8B):
// `AgentSteering`, `AgentTrail` (full + decline-only), `AgentHandoff`, `TraceWaterfall` (English + Italian),
// `Reasoning`, `ToolCall`, `ToolCallCard`, `ToolCallGroup`, and `PermissionRequest`.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import {
  PermissionRequest,
  Reasoning,
  ToolCall,
  ToolCallCard,
  ToolCallGroup,
  type PermissionItem,
  type PermissionScope,
  type ToolCallCardStatus,
} from '../../src/components'
import {
  AgentHandoff,
  AgentSteering,
  AgentTrail,
  TraceWaterfall,
  type Handoff,
  type HandoffAgent,
  type HandoffTask,
  type SteeringNote,
  type SteeringStep,
  type TraceSpan,
  type TrailStep,
  type TrailSubstep,
} from '../../src/assemblies'

const INITIAL_STEERING_STEPS: readonly SteeringStep[] = [
  { id: 'plan', label: 'Inspect modules', status: 'done', meta: '25s' },
  {
    id: 'edit',
    label: 'Apply patches',
    status: 'running',
    meta: '3 of 5',
    progress: 60,
    notes: [{ id: 'n-init', text: 'Keep existing exports' }],
  },
  { id: 'verify', label: 'Run checks', status: 'todo' },
]

const INITIAL_STEERING_QUEUE: readonly SteeringNote[] = [
  { id: 'q-1', text: 'Update changelog' },
]

const TRAIL_SUBSTEPS: readonly TrailSubstep[] = Array.from({ length: 7 }, (_, idx) => ({
  id: `sub-${idx}`,
  title: `Action ${idx + 1}`,
  state: idx === 3 ? 'running' : idx < 3 ? 'done' : 'pending',
  detail: `src/step-${idx + 1}.ts`,
}))

const INITIAL_TRAIL_STEPS: readonly TrailStep[] = [
  { id: 'st1', title: 'Validate', state: 'done', duration: 3000 },
  { id: 'st2', title: 'Apply', state: 'running', status: 'Writing', substeps: TRAIL_SUBSTEPS },
  { id: 'st3', title: 'Save', state: 'waiting', gate: true, ask: 'Write 2 files?' },
  { id: 'st4', title: 'Publish', state: 'pending', gate: true },
]

const INITIAL_REVIEW_STEPS: readonly TrailStep[] = [
  { id: 'gate', title: 'Write', state: 'waiting', gate: true, ask: 'Confirm write access?' },
]

const HANDOFF_AGENTS: readonly HandoffAgent[] = [
  { id: 'claude', name: 'Claude Code', model: 'Opus' },
  { id: 'codex', name: 'Codex', model: 'GPT-5' },
  { id: 'verifier', name: 'Verifier' },
]

const INITIAL_HANDOFFS: readonly Handoff[] = [
  {
    id: 'h1',
    from: 'claude',
    to: 'codex',
    task: 'Session #42',
    command: 'codex resume sess_42',
    note: 'Schema draft ready',
    items: [
      { id: 'i1', label: 'schema-researcher', kind: 'subagent' },
      { id: 'i2', label: 'migrations.sql', kind: 'file' },
      { id: 'i3', label: 'ADR-09', kind: 'decision' },
      { id: 'i4', label: 'raw logs', kind: 'note', lost: true, why: 'Context limit' },
    ],
  },
]

const INITIAL_HANDOFF_TASKS: readonly HandoffTask[] = [
  { id: 't1', title: 'Session #42', status: 'working', agent: 'codex' },
  { id: 't2', title: 'Queue #43', status: 'todo' },
]

const TRACE_ROOT_EN: TraceSpan = {
  id: 'root',
  name: 'Orchestrator',
  kind: 'agent',
  status: 'done',
  start: 0,
  end: 8400,
  input: 'Verify release branch',
  output: 'All checks completed',
  children: [
    {
      id: 'llm1',
      name: 'Plan',
      kind: 'llm',
      status: 'done',
      start: 200,
      end: 2200,
      detail: 'claude-4',
      model: 'claude-4',
      tokensIn: 1000,
      tokensOut: 200,
      cost: 0.03,
      input: 'Prompt A',
      output: 'Plan B',
    },
    {
      id: 'sub1',
      name: 'Verifier',
      kind: 'subagent',
      status: 'done',
      start: 2300,
      end: 8200,
      children: [
        {
          id: 'tool1',
          name: 'run_tests',
          kind: 'tool',
          status: 'done',
          start: 2400,
          end: 7900,
          detail: 'vitest',
          input: 'npm test',
          output: '12 passed',
        },
        {
          id: 'llm2',
          name: 'Summarize',
          kind: 'llm',
          status: 'done',
          start: 7950,
          end: 8150,
          model: 'claude-4',
          tokensIn: 400,
          tokensOut: 100,
          cost: 0.012,
          input: 'Summarize logs',
          output: 'Green build',
        },
      ],
    },
  ],
}

const TRACE_ROOT_IT: TraceSpan = {
  id: 'run',
  name: 'Orchestrator',
  kind: 'agent',
  status: 'done',
  start: 0,
  end: 5000,
  children: [
    {
      id: 'llm',
      name: 'Plan',
      kind: 'llm',
      status: 'done',
      start: 100,
      end: 3600,
      model: 'claude-4',
      tokensIn: 900,
      tokensOut: 150,
      cost: 0.025,
      input: 'Prompt A',
      output: 'Plan B',
    },
    {
      id: 'tool',
      name: 'verify',
      kind: 'tool',
      status: 'done',
      start: 3700,
      end: 4900,
    },
  ],
}

const LONG_METRICS_RESULT = {
  window: '7d',
  requests: 14820,
  errors: 3,
  p50Ms: 42,
  p95Ms: 118,
  p99Ms: 264,
  cacheHitRatio: 0.94,
  regionEu: true,
  regionUs: true,
  retries: 7,
  timeouts: 0,
  queueDepth: 4,
  workersActive: 6,
  status: 'healthy',
}

const PERMISSION_ITEMS: readonly PermissionItem[] = [
  {
    id: 'reg',
    label: 'registry.npmjs.org:443',
    code: true,
    facts: [
      { name: 'Host', value: 'registry.npmjs.org', code: true },
      { name: 'Source', value: 'package-lock.json' },
    ],
  },
  {
    id: 'cdn',
    label: 'cdn.example.invalid:443',
    code: true,
    facts: [{ name: 'Host', value: 'cdn.example.invalid', code: true }],
  },
]

const PERMISSION_SCOPES: readonly PermissionScope[] = [
  { id: 'once', label: 'This time' },
  { id: 'session', label: 'Session' },
  { id: 'always', label: 'Always' },
]

function scopeLabel(id: string | undefined): string {
  return PERMISSION_SCOPES.find((item) => item.id === id)?.label ?? 'This time'
}

export default function AgentWorkflowsBench() {
  // 1. AgentSteering state
  const [steeringSteps, setSteeringSteps] = React.useState<readonly SteeringStep[]>(INITIAL_STEERING_STEPS)
  const [steeringQueue, setSteeringQueue] = React.useState<readonly SteeringNote[]>(INITIAL_STEERING_QUEUE)
  const [steeringStatus, setSteeringStatus] = React.useState<'running' | 'paused' | 'done'>('running')
  const [steeringDraft, setSteeringDraft] = React.useState('')
  const [steeringRetries, setSteeringRetries] = React.useState(0)
  const nextNoteIdRef = React.useRef(2)

  // 2. AgentTrail state (primary + decline-only)
  const [trailSteps, setTrailSteps] = React.useState<readonly TrailStep[]>(INITIAL_TRAIL_STEPS)
  const [trailApproved, setTrailApproved] = React.useState<string>('none')
  const [trailDeclined, setTrailDeclined] = React.useState<string>('none')
  const [reviewSteps, setReviewSteps] = React.useState<readonly TrailStep[]>(INITIAL_REVIEW_STEPS)
  const [reviewDeclines, setReviewDeclines] = React.useState(0)

  // 3. AgentHandoff state
  const [handoffs, setHandoffs] = React.useState<readonly Handoff[]>(INITIAL_HANDOFFS)
  const [handoffTasks, setHandoffTasks] = React.useState<readonly HandoffTask[]>(INITIAL_HANDOFF_TASKS)
  const [restoredId, setRestoredId] = React.useState('none')
  const [assignedLog, setAssignedLog] = React.useState('none')

  // 4. TraceWaterfall state (controlled openId + collapsed for English trace)
  const [traceCollapsed, setTraceCollapsed] = React.useState<readonly string[]>([])
  const [traceOpenId, setTraceOpenId] = React.useState<string | null>(null)

  // 5. Reasoning & ToolCallCard state
  const [reasoningBusy, setReasoningBusy] = React.useState(true)
  const [reasoningChanges, setReasoningChanges] = React.useState(0)
  const [cmdStatus, setCmdStatus] = React.useState<ToolCallCardStatus>('error')
  const [cmdRetries, setCmdRetries] = React.useState(0)

  // 6. PermissionRequest state
  const [permScope, setPermScope] = React.useState<string>('once')
  const [permDecision, setPermDecision] = React.useState<{ allowed: boolean; text: string } | null>(null)
  const [permBusy, setPermBusy] = React.useState<'allow' | 'deny' | null>(null)
  const [permLog, setPermLog] = React.useState('none')

  const handleQueue = (text: string) => {
    const id = `q-${nextNoteIdRef.current++}`
    setSteeringQueue((prev) => [...prev, { id, text }])
  }

  const handleInterrupt = (text: string, queuedId?: string) => {
    const id = queuedId ?? `i-${nextNoteIdRef.current++}`
    if (queuedId !== undefined) {
      setSteeringQueue((prev) => prev.filter((item) => item.id !== queuedId))
    }
    setSteeringSteps((prev) => {
      const targetIndex = prev.findIndex((step) => step.status === 'running')
      const idx = targetIndex >= 0 ? targetIndex : prev.length - 1
      return prev.map((step, at) =>
        at === idx ? { ...step, notes: [...(step.notes ?? []), { id, text }] } : step,
      )
    })
  }

  const handleRemoveQueue = (id: string) => {
    setSteeringQueue((prev) => prev.filter((item) => item.id !== id))
  }

  const handleTakeQueued = () => {
    if (steeringQueue.length === 0) return
    const taken = steeringQueue
    setSteeringQueue([])
    setSteeringSteps((prev) => {
      const targetIndex = prev.findIndex((step) => step.status === 'running')
      const idx = targetIndex >= 0 ? targetIndex : prev.length - 1
      return prev.map((step, at) =>
        at === idx ? { ...step, notes: [...(step.notes ?? []), ...taken] } : step,
      )
    })
  }

  const handleFailActiveStep = () => {
    setSteeringSteps((prev) =>
      prev.map((step) => (step.status === 'running' ? { ...step, status: 'error', meta: 'Failed' } : step)),
    )
  }

  const handleRetryStep = (stepId: string) => {
    setSteeringRetries((n) => n + 1)
    setSteeringSteps((prev) =>
      prev.map((step) =>
        step.id === stepId ? { ...step, status: 'running', meta: 'Retrying', progress: 45 } : step,
      ),
    )
  }

  const handleToggleRunDone = () => {
    setSteeringStatus((prev) => (prev === 'done' ? 'running' : 'done'))
  }

  const handleInspectSlowest = () => {
    setTraceCollapsed([])
    setTraceOpenId('tool1')
  }

  const activeNotesCount = steeringSteps.reduce((sum, step) => sum + (step.notes?.length ?? 0), 0)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Agent workflows bench</Heading>
        <Text variant="muted" data-testid="agent-workflows-telemetry">
          {`steer:${steeringStatus}:q${steeringQueue.length}:n${activeNotesCount}:r${steeringRetries} trail:${trailApproved}:${trailDeclined}:rev${reviewDeclines} handoff:${restoredId}:${assignedLog} trace:${traceOpenId ?? 'none'}:c${traceCollapsed.length} reason:${String(reasoningBusy)}:${reasoningChanges} cmd:${cmdStatus}:${cmdRetries} perm:${permScope}:${permLog}`}
        </Text>
      </Column>

      {/* 1. AgentSteering */}
      <Column as="section" gap="md" data-testid="agent-steering-section">
        <Heading level={2}>Agent steering</Heading>
        <AgentSteering
          title="Refactor checkout flow"
          agent="Codex"
          elapsed="1m 20s"
          steps={steeringSteps}
          queue={steeringQueue}
          status={steeringStatus}
          draft={steeringDraft}
          onDraftChange={setSteeringDraft}
          maxLength={120}
          onQueue={handleQueue}
          onInterrupt={handleInterrupt}
          onRemove={handleRemoveQueue}
          onRetry={handleRetryStep}
          onPause={() => setSteeringStatus('paused')}
          onResume={() => setSteeringStatus('running')}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={handleTakeQueued}>
            Take queued notes
          </Button>
          <Button variant="outline" size="sm" onClick={handleFailActiveStep}>
            Fail active step
          </Button>
          <Button variant="outline" size="sm" onClick={handleToggleRunDone}>
            {steeringStatus === 'done' ? 'Restart run' : 'Finish run'}
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 2. AgentTrail (full + decline-only focus guard) */}
      <Column as="section" gap="md" data-testid="agent-trail-section">
        <Heading level={2}>Agent trail</Heading>
        <Column gap="md" data-testid="agent-trail-primary">
          <AgentTrail
            title="Harmonize"
            agent={{ name: 'Orchestrator' }}
            steps={trailSteps}
            onApprove={(step) => {
              setTrailApproved(step.id)
              setTrailSteps((prev) =>
                prev.map((item) => (item.id === step.id ? { ...item, state: 'done', duration: 1200 } : item)),
              )
            }}
            onDecline={(step) => {
              setTrailDeclined(step.id)
              setTrailSteps((prev) =>
                prev.map((item) => (item.id === step.id ? { ...item, state: 'declined' } : item)),
              )
            }}
          />
        </Column>

        <Column gap="sm" data-testid="agent-trail-decline-only">
          <Cluster gap="sm" align="center">
            <Button variant="outline" size="sm">
              Other action
            </Button>
          </Cluster>
          <AgentTrail
            title="Review"
            steps={reviewSteps}
            onDecline={(step) => {
              setReviewDeclines((n) => n + 1)
              setReviewSteps((prev) =>
                prev.map((item) => (item.id === step.id ? { ...item, state: 'declined' } : item)),
              )
            }}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 3. AgentHandoff */}
      <Column as="section" gap="md" data-testid="agent-handoff-section">
        <Heading level={2}>Agent handoff</Heading>
        <AgentHandoff
          agents={HANDOFF_AGENTS}
          handoffs={handoffs}
          tasks={handoffTasks}
          onRestore={(handoff, item) => {
            setRestoredId(item.id)
            setHandoffs((prev) =>
              prev.map((entry) =>
                entry.id !== handoff.id
                  ? entry
                  : {
                      ...entry,
                      items: entry.items.map((candidate) =>
                        candidate.id === item.id ? { ...candidate, lost: false } : candidate,
                      ),
                    },
              ),
            )
          }}
          onAssign={(task, agent) => {
            setAssignedLog(`${task.id}->${agent.id}`)
            setHandoffTasks((prev) =>
              prev.map((entry) => (entry.id === task.id ? { ...entry, agent: agent.id } : entry)),
            )
          }}
        />
      </Column>

      <Separator decorative />

      {/* 4. TraceWaterfall (English + Italian WordsProvider) */}
      <Column as="section" gap="md" data-testid="trace-waterfall-section">
        <Heading level={2}>Trace waterfall</Heading>
        <Column gap="sm" data-testid="trace-waterfall-en">
          <Cluster gap="sm" align="center">
            <Button variant="outline" size="sm" onClick={handleInspectSlowest}>
              Inspect slowest
            </Button>
          </Cluster>
          <WordsProvider locale="en-US">
            <TraceWaterfall
              root={TRACE_ROOT_EN}
              collapsed={traceCollapsed}
              onCollapsedChange={setTraceCollapsed}
              openId={traceOpenId}
              onOpenChange={(id) => setTraceOpenId(id)}
            />
          </WordsProvider>
        </Column>

        <Column gap="sm" data-testid="trace-waterfall-it">
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <TraceWaterfall root={TRACE_ROOT_IT} />
          </WordsProvider>
        </Column>
      </Column>

      <Separator decorative />

      {/* 5. Reasoning, ToolCall, ToolCallGroup & ToolCallCard */}
      <Column as="section" gap="md" data-testid="reasoning-tools-section">
        <Heading level={2}>Reasoning and tool calls</Heading>
        <Column gap="sm" data-testid="reasoning-host">
          <Cluster gap="sm" align="center">
            <Button variant="outline" size="sm" onClick={() => setReasoningBusy((b) => !b)}>
              {reasoningBusy ? 'Finish thinking' : 'Resume thinking'}
            </Button>
          </Cluster>
          <Reasoning
            busy={reasoningBusy}
            seconds={4}
            onOpenChange={() => setReasoningChanges((n) => n + 1)}
          >
            {'Compare **cached** totals before writing.'}
          </Reasoning>
        </Column>

        <Column gap="xs" data-testid="tool-calls-inline">
          <ToolCall
            name="search_docs"
            status="success"
            summary="3 matches"
            input={'{"query":"tokens"}'}
            output={'["tokens.css","theme.css","base.css"]'}
          />
          <ToolCall
            name="deploy_preview"
            status="error"
            summary="Exit 1"
            input="deploy --prod"
            output="Error: missing token"
          />
          <ToolCall
            name="lint_files"
            status="running"
            summary="Checking 4 files"
            input="eslint src/"
          />
          <ToolCall name="warm_cache" status="pending" summary="Queued" />
        </Column>

        <Column gap="sm" data-testid="tool-call-group-host">
          <ToolCallGroup>
            <ToolCallCard
              name="read_file"
              summary="src/theme.ts"
              status="success"
              duration={180}
              args={{ path: 'a.ts' }}
              result={{ lines: 10 }}
            />
            <ToolCallCard
              name="run_cmd"
              summary="npm test"
              status={cmdStatus}
              duration={cmdStatus === 'success' ? 320 : undefined}
              error={cmdStatus === 'error' ? 'Exit 1' : undefined}
              args={{ cmd: 'test' }}
              result={cmdStatus === 'success' ? { passed: 12 } : undefined}
              onRetry={() => {
                setCmdRetries((n) => n + 1)
                setCmdStatus('success')
              }}
            />
          </ToolCallGroup>
        </Column>

        <Column gap="sm" data-testid="tool-call-cards-standalone">
          <ToolCallCard
            name="fetch_metrics"
            summary="14 fields"
            status="success"
            duration={420}
            maxCodeHeight={120}
            args={{ window: '7d' }}
            result={LONG_METRICS_RESULT}
          />
          <ToolCallCard
            name="index_repo"
            summary="Scanning"
            status="running"
            args={{ root: 'src/' }}
          />
          <ToolCallCard name="sync_cache" summary="Queued" status="pending" />
        </Column>
      </Column>

      <Separator decorative />

      {/* 6. PermissionRequest */}
      <Column as="section" gap="md" data-testid="permission-request-section">
        <Heading level={2}>Permission request</Heading>
        <Cluster gap="sm" align="center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPermBusy((prev) => (prev === null ? 'allow' : null))}
          >
            {permBusy === null ? 'Simulate allow busy' : 'Clear permission busy'}
          </Button>
        </Cluster>
        <PermissionRequest
          title="npm wants to reach 2 hosts"
          target="Project Sigrid"
          reason="Install dependencies listed in package-lock.json."
          caution={{ title: 'Outbound network access', text: 'Only allow hosts you recognize.' }}
          items={PERMISSION_ITEMS}
          note="The request waits for your answer."
          scopes={PERMISSION_SCOPES}
          scope={permScope}
          onScopeChange={setPermScope}
          busy={permBusy}
          decision={permDecision}
          onAllow={(chosen) => {
            setPermLog(`allow:${chosen ?? 'none'}`)
            setPermDecision({ allowed: true, text: `Allowed (${scopeLabel(chosen)})` })
          }}
          onDeny={(chosen) => {
            setPermLog(`deny:${chosen ?? 'none'}`)
            setPermDecision({ allowed: false, text: `Denied (${scopeLabel(chosen)})` })
          }}
          onChange={() => {
            setPermDecision(null)
          }}
        />
      </Column>
    </Column>
  )
}
