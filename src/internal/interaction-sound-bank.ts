// The built-in Web Audio micro-acoustic bank: filtered tonal partials paired with short filtered impulse transients
// across three cohesive banks (Precision default, Felt studio foley, and HUD tactical telemetry).
export type ToneFilter = {
  readonly type: BiquadFilterType
  readonly fromHz: number
  readonly toHz?: number | undefined
  readonly q?: number | undefined
}

export type ToneStep = {
  readonly type: OscillatorType
  readonly fromHz: number
  readonly toHz: number
  readonly delaySec: number
  readonly durationSec: number
  readonly gain: number
  readonly filter?: ToneFilter | undefined
}

export type NoiseStep = {
  readonly delaySec: number
  readonly durationSec: number
  readonly filterHz: number
  readonly filterType?: BiquadFilterType | undefined
  readonly q?: number | undefined
  readonly gain: number
}

export type SoundRecipe = {
  readonly tones: readonly ToneStep[]
  readonly noise?: readonly NoiseStep[] | undefined
}

export const SOUND_RECIPES = {
  // Precision (default): crisp mechanical micro-clicks paired with damped harmonic intervals.
  commit: {
    tones: [
      { type: 'sine', fromHz: 587, toHz: 604, delaySec: 0, durationSec: 0.036, gain: 0.56, filter: { type: 'lowpass', fromHz: 3200, toHz: 1500, q: 0.8 } },
      { type: 'triangle', fromHz: 880, toHz: 892, delaySec: 0.024, durationSec: 0.056, gain: 0.48, filter: { type: 'lowpass', fromHz: 3400, toHz: 1400, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 3100, filterType: 'bandpass', q: 2.2, gain: 0.24 },
    ],
  },
  toggle: {
    tones: [
      { type: 'triangle', fromHz: 680, toHz: 1020, delaySec: 0, durationSec: 0.024, gain: 0.5, filter: { type: 'lowpass', fromHz: 2900, toHz: 1300, q: 1.1 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 2600, filterType: 'bandpass', q: 2.4, gain: 0.34 },
    ],
  },
  delete: {
    tones: [
      { type: 'triangle', fromHz: 245, toHz: 108, delaySec: 0, durationSec: 0.068, gain: 0.62, filter: { type: 'lowpass', fromHz: 760, toHz: 240, q: 0.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.009, filterHz: 620, filterType: 'lowpass', q: 0.7, gain: 0.28 },
    ],
  },
  reject: {
    tones: [
      { type: 'triangle', fromHz: 192, toHz: 148, delaySec: 0, durationSec: 0.044, gain: 0.6, filter: { type: 'lowpass', fromHz: 560, toHz: 260, q: 1.2 } },
      { type: 'triangle', fromHz: 154, toHz: 118, delaySec: 0.052, durationSec: 0.054, gain: 0.6, filter: { type: 'lowpass', fromHz: 480, toHz: 220, q: 1.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 880, filterType: 'bandpass', q: 1.8, gain: 0.22 },
      { delaySec: 0.052, durationSec: 0.006, filterHz: 720, filterType: 'bandpass', q: 1.8, gain: 0.22 },
    ],
  },
  undo: {
    tones: [
      { type: 'sine', fromHz: 740, toHz: 704, delaySec: 0, durationSec: 0.036, gain: 0.52, filter: { type: 'lowpass', fromHz: 2600, toHz: 1300, q: 0.8 } },
      { type: 'sine', fromHz: 554, toHz: 523, delaySec: 0.028, durationSec: 0.058, gain: 0.54, filter: { type: 'lowpass', fromHz: 2200, toHz: 1100, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 2200, filterType: 'bandpass', q: 2.0, gain: 0.16 },
    ],
  },
  detent: {
    tones: [
      { type: 'sine', fromHz: 1280, toHz: 740, delaySec: 0, durationSec: 0.013, gain: 0.34, filter: { type: 'bandpass', fromHz: 1800, toHz: 1100, q: 1.4 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3600, filterType: 'bandpass', q: 3.0, gain: 0.32 },
    ],
  },
  cue: {
    tones: [
      { type: 'sine', fromHz: 784, toHz: 780, delaySec: 0, durationSec: 0.088, gain: 0.44, filter: { type: 'lowpass', fromHz: 2400, toHz: 1400, q: 0.9 } },
      { type: 'sine', fromHz: 1176, toHz: 1172, delaySec: 0.004, durationSec: 0.052, gain: 0.18, filter: { type: 'lowpass', fromHz: 2800, toHz: 1600, q: 0.8 } },
    ],
  },
  // Felt: warm, matte, studio-damped wooden taps and muted harmonic tones.
  'felt-rise': {
    tones: [
      { type: 'sine', fromHz: 294, toHz: 330, delaySec: 0, durationSec: 0.038, gain: 0.5, filter: { type: 'lowpass', fromHz: 1100, toHz: 720, q: 0.7 } },
      { type: 'sine', fromHz: 440, toHz: 466, delaySec: 0.032, durationSec: 0.048, gain: 0.42, filter: { type: 'lowpass', fromHz: 1200, toHz: 760, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 1100, filterType: 'lowpass', q: 0.7, gain: 0.14 },
    ],
  },
  'felt-click': {
    tones: [
      { type: 'triangle', fromHz: 420, toHz: 235, delaySec: 0, durationSec: 0.024, gain: 0.42, filter: { type: 'lowpass', fromHz: 1150, toHz: 540, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.007, filterHz: 1400, filterType: 'bandpass', q: 1.5, gain: 0.24 },
    ],
  },
  'felt-drop': {
    tones: [
      { type: 'sine', fromHz: 270, toHz: 168, delaySec: 0, durationSec: 0.072, gain: 0.54, filter: { type: 'lowpass', fromHz: 680, toHz: 320, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.01, filterHz: 520, filterType: 'lowpass', q: 0.7, gain: 0.18 },
    ],
  },
  'felt-thud': {
    tones: [
      { type: 'triangle', fromHz: 215, toHz: 162, delaySec: 0, durationSec: 0.038, gain: 0.48, filter: { type: 'lowpass', fromHz: 460, toHz: 240, q: 0.9 } },
      { type: 'sine', fromHz: 185, toHz: 138, delaySec: 0.052, durationSec: 0.046, gain: 0.48, filter: { type: 'lowpass', fromHz: 420, toHz: 220, q: 0.9 } },
    ],
  },
  'felt-return': {
    tones: [
      { type: 'sine', fromHz: 440, toHz: 392, delaySec: 0, durationSec: 0.038, gain: 0.44, filter: { type: 'lowpass', fromHz: 1150, toHz: 700, q: 0.7 } },
      { type: 'sine', fromHz: 330, toHz: 294, delaySec: 0.032, durationSec: 0.048, gain: 0.5, filter: { type: 'lowpass', fromHz: 980, toHz: 620, q: 0.7 } },
    ],
  },
  'felt-tick': {
    tones: [
      { type: 'sine', fromHz: 510, toHz: 310, delaySec: 0, durationSec: 0.014, gain: 0.28, filter: { type: 'lowpass', fromHz: 1300, toHz: 700, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1600, filterType: 'bandpass', q: 1.8, gain: 0.2 },
    ],
  },
  'felt-ping': {
    tones: [
      { type: 'sine', fromHz: 494, toHz: 490, delaySec: 0, durationSec: 0.082, gain: 0.4, filter: { type: 'lowpass', fromHz: 1400, toHz: 840, q: 0.8 } },
      { type: 'sine', fromHz: 740, toHz: 738, delaySec: 0, durationSec: 0.038, gain: 0.14, filter: { type: 'lowpass', fromHz: 1600, toHz: 960, q: 0.8 } },
    ],
  },
  // HUD: cyber-tactical optic chimes and precision relay ticks (Dreamdiver / Section 9 instrument character).
  'hud-lock': {
    tones: [
      { type: 'sine', fromHz: 880, toHz: 904, delaySec: 0, durationSec: 0.028, gain: 0.46, filter: { type: 'bandpass', fromHz: 2200, toHz: 1600, q: 1.6 } },
      { type: 'sine', fromHz: 1318, toHz: 1326, delaySec: 0.022, durationSec: 0.058, gain: 0.42, filter: { type: 'lowpass', fromHz: 3800, toHz: 1900, q: 1.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 4400, filterType: 'bandpass', q: 3.2, gain: 0.28 },
    ],
  },
  'hud-switch': {
    tones: [
      { type: 'triangle', fromHz: 980, toHz: 1480, delaySec: 0, durationSec: 0.018, gain: 0.44, filter: { type: 'bandpass', fromHz: 2400, toHz: 3200, q: 1.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 4200, filterType: 'highpass', q: 1.4, gain: 0.28 },
    ],
  },
  'hud-purge': {
    tones: [
      { type: 'sawtooth', fromHz: 320, toHz: 112, delaySec: 0, durationSec: 0.064, gain: 0.42, filter: { type: 'lowpass', fromHz: 1200, toHz: 220, q: 2.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.014, filterHz: 1400, filterType: 'bandpass', q: 1.4, gain: 0.24 },
    ],
  },
  'hud-deny': {
    tones: [
      { type: 'sawtooth', fromHz: 220, toHz: 196, delaySec: 0, durationSec: 0.036, gain: 0.4, filter: { type: 'bandpass', fromHz: 680, toHz: 420, q: 2.2 } },
      { type: 'sawtooth', fromHz: 165, toHz: 142, delaySec: 0.044, durationSec: 0.048, gain: 0.42, filter: { type: 'bandpass', fromHz: 540, toHz: 320, q: 2.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1600, filterType: 'bandpass', q: 2.5, gain: 0.2 },
    ],
  },
  'hud-revert': {
    tones: [
      { type: 'sine', fromHz: 1174, toHz: 1110, delaySec: 0, durationSec: 0.028, gain: 0.42, filter: { type: 'lowpass', fromHz: 3200, toHz: 1700, q: 1.1 } },
      { type: 'sine', fromHz: 880, toHz: 830, delaySec: 0.024, durationSec: 0.052, gain: 0.44, filter: { type: 'lowpass', fromHz: 2600, toHz: 1400, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3600, filterType: 'bandpass', q: 2.6, gain: 0.2 },
    ],
  },
  'hud-notch': {
    tones: [
      { type: 'sine', fromHz: 1760, toHz: 1040, delaySec: 0, durationSec: 0.01, gain: 0.28, filter: { type: 'bandpass', fromHz: 2800, toHz: 1800, q: 2.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.003, filterHz: 5200, filterType: 'bandpass', q: 3.6, gain: 0.28 },
    ],
  },
  'hud-ping': {
    tones: [
      { type: 'sine', fromHz: 1046, toHz: 1046, delaySec: 0, durationSec: 0.095, gain: 0.36, filter: { type: 'bandpass', fromHz: 2200, toHz: 1400, q: 1.8 } },
      { type: 'sine', fromHz: 1568, toHz: 1564, delaySec: 0.008, durationSec: 0.062, gain: 0.2, filter: { type: 'lowpass', fromHz: 3400, toHz: 1800, q: 1.0 } },
    ],
  },
} as const satisfies Readonly<Record<string, SoundRecipe>>

/** Identifier of a sound in Sigrid's built-in library. */
export type InteractionSoundName = keyof typeof SOUND_RECIPES

/** The sounds available to play directly or assign to UI events. */
export const INTERACTION_SOUNDS = Object.freeze(Object.keys(SOUND_RECIPES) as InteractionSoundName[])

export function isInteractionSoundName(value: unknown): value is InteractionSoundName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SOUND_RECIPES, value)
}

const RECORDED_EQUIVALENTS = {
  commit: 'commit',
  toggle: 'toggle',
  delete: 'delete',
  reject: 'reject',
  undo: 'undo',
  detent: 'detent',
  cue: 'cue',
  'felt-rise': 'commit',
  'felt-click': 'toggle',
  'felt-drop': 'delete',
  'felt-thud': 'reject',
  'felt-return': 'undo',
  'felt-tick': 'detent',
  'felt-ping': 'cue',
  'hud-lock': 'commit',
  'hud-switch': 'toggle',
  'hud-purge': 'delete',
  'hud-deny': 'reject',
  'hud-revert': 'undo',
  'hud-notch': 'detent',
  'hud-ping': 'cue',
} as const satisfies Record<InteractionSoundName, string>

/** Resolves saved procedural sound names to their equivalent in a recorded set. */
export function recordedSoundName(sound: InteractionSoundName) {
  return RECORDED_EQUIVALENTS[sound]
}
