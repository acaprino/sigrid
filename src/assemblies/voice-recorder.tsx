// A compact voice recorder with a morphing capture control, scrolling live waveform, and take review with playback,
// seeking, discard and send. Adapted from Kokonut UI AI Voice 2.1.0 (MIT, https://kokonutui.com/r/ai-voice.json),
// credited in THIRD_PARTY.md.
// Three states share one stationary control (R14): `idle` (mic), `recording` (stop mark with voice-reactive halo and
// scrolling waveform), and `review` (play/pause over the condensed take waveform, seekable by pointer or keyboard,
// with Discard and Send actions). Automatically adapts between a centered stage on wide containers (`stacked`) and a
// thumb-first horizontal transport row with a split 2-column action bar on narrow/mobile containers (`compact`, under
// 400px), or can be locked with `layout`. Works uncontrolled, paired with `useVoiceRecorder()`, or fully controlled by
// an app's own native recorder (such as a platform-native mobile or desktop capture pipeline).
// Form: one raised surface (R4: shadow, no border); `plain` leaves the surface to a `Card`, `Dialog` or `Sheet`.
'use client'

import * as React from 'react'
import { Icon } from '../icons'
import { formatClock } from '../internal/clock-time'
import { useInteractionBridge } from '../internal/interaction'
import { COARSE, NARROW, useMedia } from '../internal/media'
import { useMotionAllowed, useMotionSettings } from '../internal/motion'
import { movementPlays } from '../internal/motion-registry'
import { ownColorAttrs } from '../internal/own-color'
import { trackSurface } from '../internal/surfaces'
import {
  VOICE_BAR_PITCH,
  VOICE_COMPACT_BELOW_PX,
  VOICE_DEFAULT_BARS,
  VOICE_PAGE_STEP,
  VOICE_REST_LEVEL,
  VOICE_SAMPLE_MS,
  VOICE_SEEK_STEP,
  barCountForWidth,
  clampBarLevel,
  clampSeconds,
  condenseVoiceLevels,
  createVoiceSimulator,
  recordingEdgeOpacity,
  stillVoiceLevels,
} from '../internal/voice-recorder-engine'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Note } from '../components/note'
import { useWords } from '../words'
import type { AudioPlayerHandle } from './audio-player'

/** The three states of `VoiceRecorder`. */
export type VoiceRecorderMode = 'idle' | 'recording' | 'review'

/** Layout geometry: `'auto'` switches to `'compact'` below 400px container width for thumb-first mobile ergonomics. */
export type VoiceRecorderLayout = 'auto' | 'stacked' | 'compact'

/** Summary passed to `onSend` when the person sends a reviewed recording. */
export type VoiceTake = {
  /** Length of the recorded take, in seconds. */
  duration: number
  /** Condensed waveform peaks (0..1) representing the take. */
  peaks: readonly number[]
}

export type VoiceRecorderProps = {
  /** Controlled state (`idle`, `recording`, `review`). Omit to let `VoiceRecorder` manage state itself. */
  mode?: VoiceRecorderMode | undefined
  /** Initial state when uncontrolled. Default `'idle'`. */
  defaultMode?: VoiceRecorderMode | undefined
  /** Called whenever the recorder transitions between `idle`, `recording` and `review`. */
  onModeChange?: ((mode: VoiceRecorderMode) => void) | undefined
  /** Live input level from 0 to 1 while recording (e.g. from `useVoiceRecorder` or a native analyser). */
  level?: number | undefined
  /** Recorded audio URL played back in `review` mode via native `<audio>`. Omit for timed preview or external audio. */
  src?: string | undefined
  /** Precomputed or captured waveform peaks (0..1) drawn in `review` mode. */
  peaks?: readonly number[] | undefined
  /** Elapsed seconds while recording, or total length in `review` mode. */
  duration?: number | undefined
  /** What the app is doing after Stop or Send («Transcribing…», «Saving…»). Locks controls calmly without dimming. */
  busy?: string | undefined
  /** Optional live or post-recording transcript preview shown calmly inside the card. */
  transcript?: string | undefined
  /** Error message shown as a `Note tone="error"` (e.g. denied microphone permission). */
  error?: string | undefined
  /** Accessible name of the recorder group. Absent: the toolkit's localized word («Voice recorder»). */
  label?: string | undefined
  /** Custom idle prompt caption. Absent: «Click to speak» on fine pointers, «Tap to speak» on touch. */
  hint?: string | undefined
  /** Custom label for the Send button in `review` mode. Absent: «Send». */
  sendLabel?: string | undefined
  /** Custom label for the Discard button in `review` mode. Absent: «Discard». */
  discardLabel?: string | undefined
  /** Layout geometry: `'auto'` (default, switches to `'compact'` under 400px), `'stacked'`, or `'compact'`. */
  layout?: VoiceRecorderLayout | undefined
  /** No raised surface of its own, for embedding inside a `Card`, `Dialog` or `Sheet` (R4). */
  plain?: boolean | undefined
  /** Make Send in `review` mode the screen's one solid primary action (R3). Default `false` (`secondary`). */
  primary?: boolean | undefined
  /** Disables interaction. */
  disabled?: boolean | undefined
  /** Moves focus to the main button once when the recorder mounts. */
  autoFocus?: boolean | undefined
  /** Simulate speech-like waveform levels when recording without a live `level` feed (for demos/prototypes). */
  simulate?: boolean | undefined
  /** Live waveform scroll, breathing voice halo and face crossfades. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the waveform and voice halo, in place of the accent: a hue name (`HUE_NAMES`), a palette
   * hex (`COLORS`), or any `#rrggbb`. Absent: the accent.
   */
  color?: string | undefined
  /** Recording started. */
  onStart?: (() => void) | undefined
  /** Recording stopped, with the take's length in seconds. */
  onStop?: ((duration: number) => void) | undefined
  /** Reviewed take was sent. */
  onSend?: ((take: VoiceTake) => void) | undefined
  /** Reviewed take was discarded. */
  onDiscard?: (() => void) | undefined
  /** Playback in `review` mode started or paused. */
  onPlayingChange?: ((playing: boolean) => void) | undefined
  /** Optional imperative playback handle (`play`, `pause`, `seek`) for `review` mode. */
  ref?: React.Ref<AudioPlayerHandle> | undefined
  className?: string | undefined
}

