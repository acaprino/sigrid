// Android hardware and gesture Back for Tauri mobile apps. Each event channel owns its stack of page handlers.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { actsWhen, apiOf, listening, reporter, run, type TauriApi, type TauriBackPayload, type TauriErrorHandler } from './api'
import { readPlatform } from './host'

/**
 * Handles a back press. Returning `false` passes it to the next handler; `true` or `undefined` consumes it.
 */
export type BackNavigationHandler = () => boolean | void

export type BackNavigationOptions = {
  /** Dismiss open Sigrid overlays before running this handler. Default `true`. */
  closeOverlays?: boolean | undefined
  /** Custom Tauri event name instead of the native Android listener. */
  event?: string | undefined
  /** Runs when the press reaches the bottom of the stack. By default uses history or exits on native Android (Tauri 2.12+). */
  onUnhandled?: ((payload: TauriBackPayload) => void) | undefined
  /** Milliseconds requiring a second Back press at the root before exiting. Defaults to `2000` when `onExitPrompt` is set, else `0`. */
  exitConfirmMs?: number | undefined
  /** Called on the first Back press at the root when double-press exit confirmation is active (e.g. to show a notice). */
  onExitPrompt?: (() => void) | undefined
  /** Reports listener, cleanup and native exit errors as `back`, `unlisten` or `exit`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on Android Tauri, or when `api` is given. */
  enabled?: boolean | undefined
  /** Override Tauri calls, for example to test the hook without a host. */
  api?: Partial<TauriApi> | undefined
}

const OPEN_OVERLAY_SELECTOR = [
  'dialog-content', 'sheet-content', 'command-palette', 'dropdown-menu-content', 'dropdown-menu-sub-content',
  'popover-content', 'filter-popover-content', 'date-field-content', 'select-content', 'combobox-content', 'searchable-select-content',
  'chips-suggestions', 'color-picker-content', 'context-menu', 'speed-dial',
].map((slot) => `[data-slot="${slot}"][data-state="open"]`).join(', ')

type StackEntry = () => { handler: BackNavigationHandler | undefined; options: BackNavigationOptions }
type SharedChannel = {
  readonly stack: StackEntry[]
  stop: () => void
  lastRootPressAt: number
  lastErrorHandler?: TauriErrorHandler | undefined
}
const DEFAULT_EXIT_CONFIRM_MS = 2000
const DEFAULT_API_KEY = {}
const channelsByApi = new WeakMap<object, Map<string | undefined, SharedChannel>>()
// Shared with Sigrid's overlay handlers without loading toolkit code in the Tauri entry.
const ESCAPE_LEFT = Symbol.for('sigrid.overlay.escape-left')
const BACK_ESCAPE = Symbol.for('sigrid.overlay.back')

function dismissTopOverlay(): boolean {
  if (typeof document === 'undefined') return false
  const active = document.activeElement
  // Ark temporarily sets aria-hidden on sibling portal containers when a modal changes. The layer itself owns Back.
  const layers = Array.from(document.querySelectorAll<HTMLElement>(OPEN_OVERLAY_SELECTOR)).filter((el) => !el.closest('[hidden], [inert]'))
  const top = layers.slice().reverse().find((el) => !el.hasAttribute('data-inspector-form') || (active !== null && el.contains(active)))
  if (!top) return false
  // An inspector passed over above `top` in Zag's stack takes the Escape first, so a refusal is its own, not top's.
  const order = (el: HTMLElement) => Number(el.style.getPropertyValue('--layer-index') || Number.NaN)
  const passed = layers.slice(layers.indexOf(top) + 1).some((el) => order(el) > order(top))
  const target = active && top.contains(active) ? active : top
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  Reflect.set(event, BACK_ESCAPE, true)
  const handled = !target.dispatchEvent(event)
  // A layer that declined the key (a sheet whose `closesOnEscape` said no) and stays open keeps Back while it is the
  // person's place: it is modal, or the focus is in it and no inspector above it refused the key instead.
  const mine = top.getAttribute('aria-modal') === 'true' || (!passed && top.contains(active))
  const accepted = handled && (Reflect.get(event, ESCAPE_LEFT) !== true || mine)
  return accepted || !top.isConnected || top.getAttribute('data-state') !== 'open'
}

