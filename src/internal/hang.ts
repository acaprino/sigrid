// Optical margin alignment (hanging punctuation): a line of text that opens with a quotation mark hangs the mark into
// the margin by about half its width, so the edge of the text reads straight. A quotation mark has almost no ink at
// its edge: set flush with the lines under it, the first line looks indented although it is aligned. The measure is in
// theme.css (`data-hang`); here is what decides which lines hang. CSS has `hanging-punctuation`, but only one engine
// draws it and it hangs the whole mark, so the toolkit marks the lines itself, the same in every host.
import { useLayoutEffect, type RefObject } from 'react'

/** How far a line hangs: by half a double mark, or by half a single one. */
export type Hang = 'double' | 'single'

/** The marks that open a quotation, double and single, in the languages the suite is written in. */
const DOUBLE = '"“”„«»'
const SINGLE = "'‘’‚‹›"

/** How a text hangs: by its first character, when that is a quotation mark; `undefined` for any other text. */
export function hangOf(text: string | null | undefined): Hang | undefined {
  const first = text?.trimStart().charAt(0)
  if (!first) return undefined
  return DOUBLE.includes(first) ? 'double' : SINGLE.includes(first) ? 'single' : undefined
}

/** The written blocks whose first line can hang: a paragraph, a title, the words under a figure. Never a list item (its marker is its edge). */
const BLOCKS = 'p, h1, h2, h3, h4, h5, h6, figcaption'

/**
 * Marks the written blocks under `ref` whose text opens with a quotation mark (`data-hang`), after every render: the
 * text is the app's and changes with it. A block that no longer opens with one loses the mark. It moves nothing by
 * itself: with no such block the page is as it was.
 */
export function useHangingQuotes(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    for (const block of root.querySelectorAll<HTMLElement>(BLOCKS)) {
      const hang = hangOf(block.textContent)
      if (hang) block.setAttribute('data-hang', hang)
      else if (block.hasAttribute('data-hang')) block.removeAttribute('data-hang')
    }
  })
}
