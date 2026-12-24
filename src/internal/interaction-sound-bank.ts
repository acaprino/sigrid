// The built-in Web Audio micro-acoustic bank: filtered tonal partials paired with short filtered impulse transients
// across seven cohesive acoustic packs (Precision default, Felt studio damper, Telemetry optics, Mechanical keyswitch,
// Warm organic marimba/ceramic, Editorial archival paper, and Chrono stopwatch snap).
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
  /** Duration in seconds for the pitch glide from `fromHz` to `toHz`. Absent: glides across `durationSec`. */
  readonly pitchSec?: number | undefined
  /** Linear attack ramp in seconds. Absent: `min(0.0025, durationSec * 0.2)`. */
  readonly attackSec?: number | undefined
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
  // Precision (default): crisp studio glass-ceramic micro-pops with damped harmonic intervals.
  commit: {
    tones: [
      { type: 'sine', fromHz: 430, toHz: 587, delaySec: 0, durationSec: 0.042, pitchSec: 0.014, attackSec: 0.0012, gain: 0.56, filter: { type: 'lowpass', fromHz: 3200, toHz: 1500, q: 0.8 } },
      { type: 'triangle', fromHz: 880, toHz: 892, delaySec: 0.022, durationSec: 0.056, pitchSec: 0.018, attackSec: 0.0015, gain: 0.46, filter: { type: 'lowpass', fromHz: 3400, toHz: 1400, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 3100, filterType: 'bandpass', q: 2.2, gain: 0.24 },
    ],
  },
  toggle: {
    tones: [
      { type: 'triangle', fromHz: 700, toHz: 1060, delaySec: 0, durationSec: 0.028, pitchSec: 0.011, attackSec: 0.0008, gain: 0.5, filter: { type: 'lowpass', fromHz: 3100, toHz: 1500, q: 1.1 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 2800, filterType: 'bandpass', q: 2.4, gain: 0.34 },
    ],
  },
  delete: {
    tones: [
      { type: 'triangle', fromHz: 260, toHz: 118, delaySec: 0, durationSec: 0.068, pitchSec: 0.044, attackSec: 0.0015, gain: 0.62, filter: { type: 'lowpass', fromHz: 780, toHz: 240, q: 0.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.009, filterHz: 620, filterType: 'lowpass', q: 0.7, gain: 0.28 },
    ],
  },
  reject: {
    tones: [
      { type: 'triangle', fromHz: 320, toHz: 196, delaySec: 0, durationSec: 0.046, pitchSec: 0.022, attackSec: 0.0012, gain: 0.58, filter: { type: 'lowpass', fromHz: 720, toHz: 290, q: 1.1 } },
      { type: 'triangle', fromHz: 240, toHz: 156, delaySec: 0.056, durationSec: 0.058, pitchSec: 0.026, attackSec: 0.0012, gain: 0.58, filter: { type: 'lowpass', fromHz: 580, toHz: 240, q: 1.1 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1200, filterType: 'bandpass', q: 1.8, gain: 0.2 },
      { delaySec: 0.056, durationSec: 0.005, filterHz: 940, filterType: 'bandpass', q: 1.8, gain: 0.2 },
    ],
  },
  undo: {
    tones: [
      { type: 'sine', fromHz: 740, toHz: 698, delaySec: 0, durationSec: 0.038, pitchSec: 0.015, attackSec: 0.0015, gain: 0.5, filter: { type: 'lowpass', fromHz: 2600, toHz: 1300, q: 0.8 } },
      { type: 'sine', fromHz: 554, toHz: 523, delaySec: 0.028, durationSec: 0.058, pitchSec: 0.018, attackSec: 0.0015, gain: 0.52, filter: { type: 'lowpass', fromHz: 2200, toHz: 1100, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 2200, filterType: 'bandpass', q: 2.0, gain: 0.16 },
    ],
  },
  detent: {
    tones: [
      { type: 'sine', fromHz: 1280, toHz: 740, delaySec: 0, durationSec: 0.014, pitchSec: 0.009, attackSec: 0.0007, gain: 0.34, filter: { type: 'bandpass', fromHz: 1900, toHz: 1100, q: 1.4 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3600, filterType: 'bandpass', q: 3.0, gain: 0.32 },
    ],
  },
  cue: {
    tones: [
      { type: 'sine', fromHz: 784, toHz: 784, delaySec: 0, durationSec: 0.095, attackSec: 0.002, gain: 0.44, filter: { type: 'lowpass', fromHz: 2600, toHz: 1400, q: 0.8 } },
      { type: 'sine', fromHz: 1176, toHz: 1176, delaySec: 0.044, durationSec: 0.115, attackSec: 0.002, gain: 0.36, filter: { type: 'lowpass', fromHz: 3200, toHz: 1600, q: 0.8 } },
    ],
  },

  // Focus / Felt: warm, matte, studio-damped wooden taps and muted harmonic tones (ADHD calm).
  'felt-rise': {
    tones: [
      { type: 'sine', fromHz: 294, toHz: 330, delaySec: 0, durationSec: 0.042, pitchSec: 0.018, attackSec: 0.003, gain: 0.48, filter: { type: 'lowpass', fromHz: 1100, toHz: 700, q: 0.7 } },
      { type: 'sine', fromHz: 440, toHz: 466, delaySec: 0.032, durationSec: 0.054, pitchSec: 0.02, attackSec: 0.003, gain: 0.4, filter: { type: 'lowpass', fromHz: 1200, toHz: 740, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 1100, filterType: 'lowpass', q: 0.7, gain: 0.14 },
    ],
  },
  'felt-click': {
    tones: [
      { type: 'triangle', fromHz: 420, toHz: 245, delaySec: 0, durationSec: 0.026, pitchSec: 0.012, attackSec: 0.002, gain: 0.42, filter: { type: 'lowpass', fromHz: 1150, toHz: 540, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.007, filterHz: 1400, filterType: 'bandpass', q: 1.5, gain: 0.22 },
    ],
  },
  'felt-drop': {
    tones: [
      { type: 'sine', fromHz: 270, toHz: 168, delaySec: 0, durationSec: 0.072, pitchSec: 0.042, attackSec: 0.003, gain: 0.52, filter: { type: 'lowpass', fromHz: 680, toHz: 320, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.01, filterHz: 520, filterType: 'lowpass', q: 0.7, gain: 0.18 },
    ],
  },
  'felt-thud': {
    tones: [
      { type: 'triangle', fromHz: 215, toHz: 162, delaySec: 0, durationSec: 0.04, pitchSec: 0.02, attackSec: 0.0025, gain: 0.46, filter: { type: 'lowpass', fromHz: 460, toHz: 240, q: 0.9 } },
      { type: 'sine', fromHz: 185, toHz: 138, delaySec: 0.054, durationSec: 0.048, pitchSec: 0.024, attackSec: 0.0025, gain: 0.46, filter: { type: 'lowpass', fromHz: 420, toHz: 220, q: 0.9 } },
    ],
  },
  'felt-return': {
    tones: [
      { type: 'sine', fromHz: 440, toHz: 392, delaySec: 0, durationSec: 0.04, pitchSec: 0.018, attackSec: 0.003, gain: 0.44, filter: { type: 'lowpass', fromHz: 1150, toHz: 700, q: 0.7 } },
      { type: 'sine', fromHz: 330, toHz: 294, delaySec: 0.032, durationSec: 0.052, pitchSec: 0.02, attackSec: 0.003, gain: 0.48, filter: { type: 'lowpass', fromHz: 980, toHz: 620, q: 0.7 } },
    ],
  },
  'felt-tick': {
    tones: [
      { type: 'sine', fromHz: 510, toHz: 310, delaySec: 0, durationSec: 0.015, pitchSec: 0.009, attackSec: 0.0015, gain: 0.28, filter: { type: 'lowpass', fromHz: 1300, toHz: 700, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1600, filterType: 'bandpass', q: 1.8, gain: 0.2 },
    ],
  },
  'felt-ping': {
    tones: [
      { type: 'sine', fromHz: 494, toHz: 494, delaySec: 0, durationSec: 0.09, attackSec: 0.004, gain: 0.4, filter: { type: 'lowpass', fromHz: 1400, toHz: 840, q: 0.8 } },
      { type: 'sine', fromHz: 740, toHz: 740, delaySec: 0.042, durationSec: 0.095, attackSec: 0.004, gain: 0.26, filter: { type: 'lowpass', fromHz: 1600, toHz: 960, q: 0.8 } },
    ],
  },

  // Telemetry: cyber-tactical optic chimes and precision relay ticks.
  'telemetry-lock': {
    tones: [
      { type: 'sine', fromHz: 880, toHz: 904, delaySec: 0, durationSec: 0.028, pitchSec: 0.01, attackSec: 0.0008, gain: 0.46, filter: { type: 'bandpass', fromHz: 2200, toHz: 1600, q: 1.6 } },
      { type: 'sine', fromHz: 1318, toHz: 1326, delaySec: 0.022, durationSec: 0.058, pitchSec: 0.014, attackSec: 0.001, gain: 0.42, filter: { type: 'lowpass', fromHz: 3800, toHz: 1900, q: 1.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 4400, filterType: 'bandpass', q: 3.2, gain: 0.28 },
    ],
  },
  'telemetry-switch': {
    tones: [
      { type: 'triangle', fromHz: 980, toHz: 1480, delaySec: 0, durationSec: 0.02, pitchSec: 0.009, attackSec: 0.0007, gain: 0.44, filter: { type: 'bandpass', fromHz: 2400, toHz: 3200, q: 1.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 4200, filterType: 'highpass', q: 1.4, gain: 0.28 },
    ],
  },
  'telemetry-purge': {
    tones: [
      { type: 'sawtooth', fromHz: 320, toHz: 112, delaySec: 0, durationSec: 0.064, pitchSec: 0.038, attackSec: 0.001, gain: 0.42, filter: { type: 'lowpass', fromHz: 1200, toHz: 220, q: 2.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.014, filterHz: 1400, filterType: 'bandpass', q: 1.4, gain: 0.24 },
    ],
  },
  'telemetry-deny': {
    tones: [
      { type: 'sawtooth', fromHz: 220, toHz: 196, delaySec: 0, durationSec: 0.036, pitchSec: 0.018, attackSec: 0.001, gain: 0.4, filter: { type: 'bandpass', fromHz: 680, toHz: 420, q: 2.2 } },
      { type: 'sawtooth', fromHz: 165, toHz: 142, delaySec: 0.044, durationSec: 0.048, pitchSec: 0.022, attackSec: 0.001, gain: 0.42, filter: { type: 'bandpass', fromHz: 540, toHz: 320, q: 2.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1600, filterType: 'bandpass', q: 2.5, gain: 0.2 },
    ],
  },
  'telemetry-revert': {
    tones: [
      { type: 'sine', fromHz: 1174, toHz: 1110, delaySec: 0, durationSec: 0.028, pitchSec: 0.012, attackSec: 0.001, gain: 0.42, filter: { type: 'lowpass', fromHz: 3200, toHz: 1700, q: 1.1 } },
      { type: 'sine', fromHz: 880, toHz: 830, delaySec: 0.024, durationSec: 0.052, pitchSec: 0.015, attackSec: 0.001, gain: 0.44, filter: { type: 'lowpass', fromHz: 2600, toHz: 1400, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3600, filterType: 'bandpass', q: 2.6, gain: 0.2 },
    ],
  },
  'telemetry-notch': {
    tones: [
      { type: 'sine', fromHz: 1760, toHz: 1040, delaySec: 0, durationSec: 0.01, pitchSec: 0.007, attackSec: 0.0006, gain: 0.28, filter: { type: 'bandpass', fromHz: 2800, toHz: 1800, q: 2.2 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.003, filterHz: 5200, filterType: 'bandpass', q: 3.6, gain: 0.28 },
    ],
  },
  'telemetry-ping': {
    tones: [
      { type: 'sine', fromHz: 1046, toHz: 1046, delaySec: 0, durationSec: 0.095, attackSec: 0.0015, gain: 0.36, filter: { type: 'bandpass', fromHz: 2200, toHz: 1400, q: 1.8 } },
      { type: 'sine', fromHz: 1568, toHz: 1564, delaySec: 0.008, durationSec: 0.062, attackSec: 0.0015, gain: 0.2, filter: { type: 'lowpass', fromHz: 3400, toHz: 1800, q: 1.0 } },
    ],
  },

  // Mechanical: dry mechanical workstation keyswitch and damped brass relay character (tight 10-110 ms).
  'mechanical-commit': {
    tones: [
      { type: 'triangle', fromHz: 360, toHz: 520, delaySec: 0, durationSec: 0.032, pitchSec: 0.009, attackSec: 0.0007, gain: 0.52, filter: { type: 'bandpass', fromHz: 1400, toHz: 920, q: 1.3 } },
      { type: 'sine', fromHz: 1560, toHz: 1520, delaySec: 0.016, durationSec: 0.038, pitchSec: 0.012, attackSec: 0.0008, gain: 0.24, filter: { type: 'lowpass', fromHz: 2800, toHz: 1400, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 2900, filterType: 'bandpass', q: 2.8, gain: 0.36 },
      { delaySec: 0.016, durationSec: 0.004, filterHz: 1900, filterType: 'bandpass', q: 2.2, gain: 0.22 },
    ],
  },
  'mechanical-toggle': {
    tones: [
      { type: 'triangle', fromHz: 840, toHz: 1320, delaySec: 0, durationSec: 0.02, pitchSec: 0.008, attackSec: 0.0006, gain: 0.46, filter: { type: 'bandpass', fromHz: 2600, toHz: 1800, q: 1.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 3800, filterType: 'bandpass', q: 3.1, gain: 0.38 },
    ],
  },
  'mechanical-delete': {
    tones: [
      { type: 'triangle', fromHz: 290, toHz: 135, delaySec: 0, durationSec: 0.056, pitchSec: 0.032, attackSec: 0.0009, gain: 0.58, filter: { type: 'lowpass', fromHz: 940, toHz: 260, q: 1.1 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.008, filterHz: 1100, filterType: 'bandpass', q: 1.6, gain: 0.34 },
    ],
  },
  'mechanical-reject': {
    tones: [
      { type: 'triangle', fromHz: 260, toHz: 208, delaySec: 0, durationSec: 0.036, pitchSec: 0.014, attackSec: 0.0008, gain: 0.52, filter: { type: 'bandpass', fromHz: 780, toHz: 460, q: 1.6 } },
      { type: 'triangle', fromHz: 210, toHz: 168, delaySec: 0.048, durationSec: 0.044, pitchSec: 0.018, attackSec: 0.0008, gain: 0.52, filter: { type: 'bandpass', fromHz: 640, toHz: 380, q: 1.6 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 1800, filterType: 'bandpass', q: 2.4, gain: 0.24 },
      { delaySec: 0.048, durationSec: 0.004, filterHz: 1400, filterType: 'bandpass', q: 2.4, gain: 0.24 },
    ],
  },
  'mechanical-undo': {
    tones: [
      { type: 'triangle', fromHz: 660, toHz: 440, delaySec: 0, durationSec: 0.034, pitchSec: 0.014, attackSec: 0.0008, gain: 0.46, filter: { type: 'lowpass', fromHz: 2100, toHz: 1000, q: 1.0 } },
      { type: 'sine', fromHz: 440, toHz: 392, delaySec: 0.024, durationSec: 0.042, pitchSec: 0.016, attackSec: 0.0008, gain: 0.44, filter: { type: 'lowpass', fromHz: 1600, toHz: 860, q: 0.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 2500, filterType: 'bandpass', q: 2.6, gain: 0.24 },
    ],
  },
  'mechanical-detent': {
    tones: [
      { type: 'sine', fromHz: 1480, toHz: 920, delaySec: 0, durationSec: 0.01, pitchSec: 0.006, attackSec: 0.0005, gain: 0.3, filter: { type: 'bandpass', fromHz: 2400, toHz: 1500, q: 2.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.003, filterHz: 4400, filterType: 'bandpass', q: 3.4, gain: 0.34 },
    ],
  },
  'mechanical-cue': {
    tones: [
      { type: 'sine', fromHz: 1046, toHz: 1046, delaySec: 0, durationSec: 0.088, attackSec: 0.001, gain: 0.4, filter: { type: 'lowpass', fromHz: 3000, toHz: 1500, q: 1.0 } },
      { type: 'sine', fromHz: 2093, toHz: 2088, delaySec: 0, durationSec: 0.032, attackSec: 0.0008, gain: 0.16, filter: { type: 'bandpass', fromHz: 2600, toHz: 1800, q: 1.5 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.003, filterHz: 3600, filterType: 'bandpass', q: 3.0, gain: 0.16 },
    ],
  },

  // Warm: rounded rosewood marimba and ceramic pebble pops with buoyant Codex-like micro-melodies.
  'warm-commit': {
    tones: [
      { type: 'sine', fromHz: 415, toHz: 587, delaySec: 0, durationSec: 0.056, pitchSec: 0.015, attackSec: 0.0014, gain: 0.56, filter: { type: 'lowpass', fromHz: 2400, toHz: 1200, q: 0.7 } },
      { type: 'sine', fromHz: 1175, toHz: 1165, delaySec: 0.002, durationSec: 0.022, pitchSec: 0.012, attackSec: 0.001, gain: 0.18, filter: { type: 'lowpass', fromHz: 2600, toHz: 1400, q: 0.8 } },
      { type: 'sine', fromHz: 880, toHz: 880, delaySec: 0.026, durationSec: 0.068, attackSec: 0.0018, gain: 0.42, filter: { type: 'lowpass', fromHz: 2200, toHz: 1100, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1900, filterType: 'bandpass', q: 1.8, gain: 0.16 },
    ],
  },
  'warm-toggle': {
    tones: [
      { type: 'sine', fromHz: 540, toHz: 860, delaySec: 0, durationSec: 0.034, pitchSec: 0.014, attackSec: 0.001, gain: 0.5, filter: { type: 'lowpass', fromHz: 2600, toHz: 1400, q: 0.8 } },
      { type: 'sine', fromHz: 2180, toHz: 1960, delaySec: 0, durationSec: 0.014, pitchSec: 0.009, attackSec: 0.0008, gain: 0.18, filter: { type: 'bandpass', fromHz: 2400, toHz: 1600, q: 1.4 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 2400, filterType: 'bandpass', q: 2.0, gain: 0.2 },
    ],
  },
  'warm-delete': {
    tones: [
      { type: 'sine', fromHz: 370, toHz: 178, delaySec: 0, durationSec: 0.072, pitchSec: 0.042, attackSec: 0.0018, gain: 0.56, filter: { type: 'lowpass', fromHz: 1100, toHz: 380, q: 0.8 } },
      { type: 'triangle', fromHz: 740, toHz: 390, delaySec: 0, durationSec: 0.024, pitchSec: 0.018, attackSec: 0.0015, gain: 0.14, filter: { type: 'lowpass', fromHz: 1200, toHz: 520, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.008, filterHz: 780, filterType: 'lowpass', q: 0.7, gain: 0.16 },
    ],
  },
  'warm-reject': {
    tones: [
      { type: 'sine', fromHz: 320, toHz: 248, delaySec: 0, durationSec: 0.048, pitchSec: 0.02, attackSec: 0.0016, gain: 0.52, filter: { type: 'lowpass', fromHz: 960, toHz: 420, q: 0.8 } },
      { type: 'sine', fromHz: 262, toHz: 198, delaySec: 0.062, durationSec: 0.06, pitchSec: 0.024, attackSec: 0.0016, gain: 0.52, filter: { type: 'lowpass', fromHz: 820, toHz: 360, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.005, filterHz: 1300, filterType: 'bandpass', q: 1.6, gain: 0.14 },
      { delaySec: 0.062, durationSec: 0.005, filterHz: 1050, filterType: 'bandpass', q: 1.6, gain: 0.14 },
    ],
  },
  'warm-undo': {
    tones: [
      { type: 'sine', fromHz: 659, toHz: 587, delaySec: 0, durationSec: 0.044, pitchSec: 0.016, attackSec: 0.0016, gain: 0.48, filter: { type: 'lowpass', fromHz: 2100, toHz: 1100, q: 0.7 } },
      { type: 'sine', fromHz: 494, toHz: 440, delaySec: 0.032, durationSec: 0.062, pitchSec: 0.02, attackSec: 0.0018, gain: 0.5, filter: { type: 'lowpass', fromHz: 1800, toHz: 960, q: 0.7 } },
    ],
  },
  'warm-detent': {
    tones: [
      { type: 'sine', fromHz: 920, toHz: 610, delaySec: 0, durationSec: 0.014, pitchSec: 0.009, attackSec: 0.0009, gain: 0.32, filter: { type: 'lowpass', fromHz: 2200, toHz: 1100, q: 0.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 2600, filterType: 'bandpass', q: 2.2, gain: 0.18 },
    ],
  },
  'warm-cue': {
    tones: [
      { type: 'sine', fromHz: 784, toHz: 784, delaySec: 0, durationSec: 0.1, attackSec: 0.002, gain: 0.44, filter: { type: 'lowpass', fromHz: 2600, toHz: 1300, q: 0.7 } },
      { type: 'sine', fromHz: 1175, toHz: 1175, delaySec: 0.046, durationSec: 0.135, attackSec: 0.002, gain: 0.38, filter: { type: 'lowpass', fromHz: 3000, toHz: 1500, q: 0.7 } },
      { type: 'sine', fromHz: 2349, toHz: 2349, delaySec: 0.046, durationSec: 0.044, attackSec: 0.0015, gain: 0.12, filter: { type: 'lowpass', fromHz: 3400, toHz: 1800, q: 0.8 } },
    ],
  },

  // Editorial: archival paper flicks, fountain-pen nib taps, and quiet chamber-piano harmonics.
  'editorial-commit': {
    tones: [
      { type: 'sine', fromHz: 440, toHz: 440, delaySec: 0, durationSec: 0.058, attackSec: 0.003, gain: 0.46, filter: { type: 'lowpass', fromHz: 1900, toHz: 980, q: 0.7 } },
      { type: 'sine', fromHz: 659, toHz: 659, delaySec: 0.022, durationSec: 0.074, attackSec: 0.003, gain: 0.38, filter: { type: 'lowpass', fromHz: 2100, toHz: 1100, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.007, filterHz: 2200, filterType: 'bandpass', q: 1.5, gain: 0.15 },
    ],
  },
  'editorial-toggle': {
    tones: [
      { type: 'sine', fromHz: 620, toHz: 840, delaySec: 0, durationSec: 0.028, pitchSec: 0.012, attackSec: 0.0015, gain: 0.38, filter: { type: 'lowpass', fromHz: 2100, toHz: 1200, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.008, filterHz: 3100, filterType: 'bandpass', q: 1.7, gain: 0.22 },
    ],
  },
  'editorial-delete': {
    tones: [
      { type: 'sine', fromHz: 320, toHz: 185, delaySec: 0, durationSec: 0.068, pitchSec: 0.036, attackSec: 0.003, gain: 0.44, filter: { type: 'lowpass', fromHz: 920, toHz: 380, q: 0.7 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.018, filterHz: 1200, filterType: 'bandpass', q: 1.1, gain: 0.2 },
    ],
  },
  'editorial-reject': {
    tones: [
      { type: 'triangle', fromHz: 220, toHz: 196, delaySec: 0, durationSec: 0.044, pitchSec: 0.02, attackSec: 0.003, gain: 0.42, filter: { type: 'lowpass', fromHz: 620, toHz: 300, q: 0.8 } },
      { type: 'sine', fromHz: 196, toHz: 174, delaySec: 0.058, durationSec: 0.056, pitchSec: 0.024, attackSec: 0.003, gain: 0.44, filter: { type: 'lowpass', fromHz: 540, toHz: 260, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.006, filterHz: 950, filterType: 'lowpass', q: 0.7, gain: 0.12 },
    ],
  },
  'editorial-undo': {
    tones: [
      { type: 'sine', fromHz: 587, toHz: 587, delaySec: 0, durationSec: 0.046, attackSec: 0.0035, gain: 0.42, filter: { type: 'lowpass', fromHz: 1800, toHz: 960, q: 0.7 } },
      { type: 'sine', fromHz: 440, toHz: 440, delaySec: 0.034, durationSec: 0.064, attackSec: 0.0035, gain: 0.44, filter: { type: 'lowpass', fromHz: 1500, toHz: 820, q: 0.7 } },
    ],
  },
  'editorial-detent': {
    tones: [
      { type: 'sine', fromHz: 1080, toHz: 720, delaySec: 0, durationSec: 0.012, pitchSec: 0.008, attackSec: 0.001, gain: 0.24, filter: { type: 'lowpass', fromHz: 2000, toHz: 1100, q: 0.8 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 2900, filterType: 'bandpass', q: 2.0, gain: 0.16 },
    ],
  },
  'editorial-cue': {
    tones: [
      { type: 'sine', fromHz: 659, toHz: 659, delaySec: 0, durationSec: 0.11, attackSec: 0.004, gain: 0.38, filter: { type: 'lowpass', fromHz: 2000, toHz: 1000, q: 0.7 } },
      { type: 'sine', fromHz: 988, toHz: 988, delaySec: 0.038, durationSec: 0.135, attackSec: 0.004, gain: 0.3, filter: { type: 'lowpass', fromHz: 2400, toHz: 1200, q: 0.7 } },
    ],
  },

  // Chrono: taut stopwatch bezel clicks, carbon-fiber snaps, and crisp athletic split chimes.
  'chrono-commit': {
    tones: [
      { type: 'triangle', fromHz: 523, toHz: 659, delaySec: 0, durationSec: 0.036, pitchSec: 0.01, attackSec: 0.0007, gain: 0.54, filter: { type: 'lowpass', fromHz: 3400, toHz: 1700, q: 1.0 } },
      { type: 'sine', fromHz: 1046, toHz: 1054, delaySec: 0.02, durationSec: 0.06, pitchSec: 0.012, attackSec: 0.0008, gain: 0.46, filter: { type: 'lowpass', fromHz: 3800, toHz: 1900, q: 1.0 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3800, filterType: 'bandpass', q: 2.8, gain: 0.32 },
    ],
  },
  'chrono-toggle': {
    tones: [
      { type: 'triangle', fromHz: 920, toHz: 1460, delaySec: 0, durationSec: 0.022, pitchSec: 0.009, attackSec: 0.0006, gain: 0.48, filter: { type: 'bandpass', fromHz: 2800, toHz: 1900, q: 1.5 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3900, filterType: 'bandpass', q: 2.9, gain: 0.34 },
    ],
  },
  'chrono-delete': {
    tones: [
      { type: 'triangle', fromHz: 340, toHz: 130, delaySec: 0, durationSec: 0.054, pitchSec: 0.034, attackSec: 0.0009, gain: 0.58, filter: { type: 'lowpass', fromHz: 1100, toHz: 280, q: 1.1 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.009, filterHz: 1250, filterType: 'bandpass', q: 1.5, gain: 0.3 },
    ],
  },
  'chrono-reject': {
    tones: [
      { type: 'triangle', fromHz: 280, toHz: 210, delaySec: 0, durationSec: 0.038, pitchSec: 0.016, attackSec: 0.0008, gain: 0.56, filter: { type: 'lowpass', fromHz: 980, toHz: 380, q: 1.3 } },
      { type: 'triangle', fromHz: 230, toHz: 165, delaySec: 0.046, durationSec: 0.046, pitchSec: 0.018, attackSec: 0.0008, gain: 0.56, filter: { type: 'lowpass', fromHz: 820, toHz: 320, q: 1.3 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 1600, filterType: 'bandpass', q: 2.2, gain: 0.24 },
      { delaySec: 0.046, durationSec: 0.004, filterHz: 1300, filterType: 'bandpass', q: 2.2, gain: 0.24 },
    ],
  },
  'chrono-undo': {
    tones: [
      { type: 'sine', fromHz: 880, toHz: 660, delaySec: 0, durationSec: 0.03, pitchSec: 0.012, attackSec: 0.0008, gain: 0.46, filter: { type: 'lowpass', fromHz: 2800, toHz: 1400, q: 1.0 } },
      { type: 'sine', fromHz: 660, toHz: 523, delaySec: 0.024, durationSec: 0.048, pitchSec: 0.014, attackSec: 0.0008, gain: 0.48, filter: { type: 'lowpass', fromHz: 2400, toHz: 1200, q: 0.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.004, filterHz: 3000, filterType: 'bandpass', q: 2.4, gain: 0.22 },
    ],
  },
  'chrono-detent': {
    tones: [
      { type: 'sine', fromHz: 1620, toHz: 980, delaySec: 0, durationSec: 0.01, pitchSec: 0.006, attackSec: 0.0005, gain: 0.32, filter: { type: 'bandpass', fromHz: 2700, toHz: 1700, q: 1.9 } },
    ],
    noise: [
      { delaySec: 0, durationSec: 0.003, filterHz: 4800, filterType: 'bandpass', q: 3.4, gain: 0.32 },
    ],
  },
  'chrono-cue': {
    tones: [
      { type: 'sine', fromHz: 880, toHz: 880, delaySec: 0, durationSec: 0.088, attackSec: 0.0012, gain: 0.44, filter: { type: 'lowpass', fromHz: 3000, toHz: 1600, q: 0.9 } },
      { type: 'sine', fromHz: 1318, toHz: 1318, delaySec: 0.038, durationSec: 0.115, attackSec: 0.0012, gain: 0.4, filter: { type: 'lowpass', fromHz: 3600, toHz: 1800, q: 0.9 } },
      { type: 'sine', fromHz: 2637, toHz: 2637, delaySec: 0.038, durationSec: 0.036, attackSec: 0.001, gain: 0.12, filter: { type: 'lowpass', fromHz: 4200, toHz: 2200, q: 1.0 } },
    ],
  },
} as const satisfies Readonly<Record<string, SoundRecipe>>

/** Identifier of a sound in Sigrid's built-in library. */
export type InteractionSoundName = keyof typeof SOUND_RECIPES

/** The sounds available to play directly or assign to UI events. */
export const INTERACTION_SOUNDS = /* @__PURE__ */ (() => Object.freeze(Object.keys(SOUND_RECIPES) as InteractionSoundName[]))()

export function isInteractionSoundName(value: unknown): value is InteractionSoundName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SOUND_RECIPES, value)
}

/** Curated acoustic sound-pack identifiers, orthogonal to themes. */
export const INTERACTION_SOUND_PACK_IDS = ['precision', 'telemetry', 'mechanical', 'chrono', 'felt', 'warm', 'editorial'] as const

/** Identifier of one of Sigrid's seven procedural Web Audio sound packs. */
export type InteractionSoundPackId = (typeof INTERACTION_SOUND_PACK_IDS)[number]

/** True when `value` names one of Sigrid's built-in acoustic sound packs. */
export function isInteractionSoundPackId(value: unknown): value is InteractionSoundPackId {
  return typeof value === 'string' && (INTERACTION_SOUND_PACK_IDS as readonly string[]).includes(value)
}

type SoundCueKey = 'commit' | 'toggle' | 'delete' | 'reject' | 'undo' | 'detent' | 'cue'

/** Complete seven-cue sound mapping for every Sigrid procedural sound pack. */
export const INTERACTION_SOUND_PACKS: Readonly<Record<InteractionSoundPackId, Readonly<Record<SoundCueKey, InteractionSoundName>>>> = {
  precision: {
    commit: 'commit',
    toggle: 'toggle',
    delete: 'delete',
    reject: 'reject',
    undo: 'undo',
    detent: 'detent',
    cue: 'cue',
  },
  telemetry: {
    commit: 'telemetry-lock',
    toggle: 'telemetry-switch',
    delete: 'telemetry-purge',
    reject: 'telemetry-deny',
    undo: 'telemetry-revert',
    detent: 'telemetry-notch',
    cue: 'telemetry-ping',
  },
  mechanical: {
    commit: 'mechanical-commit',
    toggle: 'mechanical-toggle',
    delete: 'mechanical-delete',
    reject: 'mechanical-reject',
    undo: 'mechanical-undo',
    detent: 'mechanical-detent',
    cue: 'mechanical-cue',
  },
  chrono: {
    commit: 'chrono-commit',
    toggle: 'chrono-toggle',
    delete: 'chrono-delete',
    reject: 'chrono-reject',
    undo: 'chrono-undo',
    detent: 'chrono-detent',
    cue: 'chrono-cue',
  },
  felt: {
    commit: 'felt-rise',
    toggle: 'felt-click',
    delete: 'felt-drop',
    reject: 'felt-thud',
    undo: 'felt-return',
    detent: 'felt-tick',
    cue: 'felt-ping',
  },
  warm: {
    commit: 'warm-commit',
    toggle: 'warm-toggle',
    delete: 'warm-delete',
    reject: 'warm-reject',
    undo: 'warm-undo',
    detent: 'warm-detent',
    cue: 'warm-cue',
  },
  editorial: {
    commit: 'editorial-commit',
    toggle: 'editorial-toggle',
    delete: 'editorial-delete',
    reject: 'editorial-reject',
    undo: 'editorial-undo',
    detent: 'editorial-detent',
    cue: 'editorial-cue',
  },
}

/** Returns the default built-in sound for one cue in a given sound pack (or `'precision'` when omitted). */
export function interactionSoundFor(pack: InteractionSoundPackId | undefined, cue: SoundCueKey): InteractionSoundName {
  return INTERACTION_SOUND_PACKS[pack ?? 'precision'][cue]
}
