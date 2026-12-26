// The time a request has left, for `PermissionRequest`: what is said of it, and when that next changes. The words
// change with the unit shown and never tick by the second, so nothing moves while a person reads. One warning comes
// before the end: two minutes before, or halfway when less time than that is left, and never under twenty seconds.
import { useEffect, useRef, useState } from 'react'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WARN_MS = 2 * MINUTE
const WARN_LEAST_MS = 20_000
/** The longest sleep of a timer: further than this a browser's timer overflows, and a computer may have slept. */
const LONGEST_MS = 6 * HOUR

export type TimeLeft = { count: number; unit: 'minute' | 'hour' | 'day' }

/** How long is left, in the unit that suits it, and in how many ms that text is no longer true. `null`: under a minute. */
export function timeLeft(ms: number): { left: TimeLeft | null; changesIn: number } {
  if (ms <= MINUTE) return { left: null, changesIn: Math.max(0, ms) }
  if (ms <= 2 * HOUR) {
    const count = Math.ceil(ms / MINUTE)
    return { left: { count, unit: 'minute' }, changesIn: ms - (count - 1) * MINUTE }
  }
  // The exact hour is written beside it: from two hours on the nearest one is enough.
  const [size, unit, under] = ms <= 2 * DAY ? ([HOUR, 'hour', 2 * HOUR] as const) : ([DAY, 'day', 2 * DAY] as const)
  const count = Math.round(ms / size)
  return { left: { count, unit }, changesIn: Math.min(ms - under, ms - (count - 0.5) * size + 1) }
}

/** When to warn, for a request first seen at `shownAt`. */
export function warnAt(expiresAt: number, shownAt: number): number {
  return expiresAt - Math.max(WARN_LEAST_MS, Math.min(WARN_MS, (expiresAt - shownAt) / 2))
}

/** The hour it expires, with the day when that is not today. */
export function expiryClock(expiresAt: number, now: number, locale: string | undefined): string {
  const at = new Date(expiresAt)
  const today = at.toDateString() === new Date(now).toDateString()
  return new Intl.DateTimeFormat(locale, { ...(today ? {} : { day: 'numeric', month: 'short' }), hour: 'numeric', minute: '2-digit' }).format(at)
}

/** Draws again when `next` (an instant) comes, and when a page that slept is looked at again. */
export function useClock(next: number | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (next === null) return
    const tick = () => setNow(Date.now())
    const timer = setTimeout(tick, Math.min(LONGEST_MS, Math.max(0, next - Date.now())))
    const seen = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', seen)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', seen)
    }
    // `now` too: a sleep cut short at `LONGEST_MS` goes on.
  }, [next, now])
  return now
}

export type Expiry = { left: TimeLeft | null; warned: boolean; over: boolean; now: number }

/** The state of an expiry while `active`. `null` when the request has none. */
export function useExpiry(expiresAt: number | undefined, active: boolean): Expiry | null {
  const [wake, setWake] = useState<number | null>(null)
  const now = useClock(wake)
  // A new expiry (a renewal) is a new wait, with its own warning.
  const shown = useRef<{ expiresAt: number | undefined; at: number }>({ expiresAt: undefined, at: 0 })
  if (shown.current.expiresAt !== expiresAt) shown.current = { expiresAt, at: Date.now() }
  const seen = Math.max(now, shown.current.at)
  const on = active && expiresAt !== undefined && Number.isFinite(expiresAt)
  const ms = on ? expiresAt - seen : 0
  const warn = on ? warnAt(expiresAt, shown.current.at) : 0
  const { left, changesIn } = timeLeft(ms)
  const next = !on || ms <= 0 ? null : Math.min(seen + changesIn, seen < warn ? warn : Infinity)
  useEffect(() => setWake(next), [next])
  if (!on) return null
  return { left, warned: seen >= warn && ms > 0, over: ms <= 0, now: seen }
}
