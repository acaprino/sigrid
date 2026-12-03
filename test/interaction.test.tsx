// The interaction bridge (`InteractionProvider`, `useInteractionEvents`, `useInteraction`, `useInteractionCue`), its
// wiring inside `CommandsProvider` (sync and async commands, sources, pulses, busy state, dev inspection trace) and
// R12 undo coordination (`useInteractionUndo`: reverse time order, cap at 10, Z outside text fields, zero built-in toasts).
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  CUE_COOLDOWN_MS,
  INTERACTION_TRACE_LIMIT,
  InteractionProvider,
  MotionProvider,
  createInteractionBridge,
  useInteraction,
  useInteractionBridge,
  useInteractionCue,
  useInteractionEvents,
  type InteractionDebugHandle,
  type InteractionEvent,
} from '../src'
import { CommandPalette, CommandsProvider, SWIPE_DISTANCE_PX, SwipeDeck, UNDO_STACK_MAX, useCommand, useCommands, useInteractionUndo, type SwipeDirection, type UndoEntry } from '../src/assemblies'
import { FormField, Toasts, type ToastItem } from '../src/components'
import { Button, Checkbox, Count, Input, Slider } from '../src/primitives'
import { flush, settle } from './helpers'

function deferred<T = void>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

function debugHandle(): InteractionDebugHandle | undefined {
  return (window as unknown as { __sigridInteractions?: InteractionDebugHandle }).__sigridInteractions
}

