// The columns of a `DataTable` that a person sets: the arithmetic of the widths, and what the table draws from them
// (a table laid out by its columns, the columns out of sight, the handle of a heading and its keys).
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DataTable, DataTableColumnsMenu, type ColumnWidths, type DataColumn } from '../src/table'
import { clampWidth, columnLayout, releaseColumn, resizeColumn, widestOf } from '../src/assemblies/data-table-columns'

type File = { id: string; name: string; kind: string; size: number }

const FILES: File[] = [
  { id: 'a', name: 'Report', kind: 'PDF', size: 12 },
  { id: 'b', name: 'Survey', kind: 'Sheet', size: 40 },
]

const COLUMNS: readonly DataColumn<File>[] = [
  { id: 'name', header: 'Name', cell: (file) => file.name, sortValue: (file) => file.name, grow: true, minWidth: 160, hideable: false },
  { id: 'kind', header: 'Kind', cell: (file) => file.kind },
  { id: 'size', header: 'Size', cell: (file) => file.size, align: 'end' },
]

describe('the widths of the columns', () => {
  test('a width stays inside what the column allows, in whole px', () => {
    expect(clampWidth({ id: 'a' }, 10)).toBe(64)
    expect(clampWidth({ id: 'a' }, 9000)).toBe(640)
    expect(clampWidth({ id: 'a', minWidth: 120, maxWidth: 200 }, 150.6)).toBe(151)
  })

  test('a column that grows and says no most is held under the room it has, not under 640', () => {
    expect(widestOf({ id: 'a', grow: true }, 1132)).toBe(1132)
    expect(clampWidth({ id: 'a', grow: true }, 1148, 1132)).toBe(1132)
    expect(clampWidth({ id: 'a', grow: true }, 9000)).toBe(9000)
    // A column that does not grow, or that says its most, keeps it whatever the room.
    expect(clampWidth({ id: 'a' }, 1148, 1132)).toBe(640)
    expect(clampWidth({ id: 'a', grow: true, maxWidth: 500 }, 1148, 1132)).toBe(500)
  })

  test('a column that grows and has no width takes the rest, and counts for its least width', () => {
    expect(columnLayout(COLUMNS, { kind: 100, size: 80 })).toEqual({ widths: [null, 100, 80], filler: false, total: 340 })
  })

  test('once every column has a width an empty column at the end takes the rest', () => {
    expect(columnLayout(COLUMNS, { name: 300, kind: 100, size: 80 })).toEqual({ widths: [300, 100, 80], filler: true, total: 480 })
  })

  test('a column brought back in sight with no width has the one of a column that was never set', () => {
    expect(columnLayout(COLUMNS, { kind: 100 }).widths).toEqual([null, 100, 160])
  })

  test('the first width keeps the other columns as they were drawn, and leaves the one that grows free', () => {
    expect(resizeColumn(COLUMNS, {}, { name: 420, kind: 90, size: 70 }, 'kind', 130)).toEqual({ kind: 130, size: 70 })
  })

  test('a width already set is not replaced by the one drawn', () => {
    expect(resizeColumn(COLUMNS, { size: 200 }, { name: 420, kind: 90, size: 70 }, 'kind', 20)).toEqual({ kind: 64, size: 200 })
  })

  test('a column given back its width is no longer in the record', () => {
    expect(releaseColumn({ name: 300, kind: 100 }, 'name')).toEqual({ kind: 100 })
  })
})

