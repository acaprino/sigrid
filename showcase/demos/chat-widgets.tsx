// Live showcase demos for the AI chat companion widgets: `MatchReview`, `ActionChecklist`, `ArtifactCard`, and `ActionReceipt`.
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text } from '../../src/primitives'
import {
  ActionChecklist,
  ActionReceipt,
  ArtifactCard,
  type ActionReceiptStatus,
  type AnswerResult,
  type ChecklistItem,
} from '../../src/components'
import { MatchReview } from '../../src/assemblies'
import { Code, Row, Section, See } from '../parts'

type MatchReviewProps = React.ComponentProps<typeof MatchReview>
type MatchTarget = MatchReviewProps['targets'][number]
type MatchItem = MatchReviewProps['items'][number]
type MatchValues = NonNullable<MatchReviewProps['value']>

const EXPENSE_TARGETS: readonly MatchTarget[] = [
  { value: 'cloud', label: 'Cloud infrastructure', group: 'Operations', description: 'Hosting, compute and managed storage' },
  { value: 'equipment', label: 'Equipment & hardware', group: 'Operations', description: 'Laptops, docks and studio gear' },
  { value: 'office', label: 'Office supplies', group: 'Operations', description: 'Stationery, shipping and printing' },
  { value: 'utilities', label: 'Utilities & connectivity', group: 'Operations', description: 'Electricity, fibre and phone lines' },
  { value: 'saas', label: 'Software subscriptions', group: 'Software', description: 'Recurring seats and developer tools' },
  { value: 'ai-api', label: 'Model & API usage', group: 'Software', description: 'Inference tokens and search APIs' },
  { value: 'security', label: 'Security & compliance', group: 'Software', description: 'Audits, certificates and SSO' },
  { value: 'flights', label: 'Flights & rail', group: 'Travel', description: 'Airfare and intercity rail tickets' },
  { value: 'lodging', label: 'Hotels & lodging', group: 'Travel', description: 'Overnight stays for client trips' },
  { value: 'transit', label: 'Local transit', group: 'Travel', description: 'Taxis, metro passes and parking' },
  { value: 'meals', label: 'Team meals', group: 'Team', description: 'Working lunches and client dinners' },
  { value: 'training', label: 'Training & books', group: 'Team', description: 'Workshops, courses and technical books' },
  { value: 'recruiting', label: 'Recruiting', group: 'Team', description: 'Job boards and interview travel' },
  { value: 'legal', label: 'Legal & accounting', group: 'Finance', description: 'Bookkeeping, tax and contract counsel' },
  { value: 'capex', label: 'Capital assets', group: 'Finance', description: 'Long-lived equipment over €1,000' },
]

const EXPENSE_ITEMS: readonly MatchItem[] = [
  {
    id: 'tx-cloud',
    label: 'Hetzner Online GmbH',
    detail: 'Invoice #2026-1148 · EU-Central cluster',
    meta: '€318.40',
    suggested: 'cloud',
    confidence: 0.96,
    reason: 'Matched recurring vendor rule from the past 6 months.',
  },
  {
    id: 'tx-dock',
    label: 'CalDigit Studio Store',
    detail: 'Thunderbolt 4 workstation dock',
    meta: '€589.00',
    suggested: 'office',
    confidence: 0.64,
    reason: 'Guessed Office supplies from merchant name; hardware over €500 belongs in Equipment.',
  },
  {
    id: 'tx-rail',
    label: 'Trenitalia Frecciarossa',
    detail: 'Milan Centrale → Rome Termini return',
    meta: '€164.00',
    suggested: 'flights',
    confidence: 0.91,
    reason: 'Recognized intercity rail carrier.',
  },
  {
    id: 'tx-cafe',
    label: 'Torrefazione Brera',
    detail: 'POS receipt · awaiting attendee note',
    meta: '€42.50',
    suggested: null,
    confidence: 0.38,
    reason: 'Low confidence — assign a category or leave Unmatched until the receipt arrives.',
  },
]