type Face = 'mic' | 'stop' | 'play' | 'pause'

function safePlayAudio(el: HTMLAudioElement) {
  try {
    void (el.play() as Promise<void> | undefined)?.catch(() => {})
  } catch {
    // Playback refused or unavailable.
  }
}

function writeBarScales(bars: readonly (HTMLSpanElement | null)[], levels: readonly number[], opacityFor?: (index: number) => number) {
  for (let i = 0; i < bars.length; i += 1) {
    const bar = bars[i]
    if (!bar) continue
    bar.style.transform = `scaleY(${clampBarLevel(levels[i]).toFixed(3)})`
    bar.style.opacity = opacityFor ? opacityFor(i).toFixed(2) : '1'
  }
}

function writePlayedClip(el: HTMLDivElement | null, progress: number, rtl: boolean) {
  if (!el) return
  const pct = `${((1 - Math.min(1, Math.max(0, progress))) * 100).toFixed(2)}%`
  el.style.clipPath = rtl ? `inset(0 0 0 ${pct})` : `inset(0 ${pct} 0 0)`
}

/** Morphing faces inside the single stationary control so every state reads as one control changing role (R14). */
function ControlFaces({ visible, compact }: { visible: Record<Face, boolean>; compact: boolean }) {
  const iconClass = compact ? 'size-5' : 'size-6'
  const stopClass = compact ? 'size-4' : 'size-5'
  const stateOf = (shown: boolean) => (shown ? 'scale-100 opacity-100' : 'scale-50 opacity-0')
  return (
    <>
      <span aria-hidden="true" data-slot="voice-recorder-face" data-visible={visible.mic ? '' : undefined} className={cn('pointer-events-none absolute inline-flex items-center justify-center', stateOf(visible.mic))}>
        <Icon name="mic" className={iconClass} />
      </span>
      <span aria-hidden="true" data-slot="voice-recorder-face" data-visible={visible.stop ? '' : undefined} className={cn('pointer-events-none absolute inline-flex items-center justify-center', stateOf(visible.stop))}>
        <span data-slot="voice-recorder-stop-mark" className={cn('rounded-sm bg-spot-mark', stopClass)} />
      </span>
      <span aria-hidden="true" data-slot="voice-recorder-face" data-visible={visible.play ? '' : undefined} className={cn('pointer-events-none absolute inline-flex items-center justify-center', stateOf(visible.play))}>
        <Icon name="play" className={cn(iconClass, 'translate-x-px')} />
      </span>
      <span aria-hidden="true" data-slot="voice-recorder-face" data-visible={visible.pause ? '' : undefined} className={cn('pointer-events-none absolute inline-flex items-center justify-center', stateOf(visible.pause))}>
        <Icon name="pause" className={iconClass} />
      </span>
    </>
  )
}

