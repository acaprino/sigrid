// Which drawing of a glyph fits the size it is drawn at. Some icon sets draw the same icon more than once, each on the
// pixel grid of one size (Omakase at 16, 20 and 24px, Fluent from 12 to 48px): a drawing made for 24px and shrunk to
// 16px puts its lines between two pixels. A glyph with such drawings reads its own box and takes the one made for it:
// the largest whose size the box reaches, or the smallest when the box is under all of them. One `ResizeObserver`
// serves every glyph and reports before the frame is painted, so a glyph is never seen in the wrong drawing; the class
// it carries (`size-4`) gives the first guess, which is right wherever nothing else sizes it.
import { useCallback, useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'

/** Index of the drawing for a box of `px` CSS pixels: the largest size the box reaches, the first under all of them. */
export function fitIndex(sizes: readonly number[], px: number): number {
  let index = 0
  // Half a pixel of tolerance: a box of 15.99px on a fractional layout is a 16px icon.
  for (let i = 1; i < sizes.length; i += 1) if (px + 0.5 >= (sizes[i] as number)) index = i
  return index
}

const SIZE_CLASS = /(?:^|\s)size-(\d+(?:\.\d+)?)(?=\s|$)/

/** The size a class asks for (`size-4` is 16px on the spacing scale), 16px when it names none: an icon beside text. */
export function classSize(className: string | undefined): number {
  const step = className ? SIZE_CLASS.exec(className)?.[1] : undefined
  return step ? Number(step) * 4 : 16
}

interface Watched {
  readonly sizes: readonly number[]
  index: number
  readonly set: (index: number) => void
}

const watched = new WeakMap<Element, Watched>()
let observer: ResizeObserver | undefined

function deliver(entries: readonly ResizeObserverEntry[]): void {
  const due: Array<readonly [Watched, number]> = []
  for (const entry of entries) {
    const glyph = watched.get(entry.target)
    const px = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width
    // A glyph that is not laid out (`display: none`) keeps the drawing it has.
    if (!glyph || !(px > 0)) continue
    const index = fitIndex(glyph.sizes, px)
    if (index !== glyph.index) due.push([glyph, index])
  }
  if (due.length === 0) return
  // In this frame, before it is painted.
  flushSync(() => {
    for (const [glyph, index] of due) {
      glyph.index = index
      glyph.set(index)
    }
  })
}

function assign<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

/**
 * The drawing a glyph takes among `sizes` (ascending, in CSS pixels), and the ref that reads its box. `className`
 * gives the first guess; `forwarded` is the ref the glyph's caller passed.
 */
export function useGlyphFit<T extends Element>(sizes: readonly number[], className: string | undefined, forwarded: Ref<T> | undefined): readonly [number, (node: T | null) => (() => void) | undefined] {
  const [index, setIndex] = useState(() => fitIndex(sizes, classSize(className)))
  const current = useRef(index)
  current.current = index
  const ref = useCallback((node: T | null) => {
    assign(forwarded, node)
    if (!node) return undefined
    if (typeof ResizeObserver !== 'undefined') {
      observer ??= new ResizeObserver(deliver)
      watched.set(node, { sizes, index: current.current, set: setIndex })
      observer.observe(node)
    }
    return () => {
      watched.delete(node)
      observer?.unobserve(node)
      assign(forwarded, null)
    }
  }, [sizes, forwarded])
  return [index, ref]
}
