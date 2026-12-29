// Composable event primitives and localized formatting helpers for `Schedule`: single-day rows (`ScheduleEventItem`),
// continuous multi-day and all-day bars (`ScheduleSpanBar`, also the bars of Timeline rows), and hourly time blocks
// (`ScheduleTimeBlock`).
// Follows Sigrid's calm ADHD-first rules: neutral surfaces, 8px data-colour dots (R10), selection tint (R1),
// logical sides only, and no border+shadow combination (R4).
// With `onDoneChange` a row or a bar also shows a `Checkbox` that marks the event done. The checkbox lies over the
// start of the event, inside its surface, but it is not inside the event's button (a button holds no control): the
// two are siblings in one frame, so ticking it neither selects the event nor starts a drag.
// What an event says after its title (the answer to an invitation, then `meta`) is never dropped: where there is no
// room for it, it stays in the text for screen readers and in the title's hint. The answer also has a mark of its own
// shape after the title, so it reads in a narrow column without the word and without colour.
import * as React from 'react'
import { Icon, type IconName } from '../icons'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Checkbox } from '../primitives/checkbox'
import { Dot } from '../primitives/dot'
import { AvatarGroup } from '../components/avatar-group'
import { useWords, type Words } from '../words'
import type { WeekDay } from '../internal/week-start'
import {
  addDays,
  parseScheduleDate,
  timelineDates,
  weekDays,
  type ScheduleEvent,
  type ScheduleEventResponse,
  type ScheduleEventTone,
  type ScheduleJoinLink,
  type SchedulePerson,
  type ScheduleView,
} from './schedule-model'

/** MIME type carried by a dragged `Schedule` event (its `id`). */
export const SCHEDULE_EVENT_TYPE = 'application/x-sigrid-schedule-event'

/** An empty calendar slot clicked by the user (to open a create-event flow). */
export type ScheduleSlot = {
  /** Calendar date (`YYYY-MM-DD`). */
  readonly date: string
  /** Local start time (`HH:mm`), present for timed Week/Day slots. */
  readonly startTime?: string | undefined
  /** Local end time (`HH:mm`), present for timed Week/Day slots. */
  readonly endTime?: string | undefined
  /** True for Month day cells, Week/Day all-day strip slots and Timeline cells. */
  readonly allDay: boolean
  /** Id of the row of a Timeline cell: `null` on the row of events that name no row, absent in the other views. */
  readonly row?: string | null | undefined
}

/** Context supplied to `Schedule.renderEvent` for each rendered event occurrence. */
export type ScheduleRenderContext<T extends ScheduleEvent = ScheduleEvent> = {
  readonly view: ScheduleView
  readonly kind: 'single' | 'span' | 'timed'
  readonly selected: boolean
  readonly compact: boolean
  readonly continuesBefore: boolean
  readonly continuesAfter: boolean
  readonly dayIndex?: number | undefined
  readonly totalDays?: number | undefined
  readonly defaultNode: React.ReactNode
  readonly event: T
}

/**
 * The checkbox that marks an event done occupies the leading edge of its row.
 * On a phone the row reserves a 44px square and clips the extended hit area to it,
 * so the next row and the event itself still receive their own presses.
 */
function ScheduleDoneCheck({
  done,
  label,
  onDoneChange,
  wide = false,
  className,
}: {
  done: boolean
  label: string | undefined
  onDoneChange: (done: boolean) => void
  wide?: boolean | undefined
  className?: string | false | undefined
}) {
  return (
    <span
      data-slot="schedule-event-done"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        'absolute inset-y-0 start-0 z-10 flex select-none items-center justify-center pointer-coarse:overflow-hidden',
        wide ? 'w-9' : 'w-7',
        'pointer-coarse:w-11',
        className,
      )}
    >
      <Checkbox
        checked={done}
        aria-label={label}
        className="after:-inset-0.5"
        onCheckedChange={(next) => onDoneChange(next === true)}
      />
    </span>
  )
}

/**
 * The name of the done checkbox: the one given, else «Complete …» from a title that is plain text, else from the name
 * the caller gave the event's button.
 */
function useDoneLabel(title: React.ReactNode, doneLabel: string | undefined, ariaLabel: string | undefined): string | undefined {
  const words = useWords().schedule
  if (doneLabel !== undefined) return doneLabel
  if (typeof title === 'string') return words.complete(title)
  return ariaLabel ? words.complete(ariaLabel) : undefined
}

