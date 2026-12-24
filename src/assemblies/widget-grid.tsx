// A responsive bento grid of dashboard widgets that can be lifted, dragged, and resized directly across 2 to 6 columns.
// Adapted from Kokonut UI Widget Grid 3.0.0 (MIT, https://kokonutui.com/r/bento-grid.json), credited in THIRD_PARTY.md.
// Uses Sigrid theme tokens, icons, focus rings, motion settings, RTL gestures, R4 surface tracking and localized words.
'use client'

/**
 * @author: @dorianbaffier
 * @description: Widget Grid
 * @version: 3.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import * as React from 'react'
import { Icon, type IconName } from '../icons'
import { GripVertical } from '../internal/chrome-glyphs'
import { trackSurface } from '../internal/surfaces'
import { watchEllipsis } from '../internal/typography'
import {
  COLUMNS,
  GAP,
  NARROW_COLUMNS,
  clampRowHeight,
  narrowSpan,
  normalizeWidgets,
  sizeForSpan,
  type WidgetSize,
} from '../internal/widget-grid-engine'
import { FOCUS_RING, FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { useWidgetGridController, type CellMotion } from './widget-grid-controller'

export { sizeForSpan, type WidgetSize }

export type WidgetGridItem = {
  /** Stable unique key, also used to save the layout. */
  id: string
  title: string
  icon?: IconName
  /** Width in columns of the 6-column grid (2 to 6). Takes precedence over `size` when set. */
  span?: number | undefined
  /** Preferred detail level when `span` is omitted (`small` → 2, `medium` → 4, `large` → 6). Kept in sync on layout changes. */
  size?: WidgetSize | undefined
}

export type WidgetGridProps<Item extends WidgetGridItem> = {
  'aria-label': string
  /** Cards in reading order. Keep these in app state to retain the person's arrangement. */
  items: readonly Item[]
  /** Receives the complete new order and updated `span` / `size` on every live move or resize. Omit for a fixed dashboard. */
  onLayoutChange?: ((items: Item[]) => void) | undefined
  /** Card body at the active detail level (`sizeForSpan(span, narrow)`), inside the shared raised surface. */
  renderItem: (item: Item, size: WidgetSize) => React.ReactNode
  /** Height of one grid row in pixels (default 176, minimum 48). */
  rowHeight?: number | undefined
  /** Heading level used for each widget title (default 3). */
  headingLevel?: 2 | 3 | 4 | undefined
  /** Springs for lift, tilt, throw and FLIP stagger, and the content cross-fade (follows MotionProvider by default). */
  animated?: boolean | undefined
}

const WIDE_SPAN_CLASS: Readonly<Record<number, string>> = {
  2: '@xl/wg:col-span-2',
  3: '@xl/wg:col-span-3',
  4: '@xl/wg:col-span-4',
  5: '@xl/wg:col-span-5',
  6: '@xl/wg:col-span-6',
}

const NARROW_SPAN_CLASS: Readonly<Record<1 | 2, string>> = {
  1: 'col-span-1',
  2: 'col-span-2',
}

function matchesFocusVisible(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false
  }
  try {
    return target.matches(':focus-visible')
  } catch {
    return false
  }
}

interface CellProps<Item extends WidgetGridItem> {
  item: Item
  span: number
  narrow: boolean
  editable: boolean
  lifted: boolean
  dimmed: boolean
  headingLevel: 2 | 3 | 4
  reduceMotion: boolean
  crossfadeSec: number
  crossfadeEase: readonly [number, number, number, number]
  cellMotion: CellMotion
  instructionsId: string
  renderItem: (item: Item, size: WidgetSize) => React.ReactNode
  registerCell: (id: string, el: HTMLLIElement | null) => void
  registerGrip: (id: string, el: HTMLButtonElement | null) => void
  isTouchPress: (id: string) => boolean
  onPressStart: (e: React.PointerEvent<HTMLLIElement>, id: string) => void
  onGripPointerDown: (e: React.PointerEvent<HTMLButtonElement>, id: string) => void
  onGripKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => void
  onGripBlur: (id: string) => void
  onResizePointerDown: (e: React.PointerEvent<HTMLButtonElement>, id: string) => void
  onResizeKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => void
  onPointChange: (id: string, on: boolean) => void
}