function stubMotionMedia(reduced = false) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('InteractionBridge and CommandsProvider', () => {
  test('CommandsProvider mounts an InteractionBridge and adopts an outer InteractionProvider when wrapped', () => {
    const outer = createInteractionBridge()
    const seen: InteractionEvent[] = []
    outer.subscribe((event) => seen.push(event))

    function Archive() {
      useCommand({ id: 'item.archive', label: 'Archive', keys: 'e', run: () => {} })
      return <p>Ready</p>
    }

    render(
      <InteractionProvider bridge={outer}>
        <CommandsProvider palette={false}>
          <Archive />
        </CommandsProvider>
      </InteractionProvider>,
    )

    fireEvent.keyDown(screen.getByText('Ready'), { key: 'e' })
    expect(seen.map((event) => [event.kind, event.source, event.tone, event.commandId])).toEqual([
      ['start', 'keyboard', 'commit', 'item.archive'],
      ['commit', 'keyboard', 'commit', 'item.archive'],
    ])
  })

  test('command sources, auto-derived tones and synthetic press pulses distinguish keyboard, palette, program and pointer', async () => {
    const events: InteractionEvent[] = []
    const pulses: string[] = []
    let runViaBridge: (() => void) | undefined

    function Harness() {
      const bridge = useInteractionBridge()
      const commands = useCommands()
      useInteractionEvents((event) => events.push(event))
      useCommand({ id: 'view.compact', label: 'Compact mode', keys: 'c', checked: true, run: () => {} })
      useCommand({ id: 'item.save', label: 'Save', keys: 's', run: () => {} })

      if (bridge) {
        runViaBridge = () => bridge.runCommand('item.save', 'pointer')
      }

      return (
        <div>
          <button
            type="button"
            onClick={() => {
              bridge?.subscribeCommandPulse('item.save', () => pulses.push('item.save'))
            }}
          >
            Watch pulse
          </button>
          <button type="button" onClick={() => commands.find((command) => command.id === 'item.save')?.run()}>
            Run program
          </button>
          <CommandPalette />
        </div>
      )
    }

    render(
      <CommandsProvider>
        <Harness />
      </CommandsProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Watch pulse' }))

    // Keyboard: emits toggle tone for checked command and pulses bound control for item.save.
    fireEvent.keyDown(document.body, { key: 'c' })
    fireEvent.keyDown(document.body, { key: 's' })
    expect(pulses).toEqual(['item.save'])

    // Pointer via bridge adapter: no synthetic pulse.
    act(() => runViaBridge?.())
    expect(pulses).toEqual(['item.save'])

    // Program via useCommands().run(): source is 'program'.
    fireEvent.click(screen.getByRole('button', { name: 'Run program' }))

    // Command palette: source is 'palette' and pulses bound control.
    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
    await flush()
    fireEvent.click(screen.getByRole('option', { name: /Save/ }))
    await flush()
    expect(pulses).toEqual(['item.save', 'item.save'])

    const commits = events.filter((event) => event.kind === 'commit' && event.commandId !== 'sigrid.palette')
    expect(commits.map((event) => [event.commandId, event.source, event.tone])).toEqual([
      ['view.compact', 'keyboard', 'toggle'],
      ['item.save', 'keyboard', 'commit'],
      ['item.save', 'pointer', 'commit'],
      ['item.save', 'program', 'commit'],
      ['item.save', 'palette', 'commit'],
    ])
  })

  test('async commands track busy state, block duplicate triggers while in flight, and emit commit or reject', async () => {
    const events: InteractionEvent[] = []
    let pending = deferred()
    let calls = 0
    const bridgeBox: { current: ReturnType<typeof useInteractionBridge> } = { current: null }

    function AsyncHarness() {
      bridgeBox.current = useInteractionBridge()
      useInteractionEvents((event) => events.push(event))
      useCommand({
        id: 'doc.sync',
        label: 'Sync',
        keys: 'r',
        cue: 'sync-count',
        run: () => {
          calls += 1
          return pending.promise
        },
      })
      return <p>Idle</p>
    }

    render(
      <CommandsProvider palette={false}>
        <AsyncHarness />
      </CommandsProvider>,
    )

    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    expect(calls).toBe(1)
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(true)
    expect(bridgeBox.current?.command('doc.sync')?.busy).toBe(true)

    // Second trigger while in flight is ignored.
    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    expect(calls).toBe(1)

    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(false)
    expect(events.map((event) => [event.kind, event.tone, event.cue])).toEqual([
      ['start', 'commit', 'sync-count'],
      ['commit', 'commit', 'sync-count'],
    ])

    // Rejection clears busy state and emits reject without an unhandled rejection.
    const boom = new Error('network down')
    pending = deferred()
    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(true)
    await act(async () => {
      pending.reject(boom)
      await Promise.resolve()
    })
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(false)
    const last = events[events.length - 1]
    expect(last).toMatchObject({ kind: 'reject', tone: 'reject', commandId: 'doc.sync', error: boom })
  })

  test('sync throws and broken listeners emit reject or warn without breaking the interaction bus', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const seen: InteractionEvent[] = []
    const failure = new Error('cannot archive')

    function Faulty() {
      useInteractionEvents(() => {
        throw new Error('bad listener')
      })
      useInteractionEvents((event) => seen.push(event))
      useCommand({
        id: 'broken',
        label: 'Broken',
        keys: 'b',
        run: () => {
          throw failure
        },
      })
      return <p>Ready</p>
    }

    render(
      <CommandsProvider palette={false}>
        <Faulty />
      </CommandsProvider>,
    )

    fireEvent.keyDown(screen.getByText('Ready'), { key: 'b' })
    expect(warn).toHaveBeenCalled()
    expect(seen.map((event) => event.kind)).toEqual(['start', 'reject'])
    expect(seen[1]?.error).toBe(failure)
  })

  test('cues coalesce within CUE_COOLDOWN_MS and fire again after the window', () => {
    const now = vi.spyOn(Date, 'now')
    now.mockReturnValue(1_000)
    const hits: InteractionEvent[] = []

    function CueHarness() {
      const { cue } = useInteraction()
      useInteractionCue('archive', (event) => hits.push(event))
      return (
        <button type="button" onClick={() => cue('archive')}>
          Ping
        </button>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <CueHarness />
      </CommandsProvider>,
    )

    const button = screen.getByRole('button', { name: 'Ping' })
    fireEvent.click(button)
    now.mockReturnValue(1_000 + CUE_COOLDOWN_MS - 10)
    fireEvent.click(button)
    expect(hits).toHaveLength(1)

    now.mockReturnValue(1_000 + CUE_COOLDOWN_MS)
    fireEvent.click(button)
    expect(hits).toHaveLength(2)
  })

  test('window.__sigridInteractions caps the trace buffer, reports orphan controls/cues and cleans up on unmount', () => {
    let cleanupControl: (() => void) | undefined

    function DebugHarness() {
      const { emit, cue, bridge } = useInteraction()
      useCommand({ id: 'declared', label: 'Declared', run: () => {} })
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              cleanupControl = bridge?.registerCommandControl('missing.cmd')
              bridge?.registerCommandControl('declared')
              cue('missing-cue')
              for (let i = 0; i < INTERACTION_TRACE_LIMIT + 10; i += 1) {
                emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: `step-${i}` })
              }
            }}
          >
            Flood
          </button>
        </div>
      )
    }

    const view = render(
      <CommandsProvider palette={false}>
        <DebugHarness />
      </CommandsProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Flood' }))
    const handle = debugHandle()
    expect(handle).toBeDefined()
    expect(handle!.events()).toHaveLength(INTERACTION_TRACE_LIMIT)
    expect(handle!.events()[0]?.label).toBe('step-10')
    expect(handle!.orphans()).toEqual({ commands: ['missing.cmd'], cues: ['missing-cue'] })

    cleanupControl?.()
    expect(handle!.orphans().commands).toEqual([])
    handle!.clear()
    expect(handle!.events()).toEqual([])
    expect(handle!.orphans().cues).toEqual([])

    view.unmount()
    expect(debugHandle()).toBeUndefined()
  })
})

