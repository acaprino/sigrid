// The chunk with Motion, loaded only with animations on (see `motion.ts`). What moves by script is played from here;
// every number it needs (times, travel, scales, springs) is the registry's (`motion-registry.ts`).
//
// What motion is for. It answers a gesture: it shows where a thing came from, where it went, or that a press was
// felt. It never asks for attention by itself, so nothing starts on load and nothing repeats. Only the rare moments
// (a thing turned on, a completion, the end of a path) take the lively spring, which swings a little past its end.
//
// The values are Fluent 2's motion tokens (Microsoft, MIT; see THIRD_PARTY.md): its durations (`FLUENT_DURATIONS`) and
// its curves (`FLUENT_CURVES`), so the toolkit moves as the system around it does. Only the token values are taken;
// which token each movement uses is decided here, by the kind of movement, as the names of the curves ask:
//   entering  decelerate (`decelerateMid`): it arrives fast and settles. A hint, a card, a sheet, a notice, a new item,
//             the check mark, and a button going down or coming back under the finger.
//   leaving   accelerate (`accelerateMin`, the softest): it gathers speed and is gone. An item or a notice that leaves, the hover
//             background when the pointer leaves.
//   moving    easy ease (`easyEase`): what stays on the page and changes place starts and ends gently. The pill under
//             a choice, a list closing up, the notices moving up, the hover background, an arrow turning.
// The app may choose another feel (`applyMotionFeel`, motion.ts): one of the four curves of CSS for every movement
// or these of Fluent's (the default), and a pace that multiplies the times below. The movements read
// it when they run (`tr`, `motionCurve`, `motionMs`); the constants here are Fluent's own, at the toolkit's pace.
// Most times are short, the first three of Fluent's eight; two longer ones (`MOTION_TIMES.large`, `.peak`) are for the
// rare moments, and the presets (`MOTION_PRESETS`) may fold them back to 200 ms:
//   100  `faster`  small and near: a press, a hint, the hover background, whatever leaves
//   150  `fast`    a button coming back, an arrow turning, a menu or popover card, a card landing, the check mark
//   200  `normal`  several things moving together (a list, the column of notices), a row closing up, a side sheet;
//                  and how long a leaving notice stays in the DOM, after its exit has ended
//   320  `large`   a drawer, a page, a card of a deck thrown to its side (the way is the decision)
//   400  `peak`    the end of a path, a refusal that swings: once, never repeated
//
// In the plane. Things slide and fade; they do not zoom, which would add a depth the flat page does not have. A
// surface that opens comes from the side of what opened it, by a distance that grows with its size (`TRAVEL_PX`).
// That side is read one frame after it mounts, when it has been placed: until then it is held unseen.
// Scale is for what is itself pressed, stamped or cued (`MOTION_SCALE`): the button under the finger, the check mark,
// a count, and a surface that opens, which starts a hair smaller than it ends (0.97), so it never looks flat.
// Only `transform` and `opacity` move; the one exception is the height of a row that closes up (`ROW_EXIT`).
// Every movement has a name (`MOVEMENTS`) and the person may turn it off, or turn on one of the keyboard: a movement
// that does not play has a time of 0 (`moveMs`), and every function below that plays one checks it first.
//
// `layout` is on (the items of a list slide into place): it needs `domMax` instead of `domAnimation`: with the gesture
// helpers the chunk goes from 94 to 157 kB minified (esbuild), and it only reaches the browser with animations on.
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { animate, hover, press } from 'motion'
import { animate as animateStyle } from 'motion/mini'
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m, useIsPresent, type HTMLMotionProps } from 'motion/react'

import { FLUENT_BY_KIND, MOTION_SPRING, motionCurve, motionMs, moveMs, moves, type MotionKind } from './motion'
import { MOTION_SCALE, MOTION_TIMES, MOTION_TRAVEL, springEasing, type MovementName } from './motion-registry'

export { m }

/**
 * Fluent 2's duration tokens, in milliseconds (`@fluentui/tokens`, `durationFaster`, `durationFast`,
 * `durationNormal`): the three short ones, written once in the registry. The values are Fluent's, unchanged.
 */
