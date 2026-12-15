// Pure column-width arithmetic contracts for `DataTable` (`clampWidth`, `widestOf`, `columnLayout`, `resizeColumn`,
// `releaseColumn`). Interactive DataTable, DataTableColumnsMenu, FLIP sort, drag/cancel resize, pinning, RTL and mobile
// E2E coverage lives in `test/browser/components/data-table.spec.ts`.
import { describe, expect, test } from 'vitest'
import type { DataColumn } from '../src/table'
import { clampWidth, columnLayout, releaseColumn, resizeColumn, widestOf } from '../src/assemblies/data-table-columns'

type File = { id: string; name: string; kind: string; size: number }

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
