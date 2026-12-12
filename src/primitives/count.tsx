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

function decimalsOf(n: number): number {
  if (!Number.isFinite(n) || Number.isInteger(n)) return 0
  const text = String(n)
  const dot = text.indexOf('.')
  return dot === -1 ? 0 : Math.min(4, text.length - dot - 1)
}

function formatNumeric(n: number, target: number, format?: (value: number) => string): string {
  if (format) return format(n)
  const decimals = decimalsOf(target)
  return decimals === 0 ? String(Math.round(n)) : n.toFixed(decimals)
}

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
  /** Display `0` instead of hiding it (for metrics, currency totals and KPI figures). Default `false`. */
  showZero?: boolean | undefined
  /**
   * A number set by events rolls up on an increase and down on a decrease, with motion on (`animated` or
   * `MotionProvider`) and not reduced. Formatted text and counts that become visible roll up. The new value is
   * shown at once. Never on first appearance. Defaults to `true` when motion is allowed; pass `false` to opt out.
   */
  rolling?: boolean | undefined
  /**
   * Smoothly count through intermediate numeric values (`count-up`) when a numeric `value` changes, keeping fixed-width
   * tabular figures (`tabular-nums`) so digits never jitter. Never animates on first appearance or under reduced motion.
   */
  interpolate?: boolean | undefined
  /** Optional formatter for numeric `value` (such as currency or locale grouping), also applied on each frame of `interpolate`. */
  format?: ((value: number) => string) | undefined
  /**
   * Named interaction cue to react to (signaled by `useCommand`, `Button onAction` or `useInteraction().cue`).
   * Coalesced within `CUE_COOLDOWN_MS` (160 ms); gives a brief one-shot pulse when motion is allowed, and stays still under reduced motion.
   */
  cue?: SigridCueId | undefined
  /** Motion for this count only, over `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

function Count({ value, label, reserve, showZero = false, rolling = true, interpolate = false, format, cue, animated, className }: CountProps) {
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings()
  const isNumeric = typeof value === "number" && Number.isFinite(value)
  const canInterpolate = interpolate && isNumeric && allowed && movementPlays('count-up', settings)
  const canRoll = !canInterpolate && rolling && allowed && movementPlays('live', settings)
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

  // Smooth numeric interpolation (`interpolate`): interrupts seamlessly from the currently drawn value.
  const [interpolated, setInterpolated] = useState<number | null>(() => (isNumeric ? value : null))
  const currentNumericRef = useRef<number | null>(isNumeric ? value : null)
  const targetNumericRef = useRef<number | null>(isNumeric ? value : null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isNumeric) {
      currentNumericRef.current = null
      targetNumericRef.current = null
      setInterpolated(null)
      return
    }
    const previousTarget = targetNumericRef.current
    targetNumericRef.current = value
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    const from = currentNumericRef.current
    const duration = canInterpolate ? moveMs('count-up') : 0
    if (!canInterpolate || duration <= 0 || from === null || previousTarget === null || Object.is(from, value)) {
      currentNumericRef.current = value
      setInterpolated(value)
      return
    }
    const started = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / duration)
      // Crisp ease-out cubic deceleration so the figure settles cleanly onto the exact target.
      const eased = 1 - (1 - progress) ** 3
      const next = progress >= 1 ? value : from + (value - from) * eased
      currentNumericRef.current = next
      setInterpolated(next)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [value, isNumeric, canInterpolate])

  const empty = value == null || value === "" || (!showZero && value === 0)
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
  const renderedValue = empty
    ? 0
    : isNumeric
      ? (canInterpolate && interpolated !== null ? formatNumeric(interpolated, value, format) : format ? format(value) : value)
      : value
  const spoken = empty ? undefined : typeof label === "function" ? label(value) : label
  return (
    <span
      data-slot="count"
      data-rolling={roll?.direction}
      data-interpolating={canInterpolate && interpolated !== null && !Object.is(interpolated, value) ? "" : undefined}
      data-cue={cue}
      data-cued={cued ? "" : undefined}
      data-cue-motion={cued && allowed && movementPlays('cue', settings) ? "" : undefined}
      aria-hidden={empty || undefined}
      className={cn("text-2xs text-ink-mute font-numeric", empty && "invisible", className)}
    >
      {roll ? (
        <span key={roll.key} data-slot="count-value">
          {renderedValue}
        </span>
      ) : (
        renderedValue
      )}
      {spoken ? <span className="sr-only"> {spoken}</span> : null}
    </span>
  )
}

export { Count }
