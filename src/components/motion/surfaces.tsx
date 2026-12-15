// Interactive surface and pointer motion primitives (`Magnetic`, `Spotlight`, `Tilt`, `BorderTrail`,
// `GlowEffect`, `Cursor`, `ProgressiveBlur`) adapted from Motion Primitives (MIT) under Sigrid's configurability shell.
import React, { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  AnimatePresence,
  m,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type MotionStyle,
  type SpringOptions,
  type Transition,
  type Variant,
} from 'motion/react'
import { cn } from '../../lib/utils'
import { MotionEngineRoot, useMotionBridge } from './shell'

// --- Magnetic ---

export type MagneticProps = {
  children: ReactNode
  intensity?: number | undefined
  range?: number | undefined
  actionArea?: 'self' | 'parent' | 'global' | undefined
  springOptions?: SpringOptions | undefined
  className?: string | undefined
  animated?: boolean | undefined
}

const MAGNETIC_SPRING: SpringOptions = { stiffness: 180, damping: 16, mass: 0.35 }

/** Spring-driven magnetic pointer attraction (desktop fine pointers only; scoped listeners with zero leaks). */
export function Magnetic({
  children,
  intensity = 0.6,
  range = 100,
  actionArea = 'self',
  springOptions,
  className,
  animated,
}: MagneticProps) {
  const bridge = useMotionBridge(animated, 'magnetic', 'magnetic', { richOnly: true })
  const ref = useRef<HTMLDivElement>(null)
  const hoveredRef = useRef(actionArea === 'global')
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springConfig = bridge.spring(springOptions ?? MAGNETIC_SPRING)
  const springX = useSpring(x, 'duration' in springConfig && springConfig.duration === 0 ? { duration: 0 } : (springConfig as SpringOptions))
  const springY = useSpring(y, 'duration' in springConfig && springConfig.duration === 0 ? { duration: 0 } : (springConfig as SpringOptions))

  useEffect(() => {
    hoveredRef.current = actionArea === 'global'
    if (!bridge.plays) {
      x.jump(0)
      y.jump(0)
      return
    }
    const node = ref.current
    const target: EventTarget | null =
      actionArea === 'global' ? document : actionArea === 'parent' ? node?.parentElement ?? null : node
    if (!target) return

    const controller = new AbortController()
    const onEnter = (event: Event) => {
      if ((event as PointerEvent).pointerType === 'touch') return
      hoveredRef.current = true
    }
    const onLeave = () => {
      hoveredRef.current = false
      x.set(0)
      y.set(0)
    }
    const onMove = (event: Event) => {
      const pe = event as PointerEvent
      if (pe.pointerType === 'touch' || !node) return
      if (actionArea !== 'global' && !hoveredRef.current) return
      const rect = node.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = pe.clientX - cx
      const dy = pe.clientY - cy
      const dist = Math.hypot(dx, dy)
      if (dist <= range) {
        const scale = 1 - dist / Math.max(1, range)
        x.set(dx * intensity * scale)
        y.set(dy * intensity * scale)
      } else {
        x.set(0)
        y.set(0)
      }
    }

    if (actionArea !== 'global') {
      target.addEventListener('pointerenter', onEnter, { signal: controller.signal })
      target.addEventListener('pointerleave', onLeave, { signal: controller.signal })
      target.addEventListener('pointercancel', onLeave, { signal: controller.signal })
    }
    target.addEventListener('pointermove', onMove, { signal: controller.signal })
    return () => controller.abort()
  }, [bridge.plays, actionArea, intensity, range, x, y])

  if (!bridge.plays) {
    return (
      <div data-slot="magnetic" className={className}>
        {children}
      </div>
    )
  }

  return (
    <MotionEngineRoot>
      <m.div ref={ref} data-slot="magnetic" className={className} style={{ x: springX, y: springY }}>
        {children}
      </m.div>
    </MotionEngineRoot>
  )
}

// --- Spotlight ---

export type SpotlightProps = {
  className?: string | undefined
  size?: number | undefined
  springOptions?: SpringOptions | undefined
  animated?: boolean | undefined
}

