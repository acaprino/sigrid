// Pure layout of `RunTimeline`: the state of a run from its steps, the spans the time went to, the time scale and its
// ticks, the box of every span on that scale, the line from each step to the next and where a span's words go. Zero
// React dependencies, so every measure is deterministic and directly testable. Inline measures are CSS px.

export type RunTimelineStatus = 'done' | 'running' | 'failed' | 'pending' | 'skipped'

/** What the whole run is doing: nothing started, at work, ended well, ended with a part failed, failed, or left midway. */
export type RunTimelineState = 'idle' | 'live' | 'done' | 'partial' | 'failed' | 'stopped'

export type RunTimelineSpanBase = {
  readonly id: string
  readonly status: RunTimelineStatus
  /** Milliseconds from the start of the run. A span that waits has none. */
  readonly start?: number | undefined
  /** Milliseconds from the start of the run. A span at work has none. */
  readonly end?: number | undefined
  readonly children?: readonly RunTimelineSpanBase[] | undefined
}

/** A span on the scale: where it starts, how wide it is, and whether it is only an outline (it waits, or was skipped). */
export type RunTimelineBox = { readonly x: number; readonly w: number; readonly ghost: boolean }

/** The line from the end of a step to the top of the next: an elbow `w` wide from `x`, or a straight drop at `x`. */
export type RunTimelineLink = { readonly x: number; readonly w: number; readonly straight: boolean; readonly quiet: boolean }

export type RunTimelineRow<T extends RunTimelineSpanBase> = {
  readonly span: T
  /** The step a part belongs to, `null` for a step. */
  readonly parent: T | null
  /** The place of the step among the steps, from 1 (a part carries its step's). */
  readonly ordinal: number
  readonly hasChildren: boolean
  readonly open: boolean
  readonly box: RunTimelineBox
  /** For a step followed by another: the line to it, and how many rows of parts lie between the two. */
  readonly link: RunTimelineLink | null
  readonly partsShown: number
}

const timed = (span: RunTimelineSpanBase): boolean => span.status === 'done' || span.status === 'running' || span.status === 'failed'

function someSpan(steps: readonly RunTimelineSpanBase[], test: (span: RunTimelineSpanBase) => boolean, parts: boolean): boolean {
  return steps.some((step) => test(step) || (parts && (step.children ?? []).some(test)))
}

/** The state of the run, read from its steps and their parts. */
export function runTimelineState(steps: readonly RunTimelineSpanBase[]): RunTimelineState {
  if (someSpan(steps, (span) => span.status === 'running', true)) return 'live'
  if (steps.some((step) => step.status === 'failed')) return 'failed'
  if (!steps.some(timed)) return steps.length > 0 && steps.every((step) => step.status === 'skipped') ? 'done' : 'idle'
  if (steps.some((step) => step.status === 'pending')) return 'stopped'
  return someSpan(steps, (span) => span.status === 'failed', true) ? 'partial' : 'done'
}

/** The latest moment the run reached, in ms from its start: the present while it is at work, else its last end. */
export function runTimelineEnd(steps: readonly RunTimelineSpanBase[], now?: number): number {
  let latest = Math.max(0, now ?? 0)
  for (const step of steps) {
    for (const span of [step, ...(step.children ?? [])]) latest = Math.max(latest, span.end ?? 0, timed(span) ? (span.start ?? 0) : 0)
  }
  return latest
}

/**
 * The spans the time went to, with the share each took: the longest first, each longer than the mean, until they hold
 * four fifths of the time. Spans as long as each other are none of them heavier, so none is marked.
 */
export function heaviestSpans(spans: readonly RunTimelineSpanBase[], end: number): ReadonlyMap<string, number> {
  const took = spans
    .filter((span) => timed(span) && span.start !== undefined)
    .map((span) => ({ id: span.id, ms: Math.max(0, (span.end ?? end) - (span.start ?? 0)) }))
    .sort((a, b) => b.ms - a.ms)
  const whole = took.reduce((sum, span) => sum + span.ms, 0)
  const found = new Map<string, number>()
  if (took.length < 2 || whole <= 0) return found
  const mean = whole / took.length
  let held = 0
  for (const span of took) {
    if (held >= 0.8 * whole || span.ms <= mean) break
    found.set(span.id, span.ms / whole)
    held += span.ms
  }
  return found
}

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const TICK_STEPS: readonly number[] = [
  100, 200, 500,
  ...[1, 2, 5, 10, 15, 30].map((n) => n * SECOND),
  ...[1, 2, 5, 10, 15, 30].map((n) => n * MINUTE),
  ...[1, 2, 3, 6, 12, 24].map((n) => n * HOUR),
]

