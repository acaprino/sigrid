// The sections of the gallery for the parts that rest on a library of their own and have their own entry of the
// package: a table that sorts and draws only the rows in sight (`./table`), a long list that does the same
// (`./virtual`), a list put in order by its handles (`./reorder`) and a field for text with a little form
// (`./rich-text`). The data are made up and made here once, so the ten thousand rows are the same at every paint.
import * as React from 'react'
import { useMedia } from '../src/index'
import { Avatar, Badge, Button, Column, Icon, Input, Split, Switch, Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { FormField, ItemRow, Message } from '../src/components'
import { DataTable, DataTableColumnsMenu, type ColumnWidths, type DataColumn, type DataSelection, type DataSort } from '../src/table'
import { VirtualConversation, VirtualList } from '../src/virtual'
import { ReorderList } from '../src/reorder'
import { EMPTY_EMAIL, EmailComposer, RichTextField, type EmailDraft } from '../src/rich-text'
import { ARCHITECTURE, ARCHITECTURE_KEY, ARCHITECTURE_LINES, ArchitectureDetails } from './graph-architecture'
import { GraphCanvas, GraphLegend, type GraphCanvasHandle, type GraphEdge, type GraphLegendEntry, type GraphNode, type GraphState } from '../src/graph'
import '../src/styles/graph.css'
import { Code, Row, Section, See } from './parts'

type FileRow = { id: string; name: string; kind: string; size: number | null; changed: Date }

const KINDS = ['PDF', 'Image', 'Sheet', 'Text', 'Folder'] as const
const NARROW_HIDDEN = ['size', 'kind']
const NAMES = ['Quarterly report', 'Site survey', 'Invoice', 'Meeting notes', 'Contract renewal', 'Budget', 'Floor plan', 'Price list', 'Offer', 'Minutes']
const DAY = 86_400_000
const START = new Date(2026, 10, 23).getTime()

/** Rows that are the same at every load: no chance in them. */
function files(count: number): FileRow[] {
  return Array.from({ length: count }, (_, i) => {
    const kind = KINDS[(i * 7) % KINDS.length]!
    return { id: `f${i}`, name: `${NAMES[(i * 3) % NAMES.length]} ${i + 1}`, kind, size: kind === 'Folder' ? null : ((i * 7919) % 48_000) + 12, changed: new Date(START - ((i * 37) % 900) * DAY) }
  })
}

const FEW = files(8)
const MANY = files(10_000)

const size = (kb: number | null) => (kb === null ? '' : kb < 1024 ? `${kb} kB` : `${(kb / 1024).toFixed(1)} MB`)
const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' })

const COLUMNS: readonly DataColumn<FileRow>[] = [
  { id: 'name', header: 'Name', cell: (file) => <span className="font-medium text-ink">{file.name}</span>, sortValue: (file) => file.name },
  { id: 'kind', header: 'Kind', cell: (file) => file.kind, sortValue: (file) => file.kind, className: 'w-28' },
  { id: 'size', header: 'Size', cell: (file) => size(file.size), sortValue: (file) => file.size, align: 'end', className: 'w-28' },
  { id: 'changed', header: 'Changed', cell: (file) => day.format(file.changed), sortValue: (file) => file.changed, align: 'end', className: 'w-36 whitespace-nowrap' },
]

type Cleanup = { id: string; name: string; level: number; group: boolean; size: number; parent?: string }

const CLEANUP: readonly Cleanup[] = [
  { id: 'caches', name: 'Caches', level: 1, group: true, size: 1800 },
  { id: 'caches/browser', name: 'Browser cache', level: 2, group: false, size: 1200, parent: 'caches' },
  { id: 'caches/thumbs', name: 'Thumbnails', level: 2, group: false, size: 600, parent: 'caches' },
  { id: 'logs', name: 'Logs', level: 1, group: true, size: 340 },
  { id: 'logs/app', name: 'App logs', level: 2, group: false, size: 300, parent: 'logs' },
  { id: 'logs/old', name: 'Rotated logs', level: 2, group: false, size: 40, parent: 'logs' },
  { id: 'logs/old/2025', name: '2025', level: 3, group: false, size: 25, parent: 'logs/old' },
  { id: 'logs/old/2024', name: '2024', level: 3, group: false, size: 15, parent: 'logs/old' },
]
/** The rows that hold others, with the rows under each. */
const HOLDS = new Map<string, string[]>()
for (const entry of CLEANUP) if (entry.parent) HOLDS.set(entry.parent, [...(HOLDS.get(entry.parent) ?? []), entry.id])
const BELOW = (id: string): string[] => (HOLDS.get(id) ?? []).flatMap((child) => [child, ...BELOW(child)])
const LEAVES = CLEANUP.filter((entry) => !HOLDS.has(entry.id)).map((entry) => entry.id)

function CleanupTable() {
  const [ticked, setTicked] = React.useState<ReadonlySet<string>>(() => new Set(['caches/browser']))
  const [shut, setShut] = React.useState<ReadonlySet<string>>(() => new Set(['logs/old']))
  const rows = React.useMemo(() => {
    const hidden = new Set<string>()
    for (const id of shut) for (const below of BELOW(id)) hidden.add(below)
    return CLEANUP.filter((entry) => !hidden.has(entry.id))
  }, [shut])
  const leaves = (id: string) => (HOLDS.has(id) ? BELOW(id).filter((below) => LEAVES.includes(below)) : [id])
  const state = (id: string): boolean | 'mixed' => {
    const ids = leaves(id)
    const on = ids.filter((leaf) => ticked.has(leaf)).length
    return on === 0 ? false : on === ids.length ? true : 'mixed'
  }
  const set = (id: string, checked: boolean) =>
    setTicked((before) => {
      const next = new Set(before)
      for (const leaf of leaves(id)) checked ? next.add(leaf) : next.delete(leaf)
      return next
    })
  const selection: DataSelection<Cleanup> = {
    isSelected: (entry) => state(entry.id),
    onSelectedChange: (entry, checked) => set(entry.id, checked),
    selectAll: LEAVES.every((leaf) => ticked.has(leaf)) ? true : LEAVES.some((leaf) => ticked.has(leaf)) ? 'mixed' : false,
    onSelectAll: (checked) => setTicked(checked ? new Set(LEAVES) : new Set()),
    label: (entry) => `Select ${entry.name}`,
  }
  const columns: readonly DataColumn<Cleanup>[] = [
    { id: 'name', header: 'What', cell: (entry) => entry.name },
    { id: 'size', header: 'Size', cell: (entry) => size(entry.size), align: 'end', className: 'w-28' },
  ]
  return (
    <DataTable
      aria-label="Things to clean up"
      columns={columns}
      rows={rows}
      rowId={(entry) => entry.id}
      rowLevel={(entry) => entry.level}
      rowOpen={(entry) => (HOLDS.has(entry.id) ? !shut.has(entry.id) : undefined)}
      onRowOpenChange={(entry, open) =>
        setShut((before) => {
          const next = new Set(before)
          if (open) next.delete(entry.id)
          else next.add(entry.id)
          return next
        })
      }
      isGroupRow={(entry) => entry.group}
      groupCell={(entry) => (
        <span className="flex w-full items-center justify-between gap-3">
          <span>{entry.name}</span>
          <span className="text-ink-mute tabular-nums">{size(entry.size)}</span>
        </span>
      )}
      selection={selection}
      className="max-h-80 rounded-md border border-line"
    />
  )
}

const OWNERS = ['Marco Rossi', 'Giulia Bianchi', 'Luca Ferrari', 'Sara Romano']

/** The columns of a table whose columns the person sets: the name takes what the others leave and cannot be hidden. */
const SET_COLUMNS: readonly DataColumn<FileRow>[] = [
  { id: 'name', header: 'Name', cell: (file) => <span className="font-medium text-ink">{file.name}</span>, sortValue: (file) => file.name, grow: true, minWidth: 160, hideable: false },
  { id: 'kind', header: 'Kind', cell: (file) => file.kind, sortValue: (file) => file.kind },
  { id: 'owner', header: 'Owner', cell: (file) => OWNERS[Number(file.id.slice(1)) % OWNERS.length], sortValue: (file) => OWNERS[Number(file.id.slice(1)) % OWNERS.length], className: 'whitespace-nowrap' },
  { id: 'size', header: 'Size', cell: (file) => size(file.size), sortValue: (file) => file.size, align: 'end' },
  { id: 'changed', header: 'Changed', cell: (file) => day.format(file.changed), sortValue: (file) => file.changed, align: 'end' },
]

function ColumnsTable() {
  const [hidden, setHidden] = React.useState<string[]>([])
  const [widths, setWidths] = React.useState<ColumnWidths>({})
  return (
    <Column gap="sm">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" size="sm" disabled={Object.keys(widths).length === 0} onClick={() => setWidths({})}>
          Reset widths
        </Button>
        <DataTableColumnsMenu columns={SET_COLUMNS} hidden={hidden} onHiddenChange={setHidden}>
          <Button variant="outline" size="sm">
            Columns
          </Button>
        </DataTableColumnsMenu>
      </div>
      <div className="w-full max-w-full lg:w-2xl">
        <DataTable aria-label="Files with columns you set" columns={SET_COLUMNS} rows={FEW} rowId={(file) => file.id} resizable columnWidths={widths} onColumnWidthsChange={setWidths} hiddenColumns={hidden} pinFirst className="rounded-md border border-line" />
      </div>
    </Column>
  )
}

export function Tables() {
  return (
    <Section
      id="table"
      title="Table"
      note={'Compose a table from a caption, headings, rows and cells. Right-align numbers with `align="end"` and mark the current row with `current`.'}
    >
      <Row label="static rows">
        <div className="w-full max-w-xl">
          <Table aria-label="Plans">
            <TableCaption>Workspace plans and monthly costs. The marked row, Team, is your plan.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>State</TableHead>
                <TableHead align="end">Seats</TableHead>
                <TableHead align="end">Monthly</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Solo</TableCell>
                <TableCell>
                  <Badge variant="secondary">Active</Badge>
                </TableCell>
                <TableCell align="end">1</TableCell>
                <TableCell align="end">€ 0</TableCell>
              </TableRow>
              <TableRow current>
                <TableCell>Team</TableCell>
                <TableCell>
                  <Badge variant="secondary">Active</Badge>
                </TableCell>
                <TableCell align="end">12</TableCell>
                <TableCell align="end">€ 96</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Studio</TableCell>
                <TableCell>
                  <Badge variant="outline">Ended</Badge>
                </TableCell>
                <TableCell align="end">40</TableCell>
                <TableCell align="end">€ 280</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Row>
      <See view="assemblies" id="data-table">See DataTable for sorting and large datasets</See>
    </Section>
  )
}

export function DataTables() {
  const narrow = useMedia('(width < 640px)')
  const [current, setCurrent] = React.useState<string | null>('f2')
  const [sort, setSort] = React.useState<DataSort>({ column: 'changed', descending: true })
  const [chosen, setChosen] = React.useState<string | null>(null)
  const [checked, setChecked] = React.useState<ReadonlySet<string>>(() => new Set())
  const change = (files: readonly FileRow[], select: boolean) => {
    setChecked((before) => {
      const next = new Set(before)
      for (const file of files) select ? next.add(file.id) : next.delete(file.id)
      return next
    })
  }
  return (
    <Section
      id="data-table"
      collapsible
      title="DataTable"
      note={
        <>
          <Code>DataTable</Code> composes the table primitives with sorting, selection and optional virtualization. Press a sortable heading to cycle through ascending, descending and unsorted (with motion on, visible non-virtual rows glide smoothly to their new positions). With <Code>selection.onRangeChange</Code>, start on an empty checkbox to select a range or a checked one to clear it. Space toggles a single row. Enable <Code>virtual</Code> to render only the rows near the viewport. With <Code>resizable</Code> each heading has a handle. Drag it, use the arrow keys, or press it twice to fit the column. <Code>DataTableColumnsMenu</Code> chooses the columns in sight, and <Code>pinFirst</Code> keeps the first one while the table scrolls sideways. Import it from <Code>@acaprino/sigrid/table</Code>.
        </>
      }
    >
      <Row label="Select a range">
        <div data-sample="data-table" className="w-full max-w-3xl">
          <DataTable
            aria-label="Files"
            columns={COLUMNS}
            hiddenColumns={narrow ? NARROW_HIDDEN : undefined}
            rows={FEW}
            rowId={(file) => file.id}
            sort={sort}
            onSortChange={setSort}
            current={current}
            onRowPress={(file) => setCurrent(file.id)}
            selection={{
              label: file => `Select ${file.name}`,
              isSelected: file => checked.has(file.id),
              onSelectedChange: (file, select) => change([file], select),
              onRangeChange: change,
              selectAll: checked.size === FEW.length ? true : checked.size ? 'mixed' : false,
              onSelectAll: select => change(FEW, select),
            }}
          />
        </div>
      </Row>
      <Row label="10,000 rows">
        <div data-sample="data-table-virtual" className="w-full max-w-3xl">
          <DataTable aria-label="All files" columns={COLUMNS} rows={MANY} rowId={(file) => file.id} current={chosen} onRowPress={(file) => setChosen(file.id)} virtual className="h-96 rounded-md border border-line" />
        </div>
      </Row>
      <Row label="a tree with a choice and groups">
        <div data-sample="data-table-tree" className="w-full max-w-3xl">
          <CleanupTable />
        </div>
      </Row>
      <Row label="columns you resize, hide and pin">
        <div data-sample="data-table-columns" className="w-full max-w-3xl">
          <ColumnsTable />
        </div>
      </Row>
      <Row label="a heading that is a part">
        <div className="w-full max-w-3xl">
          <DataTable
            aria-label="Files with an icon in the heading"
            columns={[
              {
                id: 'name',
                header: (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="file" />
                    Name
                  </span>
                ),
                cell: (file: FileRow) => file.name,
                sortValue: (file: FileRow) => file.name,
              },
              COLUMNS[2]!,
            ]}
            rows={FEW.slice(0, 4)}
            rowId={(file) => file.id}
          />
        </div>
      </Row>
      <Row label="no rows">
        <div className="w-full max-w-3xl">
          <DataTable aria-label="Shared files" columns={COLUMNS} rows={[]} rowId={(file) => file.id} empty="Nothing is shared with you yet." />
        </div>
      </Row>
      <See view="primitives" id="table">See the Table primitives</See>
    </Section>
  )
}

const PEOPLE = ['Marco Rossi', 'Giulia Bianchi', 'Luca Ferrari', 'Sara Romano', 'Paolo Greco', 'Anna Conti', 'Elena Marino']
const SUBJECTS = ['Contract renewal', 'Site survey on Thursday', 'Invoice 2026/118', 'Notes from the call', 'The new price list', 'A question on the offer', 'Minutes of the meeting']

export function LongLists() {
  const [current, setCurrent] = React.useState(3)
  return (
    <Section
      id="virtual-list"
      title="VirtualList"
      note={
        <>
          A long list of which only the rows in sight are in the page, from the entry <Code>@acaprino/sigrid/virtual</Code> (TanStack Virtual). The rows are the toolkit's own <Code>ItemRow</Code>: one is measured as it is drawn, so any density and a finger's 44px hold; with <Code>variable</Code> every row is measured, for rows of different heights. Screen readers still hear how many items the list holds and where each one is. <Code>VirtualConversation</Code> is <Code>Conversation</Code> for a long thread: it opens at the end, follows the newest message while the reader is there, and shows the button back to it when the reader goes up.
        </>
      }
    >
      <Row label="10,000 messages">
        <div data-sample="virtual-list" className="w-full max-w-md">
          <VirtualList aria-label="Messages" count={10_000} className="h-96 rounded-md border border-line p-1">
            {(index) => (
              <ItemRow
                leading={<Avatar name={PEOPLE[index % PEOPLE.length]!} size="sm" />}
                title={PEOPLE[index % PEOPLE.length]}
                description={`${SUBJECTS[(index * 3) % SUBJECTS.length]} (${index + 1})`}
                meta={day.format(new Date(START - (index % 400) * DAY))}
                unread={index % 5 === 0}
                current={index === current}
                onClick={() => setCurrent(index)}
              />
            )}
          </VirtualList>
        </div>
      </Row>
      <Row label="rows of different heights">
        <div data-sample="virtual-list-variable" className="w-full max-w-md">
          <VirtualList aria-label="Notes" count={10_000} estimateSize={64} variable className="h-96 rounded-md border border-line p-1">
            {(index) => (
              <ItemRow key={index} title={`Note ${index + 1}`} description={SUBJECTS.slice(0, 1 + (index % 4)).join('. ')} />
            )}
          </VirtualList>
        </div>
      </Row>
      <Row label="a conversation of 10,000 turns">
        <div data-sample="virtual-conversation" className="flex h-96 w-full max-w-2xl flex-col">
          <VirtualConversation label="A long conversation" count={10_000} rowKey={(index) => `turn-${index}`}>
            {(index) => (
              <Message from={index % 2 === 0 ? 'user' : 'assistant'}>
                {index % 2 === 0 ? `Question ${index / 2 + 1}` : `Answer ${(index - 1) / 2 + 1}. ${SUBJECTS.slice(0, 1 + (index % 5)).join('. ')}.`}
              </Message>
            )}
          </VirtualConversation>
        </div>
      </Row>
    </Section>
  )
}

type Lane = { id: string; name: string; shown: boolean }

const LANES: Lane[] = [
  { id: 'inbox', name: 'Inbox', shown: true },
  { id: 'today', name: 'Today', shown: true },
  { id: 'week', name: 'This week', shown: true },
  { id: 'waiting', name: 'Waiting for', shown: false },
  { id: 'someday', name: 'Someday', shown: true },
]

export function Reorders({ animated }: { animated: boolean }) {
  const [lanes, setLanes] = React.useState(LANES)
  return (
    <Section
      id="reorder"
      title="ReorderList"
      note={
        <>
          A list the user puts in order, from the entry <Code>@acaprino/sigrid/reorder</Code> (dnd-kit). The handle is the only thing that drags, so the rest of the row keeps its own controls. With the keyboard: Space takes a row, the arrows move it, Space puts it down, Escape puts it back, and a screen reader hears each step. The row taken is raised and follows the pointer up and down; the others slide to make room only with animations.
        </>
      }
    >
      <Row label="columns of a board">
        <div data-sample="reorder" className="w-full max-w-sm">
          <ReorderList aria-label="Columns" items={lanes} itemId={(lane) => lane.id} itemName={(lane) => lane.name} onReorder={(next) => setLanes(next)} animated={animated}>
            {(lane) => (
              <>
                <span className="min-w-0 flex-1 truncate">{lane.name}</span>
                <Switch aria-label={`Show ${lane.name}`} checked={lane.shown} onCheckedChange={(shown) => setLanes((now) => now.map((it) => (it.id === lane.id ? { ...it, shown } : it)))} animated={animated} />
              </>
            )}
          </ReorderList>
          <p data-sample="reorder-order" className="mt-3 text-xs text-ink-mute">
            {lanes.map((lane) => lane.name).join(', ')}
          </p>
        </div>
      </Row>
    </Section>
  )
}

export function RichTexts() {
  const [notes, setNotes] = React.useState('<p>Ask <strong>the supplier</strong> about the invoice.</p><ul><li><p>The amount</p></li><li><p>The date it is due</p></li></ul>')
  const [reply, setReply] = React.useState('')
  const [mail, setMail] = React.useState<EmailDraft>({ ...EMPTY_EMAIL, to: ['ada@example.com'], subject: 'The invoice', html: '<p>Hello Ada,</p><p>here is <strong>the invoice</strong> for March.</p>' })
  const [sending, setSending] = React.useState(false)
  const [sent, setSent] = React.useState('')
  return (
    <Section
      id="rich-text"
      title="RichTextField"
      note={
        <>
          A field for text with a little form, from the entry <Code>@acaprino/sigrid/rich-text</Code> (TipTap): bold, italic and underlined words, two kinds of list, a quote, and nothing the row of buttons does not offer. The buttons are the toolkit's own toolbar, with Sigrid's icons; one that is on has the selection tint. The value is HTML, the app's to keep.
        </>
      }
    >
      <Row label="in a field">
        <div data-sample="rich-text" className="w-full max-w-xl">
          <FormField label="Notes" help="Select a phrase and choose Review selection to preview a sentence-case correction.">
            <RichTextField value={notes} onChange={setNotes} suggestReplacement={(text) => {
              const trimmed = text.trim().replace(/\s+/g, ' ')
              return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
            }} />
          </FormField>
        </div>
      </Row>
      <Row label="its value">
        <code data-sample="rich-text-value" className="block w-full max-w-xl font-mono text-xs break-all text-ink-soft">
          {notes}
        </code>
      </Row>
      <Row label="empty, with an error">
        <div className="w-full max-w-xl">
          <FormField label="Reply" error={reply === '' || reply === '<p></p>' ? 'Write a reply before sending.' : undefined} required>
            <RichTextField value={reply} onChange={setReply} />
          </FormField>
        </div>
      </Row>
      <Row label="disabled">
        <div className="w-full max-w-xl">
          <RichTextField aria-label="Sent message" value="<p>Sent on Monday. <em>It cannot be changed.</em></p>" onChange={() => {}} disabled />
        </div>
      </Row>
      <Row label="a message of mail">
        <div data-sample="email-composer" className="flex w-full max-w-xl flex-col gap-2">
          <EmailComposer
            value={mail}
            onChange={setMail}
            sending={sending}
            contacts={['ada@example.com', 'grace@example.com', 'alan@example.com']}
            display={(address) => ({ 'ada@example.com': 'Ada Lovelace', 'grace@example.com': 'Grace Hopper', 'alan@example.com': 'Alan Turing' })[address] ?? address}
            onSend={(draft) => {
              setSending(true)
              setTimeout(() => {
                setSending(false)
                setSent(`Sent to ${[...draft.to, ...draft.cc, ...draft.bcc].join(', ')}`)
                setMail(EMPTY_EMAIL)
              }, 1200)
            }}
            onDiscard={() => setMail(EMPTY_EMAIL)}
            tools={
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Attach a file">
                <Icon name="attach" />
              </Button>
            }
          />
          <p className="text-xs text-ink-mute">{sent || 'EmailComposer, from the same entry: the app holds the draft and sends it.'}</p>
        </div>
      </Row>
    </Section>
  )
}

const PLAN: GraphNode[] = [
  { id: 'launch', label: 'Launch the new site', detail: 'Due 12 December', icon: 'now' },
  { id: 'content', label: 'Content', detail: '3 of 5 done', color: '#297abc' },
  { id: 'design', label: 'Design', detail: '2 of 4 done', color: '#a35fd0' },
  { id: 'build', label: 'Build', detail: 'Waits for design', color: '#2f9e6e' },
  { id: 'copy', label: 'Write the home page' },
  { id: 'photos', label: 'Choose the photos' },
  { id: 'legal', label: 'Check the legal notes', detail: 'Marco' },
  { id: 'tokens', label: 'Colours and type' },
  { id: 'screens', label: 'Draw the five screens' },
  { id: 'review', label: 'Review with the client', detail: 'Thursday' },
  { id: 'pages', label: 'Build the pages' },
  { id: 'forms', label: 'Contact form' },
  { id: 'host', label: 'Hosting and domain' },
  { id: 'test', label: 'Test on phones' },
]
const JOINS: GraphEdge[] = [
  { from: 'launch', to: 'content' }, { from: 'launch', to: 'design' }, { from: 'launch', to: 'build' },
  { from: 'content', to: 'copy' }, { from: 'content', to: 'photos' }, { from: 'content', to: 'legal' },
  { from: 'design', to: 'tokens' }, { from: 'design', to: 'screens' }, { from: 'design', to: 'review' },
  { from: 'build', to: 'pages' }, { from: 'build', to: 'forms' }, { from: 'build', to: 'host' }, { from: 'build', to: 'test' },
  // A thing that hangs from two: the pages wait for the screens too.
  { from: 'screens', to: 'pages' },
]

/** The plan with lines that do not hang (one comes first, one needs another, two never go together) and a path through it. */
const LINKS: GraphEdge[] = [
  ...JOINS,
  { from: 'tokens', to: 'screens', kind: 'link', label: 'comes first' },
  { from: 'copy', to: 'pages', kind: 'link', style: 'dashed', tone: 'warning', label: 'needs the final text' },
  { from: 'review', to: 'host', kind: 'link', style: 'dotted', tone: 'destructive', directed: false, label: 'not the same week' },
]
const PATH = new Map<string, readonly number[]>([['tokens', [1]], ['screens', [2]], ['pages', [3]], ['test', [4]]])
/** How many of the plan's lines have this dash and this tone. */
const linesLike = (style: GraphEdge['style'], tone: GraphEdge['tone']) => LINKS.filter((edge) => (edge.style ?? 'solid') === style && (edge.tone ?? 'default') === tone).length
/** The key of the plan's lines, under it: each kind it draws, its word and how many there are. */
const KEY: GraphLegendEntry[] = [
  { label: 'Hangs from, or comes first', count: linesLike('solid', 'default') },
  { label: 'Needs the final text', style: 'dashed', tone: 'warning', count: linesLike('dashed', 'warning') },
  { label: 'Not the same week', style: 'dotted', tone: 'destructive', count: linesLike('dotted', 'destructive') },
  { label: 'A step of the path', tone: 'accent' },
]

/** 37 things in 15 groups, every group closed, as a large graph starts: a few lines across groups, and a path of two steps. */
const GROUPS: GraphNode[] = []
const GROUP_JOINS: GraphEdge[] = []
for (let g = 1; g <= 15; g++) {
  const count = g <= 7 ? 3 : 2
  GROUPS.push({ id: `group-${g}`, label: `Group ${g}`, detail: `${count} things`, icon: 'structure' })
  for (let i = 1; i <= count; i++) {
    GROUPS.push({ id: `thing-${g}-${i}`, label: `Thing ${g}.${i}` })
    GROUP_JOINS.push({ from: `group-${g}`, to: `thing-${g}-${i}` })
  }
}
GROUP_JOINS.push(
  { from: 'thing-9-1', to: 'thing-12-2', kind: 'link', label: 'comes first' },
  { from: 'thing-2-1', to: 'thing-12-2', kind: 'link', style: 'dashed', tone: 'warning', label: 'needs it' },
  { from: 'thing-12-2', to: 'thing-14-1', kind: 'link', style: 'dotted', tone: 'destructive', directed: false, label: 'never together' },
)
const GROUP_PATH = new Map<string, readonly number[]>([['thing-9-1', [1]], ['thing-12-2', [2]]])
const CLOSED_GROUPS = GROUPS.filter((node) => node.detail).map((node) => node.id)

/** A wide graph, the same at every load, to see what a thousand things cost. */
const WIDE: GraphNode[] = Array.from({ length: 1000 }, (_, i) => ({ id: `n${i}`, label: `Item ${i + 1}` }))
const WIDE_JOINS: GraphEdge[] = WIDE.slice(1).map((node, i) => ({ from: `n${Math.floor(i / 4)}`, to: node.id }))

/**
 * The calls between the parts of a service: relations, not «hangs from», with a ring (the queue and the worker call
 * each other). The orders and the store hold parts of their own, so the app opens them: they name the action.
 */
// A team and the messages between its agents: each message a line with a name of its own, so the app is told which.
const TEAM: GraphNode[] = [
  { id: 'lead', label: 'Lead' },
  { id: 'coder', label: 'Coder' },
  { id: 'reviewer', label: 'Reviewer' },
  { id: 'tester', label: 'Tester' },
]
const MESSAGES: GraphEdge[] = [
  { id: 'brief', from: 'lead', to: 'coder', kind: 'link', label: 'Build the login' },
  { id: 'review', from: 'coder', to: 'reviewer', kind: 'link', label: 'Review this' },
  { id: 'notes', from: 'reviewer', to: 'coder', kind: 'link', label: 'Two notes', style: 'dashed' },
  { id: 'check', from: 'coder', to: 'tester', kind: 'link', label: 'Try it' },
]
const CALLS: GraphNode[] = [
  { id: 'gateway', label: 'Gateway', detail: 'Takes the requests' },
  { id: 'auth', label: 'Sign-in' },
  { id: 'orders', label: 'Orders', detail: '12 functions', openLabel: 'Open Orders' },
  { id: 'billing', label: 'Billing' },
  { id: 'queue', label: 'Queue' },
  { id: 'worker', label: 'Worker' },
  { id: 'store', label: 'Store', detail: 'Database', openLabel: 'Open Store' },
]
const CALL_LINES: GraphEdge[] = [
  { from: 'gateway', to: 'auth' }, { from: 'gateway', to: 'orders' }, { from: 'orders', to: 'billing' }, { from: 'orders', to: 'queue' },
  { from: 'queue', to: 'worker' }, { from: 'worker', to: 'queue' }, { from: 'worker', to: 'store' }, { from: 'billing', to: 'store' }, { from: 'auth', to: 'store' },
]

/**
 * A flow that runs: the steps of a release, each with its state. The lint failed and can be run again, the review waits
 * for a person, and the deploy starts when the review is approved.
 */
const FLOW: GraphNode[] = [
  { id: 'fetch', label: 'Fetch the sources', icon: 'branch' },
  { id: 'build', label: 'Build', icon: 'package' },
  { id: 'test', label: 'Test', detail: '412 passed', icon: 'tasks' },
  { id: 'lint', label: 'Lint', detail: '3 findings', icon: 'code' },
  { id: 'review', label: 'Review', detail: 'Ana Ruiz', icon: 'contacts' },
  { id: 'deploy', label: 'Deploy', icon: 'upload' },
  { id: 'notify', label: 'Tell the team', icon: 'send' },
]
const FLOW_LINES: GraphEdge[] = [
  { from: 'fetch', to: 'build' }, { from: 'build', to: 'test' }, { from: 'build', to: 'lint' }, { from: 'test', to: 'review' },
  { from: 'lint', to: 'review' }, { from: 'review', to: 'deploy' }, { from: 'deploy', to: 'notify' },
]
type FlowStates = Readonly<Record<string, GraphState | undefined>>
const FLOW_START: FlowStates = { fetch: 'done', build: 'done', test: 'done', lint: 'failed', review: 'waiting' }
/** What the person can do to a step in each state: the name of its button, its icon, and the states after it. */
function flowAction(id: string, states: FlowStates): { label: string; icon: GraphNode['icon']; next: FlowStates } | undefined {
  if (id === 'lint' && states.lint === 'failed') return { label: 'Run Lint again', icon: 'refresh', next: { ...states, lint: 'done' } }
  if (id === 'review' && states.review === 'waiting') return { label: 'Approve the review', icon: 'thumbUp', next: { ...states, review: 'done', deploy: 'running' } }
  if (id === 'deploy' && states.deploy === 'running') return { label: 'Stop the deploy', icon: 'stop', next: { ...states, review: 'waiting', deploy: undefined } }
  return undefined
}

/**
 * Paths to choose from: the ways a request for help can go. The app marks the lines of the chosen way (`path` of an
 * edge) and quiets the steps off it; with motion on, a light runs down the lines that become the path's.
 */
const WAYS: GraphNode[] = [
  { id: 'intake', label: 'Request', icon: 'inbox' },
  { id: 'triage', label: 'Triage', icon: 'split' },
  { id: 'docs', label: 'Answer from the docs', icon: 'search' },
  { id: 'person', label: 'Hand to a person', icon: 'contacts' },
  { id: 'refund', label: 'Refund', icon: 'undo' },
  { id: 'finance', label: 'Tell finance', icon: 'send' },
  { id: 'close', label: 'Close', icon: 'archive' },
]
const WAY_LINES: GraphEdge[] = [
  { from: 'intake', to: 'triage' }, { from: 'triage', to: 'docs' }, { from: 'triage', to: 'person' }, { from: 'triage', to: 'refund' },
  { from: 'docs', to: 'close' }, { from: 'person', to: 'close' }, { from: 'refund', to: 'finance' }, { from: 'finance', to: 'close' },
]
const ROUTES = {
  docs: { label: 'From the docs', steps: ['intake', 'triage', 'docs', 'close'] },
  person: { label: 'To a person', steps: ['intake', 'triage', 'person', 'close'] },
  refund: { label: 'Refunded', steps: ['intake', 'triage', 'refund', 'finance', 'close'] },
} as const
type RouteId = keyof typeof ROUTES
const isRoute = (value: string): value is RouteId => value in ROUTES

/**
 * The parts of a shop's system, each with the icon of what it is: a thing of the web is a `globe`. Three of them are
 * outside it, which the word says (`external: true`), never an icon; the icon `external` is for the press that leaves
 * the app (the button over the canvas).
 */
const PARTS: GraphNode[] = [
  { id: 'web', label: 'Browsers', icon: 'globe', external: true },
  { id: 'phone', label: 'Phone app', icon: 'device' },
  { id: 'gate', label: 'Gateway', icon: 'gateway' },
  { id: 'sign-in', label: 'Sign-in', icon: 'key' },
  { id: 'orders', label: 'Orders', icon: 'layers', hiddenCount: 12 },
  { id: 'charge', label: 'charge()', detail: 'src/charge.ts', icon: 'code' },
  { id: 'client', label: 'Bank client', icon: 'package' },
  { id: 'next', label: 'Next release', icon: 'branch' },
  { id: 'sample', label: 'Suggestions', detail: 'What is bought together', icon: 'graph', external: true },
  { id: 'bank', label: 'Bank', icon: 'globe', external: true },
]
const PART_LINES: GraphEdge[] = [
  { from: 'web', to: 'gate' }, { from: 'phone', to: 'gate' }, { from: 'gate', to: 'sign-in' }, { from: 'gate', to: 'orders' }, { from: 'orders', to: 'charge' },
  { from: 'charge', to: 'client' }, { from: 'client', to: 'bank' }, { from: 'orders', to: 'sample' },
  { from: 'next', to: 'client', kind: 'link', style: 'dashed', label: 'changes' },
]
const INSIDE = PARTS.filter((part) => !part.external)

/**
 * A service whose parts are groups the person opens in place: the orders hold three functions and the store two
 * tables. The canvas lays them out (the app gives no places); an app with a layout engine of its own gives the places
 * of what a group holds from the group's corner.
 */
const HELD: Record<string, GraphNode[]> = {
  orders: [
    { id: 'cart', label: 'cart()', icon: 'code' },
    { id: 'price', label: 'price()', icon: 'code' },
    { id: 'pay', label: 'pay()', icon: 'code' },
  ],
  store: [
    { id: 'rows', label: 'Orders table', icon: 'layers' },
    { id: 'log', label: 'Ledger', icon: 'layers' },
  ],
}
const SERVICE: GraphNode[] = [
  { id: 'gate', label: 'Gateway', icon: 'gateway' },
  { id: 'orders', label: 'Orders', detail: 'Module', icon: 'package' },
  { id: 'store', label: 'Store', detail: 'Database', icon: 'layers' },
  { id: 'bank', label: 'Bank', icon: 'globe', external: true },
]
const SERVICE_LINES: GraphEdge[] = [
  { from: 'gate', to: 'orders' }, { from: 'orders', to: 'store' }, { from: 'orders', to: 'bank' },
]
const HELD_LINES: GraphEdge[] = [
  { from: 'gate', to: 'cart' }, { from: 'cart', to: 'price' }, { from: 'price', to: 'pay' }, { from: 'pay', to: 'bank' }, { from: 'pay', to: 'rows' }, { from: 'rows', to: 'log' },
]
const INSIDE_LINES = PART_LINES.filter((line) => INSIDE.some((part) => part.id === line.from) && INSIDE.some((part) => part.id === line.to))

export function Graphs() {
  const [graph, setGraph] = React.useState({ nodes: PLAN, edges: JOINS })
  const [selected, setSelected] = React.useState<string | null>('design')
  const [picked, setPicked] = React.useState<string | null>(null)
  const [numbered, setNumbered] = React.useState(true)
  const groups = React.useRef<GraphCanvasHandle>(null)
  const [area, setArea] = React.useState<string | null>(null)
  const [call, setCall] = React.useState<string | null>(null)
  const [opened, setOpened] = React.useState<string | null>(null)
  const [short, setShort] = React.useState(false)
  const [outside, setOutside] = React.useState(true)
  const lines = outside ? PART_LINES : INSIDE_LINES
  const chosen = graph.nodes.find((node) => node.id === selected)
  const [openGroups, setOpenGroups] = React.useState<readonly string[]>(['orders'])
  const [step, setStep] = React.useState<string | null>(null)
  const [states, setStates] = React.useState<FlowStates>(FLOW_START)
  const [route, setRoute] = React.useState<RouteId>('docs')
  // The chosen way: its lines are the path's, the steps off it are quiet.
  const way = React.useMemo(() => {
    const steps: readonly string[] = ROUTES[route].steps
    return {
      nodes: WAYS.map((node): GraphNode => ({ ...node, dimmed: !steps.includes(node.id) })),
      edges: WAY_LINES.map((line): GraphEdge => ({ ...line, path: steps.indexOf(line.to) === steps.indexOf(line.from) + 1 && steps.includes(line.from) })),
    }
  }, [route])
  // The flow as it is now: each step with its state and its action, and the lines the run took as the path.
  const flow = React.useMemo(() => {
    const nodes = FLOW.map((node): GraphNode => {
      const action = flowAction(node.id, states)
      // A step the run has not reached is quiet, as the lines to it are.
      return { ...node, state: states[node.id], dimmed: states[node.id] === undefined, actionLabel: action?.label, actionIcon: action?.icon }
    })
    return { nodes, edges: FLOW_LINES.map((line): GraphEdge => ({ ...line, path: states[line.from] === 'done' && states[line.to] !== undefined })) }
  }, [states])
  const [moves, setMoves] = React.useState(true)
  const [part, setPart] = React.useState<string | null>(null)
  // The groups as they are now: open, a frame with its things in it; closed, a thing that says how many it holds.
  const service = React.useMemo(() => {
    const nodes = SERVICE.flatMap((node): GraphNode[] => {
      const held = HELD[node.id]
      if (!held) return [node]
      const open = openGroups.includes(node.id)
      return [{ ...node, open, hiddenCount: open ? undefined : held.length }, ...(open ? held.map((it) => ({ ...it, group: node.id })) : [])]
    })
    const there = new Set(nodes.map((node) => node.id))
    return { nodes, edges: [...SERVICE_LINES, ...HELD_LINES].filter((line) => there.has(line.from) && there.has(line.to)) }
  }, [openGroups])
  const openedPart = CALLS.find((node) => node.id === opened)
  // One choice at a time: the canvas asks to give up the agent when a message is chosen, and the message when an agent is.
  const [agent, setAgent] = React.useState<string | null>(null)
  const [message, setMessage] = React.useState<string | null>('brief')
  const saidMessage = MESSAGES.find((line) => line.id === message)
  return (
    <Section
      id="graph"
      title="GraphCanvas"
      collapsible
      note={
        <>
          A canvas for a graph of things and what joins them, from the entry <Code>@acaprino/sigrid/graph</Code> (React Flow for the canvas, dagre for the places), with its stylesheet <Code>@acaprino/sigrid/graph.css</Code>. The graph lays itself out in ranks. A thing is a raised surface; the chosen one has the selection tint, what is joined to it stays and the rest is dimmed. A thing with others hanging from it opens and closes, and closed it says how many it hides. The keyboard is the one of a tree: Down and Up, Right to open or go in, Left to close or go back, Enter to choose. With <Code>editable</Code> the plus hangs a new thing, a drag between two handles joins them, Delete takes one away. With <Code>model="graph"</Code> the lines are relations: nothing closes, the arrows follow the lines, and a double press or the → of a thing the app opens (one with an <Code>openLabel</Code>) asks the app to open it (<Code>onOpen</Code>). In both, +, − and 0 zoom in, out and fit. A line of kind <Code>link</Code> joins two things without hanging: it has its words, its dash (<Code>dashed</Code>, <Code>dotted</Code>), its tone and an arrowhead unless it goes both ways, and screen readers hear it in the description of its two things. With <Code>steps</Code> the app numbers a path: its things have the selection tint and their numbers, the lines between them take the accent, the rest is dimmed and what hides them opens. A flow that runs is the same canvas: a thing says where it is with its <Code>state</Code> (running, waiting for the person, failed, done), by a mark and by its word, never by colour alone; in the graph mode a thing with an <Code>actionLabel</Code> has its own button (<Code>onAction</Code>); what waits for the person and what failed are counted at the head of the canvas; and with motion on a light runs once down the lines that become the path's, never in a loop. The view is fitted at the first paint and at every change of size (with a <Code>layoutKey</Code>, a view the user moved stays), never smaller than a name can be read (<Code>minFitZoom</Code>): a large graph starts at its top left, and the edges fall between things wherever the layout leaves a gap. The app moves it through a <Code>ref</Code>: <Code>focus</Code>, <Code>fit</Code>, <Code>zoomTo</Code>. Under a graph, <Code>GraphLegend</Code> is the key of its lines: each kind, its word and how many there are, each sample drawn by the same definitions as the lines. The box is 384px tall; with <Code>fill</Code> it is as tall as the region that holds it, or in a <Code>Column fill</Code> as what the other parts leave, and gives way with it, never under 224px (232px with a finger), where the field and the small map are both whole: in a shorter region the region scrolls, and the canvas never covers what follows it.
        </>
      }
    >
      <Row label="explore and draw">
        <div data-sample="graph" className="flex w-full max-w-4xl flex-col gap-3">
          <GraphCanvas aria-label="Plan of the launch" nodes={graph.nodes} edges={graph.edges} selected={selected} onSelect={setSelected} defaultCollapsed={['content']} search minimap editable onChange={(next) => setGraph({ nodes: [...next.nodes], edges: [...next.edges] })} className="h-112" />
          {chosen ? (
            <FormField label="Name of the chosen thing" help="The details of what is chosen are the app's to show: here, a field that renames it.">
              <Input value={chosen.label} onChange={(event) => setGraph((now) => ({ ...now, nodes: now.nodes.map((node) => (node.id === chosen.id ? { ...node, label: event.target.value } : node)) }))} autoComplete="off" />
            </FormField>
          ) : (
            <p className="text-xs text-ink-mute">Nothing is chosen. Press a thing, or Tab into the canvas and press Enter.</p>
          )}
        </div>
      </Row>
      <Row label="downwards, read only">
        <div data-sample="graph-down" className="w-full max-w-4xl">
          <GraphCanvas aria-label="Plan, from the head" nodes={PLAN} edges={JOINS} direction="down" defaultCollapsed={['content', 'build']} className="h-80" />
        </div>
      </Row>
      <Row label="a path, lines that do not hang, and their key">
        <div data-sample="graph-path" className="flex w-full max-w-4xl flex-col gap-3">
          <GraphCanvas aria-label="Plan, with its path" nodes={PLAN} edges={LINKS} steps={PATH} className="h-112" />
          <GraphLegend aria-label="Kinds of line" entries={KEY} />
        </div>
      </Row>
      <Row label="37 things in 15 groups">
        <div data-sample="graph-groups" className="flex w-full max-w-4xl flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Switch checked={numbered} onCheckedChange={setNumbered}>
              Number a path
            </Switch>
            <Button variant="outline" size="sm" disabled={!numbered} onClick={() => groups.current?.focus([...GROUP_PATH.keys()])}>
              Bring the path into view
            </Button>
            <Button variant="ghost" size="sm" onClick={() => groups.current?.fit()}>
              Fit the view
            </Button>
          </div>
          <GraphCanvas ref={groups} aria-label="Groups" nodes={GROUPS} edges={GROUP_JOINS} steps={numbered ? GROUP_PATH : undefined} defaultCollapsed={CLOSED_GROUPS} search minimap className="h-112" />
        </div>
      </Row>
      <Row label="a graph: nothing closes">
        <div data-sample="graph-model" className="flex w-full max-w-4xl flex-col gap-3">
          <GraphCanvas aria-label="Calls of the service" model="graph" nodes={CALLS} edges={CALL_LINES} selected={call} onSelect={setCall} onOpen={setOpened} search className="h-80" />
          <p className="text-xs text-ink-mute">{openedPart ? `The app opens «${openedPart.label}» as it likes: here it only says which.` : 'Nothing is opened. Press Orders or Store twice, or its →.'}</p>
        </div>
      </Row>
      <Row label="an architecture read at a glance: kinds in colour, areas, coloured lines, a flow that runs, a card on the chosen thing">
        <div data-sample="graph-architecture" className="flex w-full max-w-6xl flex-col gap-3">
          <GraphCanvas aria-label="Runtime architecture" model="graph" colored layoutKey="architecture" nodes={ARCHITECTURE} edges={ARCHITECTURE_LINES} selected={area} onSelect={setArea} details={(id) => <ArchitectureDetails id={id} />} search className="h-160" />
          <GraphLegend aria-label="Kinds of thing and of line" entries={ARCHITECTURE_KEY} />
        </div>
      </Row>
      <Row label="a flow that runs: states, actions, the path it took">
        <div data-sample="graph-flow" className="flex w-full max-w-4xl flex-col gap-3">
          <GraphCanvas
            aria-label="Release"
            model="graph"
            nodes={flow.nodes}
            edges={flow.edges}
            selected={step}
            onSelect={setStep}
            onAction={(id) => setStates((now) => flowAction(id, now)?.next ?? now)}
            search
            className="h-80"
          />
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setStates(FLOW_START)}>
              Start over
            </Button>
          </div>
          <p className="text-xs text-ink-mute">
            A step says where it is with its <Code>state</Code>: done, failed, waiting for the person, or running, which also has the tint of the theme's second colour. What waits for the person and what failed are counted under the field, each count a button that goes to the next one. The button on a step is its own action (<Code>actionLabel</Code>, <Code>onAction</Code>): run the lint again, approve the review, stop the deploy. The lines the run took are the path (<Code>path</Code> of an edge), and here the app quiets the steps not reached (<Code>dimmed</Code>). With motion on, a light runs once along a line when it becomes the path's.
          </p>
        </div>
      </Row>
      <Row label="paths to choose from: a light runs down the chosen one">
        <div data-sample="graph-ways" className="flex w-full max-w-4xl flex-col gap-3">
          <ToggleGroup aria-label="How the request went" value={route} onValueChange={(value) => isRoute(value) && setRoute(value)}>
            {Object.entries(ROUTES).map(([id, it]) => (
              <ToggleGroupItem key={id} value={id}>
                {it.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <GraphCanvas aria-label="Ways of a request" model="graph" nodes={way.nodes} edges={way.edges} className="h-80" />
          <p className="text-xs text-ink-mute">
            Choose a route to see its new edges light up in order. Change Graph navigation and paths in Motion settings to try the same action at a different speed or with the light switched off.
          </p>
        </div>
      </Row>
      <Row label="lines the person chooses">
        <div data-sample="graph-lines-chosen" className="flex w-full max-w-4xl flex-col gap-3">
          <GraphCanvas aria-label="Messages of the team" model="graph" nodes={TEAM} edges={MESSAGES} selected={agent} onSelect={setAgent} selectedEdge={message} onSelectEdge={setMessage} className="h-80" />
          <p className="text-xs text-ink-mute">
            {saidMessage ? `Chosen: «${saidMessage.label}». The app shows it where it likes (its inspector).` : 'No message is chosen. Press a line or its words; or Tab to the lines, the arrows from one to the next, Enter to choose, Escape to give it up.'}
          </p>
        </div>
      </Row>
      <Row label="groups opened in place, things that move, motion">
        <div data-sample="graph-in-place" className="flex w-full max-w-4xl flex-col gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <Switch checked={moves} onCheckedChange={setMoves}>
              The things move
            </Switch>
          </div>
          <GraphCanvas
            aria-label="Parts of the service"
            model="graph"
            nodes={service.nodes}
            edges={service.edges}
            selected={part}
            onSelect={setPart}
            onToggle={(id) => setOpenGroups((now) => (now.includes(id) ? now.filter((it) => it !== id) : [...now, id]))}
            movable={moves}
            className="h-112"
          />
          <p className="text-xs text-ink-mute">Open or close Orders and Store with their arrow: the rest stays in sight. Drag a thing, or press Alt and an arrow on it; «Reset the layout» is among the view's buttons while something was moved.</p>
        </div>
      </Row>
      <Row label="as tall as its region">
        <div data-sample="graph-fill" className="flex w-full max-w-4xl flex-col gap-3">
          <Switch checked={short} onCheckedChange={setShort}>
            A shorter region
          </Switch>
          {/* The region is the gallery's box; what is in it is written as an app writes it. */}
          <div className={`overflow-y-auto rounded-lg border border-line ${short ? 'h-72' : 'h-128'}`}>
            <Column fill pad="md">
              <Split>
                <Switch checked={outside} onCheckedChange={setOutside}>
                  Show what is outside
                </Switch>
                <Button variant="ghost" size="sm" onClick={() => window.open('https://example.com/', '_blank', 'noopener')}>
                  <Icon name="external" />
                  Page of the bank
                </Button>
              </Split>
              <GraphCanvas aria-label="Parts of the shop" model="graph" nodes={outside ? PARTS : INSIDE} edges={lines} search minimap fill />
              <GraphLegend
                aria-label="Kinds of line of the shop"
                entries={[
                  { label: 'Calls', count: lines.filter((line) => line.style === undefined).length },
                  { label: 'Changes', style: 'dashed', count: lines.filter((line) => line.style === 'dashed').length },
                ]}
              />
            </Column>
          </div>
        </div>
      </Row>
      <Row label="1,000 things">
        <div data-sample="graph-wide" className="w-full max-w-4xl">
          <GraphCanvas aria-label="A thousand items" nodes={WIDE} edges={WIDE_JOINS} selected={picked} onSelect={setPicked} search minimap className="h-96" />
        </div>
      </Row>
    </Section>
  )
}
