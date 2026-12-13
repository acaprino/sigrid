// Compare plain text and validate edits against a single immutable UTF-16 snapshot.
export type DocumentEdit = {
  id: string
  /** Offset into the original JavaScript string. */
  start: number
  before: string
  after: string
  reason?: string
}
export type EditDecision = 'accepted' | 'rejected' | 'pending'

function splitsPair(text: string, at: number) {
  return at > 0 && at < text.length && text.codePointAt(at - 1)! > 0xffff
}

/** Apply only accepted edits. Return null if any suggestion is stale, overlapping or ambiguous. */
export function applyDocumentEdits(original: string, edits: readonly DocumentEdit[], decisions: Readonly<Record<string, EditDecision>>): string | null {
  const seen = new Set<string>()
  let previous = -1
  let end = 0
  let result = ''
  for (const { id, start, before, after } of [...edits].sort((a, b) => a.start - b.start)) {
    const next = start + before.length
    if (!id || seen.has(id) || !Number.isSafeInteger(start) || start < end || start === previous ||
      next > original.length || original.slice(start, next) !== before ||
      splitsPair(original, start) || splitsPair(original, next)) return null
    seen.add(id)
    result += original.slice(end, start) + (decisions[id] === 'accepted' ? after : before)
    previous = start
    end = next
  }
  return result + original.slice(end)
}

type Span = { kind: 'equal' | 'removed' | 'added'; text: string }
const tokens = (text: string) => text.match(/(?:[\p{L}\p{N}\p{M}_]+|[^\s])\s*|\s+/gu) ?? []

// Strip common ends before aligning words. Bound the matrix even for a whole document rewrite.
export function diffText(before: string, after: string): Span[] {
  const a = tokens(before)
  const b = tokens(after)
  let start = 0
  let left = a.length
  let right = b.length
  while (start < left && start < right && a[start] === b[start]) start++
  while (left > start && right > start && a[left - 1] === b[right - 1]) { left--; right-- }
  const spans: Span[] = []
  function add(kind: Span['kind'], text: string) {
    if (!text) return
    const last = spans[spans.length - 1]
    if (last?.kind === kind) last.text += text
    else spans.push({ kind, text })
  }
  add('equal', a.slice(0, start).join(''))
  const width = right - start + 1
  const cells = width * (left - start + 1)
  if (cells > 250_000 || left === start || right === start) {
    add('removed', a.slice(start, left).join(''))
    add('added', b.slice(start, right).join(''))
  } else {
    const table = new Uint32Array(cells)
    const at = (i: number, j: number) => (i - start) * width + j - start
    for (let i = left - 1; i >= start; i--) {
      for (let j = right - 1; j >= start; j--) {
        table[at(i, j)] = a[i] === b[j] ? 1 + table[at(i + 1, j + 1)]!
          : Math.max(table[at(i + 1, j)]!, table[at(i, j + 1)]!)
      }
    }
    let i = start
    let j = start
    while (i < left || j < right) {
      if (i < left && j < right && a[i] === b[j]) { add('equal', a[i++]!); j++ }
      else if (j === right || (i < left && table[at(i + 1, j)]! >= table[at(i, j + 1)]!)) add('removed', a[i++]!)
      else add('added', b[j++]!)
    }
  }
  add('equal', a.slice(left).join(''))
  return spans
}
