// Browser microphone capture and recording for `VoiceRecorder`: `<VoiceRecorder {...useVoiceRecorder({ onSend })} />`.
// Opens the microphone via `getUserMedia`, reads live RMS levels with Web Audio's `AnalyserNode`, and records real
// audio via `MediaRecorder` into a `Blob` and object URL ready for instant playback in `review` mode. All tracks,
// timers, AudioContext and object URLs are cleaned up on discard, reset, error and unmount. Apps with native capture
// (such as a platform-native mobile or desktop recorder) can bypass this hook and drive `VoiceRecorder` via its props.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { VOICE_SAMPLE_MS, preferredAudioMimeType } from '../internal/voice-recorder-engine'
import { useWords } from '../words'
import type { VoiceRecorderMode, VoiceTake } from './voice-recorder'

/** A completed audio recording returned when the user finishes or sends a take. */
export type RecordedVoiceTake = {
  /** Encoded audio blob captured by `MediaRecorder` (null if the browser lacks `MediaRecorder`). */
  blob: Blob | null
  /** Negotiated MIME type of `blob`, when available. */
  mimeType: string | undefined
  /** Length of the take, in seconds. */
  duration: number
  /** Condensed waveform peaks (0..1) captured while recording. */
  peaks: readonly number[]
}

export type UseVoiceRecorderOptions = {
  /** Preferred `MediaRecorder` MIME type (falls back to the browser's best supported audio format). */
  mimeType?: string | undefined
  /** Automatically stop recording after this many seconds. */
  maxDuration?: number | undefined
  /** Called as soon as recording stops and the audio blob is finalized for review. */
  onRecorded?: ((take: RecordedVoiceTake) => void) | undefined
  /** Called when the user confirms Send in review mode, with the recorded `Blob` and metadata. */
  onSend?: ((take: RecordedVoiceTake) => void) | undefined
  /** Called when the user discards the take in review mode. */
  onDiscard?: (() => void) | undefined
}

/** Props spreadable into `<VoiceRecorder {...recorder} />`, plus the raw audio blob, stream and reset helper. */
export type VoiceRecorderState = {
  mode: VoiceRecorderMode
  /** Live input level (0..1) while recording. */
  level: number
  /** Captured waveform levels (0..1) for the review take. */
  peaks: readonly number[]
  /** Elapsed recording seconds while recording, or total length in review. */
  duration: number
  /** Object URL of the recorded audio for playback in review mode. */
  src: string | undefined
  /** Localized error reason when microphone access fails or is unsupported. */
  error: string | undefined
  /** Recorded audio blob while in review mode. */
  blob: Blob | null
  /** Negotiated audio MIME type of `blob`. */
  mimeType: string | undefined
  /** Active microphone stream while recording, for apps that also run live transcription. */
  stream: MediaStream | null
  /** Capabilities available in this runtime. */
  supported: { microphone: boolean; recorder: boolean }
  onStart: () => void
  onStop: () => void
  onDiscard: () => void
  onSend: (take?: VoiceTake) => void
  /** Clears any recorded take and returns to `'idle'`. */
  reset: () => void
}

type AudioContextCtor = new () => AudioContext

type ActiveRun = {
  wanted: boolean
  startedAt: number
  stream?: MediaStream
  context?: AudioContext
  recorder?: MediaRecorder
  timer?: ReturnType<typeof setInterval>
  chunks: Blob[]
  samples: number[]
}

/** Speaking-distance RMS multiplier so normal voices fill the waveform comfortably. */
const GAIN = 4

function audioCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const scope = window as typeof window & { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor }
  return scope.AudioContext ?? scope.webkitAudioContext
}

