// The days of a week in one row, to choose one: each a pill with its short name and, under it, a figure of that day
// (what is planned, what was done, how many). The chosen day is filled in the primary colour, as a pressed chip is;
// today carries a dot. The days share the width in equal parts and the strip never scrolls: seven are 45px each on a
// phone of 390px and 36px on one of 320px, where a figure of five characters still fits; each is 44px tall at least.
// More than seven belong to a `Calendar`.
// It is one choice among several: a radio group with one tab stop, the arrows move the choice, Home and End go to the
// ends. Its text keeps the sizes of a pointer under a finger (theme.css), as a card of a feed does: seven names and
// seven figures are glanced at, and at 16px they would not fit.
import * as React from "react"

import { FOCUS_RING } from "../lib/focus"
import { cn } from "../lib/utils"

/** A day of the strip. */
export type DayStripItem = {
  value: string
  /** Its short name: «Mon», or the number of the day. */
  label: React.ReactNode
  /** Under the name: a figure of that day (2,273), or nothing. */
  note?: React.ReactNode
  /** Its whole name for screen readers («Monday, 2,273 kcal»), when the short one is not enough. */
  name?: string | undefined
  /** It is today: a dot in its corner. */
  today?: boolean | undefined
  disabled?: boolean | undefined
}

export type DayStripProps = {
  /** What is chosen, for screen readers («Day»). */
  "aria-label": string
  /** The days, in order. Seven at most share the width of a phone, with a figure of five characters at most. */
  items: readonly DayStripItem[]
  /** The chosen day. */
  value: string
  onValueChange: (value: string) => void
}

/** A week in one row of pills, one of them chosen. */
function DayStrip({ "aria-label": label, items, value, onValueChange }: DayStripProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const move = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const open = items.filter((item) => !item.disabled)
    const at = open.findIndex((item) => item.value === value)
    if (open.length === 0) return
    const back = getComputedStyle(event.currentTarget).direction === "rtl" ? "ArrowRight" : "ArrowLeft"
    const forth = back === "ArrowLeft" ? "ArrowRight" : "ArrowLeft"
    const next =
      event.key === forth || event.key === "ArrowDown" ? open[(at + 1) % open.length]
      : event.key === back || event.key === "ArrowUp" ? open[(at - 1 + open.length) % open.length]
      : event.key === "Home" ? open[0]
      : event.key === "End" ? open[open.length - 1]
      : undefined
    if (!next) return
    event.preventDefault()
    onValueChange(next.value)
    root.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus()
  }
  // With nothing chosen among the days, the first that can be chosen takes the tab stop.
  const stop = items.some((item) => item.value === value && !item.disabled) ? value : items.find((item) => !item.disabled)?.value
  return (
    <div ref={root} role="radiogroup" aria-label={label} data-slot="day-strip" onKeyDown={move} className="flex min-w-0 gap-1.5">
      {items.map((item) => {
        const chosen = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={item.name}
            disabled={item.disabled}
            tabIndex={item.value === stop ? 0 : -1}
            data-slot="day-strip-item"
            data-value={item.value}
            data-today={item.today ? "" : undefined}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "relative flex min-h-11 min-w-0 flex-1 basis-0 flex-col items-center justify-center rounded-md px-0.5 pt-2.5 pb-1.5 select-none disabled:pointer-events-none disabled:opacity-50",
              FOCUS_RING,
              chosen
                ? "bg-primary text-primary-foreground [:where([data-selection=neutral])_&]:bg-ink [:where([data-selection=neutral])_&]:text-paper"
                : "bg-ink/5 text-ink hover:bg-ink/8 active:bg-ink/12",
            )}
          >
            <span className="max-w-full truncate text-xs leading-4 font-semibold">{item.label}</span>
            {/* On the chosen day the figure keeps the label's colour: dimmed, it falls under 4.5:1 on a light accent. */}
            {item.note != null ? <span className={cn("max-w-full truncate text-2xs leading-4 font-medium font-numeric", !chosen && "text-ink-mute")}>{item.note}</span> : null}
            {item.today ? <span aria-hidden="true" data-slot="day-strip-today" className={cn("absolute end-1 top-1 size-1.5 rounded-full", chosen ? "bg-primary-foreground [:where([data-selection=neutral])_&]:bg-accent-mark" : "bg-spot-mark")} /> : null}
          </button>
        )
      })}
    </div>
  )
}

export { DayStrip }