const RESPONSE_ICON = {
  pending: 'waiting',
  tentative: 'help',
  declined: 'close',
} as const satisfies Record<ScheduleEventResponse, IconName>

/** The mark of an answer that is not a yes. The words beside it say it to a screen reader, so the mark is hidden from it. */
function ResponseMark({ response, className }: { response: ScheduleEventResponse | undefined; className?: string | false | undefined }) {
  const words = useWords().schedule
  if (!response) return null
  return (
    <span
      aria-hidden="true"
      data-slot="schedule-event-response"
      title={words.responses[response]}
      className={cn('inline-flex h-4 shrink-0 items-center', response === 'declined' && 'text-ink-mute', className)}
    >
      <Icon name={RESPONSE_ICON[response]} className="size-3.5" />
    </span>
  )
}

/** The answer to an invitation, then the event's own detail, on one line («Maybe · Room 2»). Empty when there is neither. */
export function scheduleDetail(words: Words['schedule'], response: ScheduleEventResponse | undefined, meta: string | undefined): string {
  return [response && words.responses[response], meta].filter(Boolean).join(' · ')
}

/** What follows the title of an event, and the hint on the title, which says both in full. */
function useEventDetail(title: React.ReactNode, response: ScheduleEventResponse | undefined, meta: React.ReactNode) {
  const words = useWords().schedule
  const text = scheduleDetail(words, response, typeof meta === 'string' ? meta : undefined)
  const detail: React.ReactNode = !meta || typeof meta === 'string'
    ? text
    : response ? <>{words.responses[response]} · {meta}</> : meta
  const hint = typeof title !== 'string' ? undefined : text ? words.titleWithMeta(title, text) : title
  return { detail, hint }
}

export type ScheduleEventItemProps = {
  /** Event title. */
  title: React.ReactNode
  /** Optional formatted start time or time range (e.g. `9:30 AM` or `09:30 – 10:30`). */
  time?: string | undefined
  /** User/calendar colour (`COLORS` hex), shown as an 8px dot (R10). */
  color?: string | undefined
  /** Semantic dot tone when `color` is absent. */
  tone?: ScheduleEventTone | undefined
  /** Optional secondary detail (location, calendar name). A `compact` row and one under 22rem keep it for screen readers. */
  meta?: React.ReactNode
  /** Answer to an invitation when it is not a yes: a mark after the title and its word before `meta`. */
  response?: ScheduleEventResponse | undefined
  /** Trailing content (badge or status). */
  trailing?: React.ReactNode
  /** Completed or cancelled state. */
  done?: boolean | undefined
  /** Selected state (R1). */
  selected?: boolean | undefined
  /** Density of the row: `compact` inside Month cells, `comfortable` in Agenda and day panels. */
  size?: 'compact' | 'comfortable' | undefined
  /**
   * Called with the new state when the person ticks the checkbox drawn before the event (checked when `done`). The
   * checkbox sits over the start of the row but outside its button, in a frame that holds both: ticking it does not
   * call `onClick` and does not start a drag. Absent: no checkbox, and the row is its button alone.
   */
  onDoneChange?: ((done: boolean) => void) | undefined
  /**
   * Accessible name of the done checkbox. Absent: «Complete …» (`words.schedule.complete`) with `title` when it is
   * text, else with `aria-label`; give it when neither is text.
   */
  doneLabel?: string | undefined
  onClick?: ((e: React.MouseEvent<HTMLButtonElement>) => void) | undefined
  draggable?: boolean | undefined
  onDragStart?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  onDragEnd?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  'aria-label'?: string | undefined
  className?: string | undefined
}

