// Sound and speech: what `Transcript`, `Dictation` and `AudioPlayer` say and do (the passage spoken now, the stamps
// that seek, the microphone's one toggle, the settled and the changing words, the track as a slider).
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { AudioPlayer, Dictation, Transcript } from '../src/assemblies'
import { peaksOf } from '../src/internal/audio-peaks'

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
})
