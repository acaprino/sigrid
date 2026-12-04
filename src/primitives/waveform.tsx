// A sound drawn as a wave: thin round bars on one line, each as tall as the sound is loud there, and a dot where it is
// silent, so a pause reads as a dotted line. Two uses. A recording (`peaks` of the whole of it): the bars are spread
// over the width, and with `progress` the part already played is in the accent and the rest is quiet, so it is the
// track of a player (`AudioPlayer` puts the slider around it). A sound being heard now (`live`: the levels the app
// reads, oldest first): the newest are drawn at the end and the room before them rests as dots; it moves only with its
// data, never by itself and never in a loop, and only where the app turned motion on and the system allows it;
// otherwise the line rests and the words beside it say what is going on (as `LevelMeter`, its small form). A live
// wave fades toward the past, so the eye rests where the sound arrives.
// The bars are 2px wide and 4px apart, as many as fit the width; the wave is 20, 32 or 48px tall. The accent says
// what is on or done (R2); a wave only to look at is `tone="neutral"`.
import * as React from "react"
import { cn } from "../lib/utils"
import { ownColorAttrs } from "../internal/own-color"
import { useMotionAllowed } from "../internal/motion"

export type WaveformProps = {
  /** How loud the sound is, from 0 to 1, oldest first: the peaks of a whole recording, or with `live` the levels read so far. */
  peaks: readonly number[]
  /** What it shows, for screen readers («Recording of the call», «Microphone»). */
  label: string
  /** The part already played, from 0 to 1: drawn in the accent, the rest quiet. Absent: the whole wave in its `tone`. */
  progress?: number | undefined
  /** The peaks are a sound heard now: the newest are drawn at the end, the room before them at rest. */
  live?: boolean | undefined
  /** `accent` (the default): something is on. `neutral`: a wave only to look at. */
  tone?: "accent" | "neutral" | undefined
  /** How tall: `sm` 20px (in a row of controls), `md` 32px (the default), `lg` 48px. */
  size?: "sm" | "md" | "lg" | undefined
  /** Motion for this wave only, over `MotionProvider`: a `live` wave follows its levels only with motion on. */
  animated?: boolean | undefined
  /**
   * A colour of its own, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

/** From one bar to the next, in px: a 2px bar and 2px of room. */
const PITCH = 4
const HEIGHT = { sm: 20, md: 32, lg: 48 } as const
/** The bars drawn before the width is known (and where it never is: a server, a test). */
const UNMEASURED = 48

/** A level from 0 to 1; a missing or broken reading is silence. */
function sure(level: number | undefined): number {
  return level !== undefined && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
}

/** The peaks of a whole recording over `count` bars: each bar the loudest of its share. */
function spread(peaks: readonly number[], count: number): number[] {
  if (peaks.length === 0) return new Array<number>(count).fill(0)
  return Array.from({ length: count }, (_, at) => {
    const from = Math.floor((at * peaks.length) / count)
    const to = Math.max(from + 1, Math.floor(((at + 1) * peaks.length) / count))
    let top = 0
    for (let i = from; i < to && i < peaks.length; i++) top = Math.max(top, sure(peaks[i]))
    return top
  })
}

/** The newest levels at the end of `count` bars, silence before them. */
function newest(levels: readonly number[], count: number): number[] {
  const kept = levels.slice(-count).map(sure)
  return [...new Array<number>(count - kept.length).fill(0), ...kept]
}

/** One bar: a line round at both ends; a silent one is a dot. */
function bar(level: number, at: number, height: number): string {
  const mid = height / 2
  const half = Math.max(0.01, level * (mid - 1))
  return `M${at + 0.5} ${(mid - half).toFixed(2)}V${(mid + half).toFixed(2)}`
}

/** Below this a bar is silence: a dot of the resting line. */
const SILENT = 0.02

/** A sound as a row of thin bars: a recording with the part played, or a sound heard now. */
function Waveform({ peaks, label, progress, live = false, tone = "accent", size = "md", animated, color, className }: WaveformProps) {
  const [node, setNode] = React.useState<SVGSVGElement | null>(null)
  const [width, setWidth] = React.useState(0)
  React.useEffect(() => {
    if (node === null || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry?.contentRect.width ?? 0)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])
  const moving = useMotionAllowed(animated)
  const height = HEIGHT[size]
  const count = width > 0 ? Math.max(1, Math.floor(width / PITCH)) : UNMEASURED
  const bars = live ? (moving ? newest(peaks, count) : new Array<number>(count).fill(0)) : spread(peaks, count)
  // Three inks: the accent (what was played, or a sound that is on), the quiet ink of a wave only to look at, and
  // the faint one of what is still to play and of silence.
  const played = progress === undefined ? undefined : Math.round(sure(progress) * count)
  // A live wave fades toward the past in two steps (an opacity each, never a gradient): what was just said is the
  // plainest, so the eye rests at the end, where the sound arrives.
  const lines = { accent: "", older: "", oldest: "", soft: "", mute: "" }
  bars.forEach((level, at) => {
    const voiced = tone === "accent" ? (!live ? "accent" : at < count * 0.45 ? "oldest" : at < count * 0.75 ? "older" : "accent") : "soft"
    const ink = played !== undefined ? (at < played ? "accent" : "mute") : level < SILENT ? "mute" : voiced
    lines[ink] += bar(level, at, height)
  })
  return (
    <svg
      ref={setNode}
      role="img"
      aria-label={label}
      data-slot="waveform"
      data-live={live && moving ? "" : undefined}
      {...ownColorAttrs(color)}
      viewBox={`0 0 ${count} ${height}`}
      height={height}
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={cn("block w-full min-w-0 shrink", className)}
    >
      {lines.mute ? <path data-slot="waveform-rest" d={lines.mute} vectorEffect="non-scaling-stroke" className="text-ink-mute" /> : null}
      {lines.soft ? <path data-slot="waveform-bars" d={lines.soft} vectorEffect="non-scaling-stroke" className="text-ink-soft" /> : null}
      {lines.oldest ? <path data-slot="waveform-bars" data-on="" d={lines.oldest} vectorEffect="non-scaling-stroke" strokeOpacity={0.35} className="text-accent-mark" /> : null}
      {lines.older ? <path data-slot="waveform-bars" data-on="" d={lines.older} vectorEffect="non-scaling-stroke" strokeOpacity={0.65} className="text-accent-mark" /> : null}
      {lines.accent ? <path data-slot="waveform-bars" data-on="" d={lines.accent} vectorEffect="non-scaling-stroke" className="text-accent-mark" /> : null}
    </svg>
  )
}

export { Waveform }
