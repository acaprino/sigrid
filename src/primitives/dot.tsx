// A dot of 8px: a colour the person gave to a thing (a project, a label, an account), never a fill (R10), or the state
// of a thing told by a mark (available, waiting, failed). A colour of the palette (`COLORS`) is drawn in the theme's
// own shade of it (`markHueAttrs`, the dot of `GraphCanvas`), so it keeps 3:1 on the page in every theme; a state takes
// its status colour. A dot is never alone (R2, «A fact by its form»): the word beside it says what it means, so the dot
// itself is hidden from screen readers.
import type * as React from "react"

import { colorHue } from "../colors"
import { hueColor, isHueName } from "../hues"
import { cn } from "../lib/utils"

const TONE = { neutral: "bg-ink-mute", accent: "bg-accent-mark", success: "bg-success", warning: "bg-warning", danger: "bg-destructive", spot: "bg-spot-mark" } as const
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export type DotProps = {
  /** A colour the person chose, one of the palette's (`COLORS`) or hue names (`HUE_NAMES`): drawn in the theme's shade of it. */
  color?: string | undefined
  /** The state it marks, where there is no `color`: `neutral` (the default), `accent`, `success`, `warning`, `danger`; `spot` is the theme's second colour, for what asks for attention now and is not a status. */
  tone?: keyof typeof TONE | undefined
}

/** An 8px dot in a person's colour or in the colour of a state, beside the word that names it. */
function Dot({ color, tone = "neutral" }: DotProps) {
  const resolved = color && isHueName(color) ? hueColor(color) : color
  const hue = resolved ? colorHue(resolved) : null
  const custom = hue === null && typeof resolved === "string" && HEX.test(resolved) ? resolved : null
  return (
    <span
      aria-hidden="true"
      data-slot="dot"
      data-mark-hue={hue !== null ? String(hue) : undefined}
      style={custom ? ({ "--mark-dot": custom } as React.CSSProperties) : undefined}
      className={cn("size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset", hue !== null || custom !== null ? "bg-(--mark-dot)" : TONE[tone])}
    />
  )
}

export { Dot }
