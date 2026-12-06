// The browser's microphone and speech recognition, as what `Dictation` draws: `<Dictation {...useDictation()} />`.
// While it listens it reads the level of the voice a few times a second (Web Audio's analyser on the microphone's
// stream) and, where the browser turns speech into text (the Web Speech API: Chrome, Edge, Safari), it adds the words
// as they settle to `text` and holds the ones still changing in `interim`. Where it does not (Firefox, an embedded
// page on some systems), the level and the time still run and `supported.speech` is false: the app then sends
// `stream` to its own transcription and writes the words with `setText`. Nothing here draws, and nothing is recorded
// or sent by the hook itself: the stream ends when it stops, and when the component leaves.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocale, useWords } from '../words'

export type UseDictationOptions = {
  /** The language spoken, as a BCP 47 tag («it-IT»). Absent: the locale of the `WordsProvider` above, else the page's (`<html lang>`). */
  lang?: string | undefined
  /** Use the browser's speech recognition where there is one (the default). `false`: only the microphone, for an app with its own transcription. */
  transcribe?: boolean | undefined
  /** How many levels are kept, oldest first. Default 96, more than the bars of a wide wave. */
  keep?: number | undefined
}

/** What `useDictation` gives: the props of `Dictation` by their names, and what an app needs beside them. */
export type DictationState = {
  listening: boolean
  /** The level of the voice from 0 to 1, oldest first. */
  levels: readonly number[]
  /** The words settled so far, over every time it listened since the last `reset`. */
  text: string
  /** The words being heard now, which may still change. */
  interim: string
  /** How long it has listened this time, in seconds. */
  elapsed: number
  /** Why it cannot listen, in the toolkit's words (`WordsProvider`); undefined while all is well. */
  error: string | undefined
  onStart: () => void
  onStop: () => void
  /** Empty the text (after the app took it). */
  reset: () => void
  /** Write the text: an edit by the person, or the words of the app's own transcription. */
  setText: (text: string) => void
  /** What this browser can do: read a microphone, and turn speech into text. */
  supported: { microphone: boolean; speech: boolean }
  /** The microphone's stream while it listens, for an app's own transcription or recording. */
  stream: MediaStream | null
}

/** The part of the Web Speech API used here (TypeScript's DOM library does not have it). */
type SpeechAlternative = { transcript: string }
type SpeechResult = { isFinal: boolean; 0: SpeechAlternative }
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } }
type Speech = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechEvent) => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type SpeechCtor = new () => Speech
/** What one time of listening holds open. */
type Run = { wanted: boolean; stream?: MediaStream; context?: AudioContext; timer?: ReturnType<typeof setInterval>; speech?: Speech }
type AudioContextCtor = new () => AudioContext

/** How often the level is read, in ms. */
const SAMPLE_MS = 80
/** A voice at speaking distance reads around a quarter of full scale: brought up so it fills the wave. */
const GAIN = 4

function speechCtor(): SpeechCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const scope = window as typeof window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition
}

function audioCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const scope = window as typeof window & { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }
  return scope.AudioContext ?? scope.webkitAudioContext
}

/** Two pieces of speech as one text, with one blank between them. */
function join(before: string, after: string): string {
  const next = after.trim()
  if (next === '') return before
  return before === '' ? next : `${before.trimEnd()} ${next}`
}