describe('DataTable with columns a person sets', () => {
  afterEach(() => vi.restoreAllMocks())

  const table = (props: Partial<React.ComponentProps<typeof DataTable<File>>> = {}) => render(<DataTable aria-label="Files" columns={COLUMNS} rows={FILES} rowId={(file) => file.id} {...props} />)
  /** The headings are drawn with these widths. */
  const drawWith = (drawn: Record<string, number>) =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: drawn[this.dataset['column'] ?? ''] ?? 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }
    })

  test('with no width the table is laid out by its content: no columns, no handles', () => {
    const { container } = table()
    expect(container.querySelector('colgroup')).toBeNull()
    expect(screen.queryByRole('separator')).toBeNull()
  })

  test('with widths each column has its px and the table is at least as wide as their sum', () => {
    const { container } = table({ columnWidths: { name: 300, kind: 100, size: 80 } })
    const cols = Array.from(container.querySelectorAll('col'))
    expect(cols.map((col) => col.style.width)).toEqual(['300px', '100px', '80px', ''])
    const element = container.querySelector('table')!
    expect(element.className).toContain('table-fixed')
    // The empty column at the end has a cell in the heading and in each row, out of what is read.
    expect(container.querySelectorAll('[data-slot="table-filler"]')).toHaveLength(1 + FILES.length)
  })

  test('a column out of sight has no heading and no cells, and a group still spans the ones left', () => {
    const { container } = table({ hiddenColumns: ['kind'], isGroupRow: (file) => file.id === 'a' })
    expect(screen.queryByRole('columnheader', { name: 'Kind' })).toBeNull()
    expect(screen.queryByText('Sheet')).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Size' })).toBeDefined()
    expect(container.querySelector('tr[data-group] td')!.getAttribute('colspan')).toBe('2')
  })

  test('a handle moves its column with the arrows, and the others keep the width they were drawn with', () => {
    drawWith({ name: 420, kind: 90, size: 70 })
    const onChange = vi.fn<(widths: ColumnWidths) => void>()
    table({ resizable: true, onColumnWidthsChange: onChange })
    const handle = screen.getByRole('separator', { name: 'Resize Kind' })
    expect(handle.getAttribute('aria-valuenow')).toBe('90')
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith({ kind: 106, size: 70 })
    fireEvent.keyDown(handle, { key: 'Home' })
    expect(onChange).toHaveBeenLastCalledWith({ kind: 64, size: 70 })
  })

  test('a column that grows, drawn wider than 640px, is widened by the arrow and not cut to 640', () => {
    drawWith({ name: 1132, kind: 90, size: 70 })
    // The box the table is in is 1500px wide.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1500)
    const onChange = vi.fn<(widths: ColumnWidths) => void>()
    table({ resizable: true, onColumnWidthsChange: onChange })
    const handle = screen.getByRole('separator', { name: 'Resize Name' })
    expect(handle.getAttribute('aria-valuenow')).toBe('1132')
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith({ name: 1148, kind: 90, size: 70 })
  })

  test('a heading with a handle is named by its column alone', () => {
    table({ resizable: true })
    expect(screen.getAllByRole('columnheader').map((th) => th.getAttribute('aria-label'))).toEqual(['Name', 'Kind', 'Size'])
    expect(screen.getByRole('columnheader', { name: 'Kind' })).toBeDefined()
  })

  test('a drag taken away (pointercancel) keeps no width, and puts the column back', () => {
    drawWith({ name: 420, kind: 100, size: 70 })
    const onChange = vi.fn<(widths: ColumnWidths) => void>()
    const { container } = table({ resizable: true, defaultColumnWidths: { kind: 100, size: 70 }, onColumnWidthsChange: onChange })
    const handle = screen.getByRole('separator', { name: 'Resize Kind' })
    const col = container.querySelector<HTMLElement>('col[data-column="kind"]')!
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 100 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 160 })
    expect(col.style.width).toBe('160px')
    fireEvent.pointerCancel(handle, { pointerId: 1 })
    expect(col.style.width).toBe('100px')
    expect(onChange).not.toHaveBeenCalled()
    // The same drag let go is kept.
    fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientX: 100 })
    fireEvent.pointerMove(handle, { pointerId: 2, clientX: 140 })
    fireEvent.pointerUp(handle, { pointerId: 2, clientX: 140 })
    expect(onChange).toHaveBeenLastCalledWith({ kind: 140, size: 70 })
  })

  test('a column that says so has no handle', () => {
    table({ resizable: true, columns: [COLUMNS[0]!, { ...COLUMNS[1]!, resizable: false }] })
    expect(screen.getAllByRole('separator').map((el) => el.getAttribute('aria-label'))).toEqual(['Resize Name'])
  })

  test('a column that grows goes back to taking the rest when its handle is pressed twice', () => {
    const onChange = vi.fn<(widths: ColumnWidths) => void>()
    table({ resizable: true, columnWidths: { name: 300, kind: 100, size: 80 }, onColumnWidthsChange: onChange })
    fireEvent.doubleClick(screen.getByRole('separator', { name: 'Resize Name' }))
    expect(onChange).toHaveBeenLastCalledWith({ kind: 100, size: 80 })
  })

  test('with `pinFirst` the checks and the first column stay at the start', () => {
    const { container } = table({ pinFirst: true, selection: { isSelected: () => false, onSelectedChange: () => {} } })
    const cells = Array.from(container.querySelectorAll('tbody tr:first-child td'))
    expect(cells[0]!.className).toContain('sticky')
    expect(cells[0]!.className).toContain('start-0')
    expect(cells[1]!.className).toContain('start-10.5')
    expect(cells[2]!.className).not.toContain('sticky')
  })

  test('with `animated` sorting glides moved rows via FLIP translateY and stays still when off', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    const { container, rerender } = table({ animated: true })
    const rows = () => Array.from(container.querySelectorAll<HTMLTableRowElement>('tbody tr[data-row-id]'))
    const calls: { id: string; frames: unknown }[] = []
    rows().forEach((tr) => {
      tr.getBoundingClientRect = () => {
        const index = Array.from(tr.parentElement?.children ?? []).indexOf(tr)
        const top = Math.max(0, index) * 40
        return { left: 0, top, width: 400, height: 40, right: 400, bottom: top + 40, x: 0, y: top, toJSON: () => ({}) }
      }
      tr.animate = vi.fn((frames: Keyframe[] | PropertyIndexedKeyframes | null) => {
        calls.push({ id: tr.dataset['rowId'] ?? '', frames })
        return { cancel: vi.fn(), onfinish: null, oncancel: null } as unknown as Animation
      })
    })
    const sortName = screen.getByRole('button', { name: /Name/ })
    // First click sorts ascending (already Report, Survey); second click sorts descending so rows swap.
    fireEvent.click(sortName)
    fireEvent.click(sortName)
    expect(calls.length).toBe(2)
    expect(calls.some((call) => Array.isArray(call.frames) && String((call.frames[0] as { transform?: string })?.transform).includes('translateY('))).toBe(true)

    calls.length = 0
    rerender(<DataTable aria-label="Files" columns={COLUMNS} rows={FILES} rowId={(file) => file.id} animated={false} />)
    fireEvent.click(screen.getByRole('button', { name: /Name/ }))
    expect(calls.length).toBe(0)
    vi.unstubAllGlobals()
  })
})

describe('DataTableColumnsMenu', () => {
  // What a press on a check asks for is a scenario of the browser suite (`assemblies.spec.ts`): jsdom does not press Ark's menu.
  test('each column has a check that says whether it is in sight; one that cannot be hidden is off', async () => {
    render(
      <DataTableColumnsMenu columns={COLUMNS} hidden={['size']} onHiddenChange={() => {}}>
        <button type="button">Columns</button>
      </DataTableColumnsMenu>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }))
    const items = await screen.findAllByRole('menuitemcheckbox')
    expect(items.map((item) => [item.textContent, item.getAttribute('aria-checked')])).toEqual([
      ['Name', 'true'],
      ['Kind', 'true'],
      ['Size', 'false'],
    ])
    expect(items[0]!.hasAttribute('data-disabled')).toBe(true)
  })
})
