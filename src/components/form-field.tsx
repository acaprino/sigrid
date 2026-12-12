// Park UI (MIT) field 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/field.ts)
// From Park's `field` recipe comes the form: a column with an 8px gap (Park's 6px, here a step of the scale of space), the label in 14px medium ink, and the mark of a
// required field after the label. Ours (the owner's design of 2026-11-22): the helper text is 12px muted, and the error
// is a box on the soft destructive fill with the text in the destructive red, while the control keeps its border;
// the required mark is the ink, not the accent (R2), and hidden from screen readers (the control says `required`).
// The wiring is the toolkit's own, so any of its controls can sit inside (`Input`, `Textarea`, `Select`, `DateField`,
// `ChipsInput`, `Switch`): the one child receives the `id` the label points to, `aria-describedby` with the helper or
// the error, and `aria-invalid` when there is an error. The error is announced when it appears (`role="alert"`).
// The headless `Field` of Base UI stays exported for an app that lays a field out by hand.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import type { FieldVariant } from "../lib/field"
import { FieldRowContext, useFieldRow, type FieldContextValue } from "../internal/field-group"
import { useInteractionBridge } from "../internal/interaction"
import { useMotionAllowed } from "../internal/motion"

const RECOIL_MS = 220

type Wired = {
  id?: string | undefined
  "aria-describedby"?: string | undefined
  "aria-invalid"?: boolean | "true" | "false" | undefined
  required?: boolean | undefined
}

export type FormFieldProps = {
  /** The visible label. */
  label: React.ReactNode
  /** A sentence under the control: what to write, a limit. */
  help?: React.ReactNode
  /** What is wrong, in words. With it the control is invalid and the sentence takes the helper's place. */
  error?: React.ReactNode
  /** Optional monotonic key incremented on consecutive failed submissions to replay the error recoil shake. */
  errorKey?: string | number | undefined
  required?: boolean | undefined
  /** The id of the control, when the caller needs to choose it. */
  id?: string | undefined
  /** Enables or disables error recoil motion over `MotionProvider`. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  /** Default visual variant passed down to the field's control (`outline`, `soft`, or `quiet`). Absent: inherits `FieldDefaults`. */
  variant?: FieldVariant | undefined
  className?: string | undefined
  /** The one control of the field. */
  children: React.ReactElement<Wired>
}

const shown = (text: React.ReactNode) => !isEmptyNode(text)

/**
 * For a control that finds by itself something wrong in what it holds (`ChipsInput`: a chip that is not valid): inside
 * a `FormField` it says it here, in words, and the field shows it in its error box, announced, in place of the helper,
 * when the caller gave no `error` of its own (`null` when there is nothing to say). Outside a `FormField` there is no
 * such place (`null`): the control shows the words itself.
 */
export const FieldErrorContext = React.createContext<((error: React.ReactNode) => void) | null>(null)

function FormField({ label, help, error: given, errorKey, required, id, animated, variant, className, children }: FormFieldProps) {
  // What the control found wrong by itself, said when the caller has nothing to say.
  const [found, setFound] = React.useState<React.ReactNode>(null)
  const error = shown(given) ? given : found
  const parent = useFieldRow()
  const fieldContext = React.useMemo<FieldContextValue | null>(
    () => (variant !== undefined ? { ...parent, variant } : parent),
    [parent, variant],
  )
  const own = React.useId()
  const controlId = id ?? children.props.id ?? own
  const hasError = shown(error)
  const hasHelp = !hasError && shown(help)
  const labelId = `${controlId}-label`
  const noteId = `${controlId}-note`
  const described = [children.props["aria-describedby"], hasError || hasHelp ? noteId : undefined].filter(Boolean).join(" ")
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const [recoiling, setRecoiling] = React.useState(false)
  const prevError = React.useRef<{ mounted: boolean; has: boolean; value: React.ReactNode; key: string | number | undefined }>({ mounted: false, has: hasError, value: error, key: errorKey })
  const recoilTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = React.useRef(true)

  // An error the control reports while the field mounts (a chip already not valid) is shown at once, without the recoil
  // of an error that follows a gesture: the field counts as settled from the frame after its first paint.
  const settled = React.useRef(false)
  React.useEffect(() => {
    mountedRef.current = true
    const frame = requestAnimationFrame(() => {
      settled.current = true
    })
    return () => {
      mountedRef.current = false
      cancelAnimationFrame(frame)
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
    }
  }, [])

  React.useEffect(() => {
    const prev = prevError.current
    prevError.current = { mounted: true, has: hasError, value: error, key: errorKey }
    if (!prev.mounted || (!settled.current && prev.key === errorKey)) return
    if (!hasError) {
      if (recoilTimer.current !== null) {
        clearTimeout(recoilTimer.current)
        recoilTimer.current = null
      }
      setRecoiling(false)
      return
    }
    if (!prev.has || prev.value !== error || prev.key !== errorKey) {
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
      setRecoiling(false)
      bridge?.emit({
        kind: "reject",
        source: "program",
        tone: "reject",
        ...(typeof label === "string" ? { label } : {}),
        error,
      })
      queueMicrotask(() => {
        if (!mountedRef.current) return
        setRecoiling(true)
        recoilTimer.current = setTimeout(() => {
          recoilTimer.current = null
          if (mountedRef.current) setRecoiling(false)
        }, RECOIL_MS)
      })
    }
  }, [hasError, error, errorKey, bridge, label])

  return (
    <div
      data-slot="field"
      data-invalid={hasError || undefined}
      data-error-recoil={recoiling ? "" : undefined}
      data-error-motion={recoiling && motionAllowed ? "" : undefined}
      // The note announces the error. Keep the outline border and the quiet/soft variants' transparent border.
      className={cn(
        "flex flex-col gap-2 [&[data-invalid]_[aria-invalid=true]]:border-input",
        "[&[data-invalid]_[data-variant=quiet][aria-invalid=true]]:border-transparent [&[data-invalid]_[data-variant=quiet]_[aria-invalid=true]]:border-transparent",
        "[&[data-invalid]_[data-variant=soft][aria-invalid=true]]:border-transparent [&[data-invalid]_[data-variant=soft]_[aria-invalid=true]]:border-transparent",
        className,
      )}
    >
      <label id={labelId} data-slot="field-label" htmlFor={controlId} className="flex items-center gap-0.5 text-start text-sm font-medium text-ink select-none">
        {label}
        {required ? <span aria-hidden="true">*</span> : null}
      </label>
      <FieldErrorContext.Provider value={setFound}>
        {variant !== undefined ? (
          <FieldRowContext.Provider value={fieldContext}>
            {React.cloneElement(children, {
              id: controlId,
              ...(described ? { "aria-describedby": described } : {}),
              ...(hasError ? { "aria-invalid": true } : {}),
              ...(required ? { required: true } : {}),
            })}
          </FieldRowContext.Provider>
        ) : (
          React.cloneElement(children, {
            id: controlId,
            ...(described ? { "aria-describedby": described } : {}),
            ...(hasError ? { "aria-invalid": true } : {}),
            ...(required ? { required: true } : {}),
          })
        )}
      </FieldErrorContext.Provider>
      {hasError ? (
        <p data-slot="field-error" id={noteId} role="alert" className="rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : hasHelp ? (
        <p data-slot="field-help" id={noteId} className="text-xs text-muted-foreground">
          {help}
        </p>
      ) : null}
    </div>
  )
}

export { FormField }
