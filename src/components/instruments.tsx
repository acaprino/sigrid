// Tactile controls. Each has one tab stop, a readable value and a pointer alternative to dragging.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { useInteractionBridge } from "../internal/interaction"
import { pointerAngle } from "../internal/rotary"
import { Icon } from "../icons"
import { Picture, type PictureProps } from "../primitives/picture"
import { Slider, type SliderProps } from "../primitives/slider"

export type RotaryDialProps = Omit<SliderProps, "className" | "color">
export type RulerSliderProps = RotaryDialProps & { /** Intervals on the scale, independent of step. */ divisions?: number }
type FixedRange = Omit<RotaryDialProps, "min" | "max">
export type RatingProps = FixedRange & { /** One to ten stars, default five. */ max?: number }
export type ImageCompareProps = FixedRange & {
  before: Pick<PictureProps, "src" | "alt" | "focus">
  after: Pick<PictureProps, "src" | "alt" | "focus">
  ratio?: PictureProps["ratio"]
}

const limit = (n: number, min: number, max: number) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min
const rtl = (node: HTMLElement) => getComputedStyle(node).direction === "rtl"
type Pointer = React.PointerEvent<HTMLDivElement>
function fraction(event: Pointer) {
  const box = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width
  return limit(rtl(event.currentTarget) ? 1 - x : x, 0, 1)
}

function useRange({ min, max, value, step = 1, formatValue = String, disabled, feedback = true, onValueChange, "aria-label": label }: RotaryDialProps, listOrder = false) {
  const bridge = useInteractionBridge()
  const last = React.useRef(0)
  const stride = Number.isFinite(step) && step > 0 ? step : 1
  const missing = listOrder && value < min
  const stop = disabled || (listOrder ? max < min : !(max > min))
  const current = limit(value, min, max)
  const snap = (raw: number) => raw >= max ? max : limit(Number((min + Math.round((raw - min) / stride) * stride).toPrecision(12)), min, max)
  function change(raw: number, source: "pointer" | "keyboard" = "pointer") {
    const next = snap(raw)
    if (stop || (!missing && current === next)) return
    onValueChange(next)
    if (feedback && bridge && Date.now() - last.current > 45) {
      last.current = Date.now()
      bridge.emit({ kind: "detent", tone: "detent", source, label })
    }
  }
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (stop || event.ctrlKey || event.altKey || event.metaKey) return
    const direction = rtl(event.currentTarget) ? -1 : 1
    const targets: Record<string, number> = {
      Home: min, End: max, PageUp: current + (listOrder ? -10 : 10) * stride, PageDown: current + (listOrder ? 10 : -10) * stride,
      ArrowUp: current + (listOrder ? -stride : stride), ArrowDown: current + (listOrder ? stride : -stride),
      ArrowRight: current + direction * stride, ArrowLeft: current - direction * stride,
    }
    const next = targets[event.key]
    if (typeof next !== "number") return
    event.preventDefault()
    event.stopPropagation()
    change(missing && event.key !== "End" ? min : next, "keyboard")
  }
  const props = {
    tabIndex: stop ? -1 : 0, "aria-label": label, "aria-disabled": stop,
    "aria-valuemin": min, "aria-valuemax": max, "aria-valuetext": formatValue(current),
    onKeyDown, onPointerDown(event: Pointer) {
      if (stop || event.button !== 0 || !event.isPrimary) return
      event.currentTarget.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
    },
  }
  return { props, stop, change, snap, current, ratio: max > min ? (current - min) / (max - min) : 0 }
}

function RulerSlider({ divisions = 20, ...slider }: RulerSliderProps) {
  const count = Math.round(limit(divisions, 1, 100))
  return (
    <div data-slot="ruler-slider" className="flex min-w-0 flex-col gap-1">
      <div aria-hidden="true" className="flex flex-wrap justify-between gap-1 text-sm tabular-nums">
        <span>{slider["aria-label"]}</span><strong>{slider.formatValue?.(slider.value) ?? slider.value}</strong>
      </div>
      <div aria-hidden="true" className="flex items-end justify-between px-2.5">
        {Array.from({ length: count + 1 }, (_, i) =>
          <span key={i} className={cn("w-px bg-ink-mute", i % 5 === 0 || i === count ? "h-4" : "h-2")} />)}
      </div>
      <Slider {...slider} />
      <div aria-hidden="true" className="flex justify-between gap-1 text-xs text-ink-soft tabular-nums">
        <span>{slider.min}</span><span>{slider.max}</span>
      </div>
    </div>
  )
}

