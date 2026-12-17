// Lightweight Motion Primitives engine inside Sigrid's configurability shell.
// Adapted from Motion Primitives (MIT, Copyright (c) 2024 ibelick,
// https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core):
// `sliding-number.tsx`, `text-effect.tsx`, `text-morph.tsx`, `magnetic.tsx`, `spotlight.tsx`, `carousel.tsx`,
// `animated-group.tsx`, `transition-panel.tsx`, `disclosure.tsx`.
// Loaded exclusively through the lazy `motion-impl` chunk (zero cost when motion is off or reduced).
// Every transition reads Sigrid's registry (`motionSpring`, `motionBlur`, `effectPlays`, `motionFeel`).
import { useId, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { animate, motionValue, spring, type AnimationPlaybackControls } from 'motion'
import { animate as animateStyle } from 'motion/mini'
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m, type Transition, type Variants } from 'motion/react'

import { motionBlur, motionCurve, motionMs, motionSettings, motionSpring, moveMs, moves, useMotionFeel, useMotionSettings } from './motion'
import { MOTION_SCALE, MOTION_TIMING, MOTION_TRAVEL, effectPlays, springEasing, type MotionPhysicsName, type MotionSpringTransition, type MovementName } from './motion-registry'

/** Motion Primitives Carousel's drag and spring settle, projected onto one shared hinge instead of a track. */
export function settleColorFan(from: number, to: number, onUpdate: (spread: number) => void) {
  const playback = animate(from, to, { ...motionSpring('color-fan', 'surface'), onUpdate })
  return () => playback.stop()
}

/**
 * The one LazyMotion + reduced-motion boundary of Sigrid: the lazy chunk's renderers and the `/motion` entry's
 * `MotionEngineRoot` both render it. `transition` is the default of every movement under it.
 */
export function MotionRoot({ transition, children }: { transition?: Transition | undefined; children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" {...(transition ? { transition } : {})}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

// --- SlidingDigits (adapted from `sliding-number.tsx`) ---

type DigitToken =
  | { kind: 'digit'; key: string; value: number }
  | { kind: 'static'; key: string; text: string }

function tokenizeFormattedNumber(formatted: string, hasDecimal: boolean): DigitToken[] {
  const chars = Array.from(formatted)
  let decimalIndex = -1
  if (hasDecimal) {
    // Locate the last non-digit separator followed exclusively by trailing digits (and optional suffix).
    let seenTrailingDigit = false
    for (let i = chars.length - 1; i >= 0; i--) {
      const ch = chars[i]!
      if (ch >= '0' && ch <= '9') {
        seenTrailingDigit = true
      } else if (seenTrailingDigit) {
        decimalIndex = i
        break
      }
    }
  }

  let intDigits = 0
  for (let i = 0; i < (decimalIndex === -1 ? chars.length : decimalIndex); i++) {
    const ch = chars[i]!
    if (ch >= '0' && ch <= '9') intDigits++
  }

  const tokens: DigitToken[] = []
  let intPos = intDigits
  let decPos = 0
  let staticIndex = 0
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!
    if (ch >= '0' && ch <= '9') {
      const inDecimal = decimalIndex !== -1 && i > decimalIndex
      const key = inDecimal ? `dec-${decPos++}` : `int-${--intPos}`
      tokens.push({ kind: 'digit', key, value: Number(ch) })
    } else {
      tokens.push({ kind: 'static', key: `sep-${staticIndex++}-${ch}`, text: ch })
    }
  }
  return tokens
}

function shortestDelta(fromDigit: number, toDigit: number): number {
  let delta = toDigit - fromDigit
  if (delta > 5) delta -= 10
  else if (delta < -5) delta += 10
  return delta
}

function SlidingDigitColumn({ digit, movement }: { digit: number; movement: MovementName }) {
  const outgoing = useRef<HTMLSpanElement>(null)
  const previous = useRef(digit)
  const playback = useRef<AnimationPlaybackControls | null>(null)

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = digit
    const glyph = outgoing.current
    // A burst replaces the incoming glyph in place. The roller always lands on the actual text.
    if (from === digit || !glyph?.parentElement || playback.current?.state === 'running') return
    const transition = motionSpring(movement, 'digit')
    if (!('type' in transition)) return
    const up = shortestDelta(from, digit) > 0
    glyph.dataset.digit = String(from)
    glyph.style.top = up ? '-100%' : '100%'
    // A hidden window sends no finish event: Motion would stop the ended roll, and throw if its digit is not drawn.
    playback.current?.cancel()
    playback.current = animateStyle(
      glyph.parentElement,
      { transform: [up ? 'translateY(100%)' : 'translateY(-100%)', 'translateY(0%)'] },
      { ...transition, type: spring },
    )
  }, [digit, movement])
  useLayoutEffect(() => () => playback.current?.cancel(), [])

  return (
    <span data-slot="sliding-digit" className="relative inline-block w-[1ch] overflow-x-visible overflow-y-clip leading-none tabular-nums">
      <span data-slot="sliding-digit-roller" className="relative block">
        {digit}
        <span ref={outgoing} aria-hidden="true" className="pointer-events-none absolute inset-x-0 select-none" />
      </span>
    </span>
  )
}