/** Single-day event row for Month cells, Agenda lists and companion panels. */
export function ScheduleEventItem({
  title,
  time,
  color,
  tone = 'accent',
  meta,
  response,
  trailing,
  done = false,
  selected = false,
  size = 'compact',
  onDoneChange,
  doneLabel,
  onClick,
  draggable,
  onDragStart,
  onDragEnd,
  'aria-label': ariaLabel,
  className,
}: ScheduleEventItemProps) {
  const isCompact = size === 'compact'
  const checkLabel = useDoneLabel(title, doneLabel, ariaLabel)
  const { detail, hint } = useEventDetail(title, response, meta)
  const button = (
    <button
      type="button"
      data-slot="schedule-event-item"
      data-selected={selected || undefined}
      data-done={done || undefined}
      data-response={response}
      aria-pressed={selected}
      aria-label={ariaLabel}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      // `relative`: the text kept for screen readers is out of the flow, and must scroll with its row.
      className={cn(
        '@container/schedule-item group relative flex w-full min-w-0 touch-manipulation select-none items-center gap-2 rounded-md text-start transition-none',
        isCompact ? 'h-6 px-2 text-xs pointer-coarse:min-h-8' : 'min-h-10 px-3 py-2 text-sm pointer-coarse:min-h-11',
        onDoneChange && (isCompact ? 'ps-7' : 'ps-9'),
        onDoneChange && 'pointer-coarse:min-h-11 pointer-coarse:ps-11',
        draggable && 'cursor-grab active:cursor-grabbing',
        selected ? 'bg-selected text-selected-ink' : 'text-ink hover:bg-ink/6 active:bg-ink/10',
        FOCUS_RING_INSET,
        className,
      )}
    >
      <Dot color={color} tone={tone} />
      {time ? (
        <span className={cn('shrink-0 tabular-nums', isCompact ? 'text-2xs' : 'text-xs', selected ? 'text-selected-ink' : 'text-ink-mute')}>
          {time}
        </span>
      ) : null}
      <span title={hint} className={cn('min-w-0 flex-1 truncate font-medium', (done || response === 'declined') && 'line-through text-ink-mute')}>
        {title}
      </span>
      <ResponseMark response={response} />
      {detail ? (
        <span className={isCompact ? 'sr-only' : cn('max-w-44 shrink-0 truncate text-xs @max-[22rem]/schedule-item:sr-only', selected ? 'text-selected-ink' : 'text-ink-mute')}>
          {detail}
        </span>
      ) : null}
      {trailing ? <span className="ms-auto flex shrink-0 items-center gap-1">{trailing}</span> : null}
    </button>
  )
  if (!onDoneChange) return button
  return (
    <div data-slot="schedule-event-frame" className="relative flex w-full min-w-0">
      <ScheduleDoneCheck done={done} label={checkLabel} onDoneChange={onDoneChange} wide={!isCompact} />
      {button}
    </div>
  )
}

export type ScheduleSpanBarProps = {
  /** Event title. */
  title: React.ReactNode
  /** Optional short label beside the title (start time or «Day 2 of 4»). */
  detail?: string | undefined
  /**
   * Optional secondary detail after the title (room, location), quieter than it. It takes only the room the title
   * leaves and is cut short first, so the title keeps its place; a bar under 72px wide with `markWhenNarrow` hides it.
   */
  meta?: React.ReactNode
  /** Answer to an invitation when it is not a yes: a mark after the title and its word before `meta`. */
  response?: ScheduleEventResponse | undefined
  /** User/calendar colour (`COLORS` hex), shown as an 8px dot (R10). */
  color?: string | undefined
  /** Semantic dot tone when `color` is absent. */
  tone?: ScheduleEventTone | undefined
  /** Completed or cancelled state. */
  done?: boolean | undefined
  /** Selected state (R1). */
  selected?: boolean | undefined
  /** Event continues from an earlier week row: flattens the start corners. */
  continuesBefore?: boolean | undefined
  /** Event continues into the next week row: flattens the end corners. */
  continuesAfter?: boolean | undefined
  /**
   * Inside a `@container` under 72px wide the bar keeps only its dot (or the mark that it continues), centred: for
   * a Timeline bar a day wide. The title is then not drawn, so give the bar its `aria-label`.
   */
  markWhenNarrow?: boolean | undefined
  /**
   * With `markWhenNarrow`, the room free after the bar, in widths of the bar: a bar too narrow for its title writes it
   * there, on the bar's own ground, and a press on it is a press on the bar. Absent, or 0: the bar keeps its dot alone.
   */
  roomAfter?: number | undefined
  /**
   * Called with the new state when the person ticks the checkbox drawn at the start of the bar (checked when `done`).
   * The checkbox lies over the bar but outside its button, in a frame that holds both: ticking it does not call
   * `onClick` and does not start a drag. With `markWhenNarrow` a bar under 72px wide does not draw it: there is no
   * room beside its dot. Absent: no checkbox, and the bar is its button alone.
   */
  onDoneChange?: ((done: boolean) => void) | undefined
  /**
   * Accessible name of the done checkbox. Absent: «Complete …» (`words.schedule.complete`) with `title` when it is
   * text, else with `aria-label`; give it when neither is text.
   */
  doneLabel?: string | undefined
  onClick?: ((e: React.MouseEvent<HTMLButtonElement>) => void) | undefined
  draggable?: boolean | undefined
  onDragStart?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  onDragEnd?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  'aria-label'?: string | undefined
  className?: string | undefined
}

