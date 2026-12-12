// Opt-in Web Audio feedback for the interaction bridge: lazy AudioContext created only on
// first playback when enabled, silent in background tabs, under prefers-reduced-motion (unless overridden), and in SSR.
import { useEffect, useRef } from 'react'
import { useInteractionEvents, type InteractionEvent, type InteractionKind } from './interaction'
import {
  interactionSoundFor,
  isInteractionSoundName,
  SOUND_RECIPES,
  type InteractionSoundName,
  type InteractionSoundPackId,
  type SoundRecipe,
} from './interaction-sound-bank'

/** Semantic UI events that can be assigned a sound. Each also names its default sound. */
export const INTERACTION_SOUND_CUES = ['commit', 'toggle', 'delete', 'reject', 'undo', 'detent', 'cue'] as const

/** Sound assignment category of an interaction event. */
export type InteractionSoundCue = (typeof INTERACTION_SOUND_CUES)[number]

/** Per-event sound overrides. Omit a key for its default sound, or set it to null for silence. */
export type InteractionSoundMap = Readonly<Partial<Record<InteractionSoundCue, InteractionSoundName | null>>>

/** Default output gain (0..1): subtle tactile micro-sound rather than an alert chime. */
export const DEFAULT_SOUND_VOLUME = 0.18

/**
 * Minimum gap in milliseconds between two sounds from a bridge listener, preventing bursts from buzzing. An outcome
 * (commit, toggle, delete, reject, undo, cue) still sounds right after a `detent`, as when a held button completes.
 */
export const SOUND_COOLDOWN_MS = 28

/** A sound that could not start within this delay is dropped: it would no longer read as feedback for its action. */
const SOUND_LATE_MS = 300

/** Options for playing a single interaction sound. */
export type PlayInteractionSoundOptions = {
  /** Output volume from 0 (silent) to 1. Default `DEFAULT_SOUND_VOLUME` (0.18). */
  volume?: number | undefined
  /** Silence sound when the system asks for reduced motion. Default `true`. */
  respectReducedMotion?: boolean | undefined
  /**
   * Custom AudioContext factory (for tests or shared audio routing). Absent: lazy browser AudioContext singleton.
   * The caller owns the context it returns: Sigrid never closes it. Return the same instance on every call.
   */
  createContext?: (() => AudioContext | null) | undefined
  /** Reports an audio context or synthesis failure after playback was requested. */
  onPlaybackError?: (() => void) | undefined
}

/** Options for `useInteractionSound` and `<InteractionSound />`. */
export type InteractionSoundOptions = PlayInteractionSoundOptions & {
  /** Enables interaction sound (opt-in: `false` by default). */
  enabled?: boolean | undefined
  /** Optional allowlist of interaction event kinds to voice. Absent: every mapped kind (`commit`, `reject`, `undo`, `detent`, `cue`). */
  kinds?: readonly InteractionKind[] | undefined
  /** Sounds to use in place of each event's default. A null value mutes that event. */
  sounds?: InteractionSoundMap | undefined
  /** Acoustic sound pack used for cues without an explicit override in `sounds`. Default `'precision'`. */
  pack?: InteractionSoundPackId | undefined
}

/** Props of the declarative `<InteractionSound />` bridge listener. */
export type InteractionSoundProps = InteractionSoundOptions

let sharedContext: AudioContext | null = null

export function clampSoundVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_SOUND_VOLUME
  return Math.min(1, Math.max(0, value))
}

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden'
}

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches === true
  } catch {
    return false
  }
}

function getDefaultContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (sharedContext && sharedContext.state !== 'closed') return sharedContext
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (typeof Ctor !== 'function') return null
  try {
    sharedContext = new Ctor()
    return sharedContext
  } catch {
    return null
  }
}

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>()
const masterFilters = new WeakMap<AudioContext, BiquadFilterNode>()

/** Single cached acoustic lowpass shelf per AudioContext to prevent per-cue node churn on destination. */
function getMasterOutput(ctx: AudioContext, now: number, maxHz: number): AudioNode {
  if (typeof ctx.createBiquadFilter !== 'function') return ctx.destination
  const existing = masterFilters.get(ctx)
  if (existing) return existing
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(Math.min(7600, maxHz), now)
  filter.Q.setValueAtTime(0.65, now)
  filter.connect(ctx.destination)
  masterFilters.set(ctx, filter)
  return filter
}

/** Deterministic short pink-tinted impulse buffer, cached once per AudioContext for mechanical micro-transients. */
function getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') return null
  const existing = noiseBuffers.get(ctx)
  if (existing) return existing
  const rate = typeof ctx.sampleRate === 'number' && ctx.sampleRate > 0 ? ctx.sampleRate : 44100
  const length = Math.max(64, Math.floor(rate * 0.04))
  const buffer = ctx.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  // Deterministic LCG + one-pole pink tilt so transients stay crisp and consistent across runs.
  let seed = 0x51a7c3d1
  let last = 0
  for (let i = 0; i < length; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const white = ((seed >>> 16) / 32768) - 1
    last = 0.62 * last + 0.38 * white
    data[i] = Math.max(-1, Math.min(1, last * 1.4))
  }
  noiseBuffers.set(ctx, buffer)
  return buffer
}

