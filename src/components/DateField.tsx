// Date, date-range and date-time fields on Ark UI's DatePicker (`@ark-ui/react/date-picker`): a field-styled trigger
// button (control height, l2 corners, side padding) that opens Sigrid's `Calendar` in a raised card (l3 corners, lg
// elevation). Two variants (a form can use both), with the same contract as the native fields they
// replace: `DateField` gives and receives `YYYY-MM-DD` (or null), `DateTimeField` `YYYY-MM-DDTHH:mm` in local time
// (or null; the time is switched on with its pill and chosen on two wheels, otherwise 09:00). Only formatting of local dates: nothing
// is converted between time zones (`timeZone` only says which day is today), no «tomorrow». The button takes the `id` of the field's `<label>` (accessible name «Due date», «Reminder») and
// says the value it shows in its description (`usePickerWords`).
// Ark gives: the open state and its dismissal (Esc or a click outside close without choosing, and focus returns to the
// button), the position of the card, focus on the chosen day when it opens, the grid (see `components/calendar.tsx`).
// The card mounts into `OverlayPortal` (as `Select` and `Popover` do) so ancestors with `@container`, `overflow` or
// `transform` never clip it or trap its z-index underneath surrounding content; Zag's focus-trap and `inFloatingOverlay`
// keep it part of any modal sheet or dialog that holds the field.
// The card is not modal, and its keyboard is the toolkit's one contract for a non-modal overlay in a portal
// (`proxyTabFocus` in `internal/overlay.ts`, as `Popover` and a non-modal `Dialog`): Tab from its last stop goes on to
// what follows the field's button on the page, and the card closes because the focus left it; Shift+Tab from its first
// stop goes back to the button, with the card still open; Esc closes it and the focus returns to the button. (Not the
// APG's modal date dialog with a focus trap: the card is a popover of the field, as everywhere else in the toolkit.)
import * as React from 'react'
import { DatePicker, useDatePickerContext } from '@ark-ui/react/date-picker'
import { CalendarDate, getDayOfWeek, getLocalTimeZone, parseDate } from '@internationalized/date'
import { firstUnavailable, unavailableFrom, type RangeUnit } from '../internal/available-dates'
import { Icon } from '../icons'
import { Calendar, calendarWords } from './calendar'
import { DEFAULT_WORDS, useLocale, useWords, type Words } from '../words'
import { Button } from '../primitives/button'
import { WheelPicker } from '../primitives/instruments'
import { useMotionAllowed } from '../internal/motion'
import { resolveFieldVariant, useFieldRow, usePickerWords } from '../internal/field-group'
import { PresentOverlayPortal } from '../internal/portal'
import { useProxyTabFocus } from '../internal/overlay'
import { NARROW, useMedia } from '../internal/media'
import { weekStartOf, type WeekDay } from '../internal/week-start'
import { cn } from '../lib/utils'
import { FOCUS_FIELD } from '../lib/focus'
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_PRESS, PICKER_QUIET, type FieldVariant } from '../lib/field'
import { PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from '../lib/rows'

const DEFAULT_LOCALE = 'en-US'
const longDates = new Map<string, Intl.DateTimeFormat>()
/** One formatter per locale, made once. */
function longDate(locale: string): Intl.DateTimeFormat {
  let made = longDates.get(locale)
  if (!made) {
    made = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    longDates.set(locale, made)
  }
  return made
}

/** `YYYY-MM-DD` → a calendar day; null if the string is not a real date. */
function parseDay(value: string | null | undefined): CalendarDate | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  try {
    return parseDate(value)
  } catch {
    return null
  }
}

/** «November 7, 2026»: the day as the button shows it, in the field's locale. */
const dayText = (day: CalendarDate, locale: string = DEFAULT_LOCALE) => longDate(locale).format(new Date(day.year, day.month - 1, day.day))

// Base layout and interaction of the calendar button (same height and touch-area rule as `Select`).
const TRIGGER_BASE = cn('touch-area flex w-full min-w-0 items-center gap-2 px-(--pad-sm) py-1', FIELD_TEXT, FIELD_OFF, FOCUS_FIELD, 'not-aria-invalid:data-[state=open]:border-ring')

