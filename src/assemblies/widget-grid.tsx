// A dashboard of cards that the person can arrange with a pointer, touch or keyboard.
// Order and preferred size belong to the app. A narrow pane stacks the cards in reading order.
import * as React from 'react'
import { rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Icon, type IconName } from '../icons'
import { GripVertical } from '../internal/chrome-glyphs'
import { SortableItems } from '../internal/sortable-items'
import { Button, QUIET_ICON } from '../primitives/button'
import { Card } from '../primitives/card'
import { Heading } from '../primitives/heading'
import { Select } from '../primitives/select'
import { cn } from '../lib/utils'
import { useWords } from '../words'

const SPANS = { small: '@xl:col-span-2', medium: '@xl:col-span-4', large: '@xl:col-span-6' }
const SIZES = ['small', 'medium', 'large'] as const
export type WidgetSize = typeof SIZES[number]
export type WidgetGridItem = {
  /** Stable unique key, also used to save the layout. */
  id: string
  title: string
  icon?: IconName
  /** Preferred width and level of detail. A narrow container always uses one column. */
  size: WidgetSize
}
export type WidgetGridProps<Item extends WidgetGridItem> = {
  'aria-label': string
  /** Cards in reading order. Keep these in app state to retain the person's arrangement. */
  items: readonly Item[]
  /** Receives the complete new order and sizes. Omit for a fixed dashboard. */
  onLayoutChange?: ((items: Item[]) => void) | undefined
  /** Card body at the chosen detail level, inside the shared raised surface. */
  renderItem: (item: Item, size: WidgetSize) => React.ReactNode
  animated?: boolean | undefined
}

function Tile({ item, editing, duration, resize, children }: {
  item: WidgetGridItem
  editing: boolean
  duration: number
  resize: (size: WidgetSize) => void
  children: React.ReactNode
}) {
  const words = useWords()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id, disabled: !editing, attributes: { roleDescription: words.reorder.role },
    transition: duration ? { duration, easing: 'var(--motion-spring)' } : null,
  })
  return (
    <li ref={setNodeRef} data-slot="widget-tile" data-size={item.size}
      className={cn('relative min-w-0 [&>[data-slot=card]]:h-full', SPANS[item.size], isDragging && 'z-10')}
      style={{ transform: CSS.Translate.toString(transform), transition: duration ? transition : undefined }}>
      <Card>
        <Heading size="small" icon={item.icon && <Icon name={item.icon} />}>{item.title}</Heading>
        {children}
        {editing && <div className="mt-auto flex flex-wrap items-center gap-1">
          <Button ref={setActivatorNodeRef} variant="ghost" size="icon-xs" {...attributes} {...listeners}
            aria-label={words.reorder.handle(item.title)} className={cn('touch-none', QUIET_ICON)}>
            <GripVertical aria-hidden="true" className="size-4" />
          </Button>
          <Select size="sm" variant="quiet" aria-label={words.widgetGrid.size(item.title)} value={item.size}
            options={SIZES.map((value) => ({ value, label: words.widgetGrid[value] }))}
            onValueChange={(value) => {
              const size = SIZES.find((option) => option === value)
              if (size) resize(size)
            }} />
        </div>}
      </Card>
    </li>
  )
}

/** A responsive bento grid. Arrange reveals handles and size choices while keeping the card bodies interactive. */
export function WidgetGrid<Item extends WidgetGridItem>({ items, renderItem, onLayoutChange, animated, ...props }: WidgetGridProps<Item>) {
  const words = useWords().widgetGrid
  const [arranging, setArranging] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  return (
    <div ref={root} data-slot="widget-grid" className="@container flex w-full min-w-0 flex-col items-stretch gap-3">
      {onLayoutChange && <div>
        <Button variant="outline" aria-pressed={arranging} onClick={() => setArranging(!arranging)}>
          {arranging ? words.done : words.arrange}
        </Button>
      </div>}
      <SortableItems items={items} itemId={(item) => item.id} itemName={(item) => item.title}
        root={root} animated={animated} strategy={rectSortingStrategy} onReorder={(next) => onLayoutChange?.(next)}>
        {(duration) => (
          <ul role="list" aria-label={props['aria-label']} className="grid grid-cols-1 gap-3 @xl:grid-cols-6">
            {items.map((item) => (
              <Tile key={item.id} item={item} editing={arranging && !!onLayoutChange} duration={duration}
                resize={(size) => onLayoutChange?.(items.map((entry) => entry.id === item.id ? { ...entry, size } : entry))}>
                {renderItem(item, item.size)}
              </Tile>
            ))}
          </ul>
        )}
      </SortableItems>
    </div>
  )
}
