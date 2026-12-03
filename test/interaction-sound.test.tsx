// Procedural and recorded interaction feedback, semantic events, and the settings and previews that control playback.
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  DEFAULT_SOUND_VOLUME,
  INTERACTION_SOUND_CUES,
  INTERACTION_SOUNDS,
  InteractionProvider,
  InteractionSound,
  SOUND_COOLDOWN_MS,
  createInteractionBridge,
  eventToSoundCue,
  playInteractionSound,
  type InteractionSoundSamples,
} from '../src'
import { CommandsProvider, SoundChoice, useCommand, useInteractionUndo, useKeptSound } from '../src/assemblies'
import { Button, Checkbox, Switch } from '../src/primitives'
import { DemoSound } from '../showcase/demo-sound'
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
    expect(INTERACTION_SOUNDS).toEqual(expect.arrayContaining([...INTERACTION_SOUND_CUES]))
    for (const cue of INTERACTION_SOUNDS) {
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
  test('plays the recorded assignment, reuses its decoded audio, and respects a saved mute', async () => {
    const bridge = createInteractionBridge()
    const samples = {
      commit: '/confirm.wav', toggle: '/switch.wav', delete: '/delete.wav',
      reject: '/error.wav', undo: '/undo.wav', detent: '/step.wav', cue: '/signal.wav',
    } satisfies InteractionSoundSamples
    const bytes = new ArrayBuffer(16)
    const buffer = {} as AudioBuffer
    const fetchSample = vi.fn(async () => ({ ok: true, arrayBuffer: async () => bytes }))
    vi.stubGlobal('fetch', fetchSample)
    const decodeAudioData = vi.fn(async () => buffer)
    const createOscillator = vi.fn()
    const start = vi.fn()
    const source = { buffer: null, connect: vi.fn(), start }
    const gain = { gain: { value: 1 }, connect: vi.fn() }
    const audio = {
      state: 'running',
      createOscillator,
      decodeAudioData,
      createBufferSource: () => source,
      createGain: () => gain,
    } as unknown as AudioContext
    render(
      <InteractionProvider bridge={bridge}>
        <InteractionSound enabled samples={samples} volume={0.25}
          sounds={{ commit: 'felt-click', reject: null }} createContext={() => audio} />
      </InteractionProvider>,
    )
    bridge.emit({ kind: 'reject', source: 'pointer', tone: 'reject', ts: 1_000 })
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit', ts: 2_000 })
    await settle()
    expect(fetchSample).toHaveBeenCalledExactlyOnceWith(samples.toggle)
    expect(decodeAudioData).toHaveBeenCalledExactlyOnceWith(bytes)
    expect(source.buffer).toBe(buffer)
    expect(gain.gain.value).toBe(0.25)
    expect(start).toHaveBeenCalledTimes(1)

    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'toggle', ts: 3_000 })
    expect(start).toHaveBeenCalledTimes(2)
    expect(fetchSample).toHaveBeenCalledTimes(1)
    expect(createOscillator).not.toHaveBeenCalled()
  })

  test('voices native toggles, applies a replacement sound and stays silent for a muted event', async () => {
    const bridge = createInteractionBridge()
    const audio = fakeAudioContext()
    const factory = vi.fn(() => audio.ctx)
    render(
      <InteractionProvider bridge={bridge}>
        <InteractionSound enabled sounds={{ toggle: 'felt-click', reject: null }} createContext={factory} />
        <Switch aria-label="Show details" />
        <Checkbox label="Select row" />
      </InteractionProvider>,
    )
    bridge.emit({ kind: 'reject', source: 'pointer', tone: 'reject' })
    expect(factory).not.toHaveBeenCalled()

    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    fireEvent.click(screen.getByRole('switch', { name: 'Show details' }), { detail: 1 })
    await settle()
    expect(bridge.trace().at(-1)).toMatchObject({ kind: 'commit', tone: 'toggle', source: 'pointer' })
    expect(audio.oscillators).toHaveLength(1)
    expect(audio.oscillators[0]?.type).toBe('triangle')

    vi.advanceTimersByTime(SOUND_COOLDOWN_MS + 1)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row' }), { detail: 0 })
    await settle()
    expect(bridge.trace().at(-1)).toMatchObject({ kind: 'commit', tone: 'toggle', source: 'keyboard' })
    expect(audio.oscillators).toHaveLength(2)
    expect(audio.oscillators[1]?.type).toBe('triangle')
  })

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

