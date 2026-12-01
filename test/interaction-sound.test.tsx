// Procedural Web Audio interaction feedback (`InteractionSound`, `useInteractionSound`, `playInteractionSound`,
// `eventToSoundCue`) and the `SoundChoice` toggle in `LookSettings`. Zero audio files: every cue is synthesized via
// Web Audio oscillators/gains, opt-in by default, silent in background tabs or under reduced motion, and SSR-safe.
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  DEFAULT_SOUND_VOLUME,
  INTERACTION_SOUND_CUES,
  InteractionProvider,
  InteractionSound,
  SOUND_COOLDOWN_MS,
  createInteractionBridge,
  eventToSoundCue,
  playInteractionSound,
} from '../src'
import { CommandsProvider, SoundChoice, useCommand, useInteractionUndo } from '../src/assemblies'
import { Button } from '../src/primitives'
import { settle } from './helpers'

type RecordedOsc = {
  type: OscillatorType
  freqStart: number[]
  freqRamp: number[]
  gainStart: number[]
  gainLinear: number[]
  gainExp: number[]
  startedAt: number[]
  stoppedAt: number[]
}

function fakeAudioContext(initialState: AudioContextState = 'running') {
  const oscillators: RecordedOsc[] = []
  let state: AudioContextState = initialState
  const resume = vi.fn(async () => {
    state = 'running'
  })
  const close = vi.fn(async () => {
    state = 'closed'
  })
  const destination = {} as AudioDestinationNode

  const ctx = {
    get state() {
      return state
    },
    currentTime: 1.5,
    destination,
    resume,
    close,
    createOscillator() {
      const rec: RecordedOsc = {
        type: 'sine',
        freqStart: [],
        freqRamp: [],
        gainStart: [],
        gainLinear: [],
        gainExp: [],
        startedAt: [],
        stoppedAt: [],
      }
      oscillators.push(rec)
      return {
        get type() {
          return rec.type
        },
        set type(value: OscillatorType) {
          rec.type = value
        },
        frequency: {
          setValueAtTime: (value: number) => rec.freqStart.push(value),
          exponentialRampToValueAtTime: (value: number) => rec.freqRamp.push(value),
        },
        connect: vi.fn(),
        start: (when?: number) => rec.startedAt.push(when ?? 0),
        stop: (when?: number) => rec.stoppedAt.push(when ?? 0),
      }
    },
    createGain() {
      const rec = oscillators[oscillators.length - 1]!
      return {
        gain: {
          setValueAtTime: (value: number) => rec.gainStart.push(value),
          linearRampToValueAtTime: (value: number) => rec.gainLinear.push(value),
          exponentialRampToValueAtTime: (value: number) => rec.gainExp.push(value),
        },
        connect: vi.fn(),
      }
    },
  } as unknown as AudioContext

  return { ctx, oscillators, resume, close }
}

function stubReducedMotion(reduced: boolean) {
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

function stubVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: state,
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  stubVisibility('visible')
})

