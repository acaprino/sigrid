// A turntable audio player card with a spinning, scrubbable vinyl disc, pivoting tonearm, live five-bar equalizer,
// RPM readout, rubber-band scrubber with odometer time, and previous / play-pause / next transport controls.
// Adapted from Kokonut UI Now Playing 2.0.0 (MIT, https://kokonutui.com/r/liquid-glass-card.json), credited in THIRD_PARTY.md.
// Plays real audio when tracks supply `src` (exposing the same `AudioPlayerHandle` ref as `AudioPlayer`), or runs a
// timed/external-engine playback loop when `src` is omitted. Uses Sigrid theme tokens, icons, focus rings, motion
// preferences, RTL mirroring and English/Italian words; glass comes solely from the theme's `material`.
'use client'

/**
 * @author: @dorianbaffier
 * @description: Now Playing - music card with a spinning, scrubbable disc
 * @version: 2.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import * as React from 'react'
import { Icon } from '../icons'
import { formatClock } from '../internal/clock-time'
import { useInteractionBridge } from '../internal/interaction'
import { useMotionAllowed, useMotionSettings } from '../internal/motion'
import { movementPlays } from '../internal/motion-registry'
import { ownColorAttrs } from '../internal/own-color'
import {
  TURNTABLE_BAR_COUNT,
  TURNTABLE_BAR_REST,
  TURNTABLE_CRUISE,
  TURNTABLE_DEAD_ZONE,
  TURNTABLE_HOLD_SETTLE_S,
  TURNTABLE_MAX_DT,
  TURNTABLE_MAX_OMEGA,
  TURNTABLE_PAGE_STEP,
  TURNTABLE_RESTART_THRESHOLD,
  TURNTABLE_RUBBER_MAX,
  TURNTABLE_SEEK_STEP,
  TURNTABLE_STALE_MOVE_MS,
  TURNTABLE_VELOCITY_WINDOW_MS,
  clamp,
  createTurntableEngine,
  dampOverdrag,
  formatDiscRotation,
  formatRpmValue,
  integrateDisc,
  scrubGain,
  stopCruise,
  updateMeter,
  type TurntableEngine,
} from '../internal/turntable-engine'
import { FOCUS_RING } from '../lib/focus'
import { cn, isEmptyNode } from '../lib/utils'
import { Button } from '../primitives/button'
import { safePicture } from '../primitives/picture'
import { Tooltip } from '../primitives/tooltip'
import { DEFAULT_WORDS, useWords } from '../words'
import type { AudioPlayerHandle } from '../components/audio-player'

/** Built-in lopsided geometric centre label designs printed on the disc so rotation reads at a glance. */
export type TurntableLabelArt = 0 | 1 | 2

/** One track loaded in `TurntablePlayer`. Supply `src` for native audio playback, or omit it for a timed preview. */
export type TurntableTrack = {
  /** Optional stable identifier when tracks reorder or share a title. */
  id?: string | undefined
  /** Audio URL to play. Omit when driving an external player or running a timed preview. */
  src?: string | undefined
  /** Track title shown beside the vinyl platter. */
  title: React.ReactNode
  /** Artist or quieter line shown under the title. */
  artist?: React.ReactNode
  /** Length in seconds, used before the audio file reports its own duration or without `src`. */
  duration?: number | undefined
  /** Safe cover image URL printed on the centre label, or a built-in geometric label design (`0`, `1`, `2`). */
  artwork?: string | TurntableLabelArt | undefined
}

export type TurntablePlayerProps = {
  /** One or more tracks to play. */
  tracks: readonly TurntableTrack[]
  /** Accessible name for the player group. Defaults to the current track title when string, or the localized player label. */
  label?: string | undefined
  /** Status eyebrow beside the equalizer bars. Defaults to «Now playing» while it plays and «Paused» while it rests (localized); pass `null` to hide. */
  status?: React.ReactNode
  /** Index of the track loaded first when uncontrolled. */
  defaultTrack?: number | undefined
  /** Controlled index of the active track. */
  trackIndex?: number | undefined
  /** Start playing on mount. Default `false` (calm at rest until pressed). */
  autoPlay?: boolean | undefined
  /** No raised surface of its own, for placing inside a `Card` or sheet (R4: a raised surface holds no other). */
  plain?: boolean | undefined
  /** Platter spin, flick inertia, tonearm glide, equalizer motion, rolling digits and rubber-band spring. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the meter, progress fill and label art, in place of the accent: a tint of the toolkit's
   * colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or palette (`COLORS`), or any `#rrggbb`.
   */
  color?: string | undefined
  /** The active track changed via Previous, Next or end-of-track advance. */
  onTrackChange?: ((index: number, track: TurntableTrack) => void) | undefined
  /** Custom handler for the Previous button (overrides built-in restart/previous behaviour). */
  onPrevious?: (() => void) | undefined
  /** Custom handler for the Next button (overrides built-in track advance). */
  onNext?: (() => void) | undefined
  /** Playback position changed, in whole or fractional seconds. */
  onTimeChange?: ((seconds: number) => void) | undefined
  /** Playback started or paused. */
  onPlayingChange?: ((playing: boolean) => void) | undefined
  /** The active track reached its end. */
  onEnded?: (() => void) | undefined
  /** Imperative `play`, `pause` and `seek` handle, matching `AudioPlayer`. */
  ref?: React.Ref<AudioPlayerHandle> | undefined
  className?: string | undefined
}

