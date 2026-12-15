// Text motion primitives (`TextEffect`, `TextMorph`, `TextLoop`, `TextRoll`, `TextScramble`, `TextShimmer`,
// `TextShimmerWave`, `SpinningText`) adapted from Motion Primitives (MIT) under Sigrid's configurability shell.
import React, { Children, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  AnimatePresence,
  m,
  type AnimatePresenceProps,
  type Target,
  type TargetAndTransition,
  type Transition,
  type Variant,
  type VariantLabels,
  type Variants,
} from 'motion/react'
import { cn } from '../../lib/utils'
import { MotionEngineRoot, useMotionBridge } from './shell'

type TextTag = 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4'

// --- TextEffect ---

export type TextEffectPreset = 'blur' | 'fade-in-blur' | 'scale' | 'fade' | 'slide'
export type TextEffectPer = 'word' | 'char' | 'line'

export type TextEffectProps = {
  children: string
  per?: TextEffectPer | undefined
  as?: TextTag | undefined
  variants?: { container?: Variants; item?: Variants } | undefined
  className?: string | undefined
  preset?: TextEffectPreset | undefined
  delay?: number | undefined
  speedReveal?: number | undefined
  speedSegment?: number | undefined
  trigger?: boolean | undefined
  onAnimationComplete?: (() => void) | undefined
  onAnimationStart?: (() => void) | undefined
  segmentWrapperClassName?: string | undefined
  containerTransition?: Transition | undefined
  segmentTransition?: Transition | undefined
  style?: CSSProperties | undefined
  animated?: boolean | undefined
}

const STAGGER_BY_PER: Record<TextEffectPer, number> = { char: 0.03, word: 0.05, line: 0.1 }

function presetItemVariants(preset: TextEffectPreset, allowBlur: boolean): Variants {
  const blurOn = allowBlur && (preset === 'blur' || preset === 'fade-in-blur')
  const dy = preset === 'fade-in-blur' || preset === 'slide' ? 14 : 0
  const scale = preset === 'scale' ? 0.8 : 1
  return {
    hidden: { opacity: 0, ...(dy ? { y: dy } : {}), ...(scale !== 1 ? { scale } : {}), ...(blurOn ? { filter: 'blur(6px)' } : {}) },
    visible: { opacity: 1, ...(dy ? { y: 0 } : {}), ...(scale !== 1 ? { scale: 1 } : {}), ...(blurOn ? { filter: 'blur(0px)' } : {}) },
    exit: { opacity: 0, ...(dy ? { y: -Math.round(dy * 0.6) } : {}), ...(scale !== 1 ? { scale } : {}), ...(blurOn ? { filter: 'blur(6px)' } : {}) },
  }
}

/** Staggered line, word or character reveal with optional Rich blur. */
export function TextEffect({
  children,
  per = 'word',
  as = 'p',
  variants,
  className,
  preset = 'fade-in-blur',
  delay = 0,
  speedReveal = 1,
  speedSegment = 1,
  trigger = true,
  onAnimationComplete,
  onAnimationStart,
  segmentWrapperClassName,
  containerTransition,
  segmentTransition,
  style,
  animated,
}: TextEffectProps) {
  const bridge = useMotionBridge(animated, 'count-up', 'digit')
  const Tag = as
  const segments = useMemo(() => (per === 'line' ? children.split('\n') : children.split(/(\s+)/)), [children, per])

  if (!trigger) return null
  if (!bridge.plays) {
    return (
      <Tag data-slot="text-effect" className={className} style={style}>
        {children}
      </Tag>
    )
  }

  const stagger = bridge.stagger ? (STAGGER_BY_PER[per] / Math.max(0.1, speedReveal)) * bridge.pace : 0
  const itemDuration = bridge.duration(0.28 / Math.max(0.1, speedSegment))
  const containerVariants: Variants = variants?.container ?? {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: stagger, delayChildren: delay * bridge.pace, ...containerTransition } },
    exit: { transition: { staggerChildren: stagger * 0.5, staggerDirection: -1 } },
  }
  const itemVariants: Variants = variants?.item ?? presetItemVariants(preset, bridge.blur)
  const itemTransition: Transition = segmentTransition ?? (bridge.bounce ? bridge.spring() : { duration: itemDuration, ease: 'easeOut' })
  const MotionTag = m[as]

  return (
    <MotionEngineRoot>
      <AnimatePresence mode="popLayout">
        <MotionTag
          key={`${per}-${preset}-${children}`}
          data-slot="text-effect"
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={containerVariants}
          className={className}
          style={style}
          {...(onAnimationComplete ? { onAnimationComplete } : {})}
          {...(onAnimationStart ? { onAnimationStart } : {})}
        >
          {per !== 'line' ? <span className="sr-only">{children}</span> : null}
          {segments.map((segment, index) => {
            const node =
              per === 'line' ? (
                <m.span variants={itemVariants} transition={itemTransition} className="block">
                  {segment}
                </m.span>
              ) : per === 'word' ? (
                <m.span aria-hidden="true" variants={itemVariants} transition={itemTransition} className="inline-block whitespace-pre">
                  {segment}
                </m.span>
              ) : (
                <span className="inline-block whitespace-pre">
                  {Array.from(segment).map((ch, ci) => (
                    <m.span key={ci} aria-hidden="true" variants={itemVariants} transition={itemTransition} className="inline-block whitespace-pre">
                      {ch}
                    </m.span>
                  ))}
                </span>
              )
            if (!segmentWrapperClassName) return <React.Fragment key={`${index}-${segment}`}>{node}</React.Fragment>
            return (
              <span key={`${index}-${segment}`} className={cn(per === 'line' ? 'block' : 'inline-block', segmentWrapperClassName)}>
                {node}
              </span>
            )
          })}
        </MotionTag>
      </AnimatePresence>
    </MotionEngineRoot>
  )
}