/** Continuous horizontal bar for all-day and multi-day events across one or more columns. */
export function ScheduleSpanBar({
  title,
  detail,
  meta,
  response,
  color,
  tone = 'accent',
  done = false,
  selected = false,
  continuesBefore = false,
  continuesAfter = false,
  markWhenNarrow = false,
  roomAfter = 0,
  onDoneChange,
  doneLabel,
  onClick,
  draggable,
  onDragStart,
  onDragEnd,
  'aria-label': ariaLabel,
  className,
}: ScheduleSpanBarProps) {
  const hideWhenNarrow = markWhenNarrow && '@max-[4.5rem]:hidden'
  const checkLabel = useDoneLabel(title, doneLabel, ariaLabel)
  const { detail: metaText, hint } = useEventDetail(title, response, meta)
  const struck = done || response === 'declined'
  const button = (
    <button
      type="button"
      data-slot="schedule-span-bar"
      data-selected={selected || undefined}
      data-done={done || undefined}
      data-response={response}
      data-continues-before={continuesBefore || undefined}
      data-continues-after={continuesAfter || undefined}
      aria-pressed={selected}
      aria-label={ariaLabel}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      className={cn(
        'flex h-6 w-full min-w-0 touch-manipulation select-none items-center gap-2 rounded-md px-2 text-start text-xs pointer-coarse:min-h-7',
        continuesBefore && 'rounded-s-none ps-2',
        continuesAfter && 'rounded-e-none pe-2',
        onDoneChange && 'ps-7 pointer-coarse:min-h-11 pointer-coarse:ps-11',
        markWhenNarrow && '@max-[4.5rem]:justify-center @max-[4.5rem]:px-0',
        roomAfter > 0 && 'relative',
        draggable && 'cursor-grab active:cursor-grabbing',
        selected ? 'bg-selected text-selected-ink shadow-xs' : 'bg-raised text-ink shadow-xs hover:bg-paper-2 active:bg-selected',
        FOCUS_RING_INSET,
        className,
      )}
    >
      {continuesBefore ? (
        <Icon name="back" className="size-3.5 text-ink-mute" />
      ) : (
        <Dot color={color} tone={tone} />
      )}
      <span title={hint} data-slot="schedule-span-bar-title" className={cn('min-w-0', !metaText && 'flex-1', 'truncate font-medium', struck && 'line-through text-ink-mute', hideWhenNarrow)}>
        {title}
      </span>
      <ResponseMark response={response} className={hideWhenNarrow} />
      {metaText ? (
        <span
          data-slot="schedule-span-bar-meta"
          className={cn('min-w-0 flex-1 truncate', selected ? 'text-selected-ink' : 'text-ink-mute', hideWhenNarrow)}
        >
          {metaText}
        </span>
      ) : null}
      {detail ? (
        <span className={cn('shrink-0 text-2xs tabular-nums', selected ? 'text-selected-ink' : 'text-ink-mute', hideWhenNarrow)}>
          {detail}
        </span>
      ) : null}
      {continuesAfter ? <Icon name="chevron" className={cn('size-3.5 text-ink-mute rtl:-scale-x-100', hideWhenNarrow)} /> : null}
      {markWhenNarrow && roomAfter > 0 ? (
        <span
          data-slot="schedule-span-bar-beside"
          style={{ maxWidth: `${roomAfter * 100}%` }}
          className={cn('absolute inset-y-0 start-full hidden items-center ps-1 font-medium @max-[4.5rem]:flex', struck ? 'text-ink-mute line-through' : 'text-ink')}
        >
          <span className="truncate rounded-sm bg-paper px-1">{title}</span>
          <ResponseMark response={response} className="rounded-sm bg-paper" />
        </span>
      ) : null}
    </button>
  )
  if (!onDoneChange) return button
  return (
    <div data-slot="schedule-event-frame" className="relative flex w-full min-w-0">
      <ScheduleDoneCheck done={done} label={checkLabel} onDoneChange={onDoneChange} className={hideWhenNarrow} />
      {button}
    </div>
  )
}