// The button is named by the field's `<label>`: Ark's own name for it («Open calendar») would replace that.
const NO_TRIGGER_NAME = () => undefined as unknown as string
const POSITIONING = { placement: 'bottom-start', gutter: 4, strategy: 'fixed' } as const

// Zag focuses day cells without scrolling. Keep the target and its outline inside the card without moving the page.
function revealDateFocus({ currentTarget: card, target }: React.FocusEvent<HTMLDivElement>) {
  if (target === card || card.scrollHeight <= card.clientHeight) return
  const top = card.getBoundingClientRect().top + card.clientTop
  const bottom = top + card.clientHeight
  const focused = target.getBoundingClientRect()
  const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(target)
  const outset = outlineStyle === 'none' ? 0 : Math.max(0, parseFloat(outlineWidth) + parseFloat(outlineOffset))
  const above = focused.top - outset - top
  const below = focused.bottom + outset - bottom
  if (above < 0) card.scrollTop += above
  else if (below > 0) card.scrollTop += below
}

const PHONE_SHEET_CARD = cn(PHONE_SHEET_SURFACE, 'max-md:pointer-coarse:[&>[data-slot=calendar]]:mx-auto')

/** A quick choice under the calendar, as the card takes it: one day, or the two ends of a range. */
type ShellPick = { label: string; days: readonly CalendarDate[] }

type DateTriggerProps = Pick<React.AriaAttributes, 'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'> & {
  /** Announce that the field is required. */
  required?: boolean | undefined
}

type FieldShellProps = DateTriggerProps & {
  isUnavailable?: (date: string) => boolean
  rangeUnit?: RangeUnit
  id?: string | undefined
  text: string | null
  placeholder: string
  selected: CalendarDate | null
  /** A day chosen in the grid. */
  onSelect: (day: CalendarDate) => void
  /** A range of days instead of one day: with `onRange` the grid chooses a first and a last day, `range` is the one chosen. */
  range?: readonly [CalendarDate, CalendarDate] | null | undefined
  /** The two ends chosen in the grid, the earlier one first. */
  onRange?: ((first: CalendarDate, last: CalendarDate) => void) | undefined
  /** Quick choices, in a row under the calendar. */
  picks?: readonly ShellPick[] | undefined
  /** How many months the calendar shows at once on wide screens (falls back to 1 below `md`). Default 1. */
  months?: 1 | 2 | undefined
  /** The card closes when a day is chosen. */
  closeOnSelect: boolean
  /** The card has just opened. */
  onOpen?: (() => void) | undefined
  /** See `Calendar`. */
  onPressSelected?: (() => void) | undefined
  animated?: boolean | undefined
  min?: string | undefined
  max?: string | undefined
  disabled?: boolean | undefined
  /** The locale the field was given (its own or the app's), or none: the formats then use `en-US`. */
  locale?: string | undefined
  /** The first day of the calendar's weeks. Absent: the locale's (`weekStartOf`), Monday where none is known. */
  weekStart?: WeekDay | undefined
  /** See `DateFieldProps`. */
  timeZone?: string | undefined
  size?: 'sm' | 'default' | undefined
  variant?: FieldVariant | undefined
  hideIcon?: boolean | undefined
  children: React.ReactNode
}