export const FLUENT_DURATIONS = { faster: MOTION_TIMES.faster, fast: MOTION_TIMES.fast, normal: MOTION_TIMES.normal } as const

/**
 * Fluent 2's curve tokens, as the control points of a cubic Bézier (`@fluentui/tokens`, `curveDecelerateMid`,
 * `curveAccelerateMid`, `curveEasyEase`): the ones the toolkit uses. The values are Fluent's, unchanged. None leaves
 * 0..1: nothing overshoots.
 */
export const FLUENT_CURVES = {
  /** What enters: crisp exponential deceleration into place. */
  decelerateMid: FLUENT_BY_KIND.enter,
  /** What leaves: swift decisive exit with no dragging tail. */
  accelerateMin: FLUENT_BY_KIND.leave,
  /** What moves from one place to another on the page: fast response with silky settle. */
  easyEase: FLUENT_BY_KIND.move,
} as const

/**
 * Durations in milliseconds of what enters or leaves once, each one a time of the registry (test/animated.test.tsx).
 * `toast` is how long a notice that leaves the column stays in the DOM (Ark's `removeDelay`): longer than its exit
 * (`GESTURE_MS.leave`). These are the times of the premium preset; what plays is `moveMs(name)`.
 */
export const DURATION_MS = { toast: MOTION_TIMES.normal, mark: MOTION_TIMES.faster, sheet: MOTION_TIMES.large, row: MOTION_TIMES.normal, popup: MOTION_TIMES.fast, land: MOTION_TIMES.fast, throw: MOTION_TIMES.large, settle: MOTION_TIMES.fast } as const

const s = (ms: number) => ms / 1000

/** Durations in milliseconds of the gestures below; with `DURATION_MS`, all under 250 ms (test/animated.test.tsx). */
export const GESTURE_MS = {
  press: FLUENT_DURATIONS.faster,
  release: FLUENT_DURATIONS.fast,
  tooltip: FLUENT_DURATIONS.faster,
  follow: FLUENT_DURATIONS.faster,
  leave: FLUENT_DURATIONS.faster,
  turn: FLUENT_DURATIONS.fast,
  slide: FLUENT_DURATIONS.fast,
  enter: FLUENT_DURATIONS.normal,
  list: FLUENT_DURATIONS.normal,
} as const

/**
 * The transitions of the toolkit's motion, one per kind of movement: what enters decelerates, what leaves accelerates,
 * what moves in place eases at both ends.
 */
export const MOTION = {
  /** An item or a notice entering: it arrives and settles. */
  enter: { duration: s(GESTURE_MS.enter), ease: FLUENT_CURVES.decelerateMid },
  /** The others making room or closing up: a list, the column of notices. */
  list: { duration: s(GESTURE_MS.list), ease: FLUENT_CURVES.easyEase },
  /** What leaves (an item of a list, a notice, the hover background): gone before the others arrive over its place. */
  leave: { duration: s(GESTURE_MS.leave), ease: FLUENT_CURVES.accelerateMin },
  /** The pill that slides under the chosen item of a group. */
  slide: { duration: s(GESTURE_MS.slide), ease: FLUENT_CURVES.easyEase },
  /** The background that follows the pointer from row to row. */
  follow: { duration: s(GESTURE_MS.follow), ease: FLUENT_CURVES.easyEase },
  /** The arrow of a group turning. */
  turn: { duration: s(GESTURE_MS.turn), ease: FLUENT_CURVES.easyEase },
  /** A button going down under the pointer: at once. */
  press: { duration: s(GESTURE_MS.press), ease: FLUENT_CURVES.decelerateMid },
  /** The same button coming back: a little slower than it went down, so a quick click is still seen. */
  release: { duration: s(GESTURE_MS.release), ease: FLUENT_CURVES.decelerateMid },
} as const

/** The kind of each of the toolkit's movements: what arrives, what goes, what changes place while staying. */
const KIND: Record<keyof typeof MOTION, MotionKind> = { enter: 'enter', list: 'move', leave: 'leave', slide: 'move', follow: 'move', turn: 'move', press: 'enter', release: 'enter' }

