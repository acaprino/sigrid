// Interaction sound: cue mapping, burst rate-limiting, audio-context ownership and state, procedural synthesis across
// all 7 packs, the kept preferences and the settings previews.
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { INTERACTION_SOUNDS, INTERACTION_SOUND_CUES, INTERACTION_SOUND_PACKS, INTERACTION_SOUND_PACK_IDS, THEME_PRESET_IDS, createInteractionBridge, eventToSoundCue, InteractionProvider, InteractionSound, playInteractionSound, themePresetById, themeSounds } from '../src'
import { DEFAULT_SOUND_SETTINGS_TEXT, SoundSettings, useKeptSound } from '../src/assemblies'

function param() {
  return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
}

class FakeContext {
  state: AudioContextState = 'running'
  currentTime = 0
  destination = {}
  oscillators = 0
  sources = 0
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  close = vi.fn(async () => {
    this.state = 'closed'
  })
  decodeAudioData = vi.fn(async () => ({}))
  createOscillator() {
    this.oscillators += 1
    return { type: 'sine', frequency: param(), connect() {}, start() {}, stop() {} }
  }
  createGain() {
    return { gain: param(), connect() {}, disconnect() {} }
  }
  createBufferSource() {
    this.sources += 1
    return { buffer: null, onended: null, connect() {}, disconnect() {}, start() {}, stop() {} }
  }
}

class FullAudioContext extends FakeContext {
  sampleRate = 44100
  filters = 0
  buffers = 0
  maxFilterHz = 0
  lastBuffer: Float32Array | null = null
  createBiquadFilter() {
    this.filters += 1
    const record = (v: number) => {
      if (v > this.maxFilterHz) this.maxFilterHz = v
    }
    const freq = {
      value: 0,
      setValueAtTime: (v: number) => record(v),
      linearRampToValueAtTime: (v: number) => record(v),
      exponentialRampToValueAtTime: (v: number) => record(v),
    }
    return { type: 'lowpass', frequency: freq, Q: param(), connect() {}, disconnect() {} }
  }
  createBuffer(_channels: number, length: number) {
    this.buffers += 1
    const data = new Float32Array(length)
    this.lastBuffer = data
    return { getChannelData: () => data }
  }
}

function fakeContext() {
  const context = new FakeContext()
  return { context, factory: () => context as unknown as AudioContext }
}

const settle = () => act(async () => {
  for (let turn = 0; turn < 8; turn += 1) await Promise.resolve()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('eventToSoundCue', () => {
  test('maps event kind and tone to a cue and keeps start silent', () => {
    expect(eventToSoundCue({ kind: 'start', tone: 'commit' })).toBeNull()
    expect(eventToSoundCue({ kind: 'commit', tone: 'commit' })).toBe('commit')
    expect(eventToSoundCue({ kind: 'commit', tone: 'toggle' })).toBe('toggle')
    expect(eventToSoundCue({ kind: 'commit', tone: 'delete' })).toBe('delete')
    expect(eventToSoundCue({ kind: 'commit', tone: 'reject' })).toBe('reject')
    expect(eventToSoundCue({ kind: 'undo', tone: 'commit' })).toBe('undo')
    expect(eventToSoundCue({ kind: 'detent', tone: 'detent' })).toBe('detent')
    expect(eventToSoundCue({ kind: 'cue', tone: 'commit' })).toBe('cue')
  })
})

describe('InteractionSound', () => {
  function mount(props: Parameters<typeof InteractionSound>[0]) {
    const bridge = createInteractionBridge()
    const view = render(<InteractionProvider bridge={bridge}><InteractionSound {...props} /></InteractionProvider>)
    const rerender = (next: Parameters<typeof InteractionSound>[0]) =>
      view.rerender(<InteractionProvider bridge={bridge}><InteractionSound {...next} /></InteractionProvider>)
    return { bridge, rerender, unmount: view.unmount }
  }

  test('stays silent until enabled', () => {
    const { context, factory } = fakeContext()
    const { bridge } = mount({ createContext: factory })
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit' })
    expect(context.oscillators).toBe(0)
  })

  test('drops a burst, yet voices the outcome that follows a detent', () => {
    const { context, factory } = fakeContext()
    const { bridge } = mount({ enabled: true, createContext: factory })
    // A held button completes: the detent and its outcome share one timestamp.
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 1000 })
    expect(context.oscillators).toBe(1)
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'delete', ts: 1000 })
    expect(context.oscillators).toBe(2)
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit', ts: 1010 })
    expect(context.oscillators).toBe(2)
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 2000 })
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 2010 })
    expect(context.oscillators).toBe(3)
    bridge.emit({ kind: 'detent', source: 'pointer', tone: 'detent', ts: 2040 })
    expect(context.oscillators).toBe(4)
  })

  test('a null assignment mutes its event', () => {
    const { context, factory } = fakeContext()
    const { bridge } = mount({ enabled: true, createContext: factory, sounds: { toggle: null } })
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'toggle' })
    expect(context.oscillators).toBe(0)

    // A pack chooses per-ambient defaults for cues without an explicit override, while null still mutes.
    const packed = fakeContext()
    const warm = mount({ enabled: true, pack: 'warm', createContext: packed.factory, sounds: { toggle: null } })
    warm.bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit' })
    expect(packed.context.oscillators).toBe(3) // warm-commit has 3 tonal partials (vs 2 on corporate commit)
    warm.bridge.emit({ kind: 'commit', source: 'pointer', tone: 'toggle' })
    expect(packed.context.oscillators).toBe(3)
  })

  test('never closes a context the app supplied', () => {
    const { context, factory } = fakeContext()
    const { bridge, unmount } = mount({ enabled: true, createContext: factory })
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit' })
    unmount()
    expect(context.close).not.toHaveBeenCalled()
    expect(context.state).toBe('running')
  })
})