/** GPU-composited spring pointer light placed inside any `relative overflow-hidden` container. */
export function Spotlight({ className, size = 220, springOptions, animated }: SpotlightProps) {
  const bridge = useMotionBridge(animated, 'spotlight', 'spotlight', { richOnly: true })
  const ref = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const springConfig = bridge.spring(springOptions ?? { bounce: 0, duration: 0.14 })
  const mouseX = useSpring(0, 'duration' in springConfig && springConfig.duration === 0 ? { duration: 0 } : (springConfig as SpringOptions))
  const mouseY = useSpring(0, 'duration' in springConfig && springConfig.duration === 0 ? { duration: 0 } : (springConfig as SpringOptions))
  const x = useTransform(mouseX, (v) => v - size / 2)
  const y = useTransform(mouseY, (v) => v - size / 2)
  const seeded = useRef(false)

  useEffect(() => {
    if (!bridge.plays) {
      seeded.current = false
      setHovered(false)
      return
    }
    const parent = ref.current?.parentElement ?? null
    if (!parent) return
    const controller = new AbortController()
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = parent.getBoundingClientRect()
      const tx = event.clientX - rect.left
      const ty = event.clientY - rect.top
      if (!seeded.current) {
        seeded.current = true
        mouseX.jump(tx)
        mouseY.jump(ty)
      } else {
        mouseX.set(tx)
        mouseY.set(ty)
      }
      setHovered(true)
    }
    const leave = () => {
      seeded.current = false
      setHovered(false)
    }
    parent.addEventListener('pointermove', onMove, { signal: controller.signal })
    parent.addEventListener('pointerleave', leave, { signal: controller.signal })
    parent.addEventListener('pointercancel', leave, { signal: controller.signal })
    return () => controller.abort()
  }, [bridge.plays, mouseX, mouseY])

  if (!bridge.plays) return null

  return (
    <MotionEngineRoot>
      <m.div
        ref={ref}
        aria-hidden="true"
        data-slot="motion-spotlight"
        data-active={hovered ? '' : undefined}
        className={cn('pointer-events-none absolute top-0 left-0 rounded-full', className)}
        style={{ width: size, height: size, x, y }}
      />
    </MotionEngineRoot>
  )
}

// --- Tilt ---

export type TiltProps = {
  children: ReactNode
  className?: string | undefined
  style?: MotionStyle | undefined
  rotationFactor?: number | undefined
  isRevese?: boolean | undefined
  reverse?: boolean | undefined
  springOptions?: SpringOptions | undefined
  animated?: boolean | undefined
}

/** 3D spring perspective tilt on desktop fine pointers; flat and static on touch, Calm or reduced motion. */
export function Tilt({
  children,
  className,
  style,
  rotationFactor = 12,
  isRevese = false,
  reverse = false,
  springOptions,
  animated,
}: TiltProps) {
  const bridge = useMotionBridge(animated, 'magnetic', 'surface', { richOnly: true })
  const ref = useRef<HTMLDivElement>(null)
  const flipped = isRevese || reverse
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springConfig = bridge.spring(springOptions)
  const springOpts = 'duration' in springConfig && springConfig.duration === 0 ? { duration: 0 } : (springConfig as SpringOptions)
  const xSpring = useSpring(x, springOpts)
  const ySpring = useSpring(y, springOpts)
  const rotateX = useTransform(ySpring, [-0.5, 0.5], flipped ? [rotationFactor, -rotationFactor] : [-rotationFactor, rotationFactor])
  const rotateY = useTransform(xSpring, [-0.5, 0.5], flipped ? [-rotationFactor, rotationFactor] : [rotationFactor, -rotationFactor])
  const transform = useMotionTemplate`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`

  if (!bridge.plays) {
    return (
      <div data-slot="tilt" className={className} style={style as CSSProperties}>
        {children}
      </div>
    )
  }

  return (
    <MotionEngineRoot>
      <m.div
        ref={ref}
        data-slot="tilt"
        className={className}
        style={{ transformStyle: 'preserve-3d', ...style, transform }}
        onPointerMove={(event) => {
          if (event.pointerType === 'touch' || !ref.current) return
          const rect = ref.current.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) return
          x.set((event.clientX - rect.left) / rect.width - 0.5)
          y.set((event.clientY - rect.top) / rect.height - 0.5)
        }}
        onPointerLeave={() => {
          x.set(0)
          y.set(0)
        }}
        onPointerCancel={() => {
          x.set(0)
          y.set(0)
        }}
      >
        {children}
      </m.div>
    </MotionEngineRoot>
  )
}

// --- BorderTrail ---

export type BorderTrailProps = {
  className?: string | undefined
  size?: number | undefined
  transition?: Transition | undefined
  onAnimationComplete?: (() => void) | undefined
  style?: CSSProperties | undefined
  animated?: boolean | undefined
}

