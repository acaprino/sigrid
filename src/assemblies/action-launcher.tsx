// Search and choose two coordinates, then act on the pair. The app supplies the filtered rows, the
// columns, the cell contents, and all actions. The alternative matrix is momentary or latched.
import * as React from 'react'
import { ActionKeys, type ActionKey } from '../components/action-keys'
import { ActionMatrix, type ActionCell, type ActionPair, type ActionRow } from '../components/action-matrix'
import { SearchField } from '../components/search-field'
import { Icon } from '../icons'
import { useWritingDirection } from '../internal/direction'
import { FOCUS_RING_INSET } from '../lib/focus'
import { ROW_HOVER } from '../lib/rows'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Kbd } from '../primitives/kbd'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { DEFAULT_WORDS, useWords } from '../words'
import { CommandPalette, type Command, type CommandPaletteProps } from './command-palette'

export type ActionPreset = {
  /** Function key scoped to this launcher. Recalling a preset should only change the choice. */
  key: 'F2' | 'F3' | 'F4'
  label: string
  icon?: React.ReactNode
  description?: string
  disabled?: boolean
  onSelect: () => void
}

export type ActionLauncherProps = {
  'aria-label': string
  rowLabel: string
  columnLabel: string
  rows: readonly ActionRow[]
  columns: readonly ActionKey[]
  /** Use an empty id for a missing axis. No selection is inferred on behalf of the app. */
  value: ActionPair
  onValueChange: (value: ActionPair, changed: 'row' | 'column' | 'cell') => void
  cell: (pair: ActionPair) => ActionCell
  query: string
  onQueryChange: (text: string) => void
  placeholder?: string
  empty?: React.ReactNode
  /** Controls alongside the search field, for example a scope filter. */
  filters?: React.ReactNode
  /** Under the keys in Focus. */
  options?: React.ReactNode
  /** The current selection and any secondary action, visible in both layouts. */
  detail?: React.ReactNode
  /** The command preview and the explicit primary button, owned by the app. */
  preview?: React.ReactNode
  primary?: React.ReactNode
  onActivate?: (pair: ActionPair, alternate: boolean) => void
  commands?: readonly Command[]
  renderPreview?: CommandPaletteProps['renderPreview']
  renderActions?: CommandPaletteProps['renderActions']
  presets?: readonly ActionPreset[]
  /** Hold to see the matrix, release to return. False leaves the switch and Ctrl+M available. */
  peekKey?: 'Alt' | 'Shift' | false
  disabled?: boolean
  autoFocus?: boolean
}