function FieldShell({ id, isUnavailable, rangeUnit = 'days', text, placeholder, selected, onSelect, range, onRange, picks, months = 1, closeOnSelect, onOpen, onPressSelected, animated, min, max, disabled, locale: given, weekStart, timeZone, size = 'default', variant, hideIcon, children, required, 'aria-describedby': describedBy, ...aria }: FieldShellProps) {
  const locale = given ?? DEFAULT_LOCALE
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === 'inline'
  const showIcon = !(hideIcon ?? row?.hasIcon === true)
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET : resolvedVariant === 'soft' ? FIELD_SOFT : FIELD_SURFACE
  const toolkit = useWords()
  const narrow = useMedia(NARROW)
  const numOfMonths = months === 2 && !narrow ? 2 : 1
  const translations = React.useMemo(() => ({ ...calendarWords(toolkit), trigger: NO_TRIGGER_NAME }), [toolkit])
  const earliest = parseDay(min)
  const latest = parseDay(max)
  const valid = (a: CalendarDate, b: CalendarDate = a) =>
    (!earliest || a.compare(earliest) >= 0) && (!latest || b.compare(latest) <= 0)
    && (rangeUnit !== 'nights' || a.compare(b) < 0)
    && !firstUnavailable(a.toString(), b.toString(), isUnavailable, rangeUnit)
  const allowedPicks = picks?.filter(({ days }) => days[0] && valid(days[0], days[1]))
  const requirement = React.useId()
  const ranged = onRange !== undefined
  const key = ranged ? (range ? `${range[0].toString()}/${range[1].toString()}` : '') : (selected?.toString() ?? '')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chosen = React.useMemo(() => (ranged ? (range ? [range[0], range[1]] : []) : selected ? [selected] : []), [key, ranged])
  // A range is the caller's only when it has both ends: the first day alone lives here until the second is chosen
  // (or the card closes, and it is forgotten).
  const [first, setFirst] = React.useState<CalendarDate[] | null>(null)
  const value = first ?? chosen
  const anchor = first?.[0]
  const constrained = isUnavailable || rangeUnit === 'nights'
  const excludes = anchor ? unavailableFrom(anchor.toString(), rangeUnit, isUnavailable) : (date: string) =>
    Boolean(isUnavailable?.(date) || (rangeUnit === 'nights' && latest && date >= latest.toString()))
  const ids = React.useMemo(() => (id ? { trigger: id } : undefined), [id])
  const motion = useMotionAllowed(animated)
  // Tab reads the open card as if it stood right after the button (see the head of this file).
  const button = React.useRef<HTMLButtonElement>(null)
  const card = React.useRef<HTMLDivElement>(null)
  const spoken = usePickerWords(button, {
    id,
    named: Boolean(aria['aria-label'] || aria['aria-labelledby']),
    notes: [required ? requirement : undefined, describedBy],
  })
  const [open, setOpen] = React.useState(false)
  // Tab out of the card closes it, as a press outside does (on a touch screen Zag does not hear the focus leave).
  const close = React.useRef<(() => void) | null>(null)
  useProxyTabFocus(open, () => card.current, () => button.current, () => close.current?.())
  return (
    <DatePicker.Root
      ids={ids}
      value={value}
      isDateUnavailable={constrained ? day => excludes(day.toString().slice(0, 10)) : undefined}
      onValueChange={(details) => {
        const days = details.value.map((day) => parseDate(day.toString().slice(0, 10)))
        if (!ranged) {
          if (days[0] && valid(days[0])) onSelect(days[0])
          return
        }
        const [a, b] = days
        if (a && b) {
          setFirst(null)
          const [start, end] = a.compare(b) <= 0 ? [a, b] as const : [b, a] as const
          if (valid(start, end)) onRange(start, end)
        } else setFirst(days)
      }}
      onOpenChange={(details) => {
        setOpen(details.open)
        if (details.open) onOpen?.()
        else setFirst(null)
      }}
      selectionMode={ranged ? 'range' : 'single'}
      numOfMonths={numOfMonths}
      closeOnSelect={closeOnSelect}
      locale={locale}
      {...(earliest ? { min: earliest } : {})}
      {...(latest ? { max: latest } : {})}
      {...(disabled ? { disabled: true } : {})}
      timeZone={timeZone ?? getLocalTimeZone()}
      startOfWeek={weekStart ?? weekStartOf(given)}
      // Six weeks always: the card keeps its height from month to month, and the grid keeps its buttons (see `Calendar`).
      fixedWeeks
      outsideDaySelectable={numOfMonths === 1}
      translations={translations}
      positioning={POSITIONING}
      lazyMount
      unmountOnExit
      className="min-w-0"
    >
      <CardCloser into={close} />
      <DatePicker.Control className={size === 'sm' ? 'inline-flex max-w-full min-w-0' : 'w-full min-w-0'}>
        <DatePicker.Trigger
          ref={button}
          data-slot="date-field"
          data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
          className={cn(
            TRIGGER_BASE,
            inlineRow ? (row?.quietGroup ? 'justify-end pe-0 text-end' : 'justify-end pe-(--pad-xs) text-end') : 'text-start',
            surface,
            PICKER_PRESS[resolvedVariant],
            resolvedVariant === 'outline' && FIELD_HOVER,
            size === 'sm' ? cn(FIELD_HEIGHT_SM, 'w-auto') : FIELD_HEIGHT,
          )}
          aria-describedby={spoken.describedBy}
          {...aria}
        >
          {showIcon ? <Icon name="date" className="size-4 shrink-0 text-ink-soft" /> : null}
          <span id={spoken.valueId} className={cn('truncate', text ? undefined : 'text-ink-mute')}>{text ?? placeholder}</span>
          {/* In a row whose `end` holds an accessory (the way back to no date), that accessory stands where the chevron would. */}
          {inlineRow && !showIcon && !row?.hasEnd ? <Icon name="chevronDown" aria-hidden="true" className="size-4 shrink-0 text-ink-mute" /> : null}
        </DatePicker.Trigger>
        {required ? <span id={requirement} hidden>{toolkit.common.required ?? DEFAULT_WORDS.common.required}</span> : null}
      </DatePicker.Control>
      <PresentOverlayPortal>
        {/* On a phone the card is a sheet as wide as the screen: Zag's `min-width: max-content` on the positioner would
            keep it as wide as a calendar of 44px days, wider than a phone of 320px; the calendar fits its width instead. */}
        <DatePicker.Positioner data-slot="date-field-positioner" className={cn(PHONE_SHEET_POSITIONER, 'max-md:pointer-coarse:min-w-0!')}>
          <DatePicker.Content
            ref={card}
            data-slot="date-field-content"
            data-anchor-side="bottom"
            data-surface-motion={motion ? 'popup' : undefined}
            onFocus={revealDateFocus}
            // Esc closes the card (Ark hears it first, on the document): it must not go on to the sheet that holds the field.
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.stopPropagation()
            }}
            className={cn('relative max-h-(--available-height) w-fit max-w-(--available-width) origin-(--transform-origin) overflow-auto overscroll-contain rounded-lg bg-popover text-popover-foreground shadow-lg outline-hidden', PHONE_SHEET_CARD)}
          >
            <Calendar syncRangeFocus={ranged && Boolean(constrained)} onPressSelected={onPressSelected} animated={animated} />
            {anchor && constrained && (
              <p role="status" className="max-w-72 px-3 pb-2 text-sm text-ink-soft wrap-anywhere">
                {rangeUnit === 'nights' ? toolkit.date.stay : toolkit.date.span}
              </p>
            )}
            {allowedPicks?.length ? (
              <Picks
                picks={allowedPicks}
                current={chosen}
                closes={closeOnSelect}
                onPick={(days) => {
                  setFirst(null)
                  const [a, b] = days
                  if (ranged && a) onRange(a, b ?? a)
                  else if (a) onSelect(a)
                }}
              />
            ) : null}
            {children}
          </DatePicker.Content>
        </DatePicker.Positioner>
      </PresentOverlayPortal>
    </DatePicker.Root>
  )
}

