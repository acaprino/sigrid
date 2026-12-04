// Opt-in Web Audio feedback for the interaction bridge: lazy AudioContext created only on
// first playback when enabled, silent in background tabs, under prefers-reduced-motion (unless overridden), and in SSR.
import { useEffect, useRef } from 'react'
import { useInteractionEvents, type InteractionEvent, type InteractionKind } from './interaction'
import { isInteractionSoundName, recordedSoundName, SOUND_RECIPES, type InteractionSoundName } from './interaction-sound-bank'
import { playSoundSample, preloadSoundSamples, SOUND_LATE_MS, whenContextRuns } from './interaction-sound-samples'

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

/** App-supplied audio URLs, one per interaction cue. */
export type InteractionSoundSamples = Readonly<Record<InteractionSoundCue, string>>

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
  /** Replaces the procedural bank with the app's recorded sounds. */
  samples?: InteractionSoundSamples | undefined
  /** Reports a sample that could not be loaded or played after playback was requested. */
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

function synthesize(ctx: AudioContext, sound: InteractionSoundName, volume: number): boolean {
  try {
    const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0
    for (const step of SOUND_RECIPES[sound]) {
      const t0 = now + step.delaySec
      const attack = Math.min(0.004, step.durationSec * 0.25)
      const end = t0 + step.durationSec
      const peak = Math.max(0.0002, volume * step.gain)

      const osc = ctx.createOscillator()
      const amp = ctx.createGain()
      osc.type = step.type
      osc.frequency.setValueAtTime(step.fromHz, t0)
      if (step.toHz !== step.fromHz) {
        osc.frequency.exponentialRampToValueAtTime(step.toHz, end)
      }
      amp.gain.setValueAtTime(0.0001, t0)
      amp.gain.linearRampToValueAtTime(peak, t0 + attack)
      amp.gain.exponentialRampToValueAtTime(0.0001, end)

      osc.connect(amp)
      amp.connect(ctx.destination)
      osc.start(t0)
      osc.stop(end + 0.005)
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
  if (options?.samples) {
    return playSoundSample(
      ctx,
      options.samples[recordedSoundName(sound)],
      volume,
      () => canPlay() && (stillEnabled?.() ?? true),
      options.onPlaybackError,
    )
  }
  return whenContextRuns(ctx, () => {
    if (canPlay()) synthesize(ctx, sound, volume)
  })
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
  createContext,
  samples,
  onPlaybackError,
}: InteractionSoundOptions = {}): void {
  const optsRef = useRef({ enabled, volume, respectReducedMotion, kinds, sounds, createContext, samples, onPlaybackError })
  optsRef.current = { enabled, volume, respectReducedMotion, kinds, sounds, createContext, samples, onPlaybackError }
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

  useEffect(() => {
    if (enabled && samples) preloadSoundSamples(Object.values(samples))
  }, [enabled, samples])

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
    if (current.createContext) {
      resolveContext = () => {
        const factory = current.createContext!
        const cached = customCtxRef.current
        if (cached && cached.factory === factory && cached.ctx && cached.ctx.state !== 'closed') {
          return cached.ctx
        }
        const created = factory()
        customCtxRef.current = { factory, ctx: created }
        return created
      }
    }

    const sound = assigned ?? cue
    const requestedAt = Date.now()
    const sampleUrl = (set: InteractionSoundSamples | undefined) => set?.[recordedSoundName(sound)]
    const played = requestInteractionSound(sound, {
      volume: current.volume,
      respectReducedMotion: current.respectReducedMotion,
      samples: current.samples,
      onPlaybackError: current.onPlaybackError,
      ...(resolveContext ? { createContext: resolveContext } : {}),
    }, () => {
      const latest = optsRef.current
      const replacement = latest.sounds?.[cue]
      const waited = Date.now() - requestedAt
      return mounted.current && latest.enabled && clampSoundVolume(latest.volume) > 0 &&
        waited >= 0 && waited < SOUND_LATE_MS &&
        sampleUrl(latest.samples) === sampleUrl(current.samples) && replacement !== null && (replacement ?? cue) === sound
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