describe('eventToSoundCue and playInteractionSound', () => {
  test('maps every semantic interaction event to its distinct sound cue and keeps start silent', () => {
    expect(eventToSoundCue({ kind: 'start', tone: 'commit' })).toBeNull()
    expect(eventToSoundCue({ kind: 'commit', tone: 'commit' })).toBe('commit')
    expect(eventToSoundCue({ kind: 'commit', tone: 'toggle' })).toBe('toggle')
    expect(eventToSoundCue({ kind: 'commit', tone: 'delete' })).toBe('delete')
    expect(eventToSoundCue({ kind: 'reject', tone: 'reject' })).toBe('reject')
    expect(eventToSoundCue({ kind: 'undo', tone: 'commit' })).toBe('undo')
    expect(eventToSoundCue({ kind: 'detent', tone: 'detent' })).toBe('detent')
    expect(eventToSoundCue({ kind: 'cue', tone: 'commit' })).toBe('cue')
  })

  test('synthesizes click-free positive-gain Web Audio envelopes for every cue and resumes suspended contexts', () => {
    for (const cue of INTERACTION_SOUND_CUES) {
      const audio = fakeAudioContext('suspended')
      const played = playInteractionSound(cue, { createContext: () => audio.ctx })
      expect(played, cue).toBe(true)
      expect(audio.resume).toHaveBeenCalledTimes(1)
      expect(audio.oscillators.length, cue).toBeGreaterThanOrEqual(1)
      for (const osc of audio.oscillators) {
        expect(osc.freqStart.length).toBe(1)
        expect(osc.gainStart[0]).toBeGreaterThan(0)
        expect(osc.gainLinear[0]).toBeGreaterThan(0)
        expect(osc.gainLinear[0]).toBeLessThanOrEqual(DEFAULT_SOUND_VOLUME)
        expect(osc.gainExp[0]).toBeGreaterThan(0)
        expect(osc.stoppedAt[0]).toBeGreaterThan(osc.startedAt[0]!)
      }
    }
  })

  test('stays silent without allocating an AudioContext when volume is 0, tab is hidden, or reduced motion is active', () => {
    const factory = vi.fn(() => fakeAudioContext().ctx)

    // Volume 0 never touches AudioContext.
    expect(playInteractionSound('commit', { volume: 0, createContext: factory })).toBe(false)
    expect(factory).not.toHaveBeenCalled()

    // Background tab stays silent.
    stubVisibility('hidden')
    expect(playInteractionSound('commit', { createContext: factory })).toBe(false)
    expect(factory).not.toHaveBeenCalled()
    stubVisibility('visible')

    // Reduced motion silences by default, but explicit respectReducedMotion: false still plays.
    stubReducedMotion(true)
    expect(playInteractionSound('commit', { createContext: factory })).toBe(false)
    expect(factory).not.toHaveBeenCalled()

    expect(playInteractionSound('commit', { respectReducedMotion: false, createContext: factory })).toBe(true)
    expect(factory).toHaveBeenCalledTimes(1)
  })

  test('degrades cleanly when AudioContext is unavailable or throws', () => {
    expect(playInteractionSound('commit', { createContext: () => null })).toBe(false)
    expect(
      playInteractionSound('reject', {
        createContext: () =>
          ({
            state: 'running',
            currentTime: 0,
            createOscillator: () => {
              throw new Error('blocked')
            },
          }) as unknown as AudioContext,
      }),
    ).toBe(false)
  })
})