/** Hands the card's way to close to the field, which holds the picker's root and cannot read its context. */
function CardCloser({ into }: { into: React.RefObject<(() => void) | null> }) {
  const picker = useDatePickerContext()
  React.useEffect(() => {
    // Zag's `CLOSE` leaves the focus where it is: on what follows the field.
    into.current = () => picker.setOpen(false)
  })
  return null
}

/**
 * The quick choices: a row of pills under the calendar («Today», «Tomorrow», «This weekend», «Next Monday»), so the calendar is what
 * the card opens on and, in a phone's sheet, they are the nearest to the thumb. A press sets the day (or the two ends of
 * a range) and, where a choice closes the card, closes it. The one that is the current value is pressed, in the
 * selection tint, as a shortcut of the duration field. In a phone's sheet the row stays at the foot while the calendar
 * scrolls (a short screen), so a choice is never out of sight.
 */
function Picks({ picks, current, closes, onPick }: { picks: readonly ShellPick[]; current: readonly CalendarDate[]; closes: boolean; onPick: (days: readonly CalendarDate[]) => void }) {
  const picker = useDatePickerContext()
  const same = (days: readonly CalendarDate[]) => current.length > 0 && current[0]!.compare(days[0]!) === 0 && current[current.length - 1]!.compare(days[days.length - 1]!) === 0
  return (
    // The card is as wide as the calendar, never as wide as these: `w-0 min-w-full` keeps the row out of the card's
    // own width and then gives it all of it, so long names («Questo fine settimana») go on a second line instead of
    // stretching the card past a calendar that stays small. In a phone's sheet an even number of them (the four of
    // `dayPicks`) stands two by two, each as wide as its column, so no line ends with one pill alone.
    <div data-slot="date-picks" className={cn('flex w-0 min-w-full flex-wrap justify-center gap-2 border-t border-border bg-popover px-4 py-3 max-md:pointer-coarse:sticky max-md:pointer-coarse:bottom-0', picks.length % 2 === 0 && 'max-md:pointer-coarse:grid max-md:pointer-coarse:grid-cols-2')}>
      {picks.map((pick) => (
        <Button
          key={pick.label}
          type="button"
          variant="outline"
          size="sm"
          shape="pill"
          aria-pressed={same(pick.days)}
          className="aria-pressed:border-transparent aria-pressed:bg-selected aria-pressed:text-selected-ink"
          onClick={(e) => {
            onPick(pick.days)
            if (!closes) return
            const trigger = picker.getTriggerProps().id
            if (trigger) e.currentTarget.ownerDocument.getElementById(trigger)?.focus({ preventScroll: true })
            picker.setOpen(false)
          }}
        >
          {pick.label}
        </Button>
      ))}
    </div>
  )
}