/** The named movement each of `MOTION` belongs to: the person turns it off or changes its speed by that name. */
const NAMED: Record<keyof typeof MOTION, MovementName> = { enter: 'row-enter', list: 'row-exit', leave: 'row-exit', slide: 'tab-pill', follow: 'hover-follow', turn: 'reveal', press: 'press', release: 'press' }

/** A movement as Motion takes it. */
export type Movement = { duration: number; ease: [number, number, number, number] }

/**
 * A movement of `MOTION` under the feel in use (`applyMotionFeel`): its time at the app's pace, on the app's curve; 0
 * when the settings turn its named movement off. With the `fluent` feel at the toolkit's own pace and the preset's
 * times its values are `MOTION`'s own.
 */
export function tr(name: keyof typeof MOTION): Movement {
  const [a, b, c, d] = motionCurve(KIND[name])
  return { duration: moves(NAMED[name]) ? s(motionMs(GESTURE_MS[name])) : 0, ease: [a, b, c, d] }
}

/** A duration of the toolkit, in milliseconds, at the pace in use. */
export const paced = motionMs

/** The toolkit's calm spring as Motion takes it when it needs physical parameters. */
export function spring(): { type: 'spring'; stiffness: number; damping: number; mass: number } {
  return { type: 'spring', ...MOTION_SPRING }
}

const calmEase = springEasing(MOTION_SPRING).ease

/**
 * How far a thing travels as it enters, in pixels on the 4px grid: the larger the surface, the longer the way, and
 * always a small part of its own size (it settles into place, it does not cross the screen).
 */
export const TRAVEL_PX = MOTION_TRAVEL

/**
 * The column of notices (`Toasts`): where a notice starts when it arrives and where it goes when it leaves.
 * - `enter`: it rises from just below the column, fading in (`MOTION.enter`);
 * - `close`: closed by the user or by its time, it sinks a little from where it stands and fades (`y` is added);
 * - `pushed`: pushed out from the top by a newer notice, it goes up one more place and a little further, fading (`y`
 *   is added to that place). Both leave with `MOTION.leave`;
 * - `transition`: the ones that stay move up one place or close the gap a notice left (`MOTION.list`).
 * A notice keeps its size all the way: its text stays sharp and the column keeps its edge.
 */
export const NOTICES = {
  enter: { opacity: 0, y: TRAVEL_PX.notice },
  close: { opacity: 0, y: TRAVEL_PX.row },
  pushed: { opacity: 0, y: -TRAVEL_PX.row },
  entering: MOTION.enter,
  leaving: MOTION.leave,
  transition: MOTION.list,
} as const

/** No movement: the value is simply set. */
const AT_ONCE = { duration: 0 } as const

/** Why a notice is leaving the column: closed (by the user, the caller or its time) or pushed out by newer ones. */
export type NoticeLeaving = false | 'closed' | 'pushed'

/**
 * A notice of the column: the same `<div>` as without animations, moved by Motion to its place (`y`). `enter` false
 * for a notice that was already there at mount: it does not come in animated (INV-002). `still` while such a notice is
 * being put in its place for the first time (its height and the others' are measured after it mounts): it is simply
 * put there, it does not glide. `beyond` is the place above the last one, where a pushed-out notice goes.
 */
export function NoticeCard({ y, stack, covered, enter, still = false, leaving, beyond, ...props }: Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit' | 'transition'> & { y: number; stack: boolean; covered: boolean; enter: boolean; still?: boolean; leaving: NoticeLeaving; beyond: number }) {
  const to = leaving === 'closed' ? { opacity: 0, y: y + NOTICES.close.y } : leaving === 'pushed' ? { opacity: 0, y: beyond + NOTICES.pushed.y } : { opacity: covered ? 0 : 1, y }
  // Entering until its entrance has ended; from then on it only moves with the column, or leaves.
  const [arrived, setArrived] = useState(!enter)
  const stackMs = stack ? moveMs('toast') : 0
  const [a, b, c, d] = motionCurve(covered ? 'leave' : 'enter')
  const disclosure = {
    y: { duration: s(stackMs), ease: calmEase },
    opacity: { duration: s(Math.min(stackMs, motionMs(MOTION_TIMES.faster))), ease: [a, b, c, d] as [number, number, number, number] },
  }
  const transition = still ? AT_ONCE : leaving ? tr('leave') : !arrived ? tr('enter') : stack ? disclosure : tr('list')
  return <m.div {...props} initial={enter ? NOTICES.enter : false} animate={to} transition={transition} onAnimationComplete={() => setArrived(true)} />
}