export function MatchReviewShowcase({ animated }: { animated?: boolean | undefined }) {
  const [resetKey, setResetKey] = React.useState(0)
  const [simulateError, setSimulateError] = React.useState(true)
  const [status, setStatus] = React.useState(
    'Change CalDigit to Equipment & hardware to watch Confidence swap to Corrected, use Mark all confirmed for quick review, or press Post classified expenses to trigger the recoverable row check.',
  )

  const handleConfirm = async (values: MatchValues): Promise<AnswerResult> => {
    await new Promise((resolve) => setTimeout(resolve, 450))
    const dockTarget = values['tx-dock']?.target ?? null
    if (simulateError && dockTarget !== 'equipment' && dockTarget !== 'capex') {
      setStatus('Posting paused — fix the flagged row below without losing your other edits.')
      return {
        problem: 'One expense breaks the Q4 accounting policy. Update the highlighted row and confirm again.',
        fields: {
          'tx-dock': 'Hardware over €500 must be booked under Equipment & hardware or Capital assets.',
        },
      }
    }
    const confirmed = EXPENSE_ITEMS.filter((item) => values[item.id]?.confirmed).length
    const corrected = EXPENSE_ITEMS.filter((item) => (values[item.id]?.target ?? null) !== (item.suggested ?? null)).length
    const unmatched = EXPENSE_ITEMS.filter((item) => (values[item.id]?.target ?? null) === null).length
    setStatus(
      `Posted ${EXPENSE_ITEMS.length} transactions (${confirmed} confirmed, ${corrected} corrected, ${unmatched} unmatched).`,
    )
  }

  return (
    <Section
      id="match-review"
      title="MatchReview"
      note={
        <>
          Review and confirm AI-suggested classifications or mappings imported from{' '}
          <Code>@acaprino/sigrid/assemblies</Code>. Switches pickers automatically to <Code>SearchableSelect</Code>{' '}
          above 12 targets, swaps confidence to «Corrected» when edited, filters by review state, supports{' '}
          <Code>allowUnmatched</Code>, and shows recoverable per-row validation errors without losing other edits.
        </>
      }
    >
      <Row label="AI expense classification across 15 accounting categories">
        <div className="w-full max-w-2xl min-w-0">
          <Column gap="sm">
            <Cluster gap="xs" wrap>
              <Button
                variant="outline"
                size="xs"
                aria-pressed={simulateError}
                animated={animated}
                onClick={() => setSimulateError((value) => !value)}
              >
                {simulateError ? 'Policy check on (flags hardware)' : 'Policy check off'}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                animated={animated}
                onClick={() => {
                  setResetKey((count) => count + 1)
                  setStatus('Reset all rows to the model’s initial suggestions.')
                }}
              >
                <Icon name="refresh" />
                Reset
              </Button>
            </Cluster>

            <MatchReview
              key={resetKey}
              title="Q4 bank feed classification"
              items={EXPENSE_ITEMS}
              targets={EXPENSE_TARGETS}
              allowUnmatched
              confirmLabel="Post classified expenses"
              animated={animated}
              onConfirm={handleConfirm}
            />

            <Text role="status" variant="note">
              {status}
            </Text>

            <Cluster gap="sm" wrap>
              <See view="assemblies" id="chat">Chat and AI</See>
              <See view="assemblies" id="extraction-review">ExtractionReview</See>
            </Cluster>
          </Column>
        </div>
      </Row>
    </Section>
  )
}

