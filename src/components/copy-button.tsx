// A button that puts a text on the clipboard and says that it did. After the press the copy icon is a check and the
// word is «Copied» for two seconds, then both go back: the answer is where the eye already is, so no notice is needed
// (a toast is for an action that can be taken back). Nothing moves: the icon keeps its box and the word the room of
// the wider of its two texts. A refusal shows an alert icon and an anchored message. Both results are announced.
// Alone it is a quiet icon button with a hint; with `showLabel` it shows its word; in an `InputGroup` it takes the
// size of the group's buttons and is off with the field.
import * as React from "react"
import { Button, type ButtonProps } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"
import { resolveActionDisplay, useActionDisplay } from "../internal/action-display"
import type { ActionDisplay } from "../theme-catalog"
import { useInputGroup } from "./input-group"
import { Icon } from "../icons"
import { useWords } from "../words"
import { SwapLabel } from "../internal/swap-label"
import { useInteractionBridge } from "../internal/interaction"

/** How long the button says «Copied» before it is the copy button again. */
export const COPIED_MS = 2000

export type CopyButtonProps = Omit<ButtonProps, "children" | "onClick" | "asChild" | "loading" | "loadingText" | "value" | "icon"> & {
  /** The text put on the clipboard. */
  value: string
  /** The name of the action («Copy the link»): the accessible name, the hint, and the word with `showLabel`. Absent: the toolkit's word («Copy»). */
  label?: string | undefined
  /** Custom confirmation text while copied. Absent: the toolkit's word («Copied»). */
  copiedLabel?: string | undefined
  /** Explicitly pins the word beside the icon (`true`) or hides it (`false`). Omit to inherit Sigrid's `ActionDisplay` setting. */
  showLabel?: boolean | undefined
  /** Per-button override for icon/label presentation (`'icons'`, `'both'`, or `'labels'`). */
  actionDisplay?: ActionDisplay | undefined
  /**
   * Opt-in tactile success fill: while copied, smoothly transitions the button surface to Sigrid's contrast-verified
   * `--color-success` / `--color-success-foreground` tokens for `duration` ms before reverting cleanly to rest.
   */
  confirmFill?: boolean | undefined
  /** How long the copied confirmation stays visible before reverting, in ms. Default `COPIED_MS` (2000 ms). */
  duration?: number | undefined
  /** Called once the text is on the clipboard. */
  onCopied?: ((value: string) => void) | undefined
  /** Called when the system refused the clipboard. */
  onCopyError?: ((error: unknown) => void) | undefined
}

/** The clipboard of the page; where a page has none (not a secure context), the old command on a field out of sight. */
async function write(text: string, doc: Document): Promise<void> {
  const clipboard = doc.defaultView?.navigator.clipboard ?? navigator.clipboard
  if (clipboard?.writeText) return clipboard.writeText(text)
  const field = doc.createElement("textarea")
  field.value = text
  field.setAttribute("readonly", "")
  field.setAttribute("aria-hidden", "true")
  field.className = "sr-only"
  doc.body.append(field)
  field.select()
  const done = doc.execCommand("copy")
  field.remove()
  if (!done) throw new Error("copy refused")
}

function CopyButton({ value, label, copiedLabel, showLabel, actionDisplay, confirmFill = false, duration = COPIED_MS, onCopied, onCopyError, variant = "ghost", size, disabled, animated, ...props }: CopyButtonProps) {
  const words = useWords()
  const group = useInputGroup()
  const bridge = useInteractionBridge()
  const inheritedDisplay = useActionDisplay()
  const resolvedDisplay = actionDisplay !== undefined
    ? actionDisplay
    : showLabel !== undefined
      ? (showLabel ? "both" : "icons")
      : resolveActionDisplay(undefined, inheritedDisplay)
  const showWord = resolvedDisplay !== "icons"
  const showIcon = resolvedDisplay !== "labels"
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle")
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // A confirmation belongs to one clipboard write of one version, even if writes resolve out of order.
  const latest = React.useRef<symbol | null>(null)
  React.useLayoutEffect(() => {
    setState("idle")
    return () => {
      latest.current = null
      clearTimeout(timer.current)
    }
  }, [value])
  const name = label ?? words.copy.copy
  const doneWord = copiedLabel ?? words.copy.copied
  const copied = state === "copied"
  const failed = state === "failed"
  const icon = copied ? "check" : failed ? "alert" : "copy"

  const copy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const attempt = Symbol()
    latest.current = attempt
    clearTimeout(timer.current)
    const source = event.detail === 0 ? "keyboard" : "pointer"
    try {
      await write(value, event.currentTarget.ownerDocument)
      if (attempt !== latest.current) return
      setState("copied")
      bridge?.emit({ kind: "commit", source, tone: "commit", label: name })
      onCopied?.(value)
    } catch (error) {
      if (attempt !== latest.current) return
      setState("failed")
      bridge?.emit({ kind: "reject", source, tone: "reject", label: name, error })
      onCopyError?.(error)
    }
    timer.current = setTimeout(() => setState("idle"), duration)
  }

  const button = (
    <Button
      data-slot="copy-button"
      data-state={state}
      data-action-display={resolvedDisplay}
      data-confirm-fill={confirmFill ? "" : undefined}
      variant={variant}
      size={size ?? (showWord ? (group ? "xs" : "sm") : group ? "icon-xs" : "icon-sm")}
      disabled={disabled || group?.disabled === true}
      animated={animated}
      aria-label={name}
      {...props}
      onClick={copy}
    >
      {showIcon ? (
        <span key={icon} data-slot="copy-button-icon" data-copied={copied ? "" : undefined} className="inline-flex items-center justify-center">
          <Icon name={icon} />
        </span>
      ) : null}
      {/* The two words in one cell, each from the start (beside the icon): the width never changes. */}
      {showWord ? <SwapLabel slot="copy-button-label" first={name} second={doneWord} showSecond={copied} align="start" /> : null}
    </Button>
  )
  return (
    <>
      <Tooltip label={showWord ? "" : copied ? doneWord : name} feedback={failed ? words.copy.failed : undefined} animated={animated}>
        {button}
      </Tooltip>
      {/* Beside the button, not in it: a status inside a named button is not read everywhere. */}
      <span role="status" data-slot="copy-button-status" className="sr-only">
        {copied ? doneWord : failed ? words.copy.failed : ""}
      </span>
    </>
  )
}

export { CopyButton }
