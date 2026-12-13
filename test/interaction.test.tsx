// Overlapping commands, listener failures, asynchronous undo and keyboard holds.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, MOTION_EASE_NAMES, MOTION_TIMES, applyMotionSettings, movementPlays, useInteractionBridge, useInteractionEvents, type InteractionEvent, type MotionEase } from '../src'
import { CommandsProvider, CommandPalette, EaseCurveChoice, MotionChoice, filterCommands, fuzzyMatch, useCommand, useInteractionUndo, type Command, type UndoEntry } from '../src/assemblies'
import { CopyButton, Dialog, FormField, Metric, PinInput, SlideToConfirm, SpeedDial } from '../src/components'
import { primaryConflicts } from '../src/internal/primary-actions'
import { DrawerButton, NavPages, Toolbar, ToolbarButton, type NavPage } from '../src/layout'
import { Button, Count, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Icon, Input, MorphIcon, Select, Sheet, SheetContent, SheetTitle, Switch } from '../src/primitives'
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

describe('EaseCurveChoice', () => {
  test('renders all five SVG curves, navigates via keyboard, cancels overlapping previews, and stays still when animated is false', () => {
    const queued: FrameRequestCallback[] = []
    let nextId = 1
    const raf = vi.fn((cb: FrameRequestCallback) => {
      queued.push(cb)
      return nextId++
    })
    const caf = vi.fn()
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)

    function Harness({ animated }: { animated: boolean }) {
      const [ease, setEase] = useState<MotionEase>('fluent')
      return (
        <EaseCurveChoice
          label="Easing curve"
          value={ease}
          pace={1}
          animated={animated}
          defaultValue="fluent"
          defaultSource="Rich"
          onValueChange={setEase}
        />
      )
    }

    const { container, rerender, unmount } = render(<Harness animated />)
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(MOTION_EASE_NAMES.length)
    expect(radios[0]!.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('From Rich')).toBeTruthy()
    expect(container.querySelector('[data-slot="ease-curve-stage"]')?.getAttribute('aria-label')).toContain('Replay ')
    expect(container.querySelectorAll('svg path[d*=" C "]').length).toBeGreaterThanOrEqual(MOTION_EASE_NAMES.length + 1)

    // No unprompted animation on initial mount.
    expect(raf).not.toHaveBeenCalled()

    // ArrowRight selects ease-in-out, flips origin to Custom + Reset, and starts a single preview animation.
    radios[0]!.focus()
    fireEvent.keyDown(radios[0]!.closest('[role="radiogroup"]')!, { key: 'ArrowRight' })
    expect(radios[1]!.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('0.42, 0, 0.58, 1')).toBeTruthy()
    expect(screen.getByText('Custom')).toBeTruthy()
    expect(raf).toHaveBeenCalledTimes(1)

    // Clicking Reset restores the preset default curve and previews it.
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(radios[0]!.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('From Rich')).toBeTruthy()
    expect(caf).toHaveBeenCalledTimes(1)
    expect(raf).toHaveBeenCalledTimes(2)

    // Selecting another curve mid-flight cancels the in-flight frame and starts a clean one.
    fireEvent.click(screen.getByRole('radio', { name: 'ease-in' }))
    expect(caf).toHaveBeenCalledTimes(2)
    expect(raf).toHaveBeenCalledTimes(3)
    expect(screen.getByText('0.42, 0, 1, 1')).toBeTruthy()

    // Completing the preview advances mid-flight then settles without looping.
    const t0 = 1000
    act(() => queued.at(-1)!(t0))
    expect(raf).toHaveBeenCalledTimes(4)
    act(() => queued.at(-1)!(t0 + 340))
    expect(raf).toHaveBeenCalledTimes(5)
    act(() => queued.at(-1)!(t0 + 2000))
    expect(raf).toHaveBeenCalledTimes(5)

    // With animated=false, clicking curves or the stage updates state without scheduling animation frames.
    rerender(<Harness animated={false} />)
    raf.mockClear()
    fireEvent.click(screen.getByRole('radio', { name: 'ease-out' }))
    fireEvent.click(container.querySelector('[data-slot="ease-curve-stage"]')!)
    expect(screen.getByText('0, 0, 0.58, 1')).toBeTruthy()
    expect(raf).not.toHaveBeenCalled()

    unmount()
  })

  test('R3 tracks ToolbarButton and forbids solid buttons in menus; CommandPalette marks delete tone; MotionChoice folds controls (R13)', () => {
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

    const onChange = vi.fn()
    rerender(<MotionChoice value={{ enabled: false, ease: 'fluent', pace: 1, settings: DEFAULT_MOTION_SETTINGS }} onChange={onChange} />)
    expect(screen.queryByRole('button', { name: /Presets, easing and pace/ })).toBeNull()
    rerender(<MotionChoice value={{ enabled: true, ease: 'fluent', pace: 1, settings: DEFAULT_MOTION_SETTINGS }} onChange={onChange} />)
    const sharedFold = screen.getByRole('button', { name: /Presets, easing and pace/ })
    expect(sharedFold.getAttribute('aria-expanded')).toBe('false')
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

describe('tactile materiality microinteractions', () => {
  test('magnetic & expandable Button, MorphIcon/DrawerButton, fluid Count/Metric, and interruptible menu/select popups follow motion settings', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })

    // Rich-only movements play in premium and stay off in calm/quiet unless explicitly opted in.
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('spotlight', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })).toBe(false)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'calm', on: ['magnetic'] })).toBe(true)
    expect(movementPlays('magnetic', { ...DEFAULT_MOTION_SETTINGS, preset: 'quiet' })).toBe(false)

    function Harness() {
      const [drawerOpen, setDrawerOpen] = useState(false)
      const [revenue, setRevenue] = useState(1000)
      const [choice, setChoice] = useState('a')
      return (
        <div>
          <Button magnetic={8} animated>Upgrade plan</Button>
          <Button variant="outline" expandLabel="New project" animated>
            <Icon name="plus" />
          </Button>
          <DrawerButton always open={drawerOpen} onOpen={() => setDrawerOpen((v) => !v)} animated />
          <MorphIcon name="plus" active={drawerOpen} animated />
          <Metric label="Revenue" value={revenue} interpolate format={(n) => `€${Math.round(n)}`} animated={false} />
          <Count value={0} showZero />
          <button type="button" onClick={() => setRevenue(2500)}>Bump revenue</button>
          <DropdownMenu defaultOpen>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent animated>
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Select
            aria-label="Kind"
            animated
            value={choice}
            onValueChange={setChoice}
            options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]}
          />
        </div>
      )
    }

    const { container } = render(<Harness />)

    // Magnetic button tracks desktop pointer within max distance, ignores touch, and resets on leave.
    const upgrade = screen.getByRole('button', { name: 'Upgrade plan' })
    upgrade.getBoundingClientRect = () => ({ left: 100, top: 100, width: 100, height: 40, right: 200, bottom: 140, x: 100, y: 100, toJSON: () => ({}) })
    expect(upgrade.hasAttribute('data-magnetic')).toBe(true)
    fireEvent.pointerMove(upgrade, { pointerType: 'touch', clientX: 200, clientY: 120 })
    expect(upgrade.style.translate).toBe('')
    fireEvent.pointerMove(upgrade, { pointerType: 'mouse', clientX: 200, clientY: 120 })
    expect(upgrade.hasAttribute('data-magnetic-active')).toBe(true)
    expect(upgrade.style.translate).toBe('8px 0px')
    fireEvent.pointerLeave(upgrade)
    expect(upgrade.hasAttribute('data-magnetic-active')).toBe(false)
    expect(upgrade.style.translate).toBe('')

    // Expandable button exposes accessible label even when visually collapsed.
    const expandBtn = screen.getByRole('button', { name: 'New project' })
    expect(expandBtn.hasAttribute('data-expandable')).toBe(true)
    expect(expandBtn.querySelector('[data-slot="button-expand-label"]')?.textContent).toBe('New project')

    // MorphIcon inside DrawerButton and standalone toggles active state cleanly.
    const drawerBtn = screen.getByRole('button', { name: /menu/i })
    expect(drawerBtn.getAttribute('aria-expanded')).toBe('false')
    expect(drawerBtn.querySelector('[data-slot="morph-icon"]')?.hasAttribute('data-active')).toBe(false)
    fireEvent.click(drawerBtn)
    expect(drawerBtn.getAttribute('aria-expanded')).toBe('true')
    expect(drawerBtn.querySelector('[data-slot="morph-icon"]')?.hasAttribute('data-active')).toBe(true)
    expect(container.querySelector('[data-slot="morph-icon"][data-name="plus"]')?.hasAttribute('data-active')).toBe(true)

    // Formatted Metric + Count showZero render exact values immediately when motion is off.
    expect(screen.getByText('€1000')).toBeTruthy()
    expect(screen.getByText('0')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Bump revenue' }))
    expect(screen.getByText('€2500')).toBeTruthy()

    // DropdownMenuContent uses interruptible CSS surface motion (`data-surface-motion="popup"`).
    const menuContent = document.querySelector('[data-slot="dropdown-menu-content"]')
    expect(menuContent?.getAttribute('data-surface-motion')).toBe('popup')
    expect(menuContent?.getAttribute('data-anchor-side')).toBe('bottom')

    // Switching to Calm preset disables magnetic pull.
    act(() => {
      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'calm' })
    })
    expect(upgrade.hasAttribute('data-magnetic')).toBe(false)
  })
})

