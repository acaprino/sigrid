// Isolated bench for `DataTable`, `DataTableColumnsMenu` (@acaprino/sigrid/table) and primitive `Table`
// (@acaprino/sigrid/primitives): default auto layout, `nextSort` ascending/descending/none with FLIP `animated`
// toggle, fixed `columnWidths` + trailing filler, `resizable` handles (keyboard, wide grow > 640px, double-click
// release, `resizable: false`, pointer drag & `pointercancel` rollback), `hiddenColumns` + `isGroupRow` colspan +
// live `DataTableColumnsMenu`, `pinFirst` + row selection, and standalone primitive `Table` scrolling.
import * as React from 'react'
import {
  Badge,
  Button,
  Cluster,
  Column,
  Heading,
  Separator,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from '../../src/primitives'
import {
  DataTable,
  DataTableColumnsMenu,
  type ColumnWidths,
  type DataColumn,
  type DataSelection,
  type DataSort,
} from '../../src/table'

type FileEntry = {
  readonly id: string
  readonly name: string
  readonly kind: string
  readonly size: number
}

type GroupedFileEntry = FileEntry & {
  readonly group: boolean
}

type PinnedFileEntry = FileEntry & {
  readonly owner: string
  readonly notes: string
}

const BASE_FILES: readonly FileEntry[] = [
  { id: 'a', name: 'Report', kind: 'PDF', size: 12 },
  { id: 'b', name: 'Survey', kind: 'Sheet', size: 40 },
]

const SORT_FILES: readonly FileEntry[] = [
  { id: 'a', name: 'Report', kind: 'PDF', size: 12 },
  { id: 'b', name: 'Survey', kind: 'Sheet', size: 40 },
  { id: 'c', name: 'Budget', kind: 'Doc', size: 24 },
]

const BASE_COLUMNS: readonly DataColumn<FileEntry>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: (file) => file.name,
    sortValue: (file) => file.name,
    grow: true,
    minWidth: 160,
    hideable: false,
  },
  { id: 'kind', header: 'Kind', cell: (file) => file.kind },
  { id: 'size', header: 'Size', cell: (file) => file.size, align: 'end' },
]

function PinFile({ name }: { name: string }) {
  const [pinned, setPinned] = React.useState(false)
  return <Button variant="ghost" size="sm" aria-label={'Pin ' + name} aria-pressed={pinned} onClick={() => setPinned(!pinned)}>Pin</Button>
}

const PIN_ACTIONS: readonly DataColumn<FileEntry>[] = [
  { ...BASE_COLUMNS[0]!, minWidth: 100 },
  { id: 'actions', header: 'Actions', contextualActions: true, cell: file => <PinFile name={file.name} /> },
]

const FIXED_WIDTHS: ColumnWidths = { name: 300, kind: 100, size: 80 }
const PRESET_RESIZE_WIDTHS: ColumnWidths = { kind: 100, size: 70 }

const GROUP_COLUMNS: readonly DataColumn<GroupedFileEntry>[] = [
  { id: 'name', header: 'Name', cell: (file) => file.name, grow: true, minWidth: 160, hideable: false },
  { id: 'kind', header: 'Kind', cell: (file) => file.kind },
  { id: 'size', header: 'Size', cell: (file) => file.size, align: 'end' },
]

const GROUPED_FILES: readonly GroupedFileEntry[] = [
  { id: 'a', name: 'Documents', kind: 'Group', size: 52, group: true },
  { id: 'b', name: 'Survey', kind: 'Sheet', size: 40, group: false },
  { id: 'c', name: 'Report', kind: 'PDF', size: 12, group: false },
]

const PINNED_COLUMNS: readonly DataColumn<PinnedFileEntry>[] = [
  BASE_COLUMNS[0]!,
  { id: 'kind', header: 'Kind', cell: (file) => file.kind },
  { id: 'owner', header: 'Owner', cell: (file) => file.owner },
  { id: 'size', header: 'Size', cell: (file) => file.size, align: 'end' },
  { id: 'notes', header: 'Notes', cell: (file) => file.notes },
]

const PINNED_WIDTHS: ColumnWidths = { name: 160, kind: 120, owner: 160, size: 100, notes: 220 }

const PINNED_FILES: readonly PinnedFileEntry[] = [
  { id: 'a', name: 'Report', kind: 'PDF', owner: 'Marco Rossi', size: 12, notes: 'Quarterly board summary' },
  { id: 'b', name: 'Survey', kind: 'Sheet', owner: 'Giulia Bianchi', size: 40, notes: 'Field responses compiled' },
  { id: 'c', name: 'Budget', kind: 'Doc', owner: 'Luca Ferrari', size: 24, notes: 'Annual forecast revision' },
]

const LONG_FILES = [...PINNED_FILES, ...Array.from({ length: 100 }, (_, i) => ({
  ...PINNED_FILES[0]!, id: 'file-' + i, name: 'File ' + i,
}))]