// --- TextMorph ---

export type TextMorphProps = {
  children: string
  as?: TextTag | undefined
  className?: string | undefined
  style?: CSSProperties | undefined
  variants?: Variants | undefined
  transition?: Transition | undefined
  animated?: boolean | undefined
}

/** Shared-layout character morphing between two short strings. */
export function TextMorph({ children, as = 'p', className, style, variants, transition, animated }: TextMorphProps) {
  const uniqueId = useId()
  const bridge = useMotionBridge(animated, 'count-up', 'digit')
  const Tag = as
  const characters = useMemo(() => {
    const counts: Record<string, number> = {}
    return Array.from(children).map((char) => {
      const lower = char.toLowerCase()
      counts[lower] = (counts[lower] ?? 0) + 1
      return { id: `${uniqueId}-${lower}${counts[lower]}`, label: char === ' ' ? '\u00A0' : char }
    })
  }, [children, uniqueId])

  if (!bridge.plays) {
    return (
      <Tag data-slot="text-morph" className={className} style={style}>
        {children}
      </Tag>
    )
  }

  const resolvedVariants: Variants = variants ?? {
    initial: bridge.blur ? { opacity: 0, filter: 'blur(3px)' } : { opacity: 0 },
    animate: bridge.blur ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 1 },
    exit: bridge.blur ? { opacity: 0, filter: 'blur(3px)' } : { opacity: 0 },
  }
  const resolvedTransition = bridge.transition(transition)

  return (
    <MotionEngineRoot>
      <Tag data-slot="text-morph" className={cn('inline-flex flex-wrap items-baseline', className)} aria-label={children} style={style}>
        <AnimatePresence mode="popLayout" initial={false}>
          {characters.map((ch) => (
            <m.span
              key={ch.id}
              layoutId={ch.id}
              className="inline-block"
              aria-hidden="true"
              initial="initial"
              animate="animate"
              exit="exit"
              variants={resolvedVariants}
              transition={resolvedTransition}
            >
              {ch.label}
            </m.span>
          ))}
        </AnimatePresence>
      </Tag>
    </MotionEngineRoot>
  )
}

// --- TextLoop ---

export type TextLoopProps = {
  children: ReactNode[]
  className?: string | undefined
  interval?: number | undefined
  transition?: Transition | undefined
  variants?: Variants | undefined
  onIndexChange?: ((index: number) => void) | undefined
  trigger?: boolean | undefined
  mode?: AnimatePresenceProps['mode'] | undefined
  animated?: boolean | undefined
}

