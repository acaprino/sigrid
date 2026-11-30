// Native interaction feedback, opt-in: forwards semantic interaction events (`commit`, `reject`, `undo`, `detent`)
// from the page's interaction bridge to a command of the app's native side (for example haptics, system sound or
// taskbar cues). Only serializable fields are sent (never functions or DOM rectangles). In a browser it does nothing
// and loads nothing of Tauri; a refused or failed call goes to `onError` as `interaction`.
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
      const payload = current.args
        ? current.args(event)
        : {
            kind: event.kind,
            tone: event.tone,
            source: event.source,
            ...(event.commandId !== undefined ? { commandId: event.commandId } : {}),
            ...(event.cue !== undefined ? { cue: event.cue } : {}),
          }
      const tauri = apiOf(current.api)
      run(() => tauri.invoke(current.command, payload)).catch((error: unknown) => fail('interaction', error))
    },
    [fail],
  )
}
