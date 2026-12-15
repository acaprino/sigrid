// A large field where many things are written, one a line, and then kept together with one command: an app's main
// capture box («put everything here, one thing a line»). It is not a chat field (`PromptInput`): what is written is
// not a message sent and gone, but lines the person looks over before they decide what is done with them.
// The text is at the reading size of the body (16px on a 24px line, `body-lg`), with room around it (the large pads);
// the field is a few lines tall even when empty (`minRows`), grows with its text up to `maxRows`, or about half of
// what the person sees (`--scroll-bounded`), and then scrolls.
// Enter makes a new line, with Shift or not, and with a finger too. Ctrl+Enter (Cmd+Enter on a Mac) runs the primary
// command and Ctrl+Shift+Enter (Cmd+Shift+Enter) the secondary one, when there is one: without it those keys run
// nothing, never the primary in its stead (a person who asked for the second thing does not get the first). A
// composition in progress keeps Enter for itself, and a key held down runs a command once. A key presses the
// command's own button, so the keys and a press do one thing: one run at a time while an app's command is under way
// (the button waits in its place), and a command that throws or is refused is said on its button.
// Under the text, a row that never moves (R14): the secondary command at the start, a quiet button, then the app's
// tools, and at the end the primary command, the one solid button (R3). Each says its name and its keys (the keys are
// hidden on a phone, which has none, and when the field itself is narrow under 448px: there the buttons are what runs
// a command, 44px under a finger, and the row wraps if needed so nothing leaves the border). While the text
// is empty, or only shown (`readOnly`), the commands are off and stay where they are.
// The field never empties itself: the app holds the text (`value`) and empties it when its command has done what it
// does, or keeps it (a command that failed). After a press the focus goes back to the text, where the next lines are
// written, and a phone's keyboard stays open.
// Marks (`marks`): the pieces of the text the app recognized while it is written (a date, a place, a name), coloured
// under the words by a mirror of the text, the same as `PromptInput`'s (`internal/text-mirror.tsx`).
// Form: one field (`lib/field.ts`): the border of a field around the text and its row, and the focus ring on that
// border while the text has the focus.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { FIELD_HOVER_DATA, FIELD_SURFACE } from "../lib/field"
import { FOCUS_FIELD_HAS_TEXTAREA } from "../lib/focus"
import { useMergedRef } from "../lib/refs"
import { Icon, type IconName } from "../icons"
import { useWords } from "../words"
import { MIRRORED_BOX, MirroredText, useMirrorScroll, type TextMark } from "../internal/text-mirror"
import { Button } from "../primitives/button"
import { Kbd } from "../primitives/kbd"
import { formatKeys } from "./commands"

/** What is done with the lines written: one command of a `LinesComposer`, on its button and its keys. */
export type LinesComposerCommand = {
  /** Its name, on its button, in the app's words: what it does («Keep as is», «Sort»). */
  label: string
  /**
   * Runs with the text, without the blanks around it; never with an empty one, nor while the field is off or only
   * shown. It may return a promise: the button waits in its place until it settles, and a rejection, as a throw, is
   * said on the button. The field does not empty itself: the app empties `value` when the command has done its work.
   */
  run: (text: string) => unknown
  /** An icon before the name, by one of Sigrid's names, when it tells what the command does. */
  icon?: IconName | undefined
}

