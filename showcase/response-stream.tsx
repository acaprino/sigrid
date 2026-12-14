// Live interactive showcase for `ResponseStream`: full streaming lifecycle (writing, steer/queued chips, bend divider,
// stop/continue/dismiss, failure/retry, done with copy/regenerate/meta) plus dedicated state & fenced-code variants.
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text } from '../src/primitives'
import {
  Message,
} from '../src/components'
import { ResponseStream, type ResponseBend, type ResponseSteer, type ResponseStreamStatus } from '../src/assemblies'
import { Row, Section, See } from './parts'

const PART_ONE =
  'Roll the new billing page out in three steps. First, ship it behind a flag to the internal team for a week and watch the error rate and the time to first payment. Then open it to 10 % of new sign-ups, keeping the old page as the fallback, and compare conversion day by day.'

const PART_TWO =
  '\nIn short: flag it for the team, then 10 % of new sign-ups, then everyone once errors stay flat.'

const CODE_SAMPLE = `Enable the rollout flag in two places:

\`\`\`ts
export const billingRollout = {
  internalTeam: true,
  newSignupsPercent: 10,
  fallbackRoute: '/billing/legacy',
}
\`\`\`

Watch checkout errors for 24 hours before raising the percentage.`

const STEP_TOKENS = (source: string) => source.match(/\S+\s*|\n+/g) ?? []
const FIRST_TOKENS = STEP_TOKENS(PART_ONE)
const SECOND_TOKENS = STEP_TOKENS(PART_TWO)
const ALL_TOKENS = [...FIRST_TOKENS, ...SECOND_TOKENS]
const BEND_TOKEN_INDEX = FIRST_TOKENS.length
const BEND_OFFSET = PART_ONE.length

type LiveDemoState = {
  tokenCount: number
  status: ResponseStreamStatus
  error: string | undefined
  dismissed: boolean
  steered: boolean
  chips: readonly ResponseSteer[]
  bends: readonly ResponseBend[]
  copiedNote: boolean
  elapsedMs: number
}

const INITIAL_DEMO_STATE: LiveDemoState = {
  tokenCount: 0,
  status: 'streaming',
  error: undefined,
  dismissed: false,
  steered: false,
  chips: [],
  bends: [],
  copiedNote: false,
  elapsedMs: 6400,
}

function advanceDemoTick(prev: LiveDemoState, now: number, startedAt: number): LiveDemoState {
  if (prev.status !== 'streaming' || prev.dismissed) return prev
  const nextCount = prev.tokenCount + 1
  let chips = prev.chips
  let bends = prev.bends
  let steered = prev.steered

  if (nextCount === 18 && !chips.some((c) => c.id === 'steer-auto')) {
    chips = [...chips, { id: 'steer-auto', kind: 'steer', text: 'Keep it shorter' }]
  }
  if (nextCount === BEND_TOKEN_INDEX) {
    steered = true
    const withoutApplied = chips.filter((c) => c.id !== 'steer-auto')
    chips = withoutApplied.some((c) => c.id === 'queue-auto')
      ? withoutApplied
      : [...withoutApplied, { id: 'queue-auto', kind: 'queued', text: 'Then draft the email to the finance team' }]
    if (!bends.some((b) => b.at === BEND_OFFSET)) {
      bends = [...bends, { at: BEND_OFFSET, text: 'Keep it shorter' }]
    }
  }
  if (nextCount >= ALL_TOKENS.length) {
    return {
      ...prev,
      tokenCount: ALL_TOKENS.length,
      status: 'done',
      steered,
      chips,
      bends,
      elapsedMs: Math.max(1200, now - startedAt),
    }
  }
  return { ...prev, tokenCount: nextCount, steered, chips, bends }
}

