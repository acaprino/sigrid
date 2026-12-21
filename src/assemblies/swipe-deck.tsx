// A deck of cards decided one at a time, each to one of two sides: keep or skip, approve or refuse, now or later.
// One card, one decision: nothing else on the screen asks for attention while a pile is sorted.
// Three ways to decide, all the same decision: drag the card past a third of the way (or flick it) and let go; press
// the left or right arrow with the card in focus; or press one of the two buttons under the deck, which are always
// there and never move (R14), so nothing depends on a gesture. While the card is dragged toward either side, the word
// of that side fades in and locks at full contrast once letting go would decide it.
// The deck keeps nothing: the app holds the cards (`items`, the first is on top) and takes the decided one out when
// `onSwipe` tells it; to take a decision back it puts the card first again (an `Undo` in a notice, `Toasts`). A card
// the app leaves in comes back to its place.
// The app takes the card out as `onSwipe` runs, and puts it back if saving the decision fails: a card taken out
// later is seen once more at rest before it goes.
// By default (`layout="stack"`), up to two upcoming cards peek cleanly below the top card and rise smoothly as the
// front card is dragged; `layout="flat"` keeps the next card flush behind the top one. The front card lifts to
// `shadow-float` while held, follows the finger at once, leaves with a movement when thrown, and settles back when
// released early only when motion is on (`animated`, or `MotionProvider`).
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { captureSwipe, releaseSwipe, usePinchCancel } from "../internal/gesture-target"
import { FOCUS_TARGET } from "../internal/focus-target"
import { FOCUS_RING } from "../lib/focus"
import { Icon, type IconName } from "../icons"
import { useWords } from "../words"
import { useMotion, useMotionAllowed } from "../internal/motion"
import { useInteractionBridge, type InteractionSource } from "../internal/interaction"
import { Button } from "../primitives/button"
import { SWIPE_DISTANCE_PX, SWIPE_FLICK } from "../internal/card-swipe"

const SWIPE_DETENT_HYSTERESIS_PX = 12

/** The side a card was decided to. */
export type SwipeDirection = "left" | "right"

/** Visual arrangement of upcoming cards behind the top card: layered `stack` (default) or flush `flat`. */
export type SwipeDeckLayout = "stack" | "flat"

