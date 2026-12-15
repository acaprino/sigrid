// Overlapping commands, listener failures, asynchronous undo and keyboard holds.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, MOTION_TIMES, applyMotionSettings, movementPlays, useInteractionBridge, useInteractionEvents, type InteractionEvent } from '../src'
import { CommandsProvider, CommandPalette, filterCommands, fuzzyMatch, useCommand, useInteractionUndo, type Command, type UndoEntry } from '../src/assemblies'
import { primaryConflicts } from '../src/internal/primary-actions'
import { Toolbar, ToolbarButton } from '../src/layout'
import { Button } from '../src/primitives'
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

    // An app's own registry inside an outer one: the inner command stays reachable through the shared bridge.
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
  test('async undo keeps a failed action available until it is retried successfully', async () => {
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
          <input aria-label="Name" />
          <input type="checkbox" aria-label="Pick" />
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

    // A letter typed in a field is the field's; on a checkbox it is the command's.
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Name' }), { key: 'x' })
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Pick' }), { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(calls).toBe(1)
    expect(consumed).not.toHaveBeenCalled()

    const err = new Error('restore failed')
    await act(async () => nextResult.reject(err))
    expect(events[events.length - 1]).toMatchObject({ kind: 'reject', tone: 'reject', commandId: 'doc.delete', error: err })
    expect(screen.getByRole('alert').textContent).toBe('Could not undo')
    expect(consumed).not.toHaveBeenCalled()

    nextResult = deferred<void | boolean>()
    fireEvent.click(screen.getByRole('button', { name: 'Try undo again' }))
    await act(async () => nextResult.resolve(false))
    expect(events.at(-1)).toMatchObject({ kind: 'reject', source: 'pointer' })
    expect(screen.getByRole('button', { name: 'Try undo again' })).toBeTruthy()

    nextResult = deferred<void | boolean>()
    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Pick' }), { key: 'z' })
    expect(calls).toBe(3)
    await act(async () => nextResult.resolve())
    expect(events.at(-1)).toMatchObject({ kind: 'undo', source: 'keyboard', commandId: 'doc.delete' })
    expect(consumed).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: 'Try undo again' })).toBeNull()

    nextResult = deferred<void | boolean>()
    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo last' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear undo' }))
    await act(async () => nextResult.reject(err))
    expect(consumed).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).toBeNull()

    badThenable = { get then(): never { throw err } }
    fireEvent.keyDown(document.body, { key: 'x' })
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('alert').textContent).toBe('Could not undo')
    expect(events.at(-1)).toMatchObject({ kind: 'reject', error: err })

    badThenable = undefined
    nextResult = deferred<void | boolean>()
    fireEvent.click(screen.getByRole('button', { name: 'Try undo again' }))
    await act(async () => nextResult.resolve())
    expect(events.at(-1)).toMatchObject({ kind: 'undo' })
    expect(consumed).toHaveBeenCalledTimes(3)
  })
})

// `asChild` keyboard hold migrated to `test/browser/components/button.spec.ts`.
// `EaseCurveChoice` and `MotionChoice` migrated to `test/browser/systems/motion-system.spec.ts`.

