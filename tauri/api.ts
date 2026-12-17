// The calls the `./tauri` entry makes to a Tauri window, and the one place that loads Tauri's API. Each part of the
// entry takes an `api` to call instead (a test passes a fake window, webview, `invoke` or `listen`); what it leaves out
// is `tauriApi`, which imports `@tauri-apps/api` only inside its functions, the first time one is called. So a page in
// a browser that imports the entry loads nothing of Tauri. The types are the entry's own: they name no type of
// `@tauri-apps/api`, and `tauriApi` checks that Tauri's window and webview fit them.

/** The function that stops listening. Tauri's own returns a promise. */
export type Unlisten = () => unknown

/** Taskbar or dock progress bar status (`@tauri-apps/api/window`). */
export type TauriProgressBarStatus = 'none' | 'normal' | 'indeterminate' | 'paused' | 'error'

/** Taskbar or dock progress bar state passed to `window.setProgressBar`. */
export type TauriProgressBarState = {
  /** Progress bar mode (`'none'` clears the indicator). */
  status?: TauriProgressBarStatus | undefined
  /** Progress percentage from `0` to `100`. */
  progress?: number | undefined
}

/** Attention level for `window.requestUserAttention`. */
export type TauriUserAttention = 'critical' | 'informational'

/** Screen position in logical window pixels for a native context menu popup. */
export type TauriMenuPosition = {
  /** Horizontal offset from the window's start edge in logical pixels. */
  x: number
  /** Vertical offset from the window's top edge in logical pixels. */
  y: number
}

/** One entry in a native desktop menu bar or context menu (`@tauri-apps/api/menu`). */
export type TauriMenuItem =
  | {
      /** Stable item identifier. */
      id: string
      /** Label displayed in the native OS menu. */
      text: string
      /** Whether the item can be activated. Default `true`. */
      enabled?: boolean | undefined
      /** When set, renders a native checkable menu item with this checked state. */
      checked?: boolean | undefined
      /** Tauri accelerator string (e.g. `'CmdOrCtrl+K'`). */
      accelerator?: string | undefined
      /** Invoked when the person picks this menu item. */
      action?: (() => void) | undefined
    }
  | {
      /** Native menu separator line. */
      separator: true
    }
  | {
      /** An item the system itself carries out and names (`'Copy'`, `'Quit'`, `'Minimize'`…), with its own key. */
      predefined: TauriPredefinedMenuItem
      /** A label instead of the system's own (a translation). */
      text?: string | undefined
    }
  | {
      /** Optional submenu identifier (e.g. `'__tauri_window_menu__'`, `'__tauri_help_menu__'`). */
      id?: string | undefined
      /** Submenu heading shown in the native menu bar or parent menu. */
      text: string
      /** Child items of the submenu. */
      items: readonly TauriMenuItem[]
    }

/** The items a system carries out itself (`PredefinedMenuItem` of `@tauri-apps/api/menu`). */
export type TauriPredefinedMenuItem =
  | 'About'
  | 'Services'
  | 'Hide'
  | 'HideOthers'
  | 'ShowAll'
  | 'Quit'
  | 'Undo'
  | 'Redo'
  | 'Cut'
  | 'Copy'
  | 'Paste'
  | 'SelectAll'
  | 'Minimize'
  | 'Maximize'
  | 'Fullscreen'
  | 'CloseWindow'
  | 'BringAllToFront'

/** Handle to a built native OS menu (`@tauri-apps/api/menu`). */
export type TauriMenuHandle = {
  /** Installs this menu as the application menu (macOS top menu bar, or default menu). */
  setAsAppMenu(): Promise<unknown>
  /** Installs this menu on the current window (Windows and Linux). */
  setAsWindowMenu(): Promise<unknown>
  /** Displays this menu as a native OS context menu at `at` (or at the current pointer position). */
  popup(at?: TauriMenuPosition): Promise<unknown>
  /** Releases the native menu handle when no longer active. */
  close(): Promise<unknown>
}