const SAFE_JOIN_HREF = /^(?:https?:\/\/|mailto:|\/|#)/i

/** Validates an event join URL so untrusted schemes (`javascript:`, `data:`) are never rendered in `href`. */
export function safeScheduleHref(href: string | undefined): string | null {
  if (!href) return null
  const trimmed = href.trim()
  return SAFE_JOIN_HREF.test(trimmed) ? trimmed : null
}

/** Sibling online-meeting join control shared across timed blocks, Agenda rows and the Day details panel. */
export function ScheduleJoinControl({
  join,
  onJoin,
  words,
  mode,
}: {
  join: ScheduleJoinLink
  onJoin?: (() => void) | undefined
  words: Words['schedule']
  mode: 'block' | 'row' | 'panel'
}) {
  const href = safeScheduleHref(join.href)
  if (!href && !onJoin) return null
  const shortLabel = words.join ?? 'Join'
  const fullLabel = join.label
    ? (words.joinOn ? words.joinOn(join.label) : `${shortLabel} · ${join.label}`)
    : shortLabel
  const className = mode === 'block'
    ? cn(
        'pointer-coarse:hidden ms-auto inline-flex h-5 max-w-full min-w-0 items-center gap-1 overflow-hidden rounded-sm border border-line bg-paper px-2 text-2xs font-medium text-ink hover:bg-paper-2 active:bg-selected',
        FOCUS_RING_INSET,
      )
    : cn(
        'inline-flex min-h-(--control-sm) max-w-full min-w-0 touch-manipulation items-center justify-center gap-2 overflow-hidden rounded-md border border-line bg-paper px-3 text-xs font-medium text-ink hover:bg-paper-2 active:bg-selected pointer-coarse:min-h-(--touch-target)',
        mode === 'panel' ? 'w-full' : 'shrink-0',
        FOCUS_RING_INSET,
      )
  const content = mode === 'block' ? (
    <>
      <Icon name="video" className="size-3.5 shrink-0" />
      <span className="hidden truncate @[6.5rem]/time-block:inline @[16rem]/time-block:hidden">{shortLabel}</span>
      <span className="hidden truncate @[16rem]/time-block:inline">{fullLabel}</span>
    </>
  ) : (
    <>
      <Icon name="video" className="size-4 shrink-0" />
      <span className="truncate">{mode === 'panel' ? fullLabel : shortLabel}</span>
    </>
  )
  if (href && !onJoin) {
    const external = !href.startsWith('#')
    return (
      <a
        href={href}
        data-slot="schedule-event-join"
        aria-label={fullLabel}
        title={fullLabel}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        onClick={(e) => e.stopPropagation()}
        className={className}
      >
        {content}
      </a>
    )
  }
  return (
    <button
      type="button"
      data-slot="schedule-event-join"
      aria-label={fullLabel}
      title={fullLabel}
      onClick={(e) => {
        e.stopPropagation()
        onJoin?.()
      }}
      className={className}
    >
      {content}
    </button>
  )
}

export type ScheduleTimeBlockProps = {
  /** Event title. */
  title: React.ReactNode
  /** Formatted time range (e.g. `9:30 AM – 10:45 AM`). */
  timeRange: string
  /** Optional formatted start time shown in compact mode (defaults to `timeRange`). */
  startTime?: string | undefined
  /** User/calendar colour (`COLORS` hex), shown as an 8px dot (R10). */
  color?: string | undefined
  /** Semantic dot tone when `color` is absent. */
  tone?: ScheduleEventTone | undefined
  /** Optional secondary detail (room, location). On one line it is drawn from 16rem, on more from 8rem; narrower, it is kept for screen readers. */
  meta?: React.ReactNode
  /** Answer to an invitation when it is not a yes: a mark after the title and its word before `meta`. */
  response?: ScheduleEventResponse | undefined
  /** Optional participants shown as a compact `AvatarGroup` on roomy blocks (`lines` >= 2). */
  people?: readonly SchedulePerson[] | undefined
  /** Optional online meeting link or action rendered as a sibling control outside the block's selection button. */
  join?: ScheduleJoinLink | undefined
  /** Called when the block's join control is activated. */
  onJoin?: (() => void) | undefined
  /** Completed or cancelled state. */
  done?: boolean | undefined
  /** Selected state (R1). */
  selected?: boolean | undefined
  /** True for short durations (<= 35 min): renders title and start time on a single compact line. */
  compact?: boolean | undefined
  /**
   * Line budget matching the block's height (`1` single compact line, `2` title over inline time and detail for
   * 45–60 min slots, `3` stacked title, time and detail for 75+ min slots). Absent: `1` when `compact`, else `3`.
   */
  lines?: 1 | 2 | 3 | undefined
  /**
   * Lines the title may take where the block is narrower than 8rem and shows it alone (`lines` 2 or 3): `2` for a block
   * tall enough for two and that no later block lies over. Default `1`, cut with an ellipsis.
   */
  titleLines?: 1 | 2 | undefined
  onClick?: ((e: React.MouseEvent<HTMLButtonElement>) => void) | undefined
  draggable?: boolean | undefined
  onDragStart?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  onDragEnd?: ((e: React.DragEvent<HTMLButtonElement>) => void) | undefined
  /** Pointer down on the bottom resize handle (enabled when `Schedule.onEventResize` is provided). */
  onResizeStart?: ((e: React.PointerEvent<HTMLDivElement>) => void) | undefined
  /** Keyboard resize step (`-1` shorter, `+1` longer) on ArrowUp/ArrowDown of the resize separator. */
  onResizeStep?: ((deltaSteps: -1 | 1) => void) | undefined
  /** Live duration and limits in minutes for a resizable block. */
  duration?: { minutes: number; min: number; max: number } | undefined
  /** Accessible label for the bottom resize handle. */
  resizeLabel?: string | undefined
  'aria-label'?: string | undefined
  className?: string | undefined
}

/**
 * Positioned timed event card inside a Week or Day hourly grid column. Narrower than 8rem it shows its title alone at
 * its top (with the mark of `response`), the time and the detail kept for screen readers.
 */
export function ScheduleTimeBlock({
  title,
  timeRange,
  startTime,
  color,
  tone = 'accent',
  meta,
  response,
  people,
  join,
  onJoin,
  done = false,
  selected = false,
  compact = false,
  lines,
  titleLines = 1,
  onClick,
  draggable,
  onDragStart,
  onDragEnd,
  onResizeStart,
  onResizeStep,
  duration,
  resizeLabel,
  'aria-label': ariaLabel,
  className,
}: ScheduleTimeBlockProps) {
  const words = useWords().schedule
  const { detail, hint } = useEventDetail(title, response, meta)
  const struck = done || response === 'declined'
  const showResize = Boolean(onResizeStart || onResizeStep)
  const layout: 1 | 2 | 3 = compact ? 1 : (lines ?? 3)
  const showPeople = layout === 3 && Boolean(people && people.length > 0)
  const showJoin = layout >= 2 && Boolean(join && (safeScheduleHref(join.href) || onJoin))
  const hasFooter = showPeople || showJoin
  const textLayout: 1 | 2 | 3 = hasFooter ? (layout === 3 ? 2 : 1) : layout
  // A block narrower than 8rem (a share of a day column) shows its title alone, at the top: the time and the detail
  // go first (still said to a screen reader), so the title has the whole line, and a block laid over the lower part
  // of this one hides no text of it.
  const secondary = '@max-[8rem]/time-block:sr-only'
  // There, alone, it may take a second line (`titleLines`), its dot by the first.
  const titleWraps = titleLines === 2 && textLayout > 1 ? '@max-[8rem]/time-block:line-clamp-2 @max-[8rem]/time-block:whitespace-normal @max-[8rem]/time-block:wrap-break-word' : undefined
  return (
    <div
      data-slot="schedule-time-block"
      data-selected={selected || undefined}
      data-compact={layout === 1 || undefined}
      data-lines={layout}
      className={cn(
        '@container/time-block relative flex h-full w-full flex-col overflow-hidden rounded-md',
        hasFooter && (selected ? 'bg-selected text-selected-ink shadow-xs' : 'bg-raised text-ink shadow-xs'),
        className,
      )}
    >
      <button
        type="button"
        data-slot="schedule-time-block-trigger"
        data-done={done || undefined}
        data-response={response}
        aria-pressed={selected}
        aria-label={ariaLabel}
        draggable={draggable}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onClick={onClick}
        className={cn(
          'flex w-full min-w-0 touch-manipulation select-none flex-col items-stretch overflow-hidden text-start',
          hasFooter
            ? 'min-h-0 flex-1 justify-start gap-0.5 rounded-t-md px-2 pt-1 pb-0.5 hover:bg-ink/4 active:bg-ink/8'
            : cn(
                'h-full rounded-md',
                textLayout === 1 ? 'justify-center px-2 py-0' : textLayout === 2 ? 'justify-center gap-0.5 px-2 py-0.5 @max-[8rem]/time-block:justify-start' : 'gap-0.5 px-2 py-2',
                selected ? 'bg-selected text-selected-ink shadow-xs' : 'bg-raised text-ink shadow-xs hover:bg-paper-2 active:bg-selected',
              ),
          draggable && 'cursor-grab active:cursor-grabbing',
          FOCUS_RING_INSET,
        )}
      >
        {textLayout === 1 ? (
          <span className="flex min-w-0 shrink-0 items-center gap-2 text-2xs leading-4">
            <Dot color={color} tone={tone} />
            <span title={hint} className={cn('min-w-0 truncate font-medium', struck && 'line-through text-ink-mute')}>{title}</span>
            <ResponseMark response={response} />
            {detail ? (
              <span className={cn('min-w-0 flex-1 truncate @max-[16rem]/time-block:sr-only', selected ? 'text-selected-ink' : 'text-ink-mute')}>{detail}</span>
            ) : null}
            {/* Beside the title on its one line, the start time goes under 10rem: the block's place already says it. */}
            <span className={cn('ms-auto shrink-0 tabular-nums @max-[10rem]/time-block:sr-only', selected ? 'text-selected-ink' : 'text-ink-mute')}>
              {startTime ?? timeRange}
            </span>
          </span>
        ) : textLayout === 2 ? (
          <>
            <span className="flex min-w-0 shrink-0 items-start gap-2 text-xs leading-4">
              <span className="flex h-4 shrink-0 items-center">
                <Dot color={color} tone={tone} />
              </span>
              <span title={hint} className={cn('min-w-0 truncate font-medium', titleWraps, struck && 'line-through text-ink-mute')}>{title}</span>
              <ResponseMark response={response} />
            </span>
            <span className={cn('shrink-0 truncate ps-4 text-2xs leading-4 tabular-nums', selected ? 'text-selected-ink' : 'text-ink-mute', secondary)}>
              {detail ? <>{timeRange} · {detail}</> : timeRange}
            </span>
          </>
        ) : (
          <>
            <span className="flex min-w-0 shrink-0 items-start gap-2 text-xs leading-4">
              <span className="flex h-4 shrink-0 items-center">
                <Dot color={color} tone={tone} />
              </span>
              <span title={hint} className={cn('min-w-0 truncate font-medium', titleWraps, struck && 'line-through text-ink-mute')}>{title}</span>
              <ResponseMark response={response} />
            </span>
            <span className={cn('shrink-0 truncate ps-4 text-2xs leading-4 tabular-nums', selected ? 'text-selected-ink' : 'text-ink-mute', secondary)}>
              {timeRange}
            </span>
            {detail ? (
              <span className={cn('shrink-0 truncate ps-4 text-2xs leading-4', selected ? 'text-selected-ink' : 'text-ink-mute', secondary)}>
                {detail}
              </span>
            ) : null}
          </>
        )}
      </button>
      {hasFooter ? (
        <div
          data-slot="schedule-time-block-footer"
          className="flex min-w-0 shrink-0 items-center justify-between gap-1 overflow-hidden px-2 pb-1"
        >
          {showPeople ? (
            <AvatarGroup
              items={people!}
              max={3}
              size="xs"
              surface={selected ? 'quiet' : 'raised'}
              label={words.participants ?? 'Participants'}
              className="hidden shrink-0 @[11.5rem]/time-block:inline-flex"
            />
          ) : null}
          {showJoin ? <ScheduleJoinControl join={join!} onJoin={onJoin} words={words} mode="block" /> : null}
        </div>
      ) : null}
      {showResize ? (
        <div
          role={duration ? 'separator' : 'group'}
          tabIndex={onResizeStep ? 0 : undefined}
          aria-orientation={duration ? 'horizontal' : undefined}
          aria-valuemin={duration?.min}
          aria-valuemax={duration?.max}
          aria-valuenow={duration?.minutes}
          aria-valuetext={duration ? timeRange : undefined}
          aria-keyshortcuts={onResizeStep ? 'ArrowUp ArrowDown' : undefined}
          aria-label={resizeLabel ?? timeRange}
          data-slot="schedule-resize-handle"
          onPointerDown={(e) => {
            e.stopPropagation()
            onResizeStart?.(e)
          }}
          onKeyDown={(e) => {
            if (!onResizeStep) return
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              onResizeStep(-1)
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              onResizeStep(1)
            }
          }}
          className={cn(
            'absolute inset-x-1 bottom-0 z-10 h-2 cursor-ns-resize touch-pinch-zoom rounded-b-md hover:bg-ink/10',
            FOCUS_RING_INSET,
          )}
        />
      ) : null}
    </div>
  )
}

