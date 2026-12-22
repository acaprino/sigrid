// How far a task is: a bar (`Progress`), a ring (`ProgressRing`) or blocks (`ProgressSegments`), one API for the three.
// Written by hand: Ark's Progress names the bar with its own value («45%») and gives no `aria-valuetext`, and there is no
// keyboard to inherit. The bar is a slim continuous rail; discrete steps use separate short rails.
// The colours: the active track is neutral (`stroke-ink/10`, matching linear `Progress`), the range is the accent
// as progress (R2); done is the success colour and a failure the destructive one, each with a word (DESIGN.md "Status":
// a colour is never alone).
// A failure also has the one look it has everywhere: Sigrid's `error` icon (the circle with an X), inside the ring and
// before the word of the bar and of the blocks.
// The range uses the registered progress transition when motion is enabled. Its fill uses the same accent mark
// as a checkbox or switch (DESIGN.md Colors).
// An unknown value (`value={null}`) has an empty track and the words «In progress». A ring also shows a static clock.
// In a line of words (the frame's status row, docs/patterns.md «Progress of a task») the bar is `inline`: a fixed width
// that does not give way, so the words beside it stay put while the value moves. Its text (the value, «Complete»,
// «In progress») stands beside the bar, in the same line, and never under it: a status row has one line.
// A colour of its own (`color`). The owner's rule of 2026-12-02: a part takes the colour the app gives it; the accent
// is what it has when the app gives none. It is the rule, not an exception to R2 or R10: R2 says what the accent marks
// where the theme chooses, R10 how a colour the person gave to a thing is shown; this is the app's own choice for a
// part. So where the bar measures one thing among others that each have a colour (a nutrient, a category, a budget),
// the range is that colour. The colours are the toolkit's colour system (`internal/own-color.ts`): a tint by its
// name or by its colour of the palette is drawn in its Vivid scale, any other `#rrggbb` as given.
// It stays that colour when it is full: it says what is measured, not how the task went.
// A failure is still red, and every state still says its word.
// A large ring (`size="lg"`) is the one figure a screen is about (docs/mobile.md, «One thing is the largest»): what it
// holds is at the display size, in the ink, with what it is under it. The smaller rings stand beside a name.
// For screen readers: `role="progressbar"` named by the app, with `aria-valuenow` and, always, `aria-valuetext` («45%»,
// «Complete»). The visible text repeats it and is hidden from them. A page that updates a value often should
// announce the end and the failure only, in a live region of its own, not every percent.
import * as React from "react"
import { Check as CheckIcon } from "../internal/chrome-glyphs"
import { Icon } from "../icons"
import { hasOwnColor, ownColorAttrs, type OwnColorAttrs } from "../internal/own-color"
import { cn } from "../lib/utils"
import { useWords } from "../words"
import { RollingValue } from "./count"

export type ProgressProps = {
  /** How much is done, from 0 to `max`. `null`: it is not known how far it is. */
  value: number | null
  /** The value that means done. 100 by default; for `ProgressSegments`, 10, and it is the number of blocks. */
  max?: number | undefined
  /** What is progressing («Upload», «Import»), for screen readers. */
  "aria-label": string
  /** What the value says, in place of the toolkit's words («16 seconds left»): read by screen readers and shown by `showValue`. */
  valueText?: string | undefined
  /**
   * The value is what is left (a time running out), not what is done: it empties, a full one is the start, not the end, so it is
   * never «Complete». Say what is left in `valueText` («16 seconds left»).
   */
  countdown?: boolean | undefined
  /** Shows the value as text while it is under way. Done, failed and not knowing how far it is always say their word: a colour is never alone (DESIGN.md Status). */
  showValue?: boolean | undefined
  size?: "sm" | "md" | undefined
  /** In a line of words (the frame's status row): 192px, and it never gives way, so the words around it keep their place. Absent: as wide as its place. */
  inline?: boolean | undefined
  /** `error`: the task failed. The range stays where it stopped, in red, and the text says so, after Sigrid's `error` icon (the one look of a failure). */
  status?: "error" | undefined
  /**
   * The colour of what is measured, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. For bars that stand side by side and each measure a thing with a colour of its
   * own (proteins, carbohydrates, fats). A failure stays red. Absent, or not a colour: the accent.
   */
  color?: string | undefined
  className?: string | undefined
}

/** One part of a whole that `ProgressSegments` draws: as wide as its `value`, filled when it is `done`. */
export type ProgressPart = { id?: string | undefined; value: number; done?: boolean | undefined }

