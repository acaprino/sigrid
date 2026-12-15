// Lightweight Motion Primitives engine inside Sigrid's configurability shell.
// Adapted from Motion Primitives (MIT, Copyright (c) 2024 ibelick,
// https://github.com/ibelick/motion-primitives/tree/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core):
// `sliding-number.tsx`, `text-effect.tsx`, `text-morph.tsx`, `magnetic.tsx`, `spotlight.tsx`, `carousel.tsx`.
// Loaded exclusively through the lazy `motion-impl` chunk (zero cost when motion is off or reduced).
// Every transition reads Sigrid's registry (`motionSpring`, `motionBlur`, `effectPlays`, `motionFeel`).
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { animate, motionValue, type AnimationPlaybackControls } from 'motion'
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m, useMotionValue, useTransform, type Variants } from 'motion/react'

import { motionBlur, motionSpring, moves, useMotionFeel, useMotionSettings } from './motion'
import { effectPlays, type MovementName } from './motion-registry'

/** Motion Primitives Carousel's drag and spring settle, projected onto one shared hinge instead of a track. */
export function settleColorFan(from: number, to: number, onUpdate: (spread: number) => void) {
  const playback = animate(from, to, { ...motionSpring('color-fan', 'surface'), onUpdate })
  return () => playback.stop()
}

const STRIP_SLOTS = Array.from({ length: 20 }, (_, i) => i)

/** Shared LazyMotion + reduced-motion boundary for every Motion Primitives renderer. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}

// --- SlidingDigits (adapted from `sliding-number.tsx`, 1 ResizeObserver + 1 m.span per digit) ---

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

function canonicalIndex(digit: number): number {
  return digit < 5 ? digit + 10 : digit
}

function shortestDelta(fromDigit: number, toDigit: number): number {
  let delta = toDigit - fromDigit
  if (delta > 5) delta -= 10
  else if (delta < -5) delta += 10
  return delta
}

function SlidingDigitColumn({ digit, height, movement }: { digit: number; height: number; movement: MovementName }) {
  const pos = useMotionValue(canonicalIndex(digit))
  const prevRef = useRef(digit)
  const animRef = useRef<AnimationPlaybackControls | null>(null)
  const y = useTransform(pos, (latest) => -(latest * height))

  useEffect(() => {
    const fromDigit = prevRef.current
    prevRef.current = digit
    if (fromDigit === digit) return
    const delta = shortestDelta(fromDigit, digit)
    let current = pos.get()
    let target = Math.round(current) + delta
    if (target < 0 || target > 19) {
      const normalized = canonicalIndex(((Math.round(current) % 10) + 10) % 10)
      const frac = current - Math.round(current)
      current = normalized + frac
      pos.jump(current)
      target = normalized + delta
    }
    animRef.current?.stop()
    const transition = motionSpring(movement, 'digit')
    animRef.current = animate(pos, target, transition)
    return () => {
      animRef.current?.stop()
    }
  }, [digit, movement, pos])

  if (height <= 0) return <span>{digit}</span>

  return (
    <span data-slot="sliding-digit" className="relative inline-block w-[1ch] overflow-x-visible overflow-y-clip leading-none tabular-nums">
      <span className="invisible">{digit}</span>
      <m.span
        aria-hidden="true"
        data-slot="sliding-digit-roller"
        style={{ y, height: height * STRIP_SLOTS.length }}
        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col select-none"
      >
        {STRIP_SLOTS.map((slot) => (
          <span
            key={slot}
            data-digit={slot % 10}
            style={{ height }}
            className="flex shrink-0 items-center justify-center leading-none"
          />
        ))}
      </m.span>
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
  const probeRef = useRef<HTMLSpanElement>(null)
  const [height, setHeight] = useState(0)
  const tokens = useMemo(() => tokenizeFormattedNumber(formatted, hasDecimal), [formatted, hasDecimal])

  useLayoutEffect(() => {
    const node = probeRef.current
    if (!node) return
    const measure = () => {
      const next = Math.round(node.getBoundingClientRect().height * 100) / 100
      setHeight((prev) => (prev === next ? prev : next))
    }
    measure()
    if (typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <MotionRoot>
      <span data-slot="sliding-digits" className="relative inline-flex items-baseline tabular-nums">
        <span
          ref={probeRef}
          aria-hidden="true"
          data-slot="sliding-digit-probe"
          data-digit="0"
          className="pointer-events-none invisible absolute leading-none select-none"
        />
        {tokens.map((token) =>
          token.kind === 'digit' ? (
            <SlidingDigitColumn key={token.key} digit={token.value} height={height} movement={movement} />
          ) : (
            <span key={token.key}>{token.text}</span>
          ),
        )}
      </span>
    </MotionRoot>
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

  const write = () => {
    el.style.setProperty('--spotlight-x', `${Math.round(x.get() * 10) / 10}px`)
    el.style.setProperty('--spotlight-y', `${Math.round(y.get() * 10) / 10}px`)
  }

  const unsubX = x.on('change', write)
  const unsubY = y.on('change', write)

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !moves('spotlight')) return
    const box = el.getBoundingClientRect()
    const tx = event.clientX - box.left
    const ty = event.clientY - box.top
    el.setAttribute('data-spotlight-active', '')
    if (!seeded) {
      seeded = true
      animX?.stop()
      animY?.stop()
      x.jump(tx)
      y.jump(ty)
      write()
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