/** Cycles through a list of short phrases on an interval; rests on the current item when motion is off/reduced. */
export function TextLoop({
  children,
  className,
  interval = 2,
  transition,
  variants,
  onIndexChange,
  trigger = true,
  mode = 'popLayout',
  animated,
}: TextLoopProps) {
  const bridge = useMotionBridge(animated, 'live', 'digit')
  const [currentIndex, setCurrentIndex] = useState(0)
  const items = Children.toArray(children)
  const onChangeRef = useRef(onIndexChange)
  onChangeRef.current = onIndexChange

  useEffect(() => {
    if (!trigger || !bridge.plays || items.length < 2) return
    const timer = setInterval(() => {
      setCurrentIndex((current) => {
        const next = (current + 1) % items.length
        onChangeRef.current?.(next)
        return next
      })
    }, Math.max(250, interval * 1000 * bridge.pace))
    return () => clearInterval(timer)
  }, [items.length, interval, trigger, bridge.plays, bridge.pace])

  const active = items[currentIndex % Math.max(1, items.length)]
  if (!bridge.plays) {
    return (
      <div data-slot="text-loop" className={cn('relative inline-block whitespace-nowrap', className)}>
        {active}
      </div>
    )
  }

  const resolvedVariants: Variants = variants ?? {
    initial: { y: 14, opacity: 0, ...(bridge.blur ? { filter: 'blur(3px)' } : {}) },
    animate: { y: 0, opacity: 1, ...(bridge.blur ? { filter: 'blur(0px)' } : {}) },
    exit: { y: -14, opacity: 0, ...(bridge.blur ? { filter: 'blur(3px)' } : {}) },
  }

  return (
    <MotionEngineRoot>
      <div data-slot="text-loop" className={cn('relative inline-block whitespace-nowrap', className)}>
        <AnimatePresence mode={mode} initial={false}>
          <m.div
            key={currentIndex}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={bridge.transition(transition)}
            variants={resolvedVariants}
          >
            {active}
          </m.div>
        </AnimatePresence>
      </div>
    </MotionEngineRoot>
  )
}

// --- TextRoll ---

export type TextRollProps = {
  children: string
  duration?: number | undefined
  getEnterDelay?: ((index: number) => number) | undefined
  getExitDelay?: ((index: number) => number) | undefined
  className?: string | undefined
  transition?: Transition | undefined
  variants?: {
    enter: { initial: Target | VariantLabels | boolean; animate: TargetAndTransition | VariantLabels }
    exit: { initial: Target | VariantLabels | boolean; animate: TargetAndTransition | VariantLabels }
  } | undefined
  onAnimationComplete?: (() => void) | undefined
  animated?: boolean | undefined
}

/** Split-flap 3D character roll; keeps an unbroken screen-reader copy. */
export function TextRoll({
  children,
  duration = 0.45,
  getEnterDelay = (i) => i * 0.06,
  getExitDelay = (i) => i * 0.06 + 0.14,
  className,
  transition = { ease: 'easeOut' },
  variants,
  onAnimationComplete,
  animated,
}: TextRollProps) {
  const bridge = useMotionBridge(animated, 'count-up', 'digit')
  const letters = useMemo(() => Array.from(children), [children])

  if (!bridge.plays) {
    return (
      <span data-slot="text-roll" className={className}>
        {children}
      </span>
    )
  }

  const dur = bridge.duration(duration)

  return (
    <MotionEngineRoot>
      <span data-slot="text-roll" className={className}>
        {letters.map((letter, i) => {
          const glyph = letter === ' ' ? '\u00A0' : letter
          return (
            <span key={`${i}-${children}`} data-slot="text-roll-cell" className="relative inline-block" aria-hidden="true">
              <m.span
                data-slot="text-roll-enter"
                className="absolute inline-block"
                initial={variants?.enter.initial ?? { rotateX: 0 }}
                animate={variants?.enter.animate ?? { rotateX: 90 }}
                transition={{ ...transition, duration: dur, delay: bridge.stagger ? getEnterDelay(i) * bridge.pace : 0 }}
              >
                {glyph}
              </m.span>
              <m.span
                data-slot="text-roll-exit"
                className="absolute inline-block"
                initial={variants?.exit.initial ?? { rotateX: 90 }}
                animate={variants?.exit.animate ?? { rotateX: 0 }}
                transition={{ ...transition, duration: dur, delay: bridge.stagger ? getExitDelay(i) * bridge.pace : 0 }}
                {...(i === letters.length - 1 && onAnimationComplete ? { onAnimationComplete } : {})}
              >
                {glyph}
              </m.span>
              <span className="invisible">{glyph}</span>
            </span>
          )
        })}
        <span className="sr-only">{children}</span>
      </span>
    </MotionEngineRoot>
  )
}

