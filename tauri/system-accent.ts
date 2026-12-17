// Operating-system accent colour bridge: reads the host OS accent (`#rrggbb`) from a native command (Windows DWM,
// macOS NSColor.controlAccentColor, Linux XDG Settings Portal) and listens for live changes so an app can feed the
// user's system accent into Sigrid's `colorPalette` or `extendTheme`. Strictly validates `#rrggbb` before updating.
// Inert in browsers (returns `fallback ?? null`).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { actsWhen, apiOf, listening, reporter, run, type TauriApi, type TauriErrorHandler } from './api'
import { readHost } from './host'

/** Default Tauri native command that returns the OS accent colour as `#rrggbb` or `null`. */
export const DEFAULT_SYSTEM_ACCENT_COMMAND = 'get_system_accent'

/** Default Tauri native event emitted with `#rrggbb` whenever the OS accent colour changes. */
export const DEFAULT_SYSTEM_ACCENT_EVENT = 'system-accent-changed'

/** Validates and normalizes a `#rrggbb` (or `#rgb`) hex string, returning lowercase `#rrggbb` or `null`. */
export function normalizeHexColor(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`.toLowerCase()
  }
  return null
}

export type SystemAccentOptions = {
  /** Native command returning `#rrggbb` or `null`. Default `'get_system_accent'`. */
  command?: string | undefined
  /** Native event emitting `#rrggbb` on live OS accent changes. Pass `null` to skip event subscription. Default `'system-accent-changed'`. */
  event?: string | null | undefined
  /** Fallback `#rrggbb` colour used in browsers or while the native command is unavailable. */
  fallback?: string | null | undefined
  /** Where a refused or failed call goes, as `'accent'`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on any native Tauri host, or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake `invoke`/`listen` in a test). */
  api?: Partial<TauriApi> | undefined
}

/**
 * Reads the host operating system's accent colour (`#rrggbb`) and keeps it updated on live system changes. Returns
 * `fallback ?? null` in browsers or until the native command responds with a valid hex colour.
 */
export function useSystemAccent(options: SystemAccentOptions = {}): string | null {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const fallback = normalizeHexColor(options.fallback)
  const [accent, setAccent] = useState<string | null>(fallback)
  const host = readHost()
  const enabled = actsWhen(options.enabled, options.api, () => host.native)
  const fail = useMemo(() => reporter(() => latest.current.onError), [])
  const command = options.command ?? DEFAULT_SYSTEM_ACCENT_COMMAND
  const eventName = options.event === undefined ? DEFAULT_SYSTEM_ACCENT_EVENT : options.event

  useEffect(() => {
    if (!enabled) {
      setAccent(fallback)
      return
    }
    let cancelled = false
    const tauri = apiOf(latest.current.api)
    run(() => tauri.invoke(command)).then(
      (result) => {
        if (cancelled) return
        const parsed = normalizeHexColor(result)
        setAccent(parsed ?? normalizeHexColor(latest.current.fallback))
      },
      (error: unknown) => {
        if (!cancelled) fail('accent', error)
      },
    )
    const stop = eventName
      ? listening(
          () =>
            tauri.listen<unknown>(eventName, ({ payload }) => {
              const parsed = normalizeHexColor(payload)
              if (parsed) setAccent(parsed)
            }),
          'accent',
          fail,
        )
      : undefined
    return () => {
      cancelled = true
      stop?.()
    }
  }, [enabled, command, eventName, fallback, fail])

  return accent
}
