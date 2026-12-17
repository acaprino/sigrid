// Desktop taskbar and dock chrome indicators: synchronizes a running task's progress with the OS taskbar/dock button
// (`useTaskbarProgress`, optionally flashing the window when the task finishes unfocused) and keeps an actionable
// queue count on the app icon badge (`useAppBadge`). Both deduplicate identical writes, clear on unmount when active,
// and do nothing in a browser or on mobile hosts without a custom command.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler, type TauriProgressBarState, type TauriProgressBarStatus, type TauriUserAttention } from './api'
import { readHost } from './host'

export type TaskbarProgressOptions = {
  /** Status when `progress` is a number (`'normal'`, `'paused'` or `'error'`). Default `'normal'`. */
  status?: Exclude<TauriProgressBarStatus, 'none' | 'indeterminate'> | undefined
  /** Request OS user attention (`'informational'` or `'critical'`) when active progress finishes while the window is unfocused. */
  attentionOnComplete?: boolean | TauriUserAttention | undefined
  /** Optional custom native command instead of `window.setProgressBar`. Receives `{ status, progress }`. */
  command?: string | undefined
  /** Where a refused or failed call goes (`'progress'` or `'attention'`). */
  onError?: TauriErrorHandler | undefined
  /** Default: on desktop Tauri (`readHost().ownWindow`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window or `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

export type AppBadgeOptions = {
  /** Optional short label for the macOS dock icon (`window.setBadgeLabel`). Pass `null` to clear. */
  label?: string | null | undefined
  /** Optional custom native command instead of `window.setBadgeCount` / `setBadgeLabel`. Receives `{ count, label }`. */
  command?: string | undefined
  /** Where a refused or failed call goes, as `'badge'`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on desktop Tauri (`readHost().ownWindow`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window or `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

function resolveProgressState(
  progress: number | 'indeterminate' | null | undefined,
  status: Exclude<TauriProgressBarStatus, 'none' | 'indeterminate'>,
): TauriProgressBarState {
  if (progress === null || progress === undefined) return { status: 'none' }
  if (progress === 'indeterminate') return { status: 'indeterminate' }
  const clamped = Number.isFinite(progress) ? Math.round(Math.min(100, Math.max(0, progress))) : 0
  return { status, progress: clamped }
}

function isWindowFocused(): boolean {
  if (typeof document === 'undefined') return true
  if (document.visibilityState === 'hidden') return false
  return typeof document.hasFocus === 'function' ? document.hasFocus() : true
}

/**
 * Mirrors a long-running task's progress onto the OS taskbar or dock icon (`0..100`, `'indeterminate'`, or `null` to
 * clear). Clears automatically on unmount. Inert in browsers.
 */
export function useTaskbarProgress(
  progress: number | 'indeterminate' | null | undefined,
  options: TaskbarProgressOptions = {},
): void {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const host = readHost()
  const enabled = actsWhen(options.enabled, options.api, () => host.ownWindow || (host.native && options.command !== undefined))
  const fail = useMemo(() => reporter(() => latest.current.onError), [])
  const state = resolveProgressState(progress, options.status ?? 'normal')
  const stateKey = `${options.command ?? ''}|${state.status ?? ''}|${state.progress ?? ''}`
  const lastSent = useRef<string | null>(null)
  const wasActive = useRef(false)

  useEffect(() => {
    if (!enabled) {
      lastSent.current = null
      wasActive.current = false
      return
    }
    const active = state.status !== 'none'
    const finishedWhileUnfocused = wasActive.current && !active && !isWindowFocused()
    wasActive.current = active
    if (lastSent.current === stateKey) return
    lastSent.current = stateKey
    const { api, command, attentionOnComplete } = latest.current
    const tauri = apiOf(api)
    const sent = command
      ? run(() => tauri.invoke(command, { status: state.status, progress: state.progress ?? null }))
      : run(() => tauri.window()).then((win) => win.setProgressBar?.(state))
    sent.catch((error: unknown) => {
      if (lastSent.current === stateKey) lastSent.current = null
      fail('progress', error)
    })
    if (finishedWhileUnfocused && attentionOnComplete) {
      const level: TauriUserAttention = attentionOnComplete === true ? 'informational' : attentionOnComplete
      run(() => tauri.window())
        .then((win) => win.requestUserAttention?.(level))
        .catch((error: unknown) => fail('attention', error))
    }
  }, [enabled, stateKey, state.status, state.progress, fail])

  useEffect(() => {
    if (!enabled) return
    return () => {
      if (!wasActive.current) return
      wasActive.current = false
      const { api, command } = latest.current
      const tauri = apiOf(api)
      const cleared = command
        ? run(() => tauri.invoke(command, { status: 'none', progress: null }))
        : run(() => tauri.window()).then((win) => win.setProgressBar?.({ status: 'none' }))
      cleared.catch((error: unknown) => fail('progress', error))
    }
  }, [enabled, fail])
}

/**
 * Mirrors an actionable queue count (and optional macOS dock label) onto the OS app icon badge. Zero or `null` clears
 * the badge. Clears automatically on unmount. Inert in browsers.
 */
export function useAppBadge(count: number | null | undefined, options: AppBadgeOptions = {}): void {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const host = readHost()
  const enabled = actsWhen(options.enabled, options.api, () => host.ownWindow || (host.native && options.command !== undefined))
  const fail = useMemo(() => reporter(() => latest.current.onError), [])
  const normalizedCount = typeof count === 'number' && Number.isFinite(count) && count > 0 ? Math.floor(count) : undefined
  const normalizedLabel = options.label && options.label.trim().length > 0 ? options.label.trim() : undefined
  const key = `${options.command ?? ''}|${normalizedCount ?? ''}|${normalizedLabel ?? ''}`
  const lastSent = useRef<string | null>(null)
  const hadBadge = useRef(false)

  useEffect(() => {
    if (!enabled) {
      lastSent.current = null
      hadBadge.current = false
      return
    }
    if (lastSent.current === key) return
    lastSent.current = key
    hadBadge.current = normalizedCount !== undefined || normalizedLabel !== undefined
    const { api, command } = latest.current
    const tauri = apiOf(api)
    const sent = command
      ? run(() => tauri.invoke(command, { count: normalizedCount ?? null, label: normalizedLabel ?? null }))
      : run(() => tauri.window()).then(async (win) => {
          if (normalizedLabel !== undefined && typeof win.setBadgeLabel === 'function') {
            await win.setBadgeLabel(normalizedLabel)
          } else {
            if (options.label === null && typeof win.setBadgeLabel === 'function') await win.setBadgeLabel(undefined)
            await win.setBadgeCount?.(normalizedCount)
          }
        })
    sent.catch((error: unknown) => {
      if (lastSent.current === key) lastSent.current = null
      fail('badge', error)
    })
  }, [enabled, key, normalizedCount, normalizedLabel, options.label, fail])

  useEffect(() => {
    if (!enabled) return
    return () => {
      if (!hadBadge.current) return
      hadBadge.current = false
      const { api, command } = latest.current
      const tauri = apiOf(api)
      const cleared = command
        ? run(() => tauri.invoke(command, { count: null, label: null }))
        : run(() => tauri.window()).then(async (win) => {
            await win.setBadgeCount?.(undefined)
            await win.setBadgeLabel?.(undefined)
          })
      cleared.catch((error: unknown) => fail('badge', error))
    }
  }, [enabled, fail])
}
