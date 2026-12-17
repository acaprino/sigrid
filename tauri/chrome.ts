// Desktop taskbar and dock chrome indicators: synchronizes a running task's progress with the OS taskbar/dock button
// (`useTaskbarProgress`, optionally flashing the window when the task finishes unfocused) and keeps an actionable
// queue count on the app icon badge (`useAppBadge`). Both deduplicate identical writes, clear on unmount when active,
// and do nothing in a browser or on mobile hosts without a custom command. Windows has no number on a taskbar button:
// there the count is a small picture laid over it (`setOverlayIcon`), which the page draws in the theme's own colours.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler, type TauriProgressBarState, type TauriProgressBarStatus, type TauriRgbaImage, type TauriUserAttention } from './api'
import { readHost, readPlatform, type HostPlatform } from './host'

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
  /**
   * The picture laid over the taskbar button on Windows for a count. Default: a disc in the theme's primary colour
   * with the number (`drawBadgeOverlay`). `false` leaves Windows without a badge.
   */
  overlay?: ((count: number) => TauriRgbaImage | undefined) | false | undefined
  /** Override the platform the badge is drawn for. Default: `readPlatform()`. */
  platform?: HostPlatform | undefined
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

const OVERLAY_SIZE = 32

/**
 * Draws the count as Windows shows one over a taskbar button: a disc with the number, `99+` past two digits, in the
 * page's primary colour and its foreground (`--color-primary`, `--color-primary-foreground`). Gives nothing where the
 * page cannot draw (no canvas).
 */
export function drawBadgeOverlay(count: number, colors: { fill?: string | undefined; ink?: string | undefined } = {}): TauriRgbaImage | undefined {
  if (typeof document === 'undefined') return undefined
  const canvas = document.createElement('canvas')
  canvas.width = OVERLAY_SIZE
  canvas.height = OVERLAY_SIZE
  let context: CanvasRenderingContext2D | null = null
  try {
    context = canvas.getContext('2d')
  } catch {
    // A page without a canvas (a test's document) draws nothing.
  }
  if (!context) return undefined
  const style = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement) : undefined
  const fill = colors.fill ?? (style?.getPropertyValue('--color-primary').trim() || '#1f1f1f')
  const ink = colors.ink ?? (style?.getPropertyValue('--color-primary-foreground').trim() || '#ffffff')
  const text = count > 99 ? '99+' : String(count)
  context.fillStyle = fill
  context.beginPath()
  context.arc(OVERLAY_SIZE / 2, OVERLAY_SIZE / 2, OVERLAY_SIZE / 2, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = ink
  context.font = `600 ${text.length > 2 ? 14 : text.length > 1 ? 18 : 22}px system-ui, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, OVERLAY_SIZE / 2, OVERLAY_SIZE / 2 + 1)
  const pixels = context.getImageData(0, 0, OVERLAY_SIZE, OVERLAY_SIZE)
  return { rgba: new Uint8Array(pixels.data.buffer.slice(0)), width: OVERLAY_SIZE, height: OVERLAY_SIZE }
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
          const { overlay, platform } = latest.current
          if (overlay !== false && (platform ?? readPlatform()) === 'windows' && typeof win.setOverlayIcon === 'function') {
            // Windows: a picture over the taskbar button, as it has no badge count.
            await win.setOverlayIcon(normalizedCount === undefined ? undefined : (overlay ?? drawBadgeOverlay)(normalizedCount))
            return
          }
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
            const { overlay, platform } = latest.current
            if (overlay !== false && (platform ?? readPlatform()) === 'windows' && typeof win.setOverlayIcon === 'function') {
              await win.setOverlayIcon(undefined)
              return
            }
            await win.setBadgeCount?.(undefined)
            await win.setBadgeLabel?.(undefined)
          })
      cleared.catch((error: unknown) => fail('badge', error))
    }
  }, [enabled, fail])
}
