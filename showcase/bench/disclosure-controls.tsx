// Isolated bench for `Disclosure`, `SearchField`, `CopyButton`, `FileDrop`, `FilterBar` and `FilterPopover`
// (controlled/uncontrolled disclosure, keyboard reveal, summary, disabled; SearchField outline/quiet/inset,
// clear + focus restore, Escape clear, disabled; CopyButton confirmFill/showLabel/icon-only/COPIED_MS reset/error/disabled;
// FileDrop valid upload, type/size refusal, busy, disabled, keyboard activation; FilterBar/FilterPopover compound rules,
// between range, edit/remove, clear all, narrow wrapping, RTL, light/dark schemes and mobile touch).
import * as React from 'react'
import { Badge, Button, Cluster, Column, Heading, Input, Select, Separator, Text } from '../../src/primitives'
import {
  CopyButton,
  Disclosure,
  FileDrop,
  FilterBar,
  FilterPopover,
  SearchField,
  type FileDropRefusal,
  type FilterField,
  type FilterRule,
} from '../../src/components'

const SEARCH_CATALOG = [
  'Alpine compass',
  'Brass kettle',
  'Cedar tray',
  'Copper dripper',
] as const

const QUICK_STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'review', label: 'In review' },
  { value: 'done', label: 'Done' },
] as const

const FILTER_FIELDS: readonly FilterField[] = [
  { id: 'owner', label: 'Owner', kind: 'text' },
  {
    id: 'status',
    label: 'Status',
    kind: 'select',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'review', label: 'In review' },
      { value: 'done', label: 'Done' },
    ],
  },
  { id: 'amount', label: 'Amount', kind: 'number' },
]

const FILTER_ROWS = [
  { id: 'f1', title: 'Studio lighting invoice', owner: 'Marta Rossi', status: 'open', amount: 420 },
  { id: 'f2', title: 'Typeface desktop license', owner: 'Luca Conti', status: 'review', amount: 190 },
  { id: 'f3', title: 'Server backup renewal', owner: 'Ada Moretti', status: 'done', amount: 85 },
  { id: 'f4', title: 'Prototype hardware kit', owner: 'Marta Rossi', status: 'open', amount: 640 },
] as const

