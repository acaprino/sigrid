// A geometric toggle icon that morphs smoothly between its resting and active states (`menu` three horizontal bars to
// an X with the outer bars rotating ±45°, or `plus` rotating 45° into an X). Uses Sigrid's shared icon stroke width
// (`--icon-stroke`) and follows the active icon pack's cap style; motion runs through the registry (`icon-morph`) only
// after the first paint and respects reduced motion.
import * as React from "react"
import { cn } from "../lib/utils"
import { glyphCap, useActiveIconStyle } from "../internal/glyph"
import { useActiveIconPack } from "../internal/icon-pack"
import { useMotionAllowed, useMotionSettings } from "../internal/motion"
import { movementPlays } from "../internal/motion-registry"

/** The shape a `MorphIcon` draws at rest before turning into an X when `active`. */
export type MorphIconName = "menu" | "plus"

export type MorphIconProps = Omit<React.ComponentPropsWithoutRef<"svg">, "children"> & {
  /** Which toggle icon to draw: `menu` (three bars morphing into an X, default) or `plus` (rotating 45° into an X). */
  name?: MorphIconName | undefined
  /** Active/open state: `true` draws the X, `false` draws the resting icon. */
  active: boolean
  /** Override motion for this icon. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

/** Geometric toggle icon (`menu` to X or `plus` to X) driven by Sigrid's `icon-morph` motion token. */
function MorphIcon({ name = "menu", active, animated, className, style, ...props }: MorphIconProps) {
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings()
  const activeIconStyle = useActiveIconStyle()
  const activePack = useActiveIconPack()
  const packCap = activePack ? (glyphCap(activePack.chrome.check) ?? "round") : "butt"
  const [touched, setTouched] = React.useState(false)
  const previous = React.useRef(active)
  if (previous.current !== active) {
    previous.current = active
    if (!touched) setTouched(true)
  }
  const morphMotion = allowed && touched && movementPlays("icon-morph", settings)
  const hasIconVars = activeIconStyle !== null && Object.keys(activeIconStyle.style).length > 0
  const mergedStyle = hasIconVars
    ? (style ? { ...activeIconStyle.style, ...style } : activeIconStyle.style)
    : style

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="var(--local-icon-stroke, var(--font-icon-stroke, var(--icon-stroke, 1.5)))"
      strokeLinecap={packCap}
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-slot="morph-icon"
      data-glyph-cap={packCap !== "round" ? packCap : undefined}
      data-name={name}
      data-active={active ? "" : undefined}
      data-morph-motion={morphMotion ? "" : undefined}
      className={cn("size-4 shrink-0", className)}
      style={mergedStyle}
      {...props}
    >
      {name === "plus" ? (
        <g data-line="cross">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </g>
      ) : (
        <>
          <line data-line="top" x1="4" y1="6" x2="20" y2="6" />
          <line data-line="mid" x1="4" y1="12" x2="20" y2="12" />
          <line data-line="bot" x1="4" y1="18" x2="20" y2="18" />
        </>
      )}
    </svg>
  )
}

export { MorphIcon }
