// A choice among the user's colours: the toolkit's radio group of swatches, each named by its colour (the words' names,
// or «Color 8» for one that has none, never the hexadecimal).
import { COLORS, colorHue, markHueAttrs } from '../colors'
import { RadioGroup, RadioGroupItem } from '../primitives/radio-group'
import { useWords, type Words } from '../words'

export type SwatchesProps = {
  colors?: readonly string[]
  value: string
  onChange: (color: string) => void
  label?: string
}

/** The readable name of a color; an unexpected color takes its number («Color 8»), never the hexadecimal. */
function nameOf(color: string, index: number, words: Words): string {
  return (words.colors.names as Readonly<Record<string, string | undefined>>)[color] ?? words.colors.numbered(index + 1)
}

/**
 * Color choice for what the user colours (a folder, a group): the SmoothUI/Base UI RadioGroup (`primitives/radio-group`) with solid
 * swatches. Like any radio group: a single Tab stop (the chosen color, or the first), the arrows move and choose
 * wrapping around the ends, Home and End go to the first and the last.
 */
export function Swatches({ colors = COLORS, value, onChange, label }: SwatchesProps) {
  const words = useWords()
  return (
    <RadioGroup
      aria-label={label ?? words.colors.group}
      orientation="horizontal"
      // The 2px focus ring sits 6px out. Leave room inside scrollable forms and previews.
      className="flex flex-wrap items-center gap-3 p-2 pointer-coarse:gap-2"
      value={value}
      onValueChange={onChange}
    >
      {colors.map((c, i) => (
        <RadioGroupItem key={c} value={c} variant="swatch" aria-label={nameOf(c, i, words)} data-color={c} {...markHueAttrs(c)} style={{ background: colorHue(c) !== null ? `var(--mark-dot, ${c})` : c }} />
      ))}
    </RadioGroup>
  )
}
