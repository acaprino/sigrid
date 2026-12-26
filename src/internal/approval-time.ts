// Device deadlines are supplied by the app from the server's remaining lifetime.
import * as React from 'react'

export function warningAt(end: number, mounted: number) {
  const life = end - mounted
  if (life < 20_000) return undefined
  return end - Math.max(20_000, Math.min(120_000, life / 2))
}

/** Wake only at a visible unit boundary, the one warning or expiry. */
export function approvalTime(end: number, now: number, warning?: number) {
  const left = Math.max(0, end - now)
  const minutes = Math.ceil(left / 60_000)
  const next = minutes ? end - (minutes - 1) * 60_000 : Infinity
  return {
    minutes, expired: left === 0,
    warn: left > 0 && warning !== undefined && now >= warning,
    next: warning !== undefined && warning > now ? Math.min(next, warning) : next,
  }
}

export function useDeadline(end?: number) {
  const [tick, wake] = React.useReducer(n => n + 1, 0)
  const warning = React.useMemo(() => end === undefined ? undefined : warningAt(end, Date.now()), [end])
  const time = end === undefined ? undefined : approvalTime(end, Date.now(), warning)
  const next = time?.next
  React.useEffect(() => {
    if (next === undefined || !Number.isFinite(next)) return
    const handle = setTimeout(wake, Math.max(0, next - Date.now()))
    return () => clearTimeout(handle)
  }, [next, tick])
  return time
}
