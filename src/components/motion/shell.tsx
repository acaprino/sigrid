// Shared Sigrid configurability bridge and zero-dependency hooks for `@acaprino/sigrid/motion`.
// Every Motion Primitive reads `MotionProvider`, `MotionChoice` presets/pace/effects and OS reduced-motion from here.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefCallback, type RefObject } from 'react'
import { LazyMotion, MotionConfig, domMax, type SpringOptions, type Transition } from 'motion/react'
import {
  useMotionAllowed,
  useMotionFeel,
  useMotionSettings,
} from '../../internal/motion'
import {
  allowsMotionBlur,
  effectPlays,
  movementPlays,
  resolveMotionSpring,
  type MotionPhysicsName,
  type MovementName,
} from '../../internal/motion-registry'

/** Shared LazyMotion + reduced-motion boundary for `@acaprino/sigrid/motion`. */
export function MotionEngineRoot({ transition, children }: { transition?: Transition | undefined; children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" {...(transition ? { transition } : {})}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

export type MotionBridge = {
  /** True when animations are enabled (`MotionProvider` or local `animated`) and OS reduced-motion is off. */
  enabled: boolean
  /** True when the active preset is `premium` (`Rich`) and motion is enabled. */
  rich: boolean
  /** True when subtle focus blur transitions are active (`Rich` preset only). */
  blur: boolean
  /** True when staggered child reveals are active under the current settings. */
  stagger: boolean
  /** True when spring bounce is active under the current settings. */
  bounce: boolean
  /** Global pace multiplier (`0.5`–`2`). */
  pace: number
  /** True when a named movement plays under the current settings. */
  plays: boolean
  /** Resolve a physical Motion spring scaled by Sigrid's preset, pace and speed. */
  spring: (override?: SpringOptions) => Transition
  /** Scale a duration (in seconds) by Sigrid's pace, collapsing to `0` when motion is off. */
  duration: (seconds: number) => number
  /** Resolve an explicit caller transition or fall back to Sigrid's spring, returning `{ duration: 0 }` when still. */
  transition: (override?: Transition) => Transition
}

/**
 * Connects any `@acaprino/sigrid/motion` primitive to Sigrid's `MotionProvider`, `MotionChoice` presets,
 * per-movement toggles, `pace`, `effects` and OS `prefers-reduced-motion`.
 */
export function useMotionBridge(
  animated?: boolean,
  movement: MovementName = 'live',
  profile: MotionPhysicsName = 'layout',
  options?: { richOnly?: boolean },
): MotionBridge {
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings(allowed)
  const feel = useMotionFeel()
  const rich = allowed && settings.preset === 'premium'
  const plays = allowed && movementPlays(movement, settings) && (!options?.richOnly || rich || settings.on.includes(movement))
  const pace = feel.pace
  const scale = pace * (settings.speed[movement] ?? 1)
  const bounce = plays && effectPlays('bounce', settings)
  const stagger = plays && effectPlays('stagger', settings)
  const blur = plays && allowsMotionBlur(settings)

  const transition = (override?: Transition): Transition => {
    if (!plays) return { duration: 0 }
    if (!override) return resolveMotionSpring(movement, profile, settings, pace)
    const scaled = { ...override }
    if (typeof scaled.delay === 'number') scaled.delay *= scale
    if (typeof scaled.repeatDelay === 'number') scaled.repeatDelay *= scale
    if (typeof scaled.delayChildren === 'number') scaled.delayChildren *= scale
    if (typeof scaled.staggerChildren === 'number') scaled.staggerChildren = stagger ? scaled.staggerChildren * scale : 0
    if (scaled.type === 'spring' && !bounce) {
      // Physical properties take precedence over a duration-based spring in Motion.
      delete scaled.stiffness
      delete scaled.damping
      delete scaled.mass
      delete scaled.visualDuration
      return { ...scaled, ...resolveMotionSpring(movement, profile, settings, pace) }
    }
    if (typeof scaled.duration === 'number') scaled.duration *= scale
    if (typeof scaled.visualDuration === 'number') scaled.visualDuration *= scale
    if (typeof scaled.stiffness === 'number') scaled.stiffness /= scale * scale
    if (typeof scaled.damping === 'number') scaled.damping /= scale
    return scaled
  }

  return {
    enabled: allowed,
    rich,
    blur,
    stagger,
    bounce,
    pace,
    plays,
    spring: (override) => transition(override ? { ...override, type: 'spring' } : undefined),
    duration: (seconds) => (plays ? Math.max(0, seconds * scale) : 0),
    transition,
  }
}

/** Native `ResizeObserver` size hook replacing `react-use-measure` with zero external dependencies. Tracks conditional mounts cleanly. */
export function useElementSize<T extends HTMLElement = HTMLDivElement>(): [RefCallback<T>, { width: number; height: number }] {
  const [node, setNode] = useState<T | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const ref = useCallback((el: T | null) => {
    setNode(el)
  }, [])

  useLayoutEffect(() => {
    if (!node) return
    const measure = () => {
      const rect = node.getBoundingClientRect()
      const width = Math.round(rect.width * 100) / 100
      const height = Math.round(rect.height * 100) / 100
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    }
    measure()
    if (typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [node])

  return [ref, size]
}

/** Pointer-outside listener with clean teardown; runs only while `active` is true. */
export function useClickOutside<T extends HTMLElement>(ref: RefObject<T | null>, handler: () => void, active = true): void {
  const latest = useRef(handler)
  latest.current = handler

  useEffect(() => {
    if (!active) return
    const onPointerDown = (event: PointerEvent) => {
      const node = ref.current
      if (!node || !event.target || node.contains(event.target as Node)) return
      latest.current()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [ref, active])
}