/** Motion's features for `NoticeCard`: the column is rendered by Ark's `Toaster`, so the provider goes around it. */
export function Notices({ children }: { children: ReactNode }) {
  return <Motion>{children}</Motion>
}

/**
 * An item of an animated list (an app's list of entries, the new one on top): it comes down a few pixels into its place
 * and fades in (`MOTION.enter`), while the others make room (`layout`, with `MOTION.list`). Leaving, it only fades, in
 * the short time (`MOTION.leave`): it stands still and is gone before the others have closed up over its place.
 */
export const LIST_ITEM = {
  initial: { opacity: 0, y: -TRAVEL_PX.row },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: MOTION.leave },
  transition: { ...MOTION.enter, layout: MOTION.list },
} as const

/**
 * The elements with an exit animation. `initial={false}`: what is already there at mount does not move (no animation
 * on load). `reducedMotion="user"`: a second defense besides `useMotion`.
 */
export function Presence({ children, pop = false }: { children: ReactNode; /** The leaving element steps out of the flow at once and the others slide (`popLayout`). */ pop?: boolean }) {
  return (
    <Motion>
      <AnimatePresence initial={false} mode={pop ? 'popLayout' : 'sync'}>
        {children}
      </AnimatePresence>
    </Motion>
  )
}

/** Motion's features for the `m` elements below it. `reducedMotion="user"`: a second defense besides `useMotion`. */
function Motion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}

/**
 * An item of an animated list, direct child of `Presence pop` (it passes the `ref` on: `popLayout` measures it). `enter`
 * false for what was already there or arrived with the first load: it does not come in animated (INV-002). While it
 * leaves it is `inert` and `children` is told so.
 */
export function ListItem({ ref, enter, className, children }: { ref?: Ref<HTMLLIElement>; enter: boolean; className?: string; children: (leaving: boolean) => ReactNode }) {
  const leaving = !useIsPresent()
  return (
    <m.li ref={ref} layout {...LIST_ITEM} exit={{ opacity: 0, transition: tr('leave') }} transition={{ ...tr('enter'), layout: tr('list') }} initial={enter ? LIST_ITEM.initial : false} inert={leaving} className={className}>
      {children(leaving)}
    </m.li>
  )
}

/**
 * Tells whether the child of `Presence` it sits in is leaving. A removed notice or item stays in the DOM for the
 * duration of the exit (100-200 ms) with the handlers of the last render: whoever uses it must make the element inert
 * (`inert`) and not let clicks through, otherwise a double click on «Cancel» or «Sort» would act twice.
 */
export function Leaving({ children }: { children: (leaving: boolean) => ReactNode }) {
  return <>{children(!useIsPresent())}</>
}

/**
 * End on the element's own declaration. An empty final CSS keyframe resolves to the underlying style.
 * The individual translate/scale properties compose with the positioning or drag transform of the primitive.
 */
function enterStyle(el: Element, property: 'opacity' | 'translate' | 'scale', from: string, name: MovementName): void {
  const ms = moveMs(name)
  if (typeof el.animate !== 'function' || ms === 0) return
  const rest = (el as HTMLElement).style.getPropertyValue(property)
  animateStyle(el, { [property]: [from, rest] }, { duration: s(ms), ease: [...motionCurve('enter')] })
}

/**
 * The entrance of a floating surface: it fades in coming `px` from the side of what opened it. That side is known only
 * once the positioning library has placed the surface (it may have flipped it for lack of room), which happens after
 * it mounts. Start the fade immediately and measure the offset on the next frame.
 */
function playFromAnchor(el: Element, anchor: Element | null | undefined, px: number, name: MovementName): void {
  if (typeof el.animate !== 'function' || moveMs(name) === 0) return
  enterStyle(el, 'opacity', '0', name)
  const frame = el.ownerDocument.defaultView?.requestAnimationFrame ?? requestAnimationFrame
  frame(() => {
    if (!el.isConnected) return
    const delta = fromSide(sideOf(el, anchor), px)
    if (delta) enterStyle(el, 'translate', delta, name)
  })
}