export type ProgressSegmentsProps = Omit<ProgressProps, "value" | "max" | "size" | "inline"> & {
  /** `lg` is 8px: the bar under the one figure of a screen. */
  size?: "sm" | "md" | "lg" | undefined
} & (
  | {
      /** How many blocks are filled. `null`: at work, with no known end. */
      value: number | null
      /** How many blocks there are: 10 by default, at most 24. */
      max?: number | undefined
      parts?: undefined
    }
  | {
      /**
       * In place of `value` and `max`: parts of unlike size, done in any order (the meals of a day by their calories, the
       * chapters of a course by their length). Each block is as wide as its value, and what is done is the sum of the
       * done ones. Past 24 the last block stands for the rest, and every part still counts.
       */
      parts: readonly ProgressPart[]
      value?: undefined
      max?: undefined
    }
)

type Mood = "active" | "indeterminate" | "complete" | "error"
const FILL: Record<Mood, string> = { active: "bg-accent-mark", indeterminate: "bg-accent-mark", complete: "bg-success", error: "bg-destructive" }
const STROKE: Record<Mood, string> = { active: "stroke-accent-mark", indeterminate: "stroke-accent-mark", complete: "stroke-success", error: "stroke-destructive" }
const RING_TRACK: Record<Mood, string> = { active: "stroke-ink/10", indeterminate: "stroke-ink/10", complete: "stroke-success/15", error: "stroke-destructive/15" }
const TEXT: Record<Mood, string> = { active: "text-ink-soft", indeterminate: "text-ink-soft", complete: "text-success", error: "text-destructive" }

/** What a progress shows: where it is, in what mood, and what it says. */
function useProgress({ value, max = 100, valueText, status, countdown }: Pick<ProgressProps, "value" | "max" | "valueText" | "status" | "countdown">, showValue = false) {
  const words = useWords()
  const top = max > 0 ? max : 100
  const known = value !== null && Number.isFinite(value)
  const now = known ? Math.min(Math.max(value, 0), top) : 0
  const mood: Mood = status === "error" ? "error" : !known ? "indeterminate" : now >= top && !countdown ? "complete" : "active"
  const text = valueText ?? (mood === "error" ? words.progress.error : mood === "indeterminate" ? words.progress.indeterminate : mood === "complete" ? words.progress.complete : words.progress.value(now, top))
  const aria = {
    role: "progressbar" as const,
    "aria-valuemin": 0,
    "aria-valuemax": top,
    "aria-valuenow": known ? now : undefined,
    "aria-valuetext": text,
    "data-state": mood,
  }
  // The toolkit's own word for a state is a word; the app's text keeps the figures' font, so a step count never changes width at its end (R14).
  const word = valueText === undefined && mood !== "active"
  const display = showValue && mood === "active" && !countdown && valueText === undefined
    ? <RollingValue text={text} movement="progress" />
    : text
  return { mood, now, top, fraction: now / top, text: display, word, aria }
}

/** The colour the app gave to the range, unless the task failed: a failure is red, whatever is measured. */
function ownColor(color: string | undefined, mood: Mood): { own: boolean; attrs: OwnColorAttrs } {
  const attrs = mood === "error" ? {} : ownColorAttrs(color)
  return { own: hasOwnColor(attrs), attrs }
}
// The accent's tokens, which the part reads from its own colour (`theme.css`): they hold when it is full too.
const OWN_FILL = "bg-accent-mark"
const OWN_STROKE = "stroke-accent-mark"
const OWN_RING_TRACK = "stroke-ink/10"

const TRACK = "bg-ink/10"
const BAR_HEIGHT = { sm: "h-(--progress-height-sm,0.25rem)", md: "h-(--progress-height-md,0.375rem)", lg: "h-2" } as const

/**
 * The text beside the shape: the value, or what became of the task. Said once to screen readers, by `aria-valuetext`.
 * With `mark`, a failure starts with the `error` icon (the ring holds its own, inside it). The toolkit's own words
 * («Complete», «Failed», «In progress») are words, in the interface's font; a value and the app's text are figures.
 */
const Text = ({ mood, mark = false, inline = false, own = false, word = false, children }: { mood: Mood; mark?: boolean; inline?: boolean; own?: boolean; word?: boolean; children: React.ReactNode }) => {
  const failed = mark && mood === "error"
  return (
    <span data-slot="progress-text" aria-hidden="true" className={cn("text-xs leading-4 font-medium", !word && "font-numeric", own ? TEXT.active : TEXT[mood], failed && "inline-flex items-center gap-1", inline && "shrink-0 whitespace-nowrap")}>
      {failed ? <Icon name="error" className="size-3.5" /> : null}
      {children}
    </span>
  )
}