export default function DisclosureControlsBench() {
  // 1. Disclosure state
  const [ctrlOpen, setCtrlOpen] = React.useState(false)
  const [ctrlChanges, setCtrlChanges] = React.useState(0)
  const [unctrlSeen, setUnctrlSeen] = React.useState(false)
  const [disabledDiscChanges, setDisabledDiscChanges] = React.useState(0)
  const [couponCode, setCouponCode] = React.useState('')

  // 2. SearchField state
  const [searchQuery, setSearchQuery] = React.useState('')
  const [quietQuery, setQuietQuery] = React.useState('')
  const [insetQuery, setInsetQuery] = React.useState('')

  // 3. CopyButton state
  const [lastCopied, setLastCopied] = React.useState('')
  const [copyCount, setCopyCount] = React.useState(0)
  const [copyErrors, setCopyErrors] = React.useState(0)

  // 4. FileDrop state
  const [acceptedFiles, setAcceptedFiles] = React.useState<readonly string[]>([])
  const [lastRefusal, setLastRefusal] = React.useState('')
  const [fileError, setFileError] = React.useState<string | null>(null)
  const [fileBusy, setFileBusy] = React.useState(false)

  // 5. FilterBar & FilterPopover state
  const [filterQuery, setFilterQuery] = React.useState('')
  const [quickStatus, setQuickStatus] = React.useState('all')
  const [rules, setRules] = React.useState<readonly FilterRule[]>([])

  const searchMatches = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return [...SEARCH_CATALOG]
    return SEARCH_CATALOG.filter((item) => item.toLowerCase().includes(q))
  }, [searchQuery])

  const handleRefuse = React.useCallback((refused: FileDropRefusal[]) => {
    const first = refused[0]
    if (!first) return
    const name = first.file?.name ?? 'File'
    setLastRefusal(`${name}:${first.reason}`)
    if (first.reason === 'size') {
      setFileError(`${name} exceeds the 4 KB limit.`)
    } else if (first.reason === 'count') {
      setFileError('Only one file can be attached at a time.')
    } else {
      setFileError(`${name} is not a PDF or CSV file.`)
    }
  }, [])

  const filteredRows = React.useMemo(() => {
    const q = filterQuery.trim().toLowerCase()
    return FILTER_ROWS.filter((row) => {
      if (q && !`${row.title} ${row.owner}`.toLowerCase().includes(q)) return false
      if (quickStatus !== 'all' && row.status !== quickStatus) return false
      for (const rule of rules) {
        if (rule.field === 'owner' && rule.value.trim() !== '') {
          const hay = row.owner.toLowerCase()
          const needle = rule.value.trim().toLowerCase()
          if (rule.operator === 'contains' && !hay.includes(needle)) return false
          if (rule.operator === 'is' && hay !== needle) return false
          if (rule.operator === 'isNot' && hay === needle) return false
        }
        if (rule.field === 'status' && rule.value) {
          const match = row.status === rule.value
          if (rule.operator === 'isNot' ? match : !match) return false
        }
        if (rule.field === 'amount' && rule.value !== '') {
          const target = Number(rule.value)
          if (!Number.isNaN(target)) {
            if (rule.operator === 'is' && row.amount !== target) return false
            if (rule.operator === 'gt' && row.amount <= target) return false
            if (rule.operator === 'lt' && row.amount >= target) return false
            if (rule.operator === 'between') {
              const end = rule.valueEnd ? Number(rule.valueEnd) : NaN
              if (row.amount < target || (!Number.isNaN(end) && row.amount > end)) return false
            }
          }
        }
      }
      return true
    })
  }, [filterQuery, quickStatus, rules])

  const appliedCount = rules.length + (quickStatus !== 'all' ? 1 : 0) + (filterQuery !== '' ? 1 : 0)

  const recordCopied = React.useCallback((val: string) => {
    setLastCopied(val)
    setCopyCount((n) => n + 1)
  }, [])

  const recordCopyError = React.useCallback(() => {
    setCopyErrors((n) => n + 1)
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Disclosure and filter controls bench</Heading>
        <Text variant="muted" data-testid="disclosure-controls-telemetry">
          discCtrl:{String(ctrlOpen)} discCtrlChanges:{ctrlChanges} discUnctrl:{String(unctrlSeen)} discDisabled:{disabledDiscChanges} coupon:{couponCode || 'empty'} search:{searchQuery || 'empty'} quiet:{quietQuery || 'empty'} inset:{insetQuery || 'empty'} copied:{lastCopied || 'none'} copyCount:{copyCount} copyErrors:{copyErrors} files:{acceptedFiles.length ? acceptedFiles.join(',') : 'none'} refused:{lastRefusal || 'none'} filterQuery:{filterQuery || 'empty'} filterStatus:{quickStatus} filterRules:{rules.length} filterShown:{filteredRows.length}
        </Text>
      </Column>

      {/* 1. Disclosure: controlled, uncontrolled, defaultOpen, summary, focusable panel & disabled (zero solid buttons per R3). */}
      <Column gap="md" data-testid="disclosure-section">
        <Heading level={2}>Disclosure</Heading>

        <Disclosure
          label="Advanced options"
          summary={couponCode ? '1 coupon set' : '2 defaults'}
          open={ctrlOpen}
          onOpenChange={(next) => {
            setCtrlOpen(next)
            setCtrlChanges((n) => n + 1)
          }}
        >
          <Column gap="sm">
            <Input
              aria-label="Coupon code"
              placeholder="Enter coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <Cluster gap="md" wrap>
              <Button variant="outline" size="sm" onClick={() => setCouponCode('SPRING20')}>
                Apply sample code
              </Button>
            </Cluster>
          </Column>
        </Disclosure>

        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={ctrlOpen}
            onClick={() => setCtrlOpen((v) => !v)}
          >
            Toggle controlled disclosure
          </Button>
        </Cluster>

        <Disclosure
          label="Keyboard details"
          summary="2 shortcuts"
          onOpenChange={setUnctrlSeen}
        >
          <Column gap="sm">
            <Text variant="note">
              Press Enter or Space on the row to reveal controls in place without leaving the page.
            </Text>
            <Cluster gap="md" wrap>
              <Button variant="outline" size="sm" onClick={() => setCtrlOpen(true)}>
                Open advanced options
              </Button>
            </Cluster>
          </Column>
        </Disclosure>

        <Disclosure label="Delivery note" summary="Optional" summaryWhen="closed" collapseBelow={480}>
          <Input aria-label="Instructions" />
        </Disclosure>

        <Disclosure animated label="Initial overview" summary="Open by default" defaultOpen>
          <Text variant="note">Visible immediately on first render without pressing the trigger.</Text>
        </Disclosure>

        <Disclosure
          label="Restricted settings"
          summary="Locked"
          disabled
          onOpenChange={() => setDisabledDiscChanges((n) => n + 1)}
        >
          <Text variant="note">Hidden content inside disabled disclosure.</Text>
        </Disclosure>
      </Column>

      <Separator decorative />

      {/* 2. SearchField: outline, quiet (custom clearLabel), inset, disabled with non-empty value. */}
      <Column gap="md" data-testid="search-section">
        <Heading level={2}>Search field</Heading>
        <SearchField
          aria-label="Search catalog"
          placeholder="Search catalog…"
          value={searchQuery}
          onValueChange={setSearchQuery}
        />
        <Text variant="note" data-testid="search-matches">
          {`Matches (${searchMatches.length}): ${searchMatches.length ? searchMatches.join(', ') : 'None'}`}
        </Text>
        <SearchField
          variant="quiet"
          aria-label="Quick search"
          placeholder="Quick search…"
          clearLabel="Reset quick search"
          value={quietQuery}
          onValueChange={setQuietQuery}
        />
        <SearchField
          variant="inset"
          aria-label="Toolbar search"
          placeholder="Toolbar search…"
          value={insetQuery}
          onValueChange={setInsetQuery}
        />
        <SearchField
          aria-label="Disabled search"
          disabled
          value="Locked query"
          onValueChange={() => {}}
        />
      </Column>

      <Separator decorative />

      {/* 3. CopyButton: confirmFill + showLabel (`POUR-7Q4K`), icon-only, and disabled. */}
      <Column gap="md" data-testid="copy-section">
        <Heading level={2}>Copy button</Heading>
        <Cluster gap="md" align="center" wrap>
          <div data-testid="copy-confirm-host">
            <CopyButton
              value="POUR-7Q4K"
              label="Copy code"
              copiedLabel="Copied!"
              showLabel
              confirmFill
              onCopied={recordCopied}
              onCopyError={recordCopyError}
            />
          </div>
          <div data-testid="copy-icon-host">
            <CopyButton
              value="SIGRID-ICON-88"
              label="Copy token"
              onCopied={recordCopied}
              onCopyError={recordCopyError}
            />
          </div>
          <div data-testid="copy-disabled-host">
            <CopyButton
              value="LOCKED-000"
              label="Copy locked code"
              showLabel
              disabled
              onCopied={recordCopied}
            />
          </div>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 4. FileDrop: PDF/CSV with 4 KB limit, refusal alert, busy state, and disabled drop zone. */}
      <Column gap="md" data-testid="file-drop-section">
        <Heading level={2}>File drop</Heading>
        <div data-testid="file-drop-active">
          <FileDrop
            label="Drop PDF or CSV here, or choose a file"
            dropLabel="Release to attach"
            hint="PDF or CSV, up to 4 KB"
            accept={{ 'application/pdf': ['.pdf'], 'text/csv': ['.csv'] }}
            maxFileBytes={4096}
            busy={fileBusy ? 'Scanning attachment…' : null}
            error={fileError}
            onFiles={(files) => {
              setFileError(null)
              setLastRefusal('')
              setAcceptedFiles((prev) => [...prev, ...files.map((f) => f.name)])
            }}
            onRefuse={handleRefuse}
          />
        </div>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={fileBusy}
            onClick={() => setFileBusy((v) => !v)}
          >
            Toggle file busy
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAcceptedFiles([])
              setFileError(null)
              setLastRefusal('')
            }}
          >
            Reset uploads
          </Button>
        </Cluster>
        <div data-testid="file-drop-disabled">
          <FileDrop
            label="Uploads locked"
            hint="Read-only archive"
            disabled
            onFiles={(files) => {
              setAcceptedFiles((prev) => [...prev, ...files.map((f) => f.name)])
            }}
            onRefuse={handleRefuse}
          />
        </div>
      </Column>

      <Separator decorative />

      {/* 5. FilterBar & FilterPopover: search, quick select, structured compound rules, clear all & live rows. */}
      <Column gap="md" data-testid="filter-section">
        <Heading level={2}>Filter bar and popover</Heading>
        <FilterBar
          quickSummary={quickStatus === 'all' ? 'Any status' : quickStatus}
          search={{
            value: filterQuery,
            onChange: setFilterQuery,
            label: 'Filter invoices',
            placeholder: 'Filter invoices…',
          }}
          quick={
            <Select
              aria-label="Quick status"
              size="sm"
              value={quickStatus}
              onValueChange={setQuickStatus}
              options={QUICK_STATUS_OPTIONS}
            />
          }
          filters={
            <FilterPopover
              fields={FILTER_FIELDS}
              rules={rules}
              onApply={setRules}
            />
          }
          appliedCount={appliedCount}
          onClearAll={() => {
            setFilterQuery('')
            setQuickStatus('all')
            setRules([])
          }}
          actions={
            <Badge variant="secondary" data-testid="filter-shown-badge">
              {`${filteredRows.length} shown`}
            </Badge>
          }
        />
        <Column gap="xs" data-testid="filter-results">
          {filteredRows.length > 0 ? (
            filteredRows.map((row) => (
              <Cluster key={row.id} justify="between" align="center" gap="xs" wrap>
                <Text>{row.title}</Text>
                <Text variant="note">{`${row.owner} · ${row.status} · €${row.amount}`}</Text>
              </Cluster>
            ))
          ) : (
            <Text variant="muted" data-testid="filter-empty">
              No matching invoices.
            </Text>
          )}
        </Column>
      </Column>
    </Column>
  )
}
