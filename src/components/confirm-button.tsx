// A button for what cannot be taken back, confirmed in place: the first press arms it (its word becomes the question,
// in the solid red), a second press does it. It suits a dense panel where a dialog for every row would be too much; a
// loss that needs words to be understood is a `ConfirmDialog`.
// - Armed, it waits `timeout` ms (3000) and then goes back; Escape, or the focus leaving it, takes it back at once.
// - A second press that comes with the first (a double click) is not a confirmation: nothing is done in the 400ms
//   after it is armed.
// - Both words keep their room, so it is as wide armed as at rest: a second press at the same point lands on it, and
//   the controls beside it do not move (R14). An `icon` shown alone (`ActionDisplay` `'icons'`) keeps no room for the
//   question, which appears beside it once armed.
// - The change of its word is said to screen readers (a polite status beside the button, as `CopyButton` does: a
//   status inside a button takes its name away), so the question is heard, not only seen.
import * as React from "react"
import { SwapLabel } from "../internal/swap-label"
import { cn } from "../lib/utils"
import { Button, type ButtonProps } from "../primitives/button"

export type ConfirmButtonProps = Omit<ButtonProps, "onClick" | "asChild"> & {
  /** The action, once confirmed. */
  onConfirm: () => void
  /** What the button says while it is armed («Restart?»). */
  confirmLabel: React.ReactNode
  /** How long it stays armed, in ms. Default 3000. */
  timeout?: number | undefined
}

/** How long after arming a press is still taken as part of the same gesture, in ms. */
const SAME_GESTURE = 400

function ConfirmButton({ onConfirm, confirmLabel, timeout = 3000, variant = "outline", className, children, onBlur, onKeyDown, ...props }: ConfirmButtonProps) {
  const [armed, setArmed] = React.useState(false)
  const since = React.useRef(0)
  React.useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), timeout)
    return () => window.clearTimeout(timer)
  }, [armed, timeout])
  return (
    <>
      <Button
        {...props}
        data-slot="confirm-button"
        data-armed={armed ? "" : undefined}
        variant={armed ? "destructive" : variant}
        // The solid red has no border: the room of the outline's stays, so the button is as wide armed as at rest.
        className={cn(armed && variant === "outline" && "border border-transparent", className)}
        onClick={() => {
          if (!armed) {
            since.current = Date.now()
            setArmed(true)
          } else if (Date.now() - since.current >= SAME_GESTURE) {
            setArmed(false)
            onConfirm()
          }
        }}
        onBlur={(event) => {
          onBlur?.(event)
          setArmed(false)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.key === "Escape" && armed) {
            event.stopPropagation()
            setArmed(false)
          }
        }}
      >
        <SwapLabel slot="confirm-button-label" first={children} second={confirmLabel} showSecond={armed} />
      </Button>
      <span role="status" data-slot="confirm-button-status" className="sr-only">{armed ? confirmLabel : ""}</span>
    </>
  )
}

export { ConfirmButton }