/** A bar that fills from the start. */
function Progress({ size = "md", showValue, inline = false, color, className, ...props }: ProgressProps) {
  const p = useProgress(props, showValue)
  const c = ownColor(color, p.mood)
  return (
    <div data-slot="progress" data-state={p.mood} {...c.attrs} className={cn("flex w-full min-w-0 flex-col gap-1", inline && "w-48 shrink-0 flex-row items-center gap-2", className)}>
      <div {...p.aria} data-slot="progress-track" aria-label={props["aria-label"]} className={cn("w-full overflow-hidden rounded-(--progress-radius,var(--radius-lg))", TRACK, BAR_HEIGHT[size], inline && "min-w-0 flex-1")}>
        <div
          data-slot="progress-range"
          className={cn(
            "h-full w-full rounded-(--progress-radius,var(--radius-lg))",
            c.own ? OWN_FILL : FILL[p.mood],
            p.mood === "active" && p.fraction > 0 && p.fraction < 1 &&
              "relative overflow-hidden after:absolute after:inset-y-0 after:end-0 after:w-0.5 after:bg-accent-mark-foreground/35",
          )}
          style={{ "--progress-fraction": String(p.fraction) } as React.CSSProperties}
        />
      </div>
      {showValue || p.mood !== "active" ? (
        <Text mood={p.mood} mark inline={inline} own={c.own} word={p.word}>
          {p.text}
        </Text>
      ) : null}
    </div>
  )
}

export type ProgressRingProps = Omit<ProgressProps, "size"> & {
  /**
   * `sm` (40px) and `md` (64px) stand beside a name. `lg` (192px) is the one figure a screen is about (docs/mobile.md,
   * «One thing is the largest»): what it holds is drawn at the display size, in the ink. One on a screen.
   */
  size?: "sm" | "md" | "lg" | undefined
  /** What the ring holds, in place of the percent («16» for a countdown: pass the time left as the value and it empties). */
  children?: React.ReactNode
  /** What the figure inside is («kcal left», «of 12 done»), under it, inside the ring. `lg` only: a smaller ring has no room for it. */
  caption?: string | undefined
  /**
   * Optional mark at the moving end of a partial arc: `none` (plain arc, base default) or `dot` (hollow ring bead at
   * the tip, automatic under `kinetic`). Omit to follow the active theme.
   */
  tip?: "none" | "dot" | undefined
}

// Each ring draws in its own CSS-pixel coordinate space so strokes land crisply with no wasted outer margin, and
// round caps are inset by half their width so the arc begins flush at 12 o'clock and reflects the exact fraction.
const RING = {
  sm: { box: "size-10", view: 40, r: 17.5, stroke: 3, text: "text-2xs font-medium leading-none", icon: "size-4" },
  md: { box: "size-16", view: 64, r: 28.5, stroke: 5, text: "text-sm font-semibold leading-none", icon: "size-5" },
  lg: { box: "size-48", view: 192, r: 87, stroke: 14, text: "type-display [--type-display-leading:1]", icon: "size-10" },
} as const