const PLANS = [
  { id: 'solo', plan: 'Solo', region: 'Europe West', status: 'Active', seats: '1', storage: '10 GB', monthly: '€ 0', current: false },
  { id: 'team', plan: 'Team', region: 'North America', status: 'Active', seats: '12', storage: '250 GB', monthly: '€ 96', current: true },
  { id: 'enterprise', plan: 'Enterprise', region: 'Asia Pacific', status: 'Ended', seats: '40', storage: '2,000 GB', monthly: '€ 280', current: false },
] as const

export default function DataTableBench() {
  // 1. Default layout & sorting (`nextSort` + FLIP `animated` on/off)
  const [sort, setSort] = React.useState<DataSort>(null)
  const [animatedSort, setAnimatedSort] = React.useState(true)

  // 3. Resizable columns state
  const [resizeWidths, setResizeWidths] = React.useState<ColumnWidths>({})
  const [widthChangeCount, setWidthChangeCount] = React.useState(0)
  const [lockKindResize, setLockKindResize] = React.useState(false)

  // 4. Column visibility (`DataTableColumnsMenu`) & `isGroupRow`
  const [hiddenColumns, setHiddenColumns] = React.useState<string[]>(['size'])

  // 5. `pinFirst` & row selection
  const [selectedIds, setSelectedIds] = React.useState<ReadonlySet<string>>(() => new Set())
  const [lockBudget, setLockBudget] = React.useState(false)
  const [long, setLong] = React.useState(false)
  const [ranges, setRanges] = React.useState(0)
  const [sheet, setSheet] = React.useState(false)
  const files = long ? LONG_FILES : PINNED_FILES

  const resizableColumns = React.useMemo<readonly DataColumn<FileEntry>[]>(
    () => [
      BASE_COLUMNS[0]!,
      lockKindResize ? { ...BASE_COLUMNS[1]!, resizable: false } : BASE_COLUMNS[1]!,
      BASE_COLUMNS[2]!,
    ],
    [lockKindResize],
  )

  const handleResizeWidthsChange = React.useCallback((next: ColumnWidths) => {
    setResizeWidths(next)
    setWidthChangeCount((n) => n + 1)
  }, [])

  const selection = React.useMemo<DataSelection<PinnedFileEntry>>(() => {
    const selectable = files.filter((file) => file.id !== 'file-0' && !(lockBudget && file.id === 'c'))
    const allSelected = selectable.every((file) => selectedIds.has(file.id))
    const someSelected = selectable.some((file) => selectedIds.has(file.id))
    const change = (entries: readonly PinnedFileEntry[], checked: boolean) =>
      setSelectedIds((prev) => {
        const next = new Set(prev)
        for (const file of entries) checked ? next.add(file.id) : next.delete(file.id)
        return next
      })
    return {
      isSelected: (file) => file.id === 'file-0' ? null : selectedIds.has(file.id),
      onSelectedChange: (file, checked) => change([file], checked),
      onRangeChange: (entries, checked) => {
        setRanges((n) => n + 1)
        change(entries, checked)
      },
      selectAll: allSelected ? true : someSelected ? 'mixed' : false,
      onSelectAll: (checked) => change(selectable, checked),
      label: (file) => `Select ${file.name}`,
      isDisabled: (file) => lockBudget && file.id === 'c',
    }
  }, [selectedIds, lockBudget, files])

  const sortSummary = sort ? `${sort.column}:${sort.descending ? 'desc' : 'asc'}` : 'none'
  const widthsEntries = Object.entries(resizeWidths)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
  const widthsSummary = widthsEntries.length > 0 ? widthsEntries.join(' ') : 'auto'
  const hiddenSummary = hiddenColumns.length > 0 ? [...hiddenColumns].sort().join(' ') : 'none'
  const selectedSummary =
    selectedIds.size > 0
      ? PINNED_FILES.filter((file) => selectedIds.has(file.id))
          .map((file) => file.id)
          .join(' ')
      : 'none'

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Data table bench</Heading>
        <Text variant="muted" data-testid="data-table-telemetry">
          {`sort:${sortSummary} anim:${String(animatedSort)} widths:${widthsSummary} widthChanges:${widthChangeCount} locked:${String(lockKindResize)} hidden:${hiddenSummary} selected:${selectedSummary}`}
        </Text>
      </Column>

      {/* 1. Default auto-layout DataTable (no colgroup, no handles) + sorting (`nextSort` + FLIP animated toggle) */}
      <Column as="section" gap="md" data-testid="default-sort-section">
        <Heading level={2}>Default layout and sorting</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={animatedSort}
            onClick={() => setAnimatedSort((v) => !v)}
          >
            Animated sort
          </Button>
        </Cluster>
        <DataTable
          aria-label="Default files"
          columns={BASE_COLUMNS}
          rows={SORT_FILES}
          rowId={(file) => file.id}
          sort={sort}
          onSortChange={setSort}
          animated={animatedSort}
        />
        <Heading level={3}>Quick access</Heading>
        <DataTable aria-label="Quick access" columns={PIN_ACTIONS} rows={BASE_FILES} rowId={file => file.id} />
      </Column>

      <Separator decorative />

      {/* 2. Fixed `columnWidths` (`{ name: 300, kind: 100, size: 80 }`): `table-fixed`, `<col>` px widths & filler cells */}
      <Column as="section" gap="md" data-testid="fixed-widths-section">
        <Heading level={2}>Fixed column widths</Heading>
        <DataTable
          aria-label="Fixed width files"
          columns={BASE_COLUMNS}
          rows={BASE_FILES}
          rowId={(file) => file.id}
          columnWidths={FIXED_WIDTHS}
        />
      </Column>

      <Separator decorative />

      {/* 3. Resizable DataTable: clean columnheader names, keyboard arrows/Home, wide grow, double-click release, drag & cancel */}
      <Column as="section" gap="md" data-testid="resizable-section">
        <Heading level={2}>Resizable columns</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResizeWidths(PRESET_RESIZE_WIDTHS)
              setWidthChangeCount(0)
            }}
          >
            Preset widths
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResizeWidths({})
              setWidthChangeCount(0)
            }}
          >
            Reset widths
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={lockKindResize}
            onClick={() => setLockKindResize((v) => !v)}
          >
            Lock Kind resize
          </Button>
        </Cluster>
        <DataTable
          aria-label="Resizable files"
          columns={resizableColumns}
          rows={BASE_FILES}
          rowId={(file) => file.id}
          resizable
          columnWidths={resizeWidths}
          onColumnWidthsChange={handleResizeWidthsChange}
        />
      </Column>

      <Separator decorative />

      {/* 4. `DataTableColumnsMenu`, `hiddenColumns` & `isGroupRow` dynamic colspan */}
      <Column as="section" gap="md" data-testid="columns-menu-section">
        <Heading level={2}>Column visibility and groups</Heading>
        <Cluster gap="md" wrap>
          <DataTableColumnsMenu columns={GROUP_COLUMNS} hidden={hiddenColumns} onHiddenChange={setHiddenColumns}>
            <Button variant="outline" size="sm">
              Columns
            </Button>
          </DataTableColumnsMenu>
        </Cluster>
        <DataTable
          aria-label="Grouped files"
          columns={GROUP_COLUMNS}
          rows={GROUPED_FILES}
          rowId={(file) => file.id}
          hiddenColumns={hiddenColumns}
          isGroupRow={(file) => file.group}
        />
      </Column>

      <Separator decorative />

      {/* 5. `pinFirst` sticky checkboxes & first column + row selection (individual & Select all) */}
      <Column as="section" gap="md" data-testid="pinned-selection-section">
        <Heading level={2}>Pinned first column and selection</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={lockBudget} onClick={() => setLockBudget((v) => !v)}>
            Lock Budget
          </Button>
          <Button variant="outline" size="sm" aria-pressed={long} onClick={() => setLong((v) => !v)}>
            Long list
          </Button>
          <Button variant="outline" size="sm" onClick={() => setSheet(true)}>Select in sheet</Button>
          <Text data-testid="range-summary">{ranges} ranges, {selectedIds.size} selected</Text>
        </Cluster>
        <Sheet open={sheet} onOpenChange={setSheet} closesOnEscape={() => true}>
          <SheetContent>
            <SheetHeader><SheetTitle>Select one range</SheetTitle></SheetHeader>
            <DataTable
              aria-label="Sheet files"
              columns={BASE_COLUMNS}
              rows={PINNED_FILES}
              rowId={(file) => file.id}
              selection={{ ...selection, onRangeChange: ranges ? undefined : selection.onRangeChange }}
            />
          </SheetContent>
        </Sheet>
        <DataTable
          aria-label="Pinned selectable files"
          columns={PINNED_COLUMNS}
          rows={files}
          virtual={long}
          className={long ? 'h-64' : undefined}
          rowId={(file) => file.id}
          columnWidths={PINNED_WIDTHS}
          pinFirst
          selection={selection}
        />
      </Column>

      <Separator decorative />

      {/* 6. Standalone primitive `Table` with caption, `current` row, numeric `align="end"` & horizontal scroll */}
      <Column as="section" gap="md" data-testid="primitive-table-section">
        <Heading level={2}>Primitive table</Heading>
        <Table aria-label="Workspace plans">
          <TableCaption>Workspace plans and monthly quotas</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Plan</TableHead>
              <TableHead>Region</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="end">Seats</TableHead>
              <TableHead align="end">Storage</TableHead>
              <TableHead align="end">Monthly</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PLANS.map((item) => (
              <TableRow key={item.id} current={item.current}>
                <TableCell>{item.plan}</TableCell>
                <TableCell><Text>{item.region}</Text></TableCell>
                <TableCell>
                  <Badge variant={item.status === 'Active' ? 'secondary' : 'outline'}>{item.status}</Badge>
                </TableCell>
                <TableCell align="end">{item.seats}</TableCell>
                <TableCell align="end">{item.storage}</TableCell>
                <TableCell align="end">{item.monthly}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Column>
    </Column>
  )
}