/** Per-digit spring odometer for formatted numeric figures. Preserves exact `textContent` and clipboard copy. */
export function SlidingDigits({
  formatted,
  hasDecimal = false,
  movement = 'live',
}: {
  formatted: string
  hasDecimal?: boolean | undefined
  movement?: MovementName | undefined
}) {
  const tokens = useMemo(() => tokenizeFormattedNumber(formatted, hasDecimal), [formatted, hasDecimal])
  return (
    <span data-slot="sliding-digits" dir="ltr" className="relative inline-flex items-baseline tabular-nums">
      {tokens.map((token) =>
        token.kind === 'digit' ? (
          <SlidingDigitColumn key={token.key} digit={token.value} movement={movement} />
        ) : (
          <span key={token.key}>{token.text}</span>
        ),
      )}
    </span>
  )
}

// --- TextEffectView & TextMorphView (adapted from `text-effect.tsx` & `text-morph.tsx`) ---

export type TextMotionEffect = 'fade-in-blur' | 'blur' | 'slide' | 'scale' | 'fade'
export type TextMotionUnit = 'word' | 'character' | 'flap' | 'morph'

function segmentText(text: string, unit: 'word' | 'character' | 'flap'): string[] {
  if (unit === 'word') return text.split(/(\s+)/)
  const Segmenter = (Intl as typeof Intl & { Segmenter?: new () => { segment(input: string): Iterable<{ segment: string }> } }).Segmenter
  return Segmenter ? Array.from(new Segmenter().segment(text), (part) => part.segment) : Array.from(text)
}

function buildEffectVariants(unit: 'word' | 'character' | 'flap', effect: TextMotionEffect, blur: boolean): Variants {
  if (unit === 'flap') {
    return {
      hidden: { opacity: 0, rotateX: -85, transformOrigin: '50% 60%' },
      visible: { opacity: 1, rotateX: 0, transformOrigin: '50% 60%' },
      exit: { opacity: 0, rotateX: 75, transformOrigin: '50% 40%' },
    }
  }
  const useBlur = blur && (effect === 'fade-in-blur' || effect === 'blur')
  const dy = effect === 'fade-in-blur' || effect === 'slide' ? 10 : 0
  const scaleFrom = effect === 'scale' ? 0.84 : 1
  return {
    hidden: {
      opacity: 0,
      ...(dy ? { y: dy } : {}),
      ...(scaleFrom !== 1 ? { scale: scaleFrom } : {}),
      ...(useBlur ? { filter: 'blur(4px)' } : {}),
    },
    visible: {
      opacity: 1,
      ...(dy ? { y: 0 } : {}),
      ...(scaleFrom !== 1 ? { scale: 1 } : {}),
      ...(useBlur ? { filter: 'blur(0px)' } : {}),
    },
    exit: {
      opacity: 0,
      ...(dy ? { y: -Math.round(dy * 0.6) } : {}),
      ...(scaleFrom !== 1 ? { scale: scaleFrom } : {}),
      ...(useBlur ? { filter: 'blur(4px)' } : {}),
    },
  }
}

