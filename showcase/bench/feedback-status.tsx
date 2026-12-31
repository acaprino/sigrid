// Isolated bench for `Empty`, `Note`, `SaveStatus`, `Steps`, `PermissionRequest`, `ChangeSummary`,
// `ToolCallCard`, `ToolCallGroup`, `Reasoning`, `ToolCall`, `Suggestions`, and inline `Calendar`
// (zero inline styles, zero custom classes, single solid primary button on the page (R3), zero nested raised cards (R4)).
import * as React from 'react'
import { DatePicker } from '@ark-ui/react/date-picker'
import { parseDate } from '@internationalized/date'
import { useLocale, useWords } from '../../src/index'
import { Button, Cluster, Column, Heading, Icon, Separator, Text } from '../../src/primitives'
import {
  Calendar,
  ChangeSummary,
  Empty,
  Note,
  PermissionRequest,
  Reasoning,
  SaveStatus,
  Steps,
  Suggestions,
  ToolCall,
  ToolCallCard,
  ToolCallGroup,
  calendarWords,
  type MetricChange,
  type PermissionItem,
  type PermissionScope,
  type SaveStatusProps,
  type StepItem,
  type Suggestion,
  type ToolCallCardStatus,
} from '../../src/components'

type SaveMode = SaveStatusProps['state'] | 'offline'

const SAVE_MODES: readonly { readonly id: SaveMode; readonly label: string }[] = [
  { id: 'saved', label: 'Saved' },
  { id: 'saving', label: 'Saving' },
  { id: 'unsaved', label: 'Unsaved' },
  { id: 'failed', label: 'Failed' },
  { id: 'offline', label: 'Offline' },
]

const HORIZONTAL_STEPS: readonly StepItem[] = [
  { label: 'Scope', description: 'Select target packages' },
  { label: 'Verify', description: 'Run checks and audit' },
  { label: 'Stage', description: 'Publish preview build' },
  { label: 'Ship', description: 'Tag release notes' },
]

const PERMISSION_ITEMS: readonly PermissionItem[] = [
  {
    id: 'registry',
    label: 'registry.example.test:443',
    code: true,
    facts: [
      { name: 'Protocol', value: 'HTTPS' },
      { name: 'Declared in', value: 'package.json', code: true },
    ],
  },
  {
    id: 'cdn',
    label: 'cdn.example.test:443',
    code: true,
    facts: [{ name: 'Purpose', value: 'Tarball checksums' }],
  },
]

const PERMISSION_SCOPES: readonly PermissionScope[] = [
  { id: 'once', label: 'This run' },
  { id: 'session', label: 'This session' },
  { id: 'always', label: 'Always' },
]

const METRIC_CHANGES: readonly MetricChange[] = [
  {
    id: 'coverage',
    label: 'Test coverage',
    change: '+6.4% to 94.2%',
    detail: '18 new browser specs',
    tone: 'good',
    direction: 'up',
  },
  {
    id: 'errors',
    label: 'Console errors',
    change: '-4 to 0',
    detail: 'Portal theme sync fixed',
    tone: 'good',
    direction: 'down',
  },
  {
    id: 'bundle',
    label: 'Bundle size',
    change: '+12.4 kB gzip',
    detail: 'Added calendar words',
    tone: 'bad',
    direction: 'up',
  },
  {
    id: 'tokens',
    label: 'Shadowed tokens',
    change: '2 overrides',
    detail: 'src/styles/theme/motion.css',
    tone: 'warning',
  },
  {
    id: 'peers',
    label: 'Peer deps',
    change: 'Unchanged (3)',
    tone: 'neutral',
  },
]

// A row that arrives after the first paint (the rows above are there at load and stay still).
const LATE_CHANGE: MetricChange = { id: 'docs', label: 'Docs pages', change: '+3 guides', tone: 'good', direction: 'up' }

const SUGGESTION_ITEMS: readonly Suggestion[] = [
  { id: 'summarize', label: 'Summarize findings', icon: 'ai' },
  { id: 'diff', label: 'Compare against v0.0.40', icon: 'branch' },
  { id: 'retry-failed', label: 'Retry failed checks' },
  { id: 'export', label: 'Export compliance report as JSON', icon: 'download' },
]

const CALENDAR_INITIAL = parseDate('2026-05-15')
const CALENDAR_MIN = parseDate('2026-04-10')
const CALENDAR_MAX = parseDate('2026-06-20')