/**
 * The side of its anchor a placed surface is on. With the `anchor` it is measured: where the surface really is, whatever
 * the library's attribute says (one of them writes its attribute a few frames after it has placed the surface, and
 * keeps the one of the last opening until then). Without it, the attribute is read, on the element or on its
 * positioner; a logical side follows the direction of the text. Empty when it cannot be known.
 */
function sideOf(el: Element, anchor: Element | null | undefined): string {
  const a = anchor?.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  if (a && (a.width > 0 || a.height > 0) && (r.width > 0 || r.height > 0)) {
    if (r.top >= a.bottom) return 'bottom'
    if (r.bottom <= a.top) return 'top'
    if (r.left >= a.right) return 'right'
    if (r.right <= a.left) return 'left'
  }
  const at = [el, el.parentElement].map((n) => n?.getAttribute('data-side') ?? n?.getAttribute('data-placement')).find(Boolean) ?? ''
  if (!at.startsWith('inline-')) return at.split('-')[0] ?? ''
  const rtl = getComputedStyle(el).direction === 'rtl'
  return (at === 'inline-start') !== rtl ? 'left' : 'right'
}

/** Where a surface on that side starts: `px` nearer to its anchor. With no side known it starts in place and only fades. */
function fromSide(side: string, px: number): string {
  if (side === 'bottom') return `0px ${-px}px`
  if (side === 'top') return `0px ${px}px`
  if (side === 'right') return `${-px}px 0px`
  if (side === 'left') return `${px}px 0px`
  return ''
}

/** The mark of a Checkbox just checked: stamped once while its SVG stroke draws briskly along its path (under 250 ms). */
export function popCheck(el: Element): void {
  enterStyle(el, 'opacity', '0', 'stamp')
  enterStyle(el, 'scale', String(MOTION_SCALE.markFrom), 'stamp')
  const path = el.querySelector('path')
  if (path && typeof path.animate === 'function' && moves('stamp')) {
    const measured = typeof (path as SVGPathElement).getTotalLength === 'function' ? (path as SVGPathElement).getTotalLength() : 0
    const span = measured > 0 ? measured : 24
    path.animate(
      // Checkbox's snapshotted check path runs top-right -> bottom -> left (`M20 6L9 17l-5-5`); `-span -> 0` draws it left-to-right.
      { strokeDasharray: [`${span}`, `${span}`], strokeDashoffset: [`-${span}`, '0'] },
      { duration: moveMs('stamp'), easing: bezier(motionCurve('enter')), iterations: 1 },
    )
  }
}

/** The panel enters from its own edge. Its swipe transform remains under the finger. */
export function enterSheet(el: Element, side: 'left' | 'right' | 'top' | 'bottom' = 'right'): void {
  enterStyle(el, 'opacity', '0', 'drawer')
  enterStyle(el, 'translate', fromSide(side, -TRAVEL_PX.sheet), 'drawer')
}

export function enterDialog(el: Element): void {
  enterStyle(el, 'opacity', '0', 'dialog')
  enterStyle(el, 'translate', `0px ${TRAVEL_PX.card}px`, 'dialog')
}

/** Duration of the entrance of the card of a menu or popover under the premium preset, in milliseconds. */
export const CARD_DURATION_MS = DURATION_MS.popup

/**
 * The card of a menu or popover opening: it fades in, coming a few pixels from the side of its button. `anchor` is that
 * button, for a caller whose positioning library does not tell the side in time: the side is then measured.
 */
export function enterPopup(el: Element, anchor?: Element | null): void {
  playFromAnchor(el, anchor, TRAVEL_PX.card, 'popup')
}

/**
 * A row (or a card) leaving the list, usually because it was completed: the row may have already dimmed on click (the
 * app's row decides), here it fades and closes up in height, so the rows below rise without a jolt. No entrance: a new
 * row appears still. The height is animated without `layout` (see above): the one motion outside transform and opacity.
 * The row itself leaves (it fades accelerating, in the short time); the room it took closes up as a movement in place.
 */