/** A quick choice of a date field: its name and the day it sets, as `YYYY-MM-DD`. */
export type DatePick = { label: string; value: string }
/** A quick choice of a range field: its name and the two ends it sets, as `YYYY-MM-DD`. */
export type DateRangePick = { label: string; start: string; end: string }

const dayOf = (date: Date) => new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
/** The Saturday of this weekend: today on a Saturday, yesterday on a Sunday (the weekend is on), otherwise the coming one. */
const saturdayOf = (day: CalendarDate) => {
  const weekday = getDayOfWeek(day, 'en-US') // 0 is Sunday
  return weekday === 0 ? day.subtract({ days: 1 }) : day.add({ days: 6 - weekday })
}
/** The Monday of next week: seven days on from a Monday, never today. */
const mondayAfter = (day: CalendarDate) => day.add({ days: ((8 - getDayOfWeek(day, 'en-US')) % 7) || 7 })
const later = (a: CalendarDate, b: CalendarDate) => (a.compare(b) >= 0 ? a : b)

/**
 * The usual quick choices of a date field: today, tomorrow, this weekend (its Saturday, or today once the weekend is
 * on) and the Monday after. `now` is the device's own date (with a `timeZone` on the field, pass a date on that zone's
 * day); the names are the toolkit's words unless an app passes its own.
 */
export function dayPicks(words: Words['date'] = DEFAULT_WORDS.date, now: Date = new Date()): DatePick[] {
  const today = dayOf(now)
  return [
    { label: words.today, value: today.toString() },
    { label: words.tomorrow, value: today.add({ days: 1 }).toString() },
    { label: words.weekend, value: later(saturdayOf(today), today).toString() },
    { label: words.nextMonday, value: mondayAfter(today).toString() },
  ]
}

/** The usual quick choices of a range field: this weekend (what is left of it, once it is on) and the next seven days, today included. */
export function rangePicks(words: Words['date'] = DEFAULT_WORDS.date, now: Date = new Date()): DateRangePick[] {
  const today = dayOf(now)
  const saturday = saturdayOf(today)
  return [
    { label: words.weekend, start: later(saturday, today).toString(), end: saturday.add({ days: 1 }).toString() },
    { label: words.nextDays(7), start: today.toString(), end: today.add({ days: 6 }).toString() },
  ]
}

/** Past-facing quick choices of a range field (analytics, logs, reports): today, last 7/30 days, this month, last month and this year. */
export function pastRangePicks(words: Words['date'] = DEFAULT_WORDS.date, now: Date = new Date()): DateRangePick[] {
  const today = dayOf(now)
  const monthStart = today.set({ day: 1 })
  const prevMonthEnd = monthStart.subtract({ days: 1 })
  const prevMonthStart = prevMonthEnd.set({ day: 1 })
  const yearStart = new CalendarDate(today.year, 1, 1)
  return [
    { label: words.today, start: today.toString(), end: today.toString() },
    { label: words.lastDays(7), start: today.subtract({ days: 6 }).toString(), end: today.toString() },
    { label: words.lastDays(30), start: today.subtract({ days: 29 }).toString(), end: today.toString() },
    { label: words.thisMonth, start: monthStart.toString(), end: today.toString() },
    { label: words.lastMonth, start: prevMonthStart.toString(), end: prevMonthEnd.toString() },
    { label: words.thisYear, start: yearStart.toString(), end: today.toString() },
  ]
}

