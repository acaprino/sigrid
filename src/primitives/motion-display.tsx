// Text, dot displays and one-shot completion feedback that respect reduced motion.
import * as React from "react"
import { motionCurve, moveMs, useMotion, useMotionAllowed } from "../internal/motion"

export type MotionTextProps = {
  children: string
  /** Granularity or mode: `word`, `character`, `flap`, or character-level shared-layout `morph`. */
  by?: "word" | "character" | "flap" | "morph"
  /** Visual transition preset for `word` and `character` updates (`fade-in-blur` by default; blur stays Rich-only). */
  effect?: "fade-in-blur" | "blur" | "slide" | "scale" | "fade"
  animated?: boolean
}

/** Replace a line in place with spring text effects or character morphing. Assistive technology reads the unbroken phrase. */
function MotionText({ children, by = "word", effect = "fade-in-blur", animated }: MotionTextProps) {
  const motion = useMotion(animated)
  if (!motion || children.length > 240) return <span data-slot="motion-text">{children}</span>
  if (by === "morph") return <motion.TextMorphView>{children}</motion.TextMorphView>
  return (
    <motion.TextEffectView by={by} effect={effect}>
      {children}
    </motion.TextEffectView>
  )
}

export type DotMatrixProps = {
  "aria-label": string
  /** Rows of intensity values from 0 to 1. */
  rows: readonly (readonly number[])[]
  animated?: boolean
}

function DotMatrix({ rows, animated, "aria-label": label }: DotMatrixProps) {
  const allowed = useMotionAllowed(animated)
  const columns = rows.reduce((n, row) => Math.max(n, row.length), 1)
  return (
    <svg role="img" aria-label={label} data-slot="dot-matrix" viewBox={`0 0 ${columns} ${Math.max(1, rows.length)}`} className="block w-full text-accent-mark">
      {rows.map((row, y) => row.map((level, x) => {
        const amount = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
        return <circle key={x} cx={x + 0.5} cy={y + 0.5} r={0.08 + 0.3 * amount} fill="currentColor"
          opacity={amount ? 1 : 0.22} style={{ transition: allowed ? `r ${moveMs("live")}ms` : undefined }} />
      }))}
    </svg>
  )
}

export type MilestoneProps = {
  /** A change marks a completed event, never a mount or an idle loop. */
  trigger: string | number
  children: React.ReactNode
  animated?: boolean
}

function Milestone({ trigger, children, animated }: MilestoneProps) {
  const allowed = useMotionAllowed(animated)
  const previous = React.useRef(trigger)
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const changed = previous.current !== trigger
    previous.current = trigger
    const duration = allowed ? moveMs("peak") : 0
    if (!changed || !duration || !ref.current?.animate) return
    const animations = Array.from(ref.current.children).map((node, i) => {
      const angle = i * Math.PI / 8
      const x = Math.cos(angle) * (i % 2 ? 80 : 56)
      const y = Math.sin(angle) * 44 - 24
      return node.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translate(${x}px,${y}px) rotate(${i * 65}deg)` }],
        { duration, easing: `cubic-bezier(${motionCurve("enter").join(",")})` })
    })
    return () => animations.forEach(a => a.cancel())
  }, [trigger, allowed])
  return (
    <div data-slot="milestone" className="relative">
      {children}
      {allowed && <span ref={ref} aria-hidden="true" className="pointer-events-none absolute start-1/2 top-1/2">
        {Array.from({ length: 16 }, (_, i) => <span key={i} className="absolute h-2 w-1 rounded-sm bg-accent-mark opacity-0 even:bg-ink" />)}
      </span>}
    </div>
  )
}

export { MotionText, DotMatrix, Milestone }
