// Navigation within a hierarchy and through a chronological history. Both take their location from the app,
// so pressing a control, using a deep link and changing the route externally stay in sync.
import * as React from 'react'
import { ChevronLeft, ChevronRight } from '../internal/chrome-glyphs'
import { Icon } from '../icons'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { DropdownMenuItem } from '../primitives/dropdown-menu'
import { useWords } from '../words'
import { ToolbarButton } from './toolbar'
import { ToolbarMenu } from './toolbar-menu'

export type Breadcrumb = { id: string; label: string; icon?: React.ReactNode }
export type BreadcrumbsProps = {
  'aria-label'?: string
  /** Root first. The last entry names the current page. */
  items: readonly Breadcrumb[]
  onNavigate: (id: string) => void
  /** Keep the root and the most recent levels visible. Defaults to three, minimum two. */
  maxVisible?: number
  moreLabel?: string
  className?: string
}

/** After a local jump, focus the new current page if navigation removed the focused control. */
export function Breadcrumbs({ items, onNavigate, maxVisible = 3, moreLabel, className, 'aria-label': label }: BreadcrumbsProps) {
  const words = useWords()
  const current = React.useRef<HTMLSpanElement>(null)
  const requested = React.useRef<string | null>(null)
  const page = items[items.length - 1]?.id
  const navigate = (id: string) => {
    requested.current = id
    onNavigate(id)
  }
  React.useLayoutEffect(() => {
    const node = current.current
    const target = requested.current
    requested.current = null
    if (!node || target !== page) return
    const doc = node.ownerDocument
    // Respect an app that has already focused the new page. External route changes should
    // never pull focus into the path.
    if (doc.activeElement === doc.body) node.focus({ preventScroll: true })
  }, [page])
  if (!items.length) return null
  const hidden = items.slice(1, Math.max(1, items.length - Math.max(2, Math.floor(maxVisible)) + 1))
  const separator = <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink-mute rtl:-scale-x-100" />
  return (
    <nav data-slot="breadcrumbs" aria-label={label ?? words.navPages.trail} className={cn('min-w-0', className)}>
      <ol className="flex min-w-0 items-center gap-0.5">
        {items.map((item, index) => {
          if (index > 0 && index <= hidden.length) {
            return index !== 1 ? null : (
              <li key={item.id} className="flex shrink-0 items-center gap-0.5">
                {separator}
                <ToolbarMenu label={moreLabel ?? words.toolbar.moreViews} icon={<Icon name="more" />} iconOnly>
                  {hidden.map((ancestor) => (
                    <DropdownMenuItem key={ancestor.id} onSelect={() => navigate(ancestor.id)}>{ancestor.icon}{ancestor.label}</DropdownMenuItem>
                  ))}
                </ToolbarMenu>
              </li>
            )
          }
          return (
            <li key={item.id} className="flex min-w-0 items-center gap-0.5 text-sm">
              {index > 0 && separator}
              {index === items.length - 1 ? (
                <span ref={current} tabIndex={-1} aria-current="page" className={cn('flex min-w-0 items-center gap-1 rounded-sm px-1 font-medium', FOCUS_RING)}>
                  {item.icon}<span className="truncate">{item.label}</span>
                </span>
              ) : (
                <Button variant="ghost" size="sm" className="min-w-0 shrink px-1 text-ink-soft pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => navigate(item.id)}>
                  {item.icon}<span className="truncate">{item.label}</span>
                </Button>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export type HistoryButtonsProps = {
  /** Name of the group and its jump menu. */
  'aria-label': string
  /** Each visit in chronological order. Duplicate names are allowed. */
  entries: readonly string[]
  /** Zero-based index of the current visit. */
  index: number
  onNavigate: (index: number) => void
  backLabel?: string
  forwardLabel?: string
  className?: string
}

/** Back, forward and a jump menu in a Toolbar. Each visit keeps its index, even on a return to the same place. */
export function HistoryButtons({ 'aria-label': label, entries, index, onNavigate, backLabel, forwardLabel, className }: HistoryButtonsProps) {
  const words = useWords().toolbar
  const valid = index >= 0 && index < entries.length
  return (
    <span role="group" aria-label={label} data-slot="history-buttons" className={cn('inline-flex shrink-0 items-center gap-0.5 pointer-coarse:gap-2', className)}>
      <ToolbarButton label={backLabel ?? words.previous} disabled={!valid || index === 0} onClick={() => onNavigate(index - 1)} icon={<ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />} />
      <ToolbarButton label={forwardLabel ?? words.next} disabled={!valid || index === entries.length - 1} onClick={() => onNavigate(index + 1)} icon={<ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />} />
      <ToolbarMenu label={label} icon={<Icon name="history" />} iconOnly disabled={!entries.length}>
        {entries.map((name, at) => (
          <DropdownMenuItem key={at} aria-current={at === index ? 'page' : undefined} onSelect={() => onNavigate(at)}>
            <span className="flex-1 truncate">{name}</span>
            {at === index && <Icon name="check" />}
          </DropdownMenuItem>
        ))}
      </ToolbarMenu>
    </span>
  )
}