describe('useInteractionUndo (R12)', () => {
  test('offers undo via callback without creating toasts itself, undoes in reverse time order on Z outside text fields, and prevents double undo', () => {
    const offered: UndoEntry[] = []
    const consumed: string[] = []
    const restored: string[] = []
    const events: InteractionEvent[] = []

    function UndoHarness() {
      const [next, setNext] = useState(1)
      useInteractionEvents((event) => events.push(event))
      const { count } = useInteractionUndo({
        onOffer: (entry) => offered.push(entry),
        onConsumed: (entry) => consumed.push(entry.id),
      })
      useCommand({
        id: 'item.archive',
        label: 'Archive',
        keys: 'e',
        undo: {
          label: `Archived #${next}`,
          run: () => {
            restored.push(`#${next}`)
          },
        },
        run: () => setNext((n) => n + 1),
      })
      return (
        <div>
          <input aria-label="Search" />
          <p>Pending: {count}</p>
        </div>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <UndoHarness />
      </CommandsProvider>,
    )

    // No built-in notices are drawn by Sigrid.
    expect(screen.queryByRole('status')).toBeNull()

    fireEvent.keyDown(document.body, { key: 'e' })
    fireEvent.keyDown(document.body, { key: 'e' })
    expect(offered.map((entry) => [entry.label, entry.hint])).toEqual([
      ['Archived #1', 'Z'],
      ['Archived #2', 'Z'],
    ])
    expect(screen.getByText('Pending: 2')).toBeTruthy()

    // Z inside a text field belongs to the field and does not undo.
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search' }), { key: 'z' })
    expect(restored).toEqual([])
    expect(screen.getByText('Pending: 2')).toBeTruthy()

    // Z outside text fields undoes #2 first (LIFO) and emits one undo event (no duplicate commit).
    fireEvent.keyDown(document.body, { key: 'z' })
    expect(restored).toEqual(['#2'])
    expect(consumed).toEqual([offered[1]!.id])
    expect(screen.getByText('Pending: 1')).toBeTruthy()
    expect(events.filter((event) => event.kind === 'undo')).toHaveLength(1)
    expect(events.filter((event) => event.kind === 'undo')[0]).toMatchObject({
      source: 'keyboard',
      commandId: 'item.archive',
      label: 'Archived #2',
    })
    expect(events.some((event) => event.commandId === 'sigrid.undo')).toBe(false)

    // Clicking the notice button for #1 undoes it once; a second click is a no-op.
    act(() => {
      offered[0]!.undo()
      offered[0]!.undo()
    })
    expect(restored).toEqual(['#2', '#1'])
    expect(screen.getByText('Pending: 0')).toBeTruthy()
    expect(events.filter((event) => event.kind === 'undo')[1]).toMatchObject({
      source: 'pointer',
      commandId: 'item.archive',
      label: 'Archived #1',
    })
  })

  test('caps pending undo history at UNDO_STACK_MAX (10) and wires cleanly to Toasts', async () => {
    const restored: number[] = []
    const evicted: string[] = []

    function AppWithToasts() {
      const [notices, setNotices] = useState<ToastItem[]>([])
      const [n, setN] = useState(1)
      const { count } = useInteractionUndo({
        onOffer: (entry) =>
          setNotices((now) => [
            ...now,
            { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } },
          ]),
        onConsumed: (entry) => {
          evicted.push(entry.label)
          setNotices((now) => now.filter((item) => item.id !== entry.id))
        },
      })
      useCommand({
        id: 'item.done',
        label: 'Complete',
        keys: 'd',
        undo: { label: `Done ${n}`, run: () => { restored.push(n) } },
        run: () => setN((prev) => prev + 1),
      })
      return (
        <div>
          <p>Count: {count}</p>
          <Toasts items={notices} onDismiss={(id) => setNotices((now) => now.filter((item) => item.id !== id))} />
        </div>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <AppWithToasts />
      </CommandsProvider>,
    )

    for (let i = 0; i < UNDO_STACK_MAX + 1; i += 1) {
      fireEvent.keyDown(document.body, { key: 'd' })
    }
    expect(screen.getByText(`Count: ${UNDO_STACK_MAX}`)).toBeTruthy()
    expect(evicted).toEqual(['Done 1'])

    // Click the newest Undo button in Toasts: restores #11 and removes its notice regardless of DOM order.
    const done11 = await screen.findByText('Done 11')
    fireEvent.click(within(done11.parentElement!).getByRole('button', { name: 'Undo' }))
    expect(restored).toEqual([11])
    expect(screen.getByText(`Count: ${UNDO_STACK_MAX - 1}`)).toBeTruthy()
    await waitFor(() => expect(screen.queryByText('Done 11')).toBeNull())
  })

  test('async undo emits undo on resolve and reject on failure', async () => {
    const events: InteractionEvent[] = []
    let nextResult = deferred()

    function AsyncUndo() {
      useInteractionEvents((event) => events.push(event))
      const { undoLast } = useInteractionUndo()
      useCommand({
        id: 'doc.delete',
        label: 'Delete',
        keys: 'x',
        undo: { label: 'Deleted', run: () => nextResult.promise },
        run: () => {},
      })
      return (
        <button type="button" onClick={() => undoLast()}>
          Undo last
        </button>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <AsyncUndo />
      </CommandsProvider>,
    )

    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }))
    await act(async () => {
      nextResult.resolve()
      await nextResult.promise
    })
    expect(events[events.length - 1]).toMatchObject({ kind: 'undo', source: 'program', commandId: 'doc.delete' })

    const err = new Error('restore failed')
    nextResult = deferred()
    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }))
    await act(async () => {
      nextResult.reject(err)
      await Promise.resolve()
    })
    expect(events[events.length - 1]).toMatchObject({ kind: 'reject', tone: 'reject', commandId: 'doc.delete', error: err })
  })
})