/** Turn through 270 degrees. Release the pointer and start anywhere on the rim to continue at an end stop. */
function RotaryDial(input: RotaryDialProps) {
  const range = useRange(input)
  const drag = React.useRef<{ id: number; angle: number; sweep: number } | null>(null)
  function turn(event: Pointer) {
    const active = drag.current
    if (!active || active.id !== event.pointerId || range.stop) return
    const angle = pointerAngle(event, rtl(event.currentTarget) ? -1 : 1)
    if (angle === undefined) return
    active.sweep = limit(active.sweep + ((angle - active.angle + 540) % 360) - 180, 0, 270)
    active.angle = angle
    range.change(input.min + active.sweep / 270 * (input.max - input.min))
  }
  const release = (event: Pointer) => { if (drag.current?.id === event.pointerId) drag.current = null }
  return (
    <div role="slider" aria-valuenow={range.current} {...range.props} data-slot="rotary-dial" className={cn("relative mx-auto grid aspect-square w-full max-w-48 touch-none place-items-center rounded-full select-none", FOCUS_RING, range.stop ? "opacity-50" : "cursor-grab active:cursor-grabbing")}
      onPointerDown={event => {
        if (!event.isPrimary) { drag.current = null; return }
        if (range.stop || event.button !== 0) return
        const angle = pointerAngle(event, rtl(event.currentTarget) ? -1 : 1)
        if (angle === undefined) return
        range.props.onPointerDown(event)
        drag.current = { id: event.pointerId, angle, sweep: limit((angle + 360) % 360 - 45, 0, 270) }
        turn(event)
      }} onPointerMove={turn} onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full rtl:-scale-x-100">
        {Array.from({ length: 31 }, (_, i) =>
          <path key={i} transform={`rotate(${i * 9 - 135} 50 50)`} d={i % 5 ? "M50 3v3" : "M50 2v6"} className={i <= range.ratio * 30 ? "stroke-accent-mark" : "stroke-control-edge"} />)}
        <circle cx="50" cy="50" r="39" className="fill-raised stroke-line" />
        <path transform={`rotate(${range.ratio * 270 - 135} 50 50)`} d="M50 14v9" strokeWidth="3" strokeLinecap="round" className="stroke-accent-mark" />
      </svg>
      <span className="relative max-w-[60%] text-center text-lg font-semibold wrap-anywhere tabular-nums">{range.props["aria-valuetext"]}</span>
    </div>
  )
}

function Rating({ max = 5, ...input }: RatingProps) {
  const total = Math.round(limit(max, 1, 10))
  const range = useRange({ ...input, min: 0, max: total })
  const [preview, setPreview] = React.useState<number>()
  const at = (event: Pointer) => range.snap(Math.ceil(fraction(event) * total / (input.step || 1)) * (input.step || 1))
  const shown = range.stop ? range.current : preview ?? range.current
  return (
    <div data-slot="rating" className="flex min-w-0 flex-wrap items-center gap-2">
      <div role="slider" aria-valuenow={range.current} {...range.props} className={cn("inline-flex min-h-11 max-w-full touch-pan-y items-center rounded-sm select-none", FOCUS_RING, range.stop ? "opacity-50" : "cursor-pointer")}
        onKeyDown={event => { setPreview(undefined); range.props.onKeyDown(event) }}
        onPointerMove={event => { if (!range.stop && event.isPrimary) setPreview(at(event)) }}
        onPointerLeave={() => setPreview(undefined)} onPointerCancel={() => setPreview(undefined)}
        onPointerUp={event => {
          if (event.isPrimary && event.currentTarget.hasPointerCapture(event.pointerId)) range.change(at(event))
          setPreview(undefined)
        }}>
        {Array.from({ length: total }, (_, i) =>
          <span key={i} aria-hidden="true" className="relative grid aspect-square w-9 min-w-0 text-control-edge [&_[data-icon]]:size-full">
            <Icon name="favorite" className="size-full" />
            <span className="absolute inset-0 grid text-accent-mark [clip-path:inset(0_var(--cut)_0_0)] rtl:[clip-path:inset(0_0_0_var(--cut))] [&_svg]:fill-current" style={{ "--cut": (1 - limit(shown - i, 0, 1)) * 100 + "%" } as React.CSSProperties }>
              <Icon name="favorite" className="size-full" />
            </span>
          </span>)}
      </div>
      <span className="text-sm tabular-nums" aria-hidden="true">{input.formatValue?.(shown) ?? shown} / {total}</span>
    </div>
  )
}

