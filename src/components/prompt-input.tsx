// The field a message of a conversation is written in: a text box that grows with what is typed, up to eight lines,
// then scrolls; under it a row with the app's own tools at the start (attach a file, choose a model) and, at the end,
// the one button that sends. A line parts the row from the text only when the app has tools in it. While an answer is being written (`busy`) that same button, in the same place, stops it:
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
// box's own; the mirror is hidden from screen readers and from the pointer. Without marks there is no mirror. The
// mirror is `LinesComposer`'s too (`internal/text-mirror.tsx`).
// Form: one field (`lib/field.ts`): the border of a field around the text and its row (or, with `variant="soft"` or
// `FieldDefaults`, a light fill with no border), and the focus ring on that border while the text has the focus. The send button is the solid action: on a chat screen it is the one primary
// (R3); the stop button is `outline`.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { FIELD_HOVER_DATA, FIELD_SOFT_DATA, FIELD_SURFACE, FIELD_TEXT, type FieldVariant } from "../lib/field"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"
import { FOCUS_FIELD_HAS_TEXTAREA } from "../lib/focus"
import { useMergedRef } from "../lib/refs"
import { Icon } from "../icons"
import { useWords } from "../words"
import { COARSE, useMedia } from "../internal/media"
import { MIRRORED_BOX, MirroredText, useMirrorScroll, type TextMark } from "../internal/text-mirror"
import { Button } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"

export type { TextMark }

/**
 * A piece of the text the app recognized, coloured under its words (`marks` of `PromptInput`): the same as a
 * `LinesComposer`'s (`TextMark`): `start` and `end` (not included) in UTF-16 units, and a `color`.
 */
export type PromptInputMark = TextMark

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
  marks?: readonly TextMark[] | undefined
  /** The name of the button that sends, when it does something more exact than send («Queue for the next step»). Absent: the toolkit's word. */
  sendLabel?: string | undefined
  /** An answer is being written: the button stops it instead of sending, and Enter keeps the text unless `onQueue` or `onSteer` is supplied. */
  busy?: boolean | undefined
  /** Stop the answer being written. Absent: while `busy` the button is off. */
  onStop?: (() => void) | undefined
  /**
   * Queue a message while `busy`: Enter (or «Queue») sends the typed message to wait for the next turn while `Stop`
   * stays in its place at the end of the row (R14).
   */
  onQueue?: ((text: string) => void) | undefined
  /**
   * Steer the running answer at once while `busy`: Ctrl+Enter (Cmd+Enter on a Mac) or «Now» sends the typed message to
   * redirect the active turn immediately while `Stop` stays in its place (R14).
   */
  onSteer?: ((text: string) => void) | undefined
  disabled?: boolean | undefined
  /** The text can be read, selected and copied, but not changed, and it is not sent: the button that sends is off. */
  readOnly?: boolean | undefined
  /** The name of the field for screen readers. Absent: the toolkit's word («Message»). */
  label?: string | undefined
  /** The `id` of what describes the field (a line of help, the keys that send): read after its name. */
  describedBy?: string | undefined
  /** What the field shows while empty («Ask about this project»). */
  placeholder?: string | undefined
  /** The most characters a message may have. The count is shown beside the button over the last fifth of them («1650/2000»). */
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
  /**
   * The weight of the field: `outline` (its border, the default) or `soft` (a light fill with no border, which lifts to
   * the raised surface while the text has the focus). Absent: what `FieldDefaults` says around it, as every other field.
   * A prompt is never `quiet`: with nothing around it the place to write would not be seen, so `quiet` is drawn `soft`.
   */
  variant?: FieldVariant | undefined
  className?: string | undefined
}

/** The part of `maxLength` written before the count is shown: far from the limit it says nothing the person needs. */
const COUNT_FROM = 0.8

/** The box's text and its padding, the same on the mirror under it. */
const TEXT = cn("px-3 pt-3 pb-2", FIELD_TEXT)
const MIRROR_SLOTS = { body: "prompt-input-body", mirror: "prompt-input-mirror", mark: "prompt-input-mark" }

