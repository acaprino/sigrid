// Speaking instead of typing: one part in two layouts, whose look is chosen with its props.
// `layout="card"` (the default) is a raised card (R4: a shadow, no border) of three parts with a hairline between them.
// The heading: a round microphone mark, the name, and while it listens the state as a label in the theme's second colour
// with the time beside it. The body: the words as they are caught, in the size of reading. The foot: the app's own
// `actions` on the text at the start (insert it, copy it, clear it) and, at the end, the one button that starts and,
// while it listens, stops in the same place (R14); its words say which. It is `outline`, and solid only where the app
// says it is the screen's one action (`primary`, R3).
// `layout="page"` is the same dictation filling a region, for speaking at length: the words large, and at the foot one
// round button with the line that says what a tap does, between `actions` (discard) and `finish` (save). At rest the app
// gives as `children` what the page shows in the place of the words: the ground and the button stay where they are when
// the dictation starts. Give the page its height (a `Page fit`, a `Column fill`).
// Both take the same content. `items` are the things an app makes of what is said (tasks, lines of an order): each lands
// in a list, the words travelling to its title, and a later sentence corrects it where it is. `marks` tint what the app
// recognized in the words. With `paused` the button pauses and resumes one session instead of ending it.
// Both take the same look: `ground` (silk in the app's colour, lifted by the voice), `voice` (a wave under the words, a
// halo behind the microphone, both or none), `size` of the words, `list` beside or below them, and `color`.
// While it listens the halo grows with the voice and the wave draws the newest levels at its end, fading toward the past;
// both follow the data, only with motion on, and never loop. The words still being heard (`interim`, which may change)
// are quieter after the settled ones, which alone are announced.
// After the stop an app whose transcription is not instant (a model on a server, a native recorder) may still be at
// work on the words for a moment: with `busy` («Transcribing…») it says so and the button keeps its place, busy and not
// pressable, so a second recording cannot start over the first. The wave and the halo rest, and nothing is dimmed.
// It draws what it is given and listens to nothing itself: `useDictation` gives it the browser's microphone and
// speech recognition (`<Dictation {...useDictation()} />`), and an app with its own transcription (a model, a native
// recorder) passes `listening`, `levels`, `text` and `interim` from there.
import * as React from "react"
import { cn } from "../lib/utils"
import { Icon } from "../icons"
import type { TextMark } from "../internal/text-mirror"
import { useWords } from "../words"
import { ownColorAttrs } from "../internal/own-color"
import { formatClock } from "../internal/clock-time"
import { moveMs, useMotionAllowed } from "../internal/motion"
import { Button } from "../primitives/button"
import { Badge } from "../primitives/badge"
import { SilkStage } from "../primitives/silk-stage"
import { Waveform } from "../primitives/waveform"
import { Note } from "../components/note"
import { DictationBody, isGiven, type DictationItem } from "./dictation-body"

export type { DictationFact, DictationItem } from "./dictation-body"

/** The levels of the voice as a source the part reads by itself: a new reading draws the wave, the halo and the silk, not the page. */
export type DictationLevels = {
  subscribe: (listener: () => void) => () => void
  /** The levels from 0 to 1, oldest first: the same array until there is a new reading. */
  read: () => readonly number[]
}

