// Finding a text in what a part has drawn, and marking what was found without touching the page's elements: the
// matches are ranges over the text nodes, painted with the CSS Custom Highlight API (`::highlight(sigrid-find)` and
// `::highlight(sigrid-find-current)` in theme.css, the colours of every search of the toolkit). React keeps its
// elements, so a text that is drawn again is simply searched again. Where the browser has no highlights (an old
// webview) the matches are still counted and reached, only not painted.
// - `findTextRanges` reads the text as it is read: a match may run through a bold word or a link, never from one block
//   to the next, and never into what is not text of the document (a control, words for screen readers only).
// - `paintFound` holds the ranges of each part that searches (its `owner`), so two parts on a page share the two
//   highlights without undoing each other.

/** What one block of text is: a match does not run past its end. */
const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,pre,td,th,dt,dd,figcaption'
/** What is not text of the document: controls, and what only a screen reader is told. */
const SKIP = 'button,input,select,textarea,[aria-hidden="true"],.sr-only,[data-find-skip]'

/** The most matches kept: a letter typed in a long text is found everywhere, and nobody steps through them all. */
export const FIND_LIMIT = 1000

export const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Where `query` stands in `text`, case ignored: the start and the end of each match, in order, never overlapping. */
export function findInText(text: string, query: string, limit = FIND_LIMIT): { from: number; to: number }[] {
  const found: { from: number; to: number }[] = []
  if (!query) return found
  const seek = new RegExp(escapeRegExp(query), 'giu')
  for (let m = seek.exec(text); m && found.length < limit; m = seek.exec(text)) found.push({ from: m.index, to: m.index + m[0].length })
  return found
}

/** The matches of `query` in the text drawn inside `root`, as ranges in the order they are read. */
export function findTextRanges(root: Element, query: string, limit = FIND_LIMIT): Range[] {
  const page = root.ownerDocument
  if (!query.trim()) return []
  // The text nodes, run by run: a run is the text of one block.
  const runs: { nodes: Text[]; starts: number[]; text: string }[] = []
  const walker = page.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */)
  let block: Element | null = null
  let run: (typeof runs)[number] | null = null
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement
    if (!parent || !node.data || parent.closest(SKIP)) continue
    const own = parent.closest(BLOCK) ?? root
    if (!run || own !== block) {
      run = { nodes: [], starts: [], text: '' }
      runs.push(run)
      block = own
    }
    run.nodes.push(node)
    run.starts.push(run.text.length)
    run.text += node.data
  }
  const ranges: Range[] = []
  for (const { nodes, starts, text } of runs) {
    let at = 0
    for (const { from, to } of findInText(text, query, limit - ranges.length)) {
      while (at + 1 < nodes.length && starts[at + 1]! <= from) at += 1
      let end = at
      while (end + 1 < nodes.length && starts[end + 1]! < to) end += 1
      const range = page.createRange()
      range.setStart(nodes[at]!, from - starts[at]!)
      range.setEnd(nodes[end]!, to - starts[end]!)
      ranges.push(range)
    }
    if (ranges.length >= limit) break
  }
  return ranges
}

type Found = { ranges: readonly Range[]; current: Range | null }
const painted = new WeakMap<Document, Map<object, Found>>()

/** True where the browser paints highlights; elsewhere the matches are counted and reached, not painted. */
export function canPaintFound(page: Document): boolean {
  const view = page.defaultView as (Window & { Highlight?: unknown; CSS?: { highlights?: unknown } }) | null
  return !!view && typeof view.Highlight === 'function' && !!view.CSS?.highlights
}

/**
 * Paints the matches of one part (`owner`) and the one it stands on; with no ranges it takes them away. The other
 * parts' matches stay.
 */
export function paintFound(page: Document, owner: object, found: Found | null): void {
  let owners = painted.get(page)
  if (!owners) painted.set(page, (owners = new Map()))
  if (found && found.ranges.length > 0) owners.set(owner, found)
  else owners.delete(owner)
  if (!canPaintFound(page)) return
  const view = page.defaultView as unknown as { Highlight: new (...ranges: Range[]) => unknown; CSS: { highlights: Map<string, unknown> } }
  const all: Range[] = []
  const current: Range[] = []
  for (const each of owners.values()) {
    for (const range of each.ranges) if (range !== each.current) all.push(range)
    if (each.current) current.push(each.current)
  }
  if (all.length > 0) view.CSS.highlights.set('sigrid-find', new view.Highlight(...all))
  else view.CSS.highlights.delete('sigrid-find')
  if (current.length > 0) view.CSS.highlights.set('sigrid-find-current', new view.Highlight(...current))
  else view.CSS.highlights.delete('sigrid-find-current')
}
