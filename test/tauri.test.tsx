// Native bridge regressions with injected window, webview and event APIs.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { InteractionProvider, useInteraction } from '../src'
import { CommandsProvider, useCommand } from '../src/assemblies'
import { AppShellContext, Inspector, WindowControls } from '../src/layout'
import { SearchableSelect, SpeedDial, ColorPicker } from '../src/components'
import { Dialog } from '../src/components/Dialog'
import { Popover, PopoverContent, PopoverTrigger, Sheet, SheetContent, SheetTitle } from '../src/primitives'
import {
  TauriNative,
  buildMenuItemsFromCommands,
  createNativeClipboard,
  createNativeDialogs,
  createNativeShare,
  createZoom,
  formatTauriAccelerator,
  normalizeHexColor,
  popupNativeMenu,
  useAppBadge,
  useBackNavigation,
  useHaptics,
  useNativeMenu,
  useSystemAccent,
  useTaskbarProgress,
  useWindowControls,
  useWindowReady,
  useWindowTheme,
  type BackNavigationHandler,
  type BackNavigationOptions,
  type HapticsOptions,
  type InteractionFeedbackEvent,
  type TauriApi,
  type TauriBackPayload,
  type TauriMenuHandle,
  type TauriMenuItem,
  type TauriWindow,
  type WindowControlsOptions,
} from '../tauri'
import { flush } from './helpers'

const button = (name: string) => document.querySelector<HTMLButtonElement>(`[data-window-control="${name}"]`)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

function fakeWindow(over: Partial<Record<keyof TauriWindow, unknown>> = {}) {
  let resized: (() => void) | undefined
  const unlisten = vi.fn()
  const win = {
    minimize: vi.fn(async () => {}),
    toggleMaximize: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    isMaximized: vi.fn(async () => false),
    onResized: vi.fn(async (handler: () => void) => {
      resized = handler
      return unlisten
    }),
    setTheme: vi.fn(async () => {}),
    ...over,
  } as unknown as TauriWindow
  return { win, unlisten, resize: () => act(() => resized?.()) }
}

function Bar(props: WindowControlsOptions) {
  return <WindowControls {...useWindowControls(props)} />
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the window\'s buttons', () => {
  test('when answers overlap, only the last one asked is shown', async () => {
    const answers: ReturnType<typeof deferred<boolean>>[] = []
    const fake = fakeWindow({
      isMaximized: vi.fn(() => {
        const answer = deferred<boolean>()
        answers.push(answer)
        return answer.promise
      }),
    })
    render(<Bar api={{ window: () => fake.win }} />)
    await flush()
    fake.resize()
    fake.resize()
    await flush()
    expect(answers).toHaveLength(3)
    // The last asked says maximized; an older answer that comes after it does not undo it.
    answers[2]!.resolve(true)
    await flush()
    answers[1]!.resolve(false)
    answers[0]!.resolve(false)
    await flush()
    expect(button('restore')).not.toBeNull()
  })

  test('it stops listening on unmount, also when the listening begins after it', async () => {
    const fake = fakeWindow()
    const first = render(<Bar api={{ window: () => fake.win }} />)
    await flush()
    first.unmount()
    await flush()
    expect(fake.unlisten).toHaveBeenCalledTimes(1)

    const late = deferred<() => void>()
    const unlisten = vi.fn()
    const slow = fakeWindow({ onResized: vi.fn(() => late.promise) })
    const second = render(<Bar api={{ window: () => slow.win }} />)
    await flush()
    second.unmount()
    late.resolve(unlisten)
    await flush()
    expect(unlisten).toHaveBeenCalledTimes(1)
  })
})