/** Voice recorder with a live scrolling waveform, take playback/seeking, discard/send, and automatic mobile layout. */
function VoiceRecorder({
  mode: controlledMode,
  defaultMode = 'idle',
  onModeChange,
  level,
  src,
  peaks,
  duration,
  busy,
  transcript,
  error,
  label,
  hint,
  sendLabel,
  discardLabel,
  layout = 'auto',
  plain = false,
  primary = false,
  disabled = false,
  autoFocus = false,
  simulate = false,
  animated,
  color,
  onStart,
  onStop,
  onSend,
  onDiscard,
  onPlayingChange,
  ref,
  className,
}: VoiceRecorderProps) {
  const allWords = useWords()
  const audioWords = allWords.audio
  const voiceWords = allWords.voiceRecorder
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const motionSettings = useMotionSettings()
  const canLiveMove = motionAllowed && movementPlays('live', motionSettings)
  const coarse = useMedia(COARSE)
  const narrowViewport = useMedia(NARROW)

  const isControlled = controlledMode !== undefined
  const [ownMode, setOwnMode] = React.useState<VoiceRecorderMode>(defaultMode)
  const mode: VoiceRecorderMode = isControlled ? controlledMode : ownMode

  const [ownElapsed, setOwnElapsed] = React.useState(0)
  const [ownDuration, setOwnDuration] = React.useState(() => clampSeconds(duration))
  const [ownPeaks, setOwnPeaks] = React.useState<readonly number[]>([])
  const [audioLength, setAudioLength] = React.useState<number | undefined>(undefined)
  const [playing, setPlaying] = React.useState(false)
  const [playhead, setPlayhead] = React.useState(0)
  const [hasInteracted, setHasInteracted] = React.useState(false)
  const [containerWidth, setContainerWidth] = React.useState<number | null>(null)
  const [waveWidth, setWaveWidth] = React.useState(0)

  const rootRef = React.useRef<HTMLDivElement>(null)
  const mainRef = React.useRef<HTMLButtonElement>(null)
  const waveBoxRef = React.useRef<HTMLDivElement>(null)
  const rowRef = React.useRef<HTMLDivElement>(null)
  const ringRef = React.useRef<HTMLSpanElement>(null)
  const playedRef = React.useRef<HTMLDivElement>(null)
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const barRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const playedBarRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const takeRef = React.useRef<number[]>([])
  const startedAtRef = React.useRef(0)
  const playheadRef = React.useRef(0)
  const scrubPointerIdRef = React.useRef<number | null>(null)

  const latestRef = React.useRef({
    level,
    simulate,
    duration,
    src,
    onModeChange,
    onStart,
    onStop,
    onSend,
    onDiscard,
    onPlayingChange,
    audioWords,
  })
  React.useLayoutEffect(() => {
    latestRef.current = {
      level,
      simulate,
      duration,
      src,
      onModeChange,
      onStart,
      onStop,
      onSend,
      onDiscard,
      onPlayingChange,
      audioWords,
    }
  })

  const recording = mode === 'recording'
  const reviewing = mode === 'review'
  const working = !recording && busy !== undefined && busy !== ''
  const compact = layout === 'compact' || (layout === 'auto' && (containerWidth !== null ? containerWidth < VOICE_COMPACT_BELOW_PX : narrowViewport))
  const barCount = waveWidth > 0 ? barCountForWidth(waveWidth) : VOICE_DEFAULT_BARS
  const barSlots = React.useMemo(() => Array.from({ length: barCount + 1 }, (_, i) => `vbar-${i}`), [barCount])

  const effectiveDuration = reviewing
    ? clampSeconds(audioLength ?? (duration !== undefined && duration > 0 ? duration : ownDuration))
    : clampSeconds(duration ?? ownElapsed)
  const seekable = reviewing && effectiveDuration > 0 && !working && !disabled

  const readRtl = React.useCallback(() => {
    const node = rootRef.current
    return node ? getComputedStyle(node).direction === 'rtl' : false
  }, [])

  // Register raised surface for Sigrid R4 surface-nesting guard.
  React.useEffect(() => {
    if (plain || !rootRef.current) return
    return trackSurface(rootRef.current)
  }, [plain])

  // Initial focus when replacing the trigger that opened the recorder.
  React.useEffect(() => {
    if (autoFocus) mainRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Observe card width (for `layout="auto"`) and waveform viewport width (for dynamic bar count).
  React.useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const rootNode = rootRef.current
    const waveNode = waveBoxRef.current
    if (!rootNode && !waveNode) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width)
        if (entry.target === rootNode) setContainerWidth(w)
        else if (entry.target === waveNode) setWaveWidth(w)
      }
    })
    if (rootNode) observer.observe(rootNode)
    if (waveNode) observer.observe(waveNode)
    return () => observer.disconnect()
  }, [])

  // Reset audio length and playback position whenever `src` or non-review mode changes.
  React.useEffect(() => {
    setAudioLength(undefined)
    if (!reviewing) {
      setPlaying(false)
      setPlayhead(0)
      playheadRef.current = 0
      writePlayedClip(playedRef.current, 0, readRtl())
    }
  }, [src, reviewing, readRtl])

  // Recording elapsed timer when the parent does not control `duration`.
  React.useEffect(() => {
    if (!recording) return
    startedAtRef.current = Date.now()
    setOwnElapsed(0)
    const id = setInterval(() => {
      setOwnElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000))
    }, 250)
    return () => clearInterval(id)
  }, [recording])

  // Live recording rAF loop: scrolls waveform smoothly and breathes the voice halo without React re-renders.
  React.useEffect(() => {
    const row = rowRef.current
    const ring = ringRef.current
    const root = rootRef.current
    if (!recording || !row || !ring || !root) return

    takeRef.current = []
    const totalSlots = barCount + 1
    const isRtl = getComputedStyle(root).direction === 'rtl'

    if (!canLiveMove) {
      const calm = stillVoiceLevels(totalSlots)
      row.style.transform = 'translateX(0px)'
      writeBarScales(barRefs.current, calm)
      takeRef.current = calm.slice()
      ring.style.transform = 'scale(1.08)'
      ring.style.opacity = '0.45'
      return () => {
        ring.style.transform = 'scale(1)'
        ring.style.opacity = '0'
      }
    }

    const simulateVoice = createVoiceSimulator()
    const samples = Array.from({ length: totalSlots }, () => VOICE_REST_LEVEL)
    let phase = 0
    let smooth = VOICE_REST_LEVEL
    let last = performance.now()
    let frame = 0

    const tick = (now: number) => {
      const dt = Math.min(now - last, 100)
      last = now
      phase += dt / VOICE_SAMPLE_MS
      while (phase >= 1) {
        phase -= 1
        const live = latestRef.current.level
        const sample =
          live !== undefined
            ? clampBarLevel(live)
            : latestRef.current.simulate
              ? simulateVoice(now)
              : VOICE_REST_LEVEL
        if (isRtl) {
          samples.pop()
          samples.unshift(sample)
        } else {
          samples.shift()
          samples.push(sample)
        }
        takeRef.current.push(sample)
      }
      const shift = (isRtl ? 1 : -1) * phase * VOICE_BAR_PITCH
      row.style.transform = `translateX(${shift.toFixed(2)}px)`
      writeBarScales(barRefs.current, samples, (index) => recordingEdgeOpacity(index, totalSlots, isRtl))

      const latest = isRtl ? (samples[0] ?? VOICE_REST_LEVEL) : (samples[samples.length - 1] ?? VOICE_REST_LEVEL)
      smooth += (latest - smooth) * 0.18
      const lift = Math.max(0, smooth - VOICE_REST_LEVEL)
      ring.style.transform = `scale(${(1 + lift * 0.28).toFixed(3)})`
      ring.style.opacity = (0.38 + lift * 0.62).toFixed(3)
      frame = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      cancelAnimationFrame(frame)
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    let observer: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting) startLoop()
        else cancelAnimationFrame(frame)
      })
      observer.observe(root)
    }
    startLoop()

    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      ring.style.transform = 'scale(1)'
      ring.style.opacity = '0'
    }
  }, [recording, canLiveMove, barCount])

  // Review & idle waveform settling: condenses recorded peaks in review, or flattens cleanly in idle.
  const reviewPeaks = React.useMemo(() => {
    if (!reviewing) return []
    const source = peaks && peaks.length > 0 ? peaks : ownPeaks.length > 0 ? ownPeaks : takeRef.current
    return condenseVoiceLevels(source, barCount)
  }, [reviewing, peaks, ownPeaks, barCount])

  React.useLayoutEffect(() => {
    const row = rowRef.current
    if (recording || !row) return
    row.style.transform = 'translateX(0px)'
    const totalSlots = barCount + 1
    const levels = reviewing
      ? [...reviewPeaks, VOICE_REST_LEVEL]
      : Array.from({ length: totalSlots }, () => VOICE_REST_LEVEL)
    writeBarScales(barRefs.current, levels)
    writeBarScales(playedBarRefs.current, levels)
    const progress = reviewing && effectiveDuration > 0 ? playheadRef.current / effectiveDuration : 0
    writePlayedClip(playedRef.current, progress, readRtl())
  }, [recording, reviewing, reviewPeaks, barCount, effectiveDuration, readRtl])

  // Playback sweep loop: syncs clipPath to native `<audio>` when `src` is given, or runs a timed sweep without `src`.
  React.useEffect(() => {
    if (!playing || !reviewing) return
    const total = Math.max(effectiveDuration, 0.5)
    const isRtl = readRtl()
    const audio = audioRef.current

    let frame = 0
    let shownSecond = Math.floor(playheadRef.current)

    if (audio && latestRef.current.src) {
      const tickAudio = () => {
        const len = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : total
        const pos = Math.min(Math.max(0, audio.currentTime), len)
        playheadRef.current = pos
        writePlayedClip(playedRef.current, len > 0 ? pos / len : 0, isRtl)
        const whole = Math.floor(pos)
        if (whole !== shownSecond) {
          shownSecond = whole
          setPlayhead(pos)
        }
        if (!audio.paused && !audio.ended) {
          frame = requestAnimationFrame(tickAudio)
        }
      }
      frame = requestAnimationFrame(tickAudio)
      return () => cancelAnimationFrame(frame)
    }

    const startOffset = playheadRef.current >= total ? 0 : playheadRef.current
    const startedAt = performance.now() - startOffset * 1000
    const tickTimed = (now: number) => {
      const pos = Math.min((now - startedAt) / 1000, total)
      playheadRef.current = pos
      const progress = total > 0 ? pos / total : 1
      writePlayedClip(playedRef.current, progress, isRtl)
      const whole = Math.floor(pos)
      if (whole !== shownSecond || pos >= total) {
        shownSecond = whole
        setPlayhead(pos)
      }
      if (pos < total) {
        frame = requestAnimationFrame(tickTimed)
      } else {
        setPlaying(false)
        latestRef.current.onPlayingChange?.(false)
      }
    }
    frame = requestAnimationFrame(tickTimed)
    return () => cancelAnimationFrame(frame)
  }, [playing, reviewing, effectiveDuration, readRtl])

  const seekTo = React.useCallback(
    (seconds: number, autoPlay = false) => {
      if (!reviewing || effectiveDuration <= 0 || !Number.isFinite(seconds)) return
      const next = Math.min(Math.max(0, seconds), effectiveDuration)
      playheadRef.current = next
      setPlayhead(next)
      writePlayedClip(playedRef.current, next / effectiveDuration, readRtl())
      const audio = audioRef.current
      if (audio && latestRef.current.src) {
        audio.currentTime = next
        if (autoPlay) safePlayAudio(audio)
      } else if (autoPlay) {
        setPlaying(true)
        latestRef.current.onPlayingChange?.(true)
      }
    },
    [reviewing, effectiveDuration, readRtl],
  )

  const startPlayback = React.useCallback(() => {
    if (!reviewing || working || disabled) return
    const audio = audioRef.current
    if (audio && latestRef.current.src) {
      if (effectiveDuration > 0 && audio.currentTime >= effectiveDuration - 0.05) {
        audio.currentTime = 0
        playheadRef.current = 0
        setPlayhead(0)
        writePlayedClip(playedRef.current, 0, readRtl())
      }
      safePlayAudio(audio)
      return
    }
    if (effectiveDuration > 0 && playheadRef.current >= effectiveDuration) {
      playheadRef.current = 0
      setPlayhead(0)
      writePlayedClip(playedRef.current, 0, readRtl())
    }
    setPlaying(true)
    latestRef.current.onPlayingChange?.(true)
  }, [reviewing, working, disabled, effectiveDuration, readRtl])

  const pausePlayback = React.useCallback(() => {
    const audio = audioRef.current
    if (audio && latestRef.current.src) {
      audio.pause()
      return
    }
    setPlaying(false)
    latestRef.current.onPlayingChange?.(false)
  }, [])

  React.useImperativeHandle(
    ref,
    () => ({
      play: startPlayback,
      pause: pausePlayback,
      seek: seekTo,
    }),
    [startPlayback, pausePlayback, seekTo],
  )

  const startRecording = () => {
    if (disabled || working) return
    setHasInteracted(true)
    setPlaying(false)
    setPlayhead(0)
    playheadRef.current = 0
    startedAtRef.current = Date.now()
    if (!isControlled) {
      setOwnElapsed(0)
      setOwnDuration(0)
      setOwnPeaks([])
      setOwnMode('recording')
    }
    bridge?.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: voiceWords.start })
    latestRef.current.onModeChange?.('recording')
    latestRef.current.onStart?.()
  }

  const stopRecording = () => {
    if (disabled) return
    const measured = Math.max(
      clampSeconds(latestRef.current.duration),
      (Date.now() - startedAtRef.current) / 1000,
      (takeRef.current.length * VOICE_SAMPLE_MS) / 1000,
    )
    const captured = takeRef.current.length > 0 ? condenseVoiceLevels(takeRef.current, barCount) : stillVoiceLevels(barCount)
    setPlaying(false)
    setPlayhead(0)
    playheadRef.current = 0
    writePlayedClip(playedRef.current, 0, readRtl())
    if (!isControlled) {
      setOwnDuration(measured)
      setOwnPeaks(captured)
      setOwnMode('review')
    }
    bridge?.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: voiceWords.stop })
    latestRef.current.onModeChange?.('review')
    latestRef.current.onStop?.(measured)
  }

  const finishReview = (sent: boolean) => {
    if (disabled || working) return
    if (audioRef.current) audioRef.current.pause()
    setPlaying(false)
    setPlayhead(0)
    playheadRef.current = 0
    writePlayedClip(playedRef.current, 0, readRtl())
    const take: VoiceTake = { duration: effectiveDuration, peaks: reviewPeaks }
    if (!isControlled) {
      setOwnMode('idle')
      setOwnDuration(0)
      setOwnElapsed(0)
      setOwnPeaks([])
    }
    latestRef.current.onModeChange?.('idle')
    // Return focus to the stationary main button before the review actions unmount.
    mainRef.current?.focus()
    if (sent) {
      bridge?.emit({ kind: 'commit', source: 'pointer', tone: 'commit', label: sendLabel ?? voiceWords.send })
      latestRef.current.onSend?.(take)
    } else {
      bridge?.emit({ kind: 'commit', source: 'pointer', tone: 'toggle', label: discardLabel ?? voiceWords.discard })
      latestRef.current.onDiscard?.()
    }
  }

  const handleMainClick = () => {
    if (disabled || working) return
    if (recording) stopRecording()
    else if (reviewing) {
      if (playing) pausePlayback()
      else startPlayback()
    } else startRecording()
  }

  const secondAtPointer = (track: HTMLElement, clientX: number): number => {
    const box = track.getBoundingClientRect()
    if (box.width <= 0 || effectiveDuration <= 0) return 0
    const fraction = Math.min(1, Math.max(0, (clientX - box.left) / box.width))
    return (readRtl() ? 1 - fraction : fraction) * effectiveDuration
  }

  const handleTrackPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!seekable || !event.isPrimary || event.button !== 0) return
    scrubPointerIdRef.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    seekTo(secondAtPointer(event.currentTarget, event.clientX))
  }

  const handleTrackPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!seekable || scrubPointerIdRef.current !== event.pointerId) return
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    seekTo(secondAtPointer(event.currentTarget, event.clientX))
  }

  const handleTrackPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scrubPointerIdRef.current !== event.pointerId) return
    scrubPointerIdRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleTrackKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!seekable || event.altKey || event.ctrlKey || event.metaKey) return
    const rtl = readRtl()
    const current = playheadRef.current
    const moves: Record<string, number> = {
      ArrowRight: current + (rtl ? -VOICE_SEEK_STEP : VOICE_SEEK_STEP),
      ArrowLeft: current + (rtl ? VOICE_SEEK_STEP : -VOICE_SEEK_STEP),
      ArrowUp: current + VOICE_SEEK_STEP,
      ArrowDown: current - VOICE_SEEK_STEP,
      PageUp: current + VOICE_PAGE_STEP,
      PageDown: current - VOICE_PAGE_STEP,
      Home: 0,
      End: effectiveDuration,
    }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    const clamped = Math.min(Math.max(0, next), effectiveDuration)
    if (clamped === 0 || clamped === effectiveDuration) {
      bridge?.emit({ kind: 'detent', source: 'keyboard', tone: 'detent', label: audioWords.position })
    }
    seekTo(clamped)
  }

  const faces: Record<Face, boolean> = {
    mic: mode === 'idle' && !working,
    stop: recording,
    play: reviewing && !playing && !working,
    pause: reviewing && playing && !working,
  }
  const mainLabel = recording
    ? voiceWords.stop
    : reviewing
      ? playing
        ? voiceWords.pause
        : voiceWords.play
      : voiceWords.start
  const idleText = hint ?? (coarse ? voiceWords.idleTouch : voiceWords.idle)
  const statusText = working ? busy : recording ? voiceWords.listening : reviewing ? voiceWords.ready : idleText
  const reviewClockSeconds = effectiveDuration > 0 && effectiveDuration < 1 ? 1 : effectiveDuration
  const displayedSeconds = reviewing ? (playing || playhead > 0 ? playhead : reviewClockSeconds) : recording ? effectiveDuration : 0
  const timerText = formatClock(displayedSeconds)
  const totalClockText = formatClock(reviewClockSeconds)
  const currentClockText = formatClock(playhead)
  const groupLabel = label ?? voiceWords.label
  const liveAnnouncement = !hasInteracted && !working
    ? ''
    : working
      ? busy
      : recording
        ? voiceWords.recordingAnnouncement
        : reviewing
          ? voiceWords.readyAnnouncement
          : ''

  const mainButton = (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      <span
        ref={ringRef}
        aria-hidden="true"
        data-slot="voice-recorder-halo"
        className="pointer-events-none absolute inset-0 rounded-full bg-accent-soft opacity-0"
      />
      <Button
        ref={mainRef}
        data-slot="voice-recorder-main"
        type="button"
        variant={mode === 'idle' ? 'outline' : 'secondary'}
        size="icon"
        animated={animated}
        disabled={disabled}
        loading={working}
        aria-label={mainLabel}
        aria-pressed={recording ? true : undefined}
        className={cn(
          'relative rounded-full',
          compact ? 'size-12' : 'size-16',
          recording && 'bg-spot-soft text-spot hover:bg-spot-soft active:bg-spot-soft',
        )}
        onClick={handleMainClick}
      >
        {working ? null : <ControlFaces visible={faces} compact={compact} />}
      </Button>
    </div>
  )

  const waveInner = (
    <>
      <div ref={rowRef} data-slot="voice-recorder-bars" className="flex h-8 w-full items-center gap-0.5">
        {barSlots.map((id, i) => (
          <span
            key={id}
            ref={(el) => {
              barRefs.current[i] = el
            }}
            data-slot="voice-recorder-bar"
            className={cn(
              'h-full w-0.75 shrink-0 rounded-full',
              recording ? 'bg-accent-mark' : 'bg-ink/20',
            )}
            style={{
              transform: `scaleY(${VOICE_REST_LEVEL})`,
              transitionDelay: recording || !motionAllowed ? undefined : `${Math.min(barCount - i, 48) * 4}ms`,
            }}
          />
        ))}
      </div>
      <div
        ref={playedRef}
        aria-hidden="true"
        data-slot="voice-recorder-played"
        className={cn(
          'pointer-events-none absolute inset-x-0 flex h-8 items-center gap-0.5',
          reviewing ? 'opacity-100' : 'opacity-0',
        )}
        style={{ clipPath: 'inset(0 100% 0 0)' }}
      >
        {barSlots.map((id, i) => (
          <span
            key={id}
            ref={(el) => {
              playedBarRefs.current[i] = el
            }}
            data-slot="voice-recorder-played-bar"
            className="h-full w-0.75 shrink-0 rounded-full bg-accent-mark"
            style={{ transform: `scaleY(${VOICE_REST_LEVEL})` }}
          />
        ))}
      </div>
    </>
  )

  const waveform = reviewing ? (
    <div
      ref={waveBoxRef}
      role="slider"
      tabIndex={disabled ? undefined : 0}
      aria-label={audioWords.position}
      aria-valuemin={0}
      aria-valuemax={Math.round(effectiveDuration)}
      aria-valuenow={Math.round(playhead)}
      aria-valuetext={audioWords.timeOf(currentClockText, totalClockText)}
      aria-disabled={seekable ? undefined : true}
      data-slot="voice-recorder-wave"
      className={cn(
        'relative flex h-8 w-full min-w-0 touch-pan-y items-center overflow-hidden rounded-sm pointer-coarse:min-h-11',
        !compact && 'max-w-72',
        seekable && 'cursor-pointer',
        FOCUS_RING,
      )}
      onPointerDown={handleTrackPointerDown}
      onPointerMove={handleTrackPointerMove}
      onPointerUp={handleTrackPointerEnd}
      onPointerCancel={handleTrackPointerEnd}
      onLostPointerCapture={handleTrackPointerEnd}
      onKeyDown={handleTrackKeyDown}
    >
      {waveInner}
    </div>
  ) : (
    <div
      ref={waveBoxRef}
      aria-hidden="true"
      data-slot="voice-recorder-wave"
      className={cn(
        'relative flex h-8 w-full min-w-0 items-center overflow-hidden rounded-sm',
        !compact && 'max-w-72',
      )}
    >
      {waveInner}
    </div>
  )

  const reviewActions = (
    <div
      data-slot="voice-recorder-actions"
      className={cn(
        compact
          ? 'grid w-full grid-cols-2 gap-2 border-t border-line pt-3'
          : 'flex items-center justify-center gap-2',
      )}
    >
      <Button
        data-action="discard"
        type="button"
        variant={compact ? 'outline' : 'ghost'}
        size="sm"
        animated={animated}
        disabled={disabled || working}
        className={compact ? 'w-full' : undefined}
        onClick={() => finishReview(false)}
      >
        <Icon name="close" />
        {discardLabel ?? voiceWords.discard}
      </Button>
      <Button
        data-action="send"
        type="button"
        variant={primary ? 'default' : 'secondary'}
        size="sm"
        animated={animated}
        disabled={disabled || working}
        className={compact ? 'w-full' : undefined}
        onClick={() => finishReview(true)}
      >
        {sendLabel ?? voiceWords.send}
        <Icon name="send" />
      </Button>
    </div>
  )

  const transcriptView =
    transcript === undefined || transcript === '' ? null : (
      <p
        data-slot="voice-recorder-transcript"
        className={cn(
          'max-h-24 w-full overflow-y-auto text-sm text-ink-soft',
          !compact && 'max-w-sm text-center',
        )}
      >
        {transcript}
      </p>
    )

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={groupLabel}
      data-slot="voice-recorder"
      data-mode={mode}
      data-layout={compact ? 'compact' : 'stacked'}
      data-surface={plain ? 'plain' : 'raised'}
      data-playing={playing ? '' : undefined}
      data-busy={working ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-animated={motionAllowed ? '' : undefined}
      {...ownColorAttrs(color)}
      className={cn(
        '@container/voice-recorder flex min-w-0 flex-col',
        compact ? 'gap-3' : 'items-center gap-3',
        !plain && (compact ? 'rounded-lg bg-raised p-3 shadow-xs' : 'rounded-lg bg-raised px-6 py-5 shadow-xs'),
        'data-disabled:opacity-50 data-disabled:[&_button]:opacity-100',
        className,
      )}
    >
      {src ? (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          hidden
          onLoadedMetadata={(event) => {
            const d = event.currentTarget.duration
            if (Number.isFinite(d) && d > 0) setAudioLength(d)
          }}
          onDurationChange={(event) => {
            const d = event.currentTarget.duration
            if (Number.isFinite(d) && d > 0) setAudioLength(d)
          }}
          onPlay={() => {
            setPlaying(true)
            latestRef.current.onPlayingChange?.(true)
          }}
          onPause={() => {
            setPlaying(false)
            latestRef.current.onPlayingChange?.(false)
          }}
          onEnded={() => {
            setPlaying(false)
            if (effectiveDuration > 0) {
              playheadRef.current = effectiveDuration
              setPlayhead(effectiveDuration)
              writePlayedClip(playedRef.current, 1, readRtl())
            }
            latestRef.current.onPlayingChange?.(false)
          }}
        />
      ) : null}

      {compact ? (
        <>
          <div data-slot="voice-recorder-transport" className="flex min-w-0 items-center gap-3">
            {mainButton}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div data-slot="voice-recorder-meta" className="flex min-w-0 items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  {recording ? (
                    <span aria-hidden="true" data-slot="voice-recorder-rec-dot" className="size-1.5 shrink-0 rounded-full bg-spot-mark" />
                  ) : null}
                  <span
                    data-slot="voice-recorder-caption"
                    className={cn('truncate text-xs', recording || working ? 'font-medium text-ink' : 'text-ink-soft')}
                  >
                    {statusText}
                  </span>
                </span>
                <span
                  data-slot="voice-recorder-clock"
                  className={cn('shrink-0 font-numeric text-xs tabular-nums', mode === 'idle' ? 'text-ink-mute' : 'text-ink-soft')}
                >
                  {timerText}
                </span>
              </div>
              {waveform}
            </div>
          </div>
          {transcriptView}
          {reviewing ? reviewActions : null}
        </>
      ) : (
        <>
          <div data-slot="voice-recorder-stage" className="flex w-full min-w-0 flex-col items-center gap-2.5">
            {mainButton}
            <span
              data-slot="voice-recorder-clock"
              className={cn('relative font-numeric text-sm tabular-nums', mode === 'idle' ? 'text-ink-mute' : 'text-ink-soft')}
            >
              <span
                aria-hidden="true"
                data-slot="voice-recorder-rec-dot"
                className={cn(
                  'pointer-events-none absolute top-1/2 end-full me-2 size-1.5 -translate-y-1/2 rounded-full bg-spot-mark',
                  recording ? 'opacity-100' : 'opacity-0',
                )}
              />
              {timerText}
            </span>
            {waveform}
            {transcriptView}
            <div data-slot="voice-recorder-foot" className="flex min-h-9 w-full items-center justify-center">
              {reviewing ? (
                reviewActions
              ) : (
                <span data-slot="voice-recorder-caption" className="text-xs text-ink-soft">
                  {statusText}
                </span>
              )}
            </div>
          </div>
        </>
      )}

      {error === undefined || error === '' ? null : <Note tone="error" title={error} className="w-full" />}

      <output aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </output>
    </div>
  )
}

export { VoiceRecorder }