/** The field a message is written in, with the button that sends it or stops the answer. */
function PromptInput({ value, defaultValue = "", onValueChange, onSubmit, onSubmitNow, enter = "send", marks, sendLabel, busy = false, onStop, onQueue, onSteer, disabled = false, readOnly = false, label, describedBy, placeholder, maxLength, attachments, tools, autoFocus, ref, animated, variant, className }: PromptInputProps) {
  const soft = resolveFieldVariant(variant, useFieldRow()) !== "outline"
  const allWords = useWords()
  const words = allWords.chat
  const coarse = useMedia(COARSE)
  const field = React.useRef<HTMLTextAreaElement>(null)
  const merged = useMergedRef(field, ref)
  const [own, setOwn] = React.useState(defaultValue)
  const text = value ?? own
  const set = (next: string) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
  }
  const hasText = text.trim() !== "" && !disabled && !readOnly
  const ready = hasText && !busy
  const canSteerWhileBusy = busy && !disabled && !readOnly && (onQueue !== undefined || onSteer !== undefined)
  const send = (now = false) => {
    if (!ready) return
    if (now) onSubmitNow?.(text.trim())
    else onSubmit(text.trim())
    set("")
    // Sent with the button, the focus would stay on a button that is now off (the text is empty): it goes back to
    // the text, where the next message is written, and a phone's keyboard stays open.
    field.current?.focus()
  }
  const sendWhileBusy = (now: boolean) => {
    if (!hasText || !canSteerWhileBusy) return
    const target = now ? (onSteer ?? onQueue) : (onQueue ?? onSteer)
    if (!target) return
    target(text.trim())
    set("")
    field.current?.focus()
  }
  const { mirror, onScroll } = useMirrorScroll(field, text, marks)
  const stopping = busy && !disabled
  const name = stopping ? words.stop : (sendLabel ?? words.send)
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/i.test(navigator.platform)
  const modKey = mac ? allWords.keys.cmd : allWords.keys.ctrl
  const steerKeys = enter === "newline" ? `${modKey}+${allWords.keys.shift}+${allWords.keys.enter}` : `${modKey}+${allWords.keys.enter}`
  const queueKeys = enter === "newline" ? `${modKey}+${allWords.keys.enter}` : coarse ? undefined : allWords.keys.enter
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
      // its caret is drawn (`MIRRORED_BOX`).
      className={cn(
        "field-sizing-content max-h-44 w-full resize-none bg-transparent outline-hidden disabled:cursor-not-allowed",
        marks === undefined ? "text-ink" : MIRRORED_BOX,
        TEXT,
      )}
      onChange={(event) => set(event.target.value)}
      onScroll={onScroll}
      onKeyDown={(event) => {
        // A composition in progress owns Enter (it confirms a candidate); Safari says so only with the key code 229.
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
        const held = event.ctrlKey || event.metaKey
        if (enter === "newline") {
          // Enter, with Shift or not, is the text box's own: a new line. Ctrl (Cmd) sends, with Shift the second way
          // when the field has one. A key held down repeats its press: the message is sent once.
          if (!held) return
          event.preventDefault()
          if (!event.repeat) {
            if (canSteerWhileBusy) sendWhileBusy(event.shiftKey && onSteer !== undefined)
            else send(event.shiftKey && onSubmitNow !== undefined)
          }
          return
        }
        if (event.shiftKey) return
        if (canSteerWhileBusy) {
          if (held && onSteer !== undefined) {
            event.preventDefault()
            if (!event.repeat) sendWhileBusy(true)
            return
          }
          if (coarse) return
          event.preventDefault()
          if (!event.repeat) sendWhileBusy(false)
          return
        }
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
        soft ? cn(FIELD_SOFT_DATA, "text-ink") : cn(FIELD_SURFACE, FIELD_HOVER_DATA),
        FOCUS_FIELD_HAS_TEXTAREA,
        // Off, the field fades as one thing: a button inside does not fade again (as in `InputGroup`).
        "flex min-w-0 flex-col rounded-lg data-disabled:opacity-50 data-disabled:[&_button]:opacity-100",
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
        <MirroredText slots={MIRROR_SLOTS} text={text} marks={marks} textClassName={TEXT} mirror={mirror}>
          {box}
        </MirroredText>
      )}
      <div data-slot="prompt-input-row" className={cn("flex flex-wrap items-center gap-2 px-3 pb-2", !isEmptyNode(tools) && "border-t border-line/60 pt-2")}>
        <div data-slot="prompt-input-tools" className={cn("flex min-w-0 flex-1 items-center gap-1", !isEmptyNode(tools) && "min-w-20")}>
          {tools}
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {/* Before the buttons: it comes and goes while the person writes, and none of them moves (R14). */}
          {maxLength === undefined || text.length < maxLength * COUNT_FROM ? null : (
            <span data-slot="prompt-input-count" aria-hidden="true" className="px-(--pad-xs) text-2xs text-ink-mute tabular-nums">
              {text.length}/{maxLength}
            </span>
          )}
          {canSteerWhileBusy && onSteer ? (
            <Tooltip label={`${allWords.steering.now} (${steerKeys})`} side="top" animated={animated}>
              <Button
                data-slot="prompt-input-steer"
                type="button"
                variant="ghost"
                size="xs"
                animated={animated}
                aria-keyshortcuts={enter === "newline" ? "Control+Shift+Enter Meta+Shift+Enter" : "Control+Enter Meta+Enter"}
                disabled={!hasText}
                onClick={() => sendWhileBusy(true)}
              >
                <Icon name="now" />
                {allWords.steering.now}
              </Button>
            </Tooltip>
          ) : null}
          {canSteerWhileBusy && onQueue ? (
            <Tooltip label={queueKeys ? `${words.queue} (${queueKeys})` : words.queue} side="top" animated={animated}>
              <Button
                data-slot="prompt-input-queue"
                type="button"
                variant="ghost"
                size="xs"
                animated={animated}
                aria-keyshortcuts={enter === "newline" ? "Control+Enter Meta+Enter" : coarse ? undefined : "Enter"}
                disabled={!hasText}
                onClick={() => sendWhileBusy(false)}
              >
                <Icon name="waiting" />
                {words.queue}
              </Button>
            </Tooltip>
          ) : null}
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
      </div>
    </form>
  )
}

export { PromptInput }