const ROLLOUT_ITEMS: readonly ChecklistItem[] = [
  {
    id: 'snapshot',
    label: 'Snapshot production database',
    detail: 'Creates the verified point-in-time recovery bookmark before schema migration.',
    meta: '2 min',
    checked: true,
    locked: true,
    lockedReason: 'Required by release policy — cannot be skipped.',
  },
  {
    id: 'canary',
    label: 'Deploy to 5% canary ring',
    detail: 'Route internal workspace accounts through the new billing worker first.',
    meta: '5 min',
    checked: true,
  },
  {
    id: 'slo',
    label: 'Watch p95 latency and webhook retries',
    detail: 'Abort rollout automatically if API p95 exceeds 180 ms for 5 minutes.',
    meta: '15 min',
    checked: true,
  },
  {
    id: 'changelog',
    label: 'Publish release summary to #releases',
    detail: 'Share customer-visible notes once the canary window holds steady.',
    meta: '1 min',
    checked: false,
  },
]

const INITIAL_CHECKED_IDS = ROLLOUT_ITEMS.filter((item) => item.checked !== false).map((item) => item.id)

export function ActionChecklistShowcase({ animated }: { animated?: boolean | undefined }) {
  const [resetKey, setResetKey] = React.useState(0)
  const [checkedIds, setCheckedIds] = React.useState<string[]>(INITIAL_CHECKED_IDS)
  const [status, setStatus] = React.useState('Toggle optional steps or add your own check, then confirm the rollout plan.')

  const handleConfirm = async (ids: readonly string[], added: readonly string[]) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    const extra = added.length > 0 ? ` including ${added.length} added (${added.join(', ')})` : ''
    setStatus(`Confirmed rollout plan with ${ids.length} steps${extra}.`)
  }

  return (
    <Section
      id="action-checklist"
      title="ActionChecklist"
      note={
        <>
          Editable plan and step review card imported from <Code>@acaprino/sigrid/components</Code>. Keeps{' '}
          <Code>locked</Code> steps fixed with their <Code>lockedReason</Code>, lets people append custom checks via{' '}
          <Code>allowAdd</Code>, and guards confirmation against double presses with an <Code>outline</Code> action (R3).
        </>
      }
    >
      <Row label="Editable rollout checklist with one locked policy step">
        <div className="w-full max-w-xl min-w-0">
          <Column gap="sm">
            <ActionChecklist
              key={resetKey}
              title="Billing v2.4 rollout plan"
              items={ROLLOUT_ITEMS}
              checkedIds={checkedIds}
              onCheckedIdsChange={setCheckedIds}
              allowAdd
              addPlaceholder="Add a rollout check…"
              confirmLabel="Approve rollout plan"
              animated={animated}
              onConfirm={handleConfirm}
            />

            <Cluster justify="between" align="center" gap="sm" wrap>
              <Text role="status" variant="note">
                {status} ({checkedIds.length} active)
              </Text>
              <Button
                variant="ghost"
                size="xs"
                animated={animated}
                onClick={() => {
                  setResetKey((count) => count + 1)
                  setCheckedIds(INITIAL_CHECKED_IDS)
                  setStatus('Reset checklist to the initial rollout steps.')
                }}
              >
                <Icon name="refresh" />
                Reset
              </Button>
            </Cluster>

            <Cluster gap="sm" wrap>
              <See view="assemblies" id="chat">Chat and AI</See>
              <See view="assemblies" id="agent-steering">AgentSteering</See>
            </Cluster>
          </Column>
        </div>
      </Row>
    </Section>
  )
}

const CODE_SNIPPET = `export function reconcileLedger(rows: readonly SettlementRow[]) {
  return rows.filter((row) => row.status === 'open')
}`

const TABLE_CSV = `vendor,category,amount
Hetzner Online GmbH,Cloud infrastructure,318.40
CalDigit Studio Store,Equipment & hardware,589.00
Trenitalia Frecciarossa,Flights & rail,164.00`

const DIAGRAM_JSON = JSON.stringify(
  {
    type: 'c4-container',
    nodes: [
      { id: 'web', label: 'Web app', detail: 'React', role: 'container' },
      { id: 'api', label: 'Orders API', detail: 'TypeScript', role: 'container' },
      { id: 'db', label: 'Order DB', detail: 'PostgreSQL', role: 'database' },
    ],
    edges: [
      { from: 'web', to: 'api', label: 'HTTPS', flow: true },
      { from: 'api', to: 'db', label: 'SQL', flow: true },
    ],
  },
  null,
  2,
)

