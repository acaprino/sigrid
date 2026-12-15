// Reference-counted document overscroll lock for full-screen shells (`AppShell`) and single-screen pages (`Page fit`).
// Replaces expensive root `html:has(...)` selectors with a single `data-overscroll-lock` attribute on `<html>`.

export type OverscrollLockMode = 'y' | 'both'

const COUNTS = new WeakMap<Document, { y: number; both: number }>()

function sync(doc: Document, counts: { y: number; both: number }): void {
  const html = doc.documentElement
  if (!html) return
  if (counts.both > 0) html.setAttribute('data-overscroll-lock', 'both')
  else if (counts.y > 0) html.setAttribute('data-overscroll-lock', 'y')
  else html.removeAttribute('data-overscroll-lock')
}

/** Acquires a document-level overscroll lock (`'y'` or `'both'`) and returns its release function. */
export function lockDocumentOverscroll(doc: Document, mode: OverscrollLockMode): () => void {
  let counts = COUNTS.get(doc)
  if (!counts) {
    counts = { y: 0, both: 0 }
    COUNTS.set(doc, counts)
  }
  counts[mode] += 1
  sync(doc, counts)
  let released = false
  return () => {
    if (released) return
    released = true
    counts[mode] = Math.max(0, counts[mode] - 1)
    sync(doc, counts)
  }
}
