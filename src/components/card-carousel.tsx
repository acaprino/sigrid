// A horizontal deck of cards browsed one at a time without discarding them: featured items, event invites, photo
// stacks or previews. Two calm visual arrangements built on Sigrid's surfaces and shadows (no blur, no gradients,
// no autoplay loop): `fan` (default) shows the previous and next cards peeking tilted on either side of the active
// card; `stack` layers up to two upcoming cards behind the front card like a physical deck.
// Four ways to move, all the same navigation: drag the active card left or right (or flick it); click a peeking
// neighbour card; press Left, Right, Home or End with the active card in focus (mirroring in RTL); or press the
// Previous and Next buttons below the stage, which stay in their places (R14) and are disabled at the ends when
// `loop` is false.
// The app may control which card is active (`index` + `onIndexChange`) or let the carousel hold it (`defaultIndex`).
// The front card follows the finger at once (rubber-banding at a non-looping edge) and lifts to `shadow-float` while
// dragged; releasing glides the cards into place on Sigrid's calm spring only when motion is on (`animated` or
// `MotionProvider`) and reduced motion is off.
import * as React from "react"
import { Icon } from "../icons"
import { useInteractionBridge, type InteractionSource } from "../internal/interaction"
import { useMotionAllowed } from "../internal/motion"
import { captureSwipe, ownsSwipe, releaseSwipe, usePinchCancel } from "../internal/gesture-target"
import { MOTION_RESIST, rubberBand } from "../internal/motion-registry"
import { FOCUS_RING } from "../lib/focus"
import { cn, isEmptyNode } from "../lib/utils"
import { Button } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"
import { useWords } from "../words"
import { SWIPE_DISTANCE_PX, SWIPE_FLICK } from "../internal/card-swipe"

/** Visual arrangement of cards in a `CardCarousel`: fanned side peek (`fan`, default) or stacked pile (`stack`). */
export type CardCarouselLayout = "fan" | "stack"

