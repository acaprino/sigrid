// The stagger of what arrives together after a gesture: the parts that are new since the last render are numbered from
// 0 (`--i`, the first few), and the stylesheet delays each by its number times the registry's gap (`--motion-stagger`,
// 0 where the person or the preset turned the stagger off). Never on the first render: what is there at load does not
// move. One part added alone is number 0, so it waits for nothing.
import * as React from 'react'
import { MOTION_TIMES, MOTION_TIMING } from './motion-registry'

/** How long a number stays on a part: the whole stagger and the longest time of the toolkit, so it delays nothing later. */
export const STAGGER_CLEAR_MS = MOTION_TIMING.stagger.gap * MOTION_TIMING.stagger.max + MOTION_TIMES.peak

/** Numbers the parts of `container` that `selector` finds and that were not there at the last render. `on` false: nothing. */
export function useStagger(container: HTMLElement | null, on: boolean, selector: string): void {
  const seen = React.useRef<WeakSet<Element> | null>(null)
  React.useLayoutEffect(() => {
    if (!on || container === null) {
      seen.current = null
      return
    }
    const before = seen.current
    const now = new WeakSet<Element>()
    let n = 0
    for (const part of container.querySelectorAll<HTMLElement>(selector)) {
      now.add(part)
      if (before === null || before.has(part) || n >= MOTION_TIMING.stagger.max) continue
      part.style.setProperty('--i', String(n))
      n += 1
      window.setTimeout(() => part.style.removeProperty('--i'), STAGGER_CLEAR_MS)
    }
    seen.current = now
  })
}
