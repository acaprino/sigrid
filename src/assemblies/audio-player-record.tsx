// The record face and its rotary seek gesture, used by AudioPlayer's record variant.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Picture, safePicture } from "../primitives/picture"

const GAP = 24
const SWEEP = 360 - GAP * 2
const CENTER = 100
const RADIUS = 90
const clamp = (degrees: number) => Math.min(SWEEP, Math.max(0, degrees))

function pointAt(angle: number) {
  const radians = (angle * Math.PI) / 180
  return [CENTER - RADIUS * Math.sin(radians), CENTER + RADIUS * Math.cos(radians)] as const
}

const ARC = `M ${pointAt(GAP).join(" ")} A ${RADIUS} ${RADIUS} 0 1 1 ${pointAt(360 - GAP).join(" ")}`

function pointerAngle(event: React.PointerEvent<HTMLDivElement>, direction: number): number | undefined {
  const box = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - (box.left + box.width / 2)
  const y = event.clientY - (box.top + box.height / 2)
  // The angle is unstable close to the spindle. Let a drag pass through it without jumping.
  if (Math.hypot(x, y) < box.width / 10) return undefined
  return (Math.atan2(-x * direction, y) * 180) / Math.PI
}

type RecordDrag = {
  pointer: number
  direction: number
  angle: number | undefined
  position: number
  source: string
  startX: number
  startY: number
  horizontalStart: boolean
  moved: boolean
}

export function AudioPlayerRecord({
  source, artwork, progress, slider, onSeek,
}: {
  source: string
  artwork: string | undefined
  progress: number
  slider: React.HTMLAttributes<HTMLDivElement>
  onSeek: ((progress: number) => void) | undefined
}) {
  const drag = React.useRef<RecordDrag | null>(null)
  const playhead = React.useRef<HTMLSpanElement>(null)
  const [x, y] = pointAt(GAP + progress * SWEEP)
  const picture = safePicture(artwork)

  function finish(event: React.PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer === event.pointerId) drag.current = null
  }

  return (
    <div
      {...slider}
      className={cn("group relative mx-auto aspect-square w-full max-w-56 select-none rounded-full", onSeek && "touch-pan-y touch-pinch-zoom cursor-grab active:cursor-grabbing", FOCUS_RING)}
      onPointerDown={(event) => {
        if (!event.isPrimary) {
          if (event.pointerType === "touch") drag.current = null
          return
        }
        if (!onSeek || event.button !== 0) return
        const direction = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1
        const angle = pointerAngle(event, direction)
        if (angle === undefined) return
        drag.current = {
          pointer: event.pointerId, direction, angle, position: progress * SWEEP, source,
          startX: event.clientX, startY: event.clientY,
          horizontalStart: event.pointerType === "touch" && event.target !== playhead.current,
          moved: false,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        const active = drag.current
        if (!onSeek || active?.pointer !== event.pointerId || active.source !== source) return
        if (!active.moved) {
          const x = event.clientX - active.startX
          const y = event.clientY - active.startY
          if (Math.hypot(x, y) < 6) return
          if (active.horizontalStart && Math.abs(y) >= Math.abs(x)) {
            drag.current = null
            return
          }
          active.moved = true
          event.currentTarget.focus({ preventScroll: true })
        }
        const angle = pointerAngle(event, active.direction)
        const previous = active.angle
        active.angle = angle
        if (angle === undefined || previous === undefined) return
        // Use the short turn across the bottom seam, so passing the end never jumps to the start.
        const turn = ((angle - previous + 540) % 360) - 180
        active.position = clamp(active.position + turn)
        onSeek(active.position / SWEEP)
      }}
      onPointerUp={(event) => {
        const active = drag.current
        finish(event)
        if (!onSeek || active?.pointer !== event.pointerId || active.source !== source || active.moved) return
        const angle = pointerAngle(event, active.direction)
        if (angle === undefined) return
        event.currentTarget.focus({ preventScroll: true })
        onSeek(clamp((angle + 360) % 360 - GAP) / SWEEP)
      }}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
    >
      <svg aria-hidden="true" viewBox="0 0 200 200" className="block size-full rtl:-scale-x-100">
        <circle cx={CENTER} cy={CENTER} r="78" className="fill-ink/6 stroke-line" />
        {[41, 49, 57, 65, 73].map((radius) => (
          <circle key={radius} cx={CENTER} cy={CENTER} r={radius} fill="none" className="stroke-line" />
        ))}
        <circle cx={CENTER} cy={CENTER} r="32" className="fill-paper stroke-line" />
        <circle cx={CENTER} cy={CENTER} r="4" className="fill-ink-mute" />
        <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d={ARC} className="text-ink-mute" />
          {progress > 0 && <path d={ARC} pathLength={1} strokeDasharray={`${progress} 1`} className="text-accent-mark forced-colors:text-[Highlight]" />}
        </g>
        <circle cx={x} cy={y} r="6" className="fill-accent-mark stroke-raised stroke-2 group-active:fill-accent-mark-active forced-colors:fill-[Highlight] forced-colors:stroke-[Canvas]" />
      </svg>
      {picture && (
        <div aria-hidden="true" className="pointer-events-none absolute start-1/2 top-1/2 w-[30%] -translate-y-1/2 overflow-hidden rounded-full ltr:-translate-x-1/2 rtl:translate-x-1/2">
          <Picture src={picture} alt="" ratio="square" />
        </div>
      )}
      {onSeek && (
        // The playhead also accepts vertical turns on touch. The rest of the disc permits page scrolling.
        <span
          ref={playhead}
          aria-hidden="true"
          className="absolute hidden size-11 -translate-y-1/2 rounded-full touch-pinch-zoom pointer-coarse:block ltr:-translate-x-1/2 rtl:translate-x-1/2"
          style={{ insetInlineStart: `${x / 2}%`, insetBlockStart: `${y / 2}%` }}
        />
      )}
    </div>
  )
}