/** Orbiting accent light beam along the parent container's rounded border (`Rich` preset only). */
export function BorderTrail({ className, size = 60, transition, onAnimationComplete, style, animated }: BorderTrailProps) {
  const bridge = useMotionBridge(animated, 'attention', 'layout', { richOnly: true })
  if (!bridge.plays) return null

  const baseDuration =
    typeof (transition as { duration?: unknown } | undefined)?.duration === 'number'
      ? (transition as { duration: number }).duration
      : 5
  const resolved: Transition = { repeat: Infinity, ease: 'linear', ...transition, duration: bridge.duration(baseDuration) }
  return (
    <MotionEngineRoot>
      <div aria-hidden="true" data-slot="border-trail" className="pointer-events-none absolute inset-0 rounded-[inherit]">
        <m.div
          data-slot="border-trail-beam"
          className={cn('absolute aspect-square bg-accent', className)}
          style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)`, ...style }}
          animate={{ offsetDistance: ['0%', '100%'] }}
          transition={resolved}
          {...(onAnimationComplete ? { onAnimationComplete } : {})}
        />
      </div>
    </MotionEngineRoot>
  )
}

// --- GlowEffect ---

export type GlowEffectMode = 'rotate' | 'pulse' | 'breathe' | 'colorShift' | 'flowHorizontal' | 'static'
export type GlowEffectBlur = number | 'softest' | 'soft' | 'medium' | 'strong' | 'stronger' | 'strongest' | 'none'

export type GlowEffectProps = {
  className?: string | undefined
  style?: CSSProperties | undefined
  colors?: readonly string[] | undefined
  mode?: GlowEffectMode | undefined
  blur?: GlowEffectBlur | undefined
  transition?: Transition | undefined
  scale?: number | undefined
  duration?: number | undefined
  animated?: boolean | undefined
}

const DEFAULT_GLOW_TOKENS = ['var(--color-accent)', 'var(--color-harmony-1)', 'var(--color-spot)', 'var(--color-harmony-2)'] as const

/** Ambient token-harmonized glow surface (`Rich` preset; static soft glow when `mode="static"` or calm). */
export function GlowEffect({
  className,
  style,
  colors = DEFAULT_GLOW_TOKENS,
  mode = 'rotate',
  blur = 'medium',
  transition,
  scale = 1,
  duration = 5,
  animated,
}: GlowEffectProps) {
  const bridge = useMotionBridge(animated, 'attention', 'layout', { richOnly: true })
  const c0 = colors[0] ?? DEFAULT_GLOW_TOKENS[0]
  const c1 = colors[1] ?? DEFAULT_GLOW_TOKENS[1]
  const c2 = colors[2] ?? DEFAULT_GLOW_TOKENS[2]
  const c3 = colors[3] ?? c0
  const vars = {
    '--glow-1': c0,
    '--glow-2': c1,
    '--glow-3': c2,
    '--glow-4': c3,
    ...(typeof blur === 'number' ? { '--glow-blur': `${blur}px` } : {}),
    '--glow-scale': scale,
    ...style,
  } as CSSProperties

  const activeMode = bridge.plays ? mode : 'static'
  const dur = bridge.duration(duration)
  const animateProps =
    activeMode === 'rotate'
      ? { rotate: [0, 360] }
      : activeMode === 'pulse'
        ? { scale: [scale, scale * 1.1, scale], opacity: [0.55, 0.85, 0.55] }
        : activeMode === 'breathe'
          ? { scale: [scale, scale * 1.05, scale] }
          : activeMode === 'colorShift' || activeMode === 'flowHorizontal'
            ? { backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }
            : {}

  const resolvedTransition: Transition =
    transition ?? {
      repeat: Infinity,
      duration: dur,
      ease: activeMode === 'rotate' ? 'linear' : 'easeInOut',
      ...(activeMode !== 'rotate' ? { repeatType: 'mirror' as const } : {}),
    }

  if (activeMode === 'static') {
    return (
      <div
        aria-hidden="true"
        data-slot="glow-effect"
        data-glow-mode="static"
        data-glow-blur={typeof blur === 'string' ? blur : 'custom'}
        className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
        style={vars}
      />
    )
  }

  return (
    <MotionEngineRoot>
      <m.div
        aria-hidden="true"
        data-slot="glow-effect"
        data-glow-mode={activeMode}
        data-glow-blur={typeof blur === 'string' ? blur : 'custom'}
        className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
        style={vars}
        animate={animateProps}
        transition={resolvedTransition}
      />
    </MotionEngineRoot>
  )
}

// --- Cursor ---

export type CursorProps = {
  children: ReactNode
  className?: string | undefined
  springConfig?: SpringOptions | undefined
  attachToParent?: boolean | undefined
  transition?: Transition | undefined
  variants?: { initial: Variant; animate: Variant; exit: Variant } | undefined
  onPositionChange?: ((x: number, y: number) => void) | undefined
  animated?: boolean | undefined
}

/** Spring custom pointer follower (desktop fine pointers only, AbortController cleanup, restores cursor on exit). */
export function Cursor({
  children,
  className,
  springConfig,
  attachToParent = true,
  variants,
  transition,
  onPositionChange,
  animated,
}: CursorProps) {
  const bridge = useMotionBridge(animated, 'spotlight', 'spotlight', { richOnly: true })
  const cursorRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(!attachToParent)
  const cursorX = useMotionValue(0)
  const cursorY = useMotionValue(0)
  const springOpts = springConfig ?? { stiffness: 600, damping: 35, mass: 0.2 }
  const xSpring = useSpring(cursorX, bridge.plays ? springOpts : { duration: 0 })
  const ySpring = useSpring(cursorY, bridge.plays ? springOpts : { duration: 0 })
  const onChangeRef = useRef(onPositionChange)
  onChangeRef.current = onPositionChange

  useEffect(() => {
    if (!bridge.plays) return
    const controller = new AbortController()
    const parent = attachToParent ? cursorRef.current?.parentElement ?? null : null
    const host = parent ?? document.body
    const previousCursor = host.style.cursor

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      cursorX.set(event.clientX)
      cursorY.set(event.clientY)
      onChangeRef.current?.(event.clientX, event.clientY)
    }

    if (parent) {
      parent.addEventListener(
        'pointerenter',
        (event) => {
          if (event.pointerType === 'touch') return
          parent.style.cursor = 'none'
          cursorX.jump(event.clientX)
          cursorY.jump(event.clientY)
          setVisible(true)
        },
        { signal: controller.signal },
      )
      parent.addEventListener(
        'pointerleave',
        () => {
          parent.style.cursor = previousCursor
          setVisible(false)
        },
        { signal: controller.signal },
      )
      parent.addEventListener('pointermove', onMove, { signal: controller.signal })
    } else {
      document.body.style.cursor = 'none'
      document.addEventListener('pointermove', onMove, { signal: controller.signal })
    }

    return () => {
      controller.abort()
      host.style.cursor = previousCursor
    }
  }, [attachToParent, bridge.plays, cursorX, cursorY])

  if (!bridge.plays) return null

  return (
    <MotionEngineRoot>
      <m.div
        ref={cursorRef}
        aria-hidden="true"
        data-slot="motion-cursor"
        className={cn('pointer-events-none fixed top-0 left-0 z-50', className)}
        style={{ x: xSpring, y: ySpring, translateX: '-50%', translateY: '-50%' }}
      >
        <AnimatePresence>
          {visible ? (
            <m.div
              initial="initial"
              animate="animate"
              exit="exit"
              variants={variants ?? { initial: { opacity: 0, scale: 0.8 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.8 } }}
              transition={bridge.transition(transition)}
            >
              {children}
            </m.div>
          ) : null}
        </AnimatePresence>
      </m.div>
    </MotionEngineRoot>
  )
}

// --- ProgressiveBlur ---

export const GRADIENT_ANGLES = { top: 0, right: 90, bottom: 180, left: 270 } as const

export type ProgressiveBlurProps = {
  direction?: keyof typeof GRADIENT_ANGLES | undefined
  blurLayers?: number | undefined
  className?: string | undefined
  blurIntensity?: number | undefined
} & Omit<HTMLMotionProps<'div'>, 'children'>

/** Layered directional edge blur mask (visual treatment styled via `motion.css` and suppressed in forced-colors). */
export function ProgressiveBlur({
  direction = 'bottom',
  blurLayers = 6,
  className,
  blurIntensity = 0.25,
  ...props
}: ProgressiveBlurProps) {
  const layers = Math.max(2, Math.min(12, blurLayers))
  const segmentSize = 1 / (layers + 1)
  const angle = GRADIENT_ANGLES[direction]

  return (
    <MotionEngineRoot>
      <div aria-hidden="true" data-slot="progressive-blur" className={cn('relative', className)}>
        {Array.from({ length: layers }, (_, index) => (
          <m.div
            key={index}
            data-slot="progressive-blur-layer"
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={
              {
                '--pb-angle': `${angle}deg`,
                '--pb-s0': `${index * segmentSize * 100}%`,
                '--pb-s1': `${(index + 1) * segmentSize * 100}%`,
                '--pb-s2': `${(index + 2) * segmentSize * 100}%`,
                '--pb-s3': `${(index + 3) * segmentSize * 100}%`,
                '--pb-blur': `${index * blurIntensity}px`,
              } as CSSProperties
            }
            {...props}
          />
        ))}
      </div>
    </MotionEngineRoot>
  )
}
