// The native-feel parts of the `./tauri` entry, with injected windows, webviews and commands: the window's state as
// marks on the root, the menus macOS expects, the share sheet's hand-over, the Windows badge, the close guard, files
// dropped from the system, deep links and the adapters of the system's services.
import { act, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  SIGRID_PLUGIN,
  TAURI_PERMISSIONS,
  TauriNative,
  createNativeAutostart,
  createNativeBiometric,
  createNativeClipboard,
  createNativeNotifications,
  createNativeOpener,
  createNativeShare,
  createNativeUpdater,
  useAppBadge,
  useCloseGuard,
  useDeepLinks,
  useNativeFileDrop,
  useNativeMenu,
  useWindowState,
  withStandardMenus,
  type CloseGuard,
  type NativeFileDropState,
  type TauriApi,
  type TauriCloseRequest,
  type TauriDragDropPayload,
  type TauriMenuHandle,
  type TauriMenuItem,
  type TauriWindow,
  type WindowState,
  type WindowStateOptions,
} from '../tauri'
import { flush } from './helpers'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function fakeWindow(over: Partial<Record<keyof TauriWindow, unknown>> = {}) {
  let resized: (() => void) | undefined
  let focus: ((focused: boolean) => void) | undefined
  const win = {
    minimize: vi.fn(async () => {}),
    toggleMaximize: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    isMaximized: vi.fn(async () => false),
    isFullscreen: vi.fn(async () => false),
    onResized: vi.fn(async (handler: () => void) => {
      resized = handler
      return () => {}
    }),
    onFocusChanged: vi.fn(async (handler: (focused: boolean) => void) => {
      focus = handler
      return () => {}
    }),
    setTheme: vi.fn(async () => {}),
    ...over,
  } as unknown as TauriWindow
  return { win, resize: () => act(() => resized?.()), focus: (focused: boolean) => act(() => focus?.(focused)) }
}

const names = (items: readonly TauriMenuItem[]) => items.map((entry) => ('items' in entry ? entry.text : 'predefined' in entry ? entry.predefined : 'separator' in entry ? '-' : entry.text))