/** Two-axis launcher with scoped shortcuts, a temporary matrix, quick presets and a contextual command palette. */
export function ActionLauncher({
  'aria-label': label, rowLabel, columnLabel, rows, columns, value, onValueChange, cell,
  query, onQueryChange, placeholder, empty, filters, options, detail, preview, primary, onActivate,
  commands, renderPreview, renderActions, presets, peekKey = 'Alt', disabled, autoFocus,
}: ActionLauncherProps) {
  const words = useWords().palette
  const names = words.launcher ?? DEFAULT_WORDS.palette.launcher!
  const dir = useWritingDirection()
  const field = React.useRef<HTMLInputElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const [fixed, setFixed] = React.useState(false)
  const [held, setHeld] = React.useState(false)
  const [actions, setActions] = React.useState(false)
  const matrix = fixed || held
  const row = rows.find(item => item.id === value.row)
  const column = columns.find(item => item.id === value.column)
  const allowed = row && column && !column.disabled && !cell(value).disabled
  const stop = React.useCallback(() => {
    if (timer.current != null) clearTimeout(timer.current)
    timer.current = null
    setHeld(false)
  }, [])
  React.useEffect(() => {
    const view = field.current?.ownerDocument.defaultView
    if (!view) return
    const release = (event: KeyboardEvent) => {
      if (event.key !== peekKey) return
      const grid = view.document.activeElement?.closest('[data-slot=action-matrix]')
      if (held && grid && field.current?.closest('[data-slot=action-launcher]')?.contains(grid)) focus()
      stop()
    }
    view.addEventListener('keyup', release)
    view.addEventListener('blur', stop)
    return () => {
      view.removeEventListener('keyup', release)
      view.removeEventListener('blur', stop)
    }
  }, [stop, peekKey, held])
  React.useEffect(() => stop, [stop, peekKey])
  React.useLayoutEffect(() => {
    if (!matrix) list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', container: 'nearest' } as ScrollIntoViewOptions)
  }, [matrix, row?.id, rows])
  function focus() { field.current?.focus({ preventScroll: true }) }
  function change(pair: ActionPair, axis: 'row' | 'column' | 'cell') {
    if (!disabled) onValueChange(pair, axis)
  }
  function layout(next: boolean) { stop(); setFixed(next); focus() }
  function showCommands() { stop(); focus(); setActions(true) }
  function key(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || actions || disabled ||
      !event.currentTarget.contains(event.target as Node)) return
    const k = event.key
    const mod = event.ctrlKey || event.metaKey
    const fromSearch = event.target === field.current
    const handle = (run: () => void) => {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) run()
    }
    if (peekKey && k === peekKey && !fixed && !mod && fromSearch) {
      if (!event.repeat && timer.current == null) timer.current = setTimeout(() => setHeld(true), 240)
      return
    }
    if (!held && timer.current != null && k !== peekKey) stop()
    if (k === 'Escape' && held) return handle(() => layout(false))
    if (mod && !event.altKey && !event.shiftKey && k.toLowerCase() === 'm') return handle(() => layout(!fixed))
    if (mod && !event.altKey && !event.shiftKey && k.toLowerCase() === 'k' && commands?.length) return handle(showCommands)
    if (!mod && !event.altKey && !event.shiftKey) {
      const pin = presets?.find(item => item.key === k)
      if (pin) return handle(() => { if (!pin.disabled) { pin.onSelect(); focus() } })
    }
    if (event.altKey && !mod && !event.shiftKey && /^Digit[1-9]$/.test(event.code)) {
      const item = columns.find(c => c.digit === Number(event.code.slice(-1)))
      return handle(() => {
        if (item && !item.disabled) { change({ ...value, column: item.id }, 'column'); focus() }
      })
    }
    if ((!fromSearch && !mod) || (mod && k !== 'Enter')) return
    if (k === 'Enter' && !event.altKey) return handle(() => { if (allowed) onActivate?.(value, event.shiftKey) })
    if (event.shiftKey && !held || event.altKey && !held) return
    const y = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0
    const x = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0
    if (!y && (!x || query && !held)) return
    event.preventDefault()
    const choices = columns.filter(c => !c.disabled)
    const nextRow = y ? rows[rows.findIndex(r => r.id === row?.id) + y] : row
    const nextColumn = x ? choices[choices.findIndex(c => c.id === column?.id) + x * (dir === 'rtl' ? -1 : 1)] : column
    if (y && !nextRow || x && !nextColumn) return
    const pair = { row: nextRow?.id ?? '', column: nextColumn?.id ?? '' }
    if (matrix && nextRow && nextColumn && cell(pair).disabled) return
    change(pair, matrix ? 'cell' : y ? 'row' : 'column')
  }
  const summary = detail && <div data-slot="action-launcher-detail" className="min-w-0 border-t border-line pt-3">{detail}</div>
  return (
    <div data-slot="action-launcher" role="group" aria-label={label} onKeyDown={key} inert={disabled}
      className="@container/launcher flex min-w-0 flex-col gap-3" onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) stop()
      }}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-52">
          <SearchField ref={field} autoFocus={autoFocus} value={query} onValueChange={onQueryChange}
            aria-label={rowLabel} placeholder={placeholder} autoComplete="off" spellCheck={false} />
        </div>
        {filters}
        <ToggleGroup aria-label={names.layout} value={matrix ? 'matrix' : 'focus'} onValueChange={next => layout(next === 'matrix')}>
          <ToggleGroupItem value="focus"><Icon name="split" />{names.focus}</ToggleGroupItem>
          <ToggleGroupItem value="matrix"><Icon name="layout" />{names.matrix}</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {matrix ? (
        <>
          <ActionMatrix aria-label={label} rowLabel={rowLabel} columns={columns} rows={rows} value={value}
            cell={cell} empty={empty} onValueChange={pair => change(pair, 'cell')}
            onActivate={onActivate && (pair => onActivate(pair, false))} />
          {summary}
        </>
      ) : (
        <div className="flex min-w-0 flex-col gap-4 @2xl/launcher:flex-row">
          <div ref={list} data-slot="action-launcher-rows" role="group" aria-label={rowLabel}
            className="flex max-h-44 min-w-0 flex-col gap-1 overflow-y-auto overscroll-contain @2xl/launcher:max-h-80 @2xl/launcher:w-2/5 @2xl/launcher:border-e @2xl/launcher:border-line @2xl/launcher:pe-3">
            {rows.length ? rows.map(item => (
              <button type="button" key={item.id} aria-pressed={row === item} title={item.description ?? item.label}
                onClick={() => { change({ ...value, row: item.id }, 'row'); focus() }}
                className={cn('flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 py-2 text-start text-sm',
                  row === item ? 'bg-selected text-selected-ink' : ROW_HOVER, FOCUS_RING_INSET)}>
                {item.icon}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.label}</span>
                  {item.description && <span className={cn('block truncate text-xs', row !== item && 'text-ink-mute')}>{item.description}</span>}
                </span>
                {item.meta}
              </button>
            )) : <div role="status" className="text-sm text-ink-mute">{empty}</div>}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
              {columnLabel}
              {peekKey && <span className="inline-flex items-center gap-1 text-2xs text-ink-mute max-md:pointer-coarse:hidden">{names.hold}<Kbd>{peekKey}</Kbd>{names.matrix}</span>}
            </div>
            <ActionKeys aria-label={columnLabel} items={columns} value={value.column} onValueChange={id => change({ ...value, column: id }, 'column')} />
            {options}
            {summary}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <div className="min-w-0 flex-1 basis-48">{preview}</div>
        {commands?.length ? <Button variant="ghost" onClick={showCommands}>{words.command}<Kbd>Ctrl K</Kbd></Button> : null}
        {primary}
      </div>
      {presets?.length ? <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs text-ink-mute"><Icon name="pin" />{names.presets}</span>
        {presets.map(pin => <Button key={pin.key} size="sm" variant="outline" title={pin.description} disabled={pin.disabled}
          onClick={() => { pin.onSelect(); focus() }} className="max-w-full">
          <Kbd>{pin.key}</Kbd>{pin.icon}<span className="truncate">{pin.label}</span>
        </Button>)}
      </div> : null}
      {commands?.length ? <CommandPalette open={actions} onOpenChange={setActions} commands={commands}
        renderPreview={renderPreview} renderActions={renderActions} label={words.command + ' · ' + label} /> : null}
    </div>
  )
}
