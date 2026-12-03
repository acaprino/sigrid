// Native interaction feedback and mobile haptics, opt-in: forwards semantic interaction events (`commit`, `reject`,
// `undo`, `detent`) from the page's interaction bridge to a command of the app's native side or directly to Tauri 2's
// `tauri-plugin-haptics` commands on mobile. Only serializable fields are sent (never functions or DOM rectangles). In
// a browser it does nothing and loads nothing of Tauri; a refused or failed call goes to `onError` as `interaction` or
// `haptics`.
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler } from './api'
import { readHost } from './host'

/** Structural view of an event emitted by Sigrid's interaction bridge (`useInteractionEvents`). */
export type InteractionFeedbackEvent = {
  kind: string
  tone: string
  source: string
  commandId?: string | undefined
  cue?: string | undefined
  ts?: number | undefined
}

/** Event kinds forwarded to the native command by default (`start` and `cue` stay on the page). */
export const DEFAULT_FEEDBACK_KINDS: readonly string[] = ['commit', 'reject', 'undo', 'detent']
const HAPTIC_DETENT_COOLDOWN_MS = 80

/** One Tauri haptics plugin invocation produced for an interaction event. */
export type HapticCall = {
  /** Native Tauri command name (e.g. `plugin:haptics|selection_feedback`). */
  readonly command: string
  /** Serializable arguments for the command, when required. */
  readonly args?: Record<string, unknown> | undefined
}

/**
 * Standard Tauri v2 `tauri-plugin-haptics` calls mapped from Sigrid's interaction tones and kinds. Requires the
 * corresponding `haptics:allow-*` permissions in the mobile app's capability file.
 */
export const TAURI_HAPTIC_MAP = {
  selection: { command: 'plugin:haptics|selection_feedback' },
  light: { command: 'plugin:haptics|impact_feedback', args: { style: 'light' } },
  medium: { command: 'plugin:haptics|impact_feedback', args: { style: 'medium' } },
  error: { command: 'plugin:haptics|notification_feedback', args: { type: 'error' } },
} as const satisfies Record<string, HapticCall>

/** Maps one Sigrid interaction event to its default Tauri mobile haptic call, or `null` when silent. */
export function mapHapticEvent(event: InteractionFeedbackEvent): HapticCall | null {
  if (event.kind === 'detent') return TAURI_HAPTIC_MAP.selection
  if (event.kind === 'reject') return TAURI_HAPTIC_MAP.error
  if (event.kind === 'undo') return TAURI_HAPTIC_MAP.light
  if (event.kind === 'commit') {
    if (event.tone === 'delete') return TAURI_HAPTIC_MAP.medium
    if (event.tone === 'toggle') return TAURI_HAPTIC_MAP.selection
    return TAURI_HAPTIC_MAP.light
  }
  return null
}

export type HapticsOptions = {
  /** Custom mapping from an interaction event to a native haptic call (return `null` to stay silent). Default `mapHapticEvent`. */
  map?: ((event: InteractionFeedbackEvent) => HapticCall | null) | undefined
  /** Where a refused or failed haptic call goes, as `haptics`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on Tauri mobile (`readHost().native && readHost().mobile`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

export type InteractionFeedbackOptions = {
  /** The app's native command that receives interaction feedback (e.g. `plugin:imago-shell|feedback`). */
  command: string
  /** Event kinds forwarded to `command`. Default `DEFAULT_FEEDBACK_KINDS` (`commit`, `reject`, `undo`, `detent`). */
  kinds?: readonly string[] | undefined
  /** Arguments sent to `command` for an event. Default `{ kind, tone, source, commandId?, cue? }`. */
  args?: ((event: InteractionFeedbackEvent) => Record<string, unknown>) | undefined
  /** Where a refused or failed call goes, as `interaction`. */
  onError?: TauriErrorHandler | undefined
  /** Default: in a Tauri app (`readHost().native`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake `invoke` in a test). */
  api?: Partial<TauriApi> | undefined
}

/**
 * Returns a stable listener to pass to `useInteractionEvents`: maps Sigrid interaction events (`detent`, `commit`,
 * `undo`, `reject`) to Tauri mobile haptics (`tauri-plugin-haptics`). Silent in browsers and on desktop by default.
 */
export function useHaptics(options: HapticsOptions = {}): (event: InteractionFeedbackEvent) => void {
  const latest = useRef(options)
  const lastDetent = useRef(-Infinity)
  useEffect(() => {
    latest.current = options
  })
  const fail = useMemo(() => reporter(() => latest.current.onError), [])

  return useCallback(
    (event: InteractionFeedbackEvent) => {
      const current = latest.current
      if (event.source === 'program' || (typeof document !== 'undefined' && document.hidden)) return
      if (!actsWhen(current.enabled, current.api, () => {
        const host = readHost()
        return host.native && host.mobile
      })) return
      void run(() => {
        const now = performance.now()
        if (event.kind === 'detent' && now - lastDetent.current < HAPTIC_DETENT_COOLDOWN_MS) return
        const call = (current.map ?? mapHapticEvent)(event)
        if (!call) return
        if (event.kind === 'detent') lastDetent.current = now
        const tauri = apiOf(current.api)
        return call.args === undefined ? tauri.invoke(call.command) : tauri.invoke(call.command, call.args)
      }).catch((error: unknown) => fail('haptics', error))
    },
    [fail],
  )
}

/**
 * Returns a stable listener to pass to `useInteractionEvents`: each matching event is forwarded to the native command
 * as a plain JSON-serializable object. In a browser nothing is sent and nothing of Tauri is loaded.
 */
export function useInteractionFeedback(options: InteractionFeedbackOptions): (event: InteractionFeedbackEvent) => void {
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  const fail = useMemo(() => reporter(() => latest.current.onError), [])

  return useCallback(
    (event: InteractionFeedbackEvent) => {
      const current = latest.current
      if (!actsWhen(current.enabled, current.api, () => readHost().native)) return
      const kinds = current.kinds ?? DEFAULT_FEEDBACK_KINDS
      if (!kinds.includes(event.kind)) return
      void run(() => {
        const payload = current.args ? current.args(event) : {
          kind: event.kind,
          tone: event.tone,
          source: event.source,
          ...(event.commandId !== undefined ? { commandId: event.commandId } : {}),
          ...(event.cue !== undefined ? { cue: event.cue } : {}),
        }
        return apiOf(current.api).invoke(current.command, payload)
      }).catch((error: unknown) => fail('interaction', error))
    },
    [fail],
  )
}