/** The quick choices as the card takes them: one that is not a real date is left out. */
function shellPicks(picks: readonly (DatePick | DateRangePick)[] | undefined): ShellPick[] | undefined {
  return picks?.flatMap((pick) => {
    const days = 'value' in pick ? [parseDay(pick.value)] : [parseDay(pick.start), parseDay(pick.end)]
    return days.every((day): day is CalendarDate => day !== null) ? [{ label: pick.label, days }] : []
  })
}

/** A button of the card's foot that also closes the card (focus goes back to the field's button). */
function Closing({ onClick, ...props }: React.ComponentProps<typeof Button>) {
  const picker = useDatePickerContext()
  return (
    <Button
      {...props}
      onClick={(e) => {
        onClick?.(e)
        // Ark gives focus back to the field's button when the card is dismissed, not when it is closed from inside.
        const trigger = picker.getTriggerProps().id
        if (trigger) e.currentTarget.ownerDocument.getElementById(trigger)?.focus({ preventScroll: true })
        picker.setOpen(false)
      }}
    />
  )
}

export type DateFieldProps = DateTriggerProps & {
  /** Local dates (YYYY-MM-DD) the app excludes from calendar and quick choices. */
  isUnavailable?: (date: string) => boolean
  id?: string | undefined
  /** `YYYY-MM-DD` or empty/null. */
  value: string | null
  onChange: (value: string | null) => void
  animated?: boolean | undefined
  /** The button text without a value. Absent: the toolkit's words («No date», «No date and time»). */
  placeholder?: string | undefined
  /** The first and the last day that can be chosen, as `YYYY-MM-DD`: the days outside are not chosen. */
  min?: string | undefined
  max?: string | undefined
  /** The field cannot be opened: half opacity, out of the Tab order. */
  disabled?: boolean | undefined
  /** The locale of the date on the button and of the month and weekday names (a BCP 47 tag). Absent: the app's (`WordsProvider locale`), else `en-US`. */
  locale?: string | undefined
  /** The first day of the calendar's weeks, `0` Sunday … `6` Saturday. Absent: the locale's (Monday in Italy, Sunday in the United States), Monday when no locale is given or the browser cannot say. */
  weekStart?: WeekDay | undefined
  /** The time zone whose «today» the calendar marks and opens on without a value (an IANA name, `Europe/Rome`): the person's, when the app keeps one. Absent: the device's. The dates of the field never change with it. */
  timeZone?: string | undefined
  /** The words of the reminder's foot, for this field only: otherwise the toolkit's words (`WordsProvider`). */
  words?: { time?: string | undefined; timeOfDay?: string | undefined; done?: string | undefined } | undefined
  /** Quick choices in a row under the calendar: `dayPicks()` gives today, tomorrow, this weekend and next Monday. */
  picks?: readonly DatePick[] | undefined
  /** Compact inline button (`sm`, `--control-sm`) or default full-width field (`default`, `--control-md`). */
  size?: 'sm' | 'default' | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
  /** Hide the leading calendar icon inside the button (automatic when a surrounding `FieldRow` already shows an icon). */
  hideIcon?: boolean | undefined
}

/** A local date (a due date, a birthday): a click or Enter on a day chooses it and closes. */
// The card has no button that removes the date (the owner's decision of 2026-11-22: a calendar is there to give a
// date). A form whose date may be empty offers that beside the field, and calls `onChange(null)` itself.
export function DateField({ id, value, onChange, animated, placeholder, min, max, disabled, locale: ownLocale, weekStart, timeZone, picks, size, variant, hideIcon, words: _words, ...trigger }: DateFieldProps) {
  const toolkit = useWords()
  const locale = useLocale(ownLocale)
  const selected = parseDay(value)
  return (
    <FieldShell {...trigger} id={id} text={selected ? dayText(selected, locale) : null} placeholder={placeholder ?? toolkit.date.noDate} selected={selected} onSelect={(day) => onChange(day.toString())} picks={shellPicks(picks)} closeOnSelect animated={animated} min={min} max={max} disabled={disabled} locale={locale} weekStart={weekStart} timeZone={timeZone} size={size} variant={variant} hideIcon={hideIcon}>
      {null}
    </FieldShell>
  )
}