describe('the window\'s state as marks on the root', () => {
  function Probe({ seen, ...options }: WindowStateOptions & { seen: (state: WindowState) => void }) {
    seen(useWindowState(options))
    return null
  }

  test('a window that may not say whether it fills the screen keeps its other marks, and is told once', async () => {
    const maximized = vi.fn(async () => true)
    const fake = fakeWindow({ isMaximized: maximized, isFullscreen: vi.fn(async () => { throw new Error('window.is_fullscreen not allowed') }) })
    const onError = vi.fn()
    render(<Probe seen={() => {}} api={{ window: async () => fake.win }} onError={onError} />)
    const root = document.documentElement
    await waitFor(() => expect(root.hasAttribute('data-window-maximized')).toBe(true))
    expect(root.hasAttribute('data-window-fullscreen')).toBe(false)
    maximized.mockResolvedValue(false)
    fake.resize()
    await waitFor(() => expect(root.hasAttribute('data-window-maximized')).toBe(false))
    fake.resize()
    await waitFor(() => expect(maximized).toHaveBeenCalledTimes(3))
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError).toHaveBeenCalledWith('windowState', expect.any(Error))
  })

  test('an inactive, maximized or full-screen window is marked, and the marks go on unmount', async () => {
    const maximized = vi.fn(async () => false)
    const fullscreen = vi.fn(async () => false)
    const fake = fakeWindow({ isMaximized: maximized, isFullscreen: fullscreen })
    const root = document.documentElement
    const seen = vi.fn()
    const view = render(<Probe seen={seen} api={{ window: () => fake.win }} />)
    await flush()
    expect(root.hasAttribute('data-window-inactive')).toBe(!document.hasFocus())

    fake.focus(false)
    expect(root.hasAttribute('data-window-inactive')).toBe(true)
    expect(seen).toHaveBeenLastCalledWith({ focused: false, maximized: false, fullscreen: false })
    fake.focus(true)
    expect(root.hasAttribute('data-window-inactive')).toBe(false)

    maximized.mockResolvedValue(true)
    fake.resize()
    await waitFor(() => expect(root.hasAttribute('data-window-maximized')).toBe(true))
    maximized.mockResolvedValue(false)
    fullscreen.mockResolvedValue(true)
    fake.resize()
    await waitFor(() => expect(root.hasAttribute('data-window-fullscreen')).toBe(true))
    expect(root.hasAttribute('data-window-maximized')).toBe(false)

    view.unmount()
    for (const name of ['data-window-inactive', 'data-window-maximized', 'data-window-fullscreen', 'data-window-buttons']) expect(root.hasAttribute(name)).toBe(false)
  })

  test('the room of the system\'s buttons is asked for on macOS only', async () => {
    const root = document.documentElement
    const mac = render(<Probe seen={() => {}} systemButtons="overlay" platform="macos" api={{ window: () => fakeWindow().win }} />)
    await flush()
    expect(root.getAttribute('data-window-buttons')).toBe('overlay')
    mac.unmount()
    const windows = render(<Probe seen={() => {}} systemButtons="overlay" platform="windows" api={{ window: () => fakeWindow().win }} />)
    await flush()
    expect(root.hasAttribute('data-window-buttons')).toBe(false)
    windows.unmount()
  })

  test('a window that cannot tell its focus is read from the page, and a refused read is reported', async () => {
    const onError = vi.fn()
    const fake = fakeWindow({ onFocusChanged: undefined, isMaximized: vi.fn(async () => Promise.reject(new Error('not allowed'))) })
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(true)
    const root = document.documentElement
    const view = render(<Probe seen={() => {}} onError={onError} api={{ window: () => fake.win }} />)
    await flush()
    expect(onError).toHaveBeenCalledWith('windowState', expect.any(Error))
    hasFocus.mockReturnValue(false)
    act(() => { window.dispatchEvent(new Event('blur')) })
    expect(root.hasAttribute('data-window-inactive')).toBe(true)
    hasFocus.mockReturnValue(true)
    act(() => { window.dispatchEvent(new Event('focus')) })
    expect(root.hasAttribute('data-window-inactive')).toBe(false)
    view.unmount()
  })

  test('TauriNative leaves the window alone on a phone and marks it when asked', async () => {
    const fake = fakeWindow()
    const root = document.documentElement
    const invoke = vi.fn(async () => {})
    const phone = render(<TauriNative enabled host={{ platform: 'android' }} back={false} haptics={false} plugin api={{ invoke, window: () => fake.win }} />)
    await flush()
    expect(fake.win.onResized).not.toHaveBeenCalled()
    expect(invoke).toHaveBeenCalledWith(SIGRID_PLUGIN.systemBars, expect.objectContaining({ theme: expect.any(String) }))
    phone.unmount()

    const desktop = render(<TauriNative enabled host={{ platform: 'macos' }} back={false} haptics={false} systemBars={false} windowState={{ systemButtons: 'overlay', platform: 'macos' }} api={{ invoke, window: () => fake.win }} />)
    await flush()
    expect(fake.win.onResized).toHaveBeenCalledTimes(1)
    expect(root.getAttribute('data-window-buttons')).toBe('overlay')
    desktop.unmount()
    expect(root.hasAttribute('data-window-buttons')).toBe(false)
  })
})

