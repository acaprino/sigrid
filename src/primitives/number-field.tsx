// A small quantity between two buttons, − and + (people, glasses of water, copies), on Ark UI's `NumberInput`
// (`@ark-ui/react/number-input`). The number can also be typed. It is one field with one border and one focus ring
// (R4), as wide as the largest number it takes, so nothing moves while the value changes (R14). A press changes the value by a step
// and holding it goes on; the arrows do the same from the number, the one tab stop. The buttons are off at the limits.
// What is typed is checked when the person leaves the field or presses Enter: an empty field takes its last value back
// and a number out of range takes the nearest limit. The app never receives a value outside `min` and `max`.
import * as React from "react"
import { NumberInput } from "@ark-ui/react/number-input"
import { Button } from "./button"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { FIELD_HOVER_DATA, FIELD_SOFT_DATA, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET_DATA, type FieldVariant } from "../lib/field"
import { FOCUS_FIELD_HAS_INPUT } from "../lib/focus"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"
import { useInteractionBridge } from "../internal/interaction"
import { useLocale, useWords } from "../words"

export type NumberFieldProps = {
  /** The quantity. */
  value: number
  /** Called with a number between `min` and `max`, at each step and while a valid number is typed. */
  onValueChange: (value: number) => void
  /** The least it takes. Default `0`. */
  min?: number | undefined
  /** The most it takes. It also sets the width of the number. */
  max: number
  /** What a press or an arrow adds or takes away; ten times as much with Shift. Default `1`. */
  step?: number | undefined
  /** `outline` (default), `soft` or `quiet` (automatic inside `FieldRow`), as on `Input`. */
  variant?: FieldVariant | undefined
  disabled?: boolean | undefined
  required?: boolean | undefined
  /** The name, when no `FormField` or `FieldRow` around it gives one. The buttons take it too. */
  "aria-label"?: string | undefined
  "aria-describedby"?: string | undefined
  "aria-invalid"?: boolean | "true" | "false" | undefined
  /** The id of the number, where the label of a `FormField` points. */
  id?: string | undefined
  className?: string | undefined
}

const decimals = (n: number) => String(n).split(".")[1]?.length ?? 0
/** How long a press waits before it goes on, then the time between two steps. */
const HOLD_MS = 400
const REPEAT_MS = 100

// Inside a `FormField` or `FieldRow` with an error the note says what is wrong, and the border stays as it was.
const SURFACE = {
  outline: cn(FIELD_SURFACE, FIELD_HOVER_DATA, "[[data-slot^=field][data-invalid]_&]:border-input"),
  soft: cn(FIELD_SOFT_DATA, "[[data-slot^=field][data-invalid]_&]:border-transparent"),
  quiet: cn(PICKER_QUIET_DATA, "[[data-slot^=field][data-invalid]_&]:border-transparent"),
}