/** Browser microphone capture, level metering and `MediaRecorder` playback state for `VoiceRecorder`. */
export function useVoiceRecorder({ mimeType, maxDuration, onRecorded, onSend: onSendOption, onDiscard: onDiscardOption }: UseVoiceRecorderOptions = {}): VoiceRecorderState {
  const allWords = useWords()
  const dictWords = allWords.dictation
  const voiceWords = allWords.voiceRecorder

  const [mode, setMode] = useState<VoiceRecorderMode>('idle')
  const [level, setLevel] = useState(0)
  const [peaks, setPeaks] = useState<readonly number[]>([])
  const [duration, setDuration] = useState(0)
  const [src, setSrc] = useState<string | undefined>(undefined)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [recordedMime, setRecordedMime] = useState<string | undefined>(undefined)
  const [error, setError] = useState<string | undefined>(undefined)
  const [stream, setStream] = useState<MediaStream | null>(null)

  const runRef = useRef<ActiveRun | null>(null)
  const urlRef = useRef<string | undefined>(undefined)
  const takeRef = useRef<RecordedVoiceTake>({ blob: null, mimeType: undefined, duration: 0, peaks: [] })
  const callbacksRef = useRef({ onRecorded, onSendOption, onDiscardOption, maxDuration, mimeType, dictWords, voiceWords })
  useLayoutEffect(() => {
    callbacksRef.current = { onRecorded, onSendOption, onDiscardOption, maxDuration, mimeType, dictWords, voiceWords }
  })

  const revokeUrl = useCallback(() => {
    if (urlRef.current !== undefined) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = undefined
    }
  }, [])

  const stopResources = useCallback((current: ActiveRun) => {
    if (current.timer !== undefined) {
      clearInterval(current.timer)
      current.timer = undefined
    }
    current.stream?.getTracks().forEach((track) => track.stop())
    void current.context?.close().catch(() => {})
    setStream(null)
    setLevel(0)
  }, [])

  const abortActive = useCallback(() => {
    const current = runRef.current
    if (current === null) return
    current.wanted = false
    runRef.current = null
    if (current.recorder && current.recorder.state !== 'inactive') {
      current.recorder.onstop = null
      try {
        current.recorder.stop()
      } catch {
        // Recorder already stopped.
      }
    }
    stopResources(current)
  }, [stopResources])

  useEffect(() => {
    return () => {
      abortActive()
      revokeUrl()
    }
  }, [abortActive, revokeUrl])

  const finalizeTake = useCallback(
    (current: ActiveRun, nextBlob: Blob | null, nextMime: string | undefined) => {
      const elapsed = Math.max(
        (Date.now() - current.startedAt) / 1000,
        (current.samples.length * VOICE_SAMPLE_MS) / 1000,
      )
      revokeUrl()
      const nextUrl = nextBlob ? URL.createObjectURL(nextBlob) : undefined
      urlRef.current = nextUrl
      const capturedPeaks = current.samples.slice()
      const take: RecordedVoiceTake = {
        blob: nextBlob,
        mimeType: nextMime,
        duration: elapsed,
        peaks: capturedPeaks,
      }
      takeRef.current = take
      setBlob(nextBlob)
      setRecordedMime(nextMime)
      setSrc(nextUrl)
      setDuration(elapsed)
      setPeaks(capturedPeaks)
      setMode('review')
      callbacksRef.current.onRecorded?.(take)
    },
    [revokeUrl],
  )

  const onStop = useCallback(() => {
    const current = runRef.current
    if (current === null) return
    current.wanted = false
    runRef.current = null
    const recorder = current.recorder
    if (recorder && recorder.state !== 'inactive') {
      const chosenMime = recorder.mimeType || callbacksRef.current.mimeType
      recorder.onstop = () => {
        stopResources(current)
        const nextBlob = current.chunks.length > 0 ? new Blob(current.chunks, { type: chosenMime || 'audio/webm' }) : null
        finalizeTake(current, nextBlob, nextBlob?.type || chosenMime)
      }
      try {
        recorder.stop()
        return
      } catch {
        // Fall through to finalize without an audio blob.
      }
    }
    stopResources(current)
    finalizeTake(current, null, undefined)
  }, [finalizeTake, stopResources])

  const onStart = useCallback(() => {
    if (runRef.current !== null) return
    const Audio = audioCtor()
    const media = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
    if (media?.getUserMedia === undefined || Audio === undefined) {
      setError(callbacksRef.current.dictWords.noMicrophone)
      return
    }
    if (typeof MediaRecorder === 'undefined') {
      setError(callbacksRef.current.voiceWords.unsupported)
      return
    }

    revokeUrl()
    setSrc(undefined)
    setBlob(null)
    setRecordedMime(undefined)
    setPeaks([])
    setDuration(0)
    setLevel(0)
    setError(undefined)
    takeRef.current = { blob: null, mimeType: undefined, duration: 0, peaks: [] }

    const current: ActiveRun = { wanted: true, startedAt: Date.now(), chunks: [], samples: [] }
    runRef.current = current
    setMode('recording')

    media.getUserMedia({ audio: true }).then(
      (opened) => {
        if (!current.wanted || runRef.current !== current) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        current.stream = opened
        current.startedAt = Date.now()
        setStream(opened)

        const context = new Audio()
        current.context = context
        const analyser = context.createAnalyser()
        analyser.fftSize = 1024
        context.createMediaStreamSource(opened).connect(analyser)
        const buffer = new Float32Array(analyser.fftSize)

        const chosenMime = preferredAudioMimeType(callbacksRef.current.mimeType)
        try {
          const recorder = chosenMime ? new MediaRecorder(opened, { mimeType: chosenMime }) : new MediaRecorder(opened)
          current.recorder = recorder
          recorder.ondataavailable = (event) => {
            if (event.data.size > 0) current.chunks.push(event.data)
          }
          recorder.start(250)
        } catch {
          setError(callbacksRef.current.voiceWords.unsupported)
          abortActive()
          setMode('idle')
          return
        }

        current.timer = setInterval(() => {
          if (runRef.current !== current) return
          analyser.getFloatTimeDomainData(buffer)
          let sum = 0
          for (const sample of buffer) sum += sample * sample
          const nextLevel = Math.min(1, Math.sqrt(sum / buffer.length) * GAIN)
          current.samples.push(nextLevel)
          setLevel(nextLevel)
          const elapsed = (Date.now() - current.startedAt) / 1000
          setDuration(elapsed)
          const limit = callbacksRef.current.maxDuration
          if (limit !== undefined && Number.isFinite(limit) && limit > 0 && elapsed >= limit) {
            onStop()
          }
        }, VOICE_SAMPLE_MS)

        opened.getTracks().forEach((track) => {
          track.addEventListener('ended', () => {
            if (runRef.current !== current) return
            setError(callbacksRef.current.dictWords.failed)
            abortActive()
            setMode('idle')
          })
        })
      },
      (reason: unknown) => {
        if (runRef.current !== current) return
        const name = reason instanceof Error ? reason.name : ''
        const dict = callbacksRef.current.dictWords
        setError(
          name === 'NotFoundError' || name === 'OverconstrainedError'
            ? dict.noMicrophone
            : name === 'NotAllowedError' || name === 'SecurityError'
              ? dict.denied
              : dict.failed,
        )
        abortActive()
        setMode('idle')
      },
    )
  }, [abortActive, onStop, revokeUrl])

  const reset = useCallback(() => {
    abortActive()
    revokeUrl()
    takeRef.current = { blob: null, mimeType: undefined, duration: 0, peaks: [] }
    setSrc(undefined)
    setBlob(null)
    setRecordedMime(undefined)
    setPeaks([])
    setDuration(0)
    setLevel(0)
    setError(undefined)
    setMode('idle')
  }, [abortActive, revokeUrl])

  const onDiscard = useCallback(() => {
    reset()
    callbacksRef.current.onDiscardOption?.()
  }, [reset])

  const onSend = useCallback(
    (take?: VoiceTake) => {
      const finished: RecordedVoiceTake = {
        ...takeRef.current,
        duration: take?.duration ?? takeRef.current.duration,
        peaks: take?.peaks ?? takeRef.current.peaks,
      }
      callbacksRef.current.onSendOption?.(finished)
      reset()
    },
    [reset],
  )

  const supported = useMemo(
    () => ({
      microphone: typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia !== undefined && audioCtor() !== undefined,
      recorder: typeof MediaRecorder !== 'undefined',
    }),
    [],
  )

  return {
    mode,
    level,
    peaks,
    duration,
    src,
    error,
    blob,
    mimeType: recordedMime,
    stream,
    supported,
    onStart,
    onStop,
    onDiscard,
    onSend,
    reset,
  }
}
