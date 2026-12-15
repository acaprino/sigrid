// The days of a week in one row, to choose one: each a pill with its short name and, under it, a figure of that day
// (what is planned, what was done, how many). The chosen day is filled in the primary colour, as a pressed chip is;
// today carries a dot. The days share the width in equal parts, and none is narrower than 44px, where a figure of five
// characters («2,273», «11 km») fits whole: the figure is the data, never cut. Where seven days of 44px do not fit (a
// phone of 320px, a narrow head) the strip scrolls sideways, faded on the edge where it goes on, and keeps the chosen
// day in sight; each day is 44px tall at least. More than seven belong to a `Calendar`.
// It is one choice among several: a radio group with one tab stop, the arrows move the choice, Home and End go to the
// ends. Its text keeps the sizes of a pointer under a finger (theme.css), as a card of a feed does: seven names and
// seven figures are glanced at, and at 16px they would not fit.
import * as React from "react"

import { FOCUS_RING } from "../lib/focus"
import { useChangedSinceMount } from "../internal/reveal"
import { cn } from "../lib/utils"

/** A day of the strip. */
export type DayStripItem = {
  value: string
  /** Its short name: «Mon», or the number of the day. */
  label: React.ReactNode
  /** Optional day number («10», «11») shown large inside the disc under `days="disc"` (or `kinetic`). */
  day?: React.ReactNode
  /** Under the name: a figure of that day (2,273), or nothing. In `disc` mode without `day`, marks a day with data. */
  note?: React.ReactNode
  /** Status dot drawn underneath in `disc` mode: `accent` (today), `success` (on target), `warning` (off target), `muted` (empty/future), or `true` (has data). */
  dot?: "accent" | "success" | "warning" | "muted" | boolean | undefined
  /** Its whole name for screen readers («Monday, 2,273 kcal»), when the short one is not enough. */
  name?: string | undefined
  /** It is today: a dot in its corner (or strong ink + accent dot in `disc` mode). */
  today?: boolean | undefined
  /** Future day with no records yet: softer number in `disc` mode. */
  future?: boolean | undefined
  disabled?: boolean | undefined
}

export type DayStripProps = {
  /** What is chosen, for screen readers («Day»). */
  "aria-label": string
  /** The days, in order. Seven at most, with a figure of five characters at most: none is narrower than 44px, and a strip with no room for them scrolls sideways. */
  items: readonly DayStripItem[]
  /** The chosen day. */
  value: string
  onValueChange: (value: string) => void
  /**
   * Visual form of the days: `pill` (soft gray pills, base default) or `disc` (small weekday over day number, solid
   * circle on the chosen day and status dot below, automatic under `kinetic`). Omit to follow the active theme.
   */
  days?: "pill" | "disc" | undefined
}

/** A week in one row of pills (or discs under `kinetic`), one of them chosen. */
function DayStrip({ "aria-label": label, items, value, onValueChange, days }: DayStripProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const changed = useChangedSinceMount(value)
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
  // A strip that scrolls keeps the chosen day in sight, and the room of its focus ring: when the choice changes, and
  // when the strip's width does (it is laid out narrower than its place at first, and a head can narrow it later).
  const reveal = React.useCallback(() => {
    const strip = root.current
    const chosen = strip?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!strip || !chosen || strip.scrollWidth <= strip.clientWidth) return
    const box = strip.getBoundingClientRect()
    const day = chosen.getBoundingClientRect()
    if (day.left < box.left + 4) strip.scrollLeft -= box.left + 4 - day.left
    else if (day.right > box.right - 4) strip.scrollLeft += day.right - (box.right - 4)
  }, [])
  React.useLayoutEffect(reveal, [reveal, value])
  React.useEffect(() => {
    const strip = root.current
    if (!strip || typeof ResizeObserver === "undefined") return
    let width = strip.clientWidth
    const observer = new ResizeObserver(() => {
      if (strip.clientWidth === width) return
      width = strip.clientWidth
      reveal()
    })
    observer.observe(strip)
    return () => observer.disconnect()
  }, [reveal])
  return (
    // `-m-1 p-1`: the room of the days' focus rings inside the box that scrolls, at no cost to the layout around it.
    <div ref={root} role="radiogroup" aria-label={label} data-slot="day-strip" data-days={days} data-scroll-x="" data-scroll-shade="x" onKeyDown={move} className="-m-1 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none]">
      {items.map((item) => {
        const chosen = item.value === value
        const dotTone =
          item.dot === true ? "accent"
          : typeof item.dot === "string" ? item.dot
          : item.today ? "accent"
          : item.note != null ? "success"
          : "muted"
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
            data-settle={chosen && changed ? "" : undefined}
            data-value={item.value}
            data-today={item.today ? "" : undefined}
            data-future={item.future ? "" : undefined}
            data-has-day={item.day != null ? "" : undefined}
            data-has-note={item.note != null ? "" : undefined}
            data-dot={dotTone}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "relative flex min-h-11 min-w-11 flex-1 basis-0 flex-col items-center justify-center rounded-md px-0.5 pt-3 pb-2 select-none disabled:pointer-events-none disabled:opacity-50",
              FOCUS_RING,
              chosen
                ? "bg-primary text-primary-foreground [:where([data-selection=neutral])_&]:bg-ink [:where([data-selection=neutral])_&]:text-paper"
                : "bg-ink/5 text-ink hover:bg-ink/8 active:bg-ink/12",
            )}
          >
            <span data-slot="day-strip-label" className="max-w-full truncate text-xs leading-4 font-semibold">{item.label}</span>
            {item.day != null ? (
              <span data-slot="day-strip-num" className="font-numeric">{item.day}</span>
            ) : null}
            {/* On the chosen day the figure keeps the label's colour: dimmed, it falls under 4.5:1 on a light accent. */}
            {item.note != null ? <span data-slot="day-strip-note" className={cn("max-w-full truncate text-2xs leading-4 font-medium font-numeric", !chosen && "text-ink-mute")}>{item.note}</span> : null}
            {item.today ? <span aria-hidden="true" data-slot="day-strip-today" className={cn("absolute end-1 top-1 size-1.5 rounded-full", chosen ? "bg-primary-foreground [:where([data-selection=neutral])_&]:bg-accent-mark" : "bg-spot-mark")} /> : null}
            <span aria-hidden="true" data-slot="day-strip-dot" />
          </button>
        )
      })}
    </div>
  )
}

export { DayStrip }