/** The window as the entry calls it: what `getCurrentWindow()` gives, or a fake one. */
export type TauriWindow = {
  minimize(): Promise<unknown>
  toggleMaximize(): Promise<unknown>
  close(): Promise<unknown>
  isMaximized(): Promise<boolean>
  /** Calls `handler` at each change of the window's size, until the returned function is called. */
  onResized(handler: () => void): Promise<Unlisten>
  setTheme(theme: 'light' | 'dark' | null): Promise<unknown>
  /** Shows a window started with `visible: false` once its first frame has painted. */
  show?(): Promise<unknown>
  /** Updates the taskbar (Windows/Linux) or dock (macOS) progress indicator. */
  setProgressBar?(state: TauriProgressBarState): Promise<unknown>
  /** Sets the taskbar/dock numeric badge count, or clears it when `undefined`. */
  setBadgeCount?(count?: number): Promise<unknown>
  /** Sets the macOS dock badge label, or clears it when `undefined`. */
  setBadgeLabel?(label?: string): Promise<unknown>
  /** Flashes the taskbar button or bounces the dock icon until the window is focused. */
  requestUserAttention?(type: TauriUserAttention | null): Promise<unknown>
  /** Whether the window fills the screen with no frame of its own. */
  isFullscreen?(): Promise<boolean>
  /** Whether the window is the one the keys go to. */
  isFocused?(): Promise<boolean>
  /** Calls `handler` each time the window gains (`true`) or loses (`false`) the focus. */
  onFocusChanged?(handler: (focused: boolean) => void): Promise<Unlisten>
  /** Calls `handler` when the person asks to close the window; `preventDefault()` keeps it open. */
  onCloseRequested?(handler: (event: TauriCloseRequest) => void | Promise<void>): Promise<Unlisten>
  /** Closes the window without asking again. */
  destroy?(): Promise<unknown>
  /** Draws a small picture over the taskbar button (Windows), or clears it with `undefined`. `rgba` is `width × height × 4` bytes. */
  setOverlayIcon?(icon?: TauriRgbaImage): Promise<unknown>
}

/** A request to close the window, which a handler can refuse. */
export type TauriCloseRequest = {
  preventDefault(): void
}

/** A picture as raw pixels: four bytes for each one, red, green, blue and alpha, row after row. */
export type TauriRgbaImage = {
  readonly rgba: Uint8Array
  readonly width: number
  readonly height: number
}

/** What the system tells while files are dragged over the window, in physical pixels from its top left corner. */
export type TauriDragDropPayload =
  | { readonly type: 'enter'; readonly paths: readonly string[]; readonly position: { readonly x: number; readonly y: number } }
  | { readonly type: 'over'; readonly position: { readonly x: number; readonly y: number } }
  | { readonly type: 'drop'; readonly paths: readonly string[]; readonly position: { readonly x: number; readonly y: number } }
  | { readonly type: 'leave' }

/** The webview as the entry calls it: what `getCurrentWebview()` gives, or a fake one. */
export type TauriWebview = {
  /** 1 is 100%. */
  setZoom(scale: number): Promise<unknown>
  /** Calls `handler` while files from the system are dragged over the webview and when they are dropped on it. */
  onDragDropEvent?(handler: (event: { payload: TauriDragDropPayload }) => void): Promise<Unlisten>
}

/** The payload Tauri's Android back button listener hands to its callback (`@tauri-apps/api/app`). */
export type TauriBackPayload = {
  /** Whether the webview history itself has a page to go back to. */
  readonly canGoBack: boolean
}

