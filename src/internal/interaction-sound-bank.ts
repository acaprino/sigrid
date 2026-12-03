// The built-in Web Audio sounds. An event can use any recipe in the bank, regardless of its default.
type ToneStep = {
  readonly type: OscillatorType
  readonly fromHz: number
  readonly toHz: number
  readonly delaySec: number
  readonly durationSec: number
  readonly gain: number
}

export const SOUND_RECIPES = {
  // Classic: short, distinct tonal gestures.
  commit: [
    { type: 'sine', fromHz: 440, toHz: 460, delaySec: 0, durationSec: 0.038, gain: 0.7 },
    { type: 'sine', fromHz: 620, toHz: 640, delaySec: 0.026, durationSec: 0.048, gain: 0.65 },
  ],
  toggle: [
    { type: 'sine', fromHz: 520, toHz: 720, delaySec: 0, durationSec: 0.03, gain: 0.65 },
  ],
  delete: [
    { type: 'sine', fromHz: 330, toHz: 175, delaySec: 0, durationSec: 0.068, gain: 0.7 },
  ],
  reject: [
    { type: 'triangle', fromHz: 210, toHz: 180, delaySec: 0, durationSec: 0.042, gain: 0.65 },
    { type: 'triangle', fromHz: 170, toHz: 140, delaySec: 0.046, durationSec: 0.05, gain: 0.65 },
  ],
  undo: [
    { type: 'sine', fromHz: 540, toHz: 520, delaySec: 0, durationSec: 0.038, gain: 0.65 },
    { type: 'sine', fromHz: 405, toHz: 390, delaySec: 0.032, durationSec: 0.052, gain: 0.65 },
  ],
  detent: [
    { type: 'sine', fromHz: 920, toHz: 540, delaySec: 0, durationSec: 0.016, gain: 0.42 },
  ],
  cue: [
    { type: 'sine', fromHz: 660, toHz: 660, delaySec: 0, durationSec: 0.072, gain: 0.5 },
  ],
  // Felt: quieter, lower, damped taps and tones.
  'felt-rise': [
    { type: 'sine', fromHz: 280, toHz: 320, delaySec: 0, durationSec: 0.034, gain: 0.55 },
    { type: 'sine', fromHz: 390, toHz: 445, delaySec: 0.033, durationSec: 0.042, gain: 0.46 },
  ],
  'felt-click': [
    { type: 'triangle', fromHz: 440, toHz: 250, delaySec: 0, durationSec: 0.025, gain: 0.42 },
  ],
  'felt-drop': [
    { type: 'sine', fromHz: 290, toHz: 190, delaySec: 0, durationSec: 0.068, gain: 0.55 },
  ],
  'felt-thud': [
    { type: 'triangle', fromHz: 235, toHz: 185, delaySec: 0, durationSec: 0.035, gain: 0.5 },
    { type: 'sine', fromHz: 215, toHz: 165, delaySec: 0.05, durationSec: 0.041, gain: 0.5 },
  ],
  'felt-return': [
    { type: 'sine', fromHz: 445, toHz: 390, delaySec: 0, durationSec: 0.035, gain: 0.46 },
    { type: 'sine', fromHz: 320, toHz: 280, delaySec: 0.033, durationSec: 0.044, gain: 0.55 },
  ],
  'felt-tick': [
    { type: 'sine', fromHz: 470, toHz: 310, delaySec: 0, durationSec: 0.014, gain: 0.3 },
  ],
  'felt-ping': [
    { type: 'sine', fromHz: 490, toHz: 485, delaySec: 0, durationSec: 0.075, gain: 0.42 },
    { type: 'sine', fromHz: 735, toHz: 735, delaySec: 0, durationSec: 0.033, gain: 0.12 },
  ],
} as const satisfies Readonly<Record<string, readonly ToneStep[]>>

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
} as const satisfies Record<InteractionSoundName, string>

/** Resolves saved procedural sound names to their equivalent in a recorded set. */
export function recordedSoundName(sound: InteractionSoundName) {
  return RECORDED_EQUIVALENTS[sound]
}
