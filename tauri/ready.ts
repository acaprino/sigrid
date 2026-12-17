// First-paint readiness signal for native hosts: keeps a desktop window started with `visible: false` or a mobile
// native splash screen (Android `androidx.core:core-splashscreen`, iOS LaunchScreen overlay) up until Sigrid has
// painted its first frame, eliminating the white flash at launch. A bounded timer fires even when a hidden window
// throttles `requestAnimationFrame`. Inert in a browser.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler } from './api'
import { readHost } from './host'

/** Default Tauri native command invoked once the first frame has painted (desktop show or mobile splash release). */
export const DEFAULT_READY_COMMAND = 'app_ready'

const DEFAULT_FALLBACK_MS = 250

export type WindowReadyOptions = {
  /** Native command to invoke once the first frame has painted. Omit to call `window.show()` on desktop and `'app_ready'` on mobile; pass `null` to call `window.show()` on desktop only. */
  command?: string | null | undefined
  /** Optional promise that must settle (resolve or reject) before revealing the window or releasing the splash screen. */
  waitFor?: Promise<unknown> | undefined
  /** Maximum milliseconds to wait for two animation frames before revealing anyway (hidden windows may pause rAF). Default `250`. */
  fallbackMs?: number | undefined
  /** Where a refused or failed reveal goes, as `'show'`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on any native Tauri host (desktop or mobile), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window or `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

/**
 * Signals to the native host that the page has painted its first frame: reveals a hidden desktop window or releases a
 * native Android/iOS splash screen without a white flash. Runs once per mount and is inert in a browser.
 */
export function useWindowReady(options: WindowReadyOptions = {}): void {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const host = readHost()
  const enabled = actsWhen(options.enabled, options.api, () => host.native)
  const fail = useMemo(() => reporter(() => latest.current.onError), [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let sent = false
    let frame1 = 0
    let frame2 = 0
    const send = () => {
      if (cancelled || sent) return
      sent = true
      const { api, command, waitFor } = latest.current
      const tauri = apiOf(api)
      const currentHost = readHost()
      const resolvedCommand = command === undefined ? (currentHost.mobile ? DEFAULT_READY_COMMAND : null) : command
      const trigger = async () => {
        if (waitFor) {
          try {
            await waitFor
          } catch {
            // Never trap the window hidden if startup setup rejected.
          }
        }
        if (cancelled) return
        if (resolvedCommand) {
          await tauri.invoke(resolvedCommand)
          return
        }
        if (currentHost.mobile && api?.window === undefined) return
        const win = await tauri.window()
        if (typeof win.show === 'function') await win.show()
      }
      run(trigger).catch((error: unknown) => fail('show', error))
    }

    const fallbackMs = Math.max(0, latest.current.fallbackMs ?? DEFAULT_FALLBACK_MS)
    const timer = setTimeout(send, fallbackMs)
    if (typeof requestAnimationFrame === 'function') {
      frame1 = requestAnimationFrame(() => {
        if (cancelled) return
        frame2 = requestAnimationFrame(send)
      })
    } else {
      send()
    }
    return () => {
      cancelled = true
      clearTimeout(timer)
      if (typeof cancelAnimationFrame === 'function') {
        if (frame1) cancelAnimationFrame(frame1)
        if (frame2) cancelAnimationFrame(frame2)
      }
    }
  }, [enabled, fail])
}
