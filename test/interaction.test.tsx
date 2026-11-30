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
  createInteractionBridge,
  useInteraction,
  useInteractionBridge,
  useInteractionCue,
  useInteractionEvents,
  type InteractionDebugHandle,
  type InteractionEvent,
} from '../src'
import { CommandPalette, CommandsProvider, UNDO_STACK_MAX, useCommand, useCommands, useInteractionUndo, type UndoEntry } from '../src/assemblies'
import { Toasts, type ToastItem } from '../src/components'
import { flush } from './helpers'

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

afterEach(() => {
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