/** A quantity with − and + at its sides, for a few units at a time. For a wide range use `Slider`, for any number `Input`. */
function NumberField({
  value, onValueChange, min = 0, max, step = 1, variant, disabled = false, required, id, className,
  "aria-label": label, "aria-describedby": describedBy, "aria-invalid": ariaInvalid,
}: NumberFieldProps) {
  const own = React.useId()
  const inputId = id ?? own
  const words = useWords().numberField
  const locale = useLocale()
  const bridge = useInteractionBridge()
  const row = useFieldRow()
  const surface = resolveFieldVariant(variant, row)
  const invalid = ariaInvalid === true || ariaInvalid === "true"

  const digits = Math.max(decimals(step), decimals(min), decimals(value))
  const formatOptions = React.useMemo<Intl.NumberFormatOptions>(() => ({ maximumFractionDigits: digits }), [digits])
  const format = React.useMemo(() => new Intl.NumberFormat(locale ?? "en-US", formatOptions), [locale, formatOptions])
  const clamp = (n: number) => Math.min(max, Math.max(min, n))

  // The text being typed, kept while the value is still the one it was typed for: a value changed by the app wins.
  const [draft, setDraft] = React.useState<{ text: string; value: number } | null>(null)
  const text = draft && draft.value === value ? draft.text : format.format(value)
  const source = React.useRef<"pointer" | "keyboard" | "typing">("pointer")
  const cued = React.useRef(0)

  function change(next: number) {
    if (next === value) return
    onValueChange(next)
    if (source.current === "typing" || !bridge || Date.now() - cued.current <= 45) return
    cued.current = Date.now()
    bridge.emit({ kind: "detent", tone: "detent", source: source.current, label })
  }

  /** One step up or down. `false` when there is nowhere to go, which also ends a hold. */
  function nudge(direction: 1 | -1): boolean {
    const next = clamp(Number((value + direction * step).toFixed(digits)))
    if (disabled || next === value) return false
    source.current = "pointer"
    change(next)
    return true
  }
  const latest = React.useRef(nudge)
  React.useLayoutEffect(() => { latest.current = nudge })

  // The buttons are Sigrid's own and not Ark's triggers. Those act as the finger lands, so a scroll that starts on one
  // changes the value, and stay pressed when a button turns off under the pointer at a limit.
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const held = React.useRef(false)
  const release = () => clearTimeout(timer.current)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const button = (direction: 1 | -1) => {
    const buttonId = `${inputId}-${direction > 0 ? "increase" : "decrease"}`
    const atLimit = direction > 0 ? value >= max : value <= min
    return (
      <Button
        id={buttonId}
        variant="ghost"
        size="icon-sm"
        tabIndex={-1}
        disabled={disabled}
        // At a limit it is off but keeps the focus and the pointer, so a screen reader does not lose its place.
        aria-disabled={atLimit || undefined}
        data-disabled={atLimit ? "" : undefined}
        aria-controls={inputId}
        aria-label={(direction > 0 ? words.increase : words.decrease)(label)}
        // `FormField` and `FieldRow` give their label this id.
        aria-labelledby={label === undefined && id !== undefined ? `${buttonId} ${id}-label` : undefined}
        className="h-full min-w-0 w-(--control-sm) touch-manipulation select-none data-disabled:hover:bg-transparent pointer-coarse:w-11"
        onPointerDown={(event) => {
          held.current = false
          if (event.button !== 0 || !event.isPrimary) return
          const repeat = () => {
            held.current = true
            if (latest.current(direction)) timer.current = setTimeout(repeat, REPEAT_MS)
          }
          release()
          timer.current = setTimeout(repeat, HOLD_MS)
        }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onClick={(event) => {
          // The click that ends a hold is not one more step. A click with no pointer (`detail` 0) always is.
          if (!held.current || event.detail === 0) nudge(direction)
        }}
      >
        <Icon name={direction > 0 ? "plus" : "minus"} />
      </Button>
    )
  }

  return (
    <NumberInput.Root
      data-slot="number-field"
      data-variant={surface !== "outline" ? surface : undefined}
      ids={{ input: inputId }}
      value={text}
      min={min}
      max={max}
      step={step}
      smallStep={step}
      locale={locale ?? "en-US"}
      formatOptions={formatOptions}
      inputMode={min < 0 ? "text" : digits > 0 ? "decimal" : "numeric"}
      disabled={disabled}
      required={required}
      invalid={invalid}
      // `onValueCommit` below does the clamping, for Enter as for leaving the field.
      clampValueOnBlur={false}
      onValueChange={({ value: typed, valueAsNumber: next }) => {
        const valid = next >= min && next <= max
        setDraft({ text: typed, value: valid ? next : value })
        if (valid) change(next)
      }}
      onValueCommit={({ valueAsNumber: next }) => {
        setDraft(null)
        if (!Number.isNaN(next)) change(clamp(next))
      }}
      className={cn(
        "inline-flex h-(--control-md) w-fit shrink-0 items-center pointer-coarse:min-h-11 data-disabled:opacity-50 data-disabled:[&_button]:opacity-100",
        SURFACE[surface],
        FOCUS_FIELD_HAS_INPUT,
        className,
      )}
    >
      {button(-1)}
      <NumberInput.Input
        data-slot="number-field-input"
        aria-label={label}
        aria-describedby={describedBy}
        // Ark says «numberfield» in English: empty, a screen reader uses its own word for the role.
        aria-roledescription=""
        size={Math.max(2, ...[min, max, value].map((n) => format.format(n).length))}
        onKeyDownCapture={() => { source.current = "keyboard" }}
        onInputCapture={() => { source.current = "typing" }}
        className={cn("min-w-8 bg-transparent text-center tabular-nums outline-none disabled:cursor-not-allowed pointer-coarse:-my-px pointer-coarse:h-11 pointer-coarse:min-w-11", FIELD_TEXT)}
      />
      {button(1)}
    </NumberInput.Root>
  )
}

export { NumberField }
