// Speaking instead of typing, as a card of three parts with a hairline between them. The heading: a round microphone
// mark, the name, and while it listens the state as a label in the theme's second colour with the time beside it. The
// body: the words as they are caught, in the size of reading, and under them the voice as a wave across the whole
// width. The foot: the app's own actions on the text at the start (insert it, copy it, clear it) and, at the end, the
// one button that starts and, while it listens, stops in the same place (R14); its words say which. It is
// `outline`, and solid only where the app says it is the screen's one action (`primary`, R3).
// While it listens a soft halo behind the microphone mark grows with the voice and the wave draws the newest levels at
// its end, fading toward the past; both follow the data, only with motion on, and never loop. The words already
// settled are in the ink; the ones still being heard (`interim`, which may change) are quieter after them, and only
// the settled ones are announced. The text keeps its end in sight.
// After the stop an app whose transcription is not instant (a model on a server, a native recorder) may still be at
// work on the words for a moment: with `busy` («Transcribing…») the heading says so where «Listening» stood and the
// button keeps its stop form in the same place, busy and not pressable, so a second recording cannot start over the
// first (R14: nothing moves between the three states). The wave and the halo are at rest, and the card is not dimmed.
// With `autoFocus` the button takes the focus when the card appears, for a card that takes the place of the control
// that started it.
// It draws what it is given and listens to nothing itself: `useDictation` gives it the browser's microphone and
// speech recognition (`<Dictation {...useDictation()} />`), and an app with its own transcription (a model, a native
// recorder) passes `listening`, `levels`, `text` and `interim` from there.
// Form: one raised surface (R4: a shadow, no border).
import * as React from "react"
import { cn } from "../lib/utils"
import { Icon } from "../icons"
import { useWords } from "../words"
import { ownColorAttrs } from "../internal/own-color"
import { formatClock } from "../internal/clock-time"
import { useMotionAllowed } from "../internal/motion"
import { Button } from "../primitives/button"
import { Badge } from "../primitives/badge"
import { Waveform } from "../primitives/waveform"
import { Note } from "../components/note"