describe('playInteractionSound', () => {
  test('waits for a suspended context to run before scheduling the sound', async () => {
    const { context, factory } = fakeContext()
    context.state = 'suspended'
    let resumed!: () => void
    context.resume.mockImplementation(() => new Promise<void>((resolve) => { resumed = resolve }))
    expect(playInteractionSound('commit', { createContext: factory })).toBe(true)
    expect(context.oscillators).toBe(0)
    context.state = 'running'
    resumed()
    await settle()
    expect(context.oscillators).toBe(2)

    // Full Web Audio contexts sculpt tonal partials with biquad filters, cache masterFilter + noise buffer, and clamp samples/Nyquist.
    const full = new FullAudioContext()
    const fullFactory = () => full as unknown as AudioContext
    expect(playInteractionSound('telemetry-lock', { createContext: fullFactory })).toBe(true)
    expect(full.oscillators).toBe(2)
    expect(full.filters).toBe(4) // 1 cached master + 2 tone + 1 noise
    expect(full.buffers).toBe(1)
    expect(full.sources).toBe(1)
    expect(Math.max(...Array.from(full.lastBuffer!, Math.abs))).toBeLessThanOrEqual(1)
    expect(playInteractionSound('toggle', { createContext: fullFactory })).toBe(true)
    expect(full.filters).toBe(6) // master filter reused (only +1 tone +1 noise)
    expect(full.buffers).toBe(1)
    expect(full.sources).toBe(2)

    // Low sample-rate devices (e.g. 8 kHz Bluetooth HFP) clamp filter frequencies below Nyquist.
    const narrow = new FullAudioContext()
    narrow.sampleRate = 8000
    expect(playInteractionSound('telemetry-notch', { createContext: () => narrow as unknown as AudioContext })).toBe(true)
    expect(narrow.maxFilterHz).toBeLessThanOrEqual(8000 * 0.45)

    // Every built-in theme pairs with a valid 7-cue sound pack, and every built-in sound synthesizes safely below Nyquist.
    for (const themeId of THEME_PRESET_IDS) {
      const pack = themePresetById(themeId).soundPack
      expect(pack).not.toBeNull()
      expect(INTERACTION_SOUND_PACK_IDS).toContain(pack)
      const map = themeSounds(themeId)!
      for (const cue of INTERACTION_SOUND_CUES) expect(INTERACTION_SOUNDS).toContain(map[cue])
    }
    for (const packId of INTERACTION_SOUND_PACK_IDS) {
      const map = INTERACTION_SOUND_PACKS[packId]
      for (const cue of INTERACTION_SOUND_CUES) expect(INTERACTION_SOUNDS).toContain(map[cue])
    }
    for (const sound of INTERACTION_SOUNDS) {
      expect(playInteractionSound(sound, { createContext: () => narrow as unknown as AudioContext })).toBe(true)
    }
    expect(narrow.maxFilterHz).toBeLessThanOrEqual(8000 * 0.45)

    // Synchronous synthesis errors and rejected resume notify onPlaybackError and return false when running.
    const broken = new FakeContext()
    broken.createOscillator = () => { throw new Error('audio failed') }
    const onError = vi.fn()
    expect(playInteractionSound('commit', { createContext: () => broken as unknown as AudioContext, onPlaybackError: onError })).toBe(false)
    expect(onError).toHaveBeenCalledTimes(1)

    const blocked = new FakeContext()
    blocked.state = 'suspended'
    blocked.resume.mockRejectedValueOnce(new Error('autoplay blocked'))
    expect(playInteractionSound('commit', { createContext: () => blocked as unknown as AudioContext, onPlaybackError: onError })).toBe(true)
    await settle()
    expect(onError).toHaveBeenCalledTimes(2)
  })

  test('does not play procedural sound if InteractionSound is disabled or switches pack while AudioContext resumes', async () => {
    const { context, factory } = fakeContext()
    context.state = 'suspended'
    let resumed!: () => void
    context.resume.mockImplementation(() => new Promise<void>((resolve) => { resumed = resolve }))
    const bridge = createInteractionBridge()
    const view = render(<InteractionProvider bridge={bridge}><InteractionSound enabled pack="mechanical" createContext={factory} /></InteractionProvider>)
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit' })
    view.rerender(<InteractionProvider bridge={bridge}><InteractionSound enabled={false} pack="mechanical" createContext={factory} /></InteractionProvider>)
    context.state = 'running'
    resumed()
    await settle()
    expect(context.oscillators).toBe(0)

    const switched = fakeContext()
    switched.context.state = 'suspended'
    let resumedSwitched!: () => void
    switched.context.resume.mockImplementation(() => new Promise<void>((resolve) => { resumedSwitched = resolve }))
    const switchView = render(<InteractionProvider bridge={bridge}><InteractionSound enabled pack="mechanical" createContext={switched.factory} /></InteractionProvider>)
    bridge.emit({ kind: 'commit', source: 'pointer', tone: 'commit', ts: 5000 })
    switchView.rerender(<InteractionProvider bridge={bridge}><InteractionSound enabled pack="warm" createContext={switched.factory} /></InteractionProvider>)
    switched.context.state = 'running'
    resumedSwitched()
    await settle()
    expect(switched.context.oscillators).toBe(0)
  })

  test('sounds requested on a blocked context do not pile up for its later resume', async () => {
    const { context, factory } = fakeContext()
    context.state = 'suspended'
    const waiting: (() => void)[] = []
    context.resume.mockImplementation(() => new Promise<void>((resolve) => { waiting.push(resolve) }))
    const now = vi.spyOn(Date, 'now').mockReturnValue(10_000)
    for (let request = 0; request < 5; request += 1) playInteractionSound('cue', { createContext: factory })
    now.mockReturnValue(15_000)
    context.state = 'running'
    for (const resume of waiting) resume()
    await settle()
    expect(context.oscillators).toBe(0)
  })

  test('returns false on a closed context or at zero volume', () => {
    const { context, factory } = fakeContext()
    expect(playInteractionSound('commit', { createContext: factory, volume: 0 })).toBe(false)
    context.state = 'closed'
    expect(playInteractionSound('commit', { createContext: factory })).toBe(false)
    expect(context.oscillators).toBe(0)
  })
})

