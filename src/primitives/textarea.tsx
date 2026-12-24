// Multi-line auto-growing text input primitive on Ark UI's `Field.Textarea` (`@ark-ui/react/field`), styled on Sigrid's field tokens.
import * as React from 'react'
import { Field } from '@ark-ui/react/field'
import { cn } from '../lib/utils'
import { FOCUS_FIELD } from '../lib/focus'
import { FIELD_HOVER, FIELD_SOFT, FIELD_STILL, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET, type FieldVariant } from '../lib/field'
import { resolveFieldVariant, useFieldRow } from '../internal/field-group'

// Styled with l2 corners, side padding from `--pad-sm`, `border-input` and 7px vertical padding so one line matches field height.
// Built on Ark UI's `Field.Textarea` (`@ark-ui/react/field`), with `field-sizing-content` and `min-h-16`; `rows` and
// `resize-*` are left to the caller.
// The surface, the text, the hover and the invalid border are every field's (`lib/field.ts`). Off it fades like `Input`
// but keeps the pointer: a long text that is off still scrolls under the wheel or the finger.
const TEXTAREA_BASE = cn(
  // design-check-ignore-next-line dimension-value: 7px vertical padding aligns single-line height (20px line + 14px pad + 2px border) with control height
  'flex field-sizing-content min-h-16 w-full px-(--pad-sm) py-[7px]',
  FIELD_TEXT,
  'disabled:cursor-not-allowed disabled:opacity-50',
  FOCUS_FIELD,
)
const TEXTAREA_OUTLINE = cn(FIELD_SURFACE, FIELD_HOVER)

type TextareaOwnProps = React.ComponentProps<'textarea'> & {
  /** What is typed is a path, an id or code: the monospace face (the second font role of DESIGN.md), at the field's size. */
  mono?: boolean | undefined
  /**
   * The field grows with its text by itself; this is the most lines it shows before it stops growing and scrolls
   * (a whole number, 1 or more). Absent: it grows as far as its text goes.
   */
  maxRows?: number | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: fully borderless (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

/**
 * A multi-line field that grows with its text: Ark UI's `Field.Textarea` (outside a `Field.Root` it behaves like a
 * native `<textarea>`). Same API as before: the props of `<textarea>` (`ref` reaches the `<textarea>`), `mono`, `maxRows` and `variant`.
 */
function Textarea({ className, ref, mono = false, maxRows, variant, style, ...props }: TextareaOwnProps) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const stackRow = row?.inRow === true && row.layout === 'stack'
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET : resolvedVariant === 'soft' ? FIELD_SOFT : TEXTAREA_OUTLINE
  // As many lines of the field's own text (`lh`), and its padding and border above and below (16px, as one line is 40px).
  const capped = maxRows !== undefined && maxRows >= 1 ? { maxHeight: `calc(${Math.floor(maxRows)}lh + 1rem)`, ...style } : style
  return (
    <Field.Textarea
      data-slot="textarea"
      data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
      className={cn(TEXTAREA_BASE, surface, FIELD_STILL[resolvedVariant], stackRow && (row?.quietGroup ? 'px-0' : 'px-2'), row?.inRow && 'resize-none', mono && 'font-mono', className)}
      {...(capped ? { style: capped } : {})}
      {...props}
      ref={ref}
    />
  )
}

export { Textarea }