export type SwipeDeckProps<T> = {
  /** The cards still to decide; the first is on top. The app takes a card out when it is decided. */
  items: readonly T[]
  /** What tells a card from the others. */
  getKey: (item: T) => string
  /** The card's name for screen readers (its title). */
  getLabel: (item: T) => string
  /** What a card shows: laid out with the toolkit's parts (`Heading`, `Text`, `DescriptionList`). */
  children: (item: T) => React.ReactNode
  /** A card was decided: the app takes it out of `items` as this runs (and offers Undo in a notice), and puts it back if the decision could not be saved. */
  onSwipe: (item: T, direction: SwipeDirection) => void
  /** The name of the deck for screen readers («Requests to review»). */
  label: string
  /** What each side means, in a word or two («Skip», «Keep»): the buttons under the deck, and the word on a dragged card. */
  leftLabel: string
  rightLabel: string
  /** The icons of the two buttons. Default the two arrows. */
  leftIcon?: IconName | undefined
  rightIcon?: IconName | undefined
  /** Visual depth of upcoming cards behind the top card: `stack` (default, up to 2 cards peeking) or `flat`. */
  layout?: SwipeDeckLayout | undefined
  /** What takes the deck's place when no card is left (an `Empty`). Absent: the toolkit's words. */
  empty?: React.ReactNode
  /** No card can be decided (while a decision is being saved). */
  disabled?: boolean | undefined
  /** The thrown card leaves with a movement, and a card let go early comes back with one. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

// The surface of a `Card`: raised, layered shadow, no border (R4).
const CARD = "col-start-1 row-start-1 flex min-w-0 flex-col gap-3 rounded-lg bg-raised p-4 text-sm text-ink shadow-xs"
// The inverted tag of a hint (`Tooltip`).
const SIDE_WORD = "pointer-events-none absolute top-3 rounded-md bg-ink px-2 py-2 text-2xs font-semibold text-paper"
const INTERACTIVE = "button, a, input, textarea, select, summary, [role='button'], [contenteditable='true']"

type Drag = { id: number; touchPending: boolean; x0: number; y0: number; fromX: number; fromY: number; t: number; x: number; speed: number }

/** Interpolates vertical peek, scale and opacity for a background card (`depth` 1 or 2) as the front card is dragged. */
function stackStyle(depth: 1 | 2, progress: number): React.CSSProperties {
  const step = depth - progress
  const y = Number((step * 8).toFixed(2))
  const scale = Number((1 - step * 0.04).toFixed(4))
  const opacity = Number(Math.min(1, 1 - step * 0.08 - (depth === 2 ? (1 - progress) * 0.04 : 0)).toFixed(3))
  return { translate: `0px ${y}px`, scale: String(scale), opacity }
}

/** Progressive badge opacity once drag passes the flick distance, locking to 1 at the decision threshold. */
function sideWordOpacity(offsetX: number, side: SwipeDirection): number {
  const signed = side === "left" ? -offsetX : offsetX
  if (signed <= SWIPE_FLICK.distance) return 0
  if (signed >= SWIPE_DISTANCE_PX) return 1
  const span = SWIPE_DISTANCE_PX - SWIPE_FLICK.distance
  return Number((0.25 + 0.75 * ((signed - SWIPE_FLICK.distance) / span)).toFixed(3))
}

/** A deck of cards decided one at a time, to the left or to the right. */
function SwipeDeck<T>({
  items,
  getKey,
  getLabel,
  children,
  onSwipe,
  label,
  leftLabel,
  rightLabel,
  leftIcon = "moveLeft",
  rightIcon = "moveRight",
  layout = "stack",
  empty,
  disabled = false,
  animated,
  className,
}: SwipeDeckProps<T>) {
  const words = useWords().deck
  const motion = useMotion(animated)
  const motionAllowed = useMotionAllowed(animated)
  const bridge = useInteractionBridge()
  const top = items[0]
  const next = items[1]
  const back = layout === "stack" ? items[2] : undefined
  const topKey = top === undefined ? null : getKey(top)
  const card = React.useRef<HTMLDivElement>(null)
  const actions = React.useRef<HTMLDivElement>(null)
  const emptied = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const crossedSide = React.useRef<SwipeDirection | null>(null)
  const [offset, setOffset] = React.useState<{ x: number; y: number } | null>(null)
  // Nothing is announced before the first decision.
  const [decided, setDecided] = React.useState(false)
  const [revision, redraw] = React.useState(0)
  const busy = React.useRef(false)
  const release = React.useRef<(() => void) | null>(null)
  const focusOwner = React.useRef<"card" | "action" | null>(null)
  const settling = React.useRef<Animation | undefined>(undefined)
  React.useLayoutEffect(() => () => {
    settling.current?.cancel()
    settling.current = undefined
  }, [topKey, motion])
  const live = React.useRef(true)
  React.useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  // The card on top as it is now, for a decision that ends after a movement.
  const now = React.useRef({ topKey, onSwipe })
  React.useLayoutEffect(() => { now.current = { topKey, onSwipe } }, [topKey, onSwipe])

  // Once the deck is drawn again after a decision, the thrown card (gone, or left in by the app) is let go of.
  React.useLayoutEffect(() => {
    release.current?.()
    release.current = null
  })
  const watchPinch = usePinchCancel()
  const cancelDrag = React.useCallback(() => {
    const held = drag.current
    if (!held) return
    drag.current = null
    crossedSide.current = null
    if (card.current) releaseSwipe(card.current, held.id)
    setOffset(null)
  }, [])
  React.useLayoutEffect(() => {
    if (disabled) cancelDrag()
  }, [disabled, cancelDrag])
  // Another card on top (decided, or put there by the app while one was held): a drag in hand was of the card
  // before, and ends here. The new card takes the focus the decided one had; with none left, the place where the
  // cards were takes it, so the keyboard is not left nowhere. A card the app left in keeps what it had.
  const shown = React.useRef(topKey)
  React.useLayoutEffect(() => {
    const owner = focusOwner.current
    focusOwner.current = null
    if (shown.current === topKey) return
    shown.current = topKey
    drag.current = null
    crossedSide.current = null
    setOffset(null)
    if (owner === "card") (card.current ?? emptied.current)?.focus()
    else if (owner === "action") emptied.current?.focus()
  }, [topKey, revision])

  const rest = (el: HTMLElement | null) => {
    // Back to its place: with motion on, from where the finger left it.
    if (motion && el && el.style.translate) settling.current = motion.settleCard(el, { translate: el.style.translate, rotate: el.style.rotate || "0deg" })
    setOffset(null)
  }

  /** Decides the card on top; false when nothing was decided (no card, off, one already leaving). */
  const decide = (direction: SwipeDirection, source: InteractionSource): boolean => {
    if (top === undefined || topKey === null || disabled || busy.current) return false
    const el = card.current
    const cardLabel = getLabel(top)
    settling.current?.cancel()
    settling.current = undefined
    const finish = () => {
      busy.current = false
      // The deck went, or the app changed the card on top while this one was leaving: there is nothing to decide.
      if (!live.current || now.current.topKey !== topKey) return
      // Tab may have moved focus while the card was leaving. Only replace focus that is about to disappear.
      const active = el?.ownerDocument.activeElement
      focusOwner.current = active === el ? "card" : active && actions.current?.contains(active) ? "action" : null
      crossedSide.current = null
      setOffset(null)
      setDecided(true)
      redraw((n) => n + 1)
      bridge?.emit({
        kind: "commit",
        source,
        tone: "commit",
        label: `${direction === "left" ? leftLabel : rightLabel}: ${cardLabel}`,
      })
      now.current.onSwipe(top, direction)
    }
    if (motion && el) {
      busy.current = true
      const thrown = motion.throwCard(el, direction)
      release.current = thrown.release
      void thrown.done.then(finish)
    } else finish()
    return true
  }

  const end = (event: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    const held = drag.current
    if (!held || held.id !== event.pointerId) return
    drag.current = null
    crossedSide.current = null
    releaseSwipe(event.currentTarget, event.pointerId)
    const far = held.x !== held.fromX && Math.abs(held.x) >= SWIPE_DISTANCE_PX
    // A throw is judged by the last move only if the finger left right after it: held still, the card is not thrown.
    const speed = event.timeStamp - held.t <= SWIPE_FLICK.within ? held.speed : 0
    const flick = Math.abs(held.x - held.fromX) >= SWIPE_FLICK.distance && Math.abs(speed) >= SWIPE_FLICK.speed && Math.sign(speed) === Math.sign(held.x)
    if (!(commit && (far || flick) && decide(held.x < 0 ? "left" : "right", "pointer"))) rest(event.currentTarget)
  }

  const toward: SwipeDirection | null = offset && Math.abs(offset.x) >= SWIPE_DISTANCE_PX ? (offset.x < 0 ? "left" : "right") : null
  const dragging = offset !== null
  const dragProgress = offset ? Math.min(1, Math.abs(offset.x) / SWIPE_DISTANCE_PX) : 0
  const leftOpacity = offset ? sideWordOpacity(offset.x, "left") : 0
  const rightOpacity = offset ? sideWordOpacity(offset.x, "right") : 0
  const stacked = layout === "stack"

  return (
    <div
      data-slot="swipe-deck"
      data-layout={layout}
      data-dragging={dragging ? "" : undefined}
      data-motion-mode={motionAllowed ? "on" : "off"}
      role="group"
      aria-label={label}
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <div data-slot="swipe-deck-stage" className={cn("grid min-w-0", stacked && items.length > 1 && "pb-4")}>
        {top === undefined ? (
          <div ref={emptied} tabIndex={-1} data-slot="swipe-deck-empty" className={cn("col-start-1 row-start-1 flex flex-col items-center justify-center p-4 text-sm text-ink-mute", FOCUS_TARGET)}>
            {isEmptyNode(empty) ? words.empty : empty}
          </div>
        ) : (
          <>
            {back === undefined ? null : (
              <div
                key={getKey(back)}
                data-slot="swipe-deck-back"
                aria-hidden="true"
                inert
                style={stackStyle(2, dragProgress)}
                className={cn(CARD, "pointer-events-none z-0 origin-bottom select-none")}
              >
                {children(back)}
              </div>
            )}
            {next === undefined ? null : (
              <div
                key={getKey(next)}
                data-slot="swipe-deck-next"
                aria-hidden="true"
                inert
                style={stacked ? stackStyle(1, dragProgress) : undefined}
                className={cn(CARD, "pointer-events-none z-10 origin-bottom select-none")}
              >
                {children(next)}
              </div>
            )}
            <div
              key={topKey}
              ref={card}
              data-slot="swipe-deck-card"
              data-toward={toward ?? undefined}
              role="group"
              aria-label={getLabel(top)}
              aria-keyshortcuts="ArrowLeft ArrowRight"
              tabIndex={0}
              className={cn(
                CARD,
                "relative z-20 touch-pan-y touch-pinch-zoom select-none",
                dragging ? "cursor-grabbing shadow-float" : stacked ? "cursor-grab shadow-sm" : "cursor-grab",
                disabled && "cursor-default opacity-50",
                FOCUS_RING,
              )}
              // The place under the finger: it is the gesture itself, so it is drawn at once, motion on or off.
              style={offset ? { translate: `${offset.x}px ${offset.y}px`, rotate: `${offset.x / 24}deg` } : undefined}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
                event.preventDefault()
                // One press, one card: a key held down does not go through the pile; nor does a key decide a card in hand.
                if (event.repeat || drag.current) return
                decide(event.key === "ArrowLeft" ? "left" : "right", "keyboard")
              }}
              onPointerDown={(event) => {
                if (disabled || busy.current || drag.current || event.button !== 0) return
                const touch = event.pointerType === "touch"
                if (touch && event.isPrimary === false) return
                if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return
                crossedSide.current = null
                // Catch the returning card at its visible position. Its animation must not override this drag.
                let fromX = 0
                let fromY = 0
                if (settling.current?.playState === "running") {
                  const [x, y] = getComputedStyle(event.currentTarget).translate.split(" ")
                  fromX = parseFloat(x ?? "") || 0
                  fromY = parseFloat(y ?? "") || 0
                  settling.current.cancel()
                  setOffset({ x: fromX, y: fromY })
                }
                settling.current = undefined
                drag.current = { id: event.pointerId, touchPending: touch, x0: event.clientX, y0: event.clientY, fromX, fromY, t: event.timeStamp, x: fromX, speed: 0 }
                watchPinch(event, cancelDrag)
                captureSwipe(event.currentTarget, event.pointerId)
              }}
              onPointerMove={(event) => {
                const now = drag.current
                if (!now || now.id !== event.pointerId) return
                const dx = event.clientX - now.x0
                const y = event.clientY - now.y0
                if (now.touchPending) {
                  if (Math.max(Math.abs(dx), Math.abs(y)) < 8) return
                  if (Math.abs(y) >= Math.abs(dx)) return cancelDrag()
                  now.touchPending = false
                }
                const x = now.fromX + dx
                const elapsed = event.timeStamp - now.t
                if (elapsed > 0) now.speed = (x - now.x) / elapsed
                now.x = x
                now.t = event.timeStamp
                const absX = Math.abs(x)
                const nextSide: SwipeDirection | null =
                  absX >= SWIPE_DISTANCE_PX
                    ? x < 0
                      ? "left"
                      : "right"
                    : absX < SWIPE_DISTANCE_PX - SWIPE_DETENT_HYSTERESIS_PX
                      ? null
                      : crossedSide.current
                if (nextSide !== crossedSide.current) {
                  crossedSide.current = nextSide
                  if (nextSide !== null) {
                    bridge?.emit({ kind: "detent", source: "pointer", tone: "detent", label: nextSide === "left" ? leftLabel : rightLabel })
                  }
                }
                // Up and down it gives a little, so the throw has an arc and the card does not leave its row.
                setOffset({ x, y: now.fromY + y / 5 })
              }}
              onPointerUp={(event) => end(event, true)}
              onPointerCancel={(event) => end(event, false)}
              onLostPointerCapture={(event) => {
                if (event.target === event.currentTarget) end(event, false)
              }}
            >
              {children(top)}
              <span
                aria-hidden="true"
                style={leftOpacity > 0 ? { opacity: leftOpacity } : undefined}
                className={cn(SIDE_WORD, "right-3", leftOpacity === 0 && "invisible")}
              >
                {leftLabel}
              </span>
              <span
                aria-hidden="true"
                style={rightOpacity > 0 ? { opacity: rightOpacity } : undefined}
                className={cn(SIDE_WORD, "left-3", rightOpacity === 0 && "invisible")}
              >
                {rightLabel}
              </span>
            </div>
          </>
        )}
      </div>
      {/* Left and right are the sides of the gesture, whatever the direction of the text. */}
      <div ref={actions} data-slot="swipe-deck-actions" dir="ltr" className="flex items-center justify-center gap-2">
        <Button variant="outline" animated={animated} disabled={top === undefined || disabled} onClick={(event) => decide("left", event.detail === 0 ? "keyboard" : "pointer")}>
          <Icon name={leftIcon} />
          {leftLabel}
        </Button>
        <Button variant="outline" animated={animated} disabled={top === undefined || disabled} onClick={(event) => decide("right", event.detail === 0 ? "keyboard" : "pointer")}>
          {rightLabel}
          <Icon name={rightIcon} />
        </Button>
      </div>
      <span role="status" data-slot="swipe-deck-status" className="sr-only">
        {decided ? words.left(items.length) : ""}
      </span>
    </div>
  )
}

export { SwipeDeck }