export function ArtifactCardShowcase({ animated }: { animated?: boolean | undefined }) {
  const [activity, setActivity] = React.useState(
    'Open, download or copy any artifact. Download stays disabled while a card is still drafting.',
  )

  const simulateDownload = async (fileName: string) => {
    await new Promise((resolve) => setTimeout(resolve, 450))
    setActivity(`Prepared ${fileName} for download.`)
  }

  return (
    <Section
      id="artifact-card"
      title="ArtifactCard"
      note={
        <>
          Compact summary card for a generated document, code snippet, table or diagram imported from{' '}
          <Code>@acaprino/sigrid/components</Code>. Displays explicit still lifecycle badges (<Code>drafting</Code>,{' '}
          <Code>ready</Code>, <Code>updated</Code>, <Code>error</Code>) with non-primary Open, async-locked Download
          and <Code>CopyButton</Code> controls (R3, R4).
        </>
      }
    >
      <Row label="All four statuses across document, code, table and diagram kinds">
        <div className="w-full min-w-0">
          <Column gap="sm">
            <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <ArtifactCard
                title="Q4-collection-plan.md"
                kind="document"
                version="v0.4"
                meta="1.8 KB"
                status="drafting"
                summary="Drafting overdue account breakdown and proposed reminder schedule."
                animated={animated}
                onOpen={() => setActivity('Opened live draft Q4-collection-plan.md.')}
                onDownload={() => simulateDownload('Q4-collection-plan.md')}
              />
              <ArtifactCard
                title="reconcile-ledger.ts"
                kind="code"
                version="v2"
                meta="142 lines"
                status="ready"
                summary="Type-safe settlement matcher with idempotent retry keys."
                copyText={CODE_SNIPPET}
                animated={animated}
                onOpen={() => setActivity('Opened reconcile-ledger.ts in code viewer.')}
                onDownload={() => simulateDownload('reconcile-ledger.ts')}
              />
              <ArtifactCard
                title="q4-expense-mapping.csv"
                kind="table"
                version="v3"
                meta="48 rows"
                status="updated"
                summary="Updated 6 vendor mappings after finance review."
                copyText={TABLE_CSV}
                animated={animated}
                onOpen={() => setActivity('Opened q4-expense-mapping.csv in table preview.')}
                onDownload={() => simulateDownload('q4-expense-mapping.csv')}
              />
              <ArtifactCard
                title="checkout-c4-container.svg"
                kind="diagram"
                version="v1"
                meta="C4 · Container"
                status="error"
                summary="Export stopped on an unresolved edge endpoint; open source to inspect."
                copyText={DIAGRAM_JSON}
                animated={animated}
                onOpen={() => setActivity('Opened checkout-c4-container.svg diagnostics.')}
                onDownload={() => simulateDownload('checkout-c4-container.svg')}
              />
            </div>

            <Text role="status" variant="note">
              {activity}
            </Text>

            <Cluster gap="sm" wrap>
              <See view="assemblies" id="chat">Chat and AI</See>
              <See view="assemblies" id="diagram">Diagram</See>
            </Cluster>
          </Column>
        </div>
      </Row>
    </Section>
  )
}

