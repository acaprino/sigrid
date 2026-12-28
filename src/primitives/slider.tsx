// Single-thumb range slider on Ark UI (`@ark-ui/react/slider`): a round 6px track in `control-edge` (3:1 on every
// surface, WCAG 1.4.11), the filled range up to the value, and a round 20px thumb with a 2px border centred on the
// track. The accent marks the fill and thumb border. The thumb's area is 44px with a coarse pointer.
// Behaviour: Ark UI's Slider, one thumb (`role="slider"`): Left and Right move by `step`, PageUp and PageDown by ten
// steps, Home and End go to the ends; Up and Down grow and shrink it, as the ARIA pattern has it. Written from the right
// (the direction Ark is given, `DirectionProvider`) the slider fills from the right and Left grows it. The optional
// readout follows a drag directly. Only the grip grows with the detent movement.
import * as React from "react"
import { ownColorAttrs } from "../internal/own-color"
import { Slider as SliderPrimitive } from "@ark-ui/react/slider"
import { cn } from "../lib/utils"
import { resendKey } from "../lib/keys"
import { FOCUS_RING } from "../lib/focus"
import { useInteractionBridge, type InteractionSource } from "../internal/interaction"
import { OverlayPortal } from "../internal/portal"

const SLIDER_DETENT_MS = 45

export type SliderProps = {
  /** Optional id passed by `FormField` so Ark's root is recognized as a non-labelable control group. */
  id?: string | undefined
  value: number
  /** Called with each value while the thumb moves. */
  onValueChange: (value: number) => void
  min: number
  max: number
  /** The distance between two values. Default 1. */
  step?: number | undefined
  /** The name of the slider for screen readers. */
  "aria-label": string
  /** Optional IDs of helper or error notes forwarded to the focusable slider thumb. */
  "aria-describedby"?: string | undefined
  /** Marks the focusable slider thumb invalid when paired with a `FormField` error. */
  "aria-invalid"?: boolean | "true" | "false" | undefined
  /** Emit step feedback on the interaction bridge. Default true. */
  feedback?: boolean | undefined
  /** A value with its unit, announced when the thumb moves. */
  formatValue?: ((value: number) => string) | undefined
  /** Show the value above the thumb during a drag, using formatValue when supplied. Default false. */
  valueBubble?: boolean | undefined
  disabled?: boolean | undefined
  className?: string | undefined
  /**
   * A colour of its own, in place of the accent: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. Absent, or not a colour: the accent.
   */
  color?: string | undefined
}

/**
 * Up and Down grow and shrink the value: sent again from the thumb as the arrow Ark knows for that, which is Left for
 * growing where the slider is written from the right (Ark reads its arrows in its own `dir`, the one on the thumb).
 */
function vertical(event: React.KeyboardEvent<HTMLDivElement>) {
  const rtl = event.currentTarget.dir === "rtl"
  const key = event.key === "ArrowUp" ? (rtl ? "ArrowLeft" : "ArrowRight") : event.key === "ArrowDown" ? (rtl ? "ArrowRight" : "ArrowLeft") : undefined
  if (!key) return
  event.preventDefault()
  event.stopPropagation()
  resendKey(event.currentTarget, key, event)
}

/** Keep the readout clear of the touch target, even inside a clipped or scrolling panel. */
function ValueBubble({ thumb, value }: { thumb: React.RefObject<HTMLDivElement | null>; value: string | number }) {
  const bubble = React.useRef<HTMLSpanElement>(null)
  const place = React.useCallback(() => {
    const node = bubble.current
    const grip = thumb.current
    if (!node?.parentElement || !grip?.parentElement) return
    // A desktop frame or scaled preview supplies its own containing block for fixed overlays.
    const frame = node.parentElement.getBoundingClientRect()
    if (!frame.width || !frame.height) return
    const handle = grip.getBoundingClientRect()
    const control = grip.parentElement.getBoundingClientRect()
    const { width, height } = node.getBoundingClientRect()
    const edge = 8 * frame.width / node.parentElement.clientWidth
    const root = node.ownerDocument.documentElement
    const viewport = node.ownerDocument.defaultView?.visualViewport
    const vx = viewport?.offsetLeft ?? 0
    const vy = viewport?.offsetTop ?? 0
    const left = Math.max(frame.left, vx) + edge
    const right = Math.min(frame.right, vx + (viewport?.width ?? root.clientWidth)) - edge
    const x = Math.max(left, Math.min(handle.left + (handle.width - width) / 2, right - width))
    const top = Math.max(frame.top, vy)
    const bottom = Math.min(frame.bottom, vy + (viewport?.height ?? root.clientHeight))
    const above = control.top - top
    const below = bottom - control.bottom
    const preferred = above >= height + edge || above >= below ? control.top - height - edge : control.bottom + edge
    const y = Math.max(top, Math.min(preferred, bottom - height))
    node.style.left = (x - frame.left) / frame.width * 100 + "%"
    node.style.top = (y - frame.top) / frame.height * 100 + "%"
  }, [thumb])
  React.useLayoutEffect(place)
  React.useLayoutEffect(() => {
    const control = thumb.current?.parentElement
    const frame = bubble.current?.parentElement
    const view = control?.ownerDocument.defaultView
    if (!control || !frame || !view) return
    const abort = new AbortController()
    const observer = new ResizeObserver(place)
    observer.observe(control)
    observer.observe(frame)
    view.addEventListener("scroll", place, { signal: abort.signal, capture: true })
    view.visualViewport?.addEventListener("resize", place, { signal: abort.signal })
    view.visualViewport?.addEventListener("scroll", place, { signal: abort.signal })
    return () => { abort.abort(); observer.disconnect() }
  }, [thumb, place])
  return (
    <span data-part="positioner" className="pointer-events-none fixed inset-0">
      <span ref={bubble} data-slot="slider-value-bubble" aria-hidden="true"
        className="absolute w-max max-w-[min(--spacing(80),calc(100%_-_1rem))] rounded-md bg-ink px-3 py-1 text-xs leading-4 font-medium text-paper tabular-nums shadow-sm select-none wrap-anywhere forced-colors:border">
        {value}
      </span>
    </span>
  )
}