describe('useKeptSound', () => {
  test('starts disabled and repairs a damaged saved value', () => {
    expect(renderHook(() => useKeptSound('sound.empty')).result.current[0]).toEqual({ enabled: false, volume: 0.18, sounds: {} })
    window.localStorage.setItem('sound.damaged', JSON.stringify({ enabled: 'yes', volume: 7, sounds: { commit: 'nope', toggle: null, detent: 'felt-tick' } }))
    expect(renderHook(() => useKeptSound('sound.damaged')).result.current[0]).toEqual({ enabled: false, volume: 1, sounds: { toggle: null, detent: 'felt-tick' } })
    window.localStorage.setItem('sound.broken', '{')
    expect(renderHook(() => useKeptSound('sound.broken')).result.current[0].enabled).toBe(false)
    // An app that starts with sound on: nothing kept, or a kept value without `enabled`, is on; a choice of off stays off.
    const on = { defaultEnabled: true }
    expect(renderHook(() => useKeptSound('sound.empty', on)).result.current[0]).toEqual({ enabled: true, volume: 0.18, sounds: {} })
    window.localStorage.setItem('sound.off', JSON.stringify({ enabled: false }))
    expect(renderHook(() => useKeptSound('sound.off', on)).result.current[0].enabled).toBe(false)
    window.localStorage.setItem('sound.unchosen', JSON.stringify({ volume: 0.5 }))
    expect(renderHook(() => useKeptSound('sound.unchosen', on)).result.current[0]).toEqual({ enabled: true, volume: 0.5, sounds: {} })
    expect(renderHook(() => useKeptSound('sound.unchosen')).result.current[0].enabled).toBe(false)
  })

  test('saves a change and shares it with every reader of the key', () => {
    const first = renderHook(() => useKeptSound('sound.shared'))
    const second = renderHook(() => useKeptSound('sound.shared'))
    act(() => first.result.current[1]({ enabled: true, volume: 0.5 }))
    expect(second.result.current[0]).toEqual({ enabled: true, volume: 0.5, sounds: {} })
    expect(JSON.parse(window.localStorage.getItem('sound.shared')!)).toEqual({ enabled: true, volume: 0.5, sounds: {} })
  })
})