describe('the zoom', () => {
  const memory = (initial: Record<string, string> = {}) => {
    const map = new Map(Object.entries(initial))
    return { map, getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => void map.set(key, value) }
  }
  const webview = (setZoom: (level: number) => Promise<unknown> = async () => {}) => {
    const fake = { setZoom: vi.fn(setZoom) }
    return { fake, api: { webview: () => fake } satisfies Partial<TauriApi> }
  }

  test('a level the webview refuses goes back, is not kept, and reaches onError', async () => {
    const denied = new Error('core:webview:allow-set-webview-zoom not allowed')
    const storage = memory()
    const { api } = webview(async (level) => {
      if (level > 1.1) throw denied
    })
    const onError = vi.fn()
    const onChange = vi.fn()
    const zoom = createZoom({ api, storage, onError, onChange })
    expect(await zoom.step(1)).toBe(true)
    const asked = zoom.step(1)
    // Shown at once, before the webview answers.
    expect(zoom.level()).toBe(1.2)
    expect(await asked).toBe(false)
    expect(zoom.level()).toBe(1.1)
    expect(storage.map.get('sigrid.zoom')).toBe('1.1')
    expect(onError).toHaveBeenCalledWith('setZoom', denied)
    expect(onChange.mock.calls.map(([level]) => level)).toEqual([1.1, 1.2, 1.1])
    // A saved level refused at the start is back at 100%.
    const start = createZoom({ api, storage: memory({ 'sigrid.zoom': '1.5' }), onError })
    await start.ready
    expect(start.level()).toBe(1)
  })
})

