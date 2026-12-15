// Core InteractionBridge, CommandsProvider, async useInteractionUndo, R3 runtime conflict tracker, pure CommandPalette
// fuzzy matching (`fuzzyMatch` / `filterCommands`) and `movementPlays` preset gating contracts.
// Interactive UI coverage for CommandPalette, Button, MotionChoice and overlays lives in `test/browser/components/*.spec.ts`
// and `test/browser/systems/motion-system.spec.ts`.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, applyMotionSettings, movementPlays, useInteractionBridge, useInteractionEvents, type InteractionEvent } from '../src'
import { CommandsProvider, filterCommands, fuzzyMatch, useCommand, useInteractionUndo, type Command, type UndoEntry } from '../src/assemblies'
import { primaryConflicts } from '../src/internal/primary-actions'
import { Toolbar, ToolbarButton } from '../src/layout'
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
  applyMotionSettings(DEFAULT_MOTION_SETTINGS)
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('InteractionBridge and CommandsProvider', () => {
  test('async commands track busy state, block duplicate triggers while in flight, and emit commit or reject', async () => {
    const events: InteractionEvent[] = []
    let pending = deferred<void | boolean>()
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
      <CommandsProvider>
        <CommandsProvider palette={false}>
          <AsyncHarness />
        </CommandsProvider>
      </CommandsProvider>,
    )
    expect(bridgeBox.current?.command('doc.sync')?.label).toBe('Sync')
    expect(bridgeBox.current?.command('sigrid.palette')).toBeDefined()

    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    expect(calls).toBe(1)
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(true)
    expect(bridgeBox.current?.command('doc.sync')?.busy).toBe(true)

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

    const boom = new Error('network down')
    pending = deferred<void | boolean>()
    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(true)
    await act(async () => {
      pending.reject(boom)
      await Promise.resolve()
    })
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(false)
    const last = events[events.length - 1]
    expect(last).toMatchObject({ kind: 'reject', tone: 'reject', commandId: 'doc.sync', error: boom })

    pending = deferred<void | boolean>()
    fireEvent.keyDown(screen.getByText('Idle'), { key: 'r' })
    await act(async () => pending.resolve(false))
    expect(bridgeBox.current?.isCommandBusy('doc.sync')).toBe(false)
    expect(events.slice(-2).map((event) => event.kind)).toEqual(['start', 'reject'])
  })

  test('sync throws, refused actions and broken listeners do not report success', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const seen: InteractionEvent[] = []
    const failure = new Error('cannot archive')
    let saveResult: boolean | Promise<boolean> = false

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
      return (
        <>
          <p>Ready</p>
          <Button onAction={() => saveResult} confirmText="Saved" undo={{ run: () => {} }}>Save</Button>
        </>
      )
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

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(seen.slice(-2).map((event) => event.kind)).toEqual(['start', 'reject'])

    saveResult = true
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('button', { name: 'Saved' })).toBeTruthy()

    const pending = deferred<boolean>()
    saveResult = pending.promise
    fireEvent.click(screen.getByRole('button', { name: 'Saved' }))
    await act(async () => pending.resolve(false))
    expect(seen.slice(-2).map((event) => event.kind)).toEqual(['start', 'reject'])
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
  })
})

