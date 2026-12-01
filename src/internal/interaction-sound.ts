// Opt-in procedural Web Audio feedback for the interaction bridge: zero audio files, lazy AudioContext created only on
// first playback when enabled, silent in background tabs, under prefers-reduced-motion (unless overridden), and in SSR.
import { useEffect, useRef } from 'react'
import { useInteractionEvents, type InteractionEvent, type InteractionKind } from './interaction'

/** Named procedural sound cues synthesized through the Web Audio API. */
export const INTERACTION_SOUND_CUES = ['commit', 'toggle', 'delete', 'reject', 'undo', 'detent', 'cue'] as const

/** One procedural sound cue synthesized for an interaction event. */
export type InteractionSoundCue = (typeof INTERACTION_SOUND_CUES)[number]

/** Default output gain (0..1): subtle tactile micro-sound rather than an alert chime. */
export const DEFAULT_SOUND_VOLUME = 0.18

/** Minimum gap in milliseconds between two synthesized sounds from a bridge listener, preventing bursts from buzzing. */
export const SOUND_COOLDOWN_MS = 28

/** Options for playing a single procedural interaction sound. */
export type PlayInteractionSoundOptions = {
  /** Output volume from 0 (silent) to 1. Default `DEFAULT_SOUND_VOLUME` (0.18). */
  volume?: number | undefined
  /** Silence sound when the system asks for reduced motion. Default `true`. */
  respectReducedMotion?: boolean | undefined
  /** Custom AudioContext factory (for tests or shared audio routing). Absent: lazy browser AudioContext singleton. */
  createContext?: (() => AudioContext | null) | undefined
}

/** Options for `useInteractionSound` and `<InteractionSound />`. */
export type InteractionSoundOptions = PlayInteractionSoundOptions & {
  /** Enables procedural interaction sound (opt-in: `false` by default). */
  enabled?: boolean | undefined
  /** Optional allowlist of interaction event kinds to voice. Absent: every mapped kind (`commit`, `reject`, `undo`, `detent`, `cue`). */
  kinds?: readonly InteractionKind[] | undefined
}

/** Props of the declarative `<InteractionSound />` bridge listener. */
export type InteractionSoundProps = InteractionSoundOptions

type ToneStep = {
  readonly type: OscillatorType
  readonly fromHz: number
  readonly toHz: number
  readonly delaySec: number
  readonly durationSec: number
  readonly gain: number
}

const SOUND_RECIPES: Readonly<Record<InteractionSoundCue, readonly ToneStep[]>> = {
  // Calm ascending wooden double-tap.
  commit: [
    { type: 'sine', fromHz: 440, toHz: 460, delaySec: 0, durationSec: 0.038, gain: 0.7 },
    { type: 'sine', fromHz: 620, toHz: 640, delaySec: 0.026, durationSec: 0.048, gain: 0.65 },
  ],
  // Crisp switch snap.
  toggle: [
    { type: 'sine', fromHz: 520, toHz: 720, delaySec: 0, durationSec: 0.03, gain: 0.65 },
  ],
  // Soft descending removal drop.
  delete: [
    { type: 'sine', fromHz: 330, toHz: 175, delaySec: 0, durationSec: 0.068, gain: 0.7 },
  ],
  // Muted low double-thud for validation or command rejection.
  reject: [
    { type: 'triangle', fromHz: 210, toHz: 180, delaySec: 0, durationSec: 0.042, gain: 0.65 },
    { type: 'triangle', fromHz: 170, toHz: 140, delaySec: 0.046, durationSec: 0.05, gain: 0.65 },
  ],
  // Calm descending interval (reverse of commit).
  undo: [
    { type: 'sine', fromHz: 540, toHz: 520, delaySec: 0, durationSec: 0.038, gain: 0.65 },
    { type: 'sine', fromHz: 405, toHz: 390, delaySec: 0.032, durationSec: 0.052, gain: 0.65 },
  ],
  // Ultra-short micro-tick for slider steps, swipe thresholds and hold completion.
  detent: [
    { type: 'sine', fromHz: 920, toHz: 540, delaySec: 0, durationSec: 0.016, gain: 0.42 },
  ],
  // Gentle harmonic ping for distant cued counters.
  cue: [
    { type: 'sine', fromHz: 660, toHz: 660, delaySec: 0, durationSec: 0.072, gain: 0.5 },
  ],
}

let sharedContext: AudioContext | null = null

function clampVolume(value: number | undefined): number {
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

function synthesize(ctx: AudioContext, cue: InteractionSoundCue, volume: number): boolean {
  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void Promise.resolve(ctx.resume()).catch(() => {})
    }
    const now = typeof ctx.currentTime === 'number' ? ctx.currentTime : 0
    for (const step of SOUND_RECIPES[cue]) {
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

/** Maps a semantic interaction event to its procedural sound cue, or `null` when that phase stays silent (`start`). */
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
 * Synthesizes one short procedural interaction cue through the Web Audio API (zero audio files).
 * Returns `true` when scheduled, or `false` when silenced (hidden tab, reduced motion, zero volume, SSR or unavailable AudioContext).
 */
export function playInteractionSound(cue: InteractionSoundCue, options?: PlayInteractionSoundOptions): boolean {
  const volume = clampVolume(options?.volume)
  if (volume <= 0 || isHidden()) return false
  if ((options?.respectReducedMotion ?? true) && isReducedMotion()) return false
  const ctx = options?.createContext ? options.createContext() : getDefaultContext()
  if (!ctx) return false
  return synthesize(ctx, cue, volume)
}

/**
 * Subscribes to the active `InteractionBridge` and plays subtle procedural Web Audio feedback for user interactions.
 * Opt-in (`enabled` defaults to `false`), respects `prefers-reduced-motion` and tab visibility, and rate-limits rapid bursts.
 */
export function useInteractionSound({
  enabled = false,
  volume,
  respectReducedMotion = true,
  kinds,
  createContext,
}: InteractionSoundOptions = {}): void {
  const optsRef = useRef({ enabled, volume, respectReducedMotion, kinds, createContext })
  optsRef.current = { enabled, volume, respectReducedMotion, kinds, createContext }
  const customCtxRef = useRef<{ factory: () => AudioContext | null; ctx: AudioContext | null } | null>(null)
  const lastPlayedAt = useRef(-Infinity)

  useEffect(() => {
    return () => {
      const held = customCtxRef.current?.ctx
      customCtxRef.current = null
      if (held && held.state !== 'closed' && typeof held.close === 'function') {
        try {
          void Promise.resolve(held.close()).catch(() => {})
        } catch {
          // Ignore AudioContext close failures on teardown.
        }
      }
    }
  }, [])

  useInteractionEvents((event) => {
    const current = optsRef.current
    if (!current.enabled) return
    if (current.kinds && !current.kinds.includes(event.kind)) return
    const cue = eventToSoundCue(event)
    if (!cue) return
    if (event.ts >= lastPlayedAt.current && event.ts - lastPlayedAt.current < SOUND_COOLDOWN_MS) return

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

    const played = playInteractionSound(cue, {
      volume: current.volume,
      respectReducedMotion: current.respectReducedMotion,
      ...(resolveContext ? { createContext: resolveContext } : {}),
    })
    if (played) lastPlayedAt.current = event.ts
  })
}

/** Declarative opt-in sound listener mounted once near the root inside `CommandsProvider` or `InteractionProvider`. */
export function InteractionSound(props: InteractionSoundProps): null {
  useInteractionSound(props)
  return null
}
