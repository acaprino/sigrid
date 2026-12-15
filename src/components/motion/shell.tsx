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
  const movementOk = allowed && movementPlays(movement, settings)
  const plays = options?.richOnly ? (animated === true ? allowed : rich && movementOk) : movementOk
  const pace = feel.pace
  const bounce = plays && effectPlays('bounce', settings)
  const stagger = plays && effectPlays('stagger', settings)
  const blur = plays && allowsMotionBlur(settings)

  const scaleSpring = (override?: SpringOptions): Transition => {
    if (!plays) return { duration: 0 }
    if (override) {
      if (!bounce) return { type: 'spring', bounce: 0, duration: Math.min(0.2, 0.16 * pace) }
      const { stiffness, damping, mass, duration, ...rest } = override
      if (typeof stiffness === 'number' && typeof damping === 'number') {
        return {
          type: 'spring',
          ...rest,
          stiffness: stiffness / (pace * pace),
          damping: damping / pace,
          ...(mass !== undefined ? { mass } : {}),
        }
      }
      if (typeof duration === 'number') {
        return { type: 'spring', ...rest, duration: duration * pace }
      }
      return { type: 'spring', ...override }
    }
    return resolveMotionSpring(movement, profile, settings, pace)
  }

  return {
    enabled: allowed,
    rich,
    blur,
    stagger,
    bounce,
    pace,
    plays,
    spring: scaleSpring,
    duration: (seconds: number) => (plays ? Math.max(0.04, seconds * pace) : 0),
    transition: (override?: Transition) => {
      if (!plays) return { duration: 0 }
      if (!override) return resolveMotionSpring(movement, profile, settings, pace)
      if (typeof (override as { duration?: unknown }).duration === 'number') {
        return { ...override, duration: (override as { duration: number }).duration * pace }
      }
      return override
    },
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
