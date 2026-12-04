// A player for one recording (a voice note, a call, an answer read aloud): one row with the button that plays and
// pauses, the sound as a wave, where it is and how long it lasts, and the speed. The wave is the track: the part
// played is in the accent, and it is a slider (`role="slider"`, one tab stop): a press or a drag goes there, Left and
// Right move by five seconds, PageUp and PageDown by thirty, Home and End go to the ends. The button plays and, while
// it plays, pauses in the same place (R14); it is `secondary`, never the solid action of the screen (R3). The speed is
// a quiet button that goes round the `rates`.
// The wave is drawn from `peaks` when the app has them (worked out once where the file is made); without them the
// player reads and decodes the file itself, and where it cannot (another origin, no Web Audio) the track is a resting
// line that still fills and still seeks. Nothing moves by itself: the wave fills as the sound plays.
// An app that shows the words beside it (`Transcript`) takes the position from `onTimeChange` and sends the player to
// a passage through its `ref` (`seek`).
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Icon } from "../icons"
import { useWords } from "../words"
import { ownColorAttrs } from "../internal/own-color"
import { formatClock, wholeSeconds } from "../internal/clock-time"
import { loadPeaks } from "../internal/audio-peaks"
import { Button } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"
import { Waveform } from "../primitives/waveform"

/** What an app does to a player from outside, through its `ref`. */
export type AudioPlayerHandle = {
  play: () => void
  pause: () => void
  /** Go to a second of the recording; with `play`, and start playing from there. */
  seek: (seconds: number, play?: boolean) => void
}

