// Short user-triggered synthesizer for local previews. No media capture, streams or device permissions.
import { useEffect, useRef, useState } from 'react'

export function usePlayback() {
  const context = useRef<AudioContext | null>(null)
  const [playing, set] = useState(false)
  const [error, report] = useState('')
  function stop() {
    const current = context.current
    context.current = null
    if (current && current.state !== 'closed') void current.close()
    set(false)
  }
  useEffect(
    () => () => {
      const current = context.current
      if (current && current.state !== 'closed') void current.close()
    },
    [],
  )
  function play(notes: number[], seconds = 0.36) {
    stop()
    try {
      const ctx = new AudioContext()
      context.current = ctx
      set(true)
      notes.forEach((f, i) => {
        const start = ctx.currentTime + i * seconds
        const osc = ctx.createOscillator(),
          gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = f
        gain.gain.setValueAtTime(0, start)
        gain.gain.linearRampToValueAtTime(0.055, start + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds - 0.01)
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + seconds)
        if (i === notes.length - 1)
          osc.onended = () => {
            if (context.current === ctx) stop()
          }
      })
    } catch {
      stop()
      report('Audio preview unavailable on this device.')
    }
  }
  return { playing, play, stop, error }
}
