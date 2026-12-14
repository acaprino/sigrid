// Clockwise angle from the lower seam of a dial, mirrored in RTL.
import type * as React from "react"

export function pointerAngle(event: React.PointerEvent<HTMLDivElement>, direction: number): number | undefined {
  const box = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - (box.left + box.width / 2)
  const y = event.clientY - (box.top + box.height / 2)
  // The angle is unstable close to the spindle. Let a drag pass through it without jumping.
  if (Math.hypot(x, y) < box.width / 10) return undefined
  return (Math.atan2(-x * direction, y) * 180) / Math.PI
}