export type DictationProps = {
  /** It is listening now. */
  listening: boolean
  /**
   * What the app is still doing after the stop («Transcribing…», «Saving…»), shown in the heading where «Listening»
   * stands. While it is given the one button keeps its stop form in the same place, cannot be pressed and says it is
   * busy (`aria-busy`), and the card is not dimmed. It is read only while `listening` is false (listening wins).
   */
  busy?: string | undefined
  /** The microphone was pressed while at rest: start listening. */
  onStart: () => void
  /** The microphone was pressed while listening: stop. */
  onStop: () => void
  /**
   * Moves the focus to its button when the card appears, for a card that takes the place of the control that started
   * it (that control is gone, and the focus would fall to the page). Only when it appears, never on a later render.
   */
  autoFocus?: boolean | undefined
  /** The words caught so far, settled. */
  text: string
  /** The words being heard now, which may still change: drawn quieter after the text, and not announced. */
  interim?: string | undefined
  /** The level of the voice from 0 to 1, oldest first, as the app reads it (a few a second): the wave and the halo. */
  levels?: readonly number[] | undefined
  /** How long it has listened, in seconds. Absent: no time is shown. */
  elapsed?: number | undefined
  /** Why it cannot listen («The microphone is not allowed»): a note under the row. */
  error?: string | undefined
  /** The name in the heading, and of the region for screen readers. Absent: the toolkit's word («Dictation»). */
  label?: string | undefined
  /** What the field shows while there are no words («Press the microphone and speak»). */
  placeholder?: string | undefined
  /** At the start of the foot: what to do with the text (`Button variant="ghost" size="sm"`, a `CopyButton`). */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /** The button is the screen's one solid action (R3). Absent: `outline`. */
  primary?: boolean | undefined
  disabled?: boolean | undefined
  /** The wave and the halo follow the voice, and the button answers the press. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the wave and the halo, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

/** The sizes the halo takes behind the microphone mark, from a silent voice to the loudest. */
const HALO = ["scale-100", "scale-110", "scale-120", "scale-130", "scale-140", "scale-150", "scale-160", "scale-170"] as const
const NO_LEVELS: readonly number[] = []

/** The step of the newest level; a missing or broken reading is silence. */
function haloOf(levels: readonly number[]): number {
  const level = levels[levels.length - 1]
  const sure = level !== undefined && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  return Math.round(sure * (HALO.length - 1))
}

/** The words as they are spoken, with the microphone, the voice as a wave and the time. */
function Dictation({ listening, busy, autoFocus = false, onStart, onStop, text, interim = "", levels = NO_LEVELS, elapsed, error, label, placeholder, actions, contextualActions, primary = false, disabled = false, animated, color, className }: DictationProps) {
  const words = useWords().dictation
  const moving = useMotionAllowed(animated)
  const box = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  // The focus comes to the button once, when the card appears.
  React.useEffect(() => {
    if (autoFocus) button.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // The end of the text stays in sight as words arrive.
  React.useEffect(() => {
    if (listening && box.current !== null) box.current.scrollTop = box.current.scrollHeight
  }, [listening, text, interim])
  const empty = text === "" && interim === ""
  const title = label ?? words.label
  // After the stop, while the app still works on the words: the button keeps its stop form, busy.
  const working = !listening && busy !== undefined && busy !== ""
  const stopForm = listening || working
  return (
    <div
      role="group"
      aria-label={title}
      data-slot="dictation"
      data-listening={listening ? "" : undefined}
      data-busy={working ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      {...ownColorAttrs(color)}
      className={cn("flex min-w-0 flex-col divide-y divide-line rounded-lg bg-raised shadow-xs data-disabled:opacity-50 data-disabled:[&_button]:opacity-100", className)}
    >
      <div data-slot="dictation-head" className="flex min-w-0 items-center gap-3 px-4 py-3">
        <span className="relative inline-flex shrink-0">
          {listening ? <span aria-hidden="true" data-slot="dictation-halo" data-live={moving ? "" : undefined} className={cn("absolute inset-0 rounded-full bg-accent-soft", HALO[moving ? haloOf(levels) : 0])} /> : null}
          <span aria-hidden="true" data-slot="dictation-mark" className={cn("relative inline-flex size-(--control-sm) items-center justify-center rounded-full", listening ? "bg-accent-soft text-accent" : "bg-ink/6 text-ink-soft")}>
            <Icon name="mic" />
          </span>
        </span>
        <span data-slot="dictation-title" aria-hidden="true" className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
          {title}
        </span>
        {stopForm ? (
          <span data-slot="dictation-state" className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" tone="spot">
              {listening ? words.listening : busy}
            </Badge>
            {elapsed === undefined ? null : <span className="min-w-8 text-end text-xs text-ink-soft tabular-nums">{formatClock(elapsed)}</span>}
          </span>
        ) : null}
      </div>
      <div data-slot="dictation-body" className="flex min-w-0 flex-col gap-3 px-4 py-4">
        {/* Eight lines and no more, then it scrolls; a key reaches it to read what is out of sight. */}
        <div ref={box} data-slot="dictation-text" tabIndex={empty ? undefined : 0} role={empty ? undefined : "group"} aria-label={empty ? undefined : words.text} className="max-h-48 min-h-18 overflow-y-auto rounded-sm text-base text-ink outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {empty && placeholder !== undefined ? <span className="text-muted-foreground">{placeholder}</span> : null}
          <span data-slot="dictation-final" aria-live="polite" className="whitespace-pre-wrap">
            {text}
          </span>
          {interim === "" ? null : (
            <span data-slot="dictation-interim" aria-hidden="true" className="whitespace-pre-wrap text-ink-mute">
              {text === "" ? "" : " "}
              {interim}
            </span>
          )}
        </div>
        {/* The wave keeps its room at rest, as a dotted line: nothing below it moves when it starts. */}
        <Waveform peaks={listening ? levels : NO_LEVELS} label={words.level} live animated={animated} />
        {error === undefined || error === "" ? null : <Note tone="error" title={error} />}
      </div>
      <div data-slot="dictation-foot" className="flex min-w-0 items-center gap-2 px-4 py-3">
        <div data-slot="dictation-actions" data-contextual-actions={contextualActions ? "parent" : undefined} className="flex min-w-0 flex-1 items-center gap-1">
          {actions}
        </div>
        {/* Busy, it is the Button's own wait: `aria-busy`, a press does nothing, and it keeps the focus it had. */}
        <Button
          ref={button}
          data-slot="dictation-button"
          variant={stopForm ? "secondary" : primary ? "default" : "outline"}
          size="sm"
          animated={animated}
          disabled={disabled}
          loading={working}
          className={cn("shrink-0", stopForm || primary ? "border border-transparent" : undefined)}
          onClick={listening ? onStop : onStart}
        >
          <Icon name={stopForm ? "stop" : "mic"} />
          {/* The two words keep the room of the wider, so the button does not change size (R14). */}
          <span className="grid text-center">
            <span className={cn("col-start-1 row-start-1", stopForm && "invisible")} aria-hidden={stopForm || undefined}>
              {words.start}
            </span>
            <span className={cn("col-start-1 row-start-1", !stopForm && "invisible")} aria-hidden={!stopForm || undefined}>
              {words.stop}
            </span>
          </span>
        </Button>
      </div>
    </div>
  )
}

export { Dictation }
