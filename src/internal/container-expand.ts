// Shared container-transform expansion (`screen-expand` movement): grows an opened dialog, sheet, or pushed page
// directly out of the tapped card or button's visible geometry and settles on Sigrid's calm spring. Leaves semantic
// state, focus and ARIA untouched; returns immediately when motion is off, reduced, or the origin is out of sight.
import * as React from 'react'
import { motionBlur, moveMs, moves, springEasing, useMotionAllowed, useMotionSettings } from './motion'
import { visibleBox } from './visible-box'

/** Play a one-shot aspect-preserving FLIP expansion from `origin` into `surface`. Returns a cleanup cancelling the in-flight animation. */
export function expandFromOrigin(surface: HTMLElement, origin: HTMLElement): () => void {
  const doc = surface.ownerDocument
  const view = doc.defaultView
  if (!view || typeof surface.animate !== 'function' || origin.ownerDocument !== doc) return () => {}
  const from = visibleBox(origin, true)
  const to = surface.getBoundingClientRect()
  const duration = moveMs('screen-expand')
  if (!from || to.width <= 0 || to.height <= 0 || duration <= 0) return () => {}

  // Uniform scale keeps surface copy crisp instead of squashing text proportions.
  const dx = from.left + from.width / 2 - (to.left + to.width / 2)
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  const uniform = Math.min(0.96, Math.max(0.76, Math.min(from.width / to.width, from.height / to.height)))
  const blur = motionBlur()
  const fromRadius = view.getComputedStyle(origin).borderRadius || '0px'
  const toRadius = view.getComputedStyle(surface).borderRadius || '0px'
  const prevOrigin = surface.style.transformOrigin
  const prevWillChange = surface.style.willChange
  surface.style.transformOrigin = 'center center'
  surface.style.willChange = blur ? 'transform, opacity, filter' : 'transform, opacity'

  let anim: Animation | null = null
  const restore = () => {
    surface.style.transformOrigin = prevOrigin
    surface.style.willChange = prevWillChange
  }
  try {
    anim = surface.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${uniform})`,
          borderRadius: fromRadius,
          opacity: 0.4,
          ...(blur ? { filter: 'blur(4px)' } : {}),
        },
        {
          transform: 'none',
          borderRadius: toRadius,
          opacity: 1,
          ...(blur ? { filter: 'blur(0px)' } : {}),
        },
      ],
      { duration, easing: springEasing().linear, fill: 'none' },
    )
    void anim.finished.then(restore, restore)
  } catch {
    restore()
    return () => {}
  }
  return () => {
    anim?.cancel()
    restore()
  }
}

/**
 * Trigger a shared-element container expansion whenever `active` becomes true (or `key` changes while active) and a
 * visible `origin` element is provided. Respects `MotionProvider`, `animated`, `prefers-reduced-motion`, and
 * `screen-expand` in the motion registry.
 */
export function useContainerExpand(
  surfaceRef: React.RefObject<HTMLElement | null>,
  origin: HTMLElement | null | undefined,
  active: boolean,
  animated?: boolean | undefined,
  key?: string | number | undefined,
): boolean {
  useMotionSettings()
  const allowed = useMotionAllowed(animated) && moves('screen-expand')
  const originRef = React.useRef(origin)
  originRef.current = origin
  const hasOrigin = Boolean(allowed && origin)

  React.useLayoutEffect(() => {
    if (!active || !allowed) return
    const surface = surfaceRef.current
    const from = originRef.current
    if (!surface || !from) return
    return expandFromOrigin(surface, from)
  }, [active, allowed, key, surfaceRef])

  return hasOrigin
}
