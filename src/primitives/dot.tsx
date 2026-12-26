// A dot of 8px: a colour the person gave to a thing (a project, a label, an account), never a fill (R10), or the state
// of a thing told by a mark (available, waiting, failed). A colour of the palette (`COLORS`) is drawn in the theme's
// own shade of it (`markHueAttrs`, the dot of `GraphCanvas`), so it keeps 3:1 on the page in every theme; a state takes
// its status colour. A dot is never alone (R2, «A fact by its form»): the word beside it says what it means, so the dot
// itself is hidden from screen readers.
import type * as React from "react"

import { colorHue } from "../colors"
import { hueColor, isHueName } from "../hues"
import { warnDevOnce } from "../internal/dev-warn"
import { isControlPaletteRole } from "../internal/tint"
import { cn } from "../lib/utils"

const TONE = { neutral: "bg-ink-mute", accent: "bg-accent-mark", success: "bg-success", warning: "bg-warning", danger: "bg-destructive", spot: "bg-spot-mark" } as const
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export type DotProps = {
  /** A colour the person chose (`COLORS`, `HUE_NAMES`), an active palette/harmony role (`primary`, `spot`, `harmony-1..4`), or `#rrggbb`. */
  color?: string | undefined
  /** The state it marks, where there is no `color`: `neutral` (the default), `accent`, `success`, `warning`, `danger`; `spot` is the theme's second colour, for what asks for attention now and is not a status. */
  tone?: keyof typeof TONE | undefined
}

/** An 8px dot in a person's colour, an active palette/harmony role, or the colour of a state, beside the word that names it. */
function Dot({ color, tone = "neutral" }: DotProps) {
  const role = isControlPaletteRole(color) ? color : null
  const resolved = !role && color && isHueName(color) ? hueColor(color) : color
  const hue = !role && resolved ? colorHue(resolved) : null
  const custom = !role && hue === null && typeof resolved === "string" && HEX.test(resolved) ? resolved : null
  if (typeof color === "string" && color !== "" && role === null && hue === null && custom === null) {
    warnDevOnce(`dot:color:${color}`, `[sigrid] Invalid Dot color "${color}"; expected a palette/harmony role, hue name, COLORS entry, or #rrggbb.`)
  }
  return (
    <span
      aria-hidden="true"
      data-slot="dot"
      data-color-sample=""
      data-own-color={role ?? undefined ? "role" : undefined}
      data-own-role={role ?? undefined}
      data-mark-hue={hue !== null ? String(hue) : undefined}
      style={custom ? ({ "--mark-dot": custom } as React.CSSProperties) : undefined}
      className={cn("size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset", role !== null || hue !== null || custom !== null ? "bg-(--mark-dot)" : TONE[tone])}
    />
  )
}

export { Dot }
