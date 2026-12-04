// Park UI (MIT) input 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/input.ts)
import * as React from 'react'
import { Field } from '@ark-ui/react/field'
import { cn } from '../lib/utils'
import { FOCUS_FIELD } from '../lib/focus'
import { FIELD_HEIGHT, FIELD_HOVER, FIELD_OFF, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET, type FieldVariant } from '../lib/field'
import { resolveFieldVariant, useFieldRow } from '../internal/field-group'

// The form is Park's `input` recipe, md size and outline variant: 40px tall, l2 corners, 12px of side padding, no fill.
// The border is the field edge (`border-field`, `lib/field.ts`): quiet at rest, the 3:1 control border under the
// pointer, with `controls: 'strong'` and when the system asks for more contrast. The text is 14px at every width. The border is every field's (`lib/field.ts`), the
// toolkit's focus ring (`lib/focus.ts`, R8), no automatic motion, the same height with a finger, no forced default `type`. The parts every field shares are in `lib/field.ts`.
const INPUT_BASE = cn(
  FIELD_HEIGHT,
  'w-full min-w-0 px-(--pad-sm) py-1',
  FIELD_TEXT,
  'file:-ms-1.5 file:me-3 file:inline-flex file:h-7 file:cursor-pointer file:items-center file:rounded-sm file:border-0 file:bg-ink/6 file:px-2.5 file:text-sm file:font-medium file:text-foreground hover:file:bg-ink/9 [&[type=file]]:py-[5px] [&[type=file]]:text-ink-mute',
  FIELD_OFF,
  FOCUS_FIELD,
)
const INPUT_OUTLINE = cn(FIELD_SURFACE, FIELD_HOVER)

// The widest a short field grows, at the start of its place: steps of the 4px grid.
const WIDTH = { xs: 'max-w-24', sm: 'max-w-40', md: 'max-w-64' } as const

type InputOwnProps = React.ComponentProps<'input'> & {
  /** What is typed is a path, an id or code: the monospace face (the second font role of DESIGN.md), at the field's size. */
  mono?: boolean | undefined
  /**
   * A short field, no wider than what it holds, at the start of its place: `xs` 96px (a number of three or four
   * figures), `sm` 160px (an amount, a date, a code), `md` 256px (a short name). Absent: as wide as its place.
   */
  short?: keyof typeof WIDTH | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: fully borderless (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

/**
 * A one-line field: Ark UI's `Field.Input` (outside a `Field.Root` it behaves like a native `<input>`: `value`/`onChange`,
 * `ref`, `autoFocus`, `id` passed as they are). Same API as before: the props of `<input>`, and `mono`, `short` and `variant`.
 */
function Input({ className, ref, mono = false, short, variant, ...props }: InputOwnProps) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === 'inline'
  const stackRow = row?.inRow === true && row.layout === 'stack'
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET : resolvedVariant === 'soft' ? FIELD_SOFT : INPUT_OUTLINE
  return (
    <Field.Input
      data-slot="input"
      data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
      className={cn(
        INPUT_BASE,
        surface,
        inlineRow && 'text-end',
        stackRow && (row?.quietGroup ? 'px-0' : 'px-2'),
        mono && 'font-mono',
        short && WIDTH[short],
        className,
      )}
      {...props}
      ref={ref}
    />
  )
}

export { Input, type FieldVariant }
