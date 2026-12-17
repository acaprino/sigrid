// One-line native-first Tauri root integration: stamps native host markers (`data-native-host`, `data-tauri`,
// `data-platform`) so overscroll locks automatically, intercepts Android Back to dismiss open Sigrid overlays before
// history or double-press root exit, forwards Sigrid's interaction events to mobile haptics without manual
// `useInteractionEvents` wiring, syncs mobile system bars (`set_system_bars`) with the active scheme and ground
// colour, and marks a desktop window's focus, maximized and full-screen state on the root (`useWindowState`). Inert in
// a browser: loads nothing of `@tauri-apps/api`.
import { useEffect } from 'react'
import type { TauriApi, TauriBackPayload, TauriErrorHandler } from './api'
import { useBackNavigation, type BackNavigationHandler } from './back'
import { useHaptics, type HapticCall, type InteractionFeedbackEvent } from './interaction'
import { useNativeMenu, type NativeMenuOptions } from './menu'
import { useNativeHost, type NativeHostOptions, type NativeHostState } from './native-host'
import { SIGRID_PLUGIN } from './plugin'
import { useWindowReady, type WindowReadyOptions } from './ready'
import { useWindowState, type WindowStateOptions } from './window-state'
import { DEFAULT_SYSTEM_BARS_COMMAND, useWindowTheme } from './window-theme'

// Shared symbol with `InteractionProvider` (in `src/internal/interaction.ts`) so `@acaprino/sigrid/tauri` never imports `src/`.
const EXTERNAL_LISTENERS_KEY = Symbol.for('sigrid.interaction.external')
type ExternalListener = (event: InteractionFeedbackEvent) => void

export type TauriNativeOptions = {
  /** Override host marker options (`useNativeHost`). */
  host?: NativeHostOptions | undefined
  /** Optional app-level Android Back handler run after open Sigrid overlays are dismissed. */
  onBack?: BackNavigationHandler | undefined
  /** Dismiss open Sigrid overlays on Android Back before `onBack`. Default `true`. */
  closeOverlays?: boolean | undefined
  /** Milliseconds requiring a second Back press at the root before exiting. Defaults to `2000` when `onExitPrompt` is set. */
  exitConfirmMs?: number | undefined
  /** Called on the first Back press at the root when double-press exit confirmation is active (e.g. show a notice). */
  onExitPrompt?: (() => void) | undefined
  /** Custom fallback when Android Back reaches the bottom of the stack. */
  onUnhandledBack?: ((payload: TauriBackPayload) => void) | undefined
  /** Enable Android Back integration. Default `true` on Android Tauri. */
  back?: boolean | undefined
  /** Enable automatic mobile haptics subscribed to Sigrid's root `InteractionProvider`. Default `true` on mobile Tauri. */
  haptics?: boolean | undefined
  /** Custom mapping from Sigrid interaction events to native haptic calls. */
  hapticMap?: ((event: InteractionFeedbackEvent) => HapticCall | null) | undefined
  /** Sync Android/iOS system bars (`set_system_bars`) with the active scheme and `--color-paper` ground colour. Default `true` on mobile Tauri. */
  systemBars?: boolean | undefined
  /** Native command name for mobile system bars. Default `'set_system_bars'`. */
  systemBarsCommand?: string | undefined
  /** Also sync the desktop window theme via `window.setTheme`. Default `false` (leave `false` when a shell plugin owns desktop theme). */
  windowTheme?: boolean | undefined
  /** Signal first-paint readiness to reveal a hidden desktop window (`visible: false`) or release a native mobile splash screen (`app_ready`). Default `false`. */
  ready?: boolean | Omit<WindowReadyOptions, 'enabled' | 'onError' | 'api'> | undefined
  /** Mirror mounted `CommandsProvider` commands into the native OS desktop menu bar (`useNativeMenu`). Default `false`. */
  nativeMenu?: boolean | Omit<NativeMenuOptions, 'enabled' | 'onError' | 'api'> | undefined
  /**
   * Mark the window's focus, maximized and full-screen state on the root (`useWindowState`), so the bar goes quiet in
   * an inactive window and a window that fills the screen has square corners. Default `true` in a desktop window.
   * `{ systemButtons: 'overlay' }` also keeps the room of macOS's own buttons free at the start of the bar.
   */
  windowState?: boolean | Pick<WindowStateOptions, 'systemButtons' | 'platform'> | undefined
  /**
   * The app carries the toolkit's own native plugin (`tauri-plugin-sigrid`): the system bars and the first-frame
   * signal go to its commands (`SIGRID_PLUGIN`) instead of commands the app would write itself. Default `false`.
   */
  plugin?: boolean | undefined
  /** Explicit scheme (`'light' | 'dark'`). Omitted: observes `document.documentElement.dataset.scheme`. */
  scheme?: 'light' | 'dark' | undefined
  /** Master override for all native hooks (useful in tests). */
  enabled?: boolean | undefined
  /** Reports failed Tauri calls across Back, haptics and theme sync. */
  onError?: TauriErrorHandler | undefined
  /** Fake Tauri API for unit tests without a native host. */
  api?: Partial<TauriApi> | undefined
}