describe('the menus macOS expects', () => {
  const file: TauriMenuItem = { id: 'file', text: 'File', items: [{ id: 'save', text: 'Save', accelerator: 'CmdOrCtrl+S' }] }
  const view: TauriMenuItem = { id: 'view', text: 'View', items: [{ id: 'zoom', text: 'Zoom in' }] }

  test('the app\'s menus stand between its own menu, Edit and Window, with File first', () => {
    const menu = withStandardMenus([view, file], { appName: 'Ledger' })
    expect(names(menu)).toEqual(['Ledger', 'File', 'Edit', 'View', 'Window'])
    const [app, , edit, , win] = menu
    expect('items' in app! && names(app.items)).toEqual(['About', '-', 'Services', '-', 'Hide', 'HideOthers', 'ShowAll', '-', 'Quit'])
    expect('items' in edit! && names(edit.items)).toEqual(['Undo', 'Redo', '-', 'Cut', 'Copy', 'Paste', 'SelectAll'])
    expect('items' in win! && names(win.items)).toEqual(['Minimize', 'Maximize', 'Fullscreen', '-', 'CloseWindow', '-', 'BringAllToFront'])
  })

  test('an Undo the app answers itself is not doubled, and labels can be translated', () => {
    const history: TauriMenuItem = { text: 'History', items: [{ id: 'undo', text: 'Annulla', accelerator: 'CmdOrCtrl+Z' }] }
    const menu = withStandardMenus([history], { edit: 'Modifica', labels: { Copy: 'Copia' } })
    const edit = menu.find((entry) => 'items' in entry && entry.text === 'Modifica')
    expect(edit && 'items' in edit && names(edit.items)).toEqual(['Redo', '-', 'Cut', 'Copy', 'Paste', 'SelectAll'])
    expect(edit && 'items' in edit && edit.items.find((entry) => 'predefined' in entry && entry.predefined === 'Copy')).toEqual({ predefined: 'Copy', text: 'Copia' })
  })

  test('useNativeMenu adds them when asked and leaves the menu alone otherwise', async () => {
    const built: (readonly TauriMenuItem[])[] = []
    const createMenu = vi.fn(async (items: readonly TauriMenuItem[]): Promise<TauriMenuHandle> => {
      built.push(items)
      return { setAsAppMenu: vi.fn(async () => {}), setAsWindowMenu: vi.fn(async () => {}), popup: vi.fn(async () => {}), close: vi.fn(async () => {}) }
    })
    const commands = [{ id: 'save', label: 'Save', group: 'File', keys: 'Ctrl+S', run: () => {} }]
    function Menu({ standard }: { standard?: boolean }) {
      useNativeMenu({ commands, scope: 'app', standard, api: { createMenu } })
      return null
    }
    const plain = render(<Menu />)
    await waitFor(() => expect(built).toHaveLength(1))
    expect(names(built[0]!)).toEqual(['File'])
    plain.unmount()
    const full = render(<Menu standard />)
    await waitFor(() => expect(built).toHaveLength(2))
    expect(names(built[1]!)).toEqual(['App', 'File', 'Edit', 'Window'])
    full.unmount()
  })
})