export const ROW_EXIT = {
  initial: false,
  exit: { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0 },
  transition: { duration: s(DURATION_MS.row), ease: FLUENT_CURVES.easyEase, opacity: MOTION.leave },
} as const

/**
 * `ROW_EXIT` as it plays now: the fade in the time of `row-exit` and the room closing in the time of `row-close`, at
 * the app's pace and on its curve, each 0 where the person turned its movement off.
 */
export function rowExit(): { initial: false; exit: typeof ROW_EXIT.exit; transition: Movement & { opacity: Movement } } {
  const [a, b, c, d] = motionCurve('move')
  return { initial: false, exit: ROW_EXIT.exit, transition: { duration: s(moveMs('row-close')), ease: [a, b, c, d], opacity: tr('leave') } }
}

/** The card just placed in a column settles without fading its contents or focus ring. */
export function landCard(el: Element): void {
  enterStyle(el, 'translate', `0px ${-TRAVEL_PX.card}px`, 'card-land')
}

/**
 * A card of a deck thrown to the side it was decided to: it goes on from where the finger left it, by its own width,
 * and fades, gathering speed as what leaves does. It is the one thing that leaves by a long way, because the way is
 * the decision (left or right): so it takes the time of what crosses a distance (`DURATION_MS.throw`), not the short
 * time of what fades where it is. It stays out (`release` puts it back) until the deck has drawn the next card, so the
 * card thrown is never seen at rest again. `done` always resolves.
 */
export function throwCard(el: Element, direction: 'left' | 'right'): { done: Promise<void>; release: () => void } {
  if (typeof el.animate !== 'function') return { done: Promise.resolve(), release: () => {} }
  const node = el as HTMLElement
  const from = node.style.getPropertyValue('translate') || '0px 0px'
  const far = (direction === 'left' ? -1 : 1) * Math.max(node.offsetWidth, TRAVEL_PX.sheet)
  const duration = moveMs('deck')
  const run = node.animate({ opacity: [1, 0], translate: [from, `${far}px 0px`] }, { duration, easing: bezier(motionCurve('leave')), fill: 'forwards' })
  // An arc, not a line: the card rises a little on the curve of what enters while it goes out on the one
  // of what leaves, so its two axes keep different times. `transform` is free on the card (the drag uses the others).
  const arc = duration === 0 ? null : node.animate({ transform: ['translateY(0px)', `translateY(${-TRAVEL_PX.card}px)`] }, { duration, easing: bezier(motionCurve('enter')), fill: 'forwards' })
  return { done: run.finished.then(() => {}, () => {}), release: () => { run.cancel(); arc?.cancel() } }
}

/**
 * A card of a deck let go before the mark: it comes back to its place from where the finger left it (`translate` and
 * `rotate` as they were under the finger), settling as what enters does, in the time of a button coming back.
 */
export function settleCard(el: Element, from: { translate: string; rotate: string }): void {
  if (typeof el.animate !== 'function') return
  // Only the start is given: the end is the card's own place, whatever its style says once it is drawn again.
  const duration = moveMs('card-land')
  if (duration === 0) return
  el.animate([{ ...from, offset: 0 }], { duration, easing: bezier(motionCurve('enter')) })
}

/** A curve of `FLUENT_CURVES` as the Web Animations API takes it. */
function bezier(curve: readonly number[]): string {
  return `cubic-bezier(${curve.join(',')})`
}

// --- Gestures on an element that already exists (no remount when the chunk arrives). ---

/**
 * A button goes down a little while pressed and comes back: 0.96 is about a pixel on each side of a 40px control,
 * enough to be seen and too little to look like a bounce. Under the pointer it stays still by default (1), as desktop
 * buttons do, in rows where many sit side by side. An app may ask for a hover scale.
 */
export const PRESS_SCALE = { hover: 1, tap: MOTION_SCALE.press } as const

/**
 * Press feedback on the existing `<button>`: the scale of `tapScale` while pressed (`MOTION.press`), back when released
 * (`MOTION.release`); the scale of `hoverScale` under the pointer, when an app asks for one. With the default hover
 * nothing listens to the pointer and nothing is written on the element until it is pressed. Returns the cleanup, which
 * also stops a movement still running. A disabled button does not move.
 */
