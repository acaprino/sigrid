// The field a message of a conversation is written in: a text box that grows with what is typed, up to eight lines,
// then scrolls; under it a row with the app's own tools at the start (attach a file, choose a model) and, at the end,
// the one button that sends. While an answer is being written (`busy`) that same button, in the same place, stops it:
// the control never moves (R14). Enter sends and Shift+Enter makes a new line; with a finger Enter makes a new line,
// as a phone's keyboard does, and the button sends. An empty message is not sent, nor a text that is only shown
// (`readOnly`).
// A field with a second way to send (`onSubmitNow`: a note that is applied at once instead of waiting its turn) sends
// that way with Ctrl+Enter, Cmd+Enter on a Mac; the app shows the same action as a quiet button among its `tools`.
// A field where text is written as lines (`enter="newline"`, a capture box that takes one thing a line): Enter makes a
// new line everywhere, with Shift or not, and only Ctrl+Enter (Cmd+Enter) sends; with `onSubmitNow`,
// Ctrl+Shift+Enter (Cmd+Shift+Enter) sends the second way. In both forms a key held down sends once, and a
// composition in progress keeps Enter for itself.
// Marks (`marks`): the pieces of the text the app recognized while it is written (a date, a place, a name), coloured
// under the words. A text box cannot colour part of its text, so the box is made transparent over a mirror of it: the
// same text in the same font, padding, line height and wrapping, which draws each piece on the soft ground of its
// colour with the ink that reads on it, and scrolls with the box. The caret, the selection and every key stay the
// box's own; the mirror is hidden from screen readers and from the pointer. Without marks there is no mirror.
// Form: one field (`lib/field.ts`): the border of a field around the text and its row, and the focus ring on that
// border while the text has the focus. The send button is the solid action: on a chat screen it is the one primary
// (R3); the stop button is `outline`.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { FIELD_HOVER_DATA, FIELD_SURFACE, FIELD_TEXT } from "../lib/field"
import { FOCUS_FIELD_HAS_TEXTAREA } from "../lib/focus"
import { useMergedRef } from "../lib/refs"
import { Icon } from "../icons"
import { useWords } from "../words"
import { COARSE, useMedia } from "../internal/media"
import { ownColorAttrs } from "../internal/own-color"
import { Button } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"

/**
 * A piece of the text the app recognized, coloured under its words (`marks` of `PromptInput`): from `start` to `end`,
 * `end` not included, counted as JavaScript counts a string (UTF-16 units, as `slice` and the caret count them).
 */
export type PromptInputMark = {
  start: number
  end: number
  /**
   * A tint by its name (`blue`, `amber`…, `HUE_NAMES`), a colour of the palette (`COLORS`) or any other `#rrggbb`:
   * drawn as its soft ground with the ink that reads on it. Absent, or not a colour: the accent's soft ground and ink.
   */
  color?: string | undefined
}