/** Character-level shared-layout text morphing (adapted from Motion Primitives `TextMorph`). */
export function TextMorphView({ children }: { children: string }) {
  const uniqueId = useId()
  const settings = useMotionSettings()
  const feel = useMotionFeel()
  const transition = motionSpring('count-up', 'digit')
  const blur = motionBlur()

  const characters = useMemo(() => {
    const counts: Record<string, number> = {}
    const chars = segmentText(children, 'character')
    return chars.map((char) => {
      const lower = char.toLowerCase()
      counts[lower] = (counts[lower] ?? 0) + 1
      return {
        id: `${uniqueId}-${lower}${counts[lower]}`,
        label: char === ' ' ? '\u00A0' : char,
      }
    })
  }, [children, uniqueId])

  const hiddenState = blur ? { opacity: 0, filter: 'blur(3px)' } : { opacity: 0 }
  const visibleState = blur ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 1 }
  // Force re-evaluation when settings/pace change without remounting characters.
  void settings
  void feel

  return (
    <MotionRoot>
      <span data-slot="motion-text" data-motion-kind="morph" className="relative inline-flex flex-wrap items-baseline">
        <span className="sr-only">{children}</span>
        <AnimatePresence mode="popLayout" initial={false}>
          {characters.map((ch) => (
            <m.span
              key={ch.id}
              layoutId={ch.id}
              aria-hidden="true"
              initial={hiddenState}
              animate={visibleState}
              exit={hiddenState}
              transition={transition}
              className="inline-block"
            >
              {ch.label}
            </m.span>
          ))}
        </AnimatePresence>
      </span>
    </MotionRoot>
  )
}

/** Staggered word/character/flap text effect (adapted from Motion Primitives `TextEffect`). Still on first paint. */
export function TextEffectView({
  children,
  by = 'word',
  effect = 'fade-in-blur',
}: {
  children: string
  by?: 'word' | 'character' | 'flap' | undefined
  effect?: TextMotionEffect | undefined
}) {
  const settings = useMotionSettings()
  const feel = useMotionFeel()
  const segments = useMemo(() => segmentText(children, by), [children, by])
  const blur = motionBlur()
  const stagger = effectPlays('stagger', settings)
  const itemTransition = motionSpring('count-up', 'digit')
  const itemVariants = useMemo(() => buildEffectVariants(by, effect, blur), [by, effect, blur])
  const perDelay = stagger ? Math.min(0.032, 0.18 / Math.max(segments.length, 1)) * feel.pace : 0
  const containerVariants = useMemo<Variants>(
    () => ({
      hidden: {},
      visible: { transition: { staggerChildren: perDelay } },
      exit: { transition: { staggerChildren: perDelay * 0.5, staggerDirection: -1 } },
    }),
    [perDelay],
  )

  return (
    <MotionRoot>
      <span data-slot="motion-text" data-motion-kind={by} className="relative inline-block">
        <span className="sr-only">{children}</span>
        <AnimatePresence mode="popLayout" initial={false}>
          <m.span
            key={children}
            aria-hidden="true"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={containerVariants}
            className="inline-block"
            style={by === 'flap' ? { perspective: '10em' } : undefined}
          >
            {segments.map((part, index) =>
              part.trim() ? (
                <m.span
                  key={`${index}-${part}`}
                  variants={itemVariants}
                  transition={itemTransition}
                  className="inline-block max-w-full wrap-anywhere"
                >
                  {part}
                </m.span>
              ) : (
                <span key={`ws-${index}`} className="whitespace-pre">
                  {part}
                </span>
              ),
            )}
          </m.span>
        </AnimatePresence>
      </span>
    </MotionRoot>
  )
}