function LiveResponseDemo({ animated }: { animated: boolean }) {
  const [demo, setDemo] = React.useState<LiveDemoState>(INITIAL_DEMO_STATE)
  const startedAt = React.useRef(Date.now())

  const replay = React.useCallback(() => {
    startedAt.current = Date.now()
    setDemo(INITIAL_DEMO_STATE)
  }, [])

  React.useEffect(() => {
    if (demo.status !== 'streaming' || demo.dismissed) return
    const timer = window.setInterval(() => {
      const now = Date.now()
      setDemo((prev) => advanceDemoTick(prev, now, startedAt.current))
    }, 65)
    return () => window.clearInterval(timer)
  }, [demo.status, demo.dismissed])

  const text = React.useMemo(() => ALL_TOKENS.slice(0, demo.tokenCount).join(''), [demo.tokenCount])

  const addSteer = () => {
    const id = `steer-${Date.now()}`
    setDemo((prev) => ({
      ...prev,
      chips: [...prev.chips, { id, kind: 'steer', text: prev.steered ? 'Use bullet points' : 'Keep it shorter' }],
    }))
  }

  const addQueued = () => {
    const id = `queue-${Date.now()}`
    setDemo((prev) => ({
      ...prev,
      chips: [...prev.chips, { id, kind: 'queued', text: 'Share a two-line summary in Slack' }],
    }))
  }

  const triggerFailure = () => {
    setDemo((prev) => ({
      ...prev,
      error: 'Rate limit – the model is busy. Retrying picks up from here.',
      status: 'failed',
    }))
  }

  return (
    <Column gap="md">
      <Cluster gap="xs" wrap>
        <Button variant="outline" size="xs" animated={animated} onClick={replay}>
          <Icon name="refresh" />
          Replay
        </Button>
        <Button variant="outline" size="xs" animated={animated} disabled={demo.status !== 'streaming'} onClick={addSteer}>
          <Icon name="forward" />
          Add steer
        </Button>
        <Button variant="outline" size="xs" animated={animated} disabled={demo.status !== 'streaming'} onClick={addQueued}>
          <Icon name="clock" />
          Queue next
        </Button>
        <Button variant="outline" size="xs" animated={animated} disabled={demo.status !== 'streaming'} onClick={triggerFailure}>
          <Icon name="alert" />
          Simulate failure
        </Button>
      </Cluster>

      <div data-sample="response-stream-live" className="flex w-full max-w-xl flex-col gap-4">
        <Message from="user" animated={animated}>
          How should we roll out the new billing page?
        </Message>

        {demo.dismissed ? (
          <Cluster gap="sm" align="center">
            <Text variant="muted">Answer dismissed.</Text>
            <Button variant="outline" size="xs" animated={animated} onClick={replay}>
              <Icon name="refresh" />
              Start again
            </Button>
          </Cluster>
        ) : (
          <ResponseStream
            agent={{ id: 'atlas', name: 'Atlas' }}
            text={text}
            status={demo.status}
            error={demo.error}
            steer={demo.chips}
            bends={demo.bends}
            meta={{ ms: demo.elapsedMs, tokens: 182 }}
            animated={animated}
            onStop={() => setDemo((prev) => ({ ...prev, status: 'stopped' }))}
            onContinue={() => setDemo((prev) => ({ ...prev, error: undefined, status: 'streaming' }))}
            onRetry={() => setDemo((prev) => ({ ...prev, error: undefined, status: 'streaming' }))}
            onDismiss={() => setDemo((prev) => ({ ...prev, dismissed: true }))}
            onRemoveSteer={(id) => setDemo((prev) => ({ ...prev, chips: prev.chips.filter((item) => item.id !== id) }))}
            onCopy={() => setDemo((prev) => ({ ...prev, copiedNote: true }))}
            onRegenerate={replay}
          />
        )}

        {demo.copiedNote ? (
          <Text variant="caption" role="status">
            Copied answer to the clipboard.
          </Text>
        ) : null}
      </div>
    </Column>
  )
}

function FailedVariant({ animated }: { animated: boolean }) {
  const [status, setStatus] = React.useState<ResponseStreamStatus>('failed')
  const [text, setText] = React.useState(
    'Roll the new billing page out in three steps. First, ship it behind a flag to the internal team for a week and watch the error rate.',
  )
  return (
    <div className="w-full max-w-xl">
      <ResponseStream
        agent={{ id: 'atlas', name: 'Atlas' }}
        text={text}
        status={status}
        error="Rate limit – the model is busy. Retrying picks up from here."
        escToStop={false}
        animated={animated}
        onRetry={() => {
          setText((prev) => `${prev} Then open it to 10 % of new sign-ups and compare conversion day by day.`)
          setStatus('done')
        }}
        meta={{ ms: 4200, tokens: 64 }}
      />
    </div>
  )
}

function SteerAndQueueVariant({ animated }: { animated: boolean }) {
  const [chips, setChips] = React.useState<ResponseSteer[]>([
    { id: 's1', kind: 'steer', text: 'Keep it shorter' },
    { id: 'q1', kind: 'queued', text: 'Then draft the email to the finance team' },
    { id: 'q2', kind: 'queued', text: 'Add rollback thresholds for checkout latency' },
    { id: 'q3', kind: 'queued', text: 'List which feature flags to remove after week two' },
  ])
  const fullText = `${PART_ONE}${PART_TWO}`
  return (
    <div className="w-full max-w-xl">
      <ResponseStream
        agent={{ id: 'atlas', name: 'Atlas' }}
        text={fullText}
        status="stopped"
        steer={chips}
        bends={[{ at: BEND_OFFSET, text: 'Keep it shorter' }]}
        escToStop={false}
        animated={animated}
        onContinue={() => {}}
        onDismiss={() => {}}
        onRemoveSteer={(id) => setChips((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  )
}

export function ResponseStreamShowcase({ animated }: { animated: boolean }) {
  return (
    <Section
      id="response-stream"
      title="ResponseStream"
      icon="ai"
      example={<LiveResponseDemo animated={animated} />}
      note="One agent answer through every state: words streaming in a bounded tail window (holding trailing half words until whole), stopped and continued from the exact word, failed with its reason and retried without starting over, or finished with Copy, optional Regenerate and tabular time/token facts. Messages sent while it writes appear as steer and queued chips above the header (folding past three behind «+ n more»), and character-offset bends insert quiet dashed dividers right where the answer changed course. Press Esc while streaming to stop (ignored inside text fields). Motion follows live arrivals through the registry with no blur, gradients or looping animations."
    >
      <Row label="failed, with what went wrong and retry from the partial text">
        <FailedVariant animated={animated} />
      </Row>
      <Row label="steer and queued chips (with overflow folding) plus a bend divider and stopped cut">
        <SteerAndQueueVariant animated={animated} />
      </Row>
      <Row label="finished answer with fenced code block, custom agent tint and done footer">
        <div className="w-full max-w-xl">
          <ResponseStream
            agent={{ id: 'scribe', name: 'Scribe', color: 'teal' }}
            text={CODE_SAMPLE}
            status="done"
            meta={{ ms: 6400, tokens: 182 }}
            escToStop={false}
            animated={animated}
            onRegenerate={() => {}}
          />
        </div>
      </Row>
      <Row label="related chat and agent parts">
        <Cluster gap="sm" wrap>
          <See view="assemblies" id="chat">Chat and AI</See>
          <See view="assemblies" id="agent-steering">AgentSteering</See>
        </Cluster>
      </Row>
    </Section>
  )
}