describe('back navigation (useBackNavigation)', () => {
  function BackLayer({ handler, ...options }: BackNavigationOptions & { handler?: BackNavigationHandler }) {
    useBackNavigation(handler, options)
    return null
  }

  test('isolates channels and ignores callbacks from a torn down Strict Mode listener', async () => {
    const callbacks: ((payload: TauriBackPayload) => void)[] = []
    let custom: (() => void) | undefined
    const exit = vi.fn(async () => {})
    const api: Partial<TauriApi> = {
      onBackButtonPress: async (cb) => { callbacks.push(cb); return () => {} },
      listen: async (_name, cb) => {
        custom = () => cb({ payload: undefined as never })
        return () => {}
      },
      exit,
    }
    const native = render(<StrictMode><BackLayer api={api} /></StrictMode>)
    const handler = vi.fn()
    render(<BackLayer api={api} event="example:back" handler={handler} />)

    callbacks[0]?.({ canGoBack: false })
    expect(exit).not.toHaveBeenCalled()
    callbacks.at(-1)?.({ canGoBack: false })
    expect(exit).toHaveBeenCalledWith(0)
    expect(handler).not.toHaveBeenCalled()
    custom?.()
    expect(handler).toHaveBeenCalledTimes(1)
    native.unmount()
    callbacks.at(-1)?.({ canGoBack: false })
    expect(exit).toHaveBeenCalledTimes(1)
    await flush()
  })

  test('native Back closes one overlay per press from the top, and a sheet that declines Esc keeps it', async () => {
    let back: ((payload: TauriBackPayload) => void) | undefined
    const handler = vi.fn()
    const api: Partial<TauriApi> = { onBackButtonPress: async (cb) => { back = cb; return () => {} } }
    const press = () => act(async () => { back?.({ canGoBack: false }) })
    const escapes = vi.fn()
    const people = [{ value: 'ada', label: 'Ada Lovelace' }, { value: 'alan', label: 'Alan Turing' }]
    const open = (slot: string) => document.querySelector(`[data-slot="${slot}"][data-state="open"]`)
    const dialog = (name: string) => screen.queryByRole('dialog', { name, hidden: true })
    // Zag registers a layer a frame after it appears: each step lets it settle before Back.
    const show = async (name: string) => { fireEvent.click(await screen.findByRole('button', { name })); await flush() }
    const focus = (name: string) => act(() => screen.getByRole('button', { name }).focus())
    function Layers() {
      const [sheet, setSheet] = useState(false)
      const [busy, setBusy] = useState(false)
      const [outer, setOuter] = useState(false)
      const [inner, setInner] = useState(false)
      const [panel, setPanel] = useState(false)
      const [list, setList] = useState(false)
      const [details, setDetails] = useState(false)
      return <>
        <BackLayer api={api} handler={handler} />
        <SearchableSelect aria-label="Owner" options={people} value="ada" onValueChange={() => {}} />
        <ColorPicker aria-label="Tint" value="#00857a" onValueChange={() => {}} />
        <SpeedDial label="Add" items={[{ id: 'note', label: 'Note', icon: 'rename', onSelect: () => {} }, { id: 'photo', label: 'Photo', icon: 'image', onSelect: () => {} }]} />
        <button onClick={() => setSheet(true)}>Open sheet</button>
        <button onClick={() => setPanel(true)}>Open panel</button>
        <button onClick={() => setDetails(true)}>Show details</button>
        <Sheet open={sheet} onOpenChange={setSheet} closesOnEscape={() => !busy}>
          <SheetContent>
            <SheetTitle>Saving sheet</SheetTitle>
            <button onClick={() => setOuter(true)}>Open outer</button>
            <button onClick={() => setBusy(true)}>Busy</button>
            <button onClick={() => setBusy(false)}>Saved</button>
            <button onClick={() => setDetails(true)}>Preview</button>
            <Dialog title="Outer dialog" open={outer} onOpenChange={setOuter}>
              <button onClick={() => setInner(true)}>Open inner</button>
              <Dialog title="Inner dialog" open={inner} onOpenChange={setInner}>Contents</Dialog>
            </Dialog>
          </SheetContent>
        </Sheet>
        <Sheet modal={false} open={panel} onOpenChange={setPanel} closesOnEscape={() => false}>
          <SheetContent>
            <SheetTitle>Side panel</SheetTitle>
            <button>In panel</button>
            <button onClick={() => setPanel(false)}>Close panel</button>
          </SheetContent>
        </Sheet>
        <Popover open={list} onOpenChange={setList}>
          <PopoverTrigger asChild><button>Inbox</button></PopoverTrigger>
          <PopoverContent aria-label="Inbox">
            <button onClick={() => setDetails(true)}>Open details</button>
            <button onClick={() => setList(false)}>Done</button>
          </PopoverContent>
        </Popover>
        <AppShellContext.Provider value={{ sidebar: 'full', inspector: 'drawer' }}>
          <Inspector title="Details" open={details} onOpenChange={setDetails}><input aria-label="Name" defaultValue="Ada" /></Inspector>
        </AppShellContext.Provider>
      </>
    }
    render(<Layers />)
    const capture = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes() }
    window.addEventListener('keydown', capture, true)
    try {
      // The pickers and the speed dial of the page: each one press, which goes no further.
      await show('Owner')
      expect(screen.getByRole('listbox')).toBeTruthy()
      await press()
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
      await show('Tint')
      expect(open('color-picker-content')).not.toBeNull()
      await press()
      await waitFor(() => expect(open('color-picker-content')).toBeNull())
      await show('Add')
      expect(open('speed-dial')).not.toBeNull()
      await press()
      await waitFor(() => expect(open('speed-dial')).toBeNull())
      expect(handler).not.toHaveBeenCalled()

      // Two dialogs over a sheet that would close on Esc: one layer per press, the sheet last.
      await show('Open sheet')
      await show('Open outer')
      await show('Open inner')
      expect(dialog('Inner dialog')).toBeTruthy()
      await press()
      await waitFor(() => expect(dialog('Inner dialog')).toBeNull())
      expect(dialog('Outer dialog')).toBeTruthy()
      expect(dialog('Saving sheet')).toBeTruthy()
      await press()
      await waitFor(() => expect(dialog('Outer dialog')).toBeNull())
      expect(dialog('Saving sheet')).toBeTruthy()
      // Busy, the sheet declines Esc: Back stays with it, with the focus in it and, modal, with the focus nowhere.
      await show('Busy')
      focus('Busy')
      await press()
      act(() => (document.activeElement as HTMLElement).blur())
      await press()
      expect(dialog('Saving sheet')).toBeTruthy()
      // An inspector opened from it, the focus left in the sheet, takes the Esc and declines it: the modal keeps Back.
      focus('Preview')
      await show('Preview')
      await press()
      expect(dialog('Saving sheet')).toBeTruthy()
      expect(handler).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: 'Saved' }))
      await press()
      await waitFor(() => expect(dialog('Saving sheet')).toBeNull())
      expect(escapes).toHaveBeenCalledTimes(9)
      expect(handler).not.toHaveBeenCalled()

      // A panel beside the page that declines Esc keeps Back with the focus in it, and leaves it to the page otherwise.
      await show('Open panel')
      focus('In panel')
      await press()
      expect(handler).not.toHaveBeenCalled()
      focus('Open panel')
      await press()
      expect(handler).toHaveBeenCalledTimes(1)
      expect(dialog('Side panel')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Close panel' }))
      await waitFor(() => expect(dialog('Side panel')).toBeNull())

      // An inspector opened above a list that keeps the focus takes the Esc and declines it: Back goes on to the page.
      await show('Inbox')
      focus('Open details')
      await show('Open details')
      await press()
      expect(handler).toHaveBeenCalledTimes(2)
      expect(open('popover-content')).not.toBeNull()
      // Zag closes the layers opened above the list with it.
      fireEvent.click(screen.getByRole('button', { name: 'Done' }))
      await waitFor(() => expect(open('popover-content')).toBeNull())

      // An inspector beside the page, with the focus on the page: a speed dial opened there closes alone.
      focus('Show details')
      await show('Show details')
      focus('Add')
      await show('Add')
      await press()
      await waitFor(() => expect(open('speed-dial')).toBeNull())
      expect(handler).toHaveBeenCalledTimes(2)

      // The inspector keeps a keyboard Esc for a field that holds text; Back closes it from there.
      const name = await screen.findByRole('textbox', { name: 'Name' })
      act(() => name.focus())
      fireEvent.keyDown(name, { key: 'Escape' })
      await flush()
      expect(screen.getByRole('textbox', { name: 'Name' })).toBe(name)
      await press()
      await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull())
      expect(handler).toHaveBeenCalledTimes(2)
      await press()
      expect(handler).toHaveBeenCalledTimes(3)
      expect(escapes).toHaveBeenCalledTimes(15)
    } finally {
      window.removeEventListener('keydown', capture, true)
    }
  })
})