// --- TextScramble ---

const DEFAULT_SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export type TextScrambleProps = {
  children: string
  duration?: number | undefined
  speed?: number | undefined
  characterSet?: string | undefined
  as?: TextTag | undefined
  className?: string | undefined
  trigger?: boolean | undefined
  onScrambleComplete?: (() => void) | undefined
  animated?: boolean | undefined
}

/** Progressive glyph-decode text reveal with clean timer cleanup and reduced-motion stillness. */
export function TextScramble({
  children,
  duration = 0.75,
  speed = 0.04,
  characterSet = DEFAULT_SCRAMBLE_CHARS,
  as = 'p',
  className,
  trigger = true,
  onScrambleComplete,
  animated,
}: TextScrambleProps) {
  const bridge = useMotionBridge(animated, 'count-up', 'digit')
  const [scrambled, setScrambled] = useState<string | null>(null)
  const onDoneRef = useRef(onScrambleComplete)
  onDoneRef.current = onScrambleComplete
  const Tag = as

  useEffect(() => {
    if (!trigger || !bridge.plays || characterSet.length === 0) {
      setScrambled(null)
      return
    }
    const totalMs = Math.max(80, duration * 1000 * bridge.pace)
    const stepMs = Math.max(16, speed * 1000 * bridge.pace)
    const steps = Math.max(1, Math.round(totalMs / stepMs))
    let step = 0
    const chars = Array.from(children)
    const timer = setInterval(() => {
      step += 1
      if (step > steps) {
        clearInterval(timer)
        setScrambled(null)
        onDoneRef.current?.()
        return
      }
      const progress = step / steps
      let next = ''
      for (let i = 0; i < chars.length; i += 1) {
        const ch = chars[i]!
        if (ch === ' ') {
          next += ' '
        } else if (progress * chars.length > i) {
          next += ch
        } else {
          next += characterSet[Math.floor(Math.random() * characterSet.length)]!
        }
      }
      setScrambled(next)
    }, stepMs)
    return () => clearInterval(timer)
  }, [trigger, children, duration, speed, characterSet, bridge.plays, bridge.pace])

  return (
    <Tag data-slot="text-scramble" className={className}>
      {bridge.plays && scrambled !== null ? (
        <>
          <span className="sr-only">{children}</span>
          <span aria-hidden="true">{scrambled}</span>
        </>
      ) : (
        children
      )}
    </Tag>
  )
}

// --- TextShimmer ---

export type TextShimmerProps = {
  children: string
  as?: TextTag | undefined
  className?: string | undefined
  duration?: number | undefined
  spread?: number | undefined
  animated?: boolean | undefined
}

/** Token-driven sweeping light pass across text (`Rich` preset; static text in `Calm`/reduced motion). */
export const TextShimmer = React.memo(function TextShimmer({
  children,
  as = 'p',
  className,
  duration = 2,
  spread = 2,
  animated,
}: TextShimmerProps) {
  const bridge = useMotionBridge(animated, 'attention', 'layout', { richOnly: true })
  const Tag = as
  const dynamicSpread = useMemo(() => children.length * spread, [children, spread])

  if (!bridge.plays) {
    return (
      <Tag data-slot="text-shimmer" className={cn('inline-block text-ink-soft', className)}>
        {children}
      </Tag>
    )
  }

  const MotionTag = m[as]
  return (
    <MotionEngineRoot>
      <MotionTag
        data-slot="text-shimmer"
        data-shimmer-active=""
        className={cn('relative inline-block', className)}
        initial={{ backgroundPosition: '100% center' }}
        animate={{ backgroundPosition: '0% center' }}
        transition={{ repeat: Infinity, duration: bridge.duration(duration), ease: 'linear' }}
        style={{ '--shimmer-spread': `${dynamicSpread}px` } as CSSProperties}
      >
        {children}
      </MotionTag>
    </MotionEngineRoot>
  )
})

// --- TextShimmerWave ---

export type TextShimmerWaveProps = {
  children: string
  as?: TextTag | undefined
  className?: string | undefined
  duration?: number | undefined
  zDistance?: number | undefined
  xDistance?: number | undefined
  yDistance?: number | undefined
  spread?: number | undefined
  scaleDistance?: number | undefined
  rotateYDistance?: number | undefined
  transition?: Transition | undefined
  animated?: boolean | undefined
}