/** A range of local days, both ends included: `start` is never after `end`. */
export type DateRange = { start: string; end: string }

export type DateRangeFieldProps = Omit<DateFieldProps, 'value' | 'onChange' | 'picks' | 'words'> & {
  /** Days include both dates. Nights end on checkout, at least one day after arrival. */
  rangeUnit?: RangeUnit
  /** The two ends as `YYYY-MM-DD`, or null. A value whose ends are not real dates, or are the wrong way round, reads as null. */
  value: DateRange | null
  onChange: (value: DateRange | null) => void
  /** Quick choices in a row under the calendar: `rangePicks()` for upcoming spans, `pastRangePicks()` for reports and logs. */
  picks?: readonly DateRangePick[] | undefined
  /** Show two months side by side on wide viewports (automatically collapses to 1 below `md`). Default 1. */
  months?: 1 | 2 | undefined
}

/** «November 20 – 24, 2026»: the range as the button shows it, in the field's locale (one day alone reads as a date). */
function rangeText(first: CalendarDate, last: CalendarDate, locale: string = DEFAULT_LOCALE): string {
  // `formatRange` is in every current browser, not in the project's TypeScript library: where it is missing the two
  // dates are written out in full.
  const format = longDate(locale) as Intl.DateTimeFormat & { formatRange?: (from: Date, to: Date) => string }
  const from = new Date(first.year, first.month - 1, first.day)
  const to = new Date(last.year, last.month - 1, last.day)
  return format.formatRange ? format.formatRange(from, to) : `${format.format(from)} – ${format.format(to)}`
}

/**
 * A range of local days (a stay, a leave, a filter): a click chooses the first day, a second one the last and closes;
 * the days between take the selection tint. The two clicks may come in either order, and on the same day for a range
 * of one day in days mode. Nights require a later checkout. The caller hears of a range only when it has both ends.
 */
export function DateRangeField({ id, value, onChange, animated, placeholder, min, max, disabled, locale: ownLocale, weekStart, timeZone, picks, months = 1, size, variant, hideIcon, ...trigger }: DateRangeFieldProps) {
  const toolkit = useWords()
  const locale = useLocale(ownLocale)
  const start = parseDay(value?.start)
  const end = parseDay(value?.end)
  const range = start && end && (trigger.rangeUnit === 'nights' ? start.compare(end) < 0 : start.compare(end) <= 0) ? ([start, end] as const) : null
  return (
    <FieldShell
      {...trigger}
      id={id}
      text={range ? rangeText(range[0], range[1], locale) : null}
      placeholder={placeholder ?? toolkit.date.noRange}
      selected={null}
      onSelect={() => {}}
      range={range}
      onRange={(first, last) => onChange({ start: first.toString(), end: last.toString() })}
      picks={shellPicks(picks)}
      months={months}
      closeOnSelect
      animated={animated}
      min={min}
      max={max}
      disabled={disabled}
      locale={locale}
      weekStart={weekStart}
      timeZone={timeZone}
      size={size}
      variant={variant}
      hideIcon={hideIcon}
    >
      {null}
    </FieldShell>
  )
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
/** The time proposed when the reminder does not have one yet. */
const DEFAULT_TIME = '09:00'
const twoDigits = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => ({ label: twoDigits(i), value: twoDigits(i) }))
const MINUTES = Array.from({ length: 12 }, (_, i) => ({ label: twoDigits(i * 5), value: twoDigits(i * 5) }))

/** `YYYY-MM-DDTHH:mm` → day and time; null if it is not in that format. */
function splitDateTime(value: string | null | undefined): { day: CalendarDate; time: string } | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value ?? '')
  const day = m ? parseDay(m[1]) : null
  return day && m && TIME_RE.test(m[2]!) ? { day, time: m[2]! } : null
}

export type DateTimeFieldProps = DateFieldProps

/**
 * A local day and, if needed, a local time (the reminder). Without a date there is no reminder. A click on a day chooses
 * it and immediately gives `YYYY-MM-DDTHH:mm`; a click on the day already chosen removes it (no «Clear the date» button).
 * The time is off by default (a pill with a dash): a press on the pill turns it on and opens two wheels, hours and
 * minutes by fives, in the card; the cross beside it turns it off again, and when off it is 09:00. With a date already
 * set the time starts on if it is not the default one. «Done» or Esc closes.
 */