/* ———— Shared drag & localization helpers ———— */

/** Safe check across browsers and DOMStringList implementations. */
export function hasScheduleDragType(e: React.DragEvent): boolean {
  return Array.from(e.dataTransfer?.types ?? []).includes(SCHEDULE_EVENT_TYPE)
}

/** Populates drag data for a `Schedule` event. */
export function startScheduleDrag<T extends ScheduleEvent>(e: React.DragEvent, event: T, canDrag: boolean): void {
  if (!canDrag) return
  e.dataTransfer.setData(SCHEDULE_EVENT_TYPE, event.id)
  e.dataTransfer.setData('text/plain', event.title)
  e.dataTransfer.effectAllowed = 'move'
}

export function dateToLocalDate(isoDate: string): Date {
  const p = parseScheduleDate(isoDate)
  if (!p) return new Date(2026, 0, 1, 12, 0, 0)
  return new Date(p.year, p.month - 1, p.day, 12, 0, 0)
}

/**
 * The days of the weekend where `locale` is spoken (`0` Sunday .. `6` Saturday), as the browser knows them;
 * Saturday and Sunday where it does not say.
 */
function weekendDays(locale: string | undefined): ReadonlySet<number> {
  type WeekInfo = { weekend?: readonly number[] }
  type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo }
  try {
    const resolved = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale) as LocaleWithWeek
    const days = (resolved.getWeekInfo?.() ?? resolved.weekInfo)?.weekend
    // The browser counts Monday 1 .. Sunday 7.
    if (days && days.length > 0) return new Set(days.map((day) => day % 7))
  } catch {
    // A locale the browser does not know: the common weekend.
  }
  return new Set([0, 6])
}