// --- Imperative spring controllers (zero React state, zero DOM wrappers, zero document listeners) ---

/**
 * Spring-driven magnetic attraction for desktop buttons (adapted from Motion Primitives `Magnetic`).
 * Uses `el.style.translate` (GPU-composited, never collides with `pressable`'s `scale`) and preserves
 * velocity across rapid pointer moves.
 */
export function attachMagnetic(el: HTMLElement, maxPx: number): () => void {
  const x = motionValue(0)
  const y = motionValue(0)
  let animX: AnimationPlaybackControls | null = null
  let animY: AnimationPlaybackControls | null = null
  let baseRect: { left: number; top: number; width: number; height: number } | null = null
  let active = false

  const sync = () => {
    const cx = x.get()
    const cy = y.get()
    if (!active && Math.abs(cx) < 0.05 && Math.abs(cy) < 0.05) {
      el.style.translate = ''
      return
    }
    el.style.translate = `${Math.round(cx * 100) / 100}px ${Math.round(cy * 100) / 100}px`
  }

  const unsubX = x.on('change', sync)
  const unsubY = y.on('change', sync)

  const captureRect = () => {
    const rect = el.getBoundingClientRect()
    baseRect = { left: rect.left - x.get(), top: rect.top - y.get(), width: rect.width, height: rect.height }
    return baseRect
  }

  const drive = (tx: number, ty: number) => {
    const transition = motionSpring('magnetic', 'magnetic')
    animX?.stop()
    animY?.stop()
    animX = animate(x, tx, transition)
    animY = animate(y, ty, transition)
  }

  const onEnter = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !moves('magnetic')) return
    captureRect()
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !moves('magnetic')) return
    const rect = baseRect ?? captureRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const rawX = ((event.clientX - cx) / Math.max(rect.width / 2, 1)) * maxPx
    const rawY = ((event.clientY - cy) / Math.max(rect.height / 2, 1)) * maxPx
    const dist = Math.hypot(rawX, rawY)
    const ratio = dist > maxPx ? maxPx / dist : 1
    active = true
    el.setAttribute('data-magnetic-active', '')
    drive(rawX * ratio, rawY * ratio)
  }

  const reset = () => {
    baseRect = null
    if (!active && x.get() === 0 && y.get() === 0) return
    active = false
    el.removeAttribute('data-magnetic-active')
    drive(0, 0)
  }

  el.addEventListener('pointerenter', onEnter)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', reset)
  el.addEventListener('pointercancel', reset)
  el.addEventListener('blur', reset)

  return () => {
    el.removeEventListener('pointerenter', onEnter)
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', reset)
    el.removeEventListener('pointercancel', reset)
    el.removeEventListener('blur', reset)
    animX?.stop()
    animY?.stop()
    unsubX()
    unsubY()
    el.removeAttribute('data-magnetic-active')
    el.style.translate = ''
  }
}

/**
 * Spring-driven pointer spotlight for cards (adapted from Motion Primitives `Spotlight`).
 * Seeds immediately on first hover (never streaks from 0,0) and glides smoothly behind the cursor via
 * CSS variables `--spotlight-x` / `--spotlight-y` with zero React re-renders or extra DOM layers.
 */