function dispatchBack(channel: SharedChannel, payload: TauriBackPayload, exit: TauriApi['exit'], fail: TauriErrorHandler): void {
  const { stack } = channel
  if (stack.length === 0) return
  const entries = stack.slice().reverse()
  let overlaysChecked = false
  for (const entry of entries) {
    if (!stack.includes(entry)) continue
    const { handler, options } = entry()
    if (!overlaysChecked && options.closeOverlays !== false) {
      overlaysChecked = true
      if (dismissTopOverlay()) return
    }
    if (handler && handler() !== false) return
  }

  for (const entry of entries) {
    if (!stack.includes(entry)) continue
    const fallback = entry().options.onUnhandled
    if (fallback) {
      fallback(payload)
      return
    }
  }

  if (stack.length === 0) return
  if (payload.canGoBack && typeof window !== 'undefined') {
    channel.lastRootPressAt = -Infinity
    window.history.back()
  } else if (exit) {
    let confirmMs = 0
    let onExitPrompt: (() => void) | undefined
    for (const entry of entries) {
      if (!stack.includes(entry)) continue
      const { exitConfirmMs, onExitPrompt: prompt } = entry().options
      if (exitConfirmMs !== undefined || prompt !== undefined) {
        confirmMs = exitConfirmMs ?? (prompt ? DEFAULT_EXIT_CONFIRM_MS : 0)
        onExitPrompt = prompt
        break
      }
    }
    if (confirmMs > 0) {
      const now = Date.now()
      if (now - channel.lastRootPressAt > confirmMs) {
        channel.lastRootPressAt = now
        onExitPrompt?.()
        return
      }
      channel.lastRootPressAt = -Infinity
    }
    void run(() => exit(0)).catch((error: unknown) => fail('exit', error))
  }
}

function channelMapFor(api: Partial<TauriApi> | undefined): Map<string | undefined, SharedChannel> {
  const key = api ?? DEFAULT_API_KEY
  let map = channelsByApi.get(key)
  if (!map) {
    map = new Map()
    channelsByApi.set(key, map)
  }
  return map
}

/** Registers a handler for Android Back. Nested handlers on the same channel run last-registered first. */
export function useBackNavigation(handler?: BackNavigationHandler, options: BackNavigationOptions = {}): void {
  const latest = useRef({ handler, options })
  useLayoutEffect(() => { latest.current = { handler, options } }, [handler, options])
  const enabled = actsWhen(options.enabled, options.api, () => readPlatform() === 'android')
  const { event, api } = options

  useEffect(() => {
    if (!enabled) return
    const entry: StackEntry = () => latest.current
    const channels = channelMapFor(api)
    let channel = channels.get(event)
    if (channel) {
      channel.stack.push(entry)
    } else {
      const current: SharedChannel = { stack: [entry], stop: () => {}, lastRootPressAt: -Infinity }
      channel = current
      channels.set(event, current)
      const tauri = apiOf(api)
      const fail = reporter(() => {
        for (let i = current.stack.length - 1; i >= 0; i -= 1) {
          const onError = current.stack[i]!().options.onError
          if (onError) return onError
        }
        return current.lastErrorHandler
      })
      const exit = event ? undefined : api?.exit ?? (!api?.onBackButtonPress || readPlatform() === 'android' ? tauri.exit : undefined)
      const dispatch = (payload: TauriBackPayload) => dispatchBack(current, payload, exit, fail)
      current.stop = listening(
        () => event
          ? tauri.listen<Partial<TauriBackPayload> | undefined>(event, ({ payload }) => {
              dispatch({ canGoBack: Boolean(payload?.canGoBack) })
            })
          : tauri.onBackButtonPress(dispatch),
        'back',
        fail,
      )
    }

    return () => {
      const at = channel.stack.indexOf(entry)
      if (at >= 0) channel.stack.splice(at, 1)
      if (channel.stack.length === 0) {
        channel.lastErrorHandler = latest.current.options.onError
        channels.delete(event)
        channel.stop()
      }
    }
  }, [enabled, event, api])
}