describe('mobile haptics (useHaptics)', () => {
  function HapticsProbe({ onReady, ...options }: HapticsOptions & { onReady: (send: (event: InteractionFeedbackEvent) => void) => void }) {
    onReady(useHaptics(options))
    return null
  }

  test('ignores program events and coalesces a burst of detents', () => {
    let send: ((event: InteractionFeedbackEvent) => void) | undefined
    const invoke = vi.fn(async () => {})
    render(<HapticsProbe api={{ invoke }} onReady={(fn) => { send = fn }} />)
    send?.({ kind: 'commit', tone: 'commit', source: 'program' })
    for (let i = 0; i < 10; i += 1) send?.({ kind: 'detent', tone: 'detent', source: 'pointer' })
    expect(invoke).toHaveBeenCalledExactlyOnceWith('plugin:haptics|selection_feedback')
  })
})

describe('native dialogs (createNativeDialogs)', () => {
  test('a question is yes only for its verb, a picker answers paths, and a refused call answers as cancelled', async () => {
    const answers: unknown[] = ['Reload the file', 'Cancel', '/home/a.txt', ['/home/a.txt', 7], null]
    const invoke = vi.fn(async () => answers.shift())
    const onError = vi.fn()
    const dialogs = createNativeDialogs({ api: { invoke }, onError })
    expect(await dialogs.ask('The file changed on disk.', { confirmLabel: 'Reload the file', kind: 'warning' })).toBe(true)
    expect(invoke).toHaveBeenLastCalledWith('plugin:dialog|message', {
      message: 'The file changed on disk.',
      title: undefined,
      kind: 'warning',
      buttons: { OkCancelCustom: ['Reload the file', 'Cancel'] },
    })
    expect(await dialogs.ask('The file changed on disk.', { confirmLabel: 'Reload the file' })).toBe(false)
    expect(await dialogs.open({ filters: [{ name: 'Text', extensions: ['txt'] }] })).toEqual(['/home/a.txt'])
    expect(invoke).toHaveBeenLastCalledWith('plugin:dialog|open', { options: { filters: [{ name: 'Text', extensions: ['txt'] }] } })
    expect(await dialogs.open({ multiple: true })).toEqual(['/home/a.txt'])
    expect(await dialogs.save()).toBeNull()
    const refusal = new Error('dialog.message not allowed')
    invoke.mockRejectedValueOnce(refusal)
    expect(await dialogs.ask('Leave?', { confirmLabel: 'Leave' })).toBe(false)
    expect(onError).toHaveBeenCalledExactlyOnceWith('dialog', refusal)
  })
})