export function attachSpotlight(el: HTMLElement): () => void {
  const x = motionValue(0)
  const y = motionValue(0)
  let animX: AnimationPlaybackControls | null = null
  let animY: AnimationPlaybackControls | null = null
  let seeded = false

  const unsubX = x.on('change', value => el.style.setProperty('--spotlight-x', `${Math.round(value * 10) / 10}px`))
  const unsubY = y.on('change', value => el.style.setProperty('--spotlight-y', `${Math.round(value * 10) / 10}px`))

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !moves('spotlight')) return
    const box = el.getBoundingClientRect()
    const tx = event.clientX - box.left
    const ty = event.clientY - box.top
    if (!seeded) {
      seeded = true
      el.setAttribute('data-spotlight-active', '')
      x.jump(tx)
      y.jump(ty)
      if (tx === 0) el.style.setProperty('--spotlight-x', '0px')
      if (ty === 0) el.style.setProperty('--spotlight-y', '0px')
      return
    }
    const transition = motionSpring('spotlight', 'spotlight')
    animX?.stop()
    animY?.stop()
    animX = animate(x, tx, transition)
    animY = animate(y, ty, transition)
  }

  const clear = () => {
    seeded = false
    animX?.stop()
    animY?.stop()
    el.removeAttribute('data-spotlight-active')
  }

  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', clear)
  el.addEventListener('pointercancel', clear)

  return () => {
    el.removeEventListener('pointermove', onMove)
    el.removeEventListener('pointerleave', clear)
    el.removeEventListener('pointercancel', clear)
    animX?.stop()
    animY?.stop()
    unsubX()
    unsubY()
    el.removeAttribute('data-spotlight-active')
    el.style.removeProperty('--spotlight-x')
    el.style.removeProperty('--spotlight-y')
  }
}

// --- AI Chat, Conversation, Inquiry & Suggestions choreography (adapted from `animated-group.tsx`, `transition-panel.tsx`, `disclosure.tsx`) ---

export type ChatArrivalKind = 'turn' | 'block' | 'chip'

export type ChatArrivalSpec = {
  readonly plays: boolean
  readonly duration: number
  readonly delay: number
  readonly dy: number
  readonly blur: boolean
  readonly ease: ((progress: number) => number) | [number, number, number, number]
  readonly spring: MotionSpringTransition
}

function enterEase(): [number, number, number, number] {
  const [a, b, c, d] = motionCurve('enter')
  return [a, b, c, d]
}

const CHAT_ARRIVAL_MAP: Readonly<Record<ChatArrivalKind, { movement: MovementName; profile: MotionPhysicsName; dy: number }>> = {
  turn: { movement: 'row-enter', profile: 'layout', dy: MOTION_TRAVEL.row },
  block: { movement: 'note', profile: 'surface', dy: MOTION_TRAVEL.hint },
  chip: { movement: 'chip', profile: 'layout', dy: MOTION_TRAVEL.hint },
}

/**
 * Resolves a Motion Primitives `AnimatedGroup` (`blur-slide` / `slide`) arrival spec against Sigrid's active preset,
 * pace, per-movement speed, stagger switch and blur rules. Pure and deterministic for tests and WAAPI dispatch.
 */
export function resolveChatArrival(kind: ChatArrivalKind, index = 0): ChatArrivalSpec {
  const { movement, profile, dy } = CHAT_ARRIVAL_MAP[kind]
  const enterCurve = enterEase()
  const ms = moveMs(movement)
  const resolvedSpring = motionSpring(movement, profile)
  if (!moves(movement) || ms <= 0 || !('type' in resolvedSpring)) {
    return { plays: false, duration: 0, delay: 0, dy: 0, blur: false, ease: enterCurve, spring: { duration: 0 } }
  }
  const settings = motionSettings()
  const staggerOn = index > 0 && index < MOTION_TIMING.stagger.max && effectPlays('stagger', settings)
  const delay = staggerOn ? (index * motionMs(MOTION_TIMING.stagger.gap)) / 1000 : 0
  const ease = 'stiffness' in resolvedSpring ? springEasing(resolvedSpring).ease : enterCurve
  return {
    plays: true,
    duration: ms / 1000,
    delay,
    dy,
    blur: motionBlur(),
    ease,
    spring: resolvedSpring,
  }
}

