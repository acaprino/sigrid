// The columns of a `DataTable` that a person sets: how wide each is, and which are in sight.
// - The widths are a plain record, the id of a column to its px. An empty one is a table laid out by its content, as
//   before. With one width or more the table is laid out by its columns (`columnLayout`): each has its px, a column
//   that grows and has none takes what the others leave (never less than its least width), and where no column does
//   an empty column at the end takes it, so a width is what the person set and not a share of the room.
// - The first width set keeps every other column at the width it was drawn with (`resizeColumn`), so that setting one
//   column does not move the others.
// - `DataTableColumnsMenu` is the list of the columns with a check for each. The table has no bar of its own: the app
//   puts the menu where its commands are, and holds what is hidden.
import * as React from 'react'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '../primitives/dropdown-menu'
import { useWords } from '../words'

/** The width of each column that has one, in px, by the id of the column. */
export type ColumnWidths = Readonly<Record<string, number>>

/** What the widths need to know of a column. */
type Sized = {
  readonly id: string
  readonly grow?: boolean | undefined
  readonly minWidth?: number | undefined
  readonly maxWidth?: number | undefined
}

/** What a name needs to know of a column. */
type Named = {
  readonly id: string
  readonly header: React.ReactNode
  readonly label?: string | undefined
}

/** A column is never narrower than a short word with its padding, nor wider than a line that is still read. */
const MIN_WIDTH = 64
const MAX_WIDTH = 640
/** The width of a column that has none in a table laid out by its columns: one brought back in sight. */
const UNSET_WIDTH = 160

/**
 * The most a column is wide, in px: its `maxWidth`, else 640. A column that grows and says no most is never held under
 * the room it has (`room`: the box, or the width it is drawn with), so a wide screen does not make it jump narrower.
 */
export function widestOf(column: Sized, room = 0): number {
  const min = Math.max(0, column.minWidth ?? MIN_WIDTH)
  return Math.max(min, column.maxWidth ?? (column.grow ? Math.max(MAX_WIDTH, Math.round(room)) : MAX_WIDTH))
}

/** A width inside what the column allows, in whole px; a column that grows is held under `room` only when it is given. */
export function clampWidth(column: Sized, width: number, room = Infinity): number {
  return Math.round(Math.min(Math.max(width, Math.max(0, column.minWidth ?? MIN_WIDTH)), widestOf(column, room)))
}

export type ColumnLayout = {
  /** The px of each column, in the order given; `null` for a column that takes what the others leave. */
  readonly widths: readonly (number | null)[]
  /** No column takes the rest: an empty column at the end does. */
  readonly filler: boolean
  /** The least width of the table in px: under it the table scrolls sideways. */
  readonly total: number
}

/** How a table with widths lays out the columns in sight. */
export function columnLayout(columns: readonly Sized[], widths: ColumnWidths): ColumnLayout {
  let total = 0
  let rest = false
  const out = columns.map((column) => {
    const kept = widths[column.id]
    if (kept === undefined && column.grow) {
      rest = true
      total += clampWidth(column, 0)
      return null
    }
    const width = clampWidth(column, kept ?? UNSET_WIDTH)
    total += width
    return width
  })
  return { widths: out, filler: !rest, total }
}

/**
 * The widths once a column is given one. Every other column in sight that has no width yet keeps the one it is drawn
 * with (`drawn`), so it does not move; a column that grows is left to take the rest.
 */
export function resizeColumn(columns: readonly Sized[], widths: ColumnWidths, drawn: ColumnWidths, id: string, width: number): ColumnWidths {
  const next: Record<string, number> = { ...widths }
  for (const column of columns) {
    if (column.id === id) next[id] = clampWidth(column, width)
    else if (next[column.id] === undefined && !column.grow && drawn[column.id] !== undefined) next[column.id] = clampWidth(column, drawn[column.id]!)
  }
  return next
}

/** The widths without one column's: it goes back to taking what the others leave. */
export function releaseColumn(widths: ColumnWidths, id: string): ColumnWidths {
  const { [id]: _gone, ...rest } = widths
  return rest
}

/** Whether two records of widths say the same. */
export function sameWidths(a: ColumnWidths, b: ColumnWidths): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

/** The words inside a part of a heading. */
function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (React.isValidElement(node)) return textOf((node.props as { children?: React.ReactNode }).children)
  return ''
}

/** The name of a column as a text: its heading when it is one, else its `label`, else the words inside the heading, else its id. */
export function columnName(column: Named): string {
  return typeof column.header === 'string' ? column.header : (column.label ?? (textOf(column.header).trim() || column.id))
}

export type DataTableColumnsMenuProps = {
  /** The columns of the table, all of them, in their order. */
  columns: readonly (Named & { readonly hideable?: boolean | undefined })[]
  /** The ids of the columns out of sight: what the table has in `hiddenColumns`. */
  hidden: readonly string[]
  /** A check was pressed: the ids out of sight it asks for. */
  onHiddenChange: (hidden: string[]) => void
  /** The button that opens the menu (a `Button`, an `IconButton` with its name). */
  children: React.ReactElement
}

/**
 * Which columns of a `DataTable` are in sight: a menu with a check for each, which stays open while they are ticked. A
 * column that says `hideable: false` keeps its check and cannot be unticked, and neither can the last one in sight (a
 * table with no columns says nothing).
 */
function DataTableColumnsMenu({ columns, hidden, onHiddenChange, children }: DataTableColumnsMenuProps) {
  const words = useWords()
  const inSight = columns.filter((column) => !hidden.includes(column.id)).length
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{words.table.columns}</DropdownMenuLabel>
        {columns.map((column) => {
          const shown = !hidden.includes(column.id)
          return (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={shown}
              closeOnSelect={false}
              disabled={shown && (column.hideable === false || inSight === 1)}
              onCheckedChange={(next) => onHiddenChange(next ? hidden.filter((id) => id !== column.id) : [...hidden, column.id])}
            >
              {columnName(column)}
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { DataTableColumnsMenu }