export function pressable(el: HTMLElement, { hoverScale = PRESS_SCALE.hover, tapScale }: { hoverScale?: number; tapScale?: number } = {}): () => void {
  const idle = (target: Element) => target.matches(':disabled, [aria-disabled="true"]')
  let running: { stop: () => void } | null = null
  let previousStyle: { scale: string; transform: string } | undefined
  const to = (scale: number, transition: Movement) => {
    previousStyle ??= { scale: el.style.scale, transform: el.style.transform }
    running = animate(el, { scale }, transition)
  }
  let over = false
  const stopHover =
    hoverScale === 1
      ? () => {}
      : hover(el, (target) => {
          if (idle(target)) return
          over = true
          to(hoverScale, tr('release'))
          return () => {
            over = false
            to(1, tr('release'))
          }
        })
  const down = () => {
    // Measure the layout box, unaffected by any unfinished press. Limit travel to 2px at each edge.
    const size = Math.max(el.offsetWidth, el.offsetHeight, 1)
    to(tapScale ?? Math.max(PRESS_SCALE.tap, 1 - 4 / size), tr('press'))
  }
  const up = () => to(over ? hoverScale : 1, tr('release'))
  const stopPress = press(el, (target) => {
    if (idle(target)) return
    down()
    return up
  })
  // Motion press handles Enter. Space activates native buttons on release and scrolls on links.
  let spaceHeld = false
  const releaseSpace = () => {
    if (!spaceHeld) return
    spaceHeld = false
    up()
  }
  const keyDown = (event: KeyboardEvent) => {
    if (event.key !== ' ' || event.repeat || event.defaultPrevented || idle(el) || !el.matches('button')) return
    spaceHeld = true
    down()
  }
  const keyUp = (event: KeyboardEvent) => { if (event.key === ' ') releaseSpace() }
  el.addEventListener('keydown', keyDown)
  el.addEventListener('keyup', keyUp)
  el.addEventListener('focusout', releaseSpace)
  return () => {
    el.removeEventListener('keydown', keyDown)
    el.removeEventListener('keyup', keyUp)
    el.removeEventListener('focusout', releaseSpace)
    stopHover()
    stopPress()
    running?.stop()
    if (previousStyle) {
      el.style.scale = previousStyle.scale
      el.style.transform = previousStyle.transform
    }
  }
}

/** A hint appearing: it fades in a few pixels from its button, quickly, so it never trails the pointer. */
export function enterTooltip(el: Element, anchor?: Element | null): void {
  playFromAnchor(el, anchor, TRAVEL_PX.hint, 'tooltip')
}

/**
 * The pill under the chosen item of a group. Rendered inside the chosen item only; when the choice changes Motion
 * carries it from the old item to the new one (`layoutId`). On mount it is simply there. It moves for that alone
 * (`layoutDependency` never changes while it is in its item): when its item changes place or size because another came
 * or went, or the group was resized, it is drawn where the item is, at once, and never trails it. The value is the
 * mark's own: Motion hands a mark over to the next only when the two differ.
 */
export function Highlight({ id, className }: { id: string; className?: string }) {
  const own = useId()
  return (
    <Motion>
      <m.span aria-hidden="true" data-slot="highlight" layoutId={id} layoutDependency={own} transition={{ duration: s(moveMs('tab-pill')), ease: calmEase }} className={className} />
    </Motion>
  )
}

/** One arrow that turns a quarter when its group opens. */
export function Turn({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <Motion>
      <m.span aria-hidden="true" initial={false} animate={{ rotate: open ? 90 : 0 }} transition={tr('turn')} className="inline-flex">
        {children}
      </m.span>
    </Motion>
  )
}

type Box = { top: number; left: number; width: number; height: number; fromX: number; fromY: number; radius: string }

/** A size ratio to start from, or 1 when there is nothing to start from or the difference is not worth a movement. */
const ratio = (from: number | undefined, to: number) => (from && to && Math.abs(from / to - 1) > 0.001 ? from / to : 1)

/** The same place and size: nothing to draw again. */
const sameBox = (a: Box, b: Box) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height && a.radius === b.radius

