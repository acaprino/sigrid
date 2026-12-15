// @vitest-environment node
// Pure audio peak, turntable physics and voice-recorder waveform math contracts.
// Interactive Transcript, Dictation, AudioPlayer, TurntablePlayer and VoiceRecorder E2E coverage lives in
// `test/browser/components/attachments-voice.spec.ts` and `test/browser/components/media.spec.ts`.
import { describe, expect, test } from 'vitest'
import { peaksOf } from '../src/internal/audio-peaks'
import {
  VOICE_DEFAULT_BARS,
  VOICE_MAX_BARS,
  VOICE_MIN_BARS,
  VOICE_REST_LEVEL,
  barCountForWidth,
  clampBarLevel,
  clampSeconds,
  condenseVoiceLevels,
  recordingEdgeOpacity,
  stillVoiceLevels,
} from '../src/internal/voice-recorder-engine'
import {
  TURNTABLE_CRUISE,
  barLevel,
  createTurntableEngine,
  dampOverdrag,
  formatRpmValue,
  integrateDisc,
  scrubGain,
  trackRate,
} from '../src/internal/turntable-engine'

describe('voice and audio pure engine contracts', () => {
  test('peaksOf extracts the loudest absolute amplitude per bucket across channels', () => {
    expect(peaksOf([new Float32Array([0, 0.5, -0.25, 0.1]), new Float32Array([0.1, 0, 0, -1])], 2)).toEqual([0.5, 1])
  })

  test('turntable disc physics maintain 1:1 cruise, nonlinear flick gain, bounded overdrag and spin-up/down', () => {
    expect(scrubGain(TURNTABLE_CRUISE)).toBe(1)
    expect(scrubGain(TURNTABLE_CRUISE * 3)).toBeGreaterThan(3)
    expect(trackRate(TURNTABLE_CRUISE)).toBe(1)
    expect(dampOverdrag(0, 18)).toBe(0)
    expect(dampOverdrag(1000, 18)).toBeLessThanOrEqual(18)
    expect(barLevel(2, 12.5)).toBe(barLevel(2, 12.5))

    const engine = createTurntableEngine(120, false, true)
    expect(formatRpmValue(engine)).toBe('0')
    engine.playing = true
    for (let i = 0; i < 60; i += 1) integrateDisc(engine, 0.05, null, false)
    expect(engine.omega).toBe(TURNTABLE_CRUISE)
    expect(formatRpmValue(engine)).toBe('33⅓')
    engine.playing = false
    for (let i = 0; i < 60; i += 1) integrateDisc(engine, 0.05, null, false)
    expect(engine.omega).toBe(0)
  })

  test('voice-recorder waveform math clamps bar counts, levels, seconds and edge opacity', () => {
    expect(barCountForWidth(0)).toBe(VOICE_DEFAULT_BARS)
    expect(barCountForWidth(40)).toBe(VOICE_MIN_BARS)
    expect(barCountForWidth(2000)).toBe(VOICE_MAX_BARS)
    expect(clampBarLevel(undefined)).toBe(VOICE_REST_LEVEL)
    expect(clampBarLevel(4)).toBe(1)
    expect(clampSeconds(-5)).toBe(0)
    expect(condenseVoiceLevels([0.1, 0.9, 0.2, 0.6], 2)).toEqual([0.9, 0.6])
    expect(condenseVoiceLevels([], 10)).toEqual(stillVoiceLevels(10))
    expect(recordingEdgeOpacity(0, 40, false)).toBeLessThan(1)
    expect(recordingEdgeOpacity(20, 40, false)).toBe(1)
    expect(recordingEdgeOpacity(39, 40, true)).toBeLessThan(1)
  })
})