/** The browser's microphone and speech recognition, as the props of `Dictation`. */
export function useDictation({ lang, transcribe = true, keep = 96 }: UseDictationOptions = {}): DictationState {
  const words = useWords().dictation
  // The language heard: the app's own, then the one the words are in, then the page's.
  const spoken = useLocale(lang)
  const [listening, setListening] = useState(false)
  const [levels, setLevels] = useState<readonly number[]>([])
  const [text, setOwnText] = useState('')
  const [interim, setInterim] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | undefined>(undefined)
  const [stream, setStream] = useState<MediaStream | null>(null)
  /** What is running: closed together by `end`. `wanted` is false once the person stopped, so nothing starts again. */
  const run = useRef<Run | null>(null)

  const end = useCallback(() => {
    const current = run.current
    if (current === null) return
    current.wanted = false
    run.current = null
    if (current.timer !== undefined) clearInterval(current.timer)
    current.stream?.getTracks().forEach((track) => track.stop())
    void current.context?.close().catch(() => {})
    // `stop`, not `abort`: the words being heard still settle and arrive in a last result.
    try {
      current.speech?.stop()
    } catch {
      // It had not started, or had already ended.
    }
    setListening(false)
    setStream(null)
  }, [])

  useEffect(() => end, [end])

  const start = useCallback(() => {
    if (run.current !== null) return
    const Audio = audioCtor()
    const media = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
    if (media?.getUserMedia === undefined || Audio === undefined) {
      setError(words.noMicrophone)
      return
    }
    const current: Run = { wanted: true }
    run.current = current
    setError(undefined)
    setLevels([])
    setElapsed(0)
    setInterim('')
    setListening(true)

    media.getUserMedia({ audio: true }).then(
      (opened) => {
        // Stopped while the system was asking: the stream is let go at once.
        if (!current.wanted) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        current.stream = opened
        setStream(opened)
        const context = new Audio()
        current.context = context
        const analyser = context.createAnalyser()
        analyser.fftSize = 1024
        context.createMediaStreamSource(opened).connect(analyser)
        const samples = new Float32Array(analyser.fftSize)
        const began = Date.now()
        current.timer = setInterval(() => {
          analyser.getFloatTimeDomainData(samples)
          let sum = 0
          for (const sample of samples) sum += sample * sample
          const level = Math.min(1, Math.sqrt(sum / samples.length) * GAIN)
          setLevels((before) => [...before.slice(-(keep - 1)), level])
          setElapsed(Math.floor((Date.now() - began) / 1000))
        }, SAMPLE_MS)
        // The microphone was taken away (unplugged, the permission withdrawn).
        opened.getTracks().forEach((track) =>
          track.addEventListener('ended', () => {
            if (run.current !== current) return
            setError(words.failed)
            end()
          }),
        )
      },
      (reason: unknown) => {
        if (run.current !== current) return
        const name = reason instanceof Error ? reason.name : ''
        setError(name === 'NotFoundError' || name === 'OverconstrainedError' ? words.noMicrophone : name === 'NotAllowedError' || name === 'SecurityError' ? words.denied : words.failed)
        end()
      },
    )

    const Speech = transcribe ? speechCtor() : undefined
    if (Speech === undefined) return
    const speech = new Speech()
    current.speech = speech
    speech.lang = spoken ?? (typeof document === 'undefined' ? '' : document.documentElement.lang)
    speech.continuous = true
    speech.interimResults = true
    speech.onresult = (event) => {
      let settled = ''
      let heard = ''
      for (let at = event.resultIndex; at < event.results.length; at++) {
        const result = event.results[at]!
        if (result.isFinal) settled = join(settled, result[0].transcript)
        else heard = join(heard, result[0].transcript)
      }
      if (settled !== '') setOwnText((before) => join(before, settled))
      setInterim(heard)
    }
    speech.onerror = (event) => {
      if (event.error !== 'not-allowed' && event.error !== 'service-not-allowed') return
      if (run.current !== current) return
      setError(words.denied)
      end()
    }
    // A browser ends the recognition after a silence: while the person has not stopped, it starts again.
    speech.onend = () => {
      setInterim('')
      if (!current.wanted) return
      try {
        speech.start()
      } catch {
        // Already starting.
      }
    }
    try {
      speech.start()
    } catch {
      // Already started.
    }
  }, [end, keep, spoken, transcribe, words])

  const reset = useCallback(() => {
    setOwnText('')
    setInterim('')
  }, [])

  const supported = useMemo(
    () => ({
      microphone: typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia !== undefined && audioCtor() !== undefined,
      speech: speechCtor() !== undefined,
    }),
    [],
  )

  return { listening, levels, text, interim, elapsed, error, onStart: start, onStop: end, reset, setText: setOwnText, supported, stream }
}