/** Per-character 3D wave shimmer using Sigrid ink/accent tokens (`Rich` preset; static when calm or reduced). */
export function TextShimmerWave({
  children,
  as = 'p',
  className,
  duration = 1,
  zDistance = 10,
  xDistance = 2,
  yDistance = -2,
  spread = 1,
  scaleDistance = 1.08,
  rotateYDistance = 10,
  transition,
  animated,
}: TextShimmerWaveProps) {
  const bridge = useMotionBridge(animated, 'attention', 'layout', { richOnly: true })
  const Tag = as
  const chars = useMemo(() => Array.from(children), [children])

  if (!bridge.plays) {
    return (
      <Tag data-slot="text-shimmer-wave" className={cn('inline-block text-ink-soft', className)}>
        {children}
      </Tag>
    )
  }

  const dur = bridge.duration(duration)
  return (
    <MotionEngineRoot>
      <Tag data-slot="text-shimmer-wave" className={cn('relative inline-block text-ink-mute', className)}>
        <span className="sr-only">{children}</span>
        {chars.map((char, i) => {
          const delay = (i * dur * (1 / Math.max(0.1, spread))) / Math.max(1, chars.length)
          return (
            <m.span
              key={i}
              aria-hidden="true"
              data-slot="text-shimmer-wave-char"
              className="inline-block whitespace-pre"
              initial={{ translateZ: 0, scale: 1, rotateY: 0, color: 'var(--color-ink-mute)' }}
              animate={{
                translateZ: [0, zDistance, 0],
                translateX: [0, xDistance, 0],
                translateY: [0, yDistance, 0],
                scale: [1, scaleDistance, 1],
                rotateY: [0, rotateYDistance, 0],
                color: ['var(--color-ink-mute)', 'var(--color-ink)', 'var(--color-ink-mute)'],
              }}
              transition={{
                duration: dur,
                repeat: Infinity,
                repeatDelay: (chars.length * 0.05) / Math.max(0.1, spread),
                delay,
                ease: 'easeInOut',
                ...transition,
              }}
            >
              {char}
            </m.span>
          )
        })}
      </Tag>
    </MotionEngineRoot>
  )
}

// --- SpinningText ---

export type SpinningTextProps = {
  children: string
  style?: CSSProperties | undefined
  duration?: number | undefined
  className?: string | undefined
  reverse?: boolean | undefined
  fontSize?: number | undefined
  radius?: number | undefined
  transition?: Transition | undefined
  variants?: { container?: Variants; item?: Variants } | undefined
  animated?: boolean | undefined
}

/** Circular rotating label; stays readable and still when motion is off, calm or reduced. */
export function SpinningText({
  children,
  duration = 10,
  style,
  className,
  reverse = false,
  fontSize = 1,
  radius = 5,
  transition,
  variants,
  animated,
}: SpinningTextProps) {
  const bridge = useMotionBridge(animated, 'attention', 'layout', { richOnly: true })
  const letters = useMemo(() => Array.from(children), [children])
  const total = Math.max(1, letters.length)

  const letterNodes = letters.map((letter, index) => (
    <span
      key={`${index}-${letter}`}
      aria-hidden="true"
      className="absolute left-1/2 top-1/2 inline-block"
      style={
        {
          '--index': index,
          '--total': total,
          '--font-size': fontSize,
          '--radius': radius,
          fontSize: 'calc(var(--font-size, 1) * 1rem)',
          transform:
            'translate(-50%, -50%) rotate(calc(360deg / var(--total) * var(--index))) translateY(calc(var(--radius, 5) * -1ch))',
          transformOrigin: 'center',
        } as CSSProperties
      }
    >
      {letter}
    </span>
  ))

  if (!bridge.plays) {
    return (
      <div data-slot="spinning-text" className={cn('relative', className)} style={style}>
        {letterNodes}
        <span className="sr-only">{children}</span>
      </div>
    )
  }

  return (
    <MotionEngineRoot>
      <m.div
        data-slot="spinning-text"
        className={cn('relative', className)}
        style={style}
        initial="hidden"
        animate="visible"
        variants={variants?.container ?? { hidden: { rotate: 0 }, visible: { rotate: reverse ? -360 : 360 } }}
        transition={{ repeat: Infinity, ease: 'linear', ...transition, duration: bridge.duration(duration) }}
      >
        {letterNodes}
        <span className="sr-only">{children}</span>
      </m.div>
    </MotionEngineRoot>
  )
}