export type CardCarouselProps<T> = {
  /** Accessible name of the carousel («Upcoming invites», «Team photos»). */
  "aria-label": string
  /** Cards to browse, in order. */
  items: readonly T[]
  /** Stable unique key for each card. */
  getKey: (item: T) => string
  /** Accessible title of each card, read by screen readers. */
  getLabel: (item: T) => string
  /** Renders one card's content; `current` is true for the active front card. */
  children: (item: T, state: { index: number; current: boolean }) => React.ReactNode
  /** Visual arrangement: `fan` (default, previous and next peeking tilted at the sides) or `stack` (upcoming cards layered behind). */
  layout?: CardCarouselLayout | undefined
  /** Controlled 0-based active card index. */
  index?: number | undefined
  /** Initial 0-based active card index when uncontrolled. Default 0. */
  defaultIndex?: number | undefined
  /** Called whenever the active card changes via drag, neighbour click, keyboard or buttons. */
  onIndexChange?: ((index: number) => void) | undefined
  /** Wrap past the last card back to the first and vice versa. Default true. */
  loop?: boolean | undefined
  /** Show the Previous / count / Next controls bar below the stage (R14). Default true. */
  showControls?: boolean | undefined
  /** What takes the stage's place when `items` is empty. Absent: the toolkit's words. */
  empty?: React.ReactNode
  /** Glide cards on Sigrid's calm spring when switching or releasing. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

type CardSlot = "prev" | "active" | "next" | "back"
type VisibleCard = { index: number; slot: CardSlot }
type DragState = { id: number; x0: number; y0: number; t: number; x: number; speed: number; locked: boolean; dirSign: number }
type DragOffset = { x: number; y: number; dirSign: number }

const DETENT_HYSTERESIS_PX = 12
const CARD_SURFACE = "col-start-1 row-start-1 flex w-full max-w-72 min-w-0 flex-col gap-3 rounded-lg bg-raised p-4 text-sm text-ink"

/** Clamps or wraps an index against `total` items. */
export function resolveCarouselIndex(next: number, total: number, loop: boolean): number {
  if (total <= 0) return 0
  if (loop) return ((next % total) + total) % total
  return Math.min(total - 1, Math.max(0, next))
}

/**
 * Computes the distinct visible card indices and visual slots for a carousel layout without duplicating keys when
 * `total` is small (1 or 2 cards).
 */
export function carouselVisibleCards(active: number, total: number, layout: CardCarouselLayout, loop: boolean): VisibleCard[] {
  if (total <= 0) return []
  const current = resolveCarouselIndex(active, total, loop)
  if (total === 1) return [{ index: 0, slot: "active" }]

  if (layout === "stack") {
    const out: VisibleCard[] = [{ index: current, slot: "active" }]
    const second = current + 1 < total ? current + 1 : loop ? 0 : -1
    if (second >= 0 && second !== current) out.push({ index: second, slot: "next" })
    const third = second >= 0 ? (second + 1 < total ? second + 1 : loop ? 0 : -1) : -1
    if (third >= 0 && third !== current && third !== second) out.push({ index: third, slot: "back" })
    return out
  }

  // `fan`: with 2 cards show only one distinct neighbour so no React key repeats.
  if (total === 2) {
    return current === 0
      ? [{ index: 0, slot: "active" }, { index: 1, slot: "next" }]
      : [{ index: 0, slot: "prev" }, { index: 1, slot: "active" }]
  }

  const out: VisibleCard[] = []
  const prev = current > 0 ? current - 1 : loop ? total - 1 : -1
  if (prev >= 0) out.push({ index: prev, slot: "prev" })
  out.push({ index: current, slot: "active" })
  const next = current < total - 1 ? current + 1 : loop ? 0 : -1
  if (next >= 0) out.push({ index: next, slot: "next" })
  return out
}

function fanStyle(slot: CardSlot, offset: DragOffset | null): React.CSSProperties {
  if (slot === "active") {
    if (!offset) return { translate: "0px 0px", rotate: "0deg", scale: "1", opacity: 1 }
    return { translate: `${offset.x}px ${offset.y}px`, rotate: `${(offset.x / 28).toFixed(2)}deg`, scale: "1", opacity: 1 }
  }
  const progress = offset ? Math.min(1, Math.abs(offset.x) / SWIPE_DISTANCE_PX) : 0
  const logicalX = offset ? offset.x * offset.dirSign : 0
  const pulling = (slot === "next" && logicalX < 0) || (slot === "prev" && logicalX > 0) ? progress : 0
  const side = slot === "prev" ? -1 : 1
  const pct = Number((28 * (1 - pulling * 0.45)).toFixed(2))
  const y = Number((8 * (1 - pulling)).toFixed(2))
  const deg = Number((7 * (1 - pulling * 0.6)).toFixed(2))
  const scale = Number((0.9 + pulling * 0.08).toFixed(4))
  const opacity = Number((0.82 + pulling * 0.16).toFixed(3))
  return {
    translate: `calc(var(--carousel-dir, 1) * ${side * pct}%) ${y}px`,
    rotate: `calc(var(--carousel-dir, 1) * ${side * deg}deg)`,
    scale: String(scale),
    opacity,
  }
}

function stackCardStyle(slot: CardSlot, offset: { x: number; y: number } | null): React.CSSProperties {
  if (slot === "active") {
    if (!offset) return { translate: "0px 0px", rotate: "0deg", scale: "1", opacity: 1 }
    return { translate: `${offset.x}px ${offset.y}px`, rotate: `${(offset.x / 26).toFixed(2)}deg`, scale: "1", opacity: 1 }
  }
  const depth = slot === "next" ? 1 : 2
  const progress = offset ? Math.min(1, Math.abs(offset.x) / SWIPE_DISTANCE_PX) : 0
  const step = depth - progress
  const x = Number((step * 12).toFixed(2))
  const y = Number((step * 8).toFixed(2))
  const scale = Number((1 - step * 0.05).toFixed(4))
  const opacity = Number(Math.min(1, 1 - step * 0.1 - (depth === 2 ? (1 - progress) * 0.02 : 0)).toFixed(3))
  return {
    translate: `calc(var(--carousel-dir, 1) * ${x}px) ${y}px`,
    rotate: "0deg",
    scale: String(scale),
    opacity,
  }
}

/** A horizontal card carousel browsed by drag, neighbour tap, keyboard arrows or fixed controls, in `fan` or `stack` layout. */
export function CardCarousel<T>({
  "aria-label": ariaLabel,
  items,
  getKey,
  getLabel,
  children,
  layout = "fan",
  index: controlled,
  defaultIndex = 0,
  onIndexChange,
  loop = true,
  showControls = true,
  empty,
  animated,
  className,
}: CardCarouselProps<T>) {
  const words = useWords().carousel
  const motionAllowed = useMotionAllowed(animated)
  const bridge = useInteractionBridge()
  const total = items.length

  const [uncontrolled, setUncontrolled] = React.useState(() => resolveCarouselIndex(defaultIndex, total, loop))
  const active = resolveCarouselIndex(controlled ?? uncontrolled, total, loop)
  const [offset, setOffset] = React.useState<DragOffset | null>(null)
  const [navigated, setNavigated] = React.useState(false)

  const activeCardRef = React.useRef<HTMLDivElement>(null)
  const dragRef = React.useRef<DragState | null>(null)
  const armedRef = React.useRef<-1 | 1 | null>(null)
  const transferFocusRef = React.useRef(false)
  const prevActiveRef = React.useRef(active)

  // Keep keyboard focus on the newly active card when stepping via arrow keys, Home or End.
  React.useLayoutEffect(() => {
    if (prevActiveRef.current === active) return
    prevActiveRef.current = active
    dragRef.current = null
    armedRef.current = null
    setOffset(null)
    if (transferFocusRef.current) {
      transferFocusRef.current = false
      activeCardRef.current?.focus({ preventScroll: true })
    }
  }, [active])

  const canPrev = total > 1 && (loop || active > 0)
  const canNext = total > 1 && (loop || active < total - 1)

  const goTo = React.useCallback(
    (targetIndex: number, source: InteractionSource, keepFocus = false) => {
      if (total <= 1) return
      const resolved = resolveCarouselIndex(targetIndex, total, loop)
      if (resolved === active) return
      transferFocusRef.current = keepFocus
      setNavigated(true)
      setOffset(null)
      if (controlled === undefined) setUncontrolled(resolved)
      const nextItem = items[resolved]
      if (nextItem !== undefined) {
        bridge?.emit({ kind: "commit", source, tone: "commit", label: getLabel(nextItem) })
      }
      onIndexChange?.(resolved)
    },
    [active, bridge, controlled, getLabel, items, loop, onIndexChange, total],
  )

  const watchPinch = usePinchCancel()
  const finishDrag = (event: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    const held = dragRef.current
    if (!held || held.id !== event.pointerId) return
    dragRef.current = null
    armedRef.current = null
    if (held.locked) releaseSwipe(event.currentTarget, held.id)

    const far = Math.abs(held.x) >= SWIPE_DISTANCE_PX
    const speed = event.timeStamp - held.t <= SWIPE_FLICK.within ? held.speed : 0
    const flick = Math.abs(held.x) >= SWIPE_FLICK.distance && Math.abs(speed) >= SWIPE_FLICK.speed && Math.sign(speed) === Math.sign(held.x)

    if (commit && held.locked && (far || flick)) {
      const step = held.x * held.dirSign < 0 ? 1 : -1
      const allowed = step > 0 ? canNext : canPrev
      if (allowed) {
        goTo(active + step, "pointer")
        return
      }
    }
    setOffset(null)
  }

  const visible = carouselVisibleCards(active, total, layout, loop)
  const dragging = offset !== null
  const currentItem = items[active]

  return (
    <section
      data-slot="card-carousel"
      data-layout={layout}
      data-dragging={dragging ? "" : undefined}
      data-motion-mode={motionAllowed ? "on" : "off"}
      role="region"
      aria-roledescription={words.roleDescription}
      aria-label={ariaLabel}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <div
        data-slot="card-carousel-stage"
        className={cn(
          "relative isolate grid min-w-0 place-items-center overflow-x-clip py-4",
          layout === "fan" ? "px-6 md:px-14" : "px-4 pb-6",
        )}
      >
        {total === 0 ? (
          <div data-slot="card-carousel-empty" className="col-start-1 row-start-1 flex flex-col items-center justify-center p-4 text-sm text-ink-mute">
            {isEmptyNode(empty) ? words.empty : empty}
          </div>
        ) : (
          visible.map(({ index: itemIndex, slot }) => {
            const item = items[itemIndex]!
            const isCurrent = slot === "active"
            const cardStyle = layout === "fan" ? fanStyle(slot, offset) : stackCardStyle(slot, offset)
            const zClass = isCurrent ? "z-20" : slot === "back" ? "z-0" : "z-10"

            if (!isCurrent) {
              return (
                <div
                  key={getKey(item)}
                  data-slot="card-carousel-card"
                  data-position={slot}
                  aria-hidden="true"
                  tabIndex={-1}
                  style={cardStyle}
                  onClick={() => goTo(itemIndex, "pointer")}
                  className={cn(CARD_SURFACE, zClass, "shadow-xs select-none", layout === "stack" && "origin-bottom")}
                >
                  <div inert className="pointer-events-none flex min-w-0 flex-col gap-3">
                    {children(item, { index: itemIndex, current: false })}
                  </div>
                </div>
              )
            }

            return (
              <div
                key={getKey(item)}
                ref={activeCardRef}
                data-slot="card-carousel-card"
                data-position="active"
                role="group"
                aria-roledescription={words.cardRoleDescription}
                aria-label={words.card(active + 1, total, getLabel(item))}
                aria-keyshortcuts="ArrowLeft ArrowRight Home End"
                tabIndex={0}
                style={cardStyle}
                className={cn(
                  CARD_SURFACE,
                  zClass,
                  "relative select-none",
                  total > 1 && "touch-pan-y touch-pinch-zoom",
                  total > 1 ? (dragging ? "cursor-grabbing shadow-float" : "cursor-grab shadow-sm") : "shadow-sm",
                  FOCUS_RING,
                )}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
                  const isRtl = typeof getComputedStyle === "function" && getComputedStyle(event.currentTarget).direction === "rtl"
                  const nextKey = isRtl ? "ArrowLeft" : "ArrowRight"
                  const prevKey = isRtl ? "ArrowRight" : "ArrowLeft"
                  if (event.key === nextKey && canNext) {
                    event.preventDefault()
                    goTo(active + 1, "keyboard", true)
                  } else if (event.key === prevKey && canPrev) {
                    event.preventDefault()
                    goTo(active - 1, "keyboard", true)
                  } else if (event.key === "Home" && active !== 0) {
                    event.preventDefault()
                    goTo(0, "keyboard", true)
                  } else if (event.key === "End" && active !== total - 1) {
                    event.preventDefault()
                    goTo(total - 1, "keyboard", true)
                  }
                }}
                onPointerDown={(event) => {
                  if (total <= 1 || dragRef.current || event.isPrimary === false || event.button !== 0) return
                  if (ownsSwipe(event.target) || (event.target instanceof Element && event.target.closest("summary, [role='button']"))) return
                  armedRef.current = null
                  watchPinch(event, () => {
                    dragRef.current = null
                    armedRef.current = null
                    setOffset(null)
                  })
                  const dirSign = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1
                  dragRef.current = { id: event.pointerId, x0: event.clientX, y0: event.clientY, t: event.timeStamp, x: 0, speed: 0, locked: false, dirSign }
                }}
                onPointerMove={(event) => {
                  const held = dragRef.current
                  if (!held || held.id !== event.pointerId) return
                  const rawX = event.clientX - held.x0
                  const rawY = event.clientY - held.y0
                  if (!held.locked) {
                    if (Math.abs(rawX) < 8 && Math.abs(rawY) < 8) return
                    if (Math.abs(rawY) >= Math.abs(rawX)) {
                      dragRef.current = null
                      return
                    }
                    held.locked = true
                    captureSwipe(event.currentTarget, held.id)
                  }
                  const step: -1 | 1 = rawX * held.dirSign < 0 ? 1 : -1
                  const blocked = (step > 0 && !canNext) || (step < 0 && !canPrev)
                  const x = blocked ? rubberBand(rawX, 0, SWIPE_DISTANCE_PX, MOTION_RESIST.edge) : rawX
                  const elapsed = event.timeStamp - held.t
                  if (elapsed > 0) held.speed = (x - held.x) / elapsed
                  held.x = x
                  held.t = event.timeStamp

                  const absX = Math.abs(x)
                  const nextArmed: -1 | 1 | null =
                    !blocked && absX >= SWIPE_DISTANCE_PX
                      ? step
                      : absX < SWIPE_DISTANCE_PX - DETENT_HYSTERESIS_PX
                        ? null
                        : armedRef.current
                  if (nextArmed !== armedRef.current) {
                    armedRef.current = nextArmed
                    if (nextArmed !== null) {
                      bridge?.emit({
                        kind: "detent",
                        source: "pointer",
                        tone: "detent",
                        label: nextArmed > 0 ? words.next : words.previous,
                      })
                    }
                  }
                  setOffset({ x, y: rawY / 6, dirSign: held.dirSign })
                }}
                onPointerUp={(event) => finishDrag(event, true)}
                onPointerCancel={(event) => finishDrag(event, false)}
                onLostPointerCapture={(event) => {
                  if (event.target === event.currentTarget) finishDrag(event, false)
                }}
              >
                {children(item, { index: itemIndex, current: true })}
              </div>
            )
          })
        )}
      </div>

      {showControls ? (
        <div data-slot="card-carousel-controls" className="flex items-center justify-center gap-3">
          <Tooltip label={words.previous} side="top" animated={animated}>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={words.previous}
              disabled={!canPrev}
              animated={animated}
              onClick={() => goTo(active - 1, "pointer")}
            >
              <Icon name="back" />
            </Button>
          </Tooltip>
          <span data-slot="card-carousel-count" aria-hidden="true" className="min-w-12 text-center text-xs text-ink-mute tabular-nums">
            {total > 0 ? words.count(active + 1, total) : "0"}
          </span>
          <Tooltip label={words.next} side="top" animated={animated}>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={words.next}
              disabled={!canNext}
              animated={animated}
              onClick={() => goTo(active + 1, "pointer")}
            >
              {/* `chevron` is not in the stylesheet's list of glyphs mirrored under RTL (rotated disclosure chevrons and
                  call sites that mirror it themselves would turn wrong), so it is mirrored here, as `back` is there. */}
              <Icon name="chevron" className="rtl:-scale-x-100" />
            </Button>
          </Tooltip>
        </div>
      ) : null}

      <span role="status" data-slot="card-carousel-status" className="sr-only">
        {navigated && currentItem !== undefined ? words.card(active + 1, total, getLabel(currentItem)) : ""}
      </span>
    </section>
  )
}