/** What the entry calls in Tauri. */
export type TauriApi = {
  window(): TauriWindow | Promise<TauriWindow>
  webview(): TauriWebview | Promise<TauriWebview>
  /** A command of the app's native side. */
  invoke(command: string, args?: Record<string, unknown>): Promise<unknown>
  /** An event the native side sends. */
  listen<T>(event: string, handler: (event: { payload: T }) => void): Promise<Unlisten>
  /** Android hardware/gesture back button listener (`@tauri-apps/api/app`'s `onBackButtonPress`). */
  onBackButtonPress(handler: (payload: TauriBackPayload) => void): Promise<Unlisten>
  /** On Android, finishes the activity and lets the system run its exit transition (Tauri 2.12+). */
  exit?(code?: number): Promise<unknown>
  /** Creates a native OS menu bar or context popup (`@tauri-apps/api/menu`). */
  createMenu?(items: readonly TauriMenuItem[]): Promise<TauriMenuHandle>
  /** A channel the native side writes to while a command runs (`Channel` of `@tauri-apps/api/core`), passed as an argument of `invoke`. */
  channel?<T>(onMessage: (message: T) => void): unknown | Promise<unknown>
}

/** The calls that can fail, as `onError` names them. */
export type TauriCall =
  | 'minimize'
  | 'toggleMaximize'
  | 'close'
  | 'isMaximized'
  | 'onResized'
  | 'unlisten'
  | 'setZoom'
  | 'snapLayouts'
  | 'listen'
  | 'setTheme'
  | 'interaction'
  | 'haptics'
  | 'back'
  | 'exit'
  | 'dialog'
  | 'show'
  | 'progress'
  | 'badge'
  | 'attention'
  | 'menu'
  | 'accent'
  | 'share'
  | 'clipboard'
  | 'windowState'
  | 'closeRequested'
  | 'fileDrop'
  | 'notification'
  | 'opener'
  | 'biometric'
  | 'deepLink'
  | 'autostart'
  | 'updater'

/**
 * Where a refused or failed call goes: which call, and the error. A window that cannot be reached at all (no Tauri,
 * a missing permission) is told for each call that needed it.
 */
export type TauriErrorHandler = (what: TauriCall, error: unknown) => void

function toTauriMenuOptions(items: readonly TauriMenuItem[]): Record<string, unknown>[] {
  return items.map((entry) => {
    if ('separator' in entry) return { item: 'Separator' }
    if ('predefined' in entry) {
      return {
        // `About` takes the app's own metadata; `null` asks for the system's default panel.
        item: entry.predefined === 'About' ? { About: null } : entry.predefined,
        ...(entry.text !== undefined ? { text: entry.text } : {}),
      }
    }
    if ('items' in entry) {
      return {
        ...(entry.id !== undefined ? { id: entry.id } : {}),
        text: entry.text,
        items: toTauriMenuOptions(entry.items),
      }
    }
    return {
      id: entry.id,
      text: entry.text,
      enabled: entry.enabled ?? true,
      ...(entry.checked !== undefined ? { checked: entry.checked } : {}),
      ...(entry.accelerator !== undefined ? { accelerator: entry.accelerator } : {}),
      ...(entry.action !== undefined ? { action: entry.action } : {}),
    }
  })
}

