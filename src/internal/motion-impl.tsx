// The chunk with Motion, loaded only with animations on (see `motion.ts`). What moves by script is played from here;
// every number it needs (times, travel, scales, springs) is the registry's (`motion-registry.ts`).
//
// A gesture or change in visible data explains what moved and why. Keep the initial state still.
// The current preset, per-movement overrides and reduced motion govern the response.
//
// The motion steps and curves live in `motion-registry.ts` and `motion.ts` (originally inspired by Fluent 2's role
// split, tuned to tighter tactile steps):
//   entering  decelerate (`decelerateMid`, cubic-bezier(0.16, 1, 0.3, 1)): it arrives fast and settles.
//   leaving   accelerate (`accelerateMin`, cubic-bezier(0.4, 0, 1, 1)): it gathers speed and is gone.
//   moving    easy ease (`easyEase`, cubic-bezier(0.22, 1, 0.36, 1)): what stays on the page and changes place settles smoothly.
// The app may choose another feel (`applyMotionFeel`, motion.ts): one of the four curves of CSS for every movement
// or the default role-based curves (`fluent`), and a pace that multiplies the times below:
//   90   `faster`  small and near: a press, a hint, the hover background, whatever leaves
//   140  `fast`    a button coming back, a card landing, a check mark
//   190  `normal`  a list making room, a menu opening
//   280  `large`   a dialog or a notice arriving
//   340  `peak`    a drawer, a page or the end of a path
// Scale is for what is itself pressed, stamped or cued (`MOTION_SCALE`): the button under the finger, the check mark,
// a count, and a surface that opens, which starts slightly smaller than it ends.
// Mostly `transform` and `opacity` move. The exceptions: the height of a row that closes up (`ROW_EXIT`) and of a
// content that changes size (`resize`), the corners and blur of a surface that opens from its origin (`expandFrom`)
// and the stroke of the check mark (`popCheck`).
// Every movement has a name (`MOVEMENTS`) and the person may turn it off, or turn on one of the keyboard: a movement
// that does not play has a time of 0 (`moveMs`), and every function below that plays one checks it first.
//
// `layout` is on (the items of a list slide into place): it needs `domMax` instead of `domAnimation`: with the gesture
// helpers the chunk goes from 94 to 157 kB minified (esbuild), and it only reaches the browser with animations on.
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { animate, hover, press, stagger } from 'motion'
import { animate as animateStyle } from 'motion/mini'
import { AnimatePresence, m, useIsPresent, useMotionValue, usePresence, type HTMLMotionProps } from 'motion/react'

import { FLUENT_BY_KIND, MOTION_SPRING, motionBlur, motionCurve, motionMs, motionSettings, motionSpring, moveMs, moves, useMotionFeel, useMotionSettings, type MotionKind } from './motion'
import { MOTION_SCALE, MOTION_TIMES, MOTION_TIMING, MOTION_TRAVEL, effectPlays, springEasing, type MotionSpringTransition, type MovementName } from './motion-registry'
import { MotionRoot } from './motion-primitives'
import { visibleBox } from './visible-box'

export { springValue } from 'motion'

export { m }
export { factIn, handWords, slideFrom, wordsIn } from './word-handoff'
export {
  MotionRoot,
  SlidingDigits,
  TextEffectView,
  TextMorphView,
  animateChatArrival,
  attachMagnetic,
  attachSpotlight,
  morphDecisionStage,
  resolveChatArrival,
  settleColorFan,
  type ChatArrivalKind,
  type ChatArrivalSpec,
  type TextMotionEffect,
  type TextMotionUnit,
} from './motion-primitives'

/**
 * Short duration tokens in milliseconds from `MOTION_TIMES` (`90 / 140 / 190`), keeping the legacy export name
 * (`FLUENT_DURATIONS`).
 */
export const FLUENT_DURATIONS = { faster: MOTION_TIMES.faster, fast: MOTION_TIMES.fast, normal: MOTION_TIMES.normal } as const

/**
 * Role-based cubic Bézier curves from `FLUENT_BY_KIND` (`enter`, `leave`, `move`), keeping the legacy export name
 * (`FLUENT_CURVES`). None leaves 0..1: nothing overshoots.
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
 * Durations in milliseconds at the default Rich pace. At runtime use `moveMs(name)` for the active settings.
 */
export const DURATION_MS = { toast: MOTION_TIMES.large, mark: MOTION_TIMES.faster, sheet: MOTION_TIMES.peak, row: MOTION_TIMES.normal, popup: MOTION_TIMES.normal, land: MOTION_TIMES.fast, throw: MOTION_TIMES.large, settle: MOTION_TIMES.fast } as const