function ImageCompare({ before, after, ratio = "photo", formatValue = n => n + "%", ...input }: ImageCompareProps) {
  const descriptions = React.useId()
  const range = useRange({ ...input, min: 0, max: 100, formatValue })
  const drag = React.useRef<{ pointer: number; x: number; y: number; active: boolean } | null>(null)
  function update(event: Pointer, release = false) {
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
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 grid w-0.5 place-content-center bg-white outline-1 outline-black/80" style={{ insetInlineStart: `clamp(0px, ${range.current}%, 100% - 2px)` }}>
          <span className="flex size-9 items-center justify-center rounded-full bg-raised text-ink shadow-md"><Icon name="back" /><Icon name="chevron" className="rtl:-scale-x-100" /></span>
        </span>
      </div>
      <div id={descriptions} className="flex justify-between gap-2 text-xs text-ink-soft"><span>{before.alt} · {range.current}%</span><span>{after.alt} · {Number((100 - range.current).toPrecision(12))}%</span></div>
    </div>
  )
}

export type WheelPickerProps = {
  "aria-label": string
  options: readonly { label: string; value: string }[]
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
}

/** Discrete values snap to the centre. Clicking a neighbour or pressing an arrow makes the same choice. */
function WheelPicker({ options, value, onValueChange, disabled, "aria-label": label }: WheelPickerProps) {
  const id = React.useId()
  const list = React.useRef<HTMLDivElement>(null)
  const index = options.findIndex(item => item.value === value)
  const range = useRange({ min: 0, max: options.length - 1, value: index, disabled,
    "aria-label": label, onValueChange: i => { if (options[i]) onValueChange(options[i].value) } }, true)
  React.useLayoutEffect(() => {
    const node = list.current!
    const row = node.children[Math.max(0, index)] as HTMLElement | undefined
    if (row) node.scrollTop = row.offsetTop - (node.clientHeight - row.offsetHeight) / 2
  }, [index, options.length])
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(timer.current), [value, disabled, options])
  return (
    <div data-slot="wheel-picker" className="relative min-w-0">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/3 h-1/3 rounded-md bg-selected" />
      <div role="listbox" aria-label={label} aria-disabled={range.stop} aria-activedescendant={index >= 0 ? id + index : undefined}
        ref={list} tabIndex={range.stop ? -1 : 0} onKeyDown={range.props.onKeyDown}
        className={cn("relative h-[8.25rem] snap-y snap-mandatory overscroll-y-contain rounded-md py-11 text-center select-none", FOCUS_RING, range.stop ? "overflow-hidden opacity-50" : "overflow-y-auto")}
        onScroll={event => {
          const node = event.currentTarget
          clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            if (node.clientHeight) range.change(Math.round(3 * node.scrollTop / node.clientHeight))
          }, 120)
        }}>
        {options.map((option, i) => <button key={option.value} type="button" disabled={range.stop} tabIndex={-1} id={id + i} role="option" aria-selected={i === index}
          className="block h-11 w-full cursor-pointer snap-center truncate px-3 text-center leading-[2.75rem] text-ink-soft aria-selected:font-semibold aria-selected:text-ink"
          onClick={() => {
            clearTimeout(timer.current)
            list.current?.focus({ preventScroll: true })
            if (i !== index) range.change(i)
          }}>{option.label}</button>)}
      </div>
    </div>
  )
}

export { RotaryDial, RulerSlider, Rating, WheelPicker, ImageCompare }