describe('Button command and onAction, and Count cue (Slice 1b)', () => {
  test('Button command binds label, disabled, aria-pressed, async busy, confirmText, keyboard pulse and orphan diagnostics', async () => {
    stubMotionMedia(false)
    const events: InteractionEvent[] = []
    let pending = deferred()
    let saveCalls = 0

    function CommandButtons() {
      const [ready, setReady] = useState(true)
      const [pinned, setPinned] = useState(false)
      useInteractionEvents((event) => events.push(event))
      useCommand({
        id: 'item.save',
        label: 'Save draft',
        keys: 's',
        when: ready,
        run: () => {
          saveCalls += 1
          return pending.promise
        },
      })
      useCommand({
        id: 'item.pin',
        label: 'Pin',
        checked: pinned,
        run: () => setPinned((now) => !now),
      })
      return (
        <div>
          <Button command="item.save" loadingText="Saving…" confirmText="Saved" />
          <Button command="item.pin" />
          <Button command="missing.action">Ghost</Button>
          <button type="button" onClick={() => setReady((now) => !now)}>
            Toggle ready
          </button>
        </div>
      )
    }

    const view = render(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <CommandButtons />
        </CommandsProvider>
      </MotionProvider>,
    )

    // Unregistered command id is reported as an orphan for dev/agent diagnostics.
    expect(debugHandle()?.orphans().commands).toEqual(['missing.action'])

    // Fallback label and aria-pressed sync from useCommand.
    const saveButton = screen.getByRole('button', { name: 'Save draft' })
    const pinButton = screen.getByRole('button', { name: 'Pin' })
    expect(pinButton.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(pinButton)
    expect(pinButton.getAttribute('aria-pressed')).toBe('true')

    // when: false disables the bound button automatically.
    fireEvent.click(screen.getByRole('button', { name: 'Toggle ready' }))
    expect((saveButton as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Toggle ready' }))
    expect((saveButton as HTMLButtonElement).disabled).toBe(false)

    // Keyboard trigger pulses the button and enters async busy state, blocking duplicate clicks.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fireEvent.keyDown(document.body, { key: 's' })
    expect(saveCalls).toBe(1)
    expect(saveButton.getAttribute('data-interaction')).toBe('pulse')
    expect(saveButton.hasAttribute('data-interaction-motion')).toBe(true)
    expect(saveButton.getAttribute('aria-busy')).toBe('true')
    expect(saveButton.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(saveButton)
    expect(saveCalls).toBe(1)

    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(saveButton.getAttribute('aria-busy')).toBeNull()
    expect(saveButton.getAttribute('data-interaction')).toBe('pulse')
    expect(screen.getByText('Saved').getAttribute('aria-hidden')).toBeNull()

    // Pointer click commits with data-interaction="commit".
    pending = deferred()
    fireEvent.click(saveButton, { detail: 1 })
    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(saveButton.getAttribute('data-interaction')).toBe('commit')

    // Rejected command flashes reject feedback cleanly.
    const boom = new Error('save failed')
    pending = deferred()
    fireEvent.click(saveButton)
    await act(async () => {
      pending.reject(boom)
      await Promise.resolve()
    })
    expect(saveButton.getAttribute('data-interaction')).toBe('reject')
    expect(events[events.length - 1]).toMatchObject({ kind: 'reject', commandId: 'item.save', error: boom })

    view.unmount()
  })

  test('Button onAction handles sync/async lifecycles, double-submit guard, undo, cue, tones and standalone fallback', async () => {
    const events: InteractionEvent[] = []
    const restored: string[] = []
    let pending = deferred()
    let calls = 0

    function ActionButtons() {
      useInteractionEvents((event) => events.push(event))
      useInteractionUndo()
      return (
        <div>
          <Button
            variant="destructive"
            onAction={() => {
              calls += 1
              return pending.promise
            }}
            cue="trash-count"
            undo={{ label: 'Deleted note', run: () => restored.push('note') }}
            loadingText="Deleting…"
            confirmText="Deleted"
          >
            Delete note
          </Button>
          <Button
            animated={false}
            onAction={() => {
              throw new Error('sync boom')
            }}
          >
            Fail sync
          </Button>
        </div>
      )
    }

    render(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <ActionButtons />
        </CommandsProvider>
      </MotionProvider>,
    )

    const del = screen.getByRole('button', { name: 'Delete note' })
    fireEvent.click(del)
    fireEvent.click(del)
    expect(calls).toBe(1)
    expect(del.getAttribute('aria-busy')).toBe('true')

    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(del.getAttribute('aria-busy')).toBeNull()
    expect(screen.getByText('Deleted').getAttribute('aria-hidden')).toBeNull()
    expect(events.map((event) => [event.kind, event.tone, event.cue])).toEqual([
      ['start', 'delete', 'trash-count'],
      ['commit', 'delete', 'trash-count'],
    ])

    // Undo attached to Button onAction works with Z (R12).
    fireEvent.keyDown(document.body, { key: 'z' })
    expect(restored).toEqual(['note'])

    // Sync throw emits reject and marks data-interaction="reject" without motion when animated={false}.
    const fail = screen.getByRole('button', { name: 'Fail sync' })
    fireEvent.click(fail)
    expect(fail.getAttribute('data-interaction')).toBe('reject')
    expect(fail.hasAttribute('data-interaction-motion')).toBe(false)
    expect(events[events.length - 1]).toMatchObject({ kind: 'reject', tone: 'reject' })
  })

  test('Button onAction works standalone without InteractionProvider', async () => {
    const pending = deferred()
    render(
      <Button onAction={() => pending.promise} loadingText="Working…" confirmText="Done">
        Run
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Run' })
    fireEvent.click(button)
    expect(button.getAttribute('aria-busy')).toBe('true')
    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(button.getAttribute('aria-busy')).toBeNull()
    expect(screen.getByText('Done').getAttribute('aria-hidden')).toBeNull()
  })

  test('Count cue reacts to commands and onAction cues, respects motion gate, and clears after timeout', () => {
    stubMotionMedia(false)
    vi.useFakeTimers()

    function CuedCounters() {
      const [count, setCount] = useState(2)
      useCommand({
        id: 'archive.add',
        label: 'Archive item',
        keys: 'a',
        cue: 'archive-count',
        run: () => setCount((n) => n + 1),
      })
      return (
        <div>
          <Button command="archive.add" />
          <Count value={count} cue="archive-count" label="archived" />
          <Count value={count} cue="archive-count" animated={false} label="still archived" />
        </div>
      )
    }

    render(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <CuedCounters />
        </CommandsProvider>
      </MotionProvider>,
    )

    const liveCount = screen.getByText('archived').parentElement!
    const stillCount = screen.getByText('still archived').parentElement!
    expect(liveCount.hasAttribute('data-cued')).toBe(false)
    expect(debugHandle()?.orphans().cues).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: 'Archive item' }))
    expect(liveCount.hasAttribute('data-cued')).toBe(true)
    expect(liveCount.hasAttribute('data-cue-motion')).toBe(true)
    expect(stillCount.hasAttribute('data-cued')).toBe(true)
    expect(stillCount.hasAttribute('data-cue-motion')).toBe(false)

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(liveCount.hasAttribute('data-cued')).toBe(false)
    expect(stillCount.hasAttribute('data-cued')).toBe(false)
  })
})

describe('Slice 2 tactile interactions (Button hold, FormField recoil, Checkbox pathLength, Slider/SwipeDeck detent)', () => {
  test('an asChild keyboard hold survives pointer leave and gives the action a live click event', () => {
    vi.useFakeTimers()
    const calls: { type: string; detail: number; target: HTMLElement }[] = []
    render(
      <Button asChild hold={300} onAction={(event) => {
        calls.push({ type: event.type, detail: event.detail, target: event.currentTarget })
      }}>
        <button type="button">Apply</button>
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Apply' })
    fireEvent.click(button)
    expect(calls).toEqual([])
    fireEvent.keyDown(button, { key: ' ' })
    fireEvent.pointerLeave(button, { pointerId: 7 })
    act(() => vi.advanceTimersByTime(300))
    expect(calls).toEqual([{ type: 'click', detail: 0, target: button }])
  })

  test('Button hold requires a full pointer or Space hold, cancels on early release, and emits detent + commit on completion', () => {
    vi.useFakeTimers()
    const events: InteractionEvent[] = []
    const onDelete = vi.fn()

    function HoldHarness() {
      useInteractionEvents((event) => events.push(event))
      return (
        <Button variant="destructive" hold={300} onAction={onDelete}>
          Hold to delete
        </Button>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <HoldHarness />
      </CommandsProvider>,
    )

    const btn = screen.getByRole('button', { name: 'Hold to delete' })

    // Plain click never triggers a hold button.
    fireEvent.click(btn)
    expect(onDelete).not.toHaveBeenCalled()

    // Early pointer release cancels cleanly.
    fireEvent.pointerDown(btn, { button: 0 })
    expect(btn.hasAttribute('data-holding')).toBe(true)
    act(() => {
      vi.advanceTimersByTime(150)
    })
    fireEvent.pointerUp(btn)
    expect(btn.hasAttribute('data-holding')).toBe(false)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onDelete).not.toHaveBeenCalled()

    // Full pointer hold commits and emits detent -> start -> commit.
    fireEvent.pointerDown(btn, { button: 0 })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(btn.hasAttribute('data-holding')).toBe(false)
    expect(onDelete).toHaveBeenCalledTimes(1)
    fireEvent.click(btn)
    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(events.map((event) => [event.kind, event.source, event.tone])).toEqual([
      ['detent', 'pointer', 'detent'],
      ['start', 'pointer', 'delete'],
      ['commit', 'pointer', 'delete'],
    ])

    // Keyboard Space hold cancels on early keyup and commits on full hold with source: 'keyboard'.
    events.length = 0
    fireEvent.keyDown(btn, { key: ' ' })
    act(() => {
      vi.advanceTimersByTime(120)
    })
    fireEvent.keyUp(btn, { key: ' ' })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onDelete).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(btn, { key: ' ' })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onDelete).toHaveBeenCalledTimes(2)
    expect(events.map((event) => [event.kind, event.source])).toEqual([
      ['detent', 'keyboard'],
      ['start', 'keyboard'],
      ['commit', 'keyboard'],
    ])
  })

  test('FormField recoils and emits reject when an error appears after mount, never on initial mount, and respects motion gate', () => {
    stubMotionMedia(false)
    vi.useFakeTimers()
    const events: InteractionEvent[] = []

    function FormHarness({ error, animated }: { error?: string; animated?: boolean }) {
      useInteractionEvents((event) => events.push(event))
      return (
        <FormField label="Email" error={error} animated={animated}>
          <Input />
        </FormField>
      )
    }

    // Error already present at mount does not recoil (INV-002).
    const initial = render(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <FormHarness error="Already invalid" />
        </CommandsProvider>
      </MotionProvider>,
    )
    const mountedField = screen.getByRole('textbox', { name: 'Email' }).closest('[data-slot="field"]')!
    expect(mountedField.hasAttribute('data-error-recoil')).toBe(false)
    expect(events).toEqual([])
    initial.unmount()

    // Error appearing after mount triggers recoil + reject event, then clears.
    const view = render(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <FormHarness />
        </CommandsProvider>
      </MotionProvider>,
    )
    const field = screen.getByRole('textbox', { name: 'Email' }).closest('[data-slot="field"]')!
    expect(field.hasAttribute('data-error-recoil')).toBe(false)

    view.rerender(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <FormHarness error="Required field" />
        </CommandsProvider>
      </MotionProvider>,
    )
    expect(field.hasAttribute('data-error-recoil')).toBe(true)
    expect(field.hasAttribute('data-error-motion')).toBe(true)
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ kind: 'reject', tone: 'reject', label: 'Email', error: 'Required field' })

    act(() => {
      vi.advanceTimersByTime(240)
    })
    expect(field.hasAttribute('data-error-recoil')).toBe(false)

    // With animated={false}, recoil attribute still marks error update but motion attribute stays off.
    view.rerender(
      <MotionProvider animated>
        <CommandsProvider palette={false}>
          <FormHarness error="Invalid domain" animated={false} />
        </CommandsProvider>
      </MotionProvider>,
    )
    expect(field.hasAttribute('data-error-recoil')).toBe(true)
    expect(field.hasAttribute('data-error-motion')).toBe(false)
  })

  test('Checkbox popCheck animates SVG strokeDashoffset pathLength draw within the registry\'s times', async () => {
    const { popCheck } = await import('../src/internal/motion-impl')
    const calls: { tag: string; keyframes: unknown; options: KeyframeAnimationOptions | undefined }[] = []
    const original = Element.prototype.animate
    Element.prototype.animate = function (this: Element, keyframes: Keyframe[] | PropertyIndexedKeyframes | null, options?: number | KeyframeAnimationOptions) {
      calls.push({ tag: this.tagName.toLowerCase(), keyframes, options: typeof options === 'number' ? { duration: options } : options })
      return { cancel: vi.fn() } as unknown as Animation
    } as Element['animate']
    try {
      render(<Checkbox aria-label="Accept" defaultChecked />)
      const input = screen.getByRole('checkbox', { name: 'Accept' })
      const svg = input.parentElement!.querySelector('svg')!
      popCheck(svg)
      const strokeCall = calls.find((call) => call.tag === 'path')
      expect(strokeCall).toBeDefined()
      expect(strokeCall!.keyframes).toMatchObject({ strokeDashoffset: [expect.any(String), '0'] })
      expect(Number(strokeCall!.options?.duration)).toBeLessThanOrEqual(400)
      expect(strokeCall!.options?.iterations).toBe(1)
    } finally {
      Element.prototype.animate = original
    }
  })

  test('Slider emits detent events on keyboard steps through InteractionBridge', async () => {
    const events: InteractionEvent[] = []

    function SliderHarness() {
      const [val, setVal] = useState(40)
      useInteractionEvents((event) => events.push(event))
      return <Slider aria-label="Volume" value={val} min={0} max={100} step={10} onValueChange={setVal} />
    }

    render(
      <CommandsProvider palette={false}>
        <SliderHarness />
      </CommandsProvider>,
    )

    // jsdom does no layout, and Ark shows the thumb once measured: look it up hidden (same as pickers-and-people.test.tsx).
    const slider = screen.getByRole('slider', { hidden: true })
    act(() => slider.focus())
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    await settle(120)
    expect(events.some((event) => event.kind === 'detent' && event.source === 'keyboard' && event.label === 'Volume')).toBe(true)
  })

  test('SwipeDeck emits detent once when crossing threshold (with hysteresis) and commit on decision', async () => {
    const events: InteractionEvent[] = []
    const swiped: [string, SwipeDirection][] = []

    function DeckHarness() {
      const [items, setItems] = useState([{ id: '1', title: 'First card' }, { id: '2', title: 'Second card' }])
      useInteractionEvents((event) => events.push(event))
      return (
        <SwipeDeck
          label="Triage"
          items={items}
          getKey={(item) => item.id}
          getLabel={(item) => item.title}
          leftLabel="Skip"
          rightLabel="Keep"
          onSwipe={(item, dir) => {
            swiped.push([item.id, dir])
            setItems((now) => now.filter((other) => other.id !== item.id))
          }}
        >
          {(item) => <p>{item.title}</p>}
        </SwipeDeck>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <DeckHarness />
      </CommandsProvider>,
    )

    const first = screen.getByRole('group', { name: 'First card' })
    fireEvent.pointerDown(first, { pointerId: 1, button: 0, clientX: 100, clientY: 100 })
    // Crossing threshold emits one detent; oscillating inside the 12px hysteresis band does not double-fire.
    fireEvent.pointerMove(first, { pointerId: 1, clientX: 100 + SWIPE_DISTANCE_PX, clientY: 100 })
    fireEvent.pointerMove(first, { pointerId: 1, clientX: 100 + SWIPE_DISTANCE_PX - 4, clientY: 100 })
    fireEvent.pointerMove(first, { pointerId: 1, clientX: 100 + SWIPE_DISTANCE_PX + 10, clientY: 100 })
    expect(events.filter((event) => event.kind === 'detent')).toHaveLength(1)
    expect(events[0]).toMatchObject({ kind: 'detent', source: 'pointer', tone: 'detent', label: 'Keep' })

    await act(async () => void fireEvent.pointerUp(first, { pointerId: 1, clientX: 100 + SWIPE_DISTANCE_PX + 10, clientY: 100 }))
    expect(swiped).toEqual([['1', 'right']])
    expect(events.some((event) => event.kind === 'commit' && event.source === 'pointer' && event.label === 'Keep: First card')).toBe(true)

    // Keyboard ArrowLeft commits second card with source: 'keyboard'.
    const second = screen.getByRole('group', { name: 'Second card' })
    second.focus()
    await act(async () => void fireEvent.keyDown(second, { key: 'ArrowLeft' }))
    expect(swiped).toEqual([['1', 'right'], ['2', 'left']])
    expect(events[events.length - 1]).toMatchObject({ kind: 'commit', source: 'keyboard', label: 'Skip: Second card' })
  })
})