const s = (ms: number) => ms / 1000

/** Durations in milliseconds of the gestures below. */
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
const NAMED: Record<keyof typeof MOTION, MovementName> = { enter: 'row-enter', list: 'row-close', leave: 'row-exit', slide: 'tab-pill', follow: 'hover-follow', turn: 'reveal', press: 'press', release: 'press' }

/** A movement as Motion takes it. */
export type Movement = { duration: number; ease: [number, number, number, number] }

/**
 * A movement of `MOTION` under the feel in use (`applyMotionFeel`): its time at the app's pace, on the app's curve; 0
 * when the settings turn its named movement off. With the `fluent` feel at the toolkit's own pace and the preset's
 * times its values are `MOTION`'s own.
 */
export function tr(name: keyof typeof MOTION, movement: MovementName = NAMED[name]): Movement {
  const [a, b, c, d] = motionCurve(KIND[name])
  const speed = motionSettings().speed[movement] ?? 1
  return { duration: moves(movement) ? s(motionMs(GESTURE_MS[name] * speed)) : 0, ease: [a, b, c, d] }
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
 * put there, it does not glide. `beyond` is the place above the last one, where a pushed-out notice goes. `late` for a
 * front notice covered by one that arrived on it: it goes only when the new one is in, so the page never shows between.
 */
export function NoticeCard({ y, stack, covered, late = false, enter, still = false, leaving, beyond, ...props }: Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit' | 'transition'> & { y: number; stack: boolean; covered: boolean; late?: boolean; enter: boolean; still?: boolean; leaving: NoticeLeaving; beyond: number }) {
  const to = leaving === 'closed' ? { opacity: 0, y: y + NOTICES.close.y } : leaving === 'pushed' ? { opacity: 0, y: beyond + NOTICES.pushed.y } : { opacity: covered ? 0 : 1, y }
  // Entering until its entrance has ended; from then on it only moves with the column, or leaves.
  const [arrived, setArrived] = useState(!enter)
  const stackMs = stack ? moveMs('toast') : 0
  const [a, b, c, d] = motionCurve(covered ? 'leave' : 'enter')
  const disclosure = {
    y: { duration: s(stackMs), ease: calmEase },
    opacity: { duration: s(Math.min(stackMs, motionMs(MOTION_TIMES.faster))), ease: [a, b, c, d] as [number, number, number, number], delay: late && covered ? tr('enter', 'toast').duration : 0 },
  }
  const arrival = { ...tr('enter', 'toast'), y: motionSpring('toast', 'surface') }
  const transition = still ? AT_ONCE : leaving ? tr('leave', 'toast') : !arrived ? arrival : stack ? disclosure : tr('list', 'toast')
  return <m.div {...props} initial={enter && moves('toast') ? NOTICES.enter : false} animate={to} transition={transition} onAnimationComplete={() => setArrived(true)} />
}

/**
 * The count of a pile of notices, above its upper edge (`y`): it goes up and comes down with that edge, in the time and
 * on the curve of the notices that open and close under it. Drawn where it is at first, it never arrives.
 */
export function NoticeStackHandle({ y, ...props }: Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit' | 'transition'> & { y: number }) {
  return <m.div {...props} initial={false} animate={{ y }} transition={{ duration: s(moveMs('toast')), ease: calmEase }} />
}

/** Motion's features for `NoticeCard`: the column is rendered by Ark's `Toaster`, so the provider goes around it. */
export function Notices({ children }: { children: ReactNode }) {
  return <MotionRoot>{children}</MotionRoot>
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
export function Presence({ children, pop = false, onExitComplete }: { children: ReactNode; /** The leaving element steps out of the flow at once and the others slide (`popLayout`). */ pop?: boolean; /** Every child that left is gone. */ onExitComplete?: () => void }) {
  return (
    <MotionRoot>
      <AnimatePresence initial={false} mode={pop ? 'popLayout' : 'sync'} onExitComplete={onExitComplete}>
        {children}
      </AnimatePresence>
    </MotionRoot>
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

/** What `ListRow` gives a row that is there: Motion's list item and its props, the same without the entrance, and `mark`. */
export type ListRowMotion = {
  Li: typeof m.li
  props: HTMLMotionProps<'li'>
  still: HTMLMotionProps<'li'>
  /** A swipe lets the row go `offset` px to its side: taken away right after, it leaves on from there to that side. */
  mark: (offset: number) => void
}

/** Where a leaving row was when it was given back: the room it held and its words, from which it comes back. */
type RowBack = { height: number; marginBottom: number; opacity: number; x: number }

/** How long a swipe that let a row go gives it its side, and how far a row goes that nothing threw (to the left). */
const SWIPE_HANDOFF_MS = 250
const ROW_LEAVE_PX = 12

/** A curve of `motionCurve` as Motion takes it. */
function curve(kind: MotionKind): Movement['ease'] {
  const [a, b, c, d] = motionCurve(kind)
  return [a, b, c, d]
}

function measureBack(shell: HTMLElement | null): RowBack | null {
  const inner = shell?.firstElementChild
  if (!shell || !inner) return null
  const words = getComputedStyle(inner)
  return {
    height: shell.getBoundingClientRect().height,
    marginBottom: parseFloat(getComputedStyle(shell).marginBottom) || 0,
    opacity: Number(words.opacity),
    x: words.transform === 'none' ? 0 : new DOMMatrixReadOnly(words.transform).m41,
  }
}

/**
 * One row of a list, direct child of `Presence` (the keyed rows of `ItemList`, `AttachmentsSection`, `FilterPopover`):
 * - added after the first drawing (`enter`), it fades and comes `rise` px into its place (4px down by default),
 *   `order` stagger steps after the first of the rows that came with it (`row-enter`; from the seventh on, with the first);
 * - taken away, it is drawn once more (`children(null)`) in an inert box (`as`) that keeps its room: its words fade
 *   toward the side a swipe let them go (`mark`) or 12px to the left (`row-exit`), the empty room stays `hold` ms at the
 *   pace, then closes, `gap` px past the space after it (`row-close`), and only then the row goes;
 * - given back while it leaves, it comes back from the room and the words it had then (`row-restore`), or at once
 *   with `restores` false.
 * `leaves` false: taken away, it goes at once.
 */
export function ListRow({ enter, order, hold, gap, leaves = true, restores = true, rise = -TRAVEL_PX.hint, as = 'li', children }: { enter: boolean; order: number; hold: number; gap: number; leaves?: boolean; restores?: boolean; rise?: number; as?: 'li' | 'div'; children: (row: ListRowMotion | null) => ReactNode }) {
  const [present, safeToRemove] = usePresence()
  const shell = useRef<HTMLLIElement>(null)
  const swipe = useRef<{ offset: number; at: number } | null>(null)
  const [entering, setEntering] = useState(enter)
  const Shell = (as === 'div' ? m.div : m.li) as typeof m.li
  const [leave, setLeave] = useState<{ from: number; to: number } | null>(null)
  const [back, setBack] = useState<RowBack | null>(null)
  const [settled, setSettled] = useState(true)
  useEffect(() => {
    if (!present && !leaves) safeToRemove?.()
  }, [present, leaves, safeToRemove])
  if (!present) {
    if (!leaves) return null
    const thrown = swipe.current && Date.now() - swipe.current.at <= SWIPE_HANDOFF_MS ? swipe.current.offset : 0
    const going = leave ?? { from: thrown, to: thrown === 0 ? -ROW_LEAVE_PX : thrown + Math.sign(thrown) * TRAVEL_PX.exit }
    if (leave === null) setLeave(going)
    const close = moveMs('row-close')
    const wait = moveMs('row-exit') + (hold > 0 && close > 0 ? motionMs(hold) : 0)
    return (
      // Its own key: drawn afresh, never as the row's own list item, so its movement starts as it mounts.
      <Shell key="leaving" ref={shell} data-slot="item-exit" aria-hidden="true" inert style={{ overflow: 'clip', pointerEvents: 'none' }} animate={{ height: 0, marginBottom: -gap }} transition={{ duration: s(close), delay: s(wait), ease: curve('move') }} onAnimationComplete={safeToRemove}>
        <m.div data-slot="item-exit-inner" initial={{ opacity: 1, x: going.from }} animate={{ opacity: 0, x: going.to }} transition={{ duration: s(moveMs('row-exit')), ease: curve('leave') }}>
          {children(null)}
        </m.div>
      </Shell>
    )
  }
  if (leave !== null) {
    const from = restores ? measureBack(shell.current) : null
    setLeave(null)
    setBack(from)
    setEntering(false)
    if (from) setSettled(false)
  }
  const gapMs = effectPlays('stagger', motionSettings()) ? motionMs(MOTION_TIMING.stagger.gap) : 0
  const props: HTMLMotionProps<'li'> = back
    ? { initial: back, animate: { height: 'auto', marginBottom: 0, opacity: 1, x: 0 }, transition: { duration: s(moveMs('row-restore')), ease: curve('move') }, style: settled ? undefined : { overflow: 'clip' }, onAnimationComplete: () => setSettled(true) }
    : entering
      ? { initial: { opacity: 0, y: rise }, animate: { opacity: 1, y: 0 }, transition: { duration: s(moveMs('row-enter')), ease: curve('enter'), delay: s(order < MOTION_TIMING.stagger.max ? order * gapMs : 0) } }
      : { initial: false }
  return children({ Li: m.li, props, still: back ? props : { initial: false }, mark: (offset) => { swipe.current = { offset, at: Date.now() } } })
}

/**
 * End on the element's own declaration. An empty final CSS keyframe resolves to the underlying style.
 * The individual translate/scale properties compose with the positioning or drag transform of the primitive.
 */
function enterStyle(el: Element, property: 'opacity' | 'translate' | 'scale', from: string, name: MovementName): { cancel: () => void } | undefined {
  const ms = moveMs(name)
  if (typeof el.animate !== 'function' || ms === 0) return
  const rest = (el as HTMLElement).style.getPropertyValue(property)
  return animateStyle(el, { [property]: [from, rest] }, { duration: s(ms), ease: [...motionCurve('enter')] })
}

/** What replaces a wait the person saw (a viewer's loaded page) fades in, in the time of `name`. Returns what stops it. */
export function fadeIn(el: Element, name: MovementName): () => void {
  const run = enterStyle(el, 'opacity', '0', name)
  return () => run?.cancel()
}

/**
 * A burst of the children of `el` (a `Milestone` reached): each flies to `to(i)` (a transform) and fades, in the time
 * of `name` on the curve of what enters. Returns what stops it.
 */
export function burst(el: Element, name: MovementName, to: (i: number) => string): () => void {
  const ms = moveMs(name)
  if (typeof el.animate !== 'function' || ms === 0) return () => {}
  const runs = Array.from(el.children, (node, i) => animateStyle(node, { opacity: [1, 0], transform: ['none', to(i)] }, { duration: s(ms), ease: curve('enter') }))
  return () => runs.forEach((run) => run.cancel())
}

/**
 * A number carried from `from` to `to` in `ms` on `ease`, each frame handed to `onUpdate` (a count running through its
 * values, a preview the caller draws), `onComplete` once it lands. Returns what stops it where it is.
 */
export function tween(from: number, to: number, ms: number, ease: 'linear' | ((t: number) => number), onUpdate: (value: number) => void, onComplete?: () => void): () => void {
  const run = animate(from, to, { duration: s(ms), ease, onUpdate, ...(onComplete ? { onComplete } : {}) })
  return () => run.stop()
}

/**
 * A page arriving from one side (a palette's next page, a flow's page chosen on its bar): it comes `px` along the line
 * (negative: from the start) and fades in, in the time of `nav-page` on the curve of what enters. Returns what stops it.
 */
export function enterPage(el: HTMLElement, px: number): () => void {
  const ms = moveMs('nav-page')
  if (typeof el.animate !== 'function' || ms === 0) return () => {}
  const run = animateStyle(el, { transform: [`translateX(${px}px)`, el.style.transform], opacity: ['0', el.style.opacity] }, { duration: s(ms), ease: curve('enter') })
  return () => run.cancel()
}

/**
 * What a finger let go of (a page it dragged sideways) settles back to its place from where it was left, without a
 * jolt, in the time of `swipe-page` on the calm spring. Nothing stays written on it. Returns what stops it.
 */
export function settle(el: HTMLElement): () => void {
  const from = el.style.transform
  el.style.transform = ''
  const ms = moveMs('swipe-page')
  if (typeof el.animate !== 'function' || ms === 0 || !from) return () => {}
  const run = animateStyle(el, { transform: [from, ''] }, { duration: s(ms), ease: calmEase })
  return () => run.cancel()
}

/**
 * A box easing from `from` to `to` pixels tall in `ms` on the calm spring (a wizard's next step, a palette's page),
 * clipped by `overflow` meanwhile; at rest it keeps no size of its own and `onDone` is told. Returns what stops it.
 */
export function resize(el: HTMLElement, from: number, to: number, ms: number, overflow: 'clip' | 'hidden', onDone?: () => void): () => void {
  if (typeof el.animate !== 'function' || ms <= 0) return () => {}
  const { height, overflow: own } = el.style
  const rest = () => Object.assign(el.style, { height, overflow: own })
  const run = animateStyle(el, { height: [`${from}px`, `${to}px`], overflow: [overflow, overflow] }, { duration: s(ms), ease: calmEase, onComplete: () => (rest(), onDone?.()) })
  return () => run.cancel()
}

/** A full-window variant of screen-expand. Clip the one live panel so labels keep their size.
 * The page only recedes during push-back, while the incoming panel still leaves it visible. */
export function revealMenu(panel: HTMLElement, frames: string[], page?: HTMLElement | null) {
  const ms = moveMs('screen-expand')
  if (!ms || typeof panel.animate !== 'function') return
  const timing = { duration: s(ms), ease: curve('move') }
  // An existing transform belongs to the page. Only take an unused scale channel.
  const recede = page && !page.contains(panel) && !page.style.scale ? page : null
  const clip = panel.style.clipPath
  const run = animateStyle(panel, { clipPath: frames }, timing)
  const back = recede && animateStyle(recede, { scale: ['1', String(MOTION_SCALE.richPopupFrom), '1'] }, timing)
  let live = true
  const restore = () => {
    if (!live) return
    live = false
    panel.style.clipPath = clip
    if (recede) recede.style.scale = ''
  }
  void Promise.all([run.finished, back?.finished]).then(restore, restore)
  return () => {
    if (!live) return
    run.cancel()
    back?.cancel()
    restore()
  }
}

/**
 * A surface growing out of what opened it (`screen-expand`: a card into its dialog, sheet or page): from the origin's
 * visible box at one uniform scale, so its text stays crisp, with the origin's corners, faint and (in Rich) blurred, to
 * its own place on the calm spring. Returns what stops it.
 */
export function expandFrom(surface: HTMLElement, origin: HTMLElement): () => void {
  const view = surface.ownerDocument.defaultView
  if (!view || typeof surface.animate !== 'function' || origin.ownerDocument !== surface.ownerDocument) return () => {}
  const from = visibleBox(origin, true)
  const to = surface.getBoundingClientRect()
  const ms = moveMs('screen-expand')
  if (!from || to.width <= 0 || to.height <= 0 || ms <= 0) return () => {}
  const dx = from.left + from.width / 2 - (to.left + to.width / 2)
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  const uniform = Math.min(0.96, Math.max(0.76, Math.min(from.width / to.width, from.height / to.height)))
  const blur = motionBlur()
  const { style } = surface
  const own = { transformOrigin: style.transformOrigin, willChange: style.willChange }
  const restore = () => Object.assign(style, own)
  Object.assign(style, { transformOrigin: 'center center', willChange: blur ? 'transform, opacity, filter' : 'transform, opacity' })
  // Each value ends on the surface's own (an empty keyframe is its underlying style): nothing stays written on it.
  const run = animateStyle(surface, {
    transform: [`translate(${dx}px, ${dy}px) scale(${uniform})`, style.transform],
    borderRadius: [view.getComputedStyle(origin).borderRadius || '0px', style.borderRadius],
    opacity: ['0.4', style.opacity],
    ...(blur ? { filter: ['blur(4px)', style.filter] } : {}),
  }, { duration: s(ms), ease: calmEase })
  void run.finished.then(restore, restore)
  return () => {
    run.cancel()
    restore()
  }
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
  // The path runs top-right -> bottom -> left (`M20 6L9 17l-5-5`): it grows from its end, so it draws left-to-right.
  if (path && moves('stamp')) animate(path, { pathLength: [0, 1], pathOffset: [1, 0] }, { duration: s(moveMs('stamp')), ease: curve('enter') })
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
  return { initial: false, exit: ROW_EXIT.exit, transition: { duration: s(moveMs('row-close')), ease: curve('move'), opacity: tr('leave') } }
}

/**
 * The pills of a `SpeedDial`, as Motion Primitives' AnimatedGroup moves a group (variants, `delayChildren: stagger`),
 * with an exit: they come in one after the other from the trigger's side (`speed-dial`: 0.75rem and a little smaller,
 * on the calm spring, the fade on the curve of what enters), and leave all together in the toolkit's shortest time,
 * shrinking a little. The scrim fades in, in the short time, and out with them. `item(own)`: a pill settles at its own
 * opacity (a disabled one is dimmed).
 */
export function fan(up: boolean): { group: HTMLMotionProps<'div'>; item: (own: number) => HTMLMotionProps<'button'>; scrim: HTMLMotionProps<'div'> } {
  const enter = s(moveMs('speed-dial'))
  const gap = effectPlays('stagger', motionSettings()) ? s(motionMs(MOTION_TIMING.stagger.gap)) : 0
  const leave = { duration: s(motionMs(MOTION_TIMES.faster)), ease: curve('leave') }
  return {
    group: { initial: 'hidden', animate: 'shown', exit: 'gone', variants: { shown: { transition: { delayChildren: stagger(gap, { from: up ? 'last' : 'first' }) } } } },
    item: (own) => ({ variants: {
      hidden: { opacity: 0, y: up ? '0.75rem' : '-0.75rem', scale: 0.9 },
      shown: { opacity: own, y: '0rem', scale: 1, transition: { duration: enter, ease: calmEase, opacity: { duration: enter, ease: curve('enter') } } },
      gone: { opacity: 0, scale: MOTION_SCALE.popupLeave, transition: leave },
    } }),
    scrim: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: leave }, transition: { duration: s(motionMs(MOTION_TIMES.fast)), ease: curve('enter') } },
  }
}

/**
 * What a gesture takes away where it stands (a dismissed answer), as a child of `Presence`: it fades and rises the
 * length of a hint in the time of `name`, on the curve of what leaves. Given back, it comes back the same way.
 */
export function leaveUp(name: MovementName): HTMLMotionProps<'div'> {
  const away = { opacity: 0, y: -TRAVEL_PX.hint }
  return { initial: away, animate: { opacity: 1, y: 0 }, exit: away, transition: { duration: s(moveMs(name)), ease: curve('leave') } }
}

/**
 * What changes place among others while staying (a cell of a reordered grid), as Motion Primitives moves it: Motion's
 * layout projection, by position only (its size snaps), in the time of `name` on the curve of what moves. Give the
 * element a `layoutDependency` that changes only with the order, so a later drawing or a resize does not move it.
 */
export function glide(name: MovementName): { layout: 'position'; transition: Movement } {
  return { layout: 'position', transition: { duration: s(moveMs(name)), ease: curve('move') } }
}

/**
 * The props of an `m` element arriving among others that stay (a row added to a summary): it fades in, in the time of
 * `name` on the curve of what enters. With `name` off it is there at once (no props, so not one frame unseen).
 */
export function arrive(name: MovementName): { initial?: { opacity: number }; animate?: { opacity: number }; transition?: Movement } {
  const ms = moveMs(name)
  return ms ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: s(ms), ease: curve('enter') } } : {}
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
export function settleCard(el: Element, from: { translate: string; rotate: string }): Animation | undefined {
  if (typeof el.animate !== 'function') return
  // Only the start is given: the end is the card's own place, whatever its style says once it is drawn again.
  const duration = moveMs('card-land')
  if (duration === 0) return
  return el.animate([{ ...from, offset: 0 }], { duration, easing: bezier(motionCurve('enter')) })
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
 * also brings back to rest a control left while pressed or coming back. A disabled button does not move.
 */
export function pressable(el: HTMLElement, { hoverScale = PRESS_SCALE.hover, tapScale }: { hoverScale?: number; tapScale?: number } = {}): () => void {
  const idle = (target: Element) => !moves('press') || target.matches(':disabled, [aria-disabled="true"]') || target.closest('[data-no-press-scale]') !== null
  let running: { stop: () => void } | null = null
  let previousStyle: { scale: string; transform: string } | undefined
  // False from a press until its release has ended: Motion then still holds a scale and draws it on its next frame.
  let settled = true
  const to = (scale: number, transition: Movement | MotionSpringTransition) => {
    previousStyle ??= { scale: el.style.scale, transform: el.style.transform }
    const next = animate(el, { scale }, transition)
    running = next
    settled = false
    if (scale === 1) void next.finished.then(() => { if (running === next) settled = true }, () => {})
  }
  const releaseTransition = () => effectPlays('bounce', motionSettings()) ? motionSpring('press', 'press') : tr('release')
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
  const up = () => to(over ? hoverScale : 1, releaseTransition())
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
    if (!settled) {
      // Left while pressed or coming back (a button its own click disables, motion taken away): a style put back here
      // would be drawn over by the scale Motion holds, and the control would stay small. Motion brings it back.
      animate(el, { scale: 1 }, moves('press') ? releaseTransition() : { duration: 0 })
      return
    }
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
 * mark's own: Motion hands a mark over to the next only when the two differ. When `tab-pill` does not play it has no
 * `layoutId`, so the new mark is drawn in its item in the same frame and the old one never lingers.
 */
export function Highlight({ id, className }: { id: string; className?: string }) {
  const own = useId()
  useMotionSettings()
  useMotionFeel()
  // Motion registers a shared mark on mount. Rejoin the group when the movement is enabled in place.
  const layoutId = moves('tab-pill') ? id : undefined
  return (
    <MotionRoot>
      <m.span key={layoutId} aria-hidden="true" data-slot="highlight" layoutId={layoutId} layoutDependency={own} transition={motionSpring('tab-pill', 'calm')} className={className} />
    </MotionRoot>
  )
}

/** One arrow that turns a quarter when its group opens. Closed, it points at its label: the scale mirrors outside the turn. */
export function Turn({ open, children }: { open: boolean; children: ReactNode }) {
  useMotionSettings()
  useMotionFeel()
  return (
    <MotionRoot>
      <m.span aria-hidden="true" initial={false} animate={{ rotate: open ? 90 : 0 }} transition={motionSpring('reveal', 'calm')} className="inline-flex rtl:-scale-x-100">
        {children}
      </m.span>
    </MotionRoot>
  )
}

type Box = { top: number; left: number; width: number; height: number; fromX: number; fromY: number; radius: string }

/** A size ratio to start from, or 1 when there is nothing to start from or the difference is not worth a movement. */
const ratio = (from: number | undefined, to: number) => (from && to && Math.abs(from / to - 1) > 0.001 ? from / to : 1)

/** The same place and size: nothing to draw again. */
const sameBox = (a: Box, b: Box) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height && a.radius === b.radius

/** The same box dimensions and corners: position moves imperatively via `x`/`y` without a React re-render. */
const sameShape = (a: Box, b: Box) => a.width === b.width && a.height === b.height && a.radius === b.radius

/** Maximum gap (px) between two adjacent matching rows bridged without dropping the hover highlight. */
const MAX_ROW_GAP_PX = 16

/** Whether `(px, py)` sits strictly in the gap between two adjacent rows (vertical or horizontal, LTR or RTL). */
function inRowGap(container: HTMLElement, ancestor: Element, under: Element, selector: string, skip: Element | null, px: number, py: number): boolean {
  let item: Element | null = under
  while (item && item.parentElement !== ancestor) item = item.parentElement
  if (!item) return false
  const u = under.getBoundingClientRect()
  const matchRow = (el: Element | null): Element | null => {
    if (!el || el === skip || el.hasAttribute('inert')) return null
    return el.matches(selector) ? el : el.querySelector(selector)
  }
  for (const sib of [item.previousElementSibling, item.nextElementSibling]) {
    const other = matchRow(sib)
    if (!other || !container.contains(other)) continue
    const b = other.getBoundingClientRect()
    const top = u.bottom <= b.top + 1 ? u : b.bottom <= u.top + 1 ? b : null
    if (top) {
      const bot = top === u ? b : u
      if (bot.top - top.bottom <= MAX_ROW_GAP_PX && py >= top.bottom - 1 && py <= bot.top + 1 && px >= Math.min(u.left, b.left) && px <= Math.max(u.right, b.right)) {
        return true
      }
      continue
    }
    const left = u.right <= b.left + 1 ? u : b.right <= u.left + 1 ? b : null
    if (left) {
      const right = left === u ? b : u
      if (right.left - left.right <= MAX_ROW_GAP_PX && px >= left.right - 1 && px <= right.left + 1 && py >= Math.min(u.top, b.top) && py <= Math.max(u.bottom, b.bottom)) {
        return true
      }
    }
  }
  return false
}

/**
 * One hover background for the whole container: it appears at once on the first row, glides with the pointer from row
 * to row (`hover-follow`, critically damped `follow` spring matching the 90 ms `faster` budget) and fades when the
 * pointer leaves. Position (`x`, `y`) is driven imperatively on `pointerover` with zero React commit stall, while size
 * changes animate via `scaleX`/`scaleY` so rows of different heights morph cleanly without animating layout size.
 * The rows are found by `selector` (delegation: no handler per row); `container` must be positioned. A mouse or a pen:
 * a finger has no hover. It never takes the pointer from the rows under it. It follows its row: when rows come or go,
 * or the list is resized, it is measured again, and it is gone with a row that left; when anything scrolls the list
 * under a still pointer it fades, since the row is no longer under the pointer. `as` is the element it is drawn as:
 * `li` inside a `<ul>` or an `<ol>`, which may hold nothing else.
 */
export function HoverHighlight({ container, selector, className, as = 'div' }: { container: HTMLElement | null; selector: string; className?: string; as?: 'div' | 'li' }) {
  // null fades on leave. Drop the whole presence immediately when a selection takes over the row.
  const [box, setBox] = useState<Box | null | undefined>(undefined)
  const mark = useRef<HTMLDivElement | null>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  useMotionSettings()
  useMotionFeel()
  useEffect(() => {
    if (!container) return
    // The row the background is under, while there is one.
    let under: Element | null = null
    let target: Box | undefined
    let animX: { stop: () => void } | null = null
    let animY: { stop: () => void } | null = null
    const stopMotion = () => {
      animX?.stop()
      animY?.stop()
      animX = null
      animY = null
    }
    const measure = (row: Element): { next: Box; seen: DOMRect | undefined; originX: number; originY: number } => {
      const r = row.getBoundingClientRect()
      const c = container.getBoundingClientRect()
      const seen = mark.current?.getBoundingClientRect()
      const originY = c.top - container.scrollTop
      const originX = c.left - container.scrollLeft
      const next: Box = {
        top: r.top - originY, left: r.left - originX, width: r.width, height: r.height,
        fromX: ratio(seen?.width, r.width), fromY: ratio(seen?.height, r.height),
        radius: getComputedStyle(row).borderRadius,
      }
      return { next, seen, originX, originY }
    }
    const moveTo = (next: Box, seen: DOMRect | undefined, originX: number, originY: number) => {
      const transition = motionSpring('hover-follow', 'follow')
      stopMotion()
      if (!seen || ('duration' in transition && transition.duration === 0)) {
        x.jump(next.left)
        y.jump(next.top)
        return
      }
      const curLeft = seen.left - originX
      const curTop = seen.top - originY
      // Keep momentum through consecutive rows. On a turn, freeze at the painted position inside the input event
      // and restart with zero velocity so an old frame can never slip past the turn.
      const reversed = Boolean(
        target && (
          (next.top - target.top) * (target.top - curTop) < 0 ||
          (next.left - target.left) * (target.left - curLeft) < 0
        ),
      )
      if (reversed) {
        x.jump(curLeft)
        y.jump(curTop)
      }
      const opts = reversed ? { ...transition, velocity: 0 } : transition
      if (Math.abs(x.get() - next.left) < 0.05) x.jump(next.left)
      else animX = animate(x, next.left, opts)
      if (Math.abs(y.get() - next.top) < 0.05) y.jump(next.top)
      else animY = animate(y, next.top, opts)
    }
    const leave = () => {
      under = null
      target = undefined
      setBox(null)
    }
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const row = e.target instanceof Element ? e.target.closest(selector) : null
      if (!row || !container.contains(row)) {
        // Crossing the inter-row gap between two adjacent matching rows keeps the highlight solid at any speed.
        if (under !== null && under.isConnected && e.target instanceof Element && e.target.contains(under) && inRowGap(container, e.target, under, selector, mark.current, e.clientX, e.clientY)) {
          return
        }
        return leave()
      }
      if (row === under) return
      under = row
      const { next, seen, originX, originY } = measure(row)
      moveTo(next, seen, originX, originY)
      target = next
      setBox((was) => (was && sameShape(was, next) ? was : next))
    }
    // Rows came or went, a row stopped being one (it became the chosen one), or the list changed size, under a still
    // pointer: the background stays on its row, or leaves at once the row that no longer is one.
    const follow = () => {
      if (!under) return
      if (!under.isConnected || !container.contains(under)) return leave()
      if (!under.matches(selector)) {
        stopMotion()
        under = null
        target = undefined
        setBox(undefined)
        return
      }
      const { next, seen, originX, originY } = measure(under)
      if (target && sameBox(target, next)) return
      moveTo(next, seen, originX, originY)
      target = next
      setBox((was) => (was && sameShape(was, next) ? was : next))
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
    // A row stops being one without moving (`aria-current` set on it): the attributes the selector names are heard too.
    rows?.observe(container, { childList: true, subtree: true, attributeFilter: Array.from(selector.matchAll(/\[\s*([\w-]+)/g), (match) => match[1]!) })
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(follow) : null
    size?.observe(container)
    return () => {
      stopMotion()
      container.removeEventListener('pointerover', over)
      container.removeEventListener('pointerleave', leave)
      page.removeEventListener('scroll', scrolled, true)
      rows?.disconnect()
      size?.disconnect()
    }
  }, [container, selector, x, y])
  if (box === undefined) return null
  const spring = motionSpring('hover-follow', 'follow')
  // One element or the other, with the same props: the list item is told apart only by its name and its role.
  const Mark = (as === 'li' ? m.li : m.div) as typeof m.div
  return (
    <MotionRoot>
      <AnimatePresence>
        {box ? (
          <Mark
            key="hover"
            ref={mark}
            aria-hidden="true"
            {...(as === 'li' ? { role: 'presentation' } : {})}
            data-slot="hover-highlight"
            initial={false}
            animate={{
              scaleX: box.fromX === 1 ? 1 : [box.fromX, 1],
              scaleY: box.fromY === 1 ? 1 : [box.fromY, 1],
              opacity: 1,
            }}
            exit={{ opacity: 0, transition: tr('leave', 'hover-follow') }}
            transition={spring}
            style={{ x, y, top: 0, left: 0, width: box.width, height: box.height, originX: 0, originY: 0, pointerEvents: 'none', ...(box.radius ? { '--row-radius': box.radius, borderRadius: 'var(--row-radius)' } : {}) }}
            className={className}
          />
        ) : null}
      </AnimatePresence>
    </MotionRoot>
  )
}