function Slider({ id, value, onValueChange, min, max, step = 1, disabled, className, color, feedback = true, formatValue, valueBubble, ...aria }: SliderProps) {
  const bridge = useInteractionBridge()
  const thumb = React.useRef<HTMLDivElement>(null)
  const sourceRef = React.useRef<InteractionSource>("pointer")
  const lastDetentAt = React.useRef(0)

  return (
    <SliderPrimitive.Root
      {...(id !== undefined ? { id } : {})}
      data-slot="slider"
      data-swipe-own=""
      {...ownColorAttrs(color)}
      value={[value]}
      getAriaValueText={formatValue && (details => formatValue(details.value))}
      min={min}
      max={max}
      step={step}
      {...(disabled !== undefined ? { disabled } : {})}
      onPointerDown={() => {
        sourceRef.current = "pointer"
      }}
      onValueChange={(details) => {
        const next = details.value[0]
        if (next === undefined || next === value) return
        onValueChange(next)
        if (!bridge || !feedback) return
        const now = Date.now()
        if (next === min || next === max || now - lastDetentAt.current >= SLIDER_DETENT_MS) {
          lastDetentAt.current = now
          bridge.emit({ kind: "detent", source: sourceRef.current, tone: "detent", label: aria["aria-label"] })
        }
      }}
      className={cn("relative isolate flex w-full touch-none flex-col data-[disabled]:opacity-50", className)}
    >
      {/* Ark names the thumb by its label part (`aria-labelledby`): the name is that part, kept out of sight. */}
      <SliderPrimitive.Label className="sr-only">{aria["aria-label"]}</SliderPrimitive.Label>
      <SliderPrimitive.Control data-slot="slider-control" className="relative inline-flex min-h-5 w-full items-center pointer-coarse:min-h-11">
        <SliderPrimitive.Track data-slot="slider-track" className="h-1.5 flex-1 overflow-hidden rounded-full bg-control-edge">
          <SliderPrimitive.Range data-slot="slider-range" className="h-full rounded-[inherit] bg-accent-mark" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          ref={thumb}
          index={0}
          data-slot="slider-thumb"
          {...(aria["aria-describedby"] !== undefined ? { "aria-describedby": aria["aria-describedby"] } : {})}
          {...(aria["aria-invalid"] !== undefined ? { "aria-invalid": aria["aria-invalid"] } : {})}
          onKeyDownCapture={(event) => {
            sourceRef.current = "keyboard"
            vertical(event)
          }}
          className={cn("top-1/2 z-2 size-5 -translate-y-1/2 rounded-full border-2 border-accent-mark bg-paper hover:border-accent-mark-hover active:border-accent-mark-active data-[dragging]:border-accent-mark-active data-disabled:hover:border-accent-mark data-disabled:active:border-accent-mark after:absolute after:-inset-1 after:content-[''] pointer-coarse:after:-inset-3.5", FOCUS_RING)}
        >
          <SliderPrimitive.HiddenInput />
        </SliderPrimitive.Thumb>
        {valueBubble && !disabled && <SliderPrimitive.Context>{slider => {
          if (!slider.dragging) return null
          const current = slider.getThumbValue(0)
          return <OverlayPortal kind="hint"><ValueBubble thumb={thumb} value={formatValue?.(current) ?? current} /></OverlayPortal>
        }}</SliderPrimitive.Context>}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