describe('opt-in button and micro-interaction patterns', () => {
  test('Button morph, holdText, pop, disabledReason, glass, and Switch bouncy work strictly opt-in', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })

    const events: InteractionEvent[] = []
    const morphPending = deferred<void>()
    const holdCommitted = vi.fn()
    const disabledClicked = vi.fn()
    let restart = () => {}

    function Harness() {
      useInteractionEvents((event) => events.push(event))
      const [liked, setLiked] = useState(false)
      const [running, setRunning] = useState(true)
      restart = () => setRunning(true)
      return (
        <div>
          <Button morph animated confirmText="Table booked" onAction={() => morphPending.promise}>Book table</Button>
          <Button variant="destructive" hold={300} holdText="Keep holding…" confirmText="Sent" animated onAction={holdCommitted}>Hold to send</Button>
          <Button variant="ghost" color="red" pop animated aria-pressed={liked} onClick={() => setLiked((v) => !v)}>
            <Icon name="love" filled={liked} /> Like
          </Button>
          <Button variant="outline" disabled disabledReason="Pick a time first" onClick={disabledClicked}>Book class</Button>
          <Button variant="ghost" disabled={!running} disabledReason={running ? undefined : 'Not running'} onClick={() => setRunning(false)}>Stop</Button>
          <Button variant="outline" glass="dark">Play media</Button>
          <Button glass="frosted">Pause media</Button>
          <Button variant="outline">Plain button</Button>
          <Switch bouncy size="lg" animated aria-label="Living room" />
          <Switch aria-label="Plain switch" />
        </div>
      )
    }

    render(
      <CommandsProvider palette={false}>
        <Harness />
      </CommandsProvider>,
    )

    // 1. Spinner -> check morph
    const morphBtn = screen.getByRole('button', { name: 'Book table' })
    expect(morphBtn.hasAttribute('data-morph')).toBe(true)
    fireEvent.click(morphBtn)
    expect(morphBtn.getAttribute('data-morph-state')).toBe('busy')
    await act(async () => {
      morphPending.resolve()
      await morphPending.promise
    })
    expect(morphBtn.getAttribute('data-morph-state')).toBe('done')
    expect(morphBtn.textContent).toContain('Table booked')

    // 2. Hold to fill with holdText swap and early-release cancel
    const holdBtn = screen.getByRole('button', { name: 'Hold to send' })
    fireEvent.pointerDown(holdBtn, { pointerId: 1, button: 0, clientX: 20, clientY: 20 })
    expect(holdBtn.hasAttribute('data-holding')).toBe(true)
    expect(holdBtn.textContent).toContain('Keep holding…')
    act(() => vi.advanceTimersByTime(120))
    fireEvent.pointerUp(holdBtn, { pointerId: 1 })
    expect(holdCommitted).not.toHaveBeenCalled()
    expect(holdBtn.textContent).toContain('Hold to send')

    fireEvent.pointerDown(holdBtn, { pointerId: 2, button: 0, clientX: 20, clientY: 20 })
    act(() => vi.advanceTimersByTime(320))
    expect(holdCommitted).toHaveBeenCalledTimes(1)
    expect(holdBtn.textContent).toContain('Sent')

    // 5. Heart pop triggers burst + toggle cue only on false -> true
    const likeBtn = screen.getByRole('button', { name: 'Like' })
    await act(async () => {
      fireEvent.click(likeBtn)
      await Promise.resolve()
    })
    expect(likeBtn.getAttribute('aria-pressed')).toBe('true')
    expect(likeBtn.hasAttribute('data-pop-burst')).toBe(true)
    expect(events.some((e) => e.kind === 'commit' && e.tone === 'toggle')).toBe(true)
    act(() => vi.advanceTimersByTime(500))
    expect(likeBtn.hasAttribute('data-pop-burst')).toBe(false)
    await act(async () => {
      fireEvent.click(likeBtn)
      await Promise.resolve()
    })
    expect(likeBtn.getAttribute('aria-pressed')).toBe('false')
    expect(likeBtn.hasAttribute('data-pop-burst')).toBe(false)

    // 8. Says why gray pops anchored reason + status + reject cue, never invokes onClick
    const blocked = screen.getByRole('button', { name: 'Book class' })
    fireEvent.click(blocked)
    expect(disabledClicked).not.toHaveBeenCalled()
    expect(screen.getAllByText('Pick a time first').length).toBeGreaterThanOrEqual(1)
    expect(events.some((e) => e.kind === 'reject')).toBe(true)
    // A reason that starts or stops applying keeps the keyboard focus on the button (its hint wraps it in and out).
    const stop = screen.getByRole('button', { name: 'Stop' })
    act(() => stop.focus())
    fireEvent.click(stop)
    expect(screen.getByRole('button', { name: 'Stop' }).getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stop' }))
    act(() => restart())
    expect(screen.getByRole('button', { name: 'Stop' }).hasAttribute('aria-disabled')).toBe(false)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stop' }))

    // 11. Liquid glass is opt-in only
    expect(screen.getByRole('button', { name: 'Play media' }).getAttribute('data-glass')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Pause media' }).getAttribute('data-glass')).toBe('frosted')
    expect(screen.getByRole('button', { name: 'Plain button' }).hasAttribute('data-glass')).toBe(false)

    // 10. Bouncy switch + size="lg" are opt-in and respect Calm preset
    const bouncyRoot = screen.getByRole('switch', { name: 'Living room' }).closest('[data-slot="switch"]')!
    const plainRoot = screen.getByRole('switch', { name: 'Plain switch' }).closest('[data-slot="switch"]')!
    expect(bouncyRoot.hasAttribute('data-bouncy')).toBe(true)
    expect(bouncyRoot.getAttribute('data-size')).toBe('lg')
    expect(plainRoot.hasAttribute('data-bouncy')).toBe(false)
    act(() => applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'calm' }))
    expect(bouncyRoot.hasAttribute('data-bouncy')).toBe(false)
  })

  test('SlideToConfirm, PinInput + FormField errorKey, SpeedDial, CopyButton confirmFill, and container expand work cleanly', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, preset: 'premium' })

    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    const animateSpy = vi.fn(() => ({ cancel: vi.fn(), finish: vi.fn(), finished: Promise.resolve(), onfinish: null }))
    vi.stubGlobal('Element', Element)
    const origAnimate = Element.prototype.animate
    Element.prototype.animate = animateSpy as unknown as typeof Element.prototype.animate

    try {
      const events: InteractionEvent[] = []
      const dialPicked = vi.fn()
      let allowSlide = false

      function Harness() {
        useInteractionEvents((event) => events.push(event))
        const [pinErr, setPinErr] = useState<string | undefined>(undefined)
        const [pinKey, setPinKey] = useState(0)
        const [fieldKey, setFieldKey] = useState(0)
        const [dialogOrigin, setDialogOrigin] = useState<HTMLElement | null>(null)
        const [sheetOrigin, setSheetOrigin] = useState<HTMLElement | null>(null)
        const [pages, setPages] = useState<readonly NavPage[]>([{ id: 'root', title: 'Home' }])
        const [pageOrigin, setPageOrigin] = useState<HTMLElement | null>(null)

        return (
          <div>
            <SlideToConfirm
              label="Slide to confirm"
              confirmedLabel="Ticket confirmed"
              animated
              onConfirm={() => allowSlide}
            />
            <PinInput
              label="OTP code"
              length={4}
              animated
              invalid={Boolean(pinErr)}
              error={pinErr}
              errorKey={pinKey}
              onComplete={(code) => {
                if (code === '4913') {
                  setPinErr(undefined)
                  return true
                }
                setPinErr('Wrong code')
                setPinKey((n) => n + 1)
                return false
              }}
            />
            <FormField label="Email" error="Invalid email" errorKey={fieldKey} animated>
              <Input defaultValue="bad" />
            </FormField>
            <button type="button" onClick={() => setFieldKey((n) => n + 1)}>Re-validate</button>
            <SpeedDial
              label="Quick add"
              animated
              items={[
                { id: 'write', label: 'Write', icon: 'penTool', onSelect: () => dialPicked('write') },
                { id: 'voice', label: 'Voice note', icon: 'mic', onSelect: () => dialPicked('voice') },
              ]}
            />
            <CopyButton value="POUR-7Q4K" label="Copy code" copiedLabel="Copied!" showLabel confirmFill />

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.getBoundingClientRect = () => ({ left: 20, top: 20, width: 120, height: 40, right: 140, bottom: 60, x: 20, y: 20, toJSON: () => ({}) })
                setDialogOrigin(e.currentTarget)
              }}
            >
              Open growing dialog
            </button>
            <Dialog open={dialogOrigin !== null} onOpenChange={(o) => { if (!o) setDialogOrigin(null) }} origin={dialogOrigin} title="Expanded card" animated tint="glass">
              <p>Dialog body</p>
            </Dialog>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.getBoundingClientRect = () => ({ left: 20, top: 200, width: 120, height: 40, right: 140, bottom: 240, x: 20, y: 200, toJSON: () => ({}) })
                setSheetOrigin(e.currentTarget)
              }}
            >
              Open growing sheet
            </button>
            <Sheet open={sheetOrigin !== null} onOpenChange={(o) => { if (!o) setSheetOrigin(null) }}>
              <SheetContent side="bottom" origin={sheetOrigin} animated>
                <SheetTitle>Expanded sheet</SheetTitle>
              </SheetContent>
            </Sheet>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.getBoundingClientRect = () => ({ left: 40, top: 80, width: 140, height: 48, right: 180, bottom: 128, x: 40, y: 80, toJSON: () => ({}) })
                setPageOrigin(e.currentTarget)
                setPages([{ id: 'root', title: 'Home' }, { id: 'detail', title: 'Detail' }])
              }}
            >
              Open growing page
            </button>
            <NavPages pages={pages} onBack={() => setPages([{ id: 'root', title: 'Home' }])} origin={pageOrigin} animated>
              <p>Page content</p>
            </NavPages>
          </div>
        )
      }

      render(
        <CommandsProvider palette={false}>
          <Harness />
        </CommandsProvider>,
      )

      // 3. SlideToConfirm refusal -> recoil, then commit -> confirmedLabel
      const slider = screen.getByRole('slider', { name: 'Slide to confirm' })
      const slideTrack = slider.closest('[data-slot="slide-confirm"]')!
      fireEvent.keyDown(slider, { key: 'End' })
      await flush()
      expect(events.at(-1)?.kind).toBe('reject')
      expect(slideTrack.getAttribute('data-state')).not.toBe('confirmed')

      allowSlide = true
      fireEvent.keyDown(slider, { key: 'End' })
      await flush()
      expect(slideTrack.getAttribute('data-state')).toBe('confirmed')
      expect(screen.getByText('Ticket confirmed')).toBeTruthy()
      expect(events.at(-1)?.kind).toBe('commit')

      // 4. PinInput wrong code triggers recoil + reject; FormField errorKey re-triggers recoil
      const pinInputs = screen.getAllByRole('textbox', { name: /character \d+ of 4/i })
      expect(pinInputs).toHaveLength(4)
      act(() => {
        pinInputs[0]!.focus()
        fireEvent.paste(pinInputs[0]!, { clipboardData: { getData: () => '0000' } })
      })
      await flush()
      expect(await screen.findByText('Wrong code')).toBeTruthy()
      expect(events.some((e) => e.kind === 'reject')).toBe(true)

      const formField = screen.getByLabelText('Email').closest('[data-slot="field"]')!
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Re-validate' }))
        await Promise.resolve()
      })
      expect(formField.hasAttribute('data-error-recoil')).toBe(true)

      // 9. SpeedDial opens, navigates with arrows, selects item, and closes
      const dialTrigger = screen.getByRole('button', { name: 'Quick add' })
      fireEvent.click(dialTrigger)
      expect(dialTrigger.getAttribute('aria-expanded')).toBe('true')
      const menuItems = screen.getAllByRole('menuitem')
      expect(menuItems.map((m) => m.textContent)).toEqual(['Voice note', 'Write'])
      fireEvent.click(screen.getByRole('menuitem', { name: 'Voice note' }))
      expect(dialPicked).toHaveBeenCalledWith('voice')
      expect(dialTrigger.getAttribute('aria-expanded')).toBe('false')

      // 7. CopyButton confirmFill writes clipboard, sets data-confirm-fill + data-state="copied", and swaps label
      const copyBtn = screen.getByRole('button', { name: 'Copy code' })
      expect(copyBtn.hasAttribute('data-confirm-fill')).toBe(true)
      await act(async () => {
        fireEvent.click(copyBtn)
        await Promise.resolve()
      })
      expect(writeText).toHaveBeenCalledWith('POUR-7Q4K')
      expect(copyBtn.getAttribute('data-state')).toBe('copied')
      expect(copyBtn.textContent).toContain('Copied!')

      // 6. Grows to screen (origin FLIP on Dialog, Sheet, NavPages)
      fireEvent.click(screen.getByRole('button', { name: 'Open growing dialog' }))
      await flush()
      const dialog = document.querySelector('[data-slot="dialog-content"]')
      expect(dialog?.hasAttribute('data-expand-origin')).toBe(true)
      expect(dialog?.getAttribute('data-tint-material')).toBe('glass')
      fireEvent.keyDown(document, { key: 'Escape' })
      await flush()

      fireEvent.click(screen.getByRole('button', { name: 'Open growing sheet' }))
      await flush()
      expect(document.querySelector('[data-slot="sheet-content"]')?.hasAttribute('data-expand-origin')).toBe(true)
      fireEvent.keyDown(document, { key: 'Escape' })
      await flush()

      fireEvent.click(screen.getByRole('button', { name: 'Open growing page' }))
      await flush()
      expect(document.querySelector('[data-slot="nav-pages-surface"]')?.hasAttribute('data-expand-origin')).toBe(true)
    } finally {
      Element.prototype.animate = origAnimate
    }
  })
})