export function makeScheduleFormatters(locale: string | undefined) {
  const yearFmt = new Intl.DateTimeFormat(locale, { year: 'numeric' })
  const monthOnly = new Intl.DateTimeFormat(locale, { month: 'long' })
  const monthYear = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
  const monthShort = new Intl.DateTimeFormat(locale, { month: 'short' })
  const monthDay = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
  const rangeFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' })
  const fullDay = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long' })
  const weekdayNarrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  const weekend = weekendDays(locale)
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })

  const formatTime = (minutes: number) => {
    const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)))
    const h = Math.floor(clamped / 60) % 24
    const m = clamped % 60
    return timeFmt.format(new Date(2026, 0, 1, h, m, 0))
  }

  const formatTimeRange = (startMinutes: number, endMinutes: number) =>
    `${formatTime(startMinutes)} – ${formatTime(endMinutes)}`

  const formatPeriodTitle = (
    anchor: string,
    view: ScheduleView,
    weekStart: WeekDay,
    agendaDays: number,
    timelineDays?: number | undefined,
    /** A narrow frame: the day of Day view in short words, so it fits beside the header's buttons. */
    compact = false,
    /** Active week dates when Week view shows a subset such as a 5-day workweek. */
    visibleWeekDates?: readonly string[] | undefined,
  ): string => {
    if (view === 'year') return yearFmt.format(dateToLocalDate(anchor))
    if (view === 'month' || (view === 'timeline' && timelineDays === undefined)) return monthYear.format(dateToLocalDate(anchor))
    if (view === 'day') return (compact ? shortDay : fullDay).format(dateToLocalDate(anchor))
    const dates = view === 'week'
      ? (visibleWeekDates && visibleWeekDates.length > 0 ? visibleWeekDates : weekDays(anchor, weekStart))
      : view === 'timeline'
        ? timelineDates(anchor, timelineDays)
        : [anchor, addDays(anchor, Math.max(1, agendaDays) - 1)]
    const first = dateToLocalDate(dates[0]!)
    const last = dateToLocalDate(dates[dates.length - 1]!)
    const withRange = rangeFmt as Intl.DateTimeFormat & { formatRange?: (startDate: Date, endDate: Date) => string }
    if (typeof withRange.formatRange === 'function') return withRange.formatRange(first, last)
    return `${monthDay.format(first)} – ${rangeFmt.format(last)}`
  }

  return {
    yearFmt,
    monthOnly,
    monthYear,
    rangeFmt,
    monthShort,
    monthDay,
    fullDay,
    weekdayShort,
    weekdayLong,
    weekdayNarrow,
    weekend,
    formatTime,
    formatTimeRange,
    formatPeriodTitle,
  }
}

export type ScheduleFormatters = ReturnType<typeof makeScheduleFormatters>

export function renderCustomOrDefault<T extends ScheduleEvent>(
  renderEvent: ((event: T, context: ScheduleRenderContext<T>) => React.ReactNode) | undefined,
  ctx: ScheduleRenderContext<T>,
): React.ReactNode {
  return renderEvent ? renderEvent(ctx.event, ctx) : ctx.defaultNode
}
