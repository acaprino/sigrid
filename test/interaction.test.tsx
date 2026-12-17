// Core InteractionBridge, CommandsProvider, async useInteractionUndo, R3 runtime conflict tracker, pure CommandPalette
// fuzzy matching (`fuzzyMatch` / `filterCommands`) and `movementPlays` preset gating contracts.
// Interactive UI coverage for CommandPalette, Button, MotionChoice and overlays lives in `test/browser/components/*.spec.ts`
// and `test/browser/systems/motion-system.spec.ts`.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_MOTION_SETTINGS, MotionProvider, applyMotionSettings, movementPlays, preloadMotion, useInteractionBridge, useInteractionEvents, type InteractionEvent } from '../src'
import { Chat, CommandsProvider, filterCommands, fuzzyMatch, useCommand, useInteractionUndo, type ChatMessage, type Command, type UndoEntry } from '../src/assemblies'
import { Inquiry, PermissionRequest, Suggestions } from '../src/components'
import { DEMOS } from '../showcase/catalog'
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

    // Hyphenated multi-word queries match space-separated keywords and vice versa.
    const hilCommands: Command[] = [
      { id: 'inquiry', label: 'Inquiry', keywords: 'human in the loop agent question' },
    ]
    expect(filterCommands(hilCommands, 'human-in-the-loop').map((c) => c.id)).toEqual(['inquiry'])

    // Showcase catalog chapter filter and Ctrl+K palette surface both `chat` and `inquiry` for human-in-the-loop queries.
    const showcaseCommands: Command[] = DEMOS.map((demo) => ({
      id: demo.id,
      label: demo.title,
      group: demo.view,
      keywords: `${demo.id} ${demo.group} ${demo.description} ${demo.keywords ?? ''}`,
    }))
    for (const query of ['human in the loop', 'human-in-the-loop', 'chat human in the loop', 'chat human']) {
      const paletteIds = filterCommands(showcaseCommands, query).map((c) => c.id)
      expect(paletteIds, `Ctrl+K query "${query}"`).toContain('chat')
      expect(paletteIds, `Ctrl+K query "${query}"`).toContain('inquiry')
    }
    for (const needle of ['human in the loop', 'human-in-the-loop']) {
      const chapterMatch = (id: string) => {
        const item = DEMOS.find((d) => d.id === id)!
        return `${item.title} ${item.description} ${item.id} ${item.keywords ?? ''}`.toLowerCase().includes(needle)
      }
      expect(chapterMatch('chat'), `Assemblies filter "${needle}"`).toBe(true)
      expect(chapterMatch('inquiry'), `Components filter "${needle}"`).toBe(true)
    }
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

  test('Chat, Inquiry, PermissionRequest and Suggestions stay still on first paint and drive post-mount arrivals via Motion Primitives', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    await preloadMotion()

    const animatedSlots: string[] = []
    const prevAnimate = HTMLElement.prototype.animate
    HTMLElement.prototype.animate = function (this: HTMLElement) {
      animatedSlots.push(this.getAttribute('data-slot') ?? this.tagName.toLowerCase())
      return {
        playState: 'running',
        finished: Promise.resolve(),
        cancel: vi.fn(),
        finish: vi.fn(),
        pause: vi.fn(),
        play: vi.fn(),
        commitStyles: vi.fn(),
        effect: { getComputedTiming: () => ({ duration: 140 }), updateTiming: vi.fn() },
        onfinish: null,
      } as unknown as Animation
    }
    try {

    const seed: ChatMessage[] = [
      { id: 'u0', from: 'user', text: 'Check invoices' },
      { id: 'a0', from: 'assistant', text: 'Two invoices are overdue.' },
    ]
    const initialSuggestions = [
      { id: 's1', label: 'Draft reminder' },
      { id: 's2', label: 'Plan safeguards' },
    ]

    const { container, rerender } = render(
      <MotionProvider animated>
        <Chat messages={seed} suggestions={initialSuggestions} onSend={() => {}} />
        <Inquiry question="Audience?" animated={false} onSubmit={() => {}} />
        <PermissionRequest title="Send email?" onAllow={() => {}} onDeny={() => {}} />
      </MotionProvider>,
    )

    // Local animated={false} overrides MotionProvider animated={true}, while inherited components carry data-animated.
    expect(container.querySelector('[data-slot="chat"]')?.hasAttribute('data-animated')).toBe(true)
    expect(container.querySelector('[data-slot="conversation"]')?.hasAttribute('data-animated')).toBe(true)
    expect(container.querySelector('[data-slot="suggestions"]')?.hasAttribute('data-animated')).toBe(true)
    expect(container.querySelector('[data-slot="permission-request"]')?.hasAttribute('data-animated')).toBe(true)
    expect(container.querySelector('[data-slot="inquiry"]')?.hasAttribute('data-animated')).toBe(false)
    // First paint stays 100% still (INV-002).
    expect(animatedSlots).toEqual([])

    // Appending a new assistant turn animates the new message turn (`row-enter`).
    const withTurn: ChatMessage[] = [
      ...seed,
      {
        id: 'a1',
        from: 'assistant',
        text: '',
        thoughtSteps: [{ id: 't1', label: 'Inspecting ledger', status: 'running' }],
      },
    ]
    rerender(
      <MotionProvider animated>
        <Chat messages={withTurn} busy onSend={() => {}} />
      </MotionProvider>,
    )
    expect(animatedSlots).toContain('message')
    animatedSlots.length = 0

    // Mid-turn tool call + human-in-the-loop Inquiry arrival animate as blocks inside the message.
    const withInquiry: ChatMessage[] = [
      ...seed,
      {
        id: 'a1',
        from: 'assistant',
        text: '',
        thoughtSteps: [{ id: 't1', label: 'Inspecting ledger', status: 'done' }],
        tools: [{ id: 'tool1', name: 'lookup_ledger', status: 'success', summary: '2 rows' }],
        inquiries: [{ id: 'inq1', question: 'Tone?' }],
      },
    ]
    rerender(
      <MotionProvider animated>
        <Chat messages={withInquiry} busy onAnswerInquiry={() => {}} onSend={() => {}} />
      </MotionProvider>,
    )
    expect(animatedSlots).toContain('tool-call')
    expect(animatedSlots).toContain('inquiry')
    animatedSlots.length = 0

    // Settling the Inquiry morphs its stage (`inquiry-decided` + `inquiry-mark` stamp) and streams Markdown blocks + actions + Suggestions.
    const settledP1: ChatMessage[] = [
      ...seed,
      {
        id: 'a1',
        from: 'assistant',
        text: 'First paragraph.',
        thoughtSteps: [{ id: 't1', label: 'Inspecting ledger', status: 'done' }],
        tools: [{ id: 'tool1', name: 'lookup_ledger', status: 'success', summary: '2 rows' }],
        inquiries: [{ id: 'inq1', question: 'Tone?', decision: { answered: true, text: 'Direct' } }],
      },
    ]
    rerender(
      <MotionProvider animated>
        <Chat messages={settledP1} busy onAnswerInquiry={() => {}} onSend={() => {}} />
      </MotionProvider>,
    )
    expect(animatedSlots).toContain('inquiry-decided')
    expect(animatedSlots).toContain('markdown')
    animatedSlots.length = 0

    // Appending a second Markdown block while streaming animates the newly arrived `<p>` block, and finishing reveals actions + staggered Suggestions chips.
    const settledDone: ChatMessage[] = [
      ...seed,
      {
        ...settledP1[2]!,
        text: 'First paragraph.\n\nSecond streamed paragraph.',
        time: '10:45',
      },
    ]
    rerender(
      <MotionProvider animated>
        <Chat messages={settledDone} suggestions={initialSuggestions} onSend={() => {}} />
      </MotionProvider>,
    )
    expect(animatedSlots).toContain('p')
    expect(animatedSlots).toContain('message-actions')
    expect(animatedSlots).toContain('button')
    } finally {
      HTMLElement.prototype.animate = prevAnimate
    }
  })
})
