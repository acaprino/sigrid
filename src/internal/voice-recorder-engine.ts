// Pure waveform math, level normalization, responsive bar sizing and speech simulation for `VoiceRecorder`.
// Adapted from Kokonut UI AI Voice 2.1.0 (MIT, https://kokonutui.com/r/ai-voice.json), credited in THIRD_PARTY.md.
// No React or DOM imports so it stays in the ground layer (`test/layers.test.ts`) and is directly unit-testable.

/** Width of one bar (`w-0.75` = 3px) plus the gap beside it (`gap-0.5` = 2px). */
export const VOICE_BAR_PITCH = 5
/** Bar count used before `ResizeObserver` measures the waveform viewport (SSR, tests). */
export const VOICE_DEFAULT_BARS = 48
/** Minimum and maximum bar counts across narrow mobile bars and wide desktop stages. */
export const VOICE_MIN_BARS = 18
export const VOICE_MAX_BARS = 200
/** Interval in milliseconds between incoming live samples while recording. */
export const VOICE_SAMPLE_MS = 70
/** Resting bar height scale (0..1) so silent segments remain calmly legible. */
export const VOICE_REST_LEVEL = 0.12
/** Container width threshold (px) below which `layout="auto"` switches to the mobile compact layout. */
export const VOICE_COMPACT_BELOW_PX = 400
/** Keyboard seek increments in review mode, in seconds (matching `AudioPlayer`). */
export const VOICE_SEEK_STEP = 5
export const VOICE_PAGE_STEP = 30

/** Clamps a raw level reading to `[0, 1]`; non-finite or missing readings become `0`. */
export function clampUnit(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

/** Clamps a level to the bar scale `[VOICE_REST_LEVEL, 1]`. */
export function clampBarLevel(value: number | undefined): number {
  return Math.max(VOICE_REST_LEVEL, clampUnit(value))
}

/** Clamps a playback duration or position to a finite non-negative number of seconds. */
export function clampSeconds(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0
}

/** How many bars fit cleanly across `widthPx`, bounded between `VOICE_MIN_BARS` and `VOICE_MAX_BARS`. */
export function barCountForWidth(widthPx: number): number {
  if (!Number.isFinite(widthPx) || widthPx <= 0) return VOICE_DEFAULT_BARS
  const count = Math.floor((widthPx + 2) / VOICE_BAR_PITCH)
  return Math.max(VOICE_MIN_BARS, Math.min(VOICE_MAX_BARS, count))
}

/** Calm static waveform shown while recording under reduced motion or when animations are disabled. */
export function stillVoiceLevels(count: number): number[] {
  const safe = Math.max(1, Math.floor(count))
  return Array.from({ length: safe }, (_, i) => 0.25 + 0.5 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)))
}

/** Squeezes a recorded take of arbitrary length into `count` bars, keeping each slice's peak. */
export function condenseVoiceLevels(take: readonly number[], count: number): number[] {
  const safe = Math.max(1, Math.floor(count))
  if (take.length === 0) return stillVoiceLevels(safe)
  return Array.from({ length: safe }, (_, i) => {
    const from = Math.floor((i / safe) * take.length)
    const to = Math.max(from + 1, Math.floor(((i + 1) / safe) * take.length))
    let peak = VOICE_REST_LEVEL
    for (let k = from; k < to && k < take.length; k += 1) {
      const level = clampBarLevel(take[k])
      if (level > peak) peak = level
    }
    return peak
  })
}

/**
 * Discrete edge opacity for scrolling bars during recording (oldest edge fades smoothly in three steps, newest edge
 * enters softly), avoiding CSS `linear-gradient` masks while keeping the live waveform calm.
 */
export function recordingEdgeOpacity(index: number, count: number, rtl = false): number {
  if (count <= 2) return 1
  const fromStart = rtl ? count - 1 - index : index
  const ratio = fromStart / (count - 1)
  if (ratio < 0.06) return 0.22
  if (ratio < 0.13) return 0.5
  if (ratio < 0.2) return 0.78
  if (ratio > 0.96) return 0.45
  if (ratio > 0.92) return 0.75
  return 1
}

/**
 * Opt-in speech-like level generator for demos and previews without a live microphone: syllables at ~4–5 Hz grouped
 * into natural phrases with short pauses between them.
 */
export function createVoiceSimulator(): (timeMs: number) => number {
  let speaking = false
  let switchAt = 0
  let gate = 0
  return (timeMs: number) => {
    if (timeMs >= switchAt) {
      speaking = !speaking
      switchAt = timeMs + (speaking ? 700 + Math.random() * 1600 : 180 + Math.random() * 500)
    }
    gate += ((speaking ? 1 : 0) - gate) * 0.35
    const t = timeMs / 1000
    const syllable = Math.abs(Math.sin(t * Math.PI * 4.4 + Math.sin(t * 1.7) * 2))
    const grain = 0.65 + Math.random() * 0.35
    return VOICE_REST_LEVEL + gate * syllable * grain * (1 - VOICE_REST_LEVEL)
  }
}

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const

/** Picks the best audio MIME type supported by `MediaRecorder` in the current browser, if any. */
export function preferredAudioMimeType(requested?: string): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return requested
  if (requested && MediaRecorder.isTypeSupported(requested)) return requested
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate
  }
  return undefined
}
