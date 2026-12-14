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

export { FlipCard }