/** Tauri's own API, imported the first time a function is called. */
export const tauriApi: TauriApi = {
  window: async () => {
    const win = (await import('@tauri-apps/api/window')).getCurrentWindow()
    return {
      minimize: () => win.minimize(),
      toggleMaximize: () => win.toggleMaximize(),
      close: () => win.close(),
      isMaximized: () => win.isMaximized(),
      onResized: (handler) => win.onResized(handler),
      setTheme: (theme) => win.setTheme(theme),
      show: () => win.show(),
      setProgressBar: (state) => win.setProgressBar(state as Parameters<typeof win.setProgressBar>[0]),
      setBadgeCount: (count) => win.setBadgeCount(count),
      setBadgeLabel: (label) => win.setBadgeLabel(label),
      // Tauri's UserAttentionType enum: Critical = 1, Informational = 2.
      requestUserAttention: (type) => win.requestUserAttention(type === 'critical' ? 1 : type === 'informational' ? 2 : null),
      isFullscreen: () => win.isFullscreen(),
      isFocused: () => win.isFocused(),
      onFocusChanged: (handler) => win.onFocusChanged((event) => handler(event.payload)),
      onCloseRequested: (handler) => win.onCloseRequested((event) => handler(event)),
      destroy: () => win.destroy(),
      setOverlayIcon: async (icon) => {
        if (!icon) return win.setOverlayIcon(undefined)
        const { Image } = await import('@tauri-apps/api/image')
        return win.setOverlayIcon(await Image.new(icon.rgba, icon.width, icon.height))
      },
    }
  },
  webview: async () => (await import('@tauri-apps/api/webview')).getCurrentWebview(),
  invoke: async (command, args) => (await import('@tauri-apps/api/core')).invoke(command, args),
  listen: async (event, handler) => (await import('@tauri-apps/api/event')).listen(event, handler),
  onBackButtonPress: async (handler) => {
    const app = await import('@tauri-apps/api/app')
    if (typeof app.onBackButtonPress !== 'function') throw new Error('Android back navigation requires @tauri-apps/api 2.9 or later.')
    const listener = await app.onBackButtonPress(handler)
    return () => listener.unregister()
  },
  exit: async (code) => {
    const app = await import('@tauri-apps/api/app')
    if (typeof app.exit !== 'function') throw new Error('Root back navigation requires @tauri-apps/api 2.12 or an onUnhandled handler.')
    await app.exit(code)
  },
  channel: async (onMessage) => {
    const { Channel } = await import('@tauri-apps/api/core')
    return new Channel(onMessage)
  },
  createMenu: async (items) => {
    const [{ Menu }, { LogicalPosition }] = await Promise.all([
      import('@tauri-apps/api/menu'),
      import('@tauri-apps/api/dpi'),
    ])
    const built = await Menu.new({ items: toTauriMenuOptions(items) as unknown as NonNullable<Parameters<typeof Menu.new>[0]>['items'] })
    return {
      setAsAppMenu: async () => {
        const previous = await built.setAsAppMenu()
        await previous?.close()
      },
      setAsWindowMenu: async () => {
        const previous = await built.setAsWindowMenu()
        await previous?.close()
      },
      popup: async (at) => {
        await built.popup(at ? new LogicalPosition(at.x, at.y) : undefined)
      },
      close: () => built.close(),
    }
  },
}

/** The app's API laid over Tauri's: what it gives is called, what it leaves out is Tauri's. */
export const apiOf = (api: Partial<TauriApi> | undefined): TauriApi => ({ ...tauriApi, ...api })

/** Runs a call as a promise: a throw becomes a rejection. */
export const run = <T>(call: () => T | PromiseLike<T>): Promise<T> => new Promise<T>((resolve) => resolve(call()))

/** The app's `onError`, read when a call fails. A reporter that throws itself does not turn a click into an uncaught error. */
export function reporter(get: () => TauriErrorHandler | undefined): TauriErrorHandler {
  return (what, error) => {
    try {
      get()?.(what, error)
    } catch {
      // Nothing is left to tell.
    }
  }
}

/**
 * Starts listening and gives the function that stops it. It stops whether the listening began already or begins
 * later (a component unmounted before Tauri answered); a listening that fails is told as `what`.
 */
export function listening(start: () => Promise<Unlisten>, what: TauriCall, fail: TauriErrorHandler): () => void {
  const began = run(start)
  began.catch((error: unknown) => fail(what, error))
  let stopped = false
  return () => {
    if (stopped) return
    stopped = true
    began.then(
      (unlisten) => run(unlisten).catch((error: unknown) => fail('unlisten', error)),
      () => {},
    )
  }
}

/** Whether a part acts: as the app says, or when the app gives an API, or in a window of its own. */
export const actsWhen = (enabled: boolean | undefined, api: Partial<TauriApi> | undefined, ownWindow: () => boolean): boolean => enabled ?? (api !== undefined || ownWindow())
