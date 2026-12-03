// Where the page runs, and the mark of the bar that moves the window. Both are plain reading: nothing of Tauri is
// called or loaded, so they work in a browser and on a server too.
// - Tauri identifies the host with `isTauri` or its injected runtime object.
// - A window of its own is Tauri on a computer: its decorations are off, and the app draws the bar and its three
//   buttons (`TitleBar` with `WindowControls`). On a phone the system draws its own.
// - `DRAG_REGION` goes to `TitleBar`'s `dragProps`: Tauri moves the window from a press on an element that carries
//   it, and maximizes it with a double press. It counts only on the element under the pointer, which is why the bar
//   hands it to its toolbar, its title and its spacers.

/** Where the page runs. */
export type TauriHost = {
  /** In a Tauri window. */
  readonly native: boolean
  /** On a phone or a tablet, in Tauri or in a browser. */
  readonly mobile: boolean
  /** In a window of its own on a computer (Tauri, not on a phone): the app draws the window's bar and buttons. */
  readonly ownWindow: boolean
}

/** The operating system of a Tauri host, or `'web'` when running outside Tauri (or unknown). */
export type HostPlatform = 'ios' | 'android' | 'macos' | 'windows' | 'linux' | 'web'

type Scope = {
  readonly __TAURI_INTERNALS__?: unknown
  readonly isTauri?: boolean
  readonly navigator?: {
    readonly userAgent?: string
    readonly maxTouchPoints?: number
    readonly userAgentData?: { readonly platform?: string }
  }
}

const nativeHost = (page: Scope) => page.isTauri === true || (typeof page.__TAURI_INTERNALS__ === 'object' && page.__TAURI_INTERNALS__ !== null)

/**
 * Reads where the page runs. `scope` is the page's window (a test passes its own); on a server there is none and all
 * three are false.
 */
export function readHost(scope: object | undefined = typeof window === 'undefined' ? undefined : window): TauriHost {
  if (scope === undefined || scope === null) return { native: false, mobile: false, ownWindow: false }
  const page = scope as Scope
  const native = nativeHost(page)
  const platform = platformOf(page)
  const mobile = platform === 'android' || platform === 'ios'
  return { native, mobile, ownWindow: native && !mobile }
}

/**
 * Reads the Tauri host platform: `'ios'`, `'android'`, `'macos'`, `'windows'` or `'linux'` inside Tauri, and `'web'`
 * in a browser or on a server. Plain reading: nothing of Tauri is loaded or called.
 */
export function readPlatform(scope: object | undefined = typeof window === 'undefined' ? undefined : window): HostPlatform {
  if (scope === undefined || scope === null) return 'web'
  const page = scope as Scope
  return nativeHost(page) ? platformOf(page) : 'web'
}

function platformOf(page: Scope): HostPlatform {
  const agent = page.navigator?.userAgent ?? ''
  const hint = page.navigator?.userAgentData?.platform ?? ''
  const touch = page.navigator?.maxTouchPoints ?? 0
  if (/android/i.test(agent) || /android/i.test(hint)) return 'android'
  if (/iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && touch > 1) || /^ios$/i.test(hint)) return 'ios'
  if (/macintosh|mac os x/i.test(agent) || /mac/i.test(hint)) return 'macos'
  if (/windows/i.test(agent) || /win/i.test(hint)) return 'windows'
  if (/linux|x11|cros/i.test(agent) || /linux/i.test(hint)) return 'linux'
  return 'web'
}

/** The attribute Tauri reads to move the window, for `TitleBar dragProps`. */
export const DRAG_REGION = { 'data-tauri-drag-region': '' } as const
