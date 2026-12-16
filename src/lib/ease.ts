// The classes of a part whose colours or opacity ease to a new state (under the pointer, pressed, chosen): only where
// the app turned motion on (`MotionProvider` marks the root with `data-motion`) and the system allows motion, for the
// time of the `colour` movement and on the app's own curve. A bare `transition-colors` would ease with motion off, at
// Tailwind's time and curve, and no setting of the person's would reach it.

/** Fill, border and text ease to the new state. */
export const EASE_COLOURS = '[[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)'

/** Opacity eases to the new state. */
export const EASE_OPACITY = '[[data-motion]_&]:motion-safe:transition-opacity [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move)'