test('keeps sound preferences and ignores unknown saved sound names', () => {
  const key = 'interaction-sound-test'
  try {
    window.localStorage.setItem(key, JSON.stringify({ enabled: true, volume: 5, sounds: { undo: 'unknown', reject: null } }))

    function SoundPreferences() {
      const [sound, change] = useKeptSound(key)
      return (
        <button type="button" onClick={() => change({ volume: 0.3, sounds: { ...sound.sounds, toggle: 'felt-click' } })}>
          {JSON.stringify(sound)}
        </button>
      )
    }

    const view = render(<SoundPreferences />)
    expect(screen.getByRole('button').textContent).toBe('{"enabled":true,"volume":1,"sounds":{"reject":null}}')
    fireEvent.click(screen.getByRole('button'))
    view.unmount()

    render(<SoundPreferences />)
    expect(screen.getByRole('button').textContent).toBe('{"enabled":true,"volume":0.3,"sounds":{"toggle":"felt-click","reject":null}}')
  } finally {
    window.localStorage.removeItem(key)
  }
})

test('auditions a demo assignment and listens only to its own live controls', async () => {
  const key = 'sigrid.showcase.sound.test-switch'
  const otherKey = 'sigrid.showcase.sound.test-other'
  const audio = fakeAudioContext()
  vi.stubGlobal('AudioContext', function () { return audio.ctx })
  try {
    const view = render(
      <CommandsProvider>
        <Switch aria-label="Outside demo" />
        <DemoSound key="test-switch" id="test-switch"><Switch aria-label="Demo switch" /></DemoSound>
      </CommandsProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /sound settings/i }))
    await settle()
    fireEvent.click(screen.getByRole('button', { name: 'Sounds by event' }))
    await settle()
    const assignment = screen.getByRole('combobox', { name: 'Switch or checkbox changed' })
    assignment.focus()
    fireEvent.keyDown(assignment, { key: 'ArrowDown' })
    const option = await screen.findByRole('option', { name: 'Felt · Click' })
    fireEvent.pointerDown(option, { pointerType: 'mouse', button: 0 })
    fireEvent.click(option, { detail: 1 })
    await settle()
    expect(JSON.parse(window.localStorage.getItem(key)!).sounds).toEqual({ toggle: 'felt-click' })
    fireEvent.click(screen.getByRole('button', { name: 'Listen to switch or checkbox changed' }))
    await settle()
    expect(audio.oscillators.map(({ type }) => type)).toEqual(['triangle'])
    expect(screen.getByText('No sound event received from this demo yet.')).toBeDefined()

    fireEvent.click(screen.getByRole('switch', { name: 'Interaction sounds' }))
    await settle()
    const afterEnable = audio.oscillators.length
    fireEvent.click(screen.getByRole('switch', { name: 'Outside demo' }))
    await settle()
    expect(audio.oscillators).toHaveLength(afterEnable)

    fireEvent.click(screen.getByRole('switch', { name: 'Demo switch' }))
    await settle()
    expect(audio.oscillators).toHaveLength(afterEnable + 1)
    expect(screen.getByText('Last demo event: Switch or checkbox changed')).toBeDefined()

    view.rerender(<DemoSound key="test-other" id="test-other"><Switch aria-label="Other demo" /></DemoSound>)
    fireEvent.click(screen.getByRole('button', { name: /sound settings/i }))
    await settle()
    expect((screen.getByRole('switch', { name: 'Interaction sounds' }) as HTMLInputElement).checked).toBe(false)
  } finally {
    window.localStorage.removeItem(key)
    window.localStorage.removeItem(otherKey)
    await audio.close()
  }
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