function WidgetCell<Item extends WidgetGridItem>({
  item,
  span,
  narrow,
  editable,
  lifted,
  dimmed,
  headingLevel,
  reduceMotion,
  crossfadeSec,
  crossfadeEase,
  cellMotion,
  instructionsId,
  renderItem,
  registerCell,
  registerGrip,
  isTouchPress,
  onPressStart,
  onGripPointerDown,
  onGripKeyDown,
  onGripBlur,
  onResizePointerDown,
  onResizeKeyDown,
  onPointChange,
}: CellProps<Item>) {
  const words = useWords().widgetGrid
  const id = item.id
  const size = sizeForSpan(span, narrow)
  const columns = narrow ? NARROW_COLUMNS : COLUMNS
  const shownSpan = narrow ? narrowSpan(span) : span
  const sizeLabel = words[size]
  const Title = `h${headingLevel}` as 'h2' | 'h3' | 'h4'

  const tileRef = React.useRef<HTMLLIElement | null>(null)
  const setTileRef = React.useCallback(
    (el: HTMLLIElement | null) => {
      tileRef.current = el
      registerCell(id, el)
    },
    [id, registerCell],
  )
  const setGripRef = React.useCallback(
    (el: HTMLButtonElement | null) => {
      registerGrip(id, el)
    },
    [id, registerGrip],
  )

  React.useEffect(() => {
    const el = tileRef.current
    if (!el) return
    return trackSurface(el)
  }, [])

  const handleFocus = (e: React.FocusEvent<HTMLLIElement>) => {
    if (editable && matchesFocusVisible(e.target)) {
      onPointChange(id, true)
    }
  }
  const handleBlur = (e: React.FocusEvent<HTMLLIElement>) => {
    if (editable && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
      onPointChange(id, false)
    }
  }
  // Long-pressing with a finger would otherwise open the system menu (including Safari/iOS where contextmenu is MouseEvent).
  const handleContextMenu = (e: React.MouseEvent<HTMLLIElement>) => {
    if (!editable) return
    const pointerType = (e.nativeEvent as { pointerType?: string }).pointerType
    if (lifted || isTouchPress(id) || pointerType === 'touch') {
      e.preventDefault()
    }
  }

  return (
    // Long press is a pointer shortcut; the grip button is the accessible control.
    <motion.li
      ref={setTileRef}
      data-slot="widget-tile"
      data-size={size}
      data-span={span}
      data-lifted={lifted ? '' : undefined}
      data-dimmed={dimmed ? '' : undefined}
      className={cn(
        'group/cell relative min-w-0',
        NARROW_SPAN_CLASS[narrowSpan(span)],
        WIDE_SPAN_CLASS[span] ?? '@xl/wg:col-span-2',
        editable && 'select-none',
        lifted && 'z-20',
      )}
      onBlur={handleBlur}
      onContextMenu={handleContextMenu}
      onFocus={handleFocus}
      onPointerDown={editable ? (e) => onPressStart(e, id) : undefined}
      onPointerEnter={editable ? (e) => e.pointerType === 'mouse' && onPointChange(id, true) : undefined}
      onPointerLeave={editable ? (e) => e.pointerType === 'mouse' && onPointChange(id, false) : undefined}
      style={{ x: cellMotion.x, y: cellMotion.y, z: cellMotion.z, rotateX: cellMotion.rotateX, rotateY: cellMotion.rotateY }}
    >
      {/* Surface: scaled by its springs while a resize settles (origin-top-left matches offsetLeft FLIP math). */}
      <motion.div
        data-slot="widget-surface"
        className={cn(
          'pointer-events-none absolute inset-0 origin-top-left rounded-lg',
          !reduceMotion && 'motion-safe:transition-colors motion-safe:duration-(--motion-t-colour)',
          dimmed ? 'bg-paper ring-1 ring-line ring-inset' : 'bg-raised shadow-xs',
        )}
        style={{ scaleX: cellMotion.scaleX, scaleY: cellMotion.scaleY }}
      >
        {/* Lift shadow, faded in as the tile rises along Z. */}
        <motion.div
          data-slot="widget-lift-shadow"
          className="absolute inset-0 rounded-lg shadow-float"
          style={{ opacity: cellMotion.lift }}
        />
      </motion.div>

      <div data-slot="widget-content" className="relative isolate flex h-full min-w-0 flex-col p-4 pt-3">
        {/* Over the step the body takes under it for its focus rings, so the grip keeps its whole touch area. */}
        <div data-slot="widget-head" className="relative z-1 mb-2 flex h-7 shrink-0 items-center gap-2">
          {item.icon ? (
            <span aria-hidden="true" className="inline-flex shrink-0 items-center text-ink-mute">
              <Icon name={item.icon} className="size-3.5" />
            </span>
          ) : null}
          <Title ref={watchEllipsis} data-slot="widget-title" title={item.title} className="m-0 min-w-0 truncate text-xs font-medium text-ink-soft">
            {item.title}
          </Title>
          {editable ? (
            <button
              ref={setGripRef}
              type="button"
              data-slot="widget-grip"
              data-no-press=""
              aria-describedby={instructionsId}
              aria-label={words.move(item.title, sizeLabel)}
              aria-pressed={lifted}
              className={cn(
                '-me-2 ms-auto flex size-7 shrink-0 cursor-grab touch-none touch-area items-center justify-center rounded-md text-ink-mute',
                !reduceMotion && 'motion-safe:transition-colors motion-safe:duration-(--motion-t-colour)',
                'hover:bg-ink/6 hover:text-ink active:bg-ink/10',
                FOCUS_RING,
                lifted && 'cursor-grabbing bg-ink/8 text-ink',
              )}
              onBlur={() => onGripBlur(id)}
              onKeyDown={(e) => onGripKeyDown(e, id)}
              onPointerDown={(e) => onGripPointerDown(e, id)}
            >
              <GripVertical aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>

        <div data-slot="widget-body" className="relative -mx-1 -mt-1 min-h-0 flex-1 overflow-hidden">
          <AnimatePresence initial={false}>
            {/* The body scrolls when its content is taller than the cell (a long list, a phone's narrow column, a large
                text), and fades on the edge where it goes on. Its one row is at least the cell's height and grows with
                the content, so content set to the foot (`h-full` with `justify-end`) grows downwards into the scroll
                instead of upwards past the top, where nothing could reach it. The scroller reaches one step under the
                body, which hides it, and keeps that step as padding: the pixel by which a tight line's letters stand
                out of its line is not a scroll, and a body that fits shows no fade. The same step at the sides and at
                the top, outside the lines of the content, is the room of the focus ring of a control at the edge. */}
            <motion.div
              key={size}
              data-slot="widget-scroll"
              data-scroll-shade=""
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: crossfadeSec, ease: crossfadeEase }}
              className="absolute inset-x-0 top-0 -bottom-1 grid grid-cols-1 grid-rows-[minmax(max-content,100%)] overflow-y-auto overscroll-held scroll-py-1 px-1 pt-1 pb-1"
            >
              <div className="flex min-h-0 min-w-0 flex-col">{renderItem(item, size)}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {editable ? (
        <button
          type="button"
          data-slot="widget-resize"
          data-no-press=""
          aria-label={words.resize(item.title, shownSpan, columns)}
          className={cn(
            'absolute end-0 bottom-0 flex size-7 cursor-ew-resize touch-none touch-area items-end justify-end rounded-ee-lg p-2 text-ink-mute',
            'opacity-0 focus-visible:opacity-100 group-hover/cell:opacity-100 [@media(hover:none)]:opacity-70',
            !reduceMotion && 'motion-safe:transition-opacity motion-safe:duration-(--motion-t-colour)',
            'hover:text-ink focus-visible:text-accent',
            FOCUS_RING_INSET,
          )}
          onKeyDown={(e) => onResizeKeyDown(e, id)}
          onPointerDown={(e) => onResizePointerDown(e, id)}
        >
          <svg aria-hidden="true" className="size-2.5 rtl:-scale-x-100" fill="none" viewBox="0 0 10 10">
            <circle cx="8.5" cy="3.5" fill="currentColor" r="1.1" />
            <circle cx="6" cy="6" fill="currentColor" r="1.1" />
            <circle cx="3.5" cy="8.5" fill="currentColor" r="1.1" />
          </svg>
        </button>
      ) : null}
    </motion.li>
  )
}

