// Speaking instead of typing: one field with the words as they are caught and, under them, a row with the microphone,
// the voice as a wave, how long it has listened, and the app's own actions on the text (insert it, copy it, clear it).
// The microphone starts and, while it listens, stops in the same place (R14): one toggle (`aria-pressed`), `outline`
// at rest and filled quietly while on, never the solid action of the screen (R3). While it listens a soft halo behind
// the microphone grows with the voice and the wave draws the newest levels at its end; both follow the data, only with
// motion on, and never loop. The words already settled are in the ink; the ones still being heard (`interim`, which
// may change) are quieter after them, and only the settled ones are announced. The text keeps its end in sight.
// It draws what it is given and listens to nothing itself: `useDictation` gives it the browser's microphone and
// speech recognition (`<Dictation {...useDictation()} />`), and an app with its own transcription (a model, a native
// recorder) passes `listening`, `levels`, `text` and `interim` from there.
// Form: one field (`lib/field.ts`), as `PromptInput`: the border of a field around the text and its row.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { FIELD_SURFACE } from "../lib/field"
import { Icon } from "../icons"
import { useWords } from "../words"
import { ownColorAttrs } from "../internal/own-color"
import { formatClock } from "../internal/clock-time"
import { useMotionAllowed } from "../internal/motion"
import { Button } from "../primitives/button"
import { Dot } from "../primitives/dot"
import { Tooltip } from "../primitives/tooltip"
import { Waveform } from "../primitives/waveform"
import { Note } from "../components/note"

export type DictationProps = {
  /** It is listening now. */
  listening: boolean
  /** The microphone was pressed while at rest: start listening. */
  onStart: () => void
  /** The microphone was pressed while listening: stop. */
  onStop: () => void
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
  /** The name of the region for screen readers. Absent: the toolkit's word («Dictation»). */
  label?: string | undefined
  /** What the field shows while there are no words («Press the microphone and speak»). */
  placeholder?: string | undefined
  /** At the end of the row: what to do with the text (`Button variant="ghost" size="sm"`, a `CopyButton`). */
  actions?: React.ReactNode
  disabled?: boolean | undefined
  /** The wave and the halo follow the voice, and the button answers the press. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the wave and the halo, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

/** The sizes the halo takes behind the microphone, from a silent voice to the loudest. */
const HALO = ["scale-100", "scale-110", "scale-120", "scale-130", "scale-140", "scale-150", "scale-160", "scale-170"] as const
const NO_LEVELS: readonly number[] = []

/** The step of the newest level; a missing or broken reading is silence. */
function haloOf(levels: readonly number[]): number {
  const level = levels[levels.length - 1]
  const sure = level !== undefined && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  return Math.round(sure * (HALO.length - 1))
}

/** The words as they are spoken, with the microphone, the voice as a wave and the time. */
function Dictation({ listening, onStart, onStop, text, interim = "", levels = NO_LEVELS, elapsed, error, label, placeholder, actions, disabled = false, animated, color, className }: DictationProps) {
  const words = useWords().dictation
  const moving = useMotionAllowed(animated)
  const box = React.useRef<HTMLDivElement>(null)
  // The end of the text stays in sight as words arrive.
  React.useEffect(() => {
    if (listening && box.current !== null) box.current.scrollTop = box.current.scrollHeight
  }, [listening, text, interim])
  const empty = text === "" && interim === ""
  const name = listening ? words.stop : words.start
  return (
    <div
      role="group"
      aria-label={label ?? words.label}
      data-slot="dictation"
      data-listening={listening ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      {...ownColorAttrs(color)}
      className={cn(FIELD_SURFACE, "flex min-w-0 flex-col data-disabled:opacity-50 data-disabled:[&_button]:opacity-100", className)}
    >
      {/* Eight lines of 20px and the padding, then it scrolls; a key reaches it to read what is out of sight. */}
      <div ref={box} data-slot="dictation-text" tabIndex={empty ? undefined : 0} role={empty ? undefined : "group"} aria-label={empty ? undefined : words.text} className="max-h-44 min-h-14 overflow-y-auto px-(--pad-sm) py-2 text-sm text-ink outline-hidden pointer-coarse:text-base focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring">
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
      <div data-slot="dictation-row" className="flex min-w-0 items-center gap-2 px-(--pad-xs) pb-(--pad-xs)">
        <span className="relative inline-flex shrink-0">
          {listening ? <span aria-hidden="true" data-slot="dictation-halo" data-live={moving ? "" : undefined} className={cn("absolute inset-0 rounded-md bg-accent-soft", HALO[moving ? haloOf(levels) : 0])} /> : null}
          <Tooltip label={name} side="top" animated={animated}>
            <Button
              data-slot="dictation-button"
              variant={listening ? "secondary" : "outline"}
              size="icon-sm"
              animated={animated}
              aria-label={name}
              aria-pressed={listening}
              disabled={disabled}
              className="relative"
              onClick={listening ? onStop : onStart}
            >
              <Icon name={listening ? "stop" : "mic"} />
            </Button>
          </Tooltip>
        </span>
        <div data-slot="dictation-wave" className="flex min-w-0 flex-1 items-center">
          {listening ? <Waveform peaks={levels} label={words.level} live size="sm" animated={animated} /> : null}
        </div>
        {listening ? (
          <span data-slot="dictation-state" className="flex shrink-0 items-center gap-1.5 text-xs text-ink-soft tabular-nums">
            <Dot tone="spot" />
            {words.listening}
            {elapsed === undefined ? null : <span>{formatClock(elapsed)}</span>}
          </span>
        ) : null}
        {isEmptyNode(actions) ? null : (
          <div data-slot="dictation-actions" className="flex shrink-0 items-center gap-1">
            {actions}
          </div>
        )}
      </div>
      {error === undefined || error === "" ? null : <Note tone="error" title={error} className="mx-(--pad-xs) mb-(--pad-xs)" />}
    </div>
  )
}

export { Dictation }