describe('useInteractionUndo (R12)', () => {
  test('async undo handles bad thenables, clear eviction and failed retry state', async () => {
    const events: InteractionEvent[] = []
    const consumed = vi.fn()
    let calls = 0
    let nextResult = deferred<void | boolean>()
    let badThenable: { readonly then: never } | undefined

    function AsyncUndo() {
      useInteractionEvents((event) => events.push(event))
      const [offer, setOffer] = useState<UndoEntry>()
      const [failed, setFailed] = useState(false)
      const { undoLast, clear } = useInteractionUndo({
        onOffer: setOffer,
        onConsumed: (entry) => {
          consumed(entry.id)
          setOffer(undefined)
          setFailed(false)
        },
        onFailed: () => setFailed(true),
      })
      useCommand({
        id: 'doc.delete',
        label: 'Delete',
        keys: 'x',
        undo: { label: 'Deleted', run: () => {
          calls += 1
          return badThenable ?? nextResult.promise
        } },
        run: () => {},
      })
      return (
        <>
          <button type="button" onClick={() => undoLast()}>Undo last</button>
          <button type="button" onClick={clear}>Clear undo</button>
          {failed && <p role="alert">Could not undo</p>}
          {offer && <button type="button" onClick={offer.undo}>{failed ? 'Try undo again' : 'Undo'}</button>}
        </>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <AsyncUndo />
      </CommandsProvider>,
    )

    const err = new Error('restore failed')
    nextResult = deferred<void | boolean>()
    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear undo' }))
    await act(async () => nextResult.reject(err))
    expect(consumed).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()

    badThenable = { get then(): never { throw err } }
    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(calls).toBe(2)
    expect(screen.getByRole('alert').textContent).toBe('Could not undo')
    expect(events.at(-1)).toMatchObject({ kind: 'reject', error: err })

    badThenable = undefined
    nextResult = deferred<void | boolean>()
    fireEvent.click(screen.getByRole('button', { name: 'Try undo again' }))
    await act(async () => nextResult.resolve())
    expect(events.at(-1)).toMatchObject({ kind: 'undo' })
    expect(consumed).toHaveBeenCalledTimes(2)
  })
})

describe('R3 primary action conflicts and pure fuzzy command matching', () => {
  test('R3 tracks ToolbarButton and forbids solid buttons in menus', () => {
    const { unmount } = render(
      <div>
        <div data-slot="app-shell">
          <Toolbar aria-label="Actions">
            <ToolbarButton label="Add" variant="default">Add</ToolbarButton>
          </Toolbar>
          <Button>Save</Button>
        </div>
        <div data-slot="dropdown-menu-content">
          <Button>Bad menu button</Button>
        </div>
      </div>,
    )
    const conflicts = primaryConflicts()
    expect(conflicts.some((c) => c.region.getAttribute('data-slot') === 'app-shell' && c.buttons.length === 2)).toBe(true)
    expect(conflicts.some((c) => c.region.getAttribute('data-slot') === 'dropdown-menu-content' && c.buttons.includes('Bad menu button'))).toBe(true)
    unmount()
  })

  test('fuzzyMatch and filterCommands favor word starts and camelCase boundaries without scattered keyword matches', () => {
    const camel = fuzzyMatch('GraphCanvas', 'gc')
    expect(camel?.matches).toEqual([0, 5])
    const initials = fuzzyMatch('New document', 'nd')
    expect(initials?.matches).toEqual([0, 4])
    expect(fuzzyMatch('Settings', 'xyz')).toBeNull()
    expect(fuzzyMatch('DescriptionList and SettingRow', 'toast')).toBeNull()

    const list: Command[] = [
      { id: 'inbox', group: 'Go to', label: 'Go to Inbox', keywords: ['mail', 'messages'] },
      { id: 'graph', group: 'Components', label: 'GraphCanvas', keywords: 'nodes edges' },
      { id: 'docs', group: 'Links', label: 'Documentation', href: '/docs' },
    ]
    expect(filterCommands(list, 'mail inbox').map((c) => c.id)).toEqual(['inbox'])
    expect(filterCommands(list, 'gc').map((c) => c.id)).toEqual(['graph'])
    const scattered: Command[] = [
      { id: 'sheet', label: 'Sheet', keywords: ['theme', 'overlay', 'accessibility', 'stack'] },
      { id: 'toasts', label: 'Notices', keywords: ['toast', 'snackbar'] },
    ]
    expect(filterCommands(scattered, 'toast').map((c) => c.id)).toEqual(['toasts'])
    expect(filterCommands(scattered, 'snack').map((c) => c.id)).toEqual(['toasts'])
  })
})

describe('tactile materiality motion preset gating', () => {
  test('movementPlays gates rich-only movements by preset and explicit opt-in', () => {
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm', on: ['magnetic'] })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })).toBe(false)
  })
})