/** A responsive bento grid of widgets with spring-driven drag reorder, live 2-to-6 column resizing, cutting-mat slot guides, and full keyboard support. */
export function WidgetGrid<Item extends WidgetGridItem>({
  items,
  renderItem,
  onLayoutChange,
  rowHeight,
  headingLevel = 3,
  animated,
  ...props
}: WidgetGridProps<Item>) {
  const words = useWords().widgetGrid
  const instructionsId = React.useId()
  const editable = onLayoutChange !== undefined
  const safeRowHeight = clampRowHeight(rowHeight)

  const normalized = React.useMemo(() => normalizeWidgets(items), [items])
  const layoutKey = normalized.map(({ item, span }) => `${item.id}:${span}`).join('|')

  const ctrl = useWidgetGridController({
    normalized,
    layoutKey,
    rowHeight: safeRowHeight,
    editable,
    animated,
    onLayoutChange,
  })

  const slotDots: React.ReactNode[] = []
  if (ctrl.showSlots && ctrl.slotRows > 0) {
    for (let col = 0; col <= ctrl.columnCount; col++) {
      for (let row = 0; row <= ctrl.slotRows; row++) {
        slotDots.push(
          <circle
            key={`${col}:${row}`}
            cx={`${(col / ctrl.columnCount) * 100}%`}
            cy={`${(row / ctrl.slotRows) * 100}%`}
            fill="currentColor"
            r={1.5}
          />,
        )
      }
    }
  }

  return (
    <MotionConfig reducedMotion={ctrl.reduceMotion ? 'always' : 'user'}>
      <div ref={ctrl.wrapRef} data-slot="widget-grid" className="@container/wg w-full min-w-0">
        <div className="relative">
          {slotDots.length > 0 ? (
            <svg
              aria-hidden="true"
              data-slot="widget-slots"
              className="pointer-events-none absolute overflow-visible text-ink-mute/55"
              style={{
                top: -GAP / 2,
                left: -GAP / 2,
                width: `calc(100% + ${GAP}px)`,
                height: `calc(100% + ${GAP}px)`,
              }}
            >
              {slotDots}
            </svg>
          ) : null}
          <ul
            ref={ctrl.gridRef}
            role="list"
            aria-label={props['aria-label']}
            className="relative grid grid-flow-row-dense grid-cols-2 gap-3 @xl/wg:grid-flow-row @xl/wg:grid-cols-6"
            style={{ gridAutoRows: safeRowHeight, perspective: 1400 }}
          >
            {normalized.map(({ item, span }) => (
              <WidgetCell
                key={item.id}
                item={item}
                span={span}
                narrow={ctrl.narrow}
                editable={editable}
                lifted={ctrl.liftedId === item.id}
                dimmed={ctrl.activeId !== null && ctrl.activeId !== item.id}
                headingLevel={headingLevel}
                reduceMotion={ctrl.reduceMotion}
                crossfadeSec={ctrl.crossfadeSec}
                crossfadeEase={ctrl.crossfadeEase}
                cellMotion={ctrl.cellMotion(item.id)}
                instructionsId={instructionsId}
                renderItem={renderItem}
                registerCell={ctrl.registerCell}
                registerGrip={ctrl.registerGrip}
                isTouchPress={ctrl.isTouchPress}
                onPointChange={ctrl.onPointChange}
                onPressStart={ctrl.startPress}
                onGripPointerDown={ctrl.onGripPointerDown}
                onGripKeyDown={ctrl.onGripKeyDown}
                onGripBlur={ctrl.onGripBlur}
                onResizePointerDown={ctrl.startResize}
                onResizeKeyDown={ctrl.onResizeKeyDown}
              />
            ))}
          </ul>
        </div>
        {editable ? (
          <>
            <p className="sr-only" id={instructionsId}>
              {words.instructions}
            </p>
            <p aria-live="assertive" className="sr-only">
              {ctrl.message}
            </p>
          </>
        ) : null}
      </div>
    </MotionConfig>
  )
}