export type DictationProps = {
  /** `card` (the default): a raised card. `page`: it fills its region, for speaking at length. */
  layout?: "card" | "page" | undefined
  /** What is behind it: `none` (the default), or `silk` in the app's colour, which rises with the voice. */
  ground?: "none" | "silk" | undefined
  /** How the voice is seen: a `wave` under the words, a `halo` behind the microphone, `both` or `none`. Default: `both` on the card, `halo` on the page. */
  voice?: "wave" | "halo" | "both" | "none" | undefined
  /** The size of the words (default `md`). The page's are larger than the card's, and a step smaller beside the list. */
  size?: "sm" | "md" | "lg" | undefined
  /** Where the `items` are: `beside` the words where there is room (the default on the page), or always `below` them (the card's). */
  list?: "beside" | "below" | undefined
  /** It is listening now. */
  listening: boolean
  /**
   * What the app is doing while it does not listen («Transcribing…», «Saving…», or «Starting…» while the microphone
   * opens). The card says it in the heading, where «Listening» stands, the page in the line under the button. The one
   * button waits in its place as «Stop» («Pause»), as «Resume» while `paused` and as «Dictate» over the page's `children`:
   * it cannot be pressed and says it is busy (`aria-busy`), and nothing is dimmed. It is read only while `listening` is false (listening wins).
   */
  busy?: string | undefined
  /**
   * One session that stops and goes on. While it is given, `true` or `false`, the button pauses and resumes («Pause»,
   * «Resume») instead of ending: `onStop` closes the microphone, `onStart` opens it again. End it with `finish`.
   * `useDictation` counts `elapsed` and `levels` again from each start: the time of the whole session is the app's to keep.
   */
  paused?: boolean | undefined
  /** The microphone was pressed while at rest or paused: start listening. */
  onStart: () => void
  /** The microphone was pressed while listening: stop. */
  onStop: () => void
  /**
   * Moves the focus to its button when the button appears, for one that takes the place of the control that started
   * it (that control is gone, and the focus would fall to the page). Only when it appears, never on a later render.
   */
  autoFocus?: boolean | undefined
  /** The words caught so far, settled. */
  text: string
  /** The words being heard now, which may still change: drawn quieter after the text, and not announced. */
  interim?: string | undefined
  /** What the app recognized in `text`, tinted (`{ start, end, color }`, as in `LinesComposer`). */
  marks?: readonly TextMark[] | undefined
  /** The things made of what was said, in that order: a list, the newest first. Absent: the words alone. */
  items?: readonly DictationItem[] | undefined
  /** The heading of the list. Absent: the toolkit's word («Caught»). */
  itemsLabel?: string | undefined
  /** In place of the list while it is empty: one line that says what will come. */
  empty?: React.ReactNode
  /** Takes one thing away. Absent: the rows have no button. Undo is the app's to offer. */
  onRemove?: ((id: string) => void) | undefined
  /** What the session ended with, in the place of the words («4 things out of your head»): the list stays. */
  summary?: React.ReactNode
  /** The level of the voice from 0 to 1, oldest first, as the app reads it (a few a second), or their source. */
  levels?: readonly number[] | DictationLevels | undefined
  /** How long it has listened, in seconds. Absent: no time is shown. */
  elapsed?: number | undefined
  /** Why it cannot listen («The microphone is not allowed»): a note under the words. */
  error?: string | undefined
  /** What else the app has to say there: a `Note`. */
  note?: React.ReactNode
  /** The name in the heading of the card, and for screen readers: of the card, or of the commands of the page. Absent: the toolkit's word («Dictation»). */
  label?: string | undefined
  /** What the field shows while there are no words («Press the microphone and speak»). */
  placeholder?: string | undefined
  /** At the start of the foot: what to do with the text (`Button variant="ghost" size="sm"`, a `CopyButton`), and on the page the way out that discards. */
  actions?: React.ReactNode
  /** What ends the session: the one solid `Button` («Save 3»). On the page it is at the end of the foot, on the card before the microphone. */
  finish?: React.ReactNode
  /** On the page, the line under the button. Absent: what a tap does («Tap to pause»). */
  caption?: string | undefined
  /** On the page, above everything and on the same ground: the head of the screen. */
  header?: React.ReactNode
  /** On the page, in the place of the words and the list whenever it is not listening: pass them only at rest, before the dictation starts and after it is closed. */
  children?: React.ReactNode
  /** On the page, `false`: no round button beside the `children`, which have a control of their own that starts. */
  startButton?: boolean | undefined
  /** On the card, show the actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /** The card's button is the screen's one solid action (R3), where there is no `finish`. Absent: `outline`. The page's round button is always the accent's soft pair. */
  primary?: boolean | undefined
  disabled?: boolean | undefined
  /** The wave and the halo follow the voice, and the button answers the press. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * A colour of its own for the wave, the halo and the silk, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

/** The sizes the halo takes behind the microphone mark of the card, from a silent voice to the loudest. */
const HALO = ["scale-100", "scale-110", "scale-120", "scale-130", "scale-140", "scale-150", "scale-160", "scale-170"] as const
/** How far the halo grows past the round button with the loudest voice, as a share of its size: it stays off its neighbours. */
const HALO_REACH = 0.3
const NO_LEVELS: readonly number[] = []
const noLevels = () => NO_LEVELS
const noSource = () => () => {}

type Voice = { levels: readonly number[] | DictationLevels; listening: boolean; animated: boolean | undefined }

/** The levels now. Only the part that asks is drawn again when a source has a new reading. */
function useLevels({ levels, listening }: Voice): readonly number[] {
  const source = listening && "subscribe" in levels ? levels : undefined
  const read = React.useSyncExternalStore(source?.subscribe ?? noSource, source?.read ?? noLevels, noLevels)
  return !listening ? NO_LEVELS : "subscribe" in levels ? read : levels
}

/** The newest level; a missing or broken reading is silence. */
function useLevel(voice: Voice): number {
  const levels = useLevels(voice)
  const level = levels[levels.length - 1]
  return level !== undefined && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
}

/** The voice as a wave. It keeps its room at rest, as a dotted line: nothing below it moves when it starts. */
function Wave({ label, ...voice }: Voice & { label: string }) {
  return <Waveform peaks={useLevels(voice)} label={label} live animated={voice.animated} />
}

function Silk({ page, ...voice }: Voice & { page: boolean }) {
  return (
    <div aria-hidden="true" data-slot="dictation-ground" className={cn("pointer-events-none absolute inset-0 -z-10 flex overflow-hidden", !page && "rounded-lg")}>
      <SilkStage form={page ? "screen" : "card"} lit={voice.listening} level={useLevel(voice)} animated={voice.animated} />
    </div>
  )
}

/** The halo behind the microphone mark of the card, in steps. */
function MarkHalo(voice: Voice) {
  const moving = useMotionAllowed(voice.animated)
  const level = useLevel(voice)
  return <span aria-hidden="true" data-slot="dictation-halo" data-live={moving ? "" : undefined} className={cn("absolute inset-0 rounded-full bg-accent-soft", HALO[moving ? Math.round(level * (HALO.length - 1)) : 0])} />
}

/** The halo behind the round button of the page. */
function ButtonHalo(voice: Voice) {
  const moving = useMotionAllowed(voice.animated)
  const level = useLevel(voice)
  return (
    <span
      aria-hidden="true"
      data-slot="dictation-halo"
      className={cn("absolute inset-0 rounded-full bg-accent-mark", voice.listening ? "opacity-20" : "opacity-0")}
      style={{ transform: `scale(${(1 + (moving ? level : 0) * HALO_REACH).toFixed(3)})`, transition: moving ? `transform ${moveMs("live")}ms linear, opacity ${moveMs("live")}ms linear` : undefined }}
    />
  )
}

/** Takes the focus once, when it appears. */
function useFocusOnce(wanted: boolean): React.RefObject<HTMLButtonElement | null> {
  const button = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (wanted) button.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return button
}

type CommandProps = { form: "start" | "resume" | "stop" | "pause"; working: boolean; autoFocus: boolean; disabled: boolean; animated: boolean | undefined; onPress: () => void }

/** The card's button. Its words keep the room of the widest, so it does not change size (R14). */
function CardCommand({ form, working, autoFocus, disabled, animated, onPress, primary, forms }: CommandProps & { primary: boolean; forms: readonly CommandProps["form"][] }) {
  const words = useWords().dictation
  const on = form === "stop" || form === "pause"
  return (
    <Button
      ref={useFocusOnce(autoFocus)}
      data-dictation-command=""
      variant={on ? "secondary" : primary ? "default" : "outline"}
      size="sm"
      animated={animated}
      disabled={disabled}
      loading={working}
      className={cn("shrink-0", on || primary ? "border border-transparent" : undefined)}
      onClick={onPress}
    >
      <Icon name={on ? form : "mic"} />
      <span className="grid text-center">
        {forms.map((one) => (
          <span key={one} className={cn("col-start-1 row-start-1", one !== form && "invisible")} aria-hidden={one !== form || undefined}>
            {words[one]}
          </span>
        ))}
      </span>
    </Button>
  )
}

/** The page's round button. */
function RoundCommand({ form, working, autoFocus, disabled, animated, onPress }: CommandProps) {
  const words = useWords().dictation
  return (
    <Button ref={useFocusOnce(autoFocus)} type="button" data-dictation-command="" variant="secondary" size="icon" shape="pill" animated={animated} loading={working} disabled={disabled} aria-label={words[form]} onClick={onPress} className="relative size-20 bg-accent-soft text-accent inset-ring-accent-mark/20 hover:bg-accent-soft hover:inset-ring-accent-mark/50 active:bg-accent-soft active:inset-ring-accent-mark">
      {working ? null : <Icon name={form === "stop" || form === "pause" ? form : "mic"} className="size-7" />}
    </Button>
  )
}

/** The words as they are spoken, with the microphone, the voice and the time: a card, or a whole page. */
function Dictation({ layout = "card", ground = "none", voice: seen = layout === "page" ? "halo" : "both", size = "md", list = layout === "page" ? "beside" : "below", listening, paused, busy, autoFocus = false, onStart, onStop, text, interim = "", marks, items, itemsLabel, empty, onRemove, summary, levels = NO_LEVELS, elapsed, error, note, label, placeholder, actions, finish, caption, header, children, startButton = true, contextualActions, primary = false, disabled = false, animated, color, className }: DictationProps) {
  const words = useWords().dictation
  const page = layout === "page"
  const title = label ?? words.label
  // After the stop, while the app still works on the words: the button keeps its place, busy.
  const working = !listening && busy !== undefined && busy !== ""
  const voice: Voice = { levels, listening, animated }
  // While it listens the words are always shown.
  const resting = page && !listening && isGiven(children)
  const halo = seen === "halo" || seen === "both"
  const waved = seen === "wave" || seen === "both"
  const wave = React.useMemo(() => (waved ? <Wave levels={levels} listening={listening} animated={animated} label={words.level} /> : null), [waved, levels, listening, animated, words.level])
  const command: CommandProps = {
    form: listening || (working && !paused && !resting) ? (paused === undefined ? "stop" : "pause") : paused ? "resume" : "start",
    working,
    autoFocus,
    disabled,
    animated,
    onPress: listening ? onStop : onStart,
  }
  const clock = elapsed === undefined ? null : formatClock(elapsed)
  const body = (
    <DictationBody
      text={text}
      interim={interim}
      marks={marks}
      items={items}
      listening={listening}
      summary={summary}
      placeholder={placeholder}
      itemsLabel={itemsLabel}
      empty={empty}
      onRemove={onRemove}
      // Resuming, the things can still be taken away: only the microphone is waited for.
      disabled={disabled || (working && !paused)}
      page={page}
      size={size}
      beside={list === "beside"}
      wave={wave}
      animated={animated}
    />
  )
  const failed = error !== undefined && error !== ""
  const notes = (
    <>
      {failed ? <Note tone="error" title={error} /> : null}
      {note}
    </>
  )
  const root = {
    "data-slot": "dictation",
    "data-layout": layout,
    "data-listening": listening ? "" : undefined,
    "data-busy": working ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    ...ownColorAttrs(color),
  }

  if (page) {
    return (
      <div {...root} className={cn("@container/dictation relative isolate flex h-full min-h-0 min-w-0 flex-1 flex-col", className)}>
        {ground === "silk" ? <Silk {...voice} page /> : null}
        {header}
        {resting ? (
          <>
            <div data-slot="dictation-rest" className="flex min-h-0 flex-1 flex-col">{children}</div>
            {failed || note ? <div className="flex shrink-0 flex-col gap-4 px-4 pb-4 @2xl/dictation:px-6">{notes}</div> : null}
          </>
        ) : (
          <div data-slot="dictation-body" className="flex min-h-0 flex-1 flex-col gap-4 px-4 pt-4 @2xl/dictation:px-6 @2xl/dictation:pt-6">
            {body}
            {notes}
          </div>
        )}
        {resting && !startButton ? null : (
          // On the page the named group is the commands: at rest what is above them is the app's.
          <div role="group" aria-label={title} data-slot="dictation-foot" className={cn("grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 pb-4 @2xl/dictation:grid-cols-[minmax(0,12rem)_auto_minmax(0,12rem)] @2xl/dictation:justify-center @2xl/dictation:px-6 @2xl/dictation:pb-6", !resting && "pt-4 @2xl/dictation:pt-6")}>
            <div data-slot="dictation-actions" className="grid">{actions}</div>
            <div className="relative inline-flex">
              {halo ? <ButtonHalo {...voice} /> : null}
              <RoundCommand {...command} />
            </div>
            <div data-slot="dictation-finish" className="grid">{finish}</div>
            {/* The time is beside the status, not in it: it would be said every second, over the person's own voice. */}
            <p data-slot="dictation-caption" className="col-span-full min-h-5 text-center text-sm text-ink-soft">
              <span role="status">{working ? busy : (caption ?? words[({ start: "tapToStart", resume: "tapToResume", stop: "tapToStop", pause: "tapToPause" } as const)[command.form]])}</span>
              {clock === null ? null : <span className="ms-2 text-ink-mute tabular-nums">{clock}</span>}
            </p>
          </div>
        )}
      </div>
    )
  }

  const state = listening ? words.listening : working ? busy : paused ? words.paused : undefined
  return (
    <div {...root} role="group" aria-label={title} className={cn("@container/dictation relative isolate flex w-full min-w-0 flex-col rounded-lg bg-raised shadow-xs data-disabled:opacity-50 data-disabled:[&_button]:opacity-100", className)}>
      {ground === "silk" ? <Silk {...voice} page={false} /> : null}
      <div data-slot="dictation-head" className="flex min-w-0 items-center gap-3 px-4 py-3">
        <span className="relative inline-flex shrink-0">
          {listening && halo ? <MarkHalo {...voice} /> : null}
          <span aria-hidden="true" data-slot="dictation-mark" className={cn("relative inline-flex size-(--control-sm) items-center justify-center rounded-full", listening ? "bg-accent-soft text-accent" : "bg-ink/6 text-ink-soft")}>
            <Icon name="mic" />
          </span>
        </span>
        <span data-slot="dictation-title" aria-hidden="true" className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
          {title}
        </span>
        {state === undefined ? null : (
          <span data-slot="dictation-state" className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" tone="spot">
              {state}
            </Badge>
            {clock === null ? null : <span className="min-w-8 text-end text-xs text-ink-soft tabular-nums">{clock}</span>}
          </span>
        )}
      </div>
      <div data-slot="dictation-body" className="flex min-w-0 flex-col gap-3 border-t border-line px-4 py-4">
        {body}
        {notes}
      </div>
      <div data-slot="dictation-foot" className="flex min-w-0 items-center gap-2 border-t border-line px-4 py-3">
        <div data-slot="dictation-actions" data-contextual-actions={contextualActions ? "parent" : undefined} className="flex min-w-0 flex-1 items-center gap-1">
          {actions}
        </div>
        {finish}
        {/* Busy, it is the Button's own wait: `aria-busy`, a press does nothing, and it keeps the focus it had. */}
        <CardCommand {...command} primary={primary} forms={paused === undefined ? ["start", "stop"] : ["start", "resume", "pause"]} />
      </div>
    </div>
  )
}

export { Dictation }