export type AudioPlayerProps = {
  /** The address of the recording. */
  src: string
  /** What is played, for screen readers («Call with Maya, 12 May»). */
  label: string
  /** How loud the recording is along its length, from 0 to 1. Absent: the player works them out from the file, where it can. */
  peaks?: readonly number[] | undefined
  /** How long it lasts, in seconds, when the app knows before the file says. */
  duration?: number | undefined
  /** The speeds the last button goes round. Default 1, 1.25, 1.5 and 2; one speed or none: no button. */
  rates?: readonly number[] | undefined
  /** The position changed, in seconds: while it plays (a few times a second) and after a seek. */
  onTimeChange?: ((seconds: number) => void) | undefined
  /** It started or stopped playing. */
  onPlayingChange?: ((playing: boolean) => void) | undefined
  /** It played to the end. */
  onEnded?: (() => void) | undefined
  /** Play, pause and seek from outside. */
  ref?: React.Ref<AudioPlayerHandle> | undefined
  /** The buttons answer the press with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the part played, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

const RATES = [1, 1.25, 1.5, 2] as const
/** What the arrows and the page keys move by, in seconds. */
const STEP = 5
const PAGE = 30
const NO_PEAKS: readonly number[] = []

/** Start playing. A refusal (no gesture yet, a file that cannot be read) leaves the player at rest: the button says so. */
function start(el: HTMLAudioElement) {
  try {
    // An old engine returns nothing here.
    void (el.play() as Promise<void> | undefined)?.catch(() => {})
  } catch {
    // Nothing to play.
  }
}

/** One recording: play and pause, the wave as its track, the time and the speed. */
function AudioPlayer({ src, label, peaks, duration, rates = RATES, onTimeChange, onPlayingChange, onEnded, ref, animated, color, className }: AudioPlayerProps) {
  const words = useWords().audio
  const audio = React.useRef<HTMLAudioElement>(null)
  const [time, setTime] = React.useState(0)
  const [length, setLength] = React.useState<number | undefined>(undefined)
  const [playing, setPlaying] = React.useState(false)
  const [rate, setRate] = React.useState(rates[0] ?? 1)
  const [read, setRead] = React.useState<{ src: string; peaks: readonly number[] } | null>(null)
  const told = React.useRef({ onTimeChange, onPlayingChange, onEnded })
  React.useEffect(() => {
    told.current = { onTimeChange, onPlayingChange, onEnded }
  })

  // The file's own length once it says it; until then the app's, when it gave one.
  const total = length ?? (duration !== undefined && Number.isFinite(duration) && duration > 0 ? duration : undefined)
  const seekable = total !== undefined

  // Another recording starts from its beginning, stopped.
  React.useEffect(() => {
    setTime(0)
    setLength(undefined)
    setPlaying(false)
  }, [src])

  // Without the app's peaks the file is read once for its wave.
  const given = peaks !== undefined
  React.useEffect(() => {
    if (given) return
    const stop = new AbortController()
    void loadPeaks(src, stop.signal).then((found) => {
      if (!stop.signal.aborted && found !== null) setRead({ src, peaks: found })
    })
    return () => stop.abort()
  }, [src, given])

  const at = React.useCallback((seconds: number) => {
    setTime(seconds)
    told.current.onTimeChange?.(seconds)
  }, [])

  const seek = React.useCallback(
    (seconds: number, play = false) => {
      const el = audio.current
      if (el === null || !Number.isFinite(seconds)) return
      const end = Number.isFinite(el.duration) ? el.duration : (total ?? seconds)
      const next = Math.min(Math.max(0, seconds), end)
      el.currentTime = next
      at(next)
      if (play) start(el)
    },
    [at, total],
  )

  React.useImperativeHandle(
    ref,
    () => ({
      play: () => {
        if (audio.current !== null) start(audio.current)
      },
      pause: () => audio.current?.pause(),
      seek,
    }),
    [seek],
  )

  React.useEffect(() => {
    if (audio.current !== null) audio.current.playbackRate = rate
  }, [rate, src])

  const toggle = () => {
    const el = audio.current
    if (el === null) return
    if (el.paused) start(el)
    else el.pause()
  }

  /** The second under a pointer on the track, by its side of the track (mirrored where the text runs from the right). */
  const secondAt = (track: HTMLElement, clientX: number): number => {
    const box = track.getBoundingClientRect()
    if (box.width === 0 || total === undefined) return 0
    const along = Math.min(1, Math.max(0, (clientX - box.left) / box.width))
    return (getComputedStyle(track).direction === "rtl" ? 1 - along : along) * total
  }

  const keys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!seekable || event.altKey || event.ctrlKey || event.metaKey) return
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const moves: Record<string, number> = {
      ArrowRight: time + (rtl ? -STEP : STEP),
      ArrowLeft: time + (rtl ? STEP : -STEP),
      ArrowUp: time + STEP,
      ArrowDown: time - STEP,
      PageUp: time + PAGE,
      PageDown: time - PAGE,
      Home: 0,
      End: total,
    }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    seek(next)
  }

  const wave = given ? peaks : read !== null && read.src === src ? read.peaks : NO_PEAKS
  const next = rates.length > 1 ? rates[(rates.indexOf(rate) + 1) % rates.length]! : undefined
  const name = playing ? words.pause : words.play
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="audio-player"
      data-playing={playing ? "" : undefined}
      {...ownColorAttrs(color)}
      className={cn("flex min-w-0 items-center gap-2 rounded-md border border-line p-(--pad-xs)", className)}
    >
      {/* The sound itself: it draws nothing, the row is its controls. */}
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        hidden
        onLoadedMetadata={(event) => setLength(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : undefined)}
        onDurationChange={(event) => setLength(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : undefined)}
        onTimeUpdate={(event) => at(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true)
          told.current.onPlayingChange?.(true)
        }}
        onPause={() => {
          setPlaying(false)
          told.current.onPlayingChange?.(false)
        }}
        onEnded={() => told.current.onEnded?.()}
      />
      <Tooltip label={name} side="top" animated={animated}>
        <Button data-slot="audio-player-button" variant="secondary" size="icon-sm" animated={animated} aria-label={name} onClick={toggle}>
          <Icon name={playing ? "pause" : "play"} />
        </Button>
      </Tooltip>
      <div
        role="slider"
        tabIndex={0}
        data-slot="audio-player-track"
        aria-label={words.position}
        aria-valuemin={0}
        aria-valuemax={wholeSeconds(total)}
        aria-valuenow={wholeSeconds(time)}
        aria-valuetext={words.timeOf(formatClock(time), formatClock(total))}
        aria-disabled={seekable ? undefined : true}
        className={cn("flex min-w-0 flex-1 touch-pan-y items-center rounded-sm pointer-coarse:min-h-11", seekable && "cursor-pointer", FOCUS_RING)}
        onKeyDown={keys}
        onPointerDown={(event) => {
          if (!seekable || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          seek(secondAt(event.currentTarget, event.clientX))
        }}
        onPointerMove={(event) => {
          if (seekable && event.currentTarget.hasPointerCapture(event.pointerId)) seek(secondAt(event.currentTarget, event.clientX))
        }}
      >
        <Waveform peaks={wave} label={label} progress={seekable ? time / total : 0} size="sm" />
      </div>
      <span data-slot="audio-player-time" aria-hidden="true" className="shrink-0 text-xs text-ink-soft tabular-nums">
        {formatClock(time)} / {formatClock(total)}
      </span>
      {next === undefined ? null : (
        <Tooltip label={words.speed(rate)} side="top" animated={animated}>
          <Button data-slot="audio-player-rate" variant="ghost" size="sm" animated={animated} aria-label={words.speed(rate)} className="min-w-11 tabular-nums" onClick={() => setRate(next)}>
            {rate}×
          </Button>
        </Tooltip>
      )}
    </div>
  )
}

export { AudioPlayer }