function synthesize(ctx: AudioContext, sound: InteractionSoundName, volume: number): boolean {
  try {
    const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0
    const rate = typeof ctx.sampleRate === 'number' && ctx.sampleRate > 0 ? ctx.sampleRate : 44100
    const maxHz = Math.max(100, rate * 0.45)
    const clampHz = (hz: number) => Math.max(20, Math.min(hz, maxHz))
    const recipe: SoundRecipe = SOUND_RECIPES[sound]
    const canFilter = typeof ctx.createBiquadFilter === 'function'
    const output = getMasterOutput(ctx, now, maxHz)
    // Prepare the cached noise buffer before starting oscillators so a buffer allocation failure never leaves partial playback.
    const noiseBuffer = recipe.noise && recipe.noise.length > 0 && canFilter ? getNoiseBuffer(ctx) : null

    for (const step of recipe.tones) {
      const t0 = now + step.delaySec
      const attack = Math.min(step.attackSec ?? 0.0025, step.durationSec * 0.25)
      const end = t0 + step.durationSec
      const pitchEnd = t0 + Math.min(step.pitchSec ?? step.durationSec, step.durationSec)
      const peak = Math.max(0.0002, volume * step.gain)
      const fromHz = clampHz(step.fromHz)
      const toHz = clampHz(step.toHz)

      const osc = ctx.createOscillator()
      const amp = ctx.createGain()
      osc.type = step.type
      osc.frequency.setValueAtTime(fromHz, t0)
      if (toHz !== fromHz) {
        osc.frequency.exponentialRampToValueAtTime(toHz, pitchEnd)
      }
      amp.gain.setValueAtTime(0.0001, t0)
      amp.gain.linearRampToValueAtTime(peak, t0 + attack)
      amp.gain.exponentialRampToValueAtTime(0.0001, end)

      let filter: BiquadFilterNode | undefined
      if (canFilter && step.filter) {
        filter = ctx.createBiquadFilter()
        const filterFrom = clampHz(step.filter.fromHz)
        const filterTo = step.filter.toHz !== undefined ? clampHz(step.filter.toHz) : filterFrom
        filter.type = step.filter.type
        filter.frequency.setValueAtTime(filterFrom, t0)
        if (filterTo !== filterFrom) {
          filter.frequency.exponentialRampToValueAtTime(filterTo, end)
        }
        if (step.filter.q !== undefined) filter.Q.setValueAtTime(step.filter.q, t0)
        osc.connect(filter)
        filter.connect(amp)
      } else {
        osc.connect(amp)
      }
      amp.connect(output)
      osc.onended = () => {
        osc.disconnect()
        filter?.disconnect()
        amp.disconnect()
      }
      osc.start(t0)
      osc.stop(end + 0.006)
    }
    if (recipe.noise && noiseBuffer) {
      for (const click of recipe.noise) {
        const t0 = now + click.delaySec
        const attack = Math.min(0.001, click.durationSec * 0.25)
        const end = t0 + click.durationSec
        const peak = Math.max(0.0002, volume * click.gain)

        const src = ctx.createBufferSource()
        src.buffer = noiseBuffer
        const filter = ctx.createBiquadFilter()
        filter.type = click.filterType ?? 'bandpass'
        filter.frequency.setValueAtTime(clampHz(click.filterHz), t0)
        filter.Q.setValueAtTime(click.q ?? 2.0, t0)
        const amp = ctx.createGain()
        amp.gain.setValueAtTime(0.0001, t0)
        amp.gain.linearRampToValueAtTime(peak, t0 + attack)
        amp.gain.exponentialRampToValueAtTime(0.0001, end)

        src.connect(filter)
        filter.connect(amp)
        amp.connect(output)
        src.onended = () => {
          src.disconnect()
          filter.disconnect()
          amp.disconnect()
        }
        src.start(t0)
        src.stop(end + 0.004)
      }
    }
    return true
  } catch {
    return false
  }
}

/** Maps a semantic interaction event to its sound cue, or `null` when that phase stays silent (`start`). */
export function eventToSoundCue(event: Pick<InteractionEvent, 'kind' | 'tone'>): InteractionSoundCue | null {
  if (event.kind === 'start') return null
  if (event.kind === 'reject' || event.tone === 'reject') return 'reject'
  if (event.kind === 'undo') return 'undo'
  if (event.kind === 'detent' || event.tone === 'detent') return 'detent'
  if (event.kind === 'cue') return 'cue'
  if (event.tone === 'delete') return 'delete'
  if (event.tone === 'toggle') return 'toggle'
  return 'commit'
}

/**
 * Plays one short interaction cue through the Web Audio API.
 * Returns `true` when playback is requested, or `false` when silenced or audio is unavailable.
 */
