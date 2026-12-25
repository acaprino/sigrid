// A segmented verification code input built on Ark UI's `PinInput` (`@ark-ui/react/pin-input`): fixed monospace cells,
// one-time-code autocomplete, full paste and backspace handling, 44px touch targets, and opt-in horizontal recoil shake
// (`reject` movement) with destructive highlighting and audio/haptic cue when an entered code is rejected.
import * as React from "react"
import { PinInput as PinInputPrimitive } from "@ark-ui/react/pin-input"
import { cn, isEmptyNode } from "../lib/utils"
import { FOCUS_FIELD } from "../lib/focus"
import { useWords } from "../words"
import { useMotionAllowed } from "../internal/motion"
import { useInteractionBridge } from "../internal/interaction"

const RECOIL_MS = 340
const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && "then" in value && typeof (value as { then?: unknown }).then === "function"

export type PinInputProps = {
  /** Number of code cells (clamped to 2–12). Default `6`. */
  length?: number | undefined
  /** Controlled code string (e.g. `"491307"`). */
  value?: string | undefined
  /** Initial code string when uncontrolled. */
  defaultValue?: string | undefined
  /** Called as digits are entered or deleted. */
  onValueChange?: ((value: string) => void) | undefined
  /**
   * Called once every cell is filled. Returning `false` or rejecting a returned promise marks the input invalid, plays
   * the horizontal error recoil (when `shakeOnError` is on), and emits `reject` on the interaction bridge.
   */
  onComplete?: ((value: string) => unknown) | undefined
  /** Allowed character class: `numeric` (default), `alphanumeric`, or `alphabetic`. */
  type?: "numeric" | "alphanumeric" | "alphabetic" | undefined
  /** Enables `autoComplete="one-time-code"` for SMS/email code autofill. Default `true`. */
  otp?: boolean | undefined
  /** Masks entered characters for secret PIN entry. Default `false`. */
  mask?: boolean | undefined
  /** Marks every cell invalid with destructive highlight. */
  invalid?: boolean | undefined
  /** Optional inline error message rendered below the cells and announced (`role="alert"`). */
  error?: React.ReactNode
  /**
   * Optional monotonic key incremented by the caller on repeated failures with the same `error` text so every wrong
   * submission replays the horizontal recoil shake.
   */
  errorKey?: string | number | undefined
  /** Opt-in horizontal shake recoil on validation error (`reject` movement). Default `true`. */
  shakeOnError?: boolean | undefined
  /** Motion override for error recoil. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  /** Placeholder glyph inside empty cells. Default empty. */
  placeholder?: string | undefined
  /** Accessible group label. Absent: the toolkit's word («Verification code»). */
  label?: string | undefined
  disabled?: boolean | undefined
  name?: string | undefined
  id?: string | undefined
  className?: string | undefined
}

function toCells(value: string | undefined, length: number): string[] | undefined {
  if (value === undefined) return undefined
  return Array.from({ length }, (_, index) => value[index] ?? "")
}