const GROOVES = [28, 31, 34, 37, 40, 43, 46] as const
const DOT_GRID = Array.from({ length: 25 }, (_, i) => ({
  x: 26 + (i % 5) * 12,
  y: 26 + Math.floor(i / 5) * 12,
  lit: i === 8,
}))

/** Start playing an HTML audio element; a browser refusal leaves playback at rest. */
function startAudio(el: HTMLAudioElement): void {
  try {
    void (el.play() as Promise<void> | undefined)?.catch(() => {})
  } catch {
    // Nothing to play.
  }
}

function capturePointer(el: HTMLElement, id: number): void {
  try {
    el.setPointerCapture(id)
  } catch {
    // Synthetic pointer events have no active pointer id to capture.
  }
}

function releasePointer(el: HTMLElement, id: number): void {
  try {
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
  } catch {
    // Nothing to release.
  }
}

/* ------------------------------ Rolling time ------------------------------ */

function RollDigit({ value, direction, rolling }: { value: string; direction: 1 | -1; rolling: boolean }) {
  const [state, setState] = React.useState<{
    current: string
    previous: string | null
    count: number
    direction: 1 | -1
  }>({ current: value, previous: null, count: 0, direction })

  if (state.current !== value) {
    setState({ current: value, previous: state.current, count: state.count + 1, direction })
  }

  const dir = state.direction > 0 ? 'up' : 'down'
  return (
    <span data-slot="turntable-player-digit" className="relative inline-block overflow-hidden">
      {rolling && state.previous !== null ? (
        <span
          key={`p${state.count}`}
          data-slot="turntable-player-roll-prev"
          data-dir={dir}
          className="absolute inset-0"
        >
          {state.previous}
        </span>
      ) : null}
      <span
        key={rolling ? `c${state.count}` : 'static'}
        data-slot="turntable-player-roll-curr"
        data-dir={rolling && state.count > 0 ? dir : undefined}
        className="block"
      >
        {state.current}
      </span>
    </span>
  )
}

function RollingTime({ seconds, direction, rolling }: { seconds: number; direction: 1 | -1; rolling: boolean }) {
  // Count slots from the right so seconds keep their identity when minutes gain a digit.
  const chars = formatClock(seconds).split('').reverse()
  return (
    <span aria-hidden="true" className="inline-flex flex-row-reverse">
      {chars.map((char, slot) =>
        char === ':' ? (
          <span key={`colon-${slot}`}>:</span>
        ) : (
          <RollDigit key={`slot-${slot}`} value={char} direction={direction} rolling={rolling} />
        ),
      )}
    </span>
  )
}

/* --------------------------------- Artwork -------------------------------- */

function LabelArt({ variant }: { variant: TurntableLabelArt }) {
  if (variant === 1) {
    return (
      <g>
        <path className="fill-accent-mark" d="M50 50 L50 8 A42 42 0 0 1 92 50 Z" />
        <path data-slot="turntable-player-label-ink" d="M50 50 L8 50 A42 42 0 0 1 50 8 Z" />
        <rect data-slot="turntable-player-label-ink" height="6" rx="1" width="30" x="50" y="62" />
        <rect data-slot="turntable-player-label-ink" height="6" rx="1" width="20" x="50" y="72" />
      </g>
    )
  }
  if (variant === 2) {
    return (
      <g>
        {DOT_GRID.map((dot) => (
          <circle
            key={`${dot.x}-${dot.y}`}
            className={dot.lit ? 'fill-accent-mark' : undefined}
            data-slot={dot.lit ? undefined : 'turntable-player-label-ink'}
            cx={dot.x}
            cy={dot.y}
            r={dot.lit ? 5.5 : 2.6}
          />
        ))}
      </g>
    )
  }
  return (
    <g>
      <circle className="fill-accent-mark" cx="64" cy="36" r="20" />
      <rect data-slot="turntable-player-label-ink" height="5" width="64" x="18" y="60" />
      <rect data-slot="turntable-player-label-ink" height="5" width="52" x="18" y="70" />
      <rect data-slot="turntable-player-label-ink" height="5" width="40" x="18" y="80" />
    </g>
  )
}

