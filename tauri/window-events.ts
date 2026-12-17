// What the system asks of a window from outside the page, handed to the app as it would expect from a native program:
// - `useCloseGuard`: the person closes the window while something would be lost. The window stays open and the app
//   asks with its own `ConfirmDialog`; `close()` then closes it without asking again.
// - `useNativeFileDrop`: files dragged from the system over the window. The page hears where they are (in CSS pixels)
//   and whether they are over it, so a drop area can light up, and receives their paths on the drop. Tauri keeps the
//   browser's own `drop` event for itself unless the window turns `dragDropEnabled` off.
// - `useDeepLinks` (`tauri-plugin-deep-link`): the links that opened the app (its own scheme, or a verified web
//   address), the one it was started with and every one after.
// All three do nothing in a browser, stop listening on unmount (also when Tauri answers after it) and send a refused
// or failed call to `onError`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { actsWhen, apiOf, listening, reporter, run, type TauriApi, type TauriDragDropPayload, type TauriErrorHandler } from './api'
import { readHost } from './host'

type EventOptions = {
  /** Where a refused or failed call goes. Without it a failure is dropped, never thrown. */
  onError?: TauriErrorHandler | undefined
  /** Default: in a Tauri window of its own (`readHost().ownWindow`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window in a test). */
  api?: Partial<TauriApi> | undefined
}

export type CloseGuardOptions = EventOptions

export type CloseGuard = {
  /** Closes the window without asking the guard again (after the person confirmed). */
  close(): void
}

/**
 * Keeps the window open while `shouldBlock` says so (unsaved work), calling `onBlocked` each time the person tried to
 * close it, so the app can ask. `shouldBlock` is read at the moment of the request: it can be a value or a function.
 */
export function useCloseGuard(shouldBlock: boolean | (() => boolean), onBlocked?: () => void, options: CloseGuardOptions = {}): CloseGuard {
  const latest = useRef({ shouldBlock, onBlocked, options })
  latest.current = { shouldBlock, onBlocked, options }
  const enabled = actsWhen(options.enabled, options.api, () => readHost().ownWindow)
  const on = useRef(enabled)
  on.current = enabled
  const fail = useMemo(() => reporter(() => latest.current.options.onError), [])

  useEffect(() => {
    if (!enabled) return
    const api = apiOf(latest.current.options.api)
    const current = run(() => api.window())
    return listening(
      () =>
        current.then((win) => {
          if (typeof win.onCloseRequested !== 'function') throw new Error('The close request needs @tauri-apps/api 2 (`onCloseRequested`).')
          return win.onCloseRequested((event) => {
            const { shouldBlock: block, onBlocked: blocked } = latest.current
            if (!(typeof block === 'function' ? block() : block)) return
            event.preventDefault()
            blocked?.()
          })
        }),
      'closeRequested',
      fail,
    )
  }, [enabled, fail])

  const close = useCallback(() => {
    if (!on.current) return
    const api = apiOf(latest.current.options.api)
    run(() => api.window())
      .then((win) => (typeof win.destroy === 'function' ? win.destroy() : win.close()))
      .catch((error: unknown) => fail('closeRequested', error))
  }, [fail])

  return useMemo(() => ({ close }), [close])
}

/** Where dragged files are, in CSS pixels from the top left corner of the page. */
export type NativeDropPoint = { readonly x: number; readonly y: number }

export type NativeFileDropOptions = EventOptions & {
  /** Called as the files move over the window, for a drop area that follows them. */
  onOver?: ((point: NativeDropPoint) => void) | undefined
}

export type NativeFileDropState = {
  /** Files from the system are over the window now. */
  readonly over: boolean
  /** The files being dragged, known from the moment they enter. */
  readonly paths: readonly string[]
}

const IDLE: NativeFileDropState = { over: false, paths: [] }

/** Tauri tells the place in physical pixels: the page counts in CSS pixels. */
const toPage = (position: { readonly x: number; readonly y: number }): NativeDropPoint => {
  const ratio = (typeof window !== 'undefined' && window.devicePixelRatio) || 1
  return { x: position.x / ratio, y: position.y / ratio }
}

/**
 * Receives the files the person drops on the window from the system: `onDrop` gets their paths and where they fell.
 * Returns whether files are over the window now and which, to light a drop area up.
 */
export function useNativeFileDrop(onDrop: (paths: readonly string[], point: NativeDropPoint) => void, options: NativeFileDropOptions = {}): NativeFileDropState {
  const latest = useRef({ onDrop, options })
  latest.current = { onDrop, options }
  const enabled = actsWhen(options.enabled, options.api, () => readHost().ownWindow)
  const fail = useMemo(() => reporter(() => latest.current.options.onError), [])
  const [state, setState] = useState<NativeFileDropState>(IDLE)

  useEffect(() => {
    if (!enabled) {
      setState(IDLE)
      return
    }
    let live = true
    const api = apiOf(latest.current.options.api)
    const told = ({ payload }: { payload: TauriDragDropPayload }) => {
      if (!live) return
      if (payload.type === 'enter') setState({ over: true, paths: payload.paths })
      else if (payload.type === 'over') latest.current.options.onOver?.(toPage(payload.position))
      else {
        setState(IDLE)
        if (payload.type === 'drop' && payload.paths.length > 0) latest.current.onDrop(payload.paths, toPage(payload.position))
      }
    }
    const stop = listening(
      () =>
        run(() => api.webview()).then((webview) => {
          if (typeof webview.onDragDropEvent !== 'function') throw new Error('Dropping files needs @tauri-apps/api 2 (`onDragDropEvent`).')
          return webview.onDragDropEvent(told)
        }),
      'fileDrop',
      fail,
    )
    return () => {
      live = false
      stop()
    }
  }, [enabled, fail])

  return enabled ? state : IDLE
}

export type DeepLinksOptions = Omit<EventOptions, 'enabled'> & {
  /** Default: in Tauri (`readHost().native`), on a computer or a phone, or when `api` is given. */
  enabled?: boolean | undefined
}

/**
 * Calls `onOpen` with the links that opened the app: the ones it was started with, once, and each one that arrives
 * while it runs. Needs `tauri-plugin-deep-link` and its schemes in the app's configuration.
 */
export function useDeepLinks(onOpen: (urls: readonly string[]) => void, options: DeepLinksOptions = {}): void {
  const latest = useRef({ onOpen, options })
  latest.current = { onOpen, options }
  const enabled = actsWhen(options.enabled, options.api, () => readHost().native)
  const fail = useMemo(() => reporter(() => latest.current.options.onError), [])

  useEffect(() => {
    if (!enabled) return
    let live = true
    const api = apiOf(latest.current.options.api)
    const told = (urls: unknown) => {
      if (!live || !Array.isArray(urls)) return
      const links = urls.filter((url): url is string => typeof url === 'string' && url.length > 0)
      if (links.length > 0) latest.current.onOpen(links)
    }
    run(() => api.invoke('plugin:deep-link|get_current')).then(told, (error: unknown) => fail('deepLink', error))
    const stop = listening(() => api.listen<unknown>('deep-link://new-url', (event) => told(event.payload)), 'deepLink', fail)
    return () => {
      live = false
      stop()
    }
  }, [enabled, fail])
}
