// Discrete state changes: both faces stay mounted and all information remains available without motion.
import * as React from "react"
import { moveMs, useMotionAllowed } from "../internal/motion"
import { cn } from "../lib/utils"
import { Button } from "../primitives/button"

export type FlipCardProps = {
  front: React.ReactNode
  back: React.ReactNode
  /** Accessible name of the fixed switch, independent of the visible side. */
  label: string
  flipped?: boolean
  onFlippedChange?: (flipped: boolean) => void
  animated?: boolean
}

function FlipCard({ front, back, label, flipped, onFlippedChange, animated }: FlipCardProps) {
  const [local, setLocal] = React.useState(false)
  const open = flipped ?? local
  const allowed = useMotionAllowed(animated)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const hidden = body.current?.querySelector(":scope > [inert]")
    if (hidden?.contains(hidden.ownerDocument.activeElement)) trigger.current?.focus({ preventScroll: true })
  }, [open])
  return (
    <div data-slot="flip-card" className="flex min-w-0 flex-col gap-3 [perspective:70rem]">
      <div ref={body} className="grid min-w-0 [transform-style:preserve-3d]"
        style={{ transform: open ? "rotateY(180deg)" : "none", transition: allowed ? `transform ${moveMs("card-expand")}ms ease-in-out` : undefined }}>
        {[front, back].map((face, i) => <div key={i} inert={open !== Boolean(i)} aria-hidden={open !== Boolean(i)}
          className={cn("col-start-1 row-start-1 min-w-0 rounded-lg bg-paper-2 p-4 wrap-anywhere [backface-visibility:hidden]", i && "[transform:rotateY(180deg)]")}>{face}</div>)}
      </div>
      <Button ref={trigger} variant="outline" aria-pressed={open} onAction={() => { setLocal(!open); onFlippedChange?.(!open) }}>{label}</Button>
    </div>
  )
}

export type MotionTextProps = {
  children: string
  by?: "word" | "character" | "flap"
  animated?: boolean
}

function pieces(text: string, by: MotionTextProps["by"]) {
  if (by === "word") return text.split(/(\s+)/)
  // Older engines without grapheme segmentation keep joined emoji and combining marks intact.
  const Segmenter = (Intl as typeof Intl & { Segmenter?: new () => { segment(text: string): Iterable<{ segment: string }> } }).Segmenter
  return Segmenter ? Array.from(new Segmenter().segment(text), part => part.segment) : [text]
}

/** Replace a line in place. Assistive technology reads the unbroken phrase. */
function MotionText({ children, by = "word", animated }: MotionTextProps) {
  const allowed = useMotionAllowed(animated)
  const ref = React.useRef<HTMLSpanElement>(null)
  const previous = React.useRef(children)
  React.useLayoutEffect(() => {
    const changed = previous.current !== children
    previous.current = children
    const duration = allowed ? moveMs("count-up") : 0
    if (!changed || !duration || !ref.current?.animate) return
    const nodes = Array.from(ref.current.children)
    const animations = nodes.map((node, i) => node.animate([
      { transform: by === "flap" ? "perspective(10em) rotateX(-90deg)" : "translateY(.25em)" },
      { transform: "none" },
    ], { duration, delay: Math.min(24, 160 / nodes.length) * i, easing: "ease-out", fill: "backwards" }))
    return () => animations.forEach(a => a.cancel())
  }, [children, allowed, by])
  if (!allowed || children.length > 240) return <span data-slot="motion-text">{children}</span>
  return (
    <span data-slot="motion-text">
      <span className="sr-only">{children}</span>
      <span ref={ref} aria-hidden="true">{pieces(children, by).map((part, i) => part.trim() ?
        <span key={i} className="inline-block max-w-full wrap-anywhere">{part}</span> : part)}</span>
    </span>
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
        { duration, easing: "ease-out" })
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

export { FlipCard, MotionText, DotMatrix, Milestone }