/** Segmented OTP / verification code input with paste support and opt-in horizontal shake on error. */
function PinInput({
  length: rawLength = 6,
  value,
  defaultValue,
  onValueChange,
  onComplete,
  type = "numeric",
  otp = true,
  mask = false,
  invalid = false,
  error,
  errorKey,
  shakeOnError = true,
  animated,
  placeholder = "",
  label,
  disabled = false,
  name,
  id,
  className,
}: PinInputProps) {
  const length = Math.min(12, Math.max(2, Math.round(rawLength)))
  const words = useWords().pinInput
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const [rejectedInternally, setRejectedInternally] = React.useState(false)
  const attempt = React.useRef(0)
  const [recoiling, setRecoiling] = React.useState(false)
  const recoilTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = React.useRef(true)
  const ownId = React.useId()
  const errorId = `${id ?? ownId}-error`

  const hasErrorText = !isEmptyNode(error)
  const isInvalid = invalid || hasErrorText || rejectedInternally
  const groupLabel = label ?? words.label

  const triggerShake = React.useCallback(
    (err?: unknown) => {
      bridge?.emit({ kind: "reject", source: "program", tone: "reject", label: groupLabel, error: err })
      if (!shakeOnError) return
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
      setRecoiling(false)
      queueMicrotask(() => {
        if (!mountedRef.current) return
        setRecoiling(true)
        recoilTimer.current = setTimeout(() => {
          recoilTimer.current = null
          if (mountedRef.current) setRecoiling(false)
        }, RECOIL_MS)
      })
    },
    [bridge, groupLabel, shakeOnError],
  )

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
    }
  }, [])

  const prevErrorSig = React.useRef<{ mounted: boolean; invalid: boolean; error: React.ReactNode; errorKey: string | number | undefined }>({
    mounted: false,
    invalid: invalid || hasErrorText,
    error,
    errorKey,
  })
  React.useEffect(() => {
    const prev = prevErrorSig.current
    const externalInvalid = invalid || hasErrorText
    prevErrorSig.current = { mounted: true, invalid: externalInvalid, error, errorKey }
    if (!prev.mounted) return
    if (!externalInvalid) {
      setRecoiling(false)
      return
    }
    if (!prev.invalid || prev.error !== error || prev.errorKey !== errorKey) {
      triggerShake(error)
    }
  }, [invalid, hasErrorText, error, errorKey, triggerShake])

  const cells = React.useMemo(() => Array.from({ length }, (_, index) => index), [length])

  return (
    <div data-slot="pin-input-wrap" className={cn("flex flex-col gap-2", className)}>
      <PinInputPrimitive.Root
        id={id}
        name={name}
        type={type}
        otp={otp}
        mask={mask}
        count={length}
        invalid={isInvalid}
        disabled={disabled}
        placeholder={placeholder}
        value={toCells(value, length)}
        defaultValue={toCells(defaultValue, length)}
        onValueChange={(details) => {
          attempt.current += 1
          if (rejectedInternally) setRejectedInternally(false)
          onValueChange?.(details.valueAsString)
        }}
        onValueComplete={(details) => {
          if (!onComplete) return
          let result: unknown
          try {
            result = onComplete(details.valueAsString)
          } catch (err) {
            setRejectedInternally(true)
            triggerShake(err)
            return
          }
          if (isPromiseLike(result)) {
            // Only the verdict of the code still in the cells counts: an older one arriving late is dropped.
            const mine = ++attempt.current
            const current = () => mountedRef.current && attempt.current === mine
            Promise.resolve(result).then(
              (ok) => {
                if (ok === false && current()) {
                  setRejectedInternally(true)
                  triggerShake()
                }
              },
              (err: unknown) => {
                if (current()) {
                  setRejectedInternally(true)
                  triggerShake(err)
                }
              },
            )
          } else if (result === false) {
            setRejectedInternally(true)
            triggerShake()
          }
        }}
        data-slot="pin-input"
        data-invalid={isInvalid ? "" : undefined}
        data-error-recoil={recoiling ? "" : undefined}
        data-error-motion={recoiling && motionAllowed ? "" : undefined}
        className="flex flex-col gap-2"
      >
        <PinInputPrimitive.Control
          dir="ltr"
          role="group"
          aria-label={groupLabel}
          aria-describedby={hasErrorText ? errorId : undefined}
          data-slot="pin-input-control"
          className="inline-flex items-center gap-2"
        >
          {cells.map((index) => (
            <PinInputPrimitive.Input
              key={index}
              index={index}
              aria-label={words.digit(index + 1, length)}
              data-slot="pin-input-cell"
              className={cn(
                "size-11 rounded-md border border-input bg-raised text-center font-mono text-base font-semibold text-ink tabular-nums placeholder:text-ink-mute/50 hover:border-ink-mute/60 disabled:hover:border-input disabled:cursor-not-allowed disabled:opacity-50",
                isInvalid && "border-destructive bg-destructive-soft text-destructive hover:border-destructive disabled:hover:border-destructive",
                FOCUS_FIELD,
              )}
            />
          ))}
        </PinInputPrimitive.Control>
        <PinInputPrimitive.HiddenInput />
      </PinInputPrimitive.Root>
      {hasErrorText ? (
        <p id={errorId} role="alert" data-slot="pin-input-error" className="m-0 rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export { PinInput }