describe('the share sheet and the clipboard', () => {
  test('a plugin that never answers counts as handed over, and one that refuses late is reported', async () => {
    let refuse!: (error: unknown) => void
    const invoke = vi.fn(() => new Promise<unknown>((_, reject) => { refuse = reject }))
    const onError = vi.fn()
    const share = createNativeShare({ handoffMs: 10, fallback: false, api: { invoke }, onError })
    expect(await share.share({ text: 'Read this', url: 'https://example.com' })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:sharesheet|share_text', { text: 'Read this https://example.com' })
    expect(onError).not.toHaveBeenCalled()
    refuse(new Error('late'))
    await flush()
    expect(onError).toHaveBeenCalledWith('share', expect.any(Error))
  })

  test('a file needs a command that can take it', async () => {
    const invoke = vi.fn(async () => {})
    const onError = vi.fn()
    expect(await createNativeShare({ fallback: false, api: { invoke }, onError }).share({ file: '/tmp/a.pdf' })).toBe(false)
    expect(invoke).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith('share', expect.any(Error))

    const own = createNativeShare({ command: SIGRID_PLUGIN.share, api: { invoke } })
    expect(await own.share({ title: 'Report', url: 'https://example.com', files: ['/tmp/a.pdf', '/tmp/b.pdf'], mimeType: 'application/pdf' })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:sigrid|share', { title: 'Report', url: 'https://example.com', files: ['/tmp/a.pdf', '/tmp/b.pdf'], mimeType: 'application/pdf' })
    expect(await own.share({})).toBe(false)
  })

  test('a computer has no share sheet behind the command: the webview shares by itself', async () => {
    const pageShare = vi.fn(async () => {})
    vi.stubGlobal('navigator', { ...navigator, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', share: pageShare })
    vi.stubGlobal('isTauri', true)
    const onError = vi.fn()
    expect(await createNativeShare({ command: SIGRID_PLUGIN.share, onError }).share({ text: 'Hello' })).toBe(true)
    expect(pageShare).toHaveBeenCalledWith({ text: 'Hello' })
    expect(onError).not.toHaveBeenCalled()
  })

  test('a refused native call falls back to the page', async () => {
    const pageShare = vi.fn(async () => {})
    const writeText = vi.fn(async () => {})
    const readText = vi.fn(async () => 'from the page')
    vi.stubGlobal('navigator', { ...navigator, share: pageShare, clipboard: { writeText, readText } })
    const invoke = vi.fn(async () => { throw new Error('not allowed') })
    const onError = vi.fn()

    expect(await createNativeShare({ api: { invoke }, onError }).share({ title: 'Note', text: 'Hello' })).toBe(true)
    expect(pageShare).toHaveBeenCalledWith({ title: 'Note', text: 'Hello' })
    expect(onError).toHaveBeenCalledWith('share', expect.any(Error))

    // Files that could not be shared are not passed off as a share of the words alone.
    pageShare.mockClear()
    expect(await createNativeShare({ command: SIGRID_PLUGIN.share, api: { invoke }, onError }).share({ text: 'Hello', files: ['/data/report.pdf'] })).toBe(false)
    expect(pageShare).not.toHaveBeenCalled()

    const clipboard = createNativeClipboard({ api: { invoke }, onError })
    expect(await clipboard.writeText('copied')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('copied')
    expect(await clipboard.readText()).toBe('from the page')
    expect(onError).toHaveBeenCalledWith('clipboard', expect.any(Error))
    expect(await createNativeClipboard({ fallback: false, api: { invoke } }).writeText('x')).toBe(false)
  })
})

describe('the badge on Windows', () => {
  test('a count is a picture over the taskbar button, cleared at zero and on unmount', async () => {
    const setOverlayIcon = vi.fn(async () => {})
    const setBadgeCount = vi.fn(async () => {})
    const fake = fakeWindow({ setOverlayIcon, setBadgeCount })
    const picture = { rgba: new Uint8Array(4), width: 1, height: 1 }
    const overlay = vi.fn(() => picture)
    function Badge({ count }: { count: number }) {
      useAppBadge(count, { platform: 'windows', overlay, api: { window: () => fake.win } })
      return null
    }
    const view = render(<Badge count={3} />)
    await waitFor(() => expect(setOverlayIcon).toHaveBeenLastCalledWith(picture))
    expect(overlay).toHaveBeenCalledWith(3)
    view.rerender(<Badge count={0} />)
    await waitFor(() => expect(setOverlayIcon).toHaveBeenLastCalledWith(undefined))
    view.rerender(<Badge count={5} />)
    await waitFor(() => expect(setOverlayIcon).toHaveBeenCalledTimes(3))
    view.unmount()
    await waitFor(() => expect(setOverlayIcon).toHaveBeenCalledTimes(4))
    expect(setBadgeCount).not.toHaveBeenCalled()
  })
})

describe('what the system asks of the window', () => {
  test('a close asked while work would be lost is refused and told, and close() goes through', async () => {
    let asked: ((event: TauriCloseRequest) => void | Promise<void>) | undefined
    const destroy = vi.fn(async () => {})
    const fake = fakeWindow({ onCloseRequested: vi.fn(async (handler: typeof asked) => { asked = handler; return () => {} }), destroy })
    const onBlocked = vi.fn()
    let guard!: CloseGuard
    function Screen({ dirty }: { dirty: boolean }) {
      guard = useCloseGuard(dirty, onBlocked, { api: { window: () => fake.win } })
      return null
    }
    const view = render(<Screen dirty />)
    await waitFor(() => expect(asked).toBeDefined())
    const refused = { preventDefault: vi.fn() }
    await asked?.(refused)
    expect(refused.preventDefault).toHaveBeenCalledTimes(1)
    expect(onBlocked).toHaveBeenCalledTimes(1)

    view.rerender(<Screen dirty={false} />)
    const allowed = { preventDefault: vi.fn() }
    await asked?.(allowed)
    expect(allowed.preventDefault).not.toHaveBeenCalled()

    guard.close()
    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1))
    view.unmount()
  })

  test('files dragged from the system light the page up and arrive with their paths', async () => {
    let told: ((event: { payload: TauriDragDropPayload }) => void) | undefined
    const unlisten = vi.fn()
    const webview = { setZoom: vi.fn(async () => {}), onDragDropEvent: vi.fn(async (handler: typeof told) => { told = handler; return unlisten }) }
    vi.stubGlobal('devicePixelRatio', 2)
    const onDrop = vi.fn()
    const onOver = vi.fn()
    let state!: NativeFileDropState
    function Area() {
      state = useNativeFileDrop(onDrop, { onOver, api: { webview: () => webview } })
      return null
    }
    const view = render(<Area />)
    await waitFor(() => expect(told).toBeDefined())
    act(() => told?.({ payload: { type: 'enter', paths: ['/tmp/a.png'], position: { x: 20, y: 40 } } }))
    expect(state).toEqual({ over: true, paths: ['/tmp/a.png'] })
    act(() => told?.({ payload: { type: 'over', position: { x: 200, y: 100 } } }))
    expect(onOver).toHaveBeenCalledWith({ x: 100, y: 50 })
    act(() => told?.({ payload: { type: 'drop', paths: ['/tmp/a.png'], position: { x: 200, y: 100 } } }))
    expect(onDrop).toHaveBeenCalledWith(['/tmp/a.png'], { x: 100, y: 50 })
    expect(state).toEqual({ over: false, paths: [] })
    act(() => told?.({ payload: { type: 'enter', paths: ['/tmp/b.png'], position: { x: 0, y: 0 } } }))
    act(() => told?.({ payload: { type: 'leave' } }))
    expect(state.over).toBe(false)
    expect(onDrop).toHaveBeenCalledTimes(1)
    view.unmount()
    await waitFor(() => expect(unlisten).toHaveBeenCalledTimes(1))
  })

  test('the links that opened the app arrive once at the start and then as they come', async () => {
    let arrived: ((event: { payload: unknown }) => void) | undefined
    const invoke = vi.fn(async () => ['ledger://bill/7'])
    const listen = vi.fn(async (_event: string, handler: (event: { payload: unknown }) => void) => { arrived = handler; return () => {} })
    const onOpen = vi.fn()
    function Links() {
      useDeepLinks(onOpen, { api: { invoke, listen: listen as TauriApi['listen'] } })
      return null
    }
    const view = render(<Links />)
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith(['ledger://bill/7']))
    expect(invoke).toHaveBeenCalledWith('plugin:deep-link|get_current')
    expect(listen).toHaveBeenCalledWith('deep-link://new-url', expect.any(Function))
    arrived?.({ payload: ['ledger://bill/8', 42, ''] })
    expect(onOpen).toHaveBeenLastCalledWith(['ledger://bill/8'])
    arrived?.({ payload: null })
    expect(onOpen).toHaveBeenCalledTimes(2)
    view.unmount()
  })
})

describe('the system\'s services', () => {
  test('a notice is never sent before the person allowed it', async () => {
    let allowed: boolean | null = null
    const invoke = vi.fn(async (command: string) => {
      if (command.endsWith('is_permission_granted')) return allowed
      if (command.endsWith('request_permission')) { allowed = true; return 'granted' }
      return undefined
    })
    const notices = createNativeNotifications({ api: { invoke } })
    expect(await notices.granted()).toBeNull()
    expect(await notices.send({ title: 'Export finished' })).toBe(false)
    expect(invoke).not.toHaveBeenCalledWith('plugin:notification|notify', expect.anything())
    expect(await notices.request()).toBe(true)
    expect(await notices.send({ title: 'Export finished', body: '3 files' })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:notification|notify', { options: { title: 'Export finished', body: '3 files' } })
  })

  test('links, files, the fingerprint and starting at sign-in go to their plugins and report a refusal', async () => {
    const invoke = vi.fn(async (command: string) => {
      if (command === 'plugin:biometric|status') return { isAvailable: true, biometryType: 1 }
      if (command === 'plugin:autostart|is_enabled') return true
      if (command === 'plugin:opener|open_path') throw new Error('not allowed')
      return undefined
    })
    const onError = vi.fn()
    const opener = createNativeOpener({ api: { invoke }, onError })
    expect(await opener.openUrl('https://example.com')).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:opener|open_url', { url: 'https://example.com' })
    expect(await opener.reveal('/tmp/a.pdf')).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:opener|reveal_item_in_dir', { paths: ['/tmp/a.pdf'] })
    expect(await opener.openPath('/etc/passwd')).toBe(false)
    expect(onError).toHaveBeenCalledWith('opener', expect.any(Error))

    const biometric = createNativeBiometric({ api: { invoke } })
    expect(await biometric.status()).toEqual({ isAvailable: true, biometryType: 1 })
    expect(await biometric.authenticate('Show the card number', { allowDeviceCredential: true })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:biometric|authenticate', { reason: 'Show the card number', allowDeviceCredential: true })

    const autostart = createNativeAutostart({ api: { invoke } })
    expect(await autostart.isEnabled()).toBe(true)
    expect(await autostart.set(false)).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:autostart|disable', undefined)
  })

  test('outside Tauri the adapters do what a page can and nothing more', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    expect(await createNativeOpener().openUrl('https://example.com')).toBe(true)
    expect(open).toHaveBeenCalledWith('https://example.com', '_blank', 'noopener,noreferrer')
    expect(await createNativeOpener().openPath('/tmp/a.pdf')).toBe(false)
    expect(await createNativeBiometric().authenticate('x')).toBe(false)
    expect(await createNativeAutostart().isEnabled()).toBe(false)
    expect(await createNativeUpdater().check()).toBeNull()
  })

  test('an update tells how far its download is and restarts into the new release', async () => {
    type Told = (event: unknown) => void
    let tell: Told | undefined
    const invoke = vi.fn(async (command: string) => {
      if (command === 'plugin:updater|check') return { rid: 7, version: '2.0.0', currentVersion: '1.4.0', body: 'Faster lists' }
      if (command === 'plugin:updater|download_and_install') {
        tell?.({ event: 'Started', data: { contentLength: 200 } })
        tell?.({ event: 'Progress', data: { chunkLength: 50 } })
        tell?.({ event: 'Finished' })
      }
      return undefined
    })
    const channel = vi.fn((onMessage: Told) => { tell = onMessage; return { id: 1 } }) as unknown as NonNullable<TauriApi['channel']>
    const updater = createNativeUpdater({ api: { invoke, channel } })
    const update = await updater.check()
    expect(update).toMatchObject({ version: '2.0.0', currentVersion: '1.4.0', notes: 'Faster lists' })
    const progress = vi.fn()
    expect(await update?.install(progress)).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:updater|download_and_install', { onEvent: { id: 1 }, rid: 7 })
    expect(progress.mock.calls.map(([step]) => step.percent)).toEqual([0, 25, 100])
    expect(await updater.restart()).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:process|restart', undefined)

    invoke.mockImplementationOnce(async () => undefined)
    expect(await updater.check()).toBeNull()
  })

  test('the permissions name every part\'s plugin', () => {
    expect(TAURI_PERMISSIONS.share).toEqual(['sharesheet:allow-share-text'])
    expect(TAURI_PERMISSIONS.closeGuard).toContain('core:window:allow-destroy')
    expect(TAURI_PERMISSIONS.sigrid).toEqual(['sigrid:default'])
  })
})