/** A ring that fills from the top, clockwise. With the value falling (the time left) it empties: a countdown. */
function ProgressRing({ size = "md", showValue, children, caption, tip, color, className, ...props }: ProgressRingProps) {
  const large = size === "lg"
  const p = useProgress(props, children == null && (showValue || large))
  const c = ownColor(color, p.mood)
  const ring = RING[size]
  const center = ring.view / 2
  const circumference = 2 * Math.PI * ring.r
  const gradId = React.useId()
  // Shorten partial round-capped arcs by one stroke width and shift start by half a stroke so the outer edges of both
  // caps align accurately with 0% (12 o'clock) and `fraction`, while 100% closes seamlessly with no seam.
  const dash = p.fraction <= 0 ? 0 : p.fraction >= 1 ? circumference : Math.max(0.01, p.fraction * circumference - ring.stroke)
  const trackStroke = p.mood === "indeterminate" ? RING_TRACK.indeterminate : c.own ? OWN_RING_TRACK : RING_TRACK[p.mood]
  const inside = children ?? (
    p.mood === "complete" ? <CheckIcon aria-hidden="true" className={ring.icon} />
      : p.mood === "error" ? <Icon name="error" className={ring.icon} />
      : p.mood === "indeterminate" ? <Icon name="clock" className={ring.icon} />
      : showValue || large ? p.text : null
  )
  // What a large ring holds is the figure of the screen: it is in the ink, and the mood is the ring's (and the check's, the X's).
  const ink = large && (children != null || p.mood === "active") ? "text-ink" : c.own ? TEXT.active : TEXT[p.mood]
  const ringVars = {
    "--ring-circ": `${circumference}`,
    "--ring-frac": `${p.fraction}`,
    "--ring-inset": `${((ring.view / 2 - ring.r) / ring.view) * 100}%`,
    "--ring-grad": `url(#${gradId})`,
  } as React.CSSProperties
  return (
    <div data-slot="progress-ring" data-size={size} data-state={p.mood} data-ring-tip={tip} {...c.attrs} className={cn("inline-flex flex-col items-center gap-2", className)}>
      <div {...p.aria} aria-label={props["aria-label"]} style={ringVars} className={cn("relative flex items-center justify-center", ring.box)}>
        <svg viewBox={`0 0 ${ring.view} ${ring.view}`} overflow="visible" aria-hidden="true" className="size-full -rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--data-gradient-start, var(--color-accent-mark))" />
              <stop offset="100%" stopColor="var(--data-gradient-end, var(--color-accent-mark))" />
            </linearGradient>
          </defs>
          <circle data-slot="progress-ring-track" cx={center} cy={center} r={ring.r} fill="none" strokeWidth={ring.stroke} className={trackStroke} />
          <circle
            data-slot="progress-ring-range"
            cx={center}
            cy={center}
            r={ring.r}
            fill="none"
            strokeWidth={ring.stroke}
            strokeDasharray={`${dash} ${circumference}`}
            strokeDashoffset={-ring.stroke / 2}
            strokeLinecap={p.fraction > 0 ? "round" : "butt"}
            className={c.own ? OWN_STROKE : STROKE[p.mood]}
          />
        </svg>
        {p.fraction > 0 && p.fraction < 1 && p.mood !== "indeterminate" ? (
          <span aria-hidden="true" data-slot="progress-ring-tip" />
        ) : null}
        <span aria-hidden="true" className={cn("absolute flex max-w-full flex-col items-center font-numeric", ink, large && "gap-2 px-6 text-center", size === "md" && caption && "gap-0.5 px-2 text-center")}>
          {inside != null ? <span data-slot="progress-ring-value" className={ring.text}>{inside}</span> : null}
          {(large || size === "md") && caption ? (
            <span data-slot="progress-ring-caption" className="max-w-32 font-sans font-stretch-normal text-2xs leading-4 font-medium tracking-normal text-balance text-ink-mute">
              {caption}
            </span>
          ) : null}
        </span>
      </div>
      {p.mood !== "active" ? <Text mood={p.mood} own={c.own} word={p.word}>{p.text}</Text> : null}
    </div>
  )
}

const amount = (part: ProgressPart) => (Number.isFinite(part.value) ? Math.max(part.value, 0) : 0)

/**
 * Blocks that fill in one by one, like the level of a meter: `value` of `max` blocks (10 by default, at most 24). With
 * `parts`, blocks as wide as what each is worth, filled in any order.
 */
function ProgressSegments({ size = "md", showValue, color, className, value = null, max = 10, parts, ...props }: ProgressSegmentsProps) {
  // A part worth nothing has no width to draw. Every part counts, and past 24 blocks the last one stands for the rest.
  const worth = parts?.filter((part) => amount(part) > 0)
  const rest = worth && worth.length > 24 ? worth.slice(23) : null
  const drawn = rest ? [...worth!.slice(0, 23), { value: rest.reduce((sum, part) => sum + amount(part), 0), done: rest.every((part) => part.done) }] : worth
  const p = useProgress(worth
    ? { ...props, value: worth.reduce((sum, part) => sum + (part.done ? amount(part) : 0), 0), max: worth.reduce((sum, part) => sum + amount(part), 0) }
    : { ...props, value, max: Math.min(Math.max(Math.round(max), 1), 24) }, showValue)
  const c = ownColor(color, p.mood)
  const filled = Math.round(p.now)
  return (
    <div data-slot="progress-segments" data-state={p.mood} {...c.attrs} className={cn("flex w-full min-w-0 flex-col gap-1", className)}>
      <div {...p.aria} aria-label={props["aria-label"]} className="flex w-full gap-1">
        {(drawn ?? Array.from({ length: p.top }, (_, i): ProgressPart => ({ value: 1, done: i < filled }))).map((part, i) => (
          <span key={part.id ?? i} data-slot="progress-segment" data-filled={part.done ? "" : undefined} style={drawn ? { flexGrow: (amount(part) / p.top) * drawn.length } : undefined}
            className={cn("min-w-0 flex-1 rounded-lg", BAR_HEIGHT[size], part.done ? (c.own ? OWN_FILL : FILL[p.mood]) : TRACK)} />
        ))}
      </div>
      {showValue || p.mood !== "active" ? (
        <Text mood={p.mood} mark own={c.own} word={p.word}>
          {p.text}
        </Text>
      ) : null}
    </div>
  )
}

export { Progress, ProgressRing, ProgressSegments }