export type PromptInputProps = {
  /** The text, when the app keeps it. After a message is sent the field asks for an empty one (`onValueChange("")`). */
  value?: string | undefined
  /** The text at first, for a field that keeps its own. */
  defaultValue?: string | undefined
  onValueChange?: ((value: string) => void) | undefined
  /** A message was sent: its text, without the blanks around it. Never called with an empty one, nor while `busy` or `readOnly`. */
  onSubmit: (text: string) => void
  /**
   * The second way to send, with Ctrl+Enter (Cmd+Enter on a Mac), or Ctrl+Shift+Enter (Cmd+Shift+Enter) when
   * `enter="newline"`: the same text, for an app where a message either waits its turn (`onSubmit`) or is applied at
   * once. Never called with an empty one, nor while `busy` or `readOnly`. Absent: those keys do what Enter does, and
   * with `enter="newline"` they send with `onSubmit`.
   */
  onSubmitNow?: ((text: string) => void) | undefined
  /**
   * What Enter does. `send` (at first): Enter sends and Shift+Enter makes a new line. `newline`, for a field where
   * text is written as lines: Enter makes a new line, with Shift or not and with a finger too, and Ctrl+Enter
   * (Cmd+Enter on a Mac) sends.
   */
  enter?: "send" | "newline" | undefined
  /**
   * The pieces of the text the app recognized, coloured under the words as they are written. A mark that does not fit
   * the text as it is now (out of it, as one left from an older text, empty, or over the one before it) is skipped.
   * Give a list, even an empty one, for as long as the field may have marks: the text box then stays the same element
   * (with the focus and the caret) when the first piece is recognized. Absent: the plain field, with no mirror.
   */
  marks?: readonly PromptInputMark[] | undefined
  /** The name of the button that sends, when it does something more exact than send («Queue for the next step»). Absent: the toolkit's word. */
  sendLabel?: string | undefined
  /** An answer is being written: the button stops it instead of sending, and Enter keeps the text. */
  busy?: boolean | undefined
  /** Stop the answer being written. Absent: while `busy` the button is off. */
  onStop?: (() => void) | undefined
  disabled?: boolean | undefined
  /** The text can be read, selected and copied, but not changed, and it is not sent: the button that sends is off. */
  readOnly?: boolean | undefined
  /** The name of the field for screen readers. Absent: the toolkit's word («Message»). */
  label?: string | undefined
  /** The `id` of what describes the field (a line of help, the keys that send): read after its name. */
  describedBy?: string | undefined
  /** What the field shows while empty («Ask about this project»). */
  placeholder?: string | undefined
  /** The most characters a message may have: the count is shown beside the button («120/2000»). */
  maxLength?: number | undefined
  /** Above the text: what goes with the message (the files attached, as the app's chips). */
  attachments?: React.ReactNode
  /** At the start of the row under the text: the app's tools (`Button variant="ghost" size="icon-sm"`, a `Select`). */
  tools?: React.ReactNode
  autoFocus?: boolean | undefined
  /** Reaches the `<textarea>`. */
  ref?: React.Ref<HTMLTextAreaElement> | undefined
  /** The button answers the press and its hint enters with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

/** A stretch of the text as the mirror draws it: plain, or inside the mark it belongs to. */
type Run = { text: string; mark?: PromptInputMark }

/** The text cut at its marks, in order. A mark that does not fit the text as it is now is left out. */
function runsOf(text: string, marks: readonly PromptInputMark[]): Run[] {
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

/** The field a message is written in, with the button that sends it or stops the answer. */
function PromptInput({ value, defaultValue = "", onValueChange, onSubmit, onSubmitNow, enter = "send", marks, sendLabel, busy = false, onStop, disabled = false, readOnly = false, label, describedBy, placeholder, maxLength, attachments, tools, autoFocus, ref, animated, className }: PromptInputProps) {
  const words = useWords().chat
  const coarse = useMedia(COARSE)
  const field = React.useRef<HTMLTextAreaElement>(null)
  const mirror = React.useRef<HTMLDivElement>(null)
  const merged = useMergedRef(field, ref)
  const [own, setOwn] = React.useState(defaultValue)
  const text = value ?? own
  const set = (next: string) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }
  const ready = text.trim() !== "" && !disabled && !busy && !readOnly
  const send = (now = false) => {
    if (!ready) return
    if (now) onSubmitNow?.(text.trim())
    else onSubmit(text.trim())
    set("")
    // Sent with the button, the focus would stay on a button that is now off (the text is empty): it goes back to
    // the text, where the next message is written, and a phone's keyboard stays open.
    field.current?.focus()
  }
  // The mirror shows the part of the text the box shows: after the text changes (the box may have scrolled to the
  // caret) as after each scroll.
  React.useLayoutEffect(() => {
    if (mirror.current && field.current) mirror.current.scrollTop = field.current.scrollTop
  }, [text, marks])
  const stopping = busy && !disabled
  const name = stopping ? words.stop : (sendLabel ?? words.send)
  const box = (
    <textarea
      ref={merged}
      data-slot="prompt-input-text"
      rows={1}
      value={text}
      aria-label={label ?? words.message}
      aria-describedby={describedBy}
      placeholder={placeholder}
      maxLength={maxLength}
      disabled={disabled}
      readOnly={readOnly}
      autoFocus={autoFocus}
      // Eight lines of 20px and the padding, then it scrolls. Over a mirror the box's own text is transparent and only
      // its caret is drawn, in the ink of the text; it has no scrollbar, which would narrow its lines and not the
      // mirror's (the text still scrolls with the wheel, a finger and the keys).
      className={cn(
        "field-sizing-content max-h-44 w-full resize-none bg-transparent px-(--pad-sm) py-2 outline-hidden disabled:cursor-not-allowed",
        marks === undefined ? "text-ink" : "relative text-transparent caret-ink [scrollbar-width:none]",
        FIELD_TEXT,
      )}
      onChange={(event) => set(event.target.value)}
      onScroll={(event) => {
        if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop
      }}
      onKeyDown={(event) => {
        // A composition in progress owns Enter (it confirms a candidate); Safari says so only with the key code 229.
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
        const held = event.ctrlKey || event.metaKey
        if (enter === "newline") {
          // Enter, with Shift or not, is the text box's own: a new line. Ctrl (Cmd) sends, with Shift the second way
          // when the field has one. A key held down repeats its press: the message is sent once.
          if (!held) return
          event.preventDefault()
          if (!event.repeat) send(event.shiftKey && onSubmitNow !== undefined)
          return
        }
        if (event.shiftKey) return
        // With Ctrl, or Cmd: the second way to send, with a finger's keyboard too (it has no such key by itself).
        if (held && onSubmitNow !== undefined) {
          event.preventDefault()
          if (!event.repeat) send(true)
          return
        }
        if (coarse) return
        event.preventDefault()
        if (!event.repeat) send()
      }}
    />
  )
  return (
    <form
      data-slot="prompt-input"
      data-disabled={disabled ? "" : undefined}
      className={cn(
        FIELD_SURFACE,
        FIELD_HOVER_DATA,
        FOCUS_FIELD_HAS_TEXTAREA,
        // Off, the field fades as one thing: a button inside does not fade again (as in `InputGroup`).
        "flex min-w-0 flex-col data-disabled:opacity-50 data-disabled:[&_button]:opacity-100",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      {isEmptyNode(attachments) ? null : (
        <div data-slot="prompt-input-attachments" className="flex flex-wrap items-center gap-1 px-(--pad-xs) pt-(--pad-xs)">
          {attachments}
        </div>
      )}
      {marks === undefined ? (
        box
      ) : (
        // The box sizes the place; the mirror lies under it, as large, and the box (positioned after it) is drawn over.
        <div data-slot="prompt-input-body" className="relative flex min-w-0 flex-col">
          <div
            ref={mirror}
            data-slot="prompt-input-mirror"
            aria-hidden="true"
            // The browser's own styles set a text box's alignment, indent, case, word spacing and shadow to the plain
            // ones, so a centred or uppercase place around it does not reach the box's text: the mirror does the same,
            // or its words would sit apart from the box's. Under forced colours the system draws the box's own text in
            // its colour: the mirror gives way to it.
            className={cn("pointer-events-none absolute inset-0 overflow-hidden px-(--pad-sm) py-2 text-start indent-0 normal-case [word-spacing:normal] text-shadow-none whitespace-pre-wrap wrap-break-word text-ink select-none forced-colors:hidden", FIELD_TEXT)}
          >
            {runsOf(text, marks).map((run, index) =>
              run.mark === undefined ? (
                <React.Fragment key={index}>{run.text}</React.Fragment>
              ) : (
                // No padding, no border, no other weight: the words stay exactly over the box's own.
                <span key={index} data-slot="prompt-input-mark" {...ownColorAttrs(run.mark.color)} className="rounded-sm bg-accent-soft box-decoration-clone text-accent">
                  {run.text}
                </span>
              ),
            )}
            {/* A last line break opens an empty line in the box: the mirror has it too, or it would be a line short. */}
            {text.endsWith("\n") ? "\u200b" : null}
          </div>
          {box}
        </div>
      )}
      <div data-slot="prompt-input-row" className="flex items-center gap-1 px-(--pad-xs) pb-(--pad-xs)">
        <div data-slot="prompt-input-tools" className="flex min-w-0 flex-1 items-center gap-1">
          {tools}
        </div>
        {maxLength === undefined ? null : (
          <span data-slot="prompt-input-count" aria-hidden="true" className="px-(--pad-xs) text-2xs text-ink-mute tabular-nums">
            {text.length}/{maxLength}
          </span>
        )}
        <Tooltip label={name} side="top" animated={animated}>
          <Button
            data-slot="prompt-input-button"
            data-state={stopping ? "stop" : "send"}
            type={stopping ? "button" : "submit"}
            variant={stopping ? "outline" : "default"}
            size="icon-sm"
            animated={animated}
            aria-label={name}
            disabled={stopping ? onStop === undefined : !ready}
            onClick={stopping ? onStop : undefined}
          >
            <Icon name={stopping ? "stop" : "send"} />
          </Button>
        </Tooltip>
      </div>
    </form>
  )
}

export { PromptInput }
