// Timeline view of `Schedule`: one row for each value of the axis the app chose (a calendar, a room, a person, a
// project) and one column for each date, with every event a continuous bar on its row.
// - The row names stay at the start and the dates at the top while the grid scrolls both ways; a month fits a wide
//   frame, and a narrow one keeps columns a finger wide and scrolls sideways, opening on today.
// - Bars sit on half-day columns: an event that ends in the morning and one that starts in the afternoon of the same
//   day share one lane, and events that overlap on a row stack in lanes that make the row taller.
// - Rows that share a `group` are listed under its heading. Events that name no row go on one trailing row.
// - A click on an empty cell reports its date and row (`onSlotSelect`); on a wide screen without touch a bar is
//   dragged to another date or row (`onEventMove`).
import * as React from 'react'
import { Icon } from '../icons'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Dot } from '../primitives/dot'
import { Empty } from '../components/empty'
import type { Words } from '../words'
import {
  layoutTimelineRows,
  parseScheduleDate,
  type ScheduleEvent,
  type ScheduleRow,
  type ScheduleTimelineRow,
} from './schedule-model'
import {
  SCHEDULE_EVENT_TYPE,
  ScheduleSpanBar,
  dateToLocalDate,
  hasScheduleDragType,
  renderCustomOrDefault,
  startScheduleDrag,
  type ScheduleFormatters,
  type ScheduleRenderContext,
  type ScheduleSlot,
} from './schedule-events'

// Widths in rem: the column of row names (`w-36`, `w-24` when narrow) and the least width of one day.
const LABEL_REM = 9
const LABEL_REM_COMPACT = 6
const DAY_REM = 2.25
const DAY_REM_TOUCH = 2.75

/** The key of the trailing row, the one of events that name no row: not an id an app writes. */
const NO_ROW = '\u0000'

export type TimelineViewProps<T extends ScheduleEvent> = {
  /** Accessible name of the grid: the period shown. */
  label: string
  today: string
  dates: readonly string[]
  rows: readonly ScheduleRow[]
  rowOf?: ((event: T) => string | null | undefined) | undefined
  rowsLabel?: string | undefined
  events: readonly T[]
  selectedEventId: string | null | undefined
  compact: boolean
  /** True with a finger: the day columns keep a touch target's width. */
  touch: boolean
  canDrag: boolean
  fmt: ScheduleFormatters
  words: Words['schedule']
  onEventSelect?: ((event: T) => void) | undefined
  /** Absent: the date headers are not buttons. */
  onDayPress?: ((date: string) => void) | undefined
  onSlotSelect?: ((slot: ScheduleSlot) => void) | undefined
  onDropOnRow: (eventId: string, date: string, row: string | null) => void
  renderEvent?: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined
}

type TimelineGroup<T extends ScheduleEvent> = {
  readonly group: string | undefined
  readonly rows: ScheduleTimelineRow<T>[]
}

/** Consecutive rows under the same heading, in the order given. */
function groupRows<T extends ScheduleEvent>(layout: readonly ScheduleTimelineRow<T>[]): TimelineGroup<T>[] {
  const groups: TimelineGroup<T>[] = []
  for (const item of layout) {
    const group = item.row?.group || undefined
    const last = groups[groups.length - 1]
    if (last && last.group === group) last.rows.push(item)
    else groups.push({ group, rows: [item] })
  }
  return groups
}