export type LinesComposerProps = {
  /** The text. The app holds it, and empties it (`onValueChange` is never called to empty it). */
  value: string
  onValueChange: (value: string) => void
  /** The command of Ctrl+Enter (Cmd+Enter on a Mac): the solid button at the end of the row. */
  primary: LinesComposerCommand
  /** The command of Ctrl+Shift+Enter (Cmd+Shift+Enter): a quiet button at the start of the row. Absent: those keys run nothing. */
  secondary?: LinesComposerCommand | undefined
  /** In the row, after the secondary command: the app's own tools (`Button variant="ghost" size="icon"`, a `Select`). */
  tools?: React.ReactNode
  /**
   * The pieces of the text the app recognized, coloured under the words as they are written. A mark that does not fit
   * the text as it is now (out of it, as one left from an older text, empty, or over the one before it) is skipped.
   * Give a list, even an empty one, for as long as the field may have marks: the text box then stays the same element
   * (with the focus and the caret) when the first piece is recognized. Absent: no mirror.
   */
  marks?: readonly TextMark[] | undefined
  /** The lines the field is tall at least, empty or not (a whole number, 1 or more). Absent: 3. */
  minRows?: number | undefined
  /** The most lines it grows to before it scrolls (a whole number, at least `minRows`). Absent: about half of what the person sees. */
  maxRows?: number | undefined
  /** What the field shows while empty. Absent: the toolkit's words («One thing a line»). */
  placeholder?: string | undefined
  /** The name of the field for screen readers. Absent: the toolkit's words («Lines»). */
  label?: string | undefined
  /** The `id` of what describes the field (a line of help, the keys that run the commands): read after its name. */
  describedBy?: string | undefined
  disabled?: boolean | undefined
  /** The text can be read, selected and copied, but not changed, and no command runs: the buttons are off, in their place. */
  readOnly?: boolean | undefined
  autoFocus?: boolean | undefined
  /** Reaches the `<textarea>`. */
  ref?: React.Ref<HTMLTextAreaElement> | undefined
  /** The buttons answer the press with a movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

/** The box's text and its padding, the same on the mirror under it: the body's large size, the large pads at the sides. */
const TEXT = "px-(--pad-md) py-(--pad-sm) text-base placeholder:text-muted-foreground"
const MIRROR_SLOTS = { body: 'lines-composer-body', mirror: 'lines-composer-mirror', mark: 'lines-composer-mark' }

/** The field where many things are written as lines, with the commands that keep them under it. */
function LinesComposer({ value, onValueChange, primary, secondary, tools, marks, minRows = 3, maxRows, placeholder, label, describedBy, disabled = false, readOnly = false, autoFocus, ref, animated, className }: LinesComposerProps) {
  const words = useWords()
  const field = React.useRef<HTMLTextAreaElement>(null)
  const merged = useMergedRef(field, ref)
  const first = React.useRef<HTMLButtonElement>(null)
  const second = React.useRef<HTMLButtonElement>(null)
  const { mirror, onScroll } = useMirrorScroll(field, value, marks)
  const ready = value.trim() !== "" && !disabled && !readOnly
  // As many lines of the text's own height (`lh`) and the padding above and below; the most is never under the least.
  const least = Number.isFinite(minRows) ? Math.max(1, Math.floor(minRows)) : 3
  const most = maxRows === undefined || !Number.isFinite(maxRows) ? undefined : Math.max(least, Math.floor(maxRows))
  const run = (command: LinesComposerCommand) => {
    const result = command.run(value.trim())
    // Pressed with the pointer, the focus would stay on the button: it goes back to the text.
    field.current?.focus()
    return result
  }
  const button = (command: LinesComposerCommand, which: "primary" | "secondary") => {
    const keys = which === "primary" ? "Ctrl+Enter" : "Ctrl+Shift+Enter"
    // The button keeps its own slot (`button`): the key hint inside takes the colour of the button's text by it.
    return (
      <Button
        ref={which === "primary" ? first : second}
        variant={which === "primary" ? "default" : "ghost"}
        animated={animated}
        disabled={!ready}
        // The keys are said once, as the button's own (Ctrl on Windows and Linux, Cmd on a Mac: both are taken).
        aria-keyshortcuts={which === "primary" ? "Control+Enter Meta+Enter" : "Control+Shift+Enter Meta+Shift+Enter"}
        className={which === "primary" ? "ms-auto" : undefined}
        onAction={() => run(command)}
      >
        {command.icon === undefined ? null : <Icon name={command.icon} />}
        {command.label}
        <Kbd aria-hidden="true" className="@max-md/composer:hidden">{formatKeys(keys, undefined, words.keys)}</Kbd>
      </Button>
    )
  }
  const box = (
    <textarea
      ref={merged}
      data-slot="lines-composer-text"
      rows={least}
      value={value}
      aria-label={label ?? words.lines.field}
      aria-describedby={describedBy}
      placeholder={placeholder ?? words.lines.placeholder}
      disabled={disabled}
      readOnly={readOnly}
      autoFocus={autoFocus}
      style={{
        minHeight: `calc(${least}lh + 2 * var(--pad-sm))`,
        ...(most === undefined ? {} : { maxHeight: `calc(${most}lh + 2 * var(--pad-sm))` }),
      }}
      className={cn(
        "field-sizing-content w-full resize-none bg-transparent outline-hidden disabled:cursor-not-allowed",
        most === undefined && "max-h-(--scroll-bounded)",
        marks === undefined ? "text-ink" : MIRRORED_BOX,
        TEXT,
      )}
      onChange={(event) => onValueChange(event.target.value)}
      onScroll={onScroll}
      onKeyDown={(event) => {
        // A composition in progress owns Enter (it confirms a candidate); Safari says so only with the key code 229.
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
        // Enter, with Shift or not, is the text box's own: a new line.
        if (!event.ctrlKey && !event.metaKey) return
        event.preventDefault()
        // A key held down repeats its press: the command runs once.
        if (event.repeat || !ready) return
        const target = event.shiftKey ? second : first
        target.current?.click()
      }}
    />
  )
  return (
    <div
      data-slot="lines-composer"
      data-disabled={disabled ? "" : undefined}
      className={cn(
        FIELD_SURFACE,
        FIELD_HOVER_DATA,
        FOCUS_FIELD_HAS_TEXTAREA,
        // Off, the field fades as one thing: a button inside does not fade again (as in `PromptInput`).
        // Measures its own width (`@container/composer`) so key hints give way when placed in a narrow pane or card.
        "@container/composer flex w-full min-w-0 flex-col data-disabled:opacity-50 data-disabled:[&_button]:opacity-100",
        className,
      )}
    >
      {marks === undefined ? (
        box
      ) : (
        <MirroredText slots={MIRROR_SLOTS} text={value} marks={marks} textClassName={TEXT} mirror={mirror}>
          {box}
        </MirroredText>
      )}
      <div data-slot="lines-composer-row" className="flex flex-wrap items-center gap-2 px-(--pad-sm) pb-(--pad-sm)">
        {secondary === undefined ? null : button(secondary, "secondary")}
        {isEmptyNode(tools) ? null : (
          <div data-slot="lines-composer-tools" className="flex min-w-0 flex-wrap items-center gap-1">
            {tools}
          </div>
        )}
        {button(primary, "primary")}
      </div>
    </div>
  )
}

export { LinesComposer }