export function DateTimeField({ id, value, onChange, animated, placeholder, min, max, disabled, locale: ownLocale, weekStart, timeZone, words, picks, size, variant, hideIcon, ...trigger }: DateTimeFieldProps) {
  const toolkit = useWords()
  const locale = useLocale(ownLocale)
  const current = splitDateTime(value)
  const [time, setTime] = React.useState(current?.time ?? DEFAULT_TIME)
  const [withTime, setWithTime] = React.useState(current ? current.time !== DEFAULT_TIME : false)
  // The wheels of the time, open under the pill while the time is being chosen.
  const [picking, setPicking] = React.useState(false)
  const wheelsId = React.useId()

  // On opening, the sheet starts again from what the value says (it may have changed elsewhere, for example by an undo).
  const sync = () => {
    setTime(current?.time ?? DEFAULT_TIME)
    setWithTime(current ? current.time !== DEFAULT_TIME : false)
    setPicking(false)
  }
  const setClock = (next: string) => {
    setTime(next)
    if (current) onChange(`${current.day.toString()}T${next}`)
  }
  const [hour, minute] = time.split(':') as [string, string]
  // Minutes by fives; a time that came with another minute keeps it, in its place among them.
  const minutes = MINUTES.some((option) => option.value === minute) ? MINUTES : [...MINUTES, { label: minute, value: minute }].sort((x, y) => x.value.localeCompare(y.value))
  const timeName = words?.time ?? toolkit.date.time
  const effective = withTime ? time : DEFAULT_TIME
  const text = current ? `${dayText(current.day, locale)}, ${current.time}` : null

  return (
    <FieldShell
      {...trigger}
      id={id}
      text={text}
      placeholder={placeholder ?? toolkit.date.noDateTime}
      selected={current?.day ?? null}
      onSelect={(day) => onChange(`${day.toString()}T${effective}`)}
      picks={shellPicks(picks)}
      closeOnSelect={false}
      onOpen={sync}
      onPressSelected={() => onChange(null)}
      animated={animated}
      min={min}
      max={max}
      disabled={disabled}
      locale={locale}
      weekStart={weekStart}
      timeZone={timeZone}
      size={size}
      variant={variant}
      hideIcon={hideIcon}
    >
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3">
        {withTime && picking ? (
          <div id={wheelsId} role="group" aria-label={words?.timeOfDay ?? toolkit.date.timeOfDay} dir="ltr" className="mx-auto grid w-48 max-w-full grid-cols-2 gap-2">
            <WheelPicker aria-label={toolkit.date.hours} options={HOURS} value={hour} onValueChange={(next) => setClock(`${next}:${minute}`)} />
            <WheelPicker aria-label={toolkit.date.minutes} options={minutes} value={minute} onValueChange={(next) => setClock(`${hour}:${next}`)} />
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          {/* The time is a pill: a dash while there is none, and a press gives one (09:00 to start from) and opens its
              wheels in the card; a press on a time opens and closes them. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            shape="pill"
            aria-label={withTime ? `${timeName}: ${time}` : timeName}
            aria-expanded={withTime && picking}
            aria-controls={withTime && picking ? wheelsId : undefined}
            className="aria-expanded:border-transparent aria-expanded:bg-selected aria-expanded:text-selected-ink"
            onClick={() => {
              if (withTime) return setPicking(!picking)
              setWithTime(true)
              setPicking(true)
            }}
          >
            <Icon name="clock" />
            <span className={withTime ? 'tabular-nums' : 'text-ink-mute'}>{withTime ? time : '—'}</span>
          </Button>
          {/* The way back to no time: always there, disabled while there is none, so the pill and «Done» never move (R14). */}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={toolkit.date.noTime}
            disabled={!withTime}
            onClick={() => {
              setWithTime(false)
              setPicking(false)
              // Without a time it is the default one: if there is already a day, the value follows.
              setClock(DEFAULT_TIME)
            }}
          >
            <Icon name="close" />
          </Button>
          <Closing size="sm" className="ms-auto">
            <Icon name="check" />
            {words?.done ?? toolkit.date.done}
          </Closing>
        </div>
      </div>
    </FieldShell>
  )
}