export function TimelineView<T extends ScheduleEvent>({
  label,
  today,
  dates,
  rows,
  rowOf,
  rowsLabel,
  events,
  selectedEventId,
  compact,
  touch,
  canDrag,
  fmt,
  words,
  onEventSelect,
  onDayPress,
  onSlotSelect,
  onDropOnRow,
  renderEvent,
}: TimelineViewProps<T>) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const cornerRef = React.useRef<HTMLDivElement>(null)
  const todayRef = React.useRef<HTMLDivElement>(null)
  const [dropCell, setDropCell] = React.useState<{ row: string; date: string } | null>(null)

  const layout = React.useMemo(() => layoutTimelineRows(dates, rows, events, rowOf), [dates, rows, events, rowOf])
  const groups = React.useMemo(() => groupRows(layout), [layout])
  const firstDate = dates[0]
  const dayCount = dates.length

  // Open on today before paint, just after the row names, when the dates shown hold it and overflow the frame.
  React.useLayoutEffect(() => {
    const scroll = scrollRef.current
    const cell = todayRef.current
    if (!scroll || !cell) return
    const frame = scroll.getBoundingClientRect()
    const box = cell.getBoundingClientRect()
    const names = cornerRef.current?.getBoundingClientRect().width ?? 0
    const rtl = getComputedStyle(scroll).direction === 'rtl'
    scroll.scrollLeft += rtl ? box.right - (frame.right - names) : box.left - (frame.left + names)
  }, [firstDate, dayCount, today, compact, touch])

  const isEmpty = rows.length === 0 && layout.every((item) => item.placements.length === 0)
  if (dayCount === 0 || isEmpty) {
    return (
      <div data-slot="schedule-timeline" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Empty fill icon={<Icon name="date" />} title={words.empty} />
      </div>
    )
  }

  const labelRem = compact ? LABEL_REM_COMPACT : LABEL_REM
  const dayRem = compact || touch ? DAY_REM_TOUCH : DAY_REM
  const frameStyle = { minWidth: `${labelRem + dayCount * dayRem}rem` } as React.CSSProperties
  const dayCols = { gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` } as React.CSSProperties
  const halfCols = { gridTemplateColumns: `repeat(${dayCount * 2}, minmax(0, 1fr))` } as React.CSSProperties
  const nameWidth = compact ? 'w-24' : 'w-36'

  return (
    <div data-slot="schedule-timeline" data-compact={compact || undefined} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        ref={scrollRef}
        role="grid"
        aria-label={label}
        aria-rowcount={layout.length + 1}
        aria-colcount={dayCount + 1}
        data-slot="schedule-timeline-scroll"
        className="min-h-0 flex-1 overflow-auto overscroll-contain bg-paper"
      >
        <div style={frameStyle} className="flex w-full flex-col">
          <div role="row" className="sticky top-0 z-30 flex border-b border-line bg-paper-2">
            <div
              ref={cornerRef}
              role="columnheader"
              className={cn(
                'sticky start-0 z-10 flex shrink-0 items-end border-e border-line bg-paper-2 px-(--pad-sm) py-1.5 text-2xs font-medium text-ink-mute',
                nameWidth,
              )}
            >
              <span className="truncate">{rowsLabel}</span>
            </div>
            <div style={dayCols} className="grid min-w-0 flex-1">
              {dates.map((date) => {
                const parts = parseScheduleDate(date)
                const isToday = date === today
                const local = dateToLocalDate(date)
                const face = (
                  <>
                    <span className={cn('text-2xs font-medium uppercase tracking-wide', isToday ? 'text-spot-ink' : 'text-ink-mute')}>
                      {fmt.weekdayShort.format(local)}
                    </span>
                    <span
                      className={cn(
                        'inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                        isToday ? 'bg-spot font-semibold text-spot-foreground' : 'font-medium text-ink',
                      )}
                    >
                      {parts?.day}
                    </span>
                  </>
                )
                return (
                  <div
                    key={date}
                    ref={isToday ? todayRef : undefined}
                    role="columnheader"
                    data-slot="schedule-timeline-day"
                    data-date={date}
                    data-today={isToday || undefined}
                    aria-current={isToday ? 'date' : undefined}
                    className="min-w-0 border-e border-line last:border-e-0"
                  >
                    {onDayPress ? (
                      <button
                        type="button"
                        aria-label={fmt.fullDay.format(local)}
                        onClick={() => onDayPress(date)}
                        className={cn(
                          'flex w-full touch-manipulation flex-col items-center justify-center gap-0.5 py-1.5 hover:bg-ink/6 active:bg-ink/10 pointer-coarse:min-h-11',
                          FOCUS_RING_INSET,
                        )}
                      >
                        {face}
                      </button>
                    ) : (
                      <div className="flex w-full flex-col items-center justify-center gap-0.5 py-1.5">
                        {face}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {groups.map((section, index) => (
            <div key={`${section.group ?? ''}-${index}`} role="rowgroup" aria-label={section.group} data-slot="schedule-timeline-group">
              {section.group ? (
                <div aria-hidden="true" className="flex border-b border-line bg-paper-2">
                  <span className="sticky start-0 max-w-full truncate px-(--pad-sm) py-1 text-2xs font-medium uppercase tracking-wide text-ink-mute">
                    {section.group}
                  </span>
                </div>
              ) : null}
              {section.rows.map((item) => {
                const rowId = item.row?.id ?? null
                const rowKey = rowId ?? NO_ROW
                const rowLabel = item.row?.label ?? words.noRow
                return (
                  <div
                    key={rowKey}
                    role="row"
                    data-slot="schedule-timeline-row"
                    data-row={rowId ?? undefined}
                    className="flex border-b border-line"
                  >
                    <div
                      role="rowheader"
                      className={cn(
                        'sticky start-0 z-20 flex shrink-0 items-center gap-2 border-e border-line bg-paper px-(--pad-sm) py-1.5',
                        nameWidth,
                      )}
                    >
                      {item.row?.color ? <Dot color={item.row.color} /> : null}
                      <span className="flex min-w-0 flex-col">
                        <span className={cn('truncate text-xs font-medium', item.row ? 'text-ink' : 'text-ink-soft')}>{rowLabel}</span>
                        {item.row?.meta ? <span className="truncate text-2xs text-ink-mute">{item.row.meta}</span> : null}
                      </span>
                    </div>

                    <div className="relative min-w-0 flex-1">
                      {/* Background day cells: borders, today, drop targets, click-to-add slots */}
                      <div style={dayCols} className="absolute inset-0 grid">
                        {dates.map((date) => {
                          const isToday = date === today
                          const isDropTarget = dropCell?.row === rowKey && dropCell.date === date
                          return (
                            <div
                              key={date}
                              role="gridcell"
                              data-slot="schedule-timeline-cell"
                              data-date={date}
                              data-today={isToday || undefined}
                              data-drop-target={isDropTarget || undefined}
                              onClick={onSlotSelect ? () => onSlotSelect({ date, allDay: true, row: rowId }) : undefined}
                              onDragOver={(e) => {
                                if (!canDrag || !hasScheduleDragType(e)) return
                                e.preventDefault()
                                e.dataTransfer.dropEffect = 'move'
                                if (!isDropTarget) setDropCell({ row: rowKey, date })
                              }}
                              onDragLeave={(e) => {
                                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropCell(null)
                              }}
                              onDrop={(e) => {
                                if (!canDrag) return
                                const id = e.dataTransfer.getData(SCHEDULE_EVENT_TYPE)
                                setDropCell(null)
                                if (!id) return
                                e.preventDefault()
                                onDropOnRow(id, date, rowId)
                              }}
                              className={cn(
                                'border-e border-line last:border-e-0',
                                isToday && 'bg-ink/3',
                                isDropTarget && 'bg-selected/60',
                              )}
                            />
                          )
                        })}
                      </div>

                      {/* Bars on half-day columns, one grid row for each lane */}
                      <div
                        style={halfCols}
                        className="pointer-events-none relative z-10 grid min-h-(--row-height) content-center gap-y-1 py-1.5"
                      >
                        {item.placements.map((placement) => {
                          const selected = placement.event.id === selectedEventId
                          const defaultNode = (
                            <ScheduleSpanBar
                              title={placement.event.title}
                              color={placement.event.color}
                              tone={placement.event.tone}
                              done={placement.event.done}
                              selected={selected}
                              continuesBefore={placement.continuesBefore}
                              continuesAfter={placement.continuesAfter}
                              draggable={canDrag}
                              onDragStart={(e) => startScheduleDrag(e, placement.event, canDrag)}
                              onDragEnd={() => setDropCell(null)}
                              onClick={(e) => {
                                e.stopPropagation()
                                onEventSelect?.(placement.event)
                              }}
                            />
                          )
                          return (
                            <div
                              key={placement.event.id}
                              style={{
                                gridColumn: `${placement.startHalf + 1} / span ${placement.halves}`,
                                gridRow: placement.lane + 1,
                              }}
                              className="pointer-events-auto min-w-0 px-0.5"
                            >
                              {renderCustomOrDefault(renderEvent, {
                                view: 'timeline',
                                kind: 'span',
                                selected,
                                compact: true,
                                continuesBefore: placement.continuesBefore,
                                continuesAfter: placement.continuesAfter,
                                defaultNode,
                                event: placement.event,
                              })}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