describe('R3 primary action conflicts and CommandPalette', () => {
  test('R3 tracks ToolbarButton and forbids solid buttons in menus; CommandPalette marks delete tone', () => {
    const { rerender, unmount } = render(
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

    function DeletePaletteHarness() {
      useCommand({ id: 'item.delete', label: 'Delete item', tone: 'delete', run: () => {} })
      return <CommandPalette open onOpenChange={() => {}} />
    }
    rerender(
      <CommandsProvider palette={false}>
        <DeletePaletteHarness />
      </CommandsProvider>,
    )
    expect(screen.getByRole('option', { name: 'Delete item' }).hasAttribute('data-destructive')).toBe(true)
    unmount()
  })

  test('CommandPalette supports fuzzy matching, nested pages, recents, async row progress and refusal stay-open', async () => {
    // Fuzzy matching favors word starts and camelCase boundaries, and filterCommands keeps multi-word cross-field queries.
    const camel = fuzzyMatch('GraphCanvas', 'gc')
    expect(camel?.matches).toEqual([0, 5])
    const initials = fuzzyMatch('New document', 'nd')
    expect(initials?.matches).toEqual([0, 4])
    expect(fuzzyMatch('Settings', 'xyz')).toBeNull()
    // Letters picked out of the middle of words (t, o of «Description», s, t of «Setting») are no match.
    expect(fuzzyMatch('DescriptionList and SettingRow', 'toast')).toBeNull()

    const list: Command[] = [
      { id: 'inbox', group: 'Go to', label: 'Go to Inbox', keywords: ['mail', 'messages'] },
      { id: 'graph', group: 'Components', label: 'GraphCanvas', keywords: 'nodes edges' },
      { id: 'docs', group: 'Links', label: 'Documentation', href: '/docs' },
    ]
    expect(filterCommands(list, 'mail inbox').map((c) => c.id)).toEqual(['inbox'])
    expect(filterCommands(list, 'gc').map((c) => c.id)).toEqual(['graph'])
    // Keywords match as words or contiguous runs: a short query no longer matches letters scattered across them.
    const scattered: Command[] = [
      { id: 'sheet', label: 'Sheet', keywords: ['theme', 'overlay', 'accessibility', 'stack'] },
      { id: 'toasts', label: 'Notices', keywords: ['toast', 'snackbar'] },
    ]
    expect(filterCommands(scattered, 'toast').map((c) => c.id)).toEqual(['toasts'])
    expect(filterCommands(scattered, 'snack').map((c) => c.id)).toEqual(['toasts'])

    // Interactive nested pages, deep search with ancestor prefix, recents, footer labels, and async/refusal flows.
    let pending = deferred<void | boolean>()
    const selected: string[] = []
    function PaletteHarness() {
      const [open, setOpen] = useState(true)
      const commands: Command[] = [
        { id: 'new', group: 'Actions', label: 'New document', shortcut: 'Ctrl N', onSelect: () => { selected.push('new') } },
        {
          id: 'move',
          group: 'Actions',
          label: 'Move to…',
          placeholder: 'Move to which folder?',
          children: [
            { id: 'move.inbox', label: 'Inbox', onSelect: () => { selected.push('move.inbox') } },
            { id: 'move.archive', label: 'Archive', onSelect: () => { selected.push('move.archive') } },
          ],
        },
        {
          id: 'sync',
          group: 'Actions',
          label: 'Sync workspace',
          onSelect: () => pending.promise,
        },
        { id: 'docs', group: 'Links', label: 'Documentation', href: '/docs', onSelect: () => { selected.push('docs') } },
      ]
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Reopen</button>
          <CommandPalette open={open} onOpenChange={setOpen} commands={commands} defaultRecent={['move.archive']} />
        </>
      )
    }

    const { unmount } = render(<PaletteHarness />)
    const input = () => screen.getByRole('combobox')

    // Recent section shows the nested command with its ancestor prefix before typing.
    expect(screen.getByText('Recent')).toBeTruthy()
    expect(screen.getByRole('option', { name: /Move to….*Archive/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Documentation' }).querySelector('[data-slot="command-palette-link"]')).toBeTruthy()

    // Footer reflects Run on leaf rows and switches to Open when highlighting a nested page.
    expect(screen.getByText('Run')).toBeTruthy()
    fireEvent.keyDown(input(), { key: 'ArrowDown' }) // New document
    fireEvent.keyDown(input(), { key: 'ArrowDown' }) // Move to…
    expect(screen.getByText('Open')).toBeTruthy()

    // Enter pushes nested page, renders breadcrumb chip, switches placeholder, and shows Back hint.
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(input().getAttribute('placeholder')).toBe('Move to which folder?')
    expect(screen.getByRole('button', { name: 'Back from Move to…' })).toBeTruthy()
    expect(screen.getByText('Back')).toBeTruthy()
    expect(screen.getAllByRole('option').map((el) => el.textContent)).toEqual(['Inbox', 'Archive'])

    // Backspace on empty input pops back and lands on the parent row that opened the page.
    fireEvent.keyDown(input(), { key: 'Backspace' })
    expect(screen.queryByRole('button', { name: 'Back from Move to…' })).toBeNull()
    expect(screen.getByRole('option', { name: 'Move to…, opens a page' }).getAttribute('aria-selected')).toBe('true')

    // Deep fuzzy search reaches nested items from root and highlights matched characters.
    fireEvent.change(input(), { target: { value: 'arch' } })
    const archiveOption = screen.getByRole('option', { name: /Move to….*Archive/ })
    expect(archiveOption.querySelector('b')?.textContent).toBe('Arch')
    fireEvent.change(input(), { target: { value: 'zzznomatch' } })
    expect(screen.getByText('No results for “zzznomatch”')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear the search' }))
    expect((input() as HTMLInputElement).value).toBe('')
    expect(document.activeElement).toBe(input())

    // Async command: stays open while pending, marks error and stays open on refusal/rejection.
    fireEvent.change(input(), { target: { value: 'sync' } })
    fireEvent.keyDown(input(), { key: 'Enter' })
    const syncRow = screen.getByRole('option', { name: /Sync workspace/ })
    expect(syncRow.getAttribute('data-state')).toBe('pending')
    expect(screen.getByText('Running…')).toBeTruthy()
    await act(async () => {
      pending.reject(new Error('offline'))
      await Promise.resolve()
    })
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('option', { name: /Sync workspace/ }).getAttribute('data-state')).toBe('failed')

    // Retry async command: resolves -> shows done checkmark -> closes after peak hold and records recent.
    vi.useFakeTimers()
    pending = deferred<void | boolean>()
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(screen.getByRole('option', { name: /Sync workspace/ }).getAttribute('data-state')).toBe('pending')
    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(screen.getByRole('option', { name: /Sync workspace/ }).getAttribute('data-state')).toBe('done')
    await act(async () => {
      vi.advanceTimersByTime(MOTION_TIMES.peak)
    })
    await act(async () => {
      vi.advanceTimersByTime(50)
    })
    vi.useRealTimers()
    expect(screen.queryByRole('dialog')).toBeNull()

    // Reopen: Sync workspace is now first in Recent.
    fireEvent.click(screen.getByRole('button', { name: 'Reopen' }))
    await flush()
    expect(screen.getAllByRole('option')[0]?.textContent).toContain('Sync workspace')
    unmount()
  })
})

describe('tactile materiality motion preset gating', () => {
  // Button, Switch, SlideToConfirm, PinInput, FormField, DropdownMenu, SpeedDial, CopyButton,
  // Dialog/Sheet/NavPages origin FLIP, and DrawerButton/MorphIcon migrated to `test/browser/components/*.spec.ts`.
  test('movementPlays gates rich-only movements by preset and explicit opt-in', () => {
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm', on: ['magnetic'] })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })).toBe(false)
  })
})
