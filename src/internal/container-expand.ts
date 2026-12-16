// Shared container-transform expansion (`screen-expand` movement): grows an opened dialog, sheet, or pushed page
// directly out of the tapped card or button's visible geometry and settles on Sigrid's calm spring. The movement is the
// Motion chunk's (`expandFrom`, motion-impl); until the chunk has loaded the surface keeps its own entrance. Leaves
// semantic state, focus and ARIA untouched; nothing moves when motion is off, reduced, or the origin is out of sight.
import * as React from 'react'
import { moves, useMotion, useMotionSettings } from './motion'

/**
 * Trigger a shared-element container expansion whenever `active` becomes true (or `key` changes while active) and a
 * visible `origin` element is provided. Respects `MotionProvider`, `animated`, `prefers-reduced-motion`, and
 * `screen-expand` in the motion registry. True while the surface expands instead of playing its own entrance.
 */
export function useContainerExpand(
  surfaceRef: React.RefObject<HTMLElement | null>,
  origin: HTMLElement | null | undefined,
  active: boolean,
  animated?: boolean | undefined,
  key?: string | number | undefined,
): boolean {
  useMotionSettings()
  const motion = useMotion(animated)
  const kit = moves('screen-expand') ? motion : null
  const originRef = React.useRef(origin)
  originRef.current = origin
  // Decided as the surface opens (or its page or origin changes): Motion arriving later never takes over an entrance.
  const decided = React.useRef({ active, key, origin, expands: Boolean(kit && origin) })
  const was = decided.current
  if (was.active !== active || was.key !== key || was.origin !== origin) decided.current = { active, key, origin, expands: Boolean(kit && origin) }

  React.useLayoutEffect(() => {
    const surface = surfaceRef.current
    const from = originRef.current
    if (!active || !kit || !decided.current.expands || !surface || !from) return
    return kit.expandFrom(surface, from)
  }, [active, kit, key, surfaceRef])

  return decided.current.expands
}
