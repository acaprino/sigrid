// Native bridge regressions with injected window, webview and event APIs.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { InteractionProvider, useInteraction } from '../src'
import { WindowControls } from '../src/layout'
import { Dialog } from '../src/components/Dialog'
import {
  TauriNative,
  createNativeDialogs,
  createZoom,
  useBackNavigation,
  useHaptics,
  useWindowControls,
  useWindowTheme,
  type BackNavigationHandler,
  type BackNavigationOptions,
  type HapticsOptions,
  type InteractionFeedbackEvent,
  type TauriApi,
  type TauriBackPayload,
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

  test('native Back sends one Escape to the top Ark dialog, then the underlying dialog', async () => {
    let back: ((payload: TauriBackPayload) => void) | undefined
    const handler = vi.fn()
    const api: Partial<TauriApi> = { onBackButtonPress: async (cb) => { back = cb; return () => {} } }
    const escapes = vi.fn()
    function Layers() {
      const [outer, setOuter] = useState(true)
      const [inner, setInner] = useState(false)
      return <>
        <BackLayer api={api} handler={handler} />
        <Dialog title="Outer dialog" open={outer} onOpenChange={setOuter}>
          <button onClick={() => setInner(true)}>Open inner</button>
          <Dialog title="Inner dialog" open={inner} onOpenChange={setInner}>Contents</Dialog>
        </Dialog>
      </>
    }
    render(<Layers />)
    const capture = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes() }
    window.addEventListener('keydown', capture, true)
    try {
      fireEvent.click(await screen.findByRole('button', { name: 'Open inner' }))
      await screen.findByRole('dialog', { name: 'Inner dialog' })
      await act(async () => { back?.({ canGoBack: false }) })
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Inner dialog' })).toBeNull())
      expect(await screen.findByRole('dialog', { name: 'Outer dialog' })).toBeTruthy()
      expect(escapes).toHaveBeenCalledTimes(1)
      expect(handler).not.toHaveBeenCalled()
      await act(async () => { back?.({ canGoBack: false }) })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(escapes).toHaveBeenCalledTimes(2)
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
