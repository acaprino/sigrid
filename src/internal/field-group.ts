// Shared field context passed from `FieldDefaults`, `FormField`, `FieldGroup`, and `FieldRow` (components) down to
// primitives (`Input`, `Textarea`, `Select`) and compound fields (`Combobox`, `SearchableSelect`, `DateField`,
// `ChipsInput`, `InputGroup`) without violating layer boundaries (`src/internal` stays below `primitives` and
// `components`, `test/layers.test.ts`).
import * as React from 'react'
import type { FieldVariant } from '../lib/field'

export type FieldContextValue = {
  /** Default visual variant inherited by nested fields and pickers unless overridden on the control itself. */
  variant?: FieldVariant | undefined
  /** True inside a `FieldRow`: controls align for grouped rows and default to `quiet` unless `variant` specifies another. */
  inRow?: boolean | undefined
  /** True when the enclosing `FieldGroup` is `variant="quiet"` (flush hairline rows without an outer raised card). */
  quietGroup?: boolean | undefined
  /** `inline` aligns pickers cleanly to the end of the row; `stack` keeps full-width start alignment below the label; `fill` keeps it beside the label. */
  layout?: 'inline' | 'stack' | 'fill' | undefined
  /** True when `FieldRow` already displays a leading icon, letting controls such as `DateField` suppress their inner icon. */
  hasIcon?: boolean | undefined
  /**
   * True when an inline `FieldRow` has an `end` accessory: it takes the place of the control's trailing chevron, so
   * that every row of a group ends on one column of marks (a picker drops its chevron).
   */
  hasEnd?: boolean | undefined
}

export const FieldRowContext = React.createContext<FieldContextValue | null>(null)

/** A collapsed group keeps its controls mounted. An invalid control must be visible to be corrected. */
export const FieldProblemContext = React.createContext<(() => () => void) | null>(null)

export function useFieldProblem(invalid: boolean) {
  const report = React.useContext(FieldProblemContext)
  React.useLayoutEffect(() => {
    if (invalid && report) return report()
  }, [invalid, report])
}

/** Reads the enclosing field defaults / `FieldRow` context, or `null` outside one. */
export function useFieldRow(): FieldContextValue | null {
  return React.useContext(FieldRowContext)
}

/** Ark gives the id of a group of choices or slider to its parts under these names, never to an element as it is. */
const GROUP_IDS = ['toggle-group', 'radio-group', 'slider']

/**
 * What the visible label of a field points at: its control, or nothing for a group of choices (`ToggleGroup`,
 * `RadioGroup`), which its `aria-label` names and no `for` can reach. A control that is not there yet keeps its label.
 */
export function useLabelTarget(controlId: string): { ref: React.RefObject<HTMLLabelElement | null>; htmlFor: string | undefined } {
  const ref = React.useRef<HTMLLabelElement>(null)
  const [group, setGroup] = React.useState(false)
  React.useLayoutEffect(() => {
    const doc = ref.current?.ownerDocument
    setGroup(doc !== undefined && doc.getElementById(controlId) === null && GROUP_IDS.some((part) => doc.getElementById(`${part}:${controlId}`) !== null))
  })
  return { ref, htmlFor: group ? undefined : controlId }
}

/**
 * The words of a picker's button (`DateField`, `SearchableSelect`, `ColorPicker`, `EmojiPicker`), which shows its value
 * as its own text. A name from outside (`named`: an `aria-label` or `aria-labelledby`; the `<label>` of a `FormField` is
 * found here) replaces that text for assistive technologies, which would say «Due date, button» and never the date: the
 * value then goes first in the description, before the `notes` (the requirement, the help). Without a name from outside
 * the text is the button's name, and it is not said twice.
 */
export function usePickerWords(
  button: React.RefObject<HTMLButtonElement | null>,
  { id, named, notes = [] }: { id: string | undefined; named: boolean; notes?: readonly (string | undefined)[] | undefined },
): { valueId: string; labelId: string | undefined; describedBy: string | undefined } {
  const own = React.useId()
  const [labelId, setLabelId] = React.useState<string>()
  React.useLayoutEffect(() => {
    const label = button.current?.labels?.[0]
    if (label && !label.id) label.id = `${own}-label`
    setLabelId(label?.id)
  }, [button, id, own])
  const valueId = `${own}-value`
  const describedBy = [named || labelId !== undefined ? valueId : undefined, ...notes].filter(Boolean).join(' ')
  return { valueId, labelId, describedBy: describedBy || undefined }
}

/** Resolves a field's visual variant: explicit prop > enclosing context default > `quiet` inside `FieldRow` > `outline`. */
export function resolveFieldVariant(explicit: FieldVariant | undefined, ctx: FieldContextValue | null): FieldVariant {
  return explicit ?? ctx?.variant ?? (ctx?.inRow ? 'quiet' : 'outline')
}
