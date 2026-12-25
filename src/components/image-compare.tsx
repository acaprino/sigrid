// Two pictures and one adjustable divider for comparing the same region.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Icon } from "../icons"
import { Picture, type PictureProps } from "../primitives/picture"
import { fraction, useRange, type FixedRange } from "../primitives/instruments"

export type ImageCompareProps = FixedRange & {
  before: Pick<PictureProps, "src" | "alt" | "focus">
  after: Pick<PictureProps, "src" | "alt" | "focus">
  ratio?: PictureProps["ratio"]
}

function ImageCompare({ before, after, ratio = "photo", formatValue = n => n + "%", ...input }: ImageCompareProps) {
  const descriptions = React.useId()
  const range = useRange({ ...input, min: 0, max: 100, formatValue })
  const drag = React.useRef<{ pointer: number; x: number; y: number; active: boolean } | null>(null)
  function update(event: React.PointerEvent<HTMLDivElement>, release = false) {
    const start = drag.current
    if (!start || start.pointer !== event.pointerId) return
    const x = Math.abs(event.clientX - start.x)
    const y = Math.abs(event.clientY - start.y)
    if (!start.active && y > x && y > 5) { drag.current = null; return }
    if (!start.active && x < 5 && !release) return
    start.active = true
    range.change(fraction(event) * 100)
    if (release) drag.current = null
  }
  return (
    <div data-slot="image-compare" className="flex flex-col gap-2">
      <div role="slider" aria-valuenow={range.current} {...range.props} aria-describedby={descriptions} onPointerDown={event => {
        if (!event.isPrimary) { drag.current = null; return }
        if (range.stop || event.button !== 0) return
        range.props.onPointerDown(event)
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false }
      }} onPointerMove={update} onPointerUp={event => update(event, true)}
        onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }}
        className={cn("relative isolate touch-pan-y overflow-hidden rounded-md select-none", FOCUS_RING, range.stop ? "opacity-50" : "cursor-ew-resize")}>
        <Picture {...after} ratio={ratio} />
        <div className="absolute inset-0 overflow-hidden [clip-path:inset(0_calc(100%_-_var(--split))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%_-_var(--split)))]"
          style={{ "--split": range.current + "%" } as React.CSSProperties}><Picture {...before} ratio={ratio} /></div>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 grid w-0.5 place-content-center bg-picture-ink-light outline-1 outline-picture-ink-dark/80" style={{ insetInlineStart: `clamp(0px, ${range.current}%, 100% - 2px)` }}>
          <span data-slot="image-compare-handle" className="flex size-9 items-center justify-center rounded-full bg-raised text-ink shadow-md"><Icon name="back" /><Icon name="chevron" className="rtl:-scale-x-100" /></span>
        </span>
      </div>
      <div id={descriptions} className="flex justify-between gap-2 text-xs text-ink-soft"><span>{before.alt} · {range.current}%</span><span>{after.alt} · {Number((100 - range.current).toPrecision(12))}%</span></div>
    </div>
  )
}

export { ImageCompare }
