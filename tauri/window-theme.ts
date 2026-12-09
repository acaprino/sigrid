// The theme of the window and mobile system bars: the scheme the page draws (`light` or `dark`) and, on mobile, its
// resolved ground colour (`--color-paper` as `#rrggbb`) told to the native host so the desktop frame or Android/iOS
// status and navigation bars match the page. Without `scheme`, observes `document.documentElement.dataset.scheme`
// automatically. Sent only when the scheme or ground changes; a failure goes to `onError` and the next change retries.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler } from './api'
import { readHost } from './host'

/** Default Tauri mobile command for syncing Android/iOS status and navigation bars with Sigrid's theme and ground. */
export const DEFAULT_SYSTEM_BARS_COMMAND = 'set_system_bars'

function hexByte(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')
}

function parseHexColor(raw: string): string | undefined {
  const value = raw.trim()
  if (!value) return undefined
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    const r = value[1]!
    const g = value[2]!
    const b = value[3]!
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(value)
  if (!rgb) return undefined
  if (rgb[4] !== undefined && Number.parseFloat(rgb[4]) === 0) return undefined
  return `#${hexByte(Number(rgb[1]))}${hexByte(Number(rgb[2]))}${hexByte(Number(rgb[3]))}`
}

/** Reads the page's resolved ground colour (`--color-paper` or computed background) as `#rrggbb`, or `undefined`. */
export function readGroundColor(target?: HTMLElement | null): string | undefined {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return undefined
  const root = target ?? document.documentElement
  if (!root) return undefined
  const rootStyle = getComputedStyle(root)
  return (
    parseHexColor(root.style.getPropertyValue('--color-paper'))
    ?? parseHexColor(rootStyle.getPropertyValue('--color-paper'))
    ?? parseHexColor(rootStyle.backgroundColor)
    ?? (document.body ? parseHexColor(getComputedStyle(document.body).backgroundColor) : undefined)
  )
}

function readDocumentScheme(target?: HTMLElement | null): 'light' | 'dark' {
  const root = target ?? (typeof document !== 'undefined' ? document.documentElement : null)
  if (root?.dataset.scheme === 'light') return 'light'
  if (root?.dataset.scheme === 'dark') return 'dark'
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

export type WindowThemeOptions = {
  /** Native command that takes the theme (desktop frame or mobile system bars). On mobile defaults to `set_system_bars`; on desktop without it uses `window.setTheme`. */
  command?: string | undefined
  /** Arguments of `command` for a scheme and optional resolved `#rrggbb` ground colour. Default `{ theme }` (plus `background` on mobile). */
  args?: ((scheme: 'light' | 'dark', background?: string) => Record<string, unknown>) | undefined
  /** Also send on Tauri mobile hosts (defaults `command` to `set_system_bars` and includes resolved ground colour). Default `false`. */
  mobile?: boolean | undefined
  /** Include the resolved `--color-paper` `#rrggbb` as `background` in the command payload. Default: `true` when `mobile` is true. */
  includeBackground?: boolean | undefined
  /** Where a refused or failed send goes, as `setTheme`. */
  onError?: TauriErrorHandler | undefined
  /** Default: in a window of its own (`readHost().ownWindow`), or on Tauri mobile when `mobile` is true, or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window or `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

/** Tells the window (or mobile system-bars command) the scheme and, on mobile, the ground colour the page draws. */
export function useWindowTheme(scheme?: 'light' | 'dark', options: WindowThemeOptions = {}): void {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const host = readHost()
  const mobile = options.mobile === true
  const command = options.command ?? (mobile ? DEFAULT_SYSTEM_BARS_COMMAND : undefined)
  const includeBackground = options.includeBackground ?? mobile
  const enabled = !(host.native && host.mobile && !command) &&
    actsWhen(options.enabled, options.api, () => host.ownWindow || (host.native && mobile && command !== undefined))
  const fail = useMemo(() => reporter(() => latest.current.onError), [])

  const [observed, setObserved] = useState<{ scheme: 'light' | 'dark'; background: string | undefined }>(() => ({
    scheme: scheme ?? readDocumentScheme(),
    background: includeBackground ? readGroundColor() : undefined,
  }))
  const lastSent = useRef<string | null>(null)

  useEffect(() => {
    if (!enabled) {
      lastSent.current = null
      return
    }
    const sync = () => {
      const nextScheme = scheme ?? readDocumentScheme()
      const nextBackground = includeBackground ? readGroundColor() : undefined
      setObserved((prev) => (prev.scheme === nextScheme && prev.background === nextBackground ? prev : { scheme: nextScheme, background: nextBackground }))
    }
    sync()
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const observer = typeof MutationObserver === 'function'
      ? new MutationObserver(sync)
      : null
    observer?.observe(root, { attributes: true, attributeFilter: ['data-scheme', 'data-theme', 'data-ambient', 'style'] })
    const media = scheme === undefined && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
    media?.addEventListener?.('change', sync)
    return () => {
      observer?.disconnect()
      media?.removeEventListener?.('change', sync)
    }
  }, [enabled, scheme, includeBackground])

  const activeScheme = scheme ?? observed.scheme
  const activeBackground = includeBackground ? observed.background : undefined

  useEffect(() => {
    if (!enabled) return
    const key = `${command ?? ''}|${activeScheme}|${activeBackground ?? ''}`
    if (lastSent.current === key) return
    lastSent.current = key
    const { api, args } = latest.current
    const tauri = apiOf(api)
    const payload = args
      ? args(activeScheme, activeBackground)
      : activeBackground !== undefined
        ? { theme: activeScheme, background: activeBackground }
        : { theme: activeScheme }
    const sent = command ? run(() => tauri.invoke(command, payload)) : run(() => tauri.window()).then((win) => win.setTheme(activeScheme))
    sent.catch((error: unknown) => {
      if (lastSent.current === key) lastSent.current = null
      fail('setTheme', error)
    })
  }, [enabled, activeScheme, activeBackground, command, fail])
}