/**
 * One hover background for the whole container: it appears at once on the first row, glides with the pointer from row
 * to row (`MOTION.follow`) and fades when the pointer leaves. Only its transform moves: it takes the place and the size
 * of the new row at once, and is carried there from where and how large it was seen (a translation from the container's
 * corner, a scale from its own). So it also glides between rows of different heights, without animating a size, and it
 * has the corners of the row it is under. The rows are found by `selector` (delegation: no handler per row);
 * `container` must be positioned. A mouse or a pen: a finger has no hover. It never takes the pointer from the rows
 * under it. It follows its row: when rows come or go, or the list is resized, it is measured again, and it is gone
 * with a row that left; when anything scrolls the list under a still pointer it fades, since the row is no longer
 * under the pointer. `as` is the element it is drawn as: `li` inside a `<ul>` or an `<ol>`, which may hold nothing else.
 */
export function HoverHighlight({ container, selector, className, as = 'div' }: { container: HTMLElement | null; selector: string; className?: string; as?: 'div' | 'li' }) {
  const [box, setBox] = useState<Box | null>(null)
  const mark = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!container) return
    // The row the background is under, while there is one.
    let under: Element | null = null
    const measure = (row: Element): Box => {
      const r = row.getBoundingClientRect()
      const c = container.getBoundingClientRect()
      // How large it is seen right now (mid-glide too): the scale starts from there.
      const seen = mark.current?.getBoundingClientRect()
      return { top: r.top - c.top + container.scrollTop, left: r.left - c.left + container.scrollLeft, width: r.width, height: r.height, fromX: ratio(seen?.width, r.width), fromY: ratio(seen?.height, r.height), radius: getComputedStyle(row).borderRadius }
    }
    const leave = () => {
      under = null
      setBox(null)
    }
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const row = e.target instanceof Element ? e.target.closest(selector) : null
      if (!row || !container.contains(row)) return leave()
      under = row
      setBox(measure(row))
    }
    // Rows came or went, or the list changed size, under a still pointer: the background stays on its row.
    const follow = () => {
      if (!under) return
      if (!under.isConnected || !container.contains(under)) return leave()
      const next = measure(under)
      setBox((was) => (was && sameBox(was, next) ? was : next))
    }
    // A list scrolling under a still pointer (by itself, or with whatever holds it): the row is no longer where the
    // pointer is. Scrolling does not bubble, so it is heard on its way down from the document.
    const scrolled = (e: Event) => {
      const target = e.target
      if (target instanceof Node && (target.contains(container) || container.contains(target))) leave()
    }
    const page = container.ownerDocument
    container.addEventListener('pointerover', over)
    container.addEventListener('pointerleave', leave)
    page.addEventListener('scroll', scrolled, true)
    const rows = typeof MutationObserver === 'function' ? new MutationObserver(follow) : null
    rows?.observe(container, { childList: true, subtree: true })
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(follow) : null
    size?.observe(container)
    return () => {
      container.removeEventListener('pointerover', over)
      container.removeEventListener('pointerleave', leave)
      page.removeEventListener('scroll', scrolled, true)
      rows?.disconnect()
      size?.disconnect()
    }
  }, [container, selector])
  // One element or the other, with the same props: the list item is told apart only by its name and its role.
  const Mark = (as === 'li' ? m.li : m.div) as typeof m.div
  return (
    <Motion>
      <AnimatePresence>
        {box ? (
          <Mark
            key="hover"
            ref={mark}
            aria-hidden="true"
            {...(as === 'li' ? { role: 'presentation' } : {})}
            data-slot="hover-highlight"
            initial={false}
            animate={{ x: box.left, y: box.top, scaleX: box.fromX === 1 ? 1 : [box.fromX, 1], scaleY: box.fromY === 1 ? 1 : [box.fromY, 1], opacity: 1 }}
            exit={{ opacity: 0, transition: tr('leave') }}
            transition={tr('follow')}
            style={{ top: 0, left: 0, width: box.width, height: box.height, originX: 0, originY: 0, pointerEvents: 'none', ...(box.radius ? { borderRadius: box.radius } : {}) }}
            className={className}
          />
        ) : null}
      </AnimatePresence>
    </Motion>
  )
}