export default function FeedbackStatusBench() {
  const words = useWords()
  const locale = useLocale() ?? 'en-US'
  const calendarTranslations = React.useMemo(() => calendarWords(words), [words])

  const [emptyActions, setEmptyActions] = React.useState(0)
  const [noteRetries, setNoteRetries] = React.useState(0)
  const [noteJob, setNoteJob] = React.useState<'progress' | 'success'>('progress')
  const [changes, setChanges] = React.useState<readonly MetricChange[]>(METRIC_CHANGES)

  const [saveMode, setSaveMode] = React.useState<SaveMode>('saved')
  const [saveRetries, setSaveRetries] = React.useState(0)

  const [hStep, setHStep] = React.useState(1)
  const [vStep, setVStep] = React.useState(2)
  const [vFailed, setVFailed] = React.useState(true)
  const [stepRetries, setStepRetries] = React.useState(0)

  const [permScope, setPermScope] = React.useState('once')
  const [permDecision, setPermDecision] = React.useState<{ allowed: boolean; text: string } | null>(null)
  const [permEvents, setPermEvents] = React.useState(0)

  const [scanStatus, setScanStatus] = React.useState<ToolCallCardStatus>('running')
  const [toolErrorRecovered, setToolErrorRecovered] = React.useState(false)
  const [toolRetries, setToolRetries] = React.useState(0)
  const [reasoningBusy, setReasoningBusy] = React.useState(true)
  const [selectedSuggestion, setSelectedSuggestion] = React.useState('none')
  const [suggestionCount, setSuggestionCount] = React.useState(0)

  const [selectedDate, setSelectedDate] = React.useState<string>('2026-05-15')
  const calendarValue = React.useMemo(() => [parseDate(selectedDate)], [selectedDate])

  const verticalSteps = React.useMemo<readonly StepItem[]>(
    () => [
      { label: 'Upload', description: 'Archive received', status: 'done', meta: '12 s' },
      { label: 'Parse', description: 'Extracting records', status: 'running', progress: 65 },
      {
        label: 'Validate',
        description: vFailed ? 'Schema mismatch on line 42' : 'Schema verified',
        status: vFailed ? 'error' : 'done',
      },
      { label: 'Deduplicate', status: 'skipped' },
      {
        label: 'Index',
        description: 'Build search snapshot',
        disabled: vFailed,
        reason: vFailed ? 'Resolve validation first' : undefined,
      },
    ],
    [vFailed],
  )

  const saveState: SaveStatusProps['state'] = saveMode === 'offline' ? 'unsaved' : saveMode
  const saveLabel = saveMode === 'offline' ? 'Offline · saved locally' : undefined

  const handleSaveRetry = React.useCallback(() => {
    setSaveRetries((n) => n + 1)
    setSaveMode('saved')
  }, [])

  const handleStepRetry = React.useCallback((index: number) => {
    if (index === 2) {
      setStepRetries((n) => n + 1)
      setVFailed(false)
      setVStep(4)
    }
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Feedback and status bench</Heading>
        <Text variant="muted" data-testid="feedback-telemetry">
          empty:{emptyActions} note:{noteRetries} job:{noteJob} save:{saveMode} saveRetries:{saveRetries} hStep:{hStep} vStep:{vStep} stepRetries:{stepRetries} permScope:{permScope} perm:{permDecision ? (permDecision.allowed ? 'allowed' : 'denied') : 'asking'} permEvents:{permEvents} toolRetries:{toolRetries} scan:{scanStatus} reasoning:{reasoningBusy ? 'busy' : 'done'} suggestion:{selectedSuggestion}({suggestionCount}) cal:{selectedDate}
        </Text>
      </Column>

      {/* 1. Empty (holds the ONLY solid button on the page, R3) & Note (all 5 tones). */}
      <Column gap="md" data-testid="empty-note-section">
        <Heading level={2}>Empty and notes</Heading>
        <Empty
          icon={<Icon name="inbox" />}
          title="No audit reports yet"
          details={{ label: 'Scan scope', summary: '2 folders', summaryWhen: 'always', collapseBelow: 300, children: 'Projects and Archives' }}
          description="Run a workspace scan to generate your first compliance report."
          action={
            <Button onClick={() => setEmptyActions((n) => n + 1)}>
              Create report
            </Button>
          }
        />
        <Column gap="sm" data-testid="notes-group">
          <Note data-testid="note-info" tone="info" title="Scheduled maintenance" details={{ label: "Affected services", children: "Full-text search" }}>
            Search indexes rebuild automatically tonight at 02:00 UTC.
          </Note>
          {/* Work the app goes on with: the same note changes tone when the work ends. */}
          <Note
            data-testid="note-progress"
            tone={noteJob}
            title={noteJob === 'progress' ? 'Sending the weekly report' : 'Weekly report sent'}
            actions={
              <Button variant="outline" size="sm" onClick={() => setNoteJob((job) => (job === 'progress' ? 'success' : 'progress'))}>
                {noteJob === 'progress' ? 'Finish sending' : 'Send again'}
              </Button>
            }
          >
            {noteJob === 'progress' ? 'You can leave this page: the sending goes on by itself.' : 'Delivered to 12 recipients.'}
          </Note>
          <Note data-testid="note-success" tone="success" title="Backup verified">
            All 42 workspace snapshots passed checksum verification.
          </Note>
          <Note data-testid="note-warning" tone="warning" announce={false} title="Read-only mirror">
            Edits made here stay local until replication resumes.
          </Note>
          <Note
            data-testid="note-error"
            tone="error"
            title="Sync connection failed"
            items={['Verify network proxy settings', 'Retry once the endpoint responds']}
            actions={
              <Button variant="outline" size="sm" onClick={() => setNoteRetries((n) => n + 1)}>
                Retry sync
              </Button>
            }
          >
            Could not reach storage endpoint after three attempts.
          </Note>
        </Column>
      </Column>

      <Separator decorative />

      {/* 2. SaveStatus: all states ('saved' | 'saving' | 'unsaved' | 'failed') + custom offline label + retry callback. */}
      <Column gap="md" data-testid="save-status-section">
        <Heading level={2}>Save status</Heading>
        <SaveStatus state={saveState} label={saveLabel} onRetry={handleSaveRetry}
          details={saveState === 'failed' ? { label: 'Failure details', children: 'The server is offline.' } : undefined} />
        <Cluster gap="sm" wrap>
          {SAVE_MODES.map((mode) => (
            <Button
              key={mode.id}
              variant="outline"
              size="sm"
              aria-pressed={saveMode === mode.id}
              onClick={() => setSaveMode(mode.id)}
            >
              {mode.label}
            </Button>
          ))}
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. Steps: horizontal & vertical orientations, all step states, stepping controls, completed-step click, error retry. */}
      <Column gap="md" data-testid="steps-section">
        <Heading level={2}>Steps</Heading>
        <Column gap="sm" data-testid="steps-horizontal-wrap">
          <Steps
            aria-label="Release pipeline"
            orientation="horizontal"
            steps={HORIZONTAL_STEPS}
            current={hStep}
            onStepSelect={setHStep}
          />
          <Cluster gap="sm" wrap data-testid="steps-controls">
            <Button
              variant="outline"
              size="sm"
              disabled={hStep <= 0}
              onClick={() => setHStep((s) => Math.max(0, s - 1))}
            >
              Previous step
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={hStep >= HORIZONTAL_STEPS.length - 1}
              onClick={() => setHStep((s) => Math.min(HORIZONTAL_STEPS.length - 1, s + 1))}
            >
              Next step
            </Button>
          </Cluster>
        </Column>

        <Steps aria-label="Import overview" orientation="horizontal" steps={verticalSteps} current={-1} />
        <Column gap="sm" data-testid="steps-vertical-wrap">
          <Steps
            aria-label="Import checklist"
            orientation="vertical"
            steps={verticalSteps}
            current={vStep}
            onStepSelect={setVStep}
            onStepRetry={handleStepRetry}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. PermissionRequest & ChangeSummary (raised surfaces directly in Column, never nested inside Card — R4). */}
      <Column gap="md" data-testid="permission-change-section">
        <Heading level={2}>Permission request and change summary</Heading>
        <PermissionRequest
          title="Indexer wants to reach 2 endpoints"
          target="Workspace · Release audit"
          reason="Downloads package manifests to verify licence metadata."
          caution={{
            title: 'External network access',
            text: 'Traffic leaves the local sandbox.',
          }}
          items={PERMISSION_ITEMS}
          note="The task pauses until you choose."
          scopes={PERMISSION_SCOPES}
          scope={permScope}
          onScopeChange={setPermScope}
          decision={permDecision}
          onAllow={(chosen) => {
            setPermEvents((n) => n + 1)
            setPermDecision({ allowed: true, text: `Allowed (${chosen ?? 'once'})` })
          }}
          onDeny={(chosen) => {
            setPermEvents((n) => n + 1)
            setPermDecision({ allowed: false, text: `Denied (${chosen ?? 'once'})` })
          }}
          onChange={() => setPermDecision(null)}
        />

        <ChangeSummary
          title="Release impact"
          period="Since v0.0.40"
          changes={changes}
        />
        <Cluster gap="sm">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setChanges(changes.length > METRIC_CHANGES.length ? METRIC_CHANGES : [...METRIC_CHANGES, LATE_CHANGE])}
          >
            {changes.length > METRIC_CHANGES.length ? 'Remove change' : 'Add change'}
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 5. ToolCallCard, ToolCallGroup, Reasoning, ToolCall & Suggestions (never wrapped inside Card — R4). */}
      <Column gap="md" data-testid="agent-tools-section">
        <Heading level={2}>Agent tool calls, reasoning and suggestions</Heading>

        <Column gap="sm" data-testid="standalone-tool-card">
          <ToolCallCard
            name="search_docs"
            summary="3 matches"
            summaryWhen="closed"
            icon="search"
            status="success"
            duration={420}
            args={{ query: 'steps rtl', limit: 3 }}
            result={{ matches: ['motion.css', 'chrome.css', 'steps.tsx'], count: 3 }}
          />
        </Column>

        <Column gap="sm" data-testid="pending-tools">
          <ToolCallGroup>
            <ToolCall name="read_notes" status="pending" />
            <ToolCall name="list_files" status="pending" />
          </ToolCallGroup>
        </Column>
        <Column gap="sm" data-testid="tool-call-group-wrap">
          <ToolCallGroup>
            <ToolCallCard
              name="read_config"
              summary="package.json"
              icon="file"
              status="success"
              duration={180}
              args={{ path: 'package.json', encoding: 'utf8' }}
              result={{ name: '@acaprino/sigrid', version: '0.0.41', private: true }}
            />
            <ToolCallCard
              name="scan_styles"
              summary="src/styles/theme"
              icon="code"
              status={scanStatus}
              duration={scanStatus === 'success' ? 640 : undefined}
              args={{ glob: 'src/styles/theme/*.css' }}
              result={scanStatus === 'success' ? { files: 8, findings: 1 } : undefined}
            />
            <ToolCallCard
              name="verify_bundle"
              summary="dist/styles.css"
              icon="terminal"
              status={toolErrorRecovered ? 'success' : 'error'}
              duration={toolErrorRecovered ? 340 : undefined}
              error="Exit code 1: selector mismatch"
              args={{ target: 'dist/styles.css' }}
              result={toolErrorRecovered ? { ok: true, warnings: 0 } : undefined}
              onRetry={() => {
                setToolRetries((n) => n + 1)
                setToolErrorRecovered(true)
              }}
            />
            <ToolCallCard
              name="publish_tag"
              icon="package"
              status={toolErrorRecovered && scanStatus === 'success' ? 'success' : 'pending'}
            />
          </ToolCallGroup>

          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={scanStatus === 'success'}
              onClick={() => setScanStatus((s) => (s === 'running' ? 'success' : 'running'))}
            >
              Toggle running tool
            </Button>
          </Cluster>
        </Column>

        <Column gap="sm" data-testid="reasoning-toolcall-wrap">
          <Column gap="xs" data-testid="reasoning-streaming">
            <Reasoning busy={reasoningBusy} seconds={4}>
              Checking selector specificity across **motion.css** and **chrome.css**.
            </Reasoning>
          </Column>
          <Column gap="xs" data-testid="reasoning-done">
            <Reasoning seconds={6}>
              Confirmed horizontal connector rules and logical margins in RTL mode.
            </Reasoning>
          </Column>
          <Cluster gap="sm" wrap>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={reasoningBusy}
              onClick={() => setReasoningBusy((b) => !b)}
            >
              Toggle reasoning busy
            </Button>
          </Cluster>

          <Column gap="xs" data-testid="tool-call-expandable">
            <ToolCall
              name="read_file"
              status="success"
              summary="steps.tsx"
              input='{"path":"src/components/steps.tsx"}'
              output="257 lines read"
            />
          </Column>
          <Column gap="xs" data-testid="tool-call-static">
            <ToolCall
              name="check_env"
              status="running"
              summary="Inspecting tokens"
            />
          </Column>
          <Column gap="xs" data-testid="tool-call-error">
            <ToolCall
              name="lint_css"
              status="error"
              summary="1 warning"
              output="motion.css:612 :dir(rtl) lowered to :lang(...)"
            />
          </Column>
        </Column>

        <Column gap="xs" data-testid="suggestions-wrap">
          <Suggestions
            items={SUGGESTION_ITEMS}
            onSelect={(item) => {
              setSelectedSuggestion(item.id)
              setSuggestionCount((n) => n + 1)
            }}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 6. Calendar: inline Ark DatePicker.Root with min/max/unavailable dates, keyboard nav and RTL grid. */}
      <Column gap="md" data-testid="calendar-section">
        <Heading level={2}>Calendar</Heading>
        <DatePicker.Root
          inline
          locale={locale}
          startOfWeek={1}
          fixedWeeks
          min={CALENDAR_MIN}
          max={CALENDAR_MAX}
          isDateUnavailable={(date) => date.year === 2026 && date.month === 5 && date.day === 18}
          value={calendarValue}
          onValueChange={(details) => {
            const next = details.value[0]?.toString().slice(0, 10)
            if (next) setSelectedDate(next)
          }}
          defaultFocusedValue={CALENDAR_INITIAL}
          translations={calendarTranslations}
        >
          <Calendar />
        </DatePicker.Root>
      </Column>
    </Column>
  )
}
