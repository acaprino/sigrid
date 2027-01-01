// A controlled two-axis picker. Both coordinates are stable ids. Focus can inspect an unavailable cell
// without changing the last valid choice. The app supplies each cell's name, content and availability.
import * as React from 'react'
import { useWritingDirection } from '../internal/direction'
import { useInteractionBridge } from '../internal/interaction'
import { cn } from '../lib/utils'
import { FOCUS_RING_INSET } from '../lib/focus'
import { Kbd } from '../primitives/kbd'
import type { ActionKey } from './action-keys'

export type ActionRow = {
  id: string
  label: string
  icon?: React.ReactNode
  description?: string
  meta?: React.ReactNode
}
export type ActionPair = { row: string; column: string }
export type ActionCell = { label: string; content?: React.ReactNode; disabled?: boolean }
export type ActionMatrixProps = {
  'aria-label': string
  rowLabel: string
  rows: readonly ActionRow[]
  columns: readonly ActionKey[]
  value: ActionPair | null
  cell: (pair: ActionPair) => ActionCell
  onValueChange: (pair: ActionPair) => void
  /** Optional explicit keyboard activation, separate from arrow or pointer selection. */
  onActivate?: (pair: ActionPair) => void
  empty?: React.ReactNode
  className?: string
}

/** Choose a row and a column with a pointer or the arrow keys. Keeps both headers in view. */
export function ActionMatrix({ rows, columns, value, cell, onValueChange, onActivate, rowLabel, empty, className, 'aria-label': label }: ActionMatrixProps) {
  const dir = useWritingDirection()
  const bridge = useInteractionBridge()
  const table = React.useRef<HTMLTableElement>(null)
  const [cursor, setCursor] = React.useState<ActionPair | null>(null)
  const indexOf = (pair: ActionPair | null) => {
    const y = rows.findIndex(row => row.id === pair?.row)
    const x = columns.findIndex(column => column.id === pair?.column)
    return x >= 0 && y >= 0 ? { x, y } : null
  }
  const at = indexOf(cursor) ?? indexOf(value) ?? { x: 0, y: 0 }
  React.useLayoutEffect(() => {
    const target = table.current?.rows[at.y + 1]?.cells[at.x + 1]
    if (target) target.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' } as ScrollIntoViewOptions)
  }, [at.x, at.y, rows.length, columns.length])
  function choose(pair: ActionPair, source: 'pointer' | 'keyboard') {
    bridge?.emit({ kind: 'detent', tone: 'detent', source, label })
    onValueChange(pair)
  }
  function move(event: React.KeyboardEvent, x: number, y: number) {
    if (event.altKey || event.shiftKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    const right = dir === 'rtl' ? -1 : 1
    switch (event.key) {
      case 'ArrowLeft': x -= right; break
      case 'ArrowRight': x += right; break
      case 'ArrowUp': y--; break
      case 'ArrowDown': y++; break
      case 'Home': x = 0; break
      case 'End': x = columns.length - 1; break
      case 'Enter':
      case ' ': break
      default: return
    }
    event.preventDefault()
    const row = rows[y]
    const column = columns[x]
    if (!row || !column) return
    const pair = { row: row.id, column: column.id }
    setCursor(pair)
    table.current?.rows[y + 1]?.cells[x + 1]?.focus({ preventScroll: true })
    if (column.disabled || cell(pair).disabled) return
    if (event.key === 'Enter' && onActivate && value?.row === pair.row && value.column === pair.column) {
      if (!event.repeat) onActivate(pair)
    } else choose(pair, 'keyboard')
  }
  if (!rows.length || !columns.length) return <div role="status">{empty}</div>
  return (
    <div data-slot="action-matrix" data-scroll-x="" className={cn('max-h-80 min-w-0 overflow-auto overscroll-contain scroll-pt-16 scroll-ps-32', className)}>
      <table ref={table} aria-label={label} role="grid" className="w-full border-separate border-spacing-0 text-xs"
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setCursor(null) }}>
        <thead className="sticky top-0 z-10 bg-raised">
          <tr>
            <th scope="col" className="sticky start-0 z-10 h-16 w-32 min-w-32 border-b border-line bg-raised px-3 text-start font-medium text-ink-mute">{rowLabel}</th>
            {columns.map(column => (
              <th key={column.id} scope="col" title={column.description ?? column.label}
                className={cn('min-w-20 border-b border-line px-2 py-1 text-center font-medium', column.id === value?.column && 'bg-selected text-selected-ink')}>
                <span className="flex items-center justify-center gap-1" aria-hidden="true">{column.icon}{column.digit != null && <Kbd>{column.digit}</Kbd>}</span>
                <span className="block max-w-36 truncate">{column.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, y) => (
            <tr key={row.id}>
              <th scope="row" title={row.description ?? row.label} className={cn('sticky start-0 border-b border-line px-3 text-start font-medium', row.id === value?.row ? 'bg-selected text-selected-ink' : 'bg-raised')}>
                <span className="flex w-26 items-center gap-2"><span aria-hidden="true">{row.icon}</span><span className="truncate">{row.label}</span></span>
              </th>
              {columns.map((column, x) => {
                const pair = { row: row.id, column: column.id }
                const data = cell(pair)
                const disabled = column.disabled || data.disabled
                const selected = row.id === value?.row && column.id === value.column
                const name = [row.label, column.label, data.label].join(' · ')
                return (
                  <td key={column.id} role="gridcell" title={name} aria-label={name} aria-selected={selected}
                    aria-disabled={disabled || undefined} tabIndex={at.x === x && at.y === y ? 0 : -1}
                    onKeyDown={event => move(event, x, y)}
                    onClick={event => {
                      setCursor(pair)
                      event.currentTarget.focus({ preventScroll: true })
                      if (!disabled) choose(pair, 'pointer')
                    }}
                    className={cn('h-12 cursor-pointer border-b border-line px-2 text-center tabular-nums select-none', FOCUS_RING_INSET,
                      disabled ? 'cursor-default text-ink-mute' : 'hover:bg-ink/6 active:bg-ink/10',
                      selected ? 'bg-selected font-medium text-selected-ink ring-2 ring-accent-mark ring-inset forced-colors:outline' :
                        (row.id === value?.row || column.id === value?.column) && 'bg-accent-soft/50')}>
                    <span className="flex items-center justify-center gap-1">{data.content ?? data.label}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
