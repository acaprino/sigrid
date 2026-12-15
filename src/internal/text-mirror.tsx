// The pieces of a text box's text that an app recognized (a date, a place, a name), coloured under the words while
// they are written: the `marks` of `PromptInput` and of `LinesComposer`, drawn here once for both. A text box cannot
// colour part of its text, so the box is made transparent over a mirror of it: the same text in the same font,
// padding, line height and wrapping, which draws each piece on the soft ground of its colour with the ink that reads
// on it, and scrolls with the box. The caret, the selection and every key stay the box's own; the mirror is hidden
// from screen readers and from the pointer. The part that uses it names its slots (the place, the mirror and a
// marked run) and gives the classes of its text and its padding: the same constant it puts on its box, or the words
// of the two would sit apart.
import * as React from "react"
import { cn } from "../lib/utils"
import { ownColorAttrs } from "./own-color"

/**
 * A piece of the text the app recognized, coloured under its words: from `start` to `end`, `end` not included,
 * counted as JavaScript counts a string (UTF-16 units, as `slice` and the caret count them).
 */
export type TextMark = {
  start: number
  end: number
  /**
   * A tint by its name (`blue`, `amber`…, `HUE_NAMES`), a colour of the palette (`COLORS`) or any other `#rrggbb`:
   * drawn as its soft ground with the ink that reads on it. Absent, or not a colour: the accent's soft ground and ink.
   */
  color?: string | undefined
}

/** A stretch of the text as the mirror draws it: plain, or inside the mark it belongs to. */
type Run = { text: string; mark?: TextMark }

/** The text cut at its marks, in order. A mark that does not fit the text as it is now is left out. */
export function runsOf(text: string, marks: readonly TextMark[]): Run[] {
  const runs: Run[] = []
  let at = 0
  // The marks out of the text are left out before the sort: one whose place is not a number (an app's parse that
  // failed) would leave the order undone, and a good mark could then be skipped behind a later one.
  const fitting = marks.filter(({ start, end }) => Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end > start && end <= text.length)
  // In the order of the text; of two that start at the same place, the one given first. A mark that starts inside
  // the one before it is skipped, so no word is drawn twice.
  for (const mark of fitting.sort((a, b) => a.start - b.start)) {
    const { start, end } = mark
    if (start < at) continue
    if (start > at) runs.push({ text: text.slice(at, start) })
    runs.push({ text: text.slice(start, end), mark })
    at = end
  }
  if (at < text.length) runs.push({ text: text.slice(at) })
  return runs
}

/**
 * The text box over a mirror: its own text transparent and only its caret drawn, in the ink of the text. It has no
 * scrollbar, which would narrow its lines and not the mirror's (the text still scrolls with the wheel, a finger and
 * the keys).
 */
export const MIRRORED_BOX = "relative text-transparent caret-ink [scrollbar-width:none]"

/**
 * The mirror follows the box: it shows the part of the text the box shows, after the text changes (the box may have
 * scrolled to the caret) as after each scroll. `onScroll` goes on the box, `mirror` on `MirroredText`.
 */
export function useMirrorScroll(box: React.RefObject<HTMLTextAreaElement | null>, text: string, marks: readonly TextMark[] | undefined) {
  const mirror = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (mirror.current && box.current) mirror.current.scrollTop = box.current.scrollTop
  }, [box, text, marks])
  const onScroll = React.useCallback((event: React.UIEvent<HTMLTextAreaElement>) => {
    if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop
  }, [])
  return { mirror, onScroll }
}

/**
 * The box (`children`) with the mirror of its text under it. The box sizes the place; the mirror lies under it, as
 * large, and the box (positioned after it) is drawn over.
 */
export function MirroredText({ slots, text, marks, textClassName, mirror, children }: {
  /** The slots of the place, of the mirror and of a marked run, each written whole: a `data-slot` is never put together
      from pieces, so that a build can tell from its text which parts an app has (`bin/css-optimize.mjs`). */
  slots: { body: string; mirror: string; mark: string }
  text: string
  marks: readonly TextMark[]
  /** The classes of the box's text and padding, the same the box has. */
  textClassName: string
  mirror: React.Ref<HTMLDivElement>
  children: React.ReactNode
}) {
  return (
    <div data-slot={slots.body} className="relative flex min-w-0 flex-col">
      <div
        ref={mirror}
        data-slot={slots.mirror}
        aria-hidden="true"
        // The browser's own styles set a text box's alignment, indent, case, word spacing and shadow to the plain
        // ones, so a centred or uppercase place around it does not reach the box's text: the mirror does the same,
        // or its words would sit apart from the box's. Under forced colours the system draws the box's own text in
        // its colour: the mirror gives way to it.
        className={cn("pointer-events-none absolute inset-0 overflow-hidden text-start indent-0 normal-case [word-spacing:normal] text-shadow-none whitespace-pre-wrap wrap-break-word text-ink select-none forced-colors:hidden", textClassName)}
      >
        {runsOf(text, marks).map((run, index) =>
          run.mark === undefined ? (
            <React.Fragment key={index}>{run.text}</React.Fragment>
          ) : (
            // No padding, no border, no other weight: the words stay exactly over the box's own.
            <span key={index} data-slot={slots.mark} {...ownColorAttrs(run.mark.color)} className="rounded-sm bg-accent-soft box-decoration-clone text-accent">
              {run.text}
            </span>
          ),
        )}
        {/* A last line break opens an empty line in the box: the mirror has it too, or it would be a line short. */}
        {text.endsWith("\n") ? "\u200b" : null}
      </div>
      {children}
    </div>
  )
}