/** The moments the scale can name: round steps at least `minGap` px apart, from the start to the end. */
export function runTimelineTicks(end: number, scale: number, minGap: number): readonly number[] {
  if (end <= 0 || scale <= 0) return [0]
  const step = TICK_STEPS.find((candidate) => candidate * scale >= minGap) ?? TICK_STEPS[TICK_STEPS.length - 1]!
  const ticks: number[] = []
  for (let tick = 0; tick <= end; tick += step) ticks.push(tick)
  return ticks
}

/** A length of time in the fewest words: `420ms`, `4.2s`, `38s`, `14m 11s`, `1h 05m`. */
export function formatRunDuration(ms: number, locale = 'en'): string {
  const safe = Math.max(0, Number.isFinite(ms) ? ms : 0)
  if (safe < SECOND) return `${Math.round(safe)}ms`
  if (safe < 10 * SECOND) return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(safe / SECOND)}s`
  const seconds = Math.round(safe / SECOND)
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
  const minutes = Math.round(seconds / 60)
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** A moment on the scale: a round one without its zeros (`0`, `30s`, `10m`, `2h`), any other as a length of time. */
export function formatRunTick(ms: number, locale = 'en'): string {
  if (ms <= 0) return '0'
  if (ms % HOUR === 0) return `${ms / HOUR}h`
  if (ms % MINUTE === 0) return `${ms / MINUTE}m`
  if (ms % SECOND === 0 && ms < MINUTE) return `${ms / SECOND}s`
  return formatRunDuration(ms, locale)
}

/** The least width of a span that took time, and the outlines of one that waits or was skipped, for a step and a part. */
const MIN_WIDTH = { step: 10, part: 6 } as const
const WAITING_WIDTH = { step: 38, part: 30 } as const
const SKIPPED_WIDTH = 10
/** What waits stands after the present: the first outline this far from it, each next one a little further. */
const WAITING_GAP = 14
const WAITING_STAGGER = 12

/** The room kept after the present for the steps that wait: none of it is time, so it is not on the scale. */
export function runTimelineRoomAfter(waiting: number, width: number): number {
  return waiting > 0 ? Math.min(width * 0.34, 56 + waiting * WAITING_STAGGER) : WAITING_GAP
}

/**
 * Every row with its box: the steps in order, each followed by its parts when it is open. `end` is the moment the
 * scale reaches (`runTimelineEnd`) and `width` the px the scale has.
 */
export function layoutRunTimeline<T extends RunTimelineSpanBase>(
  steps: readonly T[],
  open: ReadonlySet<string>,
  end: number,
  width: number,
): { readonly rows: readonly RunTimelineRow<T>[]; readonly scale: number; readonly endX: number } {
  const waiting = steps.filter((step) => step.status === 'pending')
  const scale = Math.max(1, width - runTimelineRoomAfter(waiting.length, width)) / Math.max(end, 1)
  const endX = end * scale

  const boxOf = (span: T, kind: 'step' | 'part', lane: T, from: number): RunTimelineBox => {
    if (span.status === 'pending') {
      const place = Math.max(0, waiting.indexOf(lane))
      const w = WAITING_WIDTH[kind]
      const x = endX + WAITING_GAP + place * WAITING_STAGGER + (kind === 'part' ? 6 : 0)
      return { x: Math.max(0, Math.min(x, width - w - 2)), w, ghost: true }
    }
    const start = span.start ?? from
    if (span.status === 'skipped') return { x: Math.min(start * scale, Math.max(0, endX - SKIPPED_WIDTH)), w: SKIPPED_WIDTH, ghost: true }
    const w = Math.max(MIN_WIDTH[kind], ((span.end ?? end) - start) * scale)
    return { x: Math.max(0, Math.min(start * scale, endX - w)), w, ghost: false }
  }
  /** Where a span without a start stands: at the end of what came before it. */
  const after = (span: T, from: number): number => (timed(span) ? Math.max(from, span.end ?? end) : from)

  const rows: RunTimelineRow<T>[] = []
  const stepRows: number[] = []
  let cursor = 0
  steps.forEach((step, index) => {
    const children = (step.children ?? []) as readonly T[]
    const isOpen = children.length > 0 && open.has(step.id)
    stepRows.push(rows.length)
    rows.push({
      span: step, parent: null, ordinal: index + 1, hasChildren: children.length > 0, open: isOpen,
      box: boxOf(step, 'step', step, cursor), link: null, partsShown: isOpen ? children.length : 0,
    })
    if (isOpen) {
      let inner = step.start ?? cursor
      for (const child of children) {
        rows.push({
          span: child, parent: step, ordinal: index + 1, hasChildren: false, open: false,
          box: boxOf(child, 'part', step, inner), link: null, partsShown: 0,
        })
        inner = after(child, inner)
      }
    }
    cursor = after(step, cursor)
  })

  // The steps follow one another: a line leaves the end of each and comes down on the next, a little inside it.
  for (let i = 0; i + 1 < stepRows.length; i += 1) {
    const from = rows[stepRows[i]!]!
    const a = from.box
    const b = rows[stepRows[i + 1]!]!.box
    const sx = a.x + a.w + 3
    const tx = Math.min(Math.max(sx + 4, b.x + Math.min(b.w / 2, 9)), Math.max(b.x + b.w - 3, sx - 3))
    // Onto a span too short to land on past a corner, the line comes straight down.
    const straight = tx - sx < 3
    rows[stepRows[i]!] = { ...from, link: { x: straight ? tx : sx, w: straight ? 0 : tx - sx, straight, quiet: a.ghost || b.ghost } }
  }
  return { rows, scale, endX }
}

export type RunTimelineLabelInput = {
  readonly box: RunTimelineBox
  /** The px of the span's name, `0` when the lane shows it. */
  readonly name: number
  /** The px of the time it took (or of its state, for an outline), and of the same with its share, `0` without one. */
  readonly words: number
  readonly wordsWithShare: number
  /** The px of the mark that leads the words of a failed span, with its gap, `0` without one. */
  readonly mark: number
  readonly kind: 'step' | 'part'
  readonly status: RunTimelineStatus
  /** The span says its name alone: one that waits in a narrow part, or one whose words have no room. */
  readonly nameOnly: boolean
  readonly endX: number
  readonly width: number
}

export type RunTimelineLabel = {
  /** What is written in the span: its name and its words, its name alone, or nothing. */
  readonly inside: 'all' | 'name' | 'none'
  readonly words: 'share' | 'plain' | 'none'
  /** The side the rest is written on, the px its near edge stands at, and the most px it may take. */
  readonly side: 'start' | 'end'
  readonly edge: number
  readonly max: number
}

/** The px between a name and its words (and after the mark of a failed span), of the two sides of a span's padding,
 *  of the ground behind words beside it, and kept clear between those words and the line of the end. */
export const RUN_TIMELINE_WORD_GAP = 8
const WORD_GAP = RUN_TIMELINE_WORD_GAP
const LINE_CLEAR = 3
const INSIDE_PAD = 16
const BESIDE_PAD = 8
const BESIDE_GAP = { step: 8, part: 4 } as const

/**
 * Where the words of a span go: in it when they fit, else its name in it and the rest beside it, else all beside it,
 * on the side with the room. The words of a span that took time never cross the line of the end, and those of a span
 * at work stay before it.
 */
export function placeRunTimelineLabel(input: RunTimelineLabelInput): RunTimelineLabel {
  const { box, name, mark, endX, width } = input
  const waits = input.status === 'pending'
  const gap = BESIDE_GAP[input.kind]
  const joined = (a: number, b: number) => a + (a > 0 && b > 0 ? WORD_GAP : 0) + b
  const anchor = waits ? endX : box.x
  const before = anchor - gap
  const behind = (box.ghost ? width : endX - LINE_CLEAR) - (box.x + box.w) - gap
  const nameIn = !box.ghost && name > 0 && box.w >= mark + name + INSIDE_PAD
  const fits = (words: number) =>
    (!box.ghost && box.w >= mark + joined(name, words) + INSIDE_PAD) ||
    Math.max(before, behind) >= (nameIn ? words : mark + joined(name, words)) + BESIDE_PAD

  const words: RunTimelineLabel['words'] = input.nameOnly
    ? 'none'
    : input.wordsWithShare > 0 && fits(input.wordsWithShare) ? 'share' : input.words > 0 ? 'plain' : 'none'
  const wordsWidth = words === 'share' ? input.wordsWithShare : words === 'plain' ? input.words : 0
  const need = mark + joined(name, wordsWidth)
  const inside: RunTimelineLabel['inside'] = !box.ghost && need > 0 && box.w >= need + INSIDE_PAD ? 'all' : nameIn ? 'name' : 'none'
  const beside = (inside === 'all' ? 0 : inside === 'name' ? wordsWidth : need) + BESIDE_PAD
  // A span at work is named before itself. What waits is named before the present, or after its outline when a run
  // that has not started leaves no room there. Any other span is named on the side with the room.
  const side =
    input.status === 'running' ? 'start' : waits ? (before >= beside || before >= behind ? 'start' : 'end') : behind >= beside || behind >= before ? 'end' : 'start'
  const max = Math.max(0, side === 'end' ? behind : before)
  // Without the room for them the words go, and the name alone is cut to what there is.
  if (max < beside && words !== 'none') return placeRunTimelineLabel({ ...input, nameOnly: true })
  return {
    inside,
    words,
    side,
    edge: side === 'end' ? box.x + box.w + gap : anchor - gap,
    max,
  }
}