describe('InteractionSound bridge listener', () => {
  test('is opt-in by default, lazily creates AudioContext on enabled events, rate-limits bursts and closes on unmount', () => {
    const bridge = createInteractionBridge()
    const audio = fakeAudioContext()
    const factory = vi.fn(() => audio.ctx)

    // Off by default: emitting events never creates an AudioContext.
    const offView = render(
      <InteractionProvider bridge={bridge}>
        <InteractionSound createContext={factory} />
      </InteractionProvider>,
    )
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit', ts: 1000 })
    expect(factory).not.toHaveBeenCalled()
    offView.unmount()

    // Enabled: silent on start, plays commit, rate-limits rapid burst within SOUND_COOLDOWN_MS, plays after cooldown.
    const onView = render(
      <InteractionProvider bridge={bridge}>
        <InteractionSound enabled createContext={factory} />
      </InteractionProvider>,
    )
    bridge.emit({ kind: 'start', source: 'pointer', tone: 'commit', ts: 2000 })
    expect(factory).not.toHaveBeenCalled()

    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit', ts: 2010 })
    expect(factory).toHaveBeenCalledTimes(1)
    const afterCommit = audio.oscillators.length
    expect(afterCommit).toBe(2)

    // Burst within cooldown is coalesced.
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 2010 + SOUND_COOLDOWN_MS - 5 })
    expect(audio.oscillators.length).toBe(afterCommit)

    // Past cooldown, detent plays one short tick and reuses the cached AudioContext.
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 2010 + SOUND_COOLDOWN_MS + 2 })
    expect(factory).toHaveBeenCalledTimes(1)
    expect(audio.oscillators.length).toBe(afterCommit + 1)

    onView.unmount()
    expect(audio.close).toHaveBeenCalledTimes(1)
  })

  test('voices commands, destructive actions, rejections and Z undo end-to-end and supports kinds allowlist', () => {
    const audio = fakeAudioContext()

    function SoundApp({ kinds }: { kinds?: readonly ('commit' | 'reject' | 'undo')[] }) {
      useInteractionUndo()
      useCommand({
        id: 'item.delete',
        label: 'Delete item',
        tone: 'delete',
        undo: { label: 'Deleted item', run: () => {} },
        run: () => {},
      })
      return (
        <>
          <InteractionSound enabled kinds={kinds} createContext={() => audio.ctx} />
          <Button command="item.delete" />
        </>
      )
    }

    // With kinds=['reject'], a delete commit stays silent.
    const filtered = render(
      <CommandsProvider palette={false}>
        <SoundApp kinds={['reject']} />
      </CommandsProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Delete item' }))
    expect(audio.oscillators.length).toBe(0)
    filtered.unmount()

    // Without filter, delete commit voices 1 descending sine and Z undo voices 2 descending sines.
    const fullAudio = fakeAudioContext()
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    render(
      <CommandsProvider palette={false}>
        <InteractionSound enabled createContext={() => fullAudio.ctx} />
        <UndoCommandButtons />
      </CommandsProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }))
    expect(fullAudio.oscillators.length).toBe(2)

    vi.advanceTimersByTime(100)
    fireEvent.keyDown(document.body, { key: 'z' })
    expect(fullAudio.oscillators.length).toBe(4)
    vi.useRealTimers()
  })
})

function UndoCommandButtons() {
  useInteractionUndo()
  useCommand({
    id: 'note.archive',
    label: 'Archive',
    undo: { label: 'Archived', run: () => {} },
    run: () => {},
  })
  return <Button command="note.archive" />
}

describe('SoundChoice in LookSettings', () => {
  test('renders an accessible switch, plays a toggle preview when turned on, stays silent when turned off or preview=false', async () => {
    const audio = fakeAudioContext()
    const FakeAudioCtor = vi.fn(function () {
      return audio.ctx
    })
    vi.stubGlobal('AudioContext', FakeAudioCtor)

    function SettingsHost({ preview = true }: { preview?: boolean }) {
      const [enabled, setEnabled] = useState(false)
      return (
        <SoundChoice
          enabled={enabled}
          onEnabled={setEnabled}
          preview={preview}
          text={{ label: 'Interaction sounds', hint: 'Subtle procedural clicks for actions and undo' }}
        />
      )
    }

    const view = render(<SettingsHost />)
    const toggle = screen.getByRole('switch', { name: 'Interaction sounds' }) as HTMLInputElement
    expect(screen.getByText('Subtle procedural clicks for actions and undo')).not.toBeNull()
    expect(toggle.checked).toBe(false)

    // Turning ON plays one preview toggle cue.
    fireEvent.click(toggle)
    await settle(120)
    expect(toggle.checked).toBe(true)
    expect(audio.oscillators.length).toBe(1)

    // Turning OFF stays silent.
    fireEvent.click(toggle)
    await settle(120)
    expect(toggle.checked).toBe(false)
    expect(audio.oscillators.length).toBe(1)
    view.unmount()

    // With preview={false}, turning ON plays nothing.
    const quiet = render(<SettingsHost preview={false} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Interaction sounds' }))
    await settle(120)
    expect(audio.oscillators.length).toBe(1)
    quiet.unmount()

    // Close the stubbed default context so module-level singleton cache resets for other tests.
    await audio.close()
  })
})