describe('native-first Tauri root bridge (TauriNative, double-back, system bars)', () => {
  test('double-press root exit prompts first and exits on the second press within exitConfirmMs', async () => {
    let back: ((payload: TauriBackPayload) => void) | undefined
    const exit = vi.fn(async () => {})
    const onExitPrompt = vi.fn()
    const api: Partial<TauriApi> = {
      onBackButtonPress: async (cb) => { back = cb; return () => {} },
      exit,
    }
    function Root() {
      useBackNavigation(undefined, { api, exitConfirmMs: 2000, onExitPrompt })
      return null
    }
    render(<Root />)
    await flush()
    back?.({ canGoBack: false })
    expect(onExitPrompt).toHaveBeenCalledTimes(1)
    expect(exit).not.toHaveBeenCalled()
    back?.({ canGoBack: false })
    expect(exit).toHaveBeenCalledExactlyOnceWith(0)
  })

  test('useWindowTheme observes data-scheme and --color-paper for mobile set_system_bars', async () => {
    const invoke = vi.fn(async () => {})
    const root = document.documentElement
    const prevScheme = root.dataset.scheme
    const prevPaper = root.style.getPropertyValue('--color-paper')
    root.dataset.scheme = 'dark'
    root.style.setProperty('--color-paper', '#12161e')
    function Probe() {
      useWindowTheme(undefined, { mobile: true, api: { invoke } })
      return null
    }
    try {
      render(<Probe />)
      await flush()
      expect(invoke).toHaveBeenCalledExactlyOnceWith('set_system_bars', { theme: 'dark', background: '#12161e' })
      await act(async () => {
        root.dataset.scheme = 'light'
        root.style.setProperty('--color-paper', '#fafafa')
        await flush()
      })
      await waitFor(() => expect(invoke).toHaveBeenLastCalledWith('set_system_bars', { theme: 'light', background: '#fafafa' }))
    } finally {
      if (prevScheme === undefined) delete root.dataset.scheme
      else root.dataset.scheme = prevScheme
      if (prevPaper) root.style.setProperty('--color-paper', prevPaper)
      else root.style.removeProperty('--color-paper')
    }
  })

  test('TauriNative wires root host markers, auto-subscribed haptics, Back and system bars in one mount', async () => {
    let back: ((payload: TauriBackPayload) => void) | undefined
    const invoke = vi.fn(async () => {})
    const exit = vi.fn(async () => {})
    const onExitPrompt = vi.fn()
    const api: Partial<TauriApi> = {
      invoke,
      exit,
      onBackButtonPress: async (cb) => { back = cb; return () => {} },
    }
    const root = document.documentElement
    const prevScheme = root.dataset.scheme
    const prevPaper = root.style.getPropertyValue('--color-paper')
    root.dataset.scheme = 'dark'
    root.style.setProperty('--color-paper', '#141414')
    function Trigger() {
      const { emit } = useInteraction()
      return <button onClick={() => emit({ kind: 'commit', tone: 'commit', source: 'pointer' })}>Save</button>
    }
    try {
      const view = render(
        <InteractionProvider>
          <TauriNative enabled host={{ platform: 'android' }} onExitPrompt={onExitPrompt} api={api} />
          <Trigger />
        </InteractionProvider>,
      )
      await flush()
      expect(root.hasAttribute('data-native-host')).toBe(true)
      expect(root.getAttribute('data-platform')).toBe('android')
      expect(invoke).toHaveBeenCalledWith('set_system_bars', { theme: 'dark', background: '#141414' })

      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      await flush()
      expect(invoke).toHaveBeenCalledWith('plugin:haptics|impact_feedback', { style: 'light' })

      back?.({ canGoBack: false })
      expect(onExitPrompt).toHaveBeenCalledTimes(1)
      expect(exit).not.toHaveBeenCalled()
      back?.({ canGoBack: false })
      expect(exit).toHaveBeenCalledExactlyOnceWith(0)

      view.unmount()
      expect(root.hasAttribute('data-native-host')).toBe(false)
    } finally {
      if (prevScheme === undefined) delete root.dataset.scheme
      else root.dataset.scheme = prevScheme
      if (prevPaper) root.style.setProperty('--color-paper', prevPaper)
      else root.style.removeProperty('--color-paper')
    }
  })
})

