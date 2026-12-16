// The stagger of what arrives together after a gesture: the parts that are new since the last render are numbered from
// 0 (`--i`, the first few), and the stylesheet delays each by its number times the registry's gap (`--motion-stagger`,
// 0 where the person or the preset turned the stagger off). Never on the first render: what is there at load does not
// move. One part added alone is number 0, so it waits for nothing. A menu that opens is the other case
// (`useArrivalStagger`): its choices are there from its first render, and they are numbered as it mounts.
import * as React from 'react'
import { MOTION_SPEED, MOTION_TIMES, MOTION_TIMING } from './motion-registry'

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

/** The choices of an anchored list, as Ark marks them: the options of a listbox and the items of a menu. */
const ARRIVAL_ROWS = '[role="option"], [role^="menuitem"]'

/** How long a menu stays marked as arriving: the whole stagger and the slowest speed a person can give the movement. */
export const ARRIVAL_CLEAR_MS = MOTION_TIMING.popupItems.gap * MOTION_TIMING.popupItems.max + MOTION_TIMES.fast * MOTION_SPEED.max

/**
 * The `ref` of an anchored list whose choices arrive one after the other when it opens (the `popup-items` movement).
 * As the list mounts, which is the person's gesture, it is marked `data-items-arriving` and its first choices are
 * numbered from 0 (`--i`); the stylesheet delays each by its number times `--motion-stagger-popup`, and the ones
 * after them by the largest delay. The mark goes once they are in, so a choice that mounts later (a filtered list as
 * the person types) does not move. The reference is stable and remembers the list it has seen: a later render, or a
 * `ref` composed again around it, does not mark the open list a second time. `on` false: nothing.
 */
export function useArrivalStagger(on: boolean): (list: HTMLElement | null) => void {
  const allowed = React.useRef(on)
  allowed.current = on
  const seen = React.useRef<HTMLElement | null>(null)
  return React.useCallback((list: HTMLElement | null) => {
    if (list === null || list === seen.current) return
    seen.current = list
    if (!allowed.current) return
    const rows = list.querySelectorAll<HTMLElement>(ARRIVAL_ROWS)
    const count = Math.min(rows.length, MOTION_TIMING.popupItems.max)
    for (let n = 0; n < count; n += 1) rows[n]?.style.setProperty('--i', String(n))
    list.setAttribute('data-items-arriving', '')
    window.setTimeout(() => {
      list.removeAttribute('data-items-arriving')
      for (let n = 0; n < count; n += 1) rows[n]?.style.removeProperty('--i')
    }, ARRIVAL_CLEAR_MS)
  }, [])
}