export type TauriNativeProps = TauriNativeOptions

/**
 * Wires every Sigrid native-first Tauri behaviour at the app root in one call: host markers + overscroll lock,
 * Android Back overlay dismissal & double-back exit, automatic mobile interaction haptics, and mobile system-bars
 * theme sync. Does nothing and loads nothing of Tauri in a browser.
 */
export function useTauriNative(options: TauriNativeOptions = {}): NativeHostState {
  const hostState = useNativeHost({
    ...options.host,
    enabled: options.host?.enabled ?? options.enabled,
  })
  const isMobileNative = hostState.host.native && hostState.host.mobile

  useBackNavigation(options.onBack, {
    closeOverlays: options.closeOverlays,
    exitConfirmMs: options.exitConfirmMs,
    onExitPrompt: options.onExitPrompt,
    onUnhandled: options.onUnhandledBack,
    enabled: options.back === false ? false : options.enabled,
    onError: options.onError,
    api: options.api,
  })

  const sendHaptic = useHaptics({
    map: options.hapticMap,
    enabled: options.haptics === false ? false : options.enabled,
    onError: options.onError,
    api: options.api,
  })

  const hapticsActive = options.haptics !== false && (options.enabled ?? (options.api !== undefined || isMobileNative))
  useEffect(() => {
    if (!hapticsActive || typeof window === 'undefined') return
    let set = Reflect.get(window, EXTERNAL_LISTENERS_KEY) as Set<ExternalListener> | undefined
    if (!set) {
      set = new Set<ExternalListener>()
      Reflect.set(window, EXTERNAL_LISTENERS_KEY, set)
    }
    set.add(sendHaptic)
    return () => {
      set.delete(sendHaptic)
      if (set.size === 0 && Reflect.get(window, EXTERNAL_LISTENERS_KEY) === set) {
        Reflect.deleteProperty(window, EXTERNAL_LISTENERS_KEY)
      }
    }
  }, [hapticsActive, sendHaptic])

  useWindowTheme(options.scheme, {
    command: options.systemBarsCommand ?? (options.plugin ? SIGRID_PLUGIN.systemBars : DEFAULT_SYSTEM_BARS_COMMAND),
    mobile: true,
    enabled: options.systemBars === false ? false : (options.enabled ?? (options.api !== undefined || isMobileNative)),
    onError: options.onError,
    api: options.api,
  })

  useWindowTheme(options.scheme, {
    enabled: options.windowTheme === true ? (options.enabled ?? hostState.host.ownWindow) : false,
    onError: options.onError,
    api: options.api,
  })

  const stateConfig = typeof options.windowState === 'object' ? options.windowState : undefined
  useWindowState({
    ...stateConfig,
    target: options.host?.target,
    // Asked for, it follows the master switch as the other parts do; left out, it acts only in a real desktop window.
    enabled: options.windowState === false
      ? false
      : options.windowState
        ? (options.enabled ?? (options.api !== undefined || hostState.host.ownWindow))
        : hostState.host.ownWindow && options.enabled !== false,
    onError: options.onError,
    api: options.api,
  })

  const readyConfig = typeof options.ready === 'object' ? options.ready : undefined
  useWindowReady({
    ...(options.plugin ? { command: SIGRID_PLUGIN.ready } : {}),
    ...readyConfig,
    enabled: options.ready ? (options.enabled ?? (options.api !== undefined || hostState.host.native)) : false,
    onError: options.onError,
    api: options.api,
  })

  const menuConfig = typeof options.nativeMenu === 'object' ? options.nativeMenu : undefined
  useNativeMenu({
    ...menuConfig,
    enabled: options.nativeMenu ? (options.enabled ?? (options.api !== undefined || hostState.host.ownWindow)) : false,
    onError: options.onError,
    api: options.api,
  })

  return hostState
}

/**
 * Mount once at the root of a Sigrid app (inside or beside `CommandsProvider`) for zero-config Tauri desktop and
 * mobile integration. Silent in browsers.
 */
export function TauriNative(props: TauriNativeProps): null {
  useTauriNative(props)
  return null
}
