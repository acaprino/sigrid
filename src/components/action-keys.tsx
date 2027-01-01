// A controlled bank of shortcut keys. Numbering belongs to the item, so hiding or disabling a neighbour
// cannot reassign its shortcut. Selecting a key changes a choice and never submits the surrounding form.
import * as React from 'react'
import { Icon } from '../icons'
import { useWritingDirection } from '../internal/direction'
import { useInteractionBridge } from '../internal/interaction'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../primitives/dropdown-menu'
import { Kbd } from '../primitives/kbd'
import { useWords } from '../words'

export type ActionKey = {
  id: string
  label: string
  icon?: React.ReactNode
  /** Stable shortcut hint. ActionLauncher binds Alt plus this digit inside its own scope. */
  digit?: number
  disabled?: boolean
  description?: string
}
export type ActionKeysProps = {
  'aria-label': string
  items: readonly ActionKey[]
  value: string | null
  onValueChange: (id: string) => void
  /** Maximum number of direct choices. The chosen item always has a place. */
  limit?: number
  className?: string
}

/** Single choice with key hints, roving focus, arrow selection and a menu for additional choices. */
export function ActionKeys({ items, value, onValueChange, limit = 4, className, 'aria-label': label }: ActionKeysProps) {
  const dir = useWritingDirection()
  const bridge = useInteractionBridge()
  const more = useWords().list.more
  const root = React.useRef<HTMLDivElement>(null)
  const moveFocus = React.useRef(false)
  React.useLayoutEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    root.current?.querySelector<HTMLButtonElement>('[role=radio][tabindex="0"]')?.focus()
  }, [value])
  const [room, setRoom] = React.useState(limit)
  React.useEffect(() => {
    const node = root.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? 0
      const capacity = Math.floor((width + 8) / 88)
      setRoom(Math.max(1, capacity >= items.length ? capacity : Math.floor((width - 48) / 88)))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [items.length])
  const enabled = items.filter(item => !item.disabled)
  const active = enabled.find(item => item.id === value) ?? enabled[0]
  const shown = items.slice(0, Math.max(1, Math.min(limit, room)))
  if (active && !shown.includes(active)) shown[shown.length - 1] = active
  function select(item: ActionKey, source: 'keyboard' | 'pointer') {
    if (item.disabled || item.id === value) return
    bridge?.emit({ kind: 'detent', tone: 'detent', label: item.label, source })
    onValueChange(item.id)
  }
  return (
    <div ref={root} data-slot="action-keys" className={cn('flex min-w-0 items-stretch gap-2', className)}>
      <div role="radiogroup" aria-label={label} className="flex min-w-0 flex-1 gap-2">
        {shown.map(item => (
          <button key={item.id} type="button" role="radio" data-slot="action-key"
            title={item.description ?? item.label} aria-label={item.label} aria-checked={item.id === value}
            disabled={item.disabled} tabIndex={item === active ? 0 : -1}
            onClick={event => select(item, event.detail === 0 ? 'keyboard' : 'pointer')}
            onKeyDown={event => {
              if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.nativeEvent.isComposing) return
              const d = dir === 'rtl' ? -1 : 1
              const at = enabled.indexOf(item)
              const step = event.key === 'ArrowRight' ? d : event.key === 'ArrowLeft' ? -d :
                event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
              const next = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled[enabled.length - 1] :
                step ? enabled[(at + step + enabled.length) % enabled.length] : undefined
              if (!next) return
              event.preventDefault()
              moveFocus.current = next.id !== value
              select(next, 'keyboard')
            }}
            className={cn('relative flex min-h-20 min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-lg border px-1 pt-6 pb-2 text-xs font-medium disabled:opacity-50',
              item.id === value ? 'border-accent-mark bg-selected text-selected-ink' : 'border-line bg-raised text-ink shadow-xs hover:bg-ink/4 active:bg-ink/8',
              FOCUS_RING)}>
            {item.digit != null && <span aria-hidden="true" className="absolute start-2 top-1"><Kbd>{item.digit}</Kbd></span>}
            {item.id === value && <span aria-hidden="true" className="absolute end-2 top-2 size-1.5 rounded-full bg-accent-mark forced-colors:bg-[Highlight]" />}
            <span aria-hidden="true" className="inline-flex size-6 items-center justify-center [&_svg]:size-5">{item.icon}</span>
            <span className="w-full truncate">{item.label}</span>
          </button>
        ))}
      </div>
      {shown.length < items.length && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={more(items.length - shown.length)} className={cn('flex min-w-11 items-center justify-center rounded-lg border border-line text-ink hover:bg-ink/4 active:bg-ink/8', FOCUS_RING)}>
              <Icon name="more" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {items.map(item => <DropdownMenuItem key={item.id} disabled={item.disabled} onSelect={() => select(item, 'pointer')}>
              {item.icon}{item.label}{item.id === value && <Icon name="check" />}
            </DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