describe('native readiness, chrome indicators, system accent, menus and share/clipboard', () => {
  test('useWindowReady reveals desktop window via show() or invokes custom command once', async () => {
    const show = vi.fn(async () => {})
    const fake = fakeWindow({ show })
    function DesktopReady() {
      useWindowReady({ api: { window: () => fake.win }, fallbackMs: 10 })
      return null
    }
    render(<DesktopReady />)
    await waitFor(() => expect(show).toHaveBeenCalledTimes(1))

    const invoke = vi.fn(async () => {})
    function MobileReady() {
      useWindowReady({ command: 'app_ready', api: { invoke }, fallbackMs: 10 })
      return null
    }
    render(<MobileReady />)
    await waitFor(() => expect(invoke).toHaveBeenCalledExactlyOnceWith('app_ready'))
  })

  test('useTaskbarProgress clamps percentage, requests attention on unfocused completion and clears on unmount', async () => {
    const setProgressBar = vi.fn(async () => {})
    const requestUserAttention = vi.fn(async () => {})
    const fake = fakeWindow({ setProgressBar, requestUserAttention })
    const focusSpy = vi.spyOn(document, 'hasFocus').mockReturnValue(false)
    function Job({ value }: { value: number | 'indeterminate' | null }) {
      useTaskbarProgress(value, { attentionOnComplete: true, api: { window: () => fake.win } })
      return null
    }
    try {
      const view = render(<Job value={140} />)
      await flush()
      expect(setProgressBar).toHaveBeenLastCalledWith({ status: 'normal', progress: 100 })
      view.rerender(<Job value={null} />)
      await flush()
      expect(setProgressBar).toHaveBeenLastCalledWith({ status: 'none' })
      expect(requestUserAttention).toHaveBeenCalledExactlyOnceWith('informational')
      view.rerender(<Job value="indeterminate" />)
      await flush()
      expect(setProgressBar).toHaveBeenLastCalledWith({ status: 'indeterminate' })
      view.unmount()
      await flush()
      expect(setProgressBar).toHaveBeenLastCalledWith({ status: 'none' })
    } finally {
      focusSpy.mockRestore()
    }
  })

  test('useAppBadge syncs positive counts, clears on zero and unmounts cleanly', async () => {
    const setBadgeCount = vi.fn(async () => {})
    const setBadgeLabel = vi.fn(async () => {})
    const fake = fakeWindow({ setBadgeCount, setBadgeLabel })
    function Queue({ count }: { count: number | null }) {
      useAppBadge(count, { api: { window: () => fake.win } })
      return null
    }
    const view = render(<Queue count={4} />)
    await flush()
    expect(setBadgeCount).toHaveBeenLastCalledWith(4)
    view.rerender(<Queue count={0} />)
    await flush()
    expect(setBadgeCount).toHaveBeenLastCalledWith(undefined)
    view.rerender(<Queue count={2} />)
    await flush()
    expect(setBadgeCount).toHaveBeenLastCalledWith(2)
    view.unmount()
    await flush()
    expect(setBadgeCount).toHaveBeenLastCalledWith(undefined)
  })

  test('useSystemAccent validates hex colors and updates on live accent events', async () => {
    expect(normalizeHexColor('#08f')).toBe('#0088ff')
    expect(normalizeHexColor(' #1A2B3C ')).toBe('#1a2b3c')
    expect(normalizeHexColor('red')).toBeNull()

    let emitAccent: ((payload: unknown) => void) | undefined
    const invoke = vi.fn(async () => '#0078D4')
    const listen = vi.fn(async (_event: string, cb: (e: { payload: unknown }) => void) => {
      emitAccent = (payload) => cb({ payload })
      return () => {}
    })
    function AccentProbe() {
      const color = useSystemAccent({ fallback: '#00857a', api: { invoke, listen } })
      return <span data-testid="accent">{color ?? 'none'}</span>
    }
    render(<AccentProbe />)
    await waitFor(() => expect(screen.getByTestId('accent').textContent).toBe('#0078d4'))
    act(() => emitAccent?.('not-a-color'))
    expect(screen.getByTestId('accent').textContent).toBe('#0078d4')
    act(() => emitAccent?.('#E11D48'))
    await waitFor(() => expect(screen.getByTestId('accent').textContent).toBe('#e11d48'))
  })

  test('useNativeMenu mirrors CommandsProvider into native menu handles and closes replaced handles', async () => {
    expect(formatTauriAccelerator('Ctrl+Shift+K')).toBe('CmdOrCtrl+Shift+K')
    expect(formatTauriAccelerator('Ctrl++')).toBe('CmdOrCtrl+Plus')
    expect(formatTauriAccelerator('Alt+ArrowLeft')).toBe('Alt+Left')

    const built: { items: readonly TauriMenuItem[]; handle: TauriMenuHandle }[] = []
    const createMenu = vi.fn(async (items: readonly TauriMenuItem[]): Promise<TauriMenuHandle> => {
      const handle: TauriMenuHandle = {
        setAsAppMenu: vi.fn(async () => {}),
        setAsWindowMenu: vi.fn(async () => {}),
        popup: vi.fn(async () => {}),
        close: vi.fn(async () => {}),
      }
      built.push({ items, handle })
      return handle
    })
    const onSave = vi.fn()
    function Screen({ canSave }: { canSave: boolean }) {
      useCommand({ id: 'doc.save', label: 'Save', group: 'File', keys: 'Ctrl+S', when: canSave, run: onSave })
      useNativeMenu({ scope: 'app', api: { createMenu } })
      return null
    }
    const view = render(
      <CommandsProvider palette={false}>
        <Screen canSave />
      </CommandsProvider>,
    )
    await waitFor(() => expect(built).toHaveLength(1))
    const fileMenu = built[0]!.items[0]!
    expect('items' in fileMenu && fileMenu.text).toBe('File')
    if ('items' in fileMenu) {
      const saveItem = fileMenu.items[0]!
      expect('accelerator' in saveItem && saveItem.accelerator).toBe('CmdOrCtrl+S')
      if ('action' in saveItem) saveItem.action?.()
      expect(onSave).toHaveBeenCalledTimes(1)
    }
    expect(built[0]!.handle.setAsAppMenu).toHaveBeenCalledTimes(1)

    view.rerender(
      <CommandsProvider palette={false}>
        <Screen canSave={false} />
      </CommandsProvider>,
    )
    await waitFor(() => expect(built).toHaveLength(2))
    await waitFor(() => expect(built[0]!.handle.close).toHaveBeenCalledTimes(1))
    view.unmount()
    await waitFor(() => expect(built[1]!.handle.close).toHaveBeenCalledTimes(1))

    const shown = await popupNativeMenu(
      buildMenuItemsFromCommands([{ id: 'copy', label: 'Copy', group: 'Edit', run: () => {} }]),
      { at: { x: 10, y: 20 }, api: { createMenu } },
    )
    expect(shown).toBe(true)
    expect(built[2]!.handle.popup).toHaveBeenCalledWith({ x: 10, y: 20 })
  })

  test('createNativeShare and createNativeClipboard invoke Tauri plugins and report failures', async () => {
    const invoke = vi.fn(async (cmd: string) => (cmd.endsWith('read_text') ? 'hello' : undefined))
    const onError = vi.fn()
    const share = createNativeShare({ api: { invoke }, onError })
    expect(await share.share({ title: 'Note', text: 'Check this', url: 'https://example.com' })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:sharesheet|share_text', {
      title: 'Note',
      text: 'Check this https://example.com',
    })
    const files = createNativeShare({ fileCommand: 'share_file', api: { invoke }, onError })
    expect(await files.share({ file: '/tmp/a.pdf', mimeType: 'application/pdf' })).toBe(true)
    expect(invoke).toHaveBeenCalledWith('share_file', {
      file: '/tmp/a.pdf',
      mimeType: 'application/pdf',
    })

    const clipboard = createNativeClipboard({ api: { invoke }, onError })
    expect(await clipboard.writeText('copied')).toBe(true)
    expect(invoke).toHaveBeenCalledWith('plugin:clipboard-manager|write_text', { text: 'copied' })
    expect(await clipboard.readText()).toBe('hello')
    expect(onError).not.toHaveBeenCalled()
  })
})