/**
 * Animates post-mount conversation turns, mid-turn streamed blocks and staggered suggestion chips in place via Motion's
 * WAAPI engine without remounting React Fibers or leaving resting inline styles (`translate` composes independently of
 * `Button` press `scale`).
 */
export function animateChatArrival(elements: readonly HTMLElement[], kind: ChatArrivalKind, dySign = 1): () => void {
  const cleanups: (() => void)[] = []
  const enterCurve = enterEase()
  elements.forEach((el, index) => {
    if (typeof el.animate !== 'function') return
    const spec = resolveChatArrival(kind, index)
    if (!spec.plays) return
    const own = { opacity: el.style.opacity, translate: el.style.translate, filter: el.style.filter }
    const restore = () => Object.assign(el.style, own)
    const move = animateStyle(
      el,
      { translate: [`0px ${spec.dy * dySign}px`, own.translate] },
      { duration: spec.duration, delay: spec.delay, ease: spec.ease },
    )
    const fade = animateStyle(
      el,
      {
        opacity: ['0', own.opacity],
        ...(spec.blur ? { filter: ['blur(4px)', own.filter] } : {}),
      },
      { duration: spec.duration, delay: spec.delay, ease: enterCurve },
    )
    cleanups.push(() => {
      move.cancel()
      fade.cancel()
      restore()
    })
  })
  return () => cleanups.forEach((fn) => fn())
}

/**
 * Smoothly morphs an inline human-in-the-loop `Inquiry` or `PermissionRequest` between its `asking` form and settled
 * `decision` receipt (adapted from Motion Primitives `TransitionPanel` + `Disclosure`), springing card height while
 * revealing the incoming stage and stamping the settled check/minus mark.
 */
export function morphDecisionStage(
  card: HTMLElement,
  fromHeight: number,
  stageBody: HTMLElement | null,
  markEl: HTMLElement | null,
): () => void {
  const cleanups: (() => void)[] = []
  const spec = resolveChatArrival('block', 0)
  const toHeight = card.getBoundingClientRect().height
  if (spec.plays && typeof card.animate === 'function' && fromHeight > 0 && toHeight > 0 && Math.abs(fromHeight - toHeight) > 1) {
    const ownBox = { height: card.style.height, overflow: card.style.overflow }
    const restoreBox = () => Object.assign(card.style, ownBox)
    const boxRun = animateStyle(
      card,
      { height: [`${fromHeight}px`, `${toHeight}px`], overflow: ['clip', 'clip'] },
      { duration: spec.duration, ease: spec.ease, onComplete: restoreBox },
    )
    cleanups.push(() => {
      boxRun.cancel()
      restoreBox()
    })
  }

  if (stageBody) {
    const dySign = fromHeight > 0 && toHeight < fromHeight ? -1 : 1
    cleanups.push(animateChatArrival([stageBody], 'block', dySign))
  }

  if (markEl && typeof markEl.animate === 'function' && moves('stamp')) {
    const stampDuration = moveMs('stamp') / 1000
    if (stampDuration > 0) {
      const enterCurve = enterEase()
      const ownMark = { opacity: markEl.style.opacity, scale: markEl.style.scale }
      const restoreMark = () => Object.assign(markEl.style, ownMark)
      const markRun = animateStyle(
        markEl,
        { opacity: ['0', ownMark.opacity], scale: [String(MOTION_SCALE.markFrom), ownMark.scale] },
        { duration: stampDuration, ease: enterCurve },
      )
      const path = markEl.querySelector('path')
      const pathRun = path ? animate(path, { pathLength: [0, 1], pathOffset: [1, 0] }, { duration: stampDuration, ease: enterCurve }) : null
      cleanups.push(() => {
        markRun.cancel()
        pathRun?.stop()
        restoreMark()
      })
    }
  }

  return () => cleanups.forEach((fn) => fn())
}