function VinylDisc({ artwork, fallbackVariant }: { artwork: string | TurntableLabelArt | undefined; fallbackVariant: TurntableLabelArt }) {
  const clipId = React.useId()
  const picture = typeof artwork === 'string' ? safePicture(artwork) : undefined
  const geometric: TurntableLabelArt = typeof artwork === 'number' ? artwork : fallbackVariant

  return (
    <svg aria-hidden="true" className="block size-full" viewBox="0 0 100 100">
      <circle data-slot="turntable-player-vinyl" cx="50" cy="50" r="50" />
      {GROOVES.map((r) => (
        <circle key={r} data-slot="turntable-player-groove" cx="50" cy="50" r={r} strokeWidth="0.6" />
      ))}
      <circle data-slot="turntable-player-rim" cx="50" cy="50" r="49" strokeWidth="0.8" />
      <clipPath id={clipId}>
        <circle cx="50" cy="50" r="24" />
      </clipPath>
      <circle data-slot="turntable-player-label" cx="50" cy="50" r="24" />
      {picture ? (
        <image href={picture} clipPath={`url(#${clipId})`} x="26" y="26" width="48" height="48" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <g clipPath={`url(#${clipId})`} transform="translate(26 26) scale(0.48)">
          <LabelArt variant={geometric} />
        </g>
      )}
      <circle data-slot="turntable-player-spindle" cx="50" cy="50" r="1.8" />
    </svg>
  )
}

function Tonearm() {
  return (
    <span aria-hidden="true" data-slot="turntable-player-arm-wrap" className="pointer-events-none absolute rtl:-scale-x-100">
      <svg data-slot="turntable-player-tonearm" viewBox="0 0 40 110">
        <circle data-slot="turntable-player-tonearm-pivot" cx="31" cy="11" r="8" />
        <circle data-slot="turntable-player-tonearm-pin" cx="31" cy="11" r="3" />
        <path data-slot="turntable-player-tonearm-arm" d="M31 11 L31 70 L18 92" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
        <rect data-slot="turntable-player-tonearm-head" height="12" rx="1.5" transform="rotate(32 16 96)" width="7" x="12.5" y="90" />
      </svg>
    </span>
  )
}

/* ----------------------------- TurntablePlayer ---------------------------- */

