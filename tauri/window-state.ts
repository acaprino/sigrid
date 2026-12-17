// What a native window says about itself, as marks on the root that the toolkit's stylesheet reads, so the frame
// answers as a native program's does without the app writing anything:
// - `data-window-inactive` while another window is the one being worked in: the bar's name and buttons go quiet;
// - `data-window-maximized` and `data-window-fullscreen`: a window that fills the screen has square corners;
// - `data-window-buttons="overlay"` (asked with `systemButtons: 'overlay'`, and written on macOS only): the system
//   lays its own three buttons over the start of the bar, and the bar keeps their room free (`--titlebar-start`),
//   giving it back in full screen, where the system takes them away.
// The focus is the window's own as Tauri tells it; a fake window that cannot tell is read from the page
// (`document.hasFocus()`). Whether the window is maximized or full screen is read at once and at each change of its
// size, and only the last answer asked is kept. Inert in a browser and on a phone.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { actsWhen, apiOf, listening, reporter, run, type TauriApi, type TauriErrorHandler, type TauriWindow } from './api'
import { readHost, readPlatform, type HostPlatform } from './host'

export type WindowStateOptions = {
  /** `'overlay'`: the system draws its buttons over the start of the bar (macOS `titleBarStyle: "Overlay"`). */
  systemButtons?: 'overlay' | undefined
  /** Override the platform `systemButtons` is checked against. Default: `readPlatform()`. */
  platform?: HostPlatform | undefined
  /** Element that carries the marks. Default: `document.documentElement`. */
  target?: HTMLElement | null | undefined
  /** Where a refused or failed call goes, as `'windowState'`. */
  onError?: TauriErrorHandler | undefined
  /** Default: in a window of its own (`readHost().ownWindow`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake window in a test). */
  api?: Partial<TauriApi> | undefined
}

/** The window as the page last heard of it. */
export type WindowState = {
  /** The window is the one the keys go to. */
  readonly focused: boolean
  /** The window fills the work area of its screen. */
  readonly maximized: boolean
  /** The window fills the whole screen, with no frame. */
  readonly fullscreen: boolean
}

const ACTIVE: WindowState = { focused: true, maximized: false, fullscreen: false }

const pageFocused = () => typeof document === 'undefined' || typeof document.hasFocus !== 'function' || document.hasFocus()

/** Writes an attribute only when its value changes: a mark on the root restyles the whole page. */
function mark(target: HTMLElement, name: string, value: string | null) {
  if (target.getAttribute(name) === value) return
  if (value === null) target.removeAttribute(name)
  else target.setAttribute(name, value)
}

/**
 * Follows the window's focus, maximized and full-screen state and marks them on the root for the stylesheet. Returns
 * the same state for a part that needs it (a bar that hides a button in full screen).
 */
export function useWindowState(options: WindowStateOptions = {}): WindowState {
  const latest = useRef(options)
  latest.current = options
  const enabled = actsWhen(options.enabled, options.api, () => readHost().ownWindow)
  const target = options.target === undefined && typeof document !== 'undefined' ? document.documentElement : options.target
  const overlay = options.systemButtons === 'overlay' && (options.platform ?? readPlatform()) === 'macos'
  const fail = useMemo(() => reporter(() => latest.current.onError), [])
  const [state, setState] = useState<WindowState>(ACTIVE)

  useEffect(() => {
    if (!enabled) {
      setState(ACTIVE)
      return
    }
    let live = true
    let asked = 0
    const patch = (next: Partial<WindowState>) => {
      if (!live) return
      setState((current) => {
        const merged = { ...current, ...next }
        return merged.focused === current.focused && merged.maximized === current.maximized && merged.fullscreen === current.fullscreen ? current : merged
      })
    }
    const api = apiOf(latest.current.api)
    const current = run(() => api.window())
    // Told by each call that needs the window, below.
    current.catch(() => {})

    // Whether it fills the screen is a permission the basics do not have (`core:window:allow-is-fullscreen`): a
    // window that may not say so is told once and then taken as not full screen, and its other marks stay right.
    let fullscreenRefused = false
    const readFullscreen = async (win: TauriWindow) => {
      if (fullscreenRefused || typeof win.isFullscreen !== 'function') return false
      try {
        return await win.isFullscreen()
      } catch (error: unknown) {
        fullscreenRefused = true
        fail('windowState', error)
        return false
      }
    }
    const readSize = () => {
      const mine = ++asked
      current
        .then(async (win) => ({ maximized: await win.isMaximized(), fullscreen: await readFullscreen(win) }))
        .then(
          (size) => {
            if (mine === asked) patch(size)
          },
          (error: unknown) => fail('windowState', error),
        )
    }
    readSize()
    const stopSize = listening(() => current.then((win) => win.onResized(readSize)), 'onResized', fail)

    // The page's own focus: the first answer, and the only one where the window cannot tell.
    const readPage = () => patch({ focused: pageFocused() })
    readPage()
    let stopFocus = () => {}
    let onPage = false
    const listenPage = () => {
      if (onPage || !live || typeof window === 'undefined') return
      onPage = true
      window.addEventListener('focus', readPage)
      window.addEventListener('blur', readPage)
    }
    current.then(
      (win) => {
        if (!live) return
        if (typeof win.onFocusChanged !== 'function') return listenPage()
        stopFocus = listening(() => win.onFocusChanged?.((focused) => patch({ focused })) ?? Promise.resolve(() => {}), 'windowState', (what, error) => {
          fail(what, error)
          listenPage()
        })
      },
      (error: unknown) => {
        fail('windowState', error)
        listenPage()
      },
    )

    return () => {
      live = false
      stopSize()
      stopFocus()
      if (onPage && typeof window !== 'undefined') {
        window.removeEventListener('focus', readPage)
        window.removeEventListener('blur', readPage)
      }
    }
  }, [enabled, fail])

  useLayoutEffect(() => {
    if (!enabled || !target) return
    mark(target, 'data-window-inactive', state.focused ? null : '')
    mark(target, 'data-window-maximized', state.maximized ? '' : null)
    mark(target, 'data-window-fullscreen', state.fullscreen ? '' : null)
    mark(target, 'data-window-buttons', overlay ? 'overlay' : null)
  }, [enabled, target, overlay, state])

  useLayoutEffect(() => {
    if (!enabled || !target) return
    return () => {
      for (const name of ['data-window-inactive', 'data-window-maximized', 'data-window-fullscreen', 'data-window-buttons']) mark(target, name, null)
    }
  }, [enabled, target])

  return enabled ? state : ACTIVE
}