export function ActionReceiptShowcase({ animated }: { animated?: boolean | undefined }) {
  const [baseTime] = React.useState(() => Date.now())
  const [primaryStatus, setPrimaryStatus] = React.useState<ActionReceiptStatus>('done')
  const [failUndo, setFailUndo] = React.useState(false)
  const [notice, setNotice] = React.useState('Press Undo on the first receipt to transition done → undone asynchronously.')

  const handleUndo = async (): Promise<AnswerResult> => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    if (failUndo) {
      setNotice('Undo blocked by simulated lock — turn off the error toggle and try again.')
      return { problem: 'Archive lock is held by nightly export. Try again in a moment.' }
    }
    setPrimaryStatus('undone')
    setNotice('Reverted batch ARC-2041: 14 invoices moved back to Active.')
  }

  return (
    <Section
      id="action-receipt"
      title="ActionReceipt"
      note={
        <>
          Host-owned receipt for an autonomous action that already ran, imported from{' '}
          <Code>@acaprino/sigrid/components</Code>. Never exposed in <Code>SIGRID_GENERATIVE</Code> so a model cannot
          forge a completed outcome or Undo action. Pairs semantic icon + status word, expandable <Code>facts</Code>,
          Open, and double-click-safe async Undo.
        </>
      }
    >
      <Row label="Done (with interactive async Undo), partial, failed and undone outcomes">
        <div className="w-full max-w-xl min-w-0">
          <Column gap="sm">
            <Cluster gap="xs" wrap>
              <Button
                variant="outline"
                size="xs"
                aria-pressed={failUndo}
                animated={animated}
                onClick={() => setFailUndo((value) => !value)}
              >
                {failUndo ? 'Undo failure simulation on' : 'Simulate undo error'}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                disabled={primaryStatus === 'done'}
                animated={animated}
                onClick={() => {
                  setPrimaryStatus('done')
                  setNotice('Restored the first receipt to done so you can replay Undo.')
                }}
              >
                <Icon name="refresh" />
                Reset receipt
              </Button>
            </Cluster>

            <ActionReceipt
              title="Archived 14 settled Q4 invoices"
              status={primaryStatus}
              by="Ledger agent"
              at={baseTime}
              detail={
                primaryStatus === 'undone'
                  ? 'Reverted by You; all 14 invoices are back in Active.'
                  : 'Moved paid invoices from Active to Q4 Archive and synced the index.'
              }
              facts={[
                { name: 'Moved', value: '14 invoices' },
                { name: 'Destination', value: 'Q4 Archive' },
                { name: 'Batch ID', value: 'ARC-2041' },
              ]}
              animated={animated}
              onOpen={() => setNotice('Opened Q4 Archive (batch ARC-2041).')}
              onUndo={handleUndo}
            />

            <ActionReceipt
              title="Sent 6 of 8 renewal reminders"
              status="partial"
              by="Billing automation"
              at={baseTime - 18 * 60_000}
              detail="2 accounts were skipped because no billing contact is configured."
              facts={[
                { name: 'Delivered', value: '6 emails' },
                { name: 'Skipped', value: 'Globex, Initech' },
              ]}
              animated={animated}
              onOpen={() => setNotice('Opened delivery report for 8 renewal reminders.')}
            />

            <ActionReceipt
              title="Could not sync Friday bank feed"
              status="failed"
              by="Treasury sync"
              at={baseTime - 42 * 60_000}
              detail="Upstream SFTP gateway returned 503 after 3 retries; no entries were modified."
              facts={[
                { name: 'Gateway', value: 'SEPA SFTP' },
                { name: 'Attempts', value: '3 retries' },
              ]}
              animated={animated}
              onOpen={() => setNotice('Opened treasury sync error log.')}
            />

            <ActionReceipt
              title="Applied 12 vendor tags to draft expenses"
              status="undone"
              by="Finance helper"
              at={baseTime - 95 * 60_000}
              detail="Reverted by You; all 12 expenses returned to their prior categories."
              facts={[
                { name: 'Restored', value: '12 rows' },
                { name: 'Reverted by', value: 'You' },
              ]}
              animated={animated}
              onOpen={() => setNotice('Opened audit trail for reverted vendor tags.')}
            />

            <Text role="status" variant="note">
              {notice}
            </Text>

            <Cluster gap="sm" wrap>
              <See view="assemblies" id="chat">Chat and AI</See>
              <See view="components" id="permission-request">PermissionRequest</See>
            </Cluster>
          </Column>
        </div>
      </Row>
    </Section>
  )
}
