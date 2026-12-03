// Overlapping commands, listener failures, asynchronous undo and keyboard holds.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { useInteractionBridge, useInteractionEvents, type InteractionEvent } from '../src'
import { CommandsProvider, useCommand, useInteractionUndo } from '../src/assemblies'
import { Button } from '../src/primitives'

function deferred<T = void>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('InteractionBridge and CommandsProvider', () => {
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
})

describe('useInteractionUndo (R12)', () => {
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

describe('keyboard hold', () => {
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
})
