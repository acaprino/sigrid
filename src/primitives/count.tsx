// A count beside a name (R5 of the owner's rules): a number in tabular figures, in the 12px label size and the muted
// ink. On a row of a navigation the row draws it as a pill (`NavItem`: the accent on the chosen row, neutral on the
// others); anywhere else it is the plain number. Zero, or nothing, shows nothing and takes no room; the caller that wants a
// column of counts to stay aligned passes `reserve`. With `rolling` a number set by events (things caught, unread)
// rolls its new value in the direction of the change, where the app turned motion on and the system allows it
// (the stylesheet moves it, at the app's pace: `theme.css`); it never rolls when it first appears.
import { useEffect, useRef, useState } from "react"
import { cn } from "../lib/utils"
import { useInteractionCue, type SigridCueId } from "../internal/interaction"
import { moveMs, useMotionAllowed, useMotionSettings } from "../internal/motion"
import { MOTION_TIMES, movementPlays } from "../internal/motion-registry"

type Roll = { direction: 'up' | 'down'; key: number }
type CountState = { value: CountProps['value']; roll: Roll | null }

export type CountProps = {
  /** The number, or a text already formatted («99+»). */
  value: number | string | null | undefined
  /**
   * What the number counts, for screen readers, read after the number: a word that holds for every number («unread»),
   * or a function of the value that gives the right form for it, so one is never «1 items»
   * (`(n) => (n === 1 ? 'item' : 'items')`, or `Intl.PluralRules` for a language with more forms). Without it the
   * number is read alone.
   */
  label?: string | ((value: number | string) => string) | undefined
  /** Keep the room of a number when there is nothing to show, so a column of counts stays aligned. */
  reserve?: boolean | undefined
  /**
   * A number set by events rolls up on an increase and down on a decrease, with motion on (`animated` or
   * `MotionProvider`) and not reduced. Formatted text and counts that become visible roll up. The new value is
   * shown at once. Never on first appearance. Defaults to `true` when motion is allowed; pass `false` to opt out.
   */
  rolling?: boolean | undefined
  /**
   * Named interaction cue to react to (signaled by `useCommand`, `Button onAction` or `useInteraction().cue`).
   * Coalesced within `CUE_COOLDOWN_MS` (160 ms); gives a brief one-shot pulse when motion is allowed, and stays still under reduced motion.
   */
  cue?: SigridCueId | undefined
  /** Motion for this count only, over `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

function Count({ value, label, reserve, rolling = true, cue, animated, className }: CountProps) {
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings()
  const canRoll = rolling && allowed && movementPlays('live', settings)
  const [cued, setCued] = useState(false)
  const cueTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (cueTimer.current !== null) clearTimeout(cueTimer.current) }, [])
  useInteractionCue(cue, () => {
    if (cueTimer.current !== null) clearTimeout(cueTimer.current)
    setCued(true)
    cueTimer.current = setTimeout(() => {
      cueTimer.current = null
      setCued(false)
    }, moveMs('cue') || MOTION_TIMES.normal)
  })
  const empty = value == null || value === 0 || value === ""
  const [shown, setShown] = useState<CountState>(() => ({ value, roll: null }))
  // Keep the same element for a burst in one direction, so the latest value replaces its text mid-roll.
  if (!Object.is(shown.value, value)) {
    const direction = typeof value === 'number' && typeof shown.value === 'number' && shown.value !== 0 && value < shown.value ? 'down' : 'up'
    const next = shown.roll?.direction === direction ? shown.roll : { direction, key: (shown.roll?.key ?? 0) + 1 } as const
    setShown({ value, roll: canRoll && !empty ? next : null })
  } else if (!canRoll && shown.roll !== null) {
    setShown({ value, roll: null })
  }
  const roll = shown.roll
  useEffect(() => {
    if (roll === null) return
    const timer = setTimeout(() => setShown((last) => last.roll === roll ? { ...last, roll: null } : last), moveMs('live'))
    return () => clearTimeout(timer)
  }, [roll])
  if (empty && !reserve) return null
  const spoken = empty ? undefined : typeof label === "function" ? label(value) : label
  return (
    <span
      data-slot="count"
      data-rolling={roll?.direction}
      data-cue={cue}
      data-cued={cued ? "" : undefined}
      data-cue-motion={cued && allowed && movementPlays('cue', settings) ? "" : undefined}
      aria-hidden={empty || undefined}
      className={cn("text-2xs text-ink-mute font-numeric", empty && "invisible", className)}
    >
      {roll ? (
        <span key={roll.key} data-slot="count-value">
          {value}
        </span>
      ) : empty ? (
        0
      ) : (
        value
      )}
      {spoken ? <span className="sr-only"> {spoken}</span> : null}
    </span>
  )
}

export { Count }
