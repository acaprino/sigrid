// Whether a scrolling box has more of its content above and below what is seen: the hairlines of a window or a sheet
// whose content is longer than it, under its head and over its foot, which show that the content goes on and where it
// is cut. Shared by `Dialog` (components) and `SheetBody` (primitives).
import { useLayoutEffect, useState } from 'react'

/** The two edges of a scrolling box, and the ref to give it. With `on` false nothing is measured. */
export function useScrollEdges(on = true) {
  const [edges, setEdges] = useState({ above: false, below: false })
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    if (!on || !box) return
    const read = () => {
      const above = box.scrollTop > 0
      const below = box.scrollTop + box.clientHeight < box.scrollHeight - 1
      setEdges((was) => (was.above === above && was.below === below ? was : { above, below }))
    }
    read()
    box.addEventListener('scroll', read, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    observer?.observe(box)
    for (const child of Array.from(box.children)) observer?.observe(child)
    return () => {
      box.removeEventListener('scroll', read)
      observer?.disconnect()
    }
  }, [on, box])
  return { edges, ref: setBox }
}