describe('SoundSettings', () => {
  function reduceMotion() {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }))
  }
  const value = { enabled: true, volume: 0.5, sounds: {} }
  const listen = () => screen.getByRole('button', { name: DEFAULT_SOUND_SETTINGS_TEXT.play })

  test('pauses previews under reduced motion', () => {
    reduceMotion()
    render(<SoundSettings value={value} onChange={() => {}} />)
    expect(listen().getAttribute('aria-disabled')).toBe('true')
  })

  test('keeps previews when the app plays sound under reduced motion', () => {
    reduceMotion()
    const view = render(<SoundSettings value={value} onChange={() => {}} pack="mechanical" respectReducedMotion={false} />)
    expect(listen().getAttribute('aria-disabled')).toBeNull()
    expect(screen.getByText(DEFAULT_SOUND_SETTINGS_TEXT.defaultSound(DEFAULT_SOUND_SETTINGS_TEXT.sounds['mechanical-commit']))).toBeTruthy()
    expect(screen.getByRole('combobox', { name: DEFAULT_SOUND_SETTINGS_TEXT.library }).textContent).toContain(DEFAULT_SOUND_SETTINGS_TEXT.sounds['mechanical-commit'])
    view.rerender(<SoundSettings value={value} onChange={() => {}} pack="warm" respectReducedMotion={false} />)
    expect(screen.getByRole('combobox', { name: DEFAULT_SOUND_SETTINGS_TEXT.library }).textContent).toContain(DEFAULT_SOUND_SETTINGS_TEXT.sounds['warm-commit'])
    for (const packId of INTERACTION_SOUND_PACK_IDS) {
      expect(DEFAULT_SOUND_SETTINGS_TEXT.packs[packId]).not.toMatch(/\(|\)/)
    }
  })

  test('auditions procedural Web Audio directly when clicking Play in SoundSettings', () => {
    const context = new FakeContext()
    vi.stubGlobal('AudioContext', function MockAudioContext() { return context })
    render(<SoundSettings value={value} onChange={() => {}} pack="warm" respectReducedMotion={false} />)
    fireEvent.click(listen())
    expect(context.oscillators).toBeGreaterThan(0)
    expect(screen.queryByRole('status')).toBeNull()
  })
})