/** A vinyl turntable music player with a scrubbable spinning disc, pivoting tonearm, live equalizer and transport controls. */
function TurntablePlayer({
  tracks,
  label,
  status,
  defaultTrack = 0,
  trackIndex: controlledIndex,
  autoPlay = false,
  plain = false,
  animated,
  color,
  onTrackChange,
  onPrevious,
  onNext,
  onTimeChange,
  onPlayingChange,
  onEnded,
  ref,
  className,
}: TurntablePlayerProps) {
  const allWords = useWords().audio
  const words = {
    play: allWords.play,
    pause: allWords.pause,
    position: allWords.position,
    timeOf: allWords.timeOf,
    player: allWords.player ?? DEFAULT_WORDS.audio.player!,
    nowPlaying: allWords.nowPlaying ?? DEFAULT_WORDS.audio.nowPlaying!,
    paused: allWords.paused ?? DEFAULT_WORDS.audio.paused!,
    previous: allWords.previous ?? DEFAULT_WORDS.audio.previous!,
    next: allWords.next ?? DEFAULT_WORDS.audio.next!,
    spinToScrub: allWords.spinToScrub ?? DEFAULT_WORDS.audio.spinToScrub!,
    rpm: allWords.rpm ?? DEFAULT_WORDS.audio.rpm!,
  }

  const moving = useMotionAllowed(animated)
  const motionSettings = useMotionSettings()
  const canRoll = moving && movementPlays('live', motionSettings)
  const canRubber = moving && movementPlays('rubber', motionSettings)
  const bridge = useInteractionBridge()

  const safeCount = tracks.length
  const [uncontrolledIndex, setUncontrolledIndex] = React.useState(() =>
    safeCount > 0 ? clamp(defaultTrack, 0, safeCount - 1) : 0,
  )
  const activeIndex = safeCount > 0 ? clamp(controlledIndex ?? uncontrolledIndex, 0, safeCount - 1) : 0
  const track = tracks[activeIndex]
  const hasSrc = Boolean(track?.src)

  const [audioLength, setAudioLength] = React.useState<number | undefined>(undefined)
  const [playing, setPlaying] = React.useState(() => (hasSrc ? false : autoPlay))
  const [clock, setClock] = React.useState<{ s: number; dir: 1 | -1 }>({ s: 0, dir: 1 })

  const declaredDuration = track?.duration !== undefined && Number.isFinite(track.duration) && track.duration > 0 ? track.duration : 0
  const total = audioLength ?? declaredDuration
  const seekable = total > 0

  const [engine] = React.useState<TurntableEngine>(() => createTurntableEngine(total, !hasSrc && autoPlay, moving))
  const engineRef = React.useRef<TurntableEngine>(engine)

  const rootRef = React.useRef<HTMLDivElement>(null)
  const audioRef = React.useRef<HTMLAudioElement>(null)
  const discRef = React.useRef<HTMLDivElement>(null)
  const fillRef = React.useRef<HTMLDivElement>(null)
  const railRef = React.useRef<HTMLDivElement>(null)
  const rpmRef = React.useRef<HTMLSpanElement>(null)
  const barRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const wakeRef = React.useRef<() => void>(() => undefined)
  const clockRef = React.useRef(0)
  const pendingPlayRef = React.useRef(autoPlay && hasSrc)
  const scrubPauseRef = React.useRef(false)
  const coastDirtyRef = React.useRef(false)
  const activeIndexRef = React.useRef(activeIndex)
  const trackKeyRef = React.useRef<string>(`${activeIndex}:${track?.id ?? ''}:${track?.src ?? ''}`)

  const callbacksRef = React.useRef({ onTrackChange, onPrevious, onNext, onTimeChange, onPlayingChange, onEnded, tracks, words, canRubber })
  React.useEffect(() => {
    callbacksRef.current = { onTrackChange, onPrevious, onNext, onTimeChange, onPlayingChange, onEnded, tracks, words, canRubber }
    activeIndexRef.current = activeIndex
  })

  const syncAudioTime = React.useCallback((seconds: number) => {
    const el = audioRef.current
    if (!el) return
    const end = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : seconds
    el.currentTime = clamp(seconds, 0, end)
  }, [])

  // Keep engine duration and motion flag synchronized with props and audio metadata.
  React.useEffect(() => {
    const e = engineRef.current
    if (!e) return
    e.duration = total
    if (e.time > total && total > 0) e.time = total
    wakeRef.current()
  }, [total])

  React.useEffect(() => {
    const e = engineRef.current
    if (!e) return
    e.moving = moving
    if (!moving) stopCruise(e, discRef.current)
    wakeRef.current()
  }, [moving])

  // Reset timeline when the active track changes (controlled or uncontrolled).
  const currentKey = `${activeIndex}:${track?.id ?? ''}:${track?.src ?? ''}`
  React.useEffect(() => {
    if (trackKeyRef.current === currentKey) return
    trackKeyRef.current = currentKey
    setAudioLength(undefined)
    const e = engineRef.current
    if (e) {
      e.time = 0
      e.duration = declaredDuration
    }
    clockRef.current = 0
    setClock({ s: 0, dir: 1 })
    const el = audioRef.current
    if (el) {
      el.currentTime = 0
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false
        startAudio(el)
      }
    }
    wakeRef.current()
  }, [currentKey, declaredDuration])

  // Honor explicit autoPlay on mount when audio `src` is provided.
  React.useEffect(() => {
    if (!pendingPlayRef.current) return
    const el = audioRef.current
    if (!el) return
    pendingPlayRef.current = false
    startAudio(el)
  }, [hasSrc])

  const selectTrack = React.useCallback(
    (rawIndex: number, keepPlaying: boolean) => {
      const list = callbacksRef.current.tracks
      if (list.length === 0) return
      const nextIndex = ((rawIndex % list.length) + list.length) % list.length
      const nextTrack = list[nextIndex]
      if (!nextTrack) return
      pendingPlayRef.current = keepPlaying && Boolean(nextTrack.src)
      const e = engineRef.current
      if (e) {
        e.time = 0
        e.duration = nextTrack.duration && Number.isFinite(nextTrack.duration) && nextTrack.duration > 0 ? nextTrack.duration : 0
        e.playing = keepPlaying
      }
      clockRef.current = 0
      setClock({ s: 0, dir: 1 })
      if (controlledIndex === undefined) setUncontrolledIndex(nextIndex)
      setPlaying(keepPlaying)
      callbacksRef.current.onTrackChange?.(nextIndex, nextTrack)
      callbacksRef.current.onTimeChange?.(0)
      wakeRef.current()
    },
    [controlledIndex],
  )

  const setPlayingState = React.useCallback(
    (nextPlaying: boolean) => {
      const e = engineRef.current
      if (!e) return
      if (nextPlaying && e.duration > 0 && e.time >= e.duration) {
        e.time = 0
        syncAudioTime(0)
      }
      const el = audioRef.current
      if (el && track?.src) {
        if (nextPlaying) {
          scrubPauseRef.current = false
          startAudio(el)
        } else {
          scrubPauseRef.current = false
          if (!el.paused) {
            el.pause()
          } else {
            e.playing = false
            stopCruise(e, discRef.current)
            setPlaying(false)
            callbacksRef.current.onPlayingChange?.(false)
            wakeRef.current()
          }
        }
        return
      }
      e.playing = nextPlaying
      if (!nextPlaying) stopCruise(e, discRef.current)
      setPlaying(nextPlaying)
      callbacksRef.current.onPlayingChange?.(nextPlaying)
      wakeRef.current()
    },
    [syncAudioTime, track?.src],
  )

  const seekTo = React.useCallback(
    (seconds: number, play = false) => {
      const e = engineRef.current
      if (!e || !Number.isFinite(seconds)) return
      const end = e.duration > 0 ? e.duration : seconds
      const clamped = clamp(seconds, 0, end)
      e.time = clamped
      syncAudioTime(clamped)
      const whole = Math.floor(clamped)
      const dir = whole >= clockRef.current ? 1 : -1
      clockRef.current = whole
      setClock({ s: whole, dir })
      callbacksRef.current.onTimeChange?.(clamped)
      if (play) setPlayingState(true)
      wakeRef.current()
    },
    [setPlayingState, syncAudioTime],
  )

  React.useImperativeHandle(
    ref,
    () => ({
      play: () => setPlayingState(true),
      pause: () => setPlayingState(false),
      seek: seekTo,
    }),
    [seekTo, setPlayingState],
  )

  // Single rAF loop drives platter inertia, equalizer bars, progress fill and clock, sleeping whenever idle or off-screen.
  React.useEffect(() => {
    const e = engineRef.current
    if (!e) return
    let raf = 0
    let last = 0

    const paintFrame = () => {
      const disc = discRef.current
      const fill = fillRef.current
      const rpm = rpmRef.current
      if (disc && !e.cruise) disc.style.transform = formatDiscRotation(e.angle)
      if (fill) {
        const p = e.duration > 0 ? clamp(e.time / e.duration, 0, 1) : 0
        fill.style.transform = `scaleX(${p.toFixed(4)})`
      }
      const labelText = callbacksRef.current.words.rpm(formatRpmValue(e))
      if (rpm && rpm.textContent !== labelText) rpm.textContent = labelText
      const whole = Math.floor(e.time)
      if (whole !== clockRef.current) {
        const dir = whole > clockRef.current ? 1 : -1
        clockRef.current = whole
        setClock({ s: whole, dir })
        if (!audioRef.current) callbacksRef.current.onTimeChange?.(e.time)
      }
    }

    const handleEnds = () => {
      if (e.duration > 0 && e.time >= e.duration) {
        if (e.playing && !e.held && !e.barDrag && !audioRef.current) {
          callbacksRef.current.onEnded?.()
          if (callbacksRef.current.tracks.length > 1) {
            selectTrack(activeIndexRef.current + 1, true)
            return
          }
          e.time = e.duration
          e.playing = false
          stopCruise(e, discRef.current)
          setPlaying(false)
          callbacksRef.current.onPlayingChange?.(false)
          return
        }
        e.time = e.duration
      }
      if (e.time < 0) e.time = 0
    }

    const isAwake = () => e.playing || e.held || e.barDrag || e.omega !== 0 || e.env > 0

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, TURNTABLE_MAX_DT) : 0
      last = now
      const el = audioRef.current
      const audioDriven = Boolean(el && !el.paused && !scrubPauseRef.current)

      if (e.held) {
        e.scrubOmega *= Math.exp(-dt / TURNTABLE_HOLD_SETTLE_S)
      } else if (!e.barDrag) {
        integrateDisc(e, dt, discRef.current, audioDriven)
        if (audioDriven && el) {
          e.time = el.currentTime
        } else if (scrubPauseRef.current && el && e.playing && e.omega === TURNTABLE_CRUISE) {
          // Coasting finished after a flick: resume real audio from the landed position.
          scrubPauseRef.current = false
          coastDirtyRef.current = false
          const end = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : e.duration
          el.currentTime = clamp(e.time, 0, end)
          startAudio(el)
        } else if (coastDirtyRef.current && el && !e.playing && e.omega === 0) {
          // Paused flick settled to rest: sync the audio element so a later play starts here.
          coastDirtyRef.current = false
          const end = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : e.duration
          el.currentTime = clamp(e.time, 0, end)
          callbacksRef.current.onTimeChange?.(e.time)
        }
      }

      handleEnds()
      updateMeter(e, dt, barRefs.current)
      paintFrame()

      if (isAwake() && e.visible) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
        last = 0
      }
    }

    const wake = () => {
      paintFrame()
      if (raf === 0 && e.visible) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    }
    wakeRef.current = wake

    let inView = true
    const syncVisibility = () => {
      e.visible = inView && !document.hidden
      if (e.visible) {
        e.cruise?.play()
        wake()
      } else {
        e.cruise?.pause()
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined' && rootRef.current) {
      observer = new IntersectionObserver(([entry]) => {
        inView = entry?.isIntersecting ?? true
        syncVisibility()
      })
      observer.observe(rootRef.current)
    }
    document.addEventListener('visibilitychange', syncVisibility)
    wake()

    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      document.removeEventListener('visibilitychange', syncVisibility)
      e.cruise?.cancel()
      e.cruise = null
    }
  }, [selectTrack])

  if (!track) return null

  const togglePlay = () => setPlayingState(!playing)

  const handlePrevious = () => {
    if (onPrevious) {
      onPrevious()
      return
    }
    const e = engineRef.current
    if (e && (e.time > TURNTABLE_RESTART_THRESHOLD || tracks.length <= 1)) {
      seekTo(0)
      return
    }
    selectTrack(activeIndex - 1, playing)
  }

  const handleNext = () => {
    if (onNext) {
      onNext()
      return
    }
    if (tracks.length <= 1) return
    selectTrack(activeIndex + 1, playing)
  }

  /* ---------------------------- Disc scrubbing ---------------------------- */

  const pointerAngle = (e: TurntableEngine, clientX: number, clientY: number) => {
    const dx = clientX - e.center.x
    const dy = clientY - e.center.y
    return {
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      distance: Math.hypot(dx, dy),
    }
  }

  const onDiscDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e || !seekable || event.button !== 0 || e.pointerId !== null) return
    e.pointerId = event.pointerId
    capturePointer(event.currentTarget, event.pointerId)
    const rect = event.currentTarget.getBoundingClientRect()
    e.center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    stopCruise(e, discRef.current)
    const el = audioRef.current
    if (el && !el.paused) {
      scrubPauseRef.current = true
      el.pause()
    }
    e.held = true
    e.omega = 0
    e.scrubOmega = 0
    e.pointerAngle = pointerAngle(e, event.clientX, event.clientY).angle
    e.lastMoveAt = performance.now()
    e.samples = [{ t: e.lastMoveAt, a: e.angle }]
    wakeRef.current()
  }

  const onDiscMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e?.held || e.pointerId !== event.pointerId) return
    const { angle, distance } = pointerAngle(e, event.clientX, event.clientY)
    if (distance < TURNTABLE_DEAD_ZONE) {
      e.pointerAngle = angle
      return
    }
    let delta = angle - e.pointerAngle
    delta -= Math.round(delta / 360) * 360
    e.pointerAngle = angle

    const now = performance.now()
    const dt = Math.max(now - e.lastMoveAt, 1) / 1000
    e.lastMoveAt = now
    const instant = clamp(delta / dt, -TURNTABLE_MAX_OMEGA, TURNTABLE_MAX_OMEGA)
    e.scrubOmega += (instant - e.scrubOmega) * 0.35

    e.angle += delta
    e.time = clamp(e.time + (delta / TURNTABLE_CRUISE) * scrubGain(e.scrubOmega), 0, e.duration)

    e.samples.push({ t: now, a: e.angle })
    while (e.samples.length > 2 && now - (e.samples[0]?.t ?? now) > TURNTABLE_VELOCITY_WINDOW_MS) {
      e.samples.shift()
    }
    if (discRef.current) discRef.current.style.transform = formatDiscRotation(e.angle)
    callbacksRef.current.onTimeChange?.(e.time)
    wakeRef.current()
  }

  const onDiscUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e?.held || e.pointerId !== event.pointerId) return
    e.pointerId = null
    releasePointer(event.currentTarget, event.pointerId)
    e.held = false
    const now = performance.now()
    const first = e.samples[0]
    let velocity = 0
    if (first && now - e.lastMoveAt < TURNTABLE_STALE_MOVE_MS && now > first.t) {
      velocity = ((e.angle - first.a) / (now - first.t)) * 1000
    }
    e.omega = e.moving ? clamp(velocity, -TURNTABLE_MAX_OMEGA, TURNTABLE_MAX_OMEGA) : 0
    e.scrubOmega = 0
    coastDirtyRef.current = !e.playing && e.omega !== 0
    syncAudioTime(e.time)
    callbacksRef.current.onTimeChange?.(e.time)
    // If paused during scrub and either not flicked fast or motion is off, resume real audio immediately.
    const el = audioRef.current
    if (scrubPauseRef.current && el && e.playing && (!e.moving || Math.abs(e.omega) <= TURNTABLE_CRUISE)) {
      scrubPauseRef.current = false
      startAudio(el)
    }
    wakeRef.current()
  }

  /* ----------------------------- Scrubber bar ----------------------------- */

  const seekFromPointer = (trackEl: HTMLElement, clientX: number) => {
    const e = engineRef.current
    const rail = railRef.current
    if (!e || !rail?.parentElement || !seekable) return
    const rect = rail.parentElement.getBoundingClientRect()
    if (rect.width <= 0) return
    const rtl = getComputedStyle(trackEl).direction === 'rtl'
    const rawX = rtl ? rect.right - clientX : clientX - rect.left
    const prev = e.time
    e.time = clamp(rawX / rect.width, 0, 1) * e.duration
    syncAudioTime(e.time)
    callbacksRef.current.onTimeChange?.(e.time)
    if ((e.time === 0 && prev > 0) || (e.time === e.duration && prev < e.duration)) {
      bridge?.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: callbacksRef.current.words.position })
    }

    if (callbacksRef.current.canRubber) {
      let over = 0
      if (rawX < 0) over = -dampOverdrag(-rawX, TURNTABLE_RUBBER_MAX)
      else if (rawX > rect.width) over = dampOverdrag(rawX - rect.width, TURNTABLE_RUBBER_MAX)
      const stretch = 1 + Math.abs(over) / rect.width
      const thin = 1 - (0.35 * Math.abs(over)) / TURNTABLE_RUBBER_MAX
      const pullsStart = over < 0
      rail.style.transformOrigin = pullsStart ? (rtl ? 'left center' : 'right center') : rtl ? 'right center' : 'left center'
      rail.style.transform = over === 0 ? '' : `scale(${stretch.toFixed(4)}, ${thin.toFixed(3)})`
    }
    wakeRef.current()
  }

  const onBarDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e || !seekable || event.button !== 0 || e.pointerId !== null) return
    e.pointerId = event.pointerId
    capturePointer(event.currentTarget, event.pointerId)
    e.barDrag = true
    railRef.current?.setAttribute('data-dragging', '')
    seekFromPointer(event.currentTarget, event.clientX)
  }

  const onBarMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (e?.barDrag && e.pointerId === event.pointerId) {
      seekFromPointer(event.currentTarget, event.clientX)
    }
  }

  const onBarUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e?.barDrag || e.pointerId !== event.pointerId) return
    e.pointerId = null
    e.barDrag = false
    const rail = railRef.current
    if (rail) {
      rail.removeAttribute('data-dragging')
      rail.style.transform = ''
    }
    wakeRef.current()
  }

  const onBarKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const e = engineRef.current
    if (!e || !seekable || event.altKey || event.ctrlKey || event.metaKey) return
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const targets: Record<string, number> = {
      ArrowRight: e.time + (rtl ? -TURNTABLE_SEEK_STEP : TURNTABLE_SEEK_STEP),
      ArrowLeft: e.time + (rtl ? TURNTABLE_SEEK_STEP : -TURNTABLE_SEEK_STEP),
      ArrowUp: e.time + TURNTABLE_SEEK_STEP,
      ArrowDown: e.time - TURNTABLE_SEEK_STEP,
      PageUp: e.time + TURNTABLE_PAGE_STEP,
      PageDown: e.time - TURNTABLE_PAGE_STEP,
      Home: 0,
      End: e.duration,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    const next = clamp(target, 0, e.duration)
    if (next === 0 || next === e.duration) {
      bridge?.emit({ kind: 'detent', source: 'keyboard', tone: 'detent', label: callbacksRef.current.words.position })
    }
    seekTo(next)
  }

  const groupLabel = label ?? (typeof track.title === 'string' && track.title.trim() !== '' ? track.title : words.player)
  const eyebrow = status === undefined ? (playing ? words.nowPlaying : words.paused) : status
  const playName = playing ? words.pause : words.play
  const elapsedText = formatClock(clock.s)
  const lengthText = formatClock(total)
  const canNext = tracks.length > 1 || onNext !== undefined
  const fallbackArt = (activeIndex % 3) as TurntableLabelArt

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={groupLabel}
      data-slot="turntable-player"
      data-surface={plain ? 'plain' : 'raised'}
      data-playing={playing ? '' : undefined}
      data-animated={moving ? '' : undefined}
      {...ownColorAttrs(color)}
      className={cn(
        '@container/turntable-player w-full max-w-sm min-w-0',
        !plain && 'rounded-lg bg-raised shadow-xs',
        className,
      )}
    >
      {track.src ? (
        <audio
          ref={audioRef}
          src={track.src}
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
          onTimeUpdate={(event) => {
            const e = engineRef.current
            if (!e || e.held || e.barDrag || scrubPauseRef.current) return
            e.time = event.currentTarget.currentTime
            callbacksRef.current.onTimeChange?.(e.time)
            wakeRef.current()
          }}
          onPlay={() => {
            scrubPauseRef.current = false
            const e = engineRef.current
            if (e) e.playing = true
            setPlaying(true)
            callbacksRef.current.onPlayingChange?.(true)
            wakeRef.current()
          }}
          onPause={() => {
            // Ignore transient pauses during vinyl scrubbing or track switches.
            if (scrubPauseRef.current || pendingPlayRef.current) return
            const e = engineRef.current
            if (e) {
              e.playing = false
              stopCruise(e, discRef.current)
            }
            setPlaying(false)
            callbacksRef.current.onPlayingChange?.(false)
            wakeRef.current()
          }}
          onEnded={() => {
            callbacksRef.current.onEnded?.()
            if (callbacksRef.current.tracks.length > 1) {
              selectTrack(activeIndexRef.current + 1, true)
            } else {
              const e = engineRef.current
              if (e) {
                e.playing = false
                stopCruise(e, discRef.current)
              }
              setPlaying(false)
            }
          }}
        />
      ) : null}

      <div data-slot="turntable-player-grid" className="min-w-0">
        <div data-slot="turntable-player-header" className="flex min-w-0 items-center gap-2">
          <span data-slot="turntable-player-meter" aria-hidden="true" className="flex h-3.5 shrink-0 items-end gap-0.5">
            {Array.from({ length: TURNTABLE_BAR_COUNT }, (_, i) => (
              <span
                key={i}
                ref={(node) => {
                  barRefs.current[i] = node
                }}
                data-slot="turntable-player-bar"
                className="h-full w-0.75 origin-bottom rounded-full bg-accent-mark"
                style={{ transform: `scaleY(${TURNTABLE_BAR_REST})` }}
              />
            ))}
          </span>
          {isEmptyNode(eyebrow) ? null : (
            <span data-slot="turntable-player-status" className="truncate text-2xs font-medium tracking-overline text-ink-soft uppercase">
              {eyebrow}
            </span>
          )}
        </div>

        <span ref={rpmRef} data-slot="turntable-player-rpm" className="inline-block shrink-0 font-numeric text-2xs whitespace-nowrap text-ink-mute">
          {words.rpm(playing ? '33⅓' : '0')}
        </span>

        <div data-slot="turntable-player-platter" className="relative size-20 shrink-0 @xs/turntable-player:size-22">
          <div
            ref={discRef}
            data-slot="turntable-player-disc"
            title={seekable ? words.spinToScrub : undefined}
            className={cn(
              'size-full touch-none select-none rounded-full',
              seekable && 'cursor-grab active:cursor-grabbing',
            )}
            onPointerDown={onDiscDown}
            onPointerMove={onDiscMove}
            onPointerUp={onDiscUp}
            onPointerCancel={onDiscUp}
            onLostPointerCapture={onDiscUp}
          >
            <VinylDisc artwork={track.artwork} fallbackVariant={fallbackArt} />
          </div>
          <Tonearm />
        </div>

        <div data-slot="turntable-player-info" className="flex min-w-0 flex-col">
          <span data-slot="turntable-player-title" className="truncate font-heading text-base font-semibold text-ink">
            {track.title}
          </span>
          {isEmptyNode(track.artist) ? null : (
            <span data-slot="turntable-player-artist" className="truncate text-xs text-ink-soft">
              {track.artist}
            </span>
          )}
        </div>

        <div dir="ltr" data-slot="turntable-player-controls" className="relative z-1 flex items-center">
          <Tooltip label={words.previous} side="top" animated={animated}>
            <Button
              data-slot="turntable-player-previous"
              variant="ghost"
              size="icon"
              animated={animated}
              aria-label={words.previous}
              className="rounded-full"
              onClick={handlePrevious}
            >
              <Icon name="skip" className="-scale-x-100" />
            </Button>
          </Tooltip>
          <Tooltip label={playName} side="top" animated={animated}>
            <Button
              data-slot="turntable-player-play"
              variant="secondary"
              size="icon"
              animated={animated}
              aria-label={playName}
              className="rounded-full bg-ink text-paper inset-ring-0 hover:bg-ink-soft hover:inset-ring-0 active:bg-ink-mute"
              onClick={togglePlay}
            >
              <Icon name={playing ? 'pause' : 'play'} className={playing ? undefined : 'translate-x-px'} />
            </Button>
          </Tooltip>
          <Tooltip label={words.next} side="top" animated={animated}>
            <Button
              data-slot="turntable-player-next"
              variant="ghost"
              size="icon"
              animated={animated}
              aria-label={words.next}
              disabled={!canNext}
              className="rounded-full"
              onClick={handleNext}
            >
              <Icon name="skip" />
            </Button>
          </Tooltip>
        </div>

        <div data-slot="turntable-player-scrubber" className="flex min-w-0 flex-col gap-1">
          <div
            role="slider"
            tabIndex={0}
            data-slot="turntable-player-track"
            aria-label={words.position}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={clock.s}
            aria-valuetext={words.timeOf(elapsedText, lengthText)}
            aria-disabled={seekable ? undefined : true}
            className={cn(
              'group/seek -my-2 flex min-h-6 touch-none items-center rounded-sm outline-hidden pointer-coarse:-my-4 pointer-coarse:min-h-11',
              seekable && 'cursor-pointer',
              FOCUS_RING,
            )}
            onPointerDown={onBarDown}
            onPointerMove={onBarMove}
            onPointerUp={onBarUp}
            onPointerCancel={onBarUp}
            onLostPointerCapture={onBarUp}
            onKeyDown={onBarKey}
          >
            <div className="h-1.5 w-full">
              <div ref={railRef} data-slot="turntable-player-rail" className="h-full w-full overflow-hidden rounded-full bg-ink/10">
                <div
                  ref={fillRef}
                  data-slot="turntable-player-fill"
                  className="h-full w-full bg-accent-mark ltr:origin-left rtl:origin-right"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>
          </div>
          <div data-slot="turntable-player-time" aria-hidden="true" className="pointer-events-none flex justify-between font-numeric text-2xs font-medium text-ink-mute">
            <span className="text-ink-soft">
              <RollingTime seconds={clock.s} direction={clock.dir} rolling={canRoll} />
            </span>
            <span>{lengthText}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export { TurntablePlayer }
