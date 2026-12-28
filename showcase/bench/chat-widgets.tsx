// Isolated bench for AI chat companion widgets (`MatchReview`, `ActionChecklist`, `ArtifactCard`, `ActionReceipt`):
// 14-target SearchableSelect auto-switching, confidence-to-Corrected swap, filter toggles, recoverable row refusals,
// locked checklist items, inline add, non-animated drafting vs ready artifacts, zero solid primaries (R3), and Undo.
import * as React from 'react'
import { WordsProvider } from '../../src/index'
import { Column, Heading, Separator, Text } from '../../src/primitives'
import {
  ActionChecklist,
  ActionReceipt,
  ArtifactCard,
  type ActionReceiptStatus,
  type AnswerResult,
  type ChecklistItem,
} from '../../src/components'
import {
  MatchReview,
  type MatchItem,
  type MatchTarget,
  type MatchValues,
} from '../../src/assemblies'

const MATCH_TARGETS: readonly MatchTarget[] = [
  { value: 'cloud', label: 'Cloud infrastructure', group: 'Engineering', description: 'Compute, hosting and storage' },
  { value: 'saas', label: 'SaaS subscriptions', group: 'Engineering', description: 'Team software licenses' },
  { value: 'ci', label: 'Build & CI runners', group: 'Engineering' },
  { value: 'security', label: 'Security tooling', group: 'Engineering' },
  { value: 'domains', label: 'Domains & DNS', group: 'Engineering' },
  { value: 'travel', label: 'Business travel', group: 'Operations' },
  { value: 'lodging', label: 'Hotels & lodging', group: 'Operations' },
  { value: 'meals', label: 'Team meals', group: 'Operations' },
  { value: 'office', label: 'Office supplies', group: 'Operations' },
  { value: 'shipping', label: 'Courier & shipping', group: 'Operations', description: 'Freight and parcel delivery' },
  { value: 'legal', label: 'Legal counsel', group: 'Finance' },
  { value: 'payroll', label: 'Payroll fees', group: 'Finance' },
  { value: 'legacy', label: 'Legacy suspense', group: 'Archived' },
  { value: 'marketing', label: 'Marketing campaigns', group: 'Growth' },
]

const MATCH_ITEMS: readonly MatchItem[] = [
  {
    id: 'm-1',
    label: 'AWS Europe',
    detail: 'Invoice #4081',
    meta: '€1,240',
    suggested: 'cloud',
    confidence: 0.94,
    reason: 'Matches recurring monthly hosting bills.',
  },
  {
    id: 'm-2',
    label: 'Northwind Freight',
    detail: 'Waybill #992',
    meta: '€185',
    suggested: 'legacy',
    confidence: 0.62,
    reason: 'Mapped to legacy vendor code.',
  },
]

const CHECKLIST_ITEMS: readonly ChecklistItem[] = [
  {
    id: 's-1',
    label: 'Run database backup',
    detail: 'Create recovery snapshot before schema changes.',
    meta: 'Required',
    checked: true,
    locked: true,
    lockedReason: 'Required by backup policy',
  },
  {
    id: 's-2',
    label: 'Notify status page',
    detail: 'Post planned maintenance banner.',
    checked: true,
  },
  {
    id: 's-3',
    label: 'Purge CDN cache',
    detail: 'Invalidate edge assets after deploy.',
    checked: false,
  },
]

const RECEIPT_FACTS = [
  { name: 'Folder', value: 'Q4 Archive' },
  { name: 'Records', value: '14 invoices' },
] as const

const RECEIPT_AT = Date.UTC(2026, 11, 28, 9, 30)

export default function ChatWidgetsBench() {
  const [matchStatus, setMatchStatus] = React.useState('idle')
  const [checklistStatus, setChecklistStatus] = React.useState('none')
  const [addedStatus, setAddedStatus] = React.useState('none')
  const [artifactStatus, setArtifactStatus] = React.useState('none')
  const [receiptStatus, setReceiptStatus] = React.useState<ActionReceiptStatus>('done')
  const [receiptOpenCount, setReceiptOpenCount] = React.useState(0)

  const handleMatchConfirm = (values: MatchValues): AnswerResult => {
    if (values['m-2']?.target === 'legacy') {
      setMatchStatus('refused')
      return {
        problem: 'Check category',
        fields: { 'm-2': 'Archived account' },
      }
    }
    setMatchStatus(`saved:${values['m-1']?.target ?? 'none'},${values['m-2']?.target ?? 'none'}`)
    return undefined
  }

  return (
    <WordsProvider locale="en-US">
      <Column gap="lg" data-testid="chat-widgets-bench">
        <Column gap="xs">
          <Heading level={1}>Chat widgets bench</Heading>
          <Text as="div" variant="note" mono data-testid="bench-telemetry">
            {`match:${matchStatus} checklist:${checklistStatus} added:${addedStatus} artifact:${artifactStatus} receipt:${receiptStatus} receiptOpen:${receiptOpenCount}`}
          </Text>
        </Column>

        <Column as="section" gap="sm" data-testid="bench-match-review">
          <Heading level={2}>Match review</Heading>
          <MatchReview
            title="Expense categories"
            items={MATCH_ITEMS}
            targets={MATCH_TARGETS}
            onConfirm={handleMatchConfirm}
          />
        </Column>

        <Separator decorative />

        <Column as="section" gap="sm" data-testid="bench-action-checklist">
          <Heading level={2}>Action checklist</Heading>
          <ActionChecklist
            title="Release steps"
            items={CHECKLIST_ITEMS}
            allowAdd
            onConfirm={(checkedIds, added) => {
              setChecklistStatus(checkedIds.join(',') || 'none')
              setAddedStatus(added.join(',') || 'none')
            }}
          />
        </Column>

        <Separator decorative />

        <Column as="section" gap="sm" data-testid="bench-artifact-card">
          <Heading level={2}>Artifact card</Heading>
          <Column gap="sm">
            <ArtifactCard
              title="Q4 forecast"
              kind="table"
              summary="Building cashflow projection across three regions."
              version="v1"
              meta="142 rows"
              status="drafting"
              onOpen={() => setArtifactStatus('open:drafting')}
              onDownload={() => setArtifactStatus('download:drafting')}
            />
            <ArtifactCard
              title="Migration report"
              kind="document"
              summary="Verified schema diff and rollback script."
              version="v2"
              meta="18 KB"
              status="ready"
              copyText="ALTER TABLE invoices ADD COLUMN archived BOOLEAN DEFAULT FALSE;"
              onOpen={() => setArtifactStatus('open:ready')}
              onDownload={() => setArtifactStatus('download:ready')}
            />
          </Column>
        </Column>

        <Separator decorative />

        <Column as="section" gap="sm" data-testid="bench-action-receipt">
          <Heading level={2}>Action receipt</Heading>
          <ActionReceipt
            title="Archived 14 settled invoices"
            status={receiptStatus}
            detail="Moved to Q4 Archive with audit trail."
            by="Billing agent"
            at={RECEIPT_AT}
            facts={RECEIPT_FACTS}
            onOpen={() => setReceiptOpenCount((count) => count + 1)}
            onUndo={() => setReceiptStatus('undone')}
          />
        </Column>
      </Column>
    </WordsProvider>
  )
}
