// Sound and speech: what `Transcript`, `Dictation` and `AudioPlayer` say and do (the passage spoken now, the stamps
// that seek, the microphone's one toggle, the settled and the changing words, the track as a slider).
import * as React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src'
import { Dictation, TurntablePlayer, VoiceRecorder, type TurntableTrack } from '../src/assemblies'
import { AudioPlayer, type AudioPlayerHandle, Transcript } from '../src/components'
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

describe('voice and audio', () => {
  test('Transcript marks the passage spoken now, names its speakers once a turn, and its stamps seek', () => {
    const onSeek = vi.fn()
    const segments = [
      { id: 'a', start: 0, speaker: 'maya', text: 'Hello.' },
      { id: 'b', start: 5, speaker: 'guest', text: 'Hi.' },
      { id: 'c', start: 65, speaker: 'guest', text: 'One more thing.' },
    ]
    render(<Transcript label="Call" segments={segments} speakers={[{ id: 'maya', name: 'Maya' }]} time={6} onSeek={onSeek} />)

    const rows = within(screen.getByRole('region', { name: 'Call' })).getAllByRole('listitem')
    expect(rows.map((row) => row.getAttribute('aria-current'))).toEqual([null, 'true', null])
    // A speaker the app did not name is numbered, and a turn names its speaker on its first passage only.
    expect(within(rows[1]!).getByText('Speaker 1')).toBeTruthy()
    expect(within(rows[2]!).queryByText('Speaker 1')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Go to 1:05, Speaker 1' }))
    expect(onSeek).toHaveBeenCalledWith(65, segments[2])
  })

  test('Dictation is one button in two states, busy after the stop, announces only the settled words, shows the time while it listens, and can take the focus', () => {
    const onStart = vi.fn()
    const onStop = vi.fn()
    const { rerender, unmount } = render(<Dictation listening={false} onStart={onStart} onStop={onStop} text="" placeholder="Speak" />)
    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    expect(onStart).toHaveBeenCalledTimes(1)

    rerender(<Dictation listening onStart={onStart} onStop={onStop} text="Send the invoice" interim="to Acme" levels={[0.2, 0.9]} elapsed={75} error="The microphone stopped" />)
    expect(screen.queryByRole('button', { name: 'Dictate' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(onStop).toHaveBeenCalledTimes(1)

    const field = screen.getByRole('group', { name: 'Dictation' })
    expect(field.querySelector('[aria-live="polite"]')?.textContent).toBe('Send the invoice')
    expect(field.querySelector('[data-slot="dictation-interim"]')?.getAttribute('aria-hidden')).toBe('true')
    expect(within(field).getByText('1:15')).toBeTruthy()
    expect(within(field).getByRole('alert').textContent).toContain('The microphone stopped')

    // After the stop, while the app still works on the words: the same stop button, busy, and a press does nothing.
    rerender(<Dictation listening={false} busy="Saving" onStart={onStart} onStop={onStop} text="Send the invoice" />)
    const waiting = screen.getByRole('button', { name: 'Stop' })
    expect(waiting.getAttribute('aria-busy')).toBe('true')
    expect(waiting.getAttribute('aria-disabled')).toBe('true')
    expect(within(field).getByText('Saving')).toBeTruthy()
    expect(field.hasAttribute('data-busy')).toBe(true)
    expect(field.hasAttribute('data-disabled')).toBe(false)
    fireEvent.click(waiting)
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onStop).toHaveBeenCalledTimes(1)
    // Listening wins over busy.
    rerender(<Dictation listening busy="Saving" onStart={onStart} onStop={onStop} text="" />)
    expect(within(field).getByText('Listening')).toBeTruthy()
    expect(within(field).queryByText('Saving')).toBeNull()

    // A card that takes the place of the control that started it takes the focus when it appears.
    unmount()
    render(<Dictation autoFocus listening={false} onStart={onStart} onStop={onStop} text="" />)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dictate' }))
  })

  test('AudioPlayer: the track is a slider the keys move, the speed goes round, and peaks are the loudest of each share', () => {
    const onTimeChange = vi.fn()
    render(<AudioPlayer src="data:audio/wav;base64," label="Voice note" peaks={[0.1, 0.8, 0.3]} duration={90} rates={[1, 2]} onTimeChange={onTimeChange} />)
    const track = screen.getByRole('slider', { name: 'Position' })
    expect(track.getAttribute('aria-valuemax')).toBe('90')
    expect(track.getAttribute('aria-valuetext')).toBe('0:00 of 1:30')

    fireEvent.keyDown(track, { key: 'PageUp' })
    expect(onTimeChange).toHaveBeenLastCalledWith(30)
    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(track.getAttribute('aria-valuetext')).toBe('0:25 of 1:30')
    fireEvent.keyDown(track, { key: 'End' })
    expect(track.getAttribute('aria-valuenow')).toBe('90')

    fireEvent.click(screen.getByRole('button', { name: 'Speed 1×' }))
    expect(screen.getByRole('button', { name: 'Speed 2×' })).toBeTruthy()

    expect(peaksOf([new Float32Array([0, 0.5, -0.25, 0.1]), new Float32Array([0.1, 0, 0, -1])], 2)).toEqual([0.5, 1])
  })

  test('TurntablePlayer: plays, seeks by keyboard and ref, restarts or switches tracks, localizes in Italian, and runs disc physics', () => {
    const tracks: readonly TurntableTrack[] = [
      { id: 't1', title: 'Low Tide', artist: 'Pale Harbor', duration: 192, artwork: 0 },
      { id: 't2', title: 'Static Bloom', artist: 'Juniper Wire', duration: 167, artwork: 1 },
      { id: 't3', title: 'Night Signal', artist: 'The Quiet Hours', duration: 245, artwork: 2 },
    ]
    const onTrackChange = vi.fn()
    const onTimeChange = vi.fn()
    const onPlayingChange = vi.fn()
    const ref = React.createRef<AudioPlayerHandle>()

    const { rerender, unmount } = render(
      <TurntablePlayer
        ref={ref}
        tracks={tracks}
        onTrackChange={onTrackChange}
        onTimeChange={onTimeChange}
        onPlayingChange={onPlayingChange}
      />,
    )

    const group = screen.getByRole('group', { name: 'Low Tide' })
    expect(group.getAttribute('data-surface')).toBe('raised')
    expect(group.hasAttribute('data-playing')).toBe(false)
    expect(within(group).getByText('Paused')).toBeTruthy()
    expect(within(group).getByText('0 rpm')).toBeTruthy()

    const slider = within(group).getByRole('slider', { name: 'Position' })
    expect(slider.getAttribute('aria-valuemax')).toBe('192')
    expect(slider.getAttribute('aria-valuetext')).toBe('0:00 of 3:12')

    // Play / pause toggle flips state, tonearm marker and RPM readout.
    fireEvent.click(within(group).getByRole('button', { name: 'Play' }))
    expect(onPlayingChange).toHaveBeenLastCalledWith(true)
    expect(group.hasAttribute('data-playing')).toBe(true)
    expect(within(group).getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(within(group).getByText('Now playing')).toBeTruthy()

    // Keyboard seek moves by 5s, 30s and bounds; Previous restarts when past 3 seconds.
    fireEvent.keyDown(slider, { key: 'PageUp' })
    expect(onTimeChange).toHaveBeenLastCalledWith(30)
    expect(slider.getAttribute('aria-valuetext')).toBe('0:30 of 3:12')
    fireEvent.keyDown(slider, { key: 'ArrowLeft' })
    expect(slider.getAttribute('aria-valuetext')).toBe('0:25 of 3:12')

    fireEvent.click(within(group).getByRole('button', { name: 'Previous track' }))
    expect(slider.getAttribute('aria-valuenow')).toBe('0')
    expect(onTrackChange).not.toHaveBeenCalled()

    // At 0s, Previous wraps to the last track; Next wraps back to the first.
    fireEvent.click(within(group).getByRole('button', { name: 'Previous track' }))
    expect(onTrackChange).toHaveBeenLastCalledWith(2, tracks[2])
    expect(screen.getByRole('group', { name: 'Night Signal' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Next track' }))
    expect(onTrackChange).toHaveBeenLastCalledWith(0, tracks[0])

    // Imperative handle seeks and pauses.
    ref.current?.seek(60)
    expect(onTimeChange).toHaveBeenLastCalledWith(60)
    ref.current?.pause()
    expect(onPlayingChange).toHaveBeenLastCalledWith(false)

    // Single-track plain mode omits raised surface and disables Next.
    rerender(<TurntablePlayer plain tracks={[tracks[0]!]} />)
    const plainGroup = screen.getByRole('group', { name: 'Low Tide' })
    expect(plainGroup.getAttribute('data-surface')).toBe('plain')
    expect((within(plainGroup).getByRole('button', { name: 'Next track' }) as HTMLButtonElement).disabled).toBe(true)

    unmount()

    // Italian localization via WordsProvider.
    render(
      <WordsProvider words={ITALIAN_WORDS}>
        <TurntablePlayer tracks={tracks} />
      </WordsProvider>,
    )
    expect(screen.getByText('In pausa')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Riproduci' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Traccia precedente' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Traccia successiva' })).toBeTruthy()
    expect(screen.getByRole('slider', { name: 'Posizione' })).toBeTruthy()

    // Pure physics invariants: 1:1 up to cruise, nonlinear flick acceleration, bounded overdrag, deterministic noise and spin-up/down.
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

  test('VoiceRecorder: records, condenses to seekable review, restores focus on discard/send, supports compact/plain/busy/Italian, and keeps waveform math bounded', () => {
    const onStart = vi.fn()
    const onStop = vi.fn()
    const onSend = vi.fn()
    const onDiscard = vi.fn()
    const onPlayingChange = vi.fn()
    const ref = React.createRef<AudioPlayerHandle>()

    const { rerender, unmount } = render(
      <VoiceRecorder
        ref={ref}
        label="Voice memo"
        layout="stacked"
        simulate
        onStart={onStart}
        onStop={onStop}
        onSend={onSend}
        onDiscard={onDiscard}
        onPlayingChange={onPlayingChange}
      />,
    )

    const group = screen.getByRole('group', { name: 'Voice memo' })
    expect(group.getAttribute('data-mode')).toBe('idle')
    expect(group.getAttribute('data-layout')).toBe('stacked')
    expect(group.getAttribute('data-surface')).toBe('raised')
    expect(within(group).getByText('Click to speak')).toBeTruthy()

    // Start -> Stop enters review mode with a seekable waveform slider and Discard/Send actions.
    fireEvent.click(within(group).getByRole('button', { name: 'Start recording' }))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(group.getAttribute('data-mode')).toBe('recording')
    expect(within(group).getByText('Listening…')).toBeTruthy()

    fireEvent.click(within(group).getByRole('button', { name: 'Stop recording' }))
    expect(onStop).toHaveBeenCalledTimes(1)
    expect(group.getAttribute('data-mode')).toBe('review')
    expect(within(group).getByRole('button', { name: 'Play recording' })).toBeTruthy()
    expect(within(group).getByRole('button', { name: 'Discard' })).toBeTruthy()
    expect(within(group).getByRole('button', { name: 'Send' })).toBeTruthy()

    // Controlled review with explicit duration supports Play/Pause, keyboard seek and imperative ref.
    rerender(
      <VoiceRecorder
        ref={ref}
        label="Voice memo"
        layout="compact"
        plain
        primary
        mode="review"
        duration={60}
        peaks={[0.2, 0.9, 0.4, 0.7]}
        transcript="Remember to call Marta at four."
        onSend={onSend}
        onDiscard={onDiscard}
        onPlayingChange={onPlayingChange}
      />,
    )
    expect(group.getAttribute('data-layout')).toBe('compact')
    expect(group.getAttribute('data-surface')).toBe('plain')
    expect(within(group).getByText('Remember to call Marta at four.')).toBeTruthy()

    const slider = within(group).getByRole('slider', { name: 'Position' })
    expect(slider.getAttribute('aria-valuemax')).toBe('60')
    fireEvent.keyDown(slider, { key: 'PageUp' })
    expect(slider.getAttribute('aria-valuenow')).toBe('30')
    fireEvent.keyDown(slider, { key: 'ArrowLeft' })
    expect(slider.getAttribute('aria-valuenow')).toBe('25')
    fireEvent.keyDown(slider, { key: 'End' })
    expect(slider.getAttribute('aria-valuenow')).toBe('60')

    fireEvent.click(within(group).getByRole('button', { name: 'Play recording' }))
    expect(onPlayingChange).toHaveBeenLastCalledWith(true)
    expect(within(group).getByRole('button', { name: 'Pause playback' })).toBeTruthy()
    act(() => {
      ref.current?.seek(12)
    })
    expect(slider.getAttribute('aria-valuenow')).toBe('12')
    act(() => {
      ref.current?.pause()
    })
    expect(onPlayingChange).toHaveBeenLastCalledWith(false)

    // Send calls onSend with take metadata and returns focus to the main stationary button.
    fireEvent.click(within(group).getByRole('button', { name: 'Send' }))
    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend.mock.calls[0]?.[0]).toMatchObject({ duration: 60 })
    expect(document.activeElement).toBe(within(group).getByRole('button', { name: 'Play recording' }))

    // Busy and error states lock actions cleanly without dimming the card.
    rerender(
      <VoiceRecorder
        label="Voice memo"
        mode="review"
        duration={12}
        busy="Transcribing…"
        error="Microphone disconnected"
      />,
    )
    expect(group.hasAttribute('data-busy')).toBe(true)
    expect(within(group).getByRole('alert').textContent).toContain('Microphone disconnected')
    expect((within(group).getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true)

    // Uncontrolled Discard resets to idle and restores focus to Start recording.
    unmount()
    render(<VoiceRecorder label="Quick take" defaultMode="review" duration={8} onDiscard={onDiscard} />)
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(onDiscard).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Start recording' }))

    // Italian localization via WordsProvider.
    render(
      <WordsProvider words={ITALIAN_WORDS}>
        <VoiceRecorder defaultMode="review" duration={10} />
      </WordsProvider>,
    )
    expect(screen.getByRole('group', { name: 'Registratore vocale' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Riproduci registrazione' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Scarta' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Invia' })).toBeTruthy()

    // Pure waveform engine invariants.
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
