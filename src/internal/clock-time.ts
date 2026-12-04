// A length of time as a clock reads it, for a player, a recording and the stamps of a transcript: `0:07`, `12:30`,
// `1:02:05`. Seconds are whole and never negative; a length that is not known yet (no number, or an endless stream)
// is `0:00`.

/** Whole seconds, at least 0; anything that is not a finite number is 0. */
export function wholeSeconds(seconds: number | undefined): number {
  return seconds !== undefined && Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
}

/** `m:ss`, or `h:mm:ss` from one hour on. */
export function formatClock(seconds: number | undefined): string {
  const all = wholeSeconds(seconds)
  const h = Math.floor(all / 3600)
  const m = Math.floor((all % 3600) / 60)
  const s = String(all % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