export function playInteractionSound(sound: InteractionSoundName, options?: PlayInteractionSoundOptions): boolean {
  return requestInteractionSound(sound, options)
}

/**
 * Runs `play` now on a running context. Otherwise asks the context to resume and runs `play` once it does, unless
 * that takes longer than `SOUND_LATE_MS`: sounds requested on a blocked context never pile up to start together.
 * Returns `false` when the context is closed.
 */
function whenContextRuns(context: AudioContext, play: () => boolean | void, onBlocked?: () => void): boolean {
  if (context.state === 'closed') return false
  if (context.state === 'running' || typeof context.resume !== 'function') {
    return play() !== false
  }
  const asked = Date.now()
  try {
    void Promise.resolve(context.resume()).then(() => {
      const waited = Date.now() - asked
      if (context.state === 'running' && waited >= 0 && waited < SOUND_LATE_MS) play()
    }, () => onBlocked?.())
    return true
  } catch {
    return false
  }
}

function requestInteractionSound(
  sound: InteractionSoundName,
  options?: PlayInteractionSoundOptions,
  stillEnabled?: () => boolean,
): boolean {
  const volume = clampSoundVolume(options?.volume)
  const canPlay = () => !isHidden() && (!(options?.respectReducedMotion ?? true) || !isReducedMotion())
  if (!isInteractionSoundName(sound) || volume <= 0 || !canPlay()) return false
  const ctx = options?.createContext ? options.createContext() : getDefaultContext()
  if (!ctx) return false
  return whenContextRuns(ctx, () => {
    if (!canPlay() || !(stillEnabled?.() ?? true)) return false
    const ok = synthesize(ctx, sound, volume)
    if (!ok) options?.onPlaybackError?.()
    return ok
  }, options?.onPlaybackError)
}

/**
 * Subscribes to the active `InteractionBridge` and plays subtle Web Audio feedback for user interactions.
 * Opt-in (`enabled` defaults to `false`), respects `prefers-reduced-motion` and tab visibility, and rate-limits rapid bursts.
 */
export function useInteractionSound({
  enabled = false,
  volume,
  respectReducedMotion = true,
  kinds,
  sounds,
  pack,
  createContext,
  onPlaybackError,
}: InteractionSoundOptions = {}): void {
  const optsRef = useRef({ enabled, volume, respectReducedMotion, kinds, sounds, pack, createContext, onPlaybackError })
  useEffect(() => {
    optsRef.current = { enabled, volume, respectReducedMotion, kinds, sounds, pack, createContext, onPlaybackError }
  })
  const customCtxRef = useRef<{ factory: () => AudioContext | null; ctx: AudioContext | null } | null>(null)
  const lastPlayedAt = useRef(-Infinity)
  const lastCue = useRef<InteractionSoundCue | null>(null)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      // The context belongs to the app that supplied the factory, so it is released here and never closed.
      customCtxRef.current = null
    }
  }, [])

  useInteractionEvents((event) => {
    const current = optsRef.current
    if (!current.enabled) return
    if (current.kinds && !current.kinds.includes(event.kind)) return
    const cue = eventToSoundCue(event)
    if (!cue) return
    const assigned = current.sounds?.[cue]
    if (assigned === null) return
    const inCooldown = event.ts >= lastPlayedAt.current && event.ts - lastPlayedAt.current < SOUND_COOLDOWN_MS
    if (inCooldown && (cue === 'detent' || lastCue.current !== 'detent')) return

    let resolveContext: (() => AudioContext | null) | undefined
    const contextFactory = current.createContext
    if (contextFactory) {
      resolveContext = () => {
        const cached = customCtxRef.current
        if (cached && cached.factory === contextFactory && cached.ctx && cached.ctx.state !== 'closed') {
          return cached.ctx
        }
        const created = contextFactory()
        customCtxRef.current = { factory: contextFactory, ctx: created }
        return created
      }
    }

    const sound = assigned ?? interactionSoundFor(current.pack, cue)
    const requestedAt = Date.now()
    const played = requestInteractionSound(sound, {
      volume: current.volume,
      respectReducedMotion: current.respectReducedMotion,
      onPlaybackError: current.onPlaybackError,
      ...(resolveContext ? { createContext: resolveContext } : {}),
    }, () => {
      const latest = optsRef.current
      const replacement = latest.sounds?.[cue]
      const waited = Date.now() - requestedAt
      return mounted.current && latest.enabled && clampSoundVolume(latest.volume) > 0 &&
        waited >= 0 && waited < SOUND_LATE_MS &&
        replacement !== null && (replacement ?? interactionSoundFor(latest.pack, cue)) === sound
    })
    if (played) {
      lastPlayedAt.current = event.ts
      lastCue.current = cue
    }
  })
}

/** Declarative opt-in sound listener mounted once near the root inside `CommandsProvider` or `InteractionProvider`. */
export function InteractionSound(props: InteractionSoundProps): null {
  useInteractionSound(props)
  return null
}
