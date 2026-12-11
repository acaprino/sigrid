// Pure command palette matching, flattening, grouping and section-building helpers (zero React).
// Fuzzy subsequence scoring with word-start and camelCase priority adapted from Kokonut UI's Action Search Bar
// (NV-05, MIT) and extended with multi-word cross-field matching across labels, ancestor paths and keywords.
import type * as React from "react"

export type Command = {
  id: string
  /** What it does, as the user would say it («Go to Settings»). */
  label: string
  /** Its own key («Ctrl F»), shown at the end of the row. The app binds it. */
  shortcut?: string | undefined
  /** The heading it sits under («Go to», «Look»). Commands of one group follow each other. */
  group?: string | undefined
  /** A 16px drawing before the name. */
  icon?: React.ReactNode
  /** Other words it is found by (space-separated string or array of words). */
  keywords?: string | readonly string[] | undefined
  disabled?: boolean | undefined
  /** For a command that chooses one of several: true for the one in use (a check at the end of its row), false for the others. Absent: not a choice. */
  checked?: boolean | undefined
  /** Destructive command (red ink, matching destructive menu items). Derived automatically when `useCommand` sets `tone: 'delete'`. */
  destructive?: boolean | undefined
  /** Marks the row as a link (shows an external indicator when no shortcut, check or nested page is present). `onSelect` decides how to open it. */
  href?: string | undefined
  /** Choosing the row opens these as a nested page instead of running it. Searching reaches nested items too. */
  children?: readonly Command[] | undefined
  /** Input placeholder while this command's nested page is open. Absent: «Search <label>…» in the active language. */
  placeholder?: string | undefined
  /** What it does (sync or async). Return a Promise for in-row progress and completion confirmation; return/resolve `false` or throw/reject to keep the palette open. Optional when `children` or palette-level `onSelect` is provided. */
  onSelect?: (() => unknown) | undefined
}

/** Result of `fuzzyMatch`: rank score and matched character indices in the target string. */
export type FuzzyMatch = {
  score: number
  matches: number[]
}

export type PaletteEntry = {
  item: Command
  /** Ancestors below the current page, shown as a «Parent › » prefix while searching or in Recent. */
  path: readonly Command[]
}

export type PaletteRow = PaletteEntry & {
  key: string
  matches: readonly number[]
  score: number
}

export type PaletteSection = {
  key: string
  label?: string | undefined
  rows: PaletteRow[]
}

const WORD_BREAK = /[\s\-_/.]/
const WHITESPACE = /\s+/g

export const hasChildren = (command: Command): boolean => Boolean(command.children && command.children.length > 0)

function isWordStart(original: string, i: number): boolean {
  if (i === 0) return true
  const prev = original[i - 1] ?? ""
  const curr = original[i] ?? ""
  return WORD_BREAK.test(prev) || (/[a-z]/.test(prev) && /[A-Z]/.test(curr))
}

/** The first word start at or after `from` that holds `ch`, else `from`. */
function nextWordStart(original: string, lower: string, ch: string, from: number): number {
  for (let j = from; j < lower.length; j += 1) {
    if (lower[j] === ch && isWordStart(original, j)) return j
  }
  return from
}

function subsequence(original: string, lower: string, query: string, preferWordStarts: boolean): FuzzyMatch | null {
  const matches: number[] = []
  let score = 0
  let from = 0
  let chunked = true
  for (const ch of query) {
    let i = lower.indexOf(ch, from)
    if (i < 0) return null
    const prev = matches[matches.length - 1]
    // Unless it continues a run, jump ahead to a word start (including camelCase) holding `ch`.
    if (preferWordStarts && (prev === undefined || i !== prev + 1)) {
      i = nextWordStart(original, lower, ch, i)
    }
    const continues = prev !== undefined && i === prev + 1
    const wordStart = isWordStart(original, i)
    if (!continues && !wordStart) chunked = false
    score += continues ? 6 : 1
    score += wordStart ? 8 : 0
    score -= prev === undefined ? i * 0.5 : (i - prev - 1) * 0.2
    matches.push(i)
    from = i + 1
  }
  // A match made of word starts and the runs after them (initials, "nd" in "New document") always counts; letters
  // scattered inside words count only when they score at least `LOOSE_MIN_PER_CHAR` for each letter typed, so a short
  // query does not match any long label that happens to hold its letters in order.
  if (!chunked && score < query.length * LOOSE_MIN_PER_CHAR) return null
  return { score, matches }
}

/** The least score, for each letter typed, of a match whose letters are scattered inside words. */
const LOOSE_MIN_PER_CHAR = 2

/** `query` as a contiguous run in `text` (or with its spaces taken out), or null: no letters scattered. */
function contiguousMatch(text: string, query: string): FuzzyMatch | null {
  const lower = text.toLowerCase()
  const trimmed = query.trim().toLowerCase()
  if (!trimmed) return { score: 0, matches: [] }
  for (const needle of new Set([trimmed, trimmed.replace(WHITESPACE, "")])) {
    const at = lower.indexOf(needle)
    if (at >= 0) {
      const matches = Array.from({ length: needle.length }, (_, k) => at + k)
      return { score: (needle === trimmed ? 100 : 95) - at + (isWordStart(text, at) ? 30 : 0), matches }
    }
  }
  return null
}

/**
 * Fuzzy match against `text`. Returns the matched character indices and a score favouring contiguous runs,
 * word starts (including camelCase boundaries) and early matches; `null` when `query` does not match.
 */
export function fuzzyMatch(text: string, query: string): FuzzyMatch | null {
  const contiguous = contiguousMatch(text, query)
  if (contiguous) return contiguous
  const lower = text.toLowerCase()
  const compact = query.trim().toLowerCase().replace(WHITESPACE, "")
  return subsequence(text, lower, compact, true) ?? subsequence(text, lower, compact, false)
}

function keywordList(keywords: Command["keywords"]): string[] {
  if (!keywords) return []
  return typeof keywords === "string" ? keywords.split(/\s+/).filter(Boolean) : [...keywords]
}

export function scoreEntry(entry: PaletteEntry, query: string): FuzzyMatch | null {
  const onLabel = fuzzyMatch(entry.item.label, query)
  if (onLabel) return onLabel
  const keywords = keywordList(entry.item.keywords)
  const extra = [...entry.path.map((ancestor) => ancestor.label), ...keywords]
  if (keywords.length > 1) extra.push(keywords.join(" "))
  // The ancestors' labels and the keywords match as words, prefixes or contiguous runs, never as letters scattered
  // across them: fuzzy initials are the label's alone.
  let best: number | null = null
  for (const candidate of extra) {
    const hit = contiguousMatch(candidate, query)
    if (hit && (best === null || hit.score > best)) best = hit.score
  }
  if (best !== null) return { score: best / 2, matches: [] }
  // Multi-word queries can span label, ancestor path and keywords in any order (e.g. "mail inbox", "move arch").
  const tokens = query.trim().split(/\s+/).filter(Boolean)
  if (tokens.length > 1) {
    const labelHits = new Set<number>()
    let total = 0
    for (const token of tokens) {
      const labelHit = fuzzyMatch(entry.item.label, token)
      if (labelHit) {
        total += labelHit.score
        for (const index of labelHit.matches) labelHits.add(index)
        continue
      }
      let extraHit: number | null = null
      for (const candidate of extra) {
        const hit = contiguousMatch(candidate, token)
        if (hit && (extraHit === null || hit.score > extraHit)) extraHit = hit.score
      }
      if (extraHit === null) return null
      total += extraHit / 2
    }
    return { score: (total / tokens.length) * 0.75, matches: [...labelHits].sort((a, b) => a - b) }
  }
  return null
}

/** The commands that match `text` (fuzzy on label/keywords and multi-word across both), ranked by relevance when searching. */
export function filterCommands(commands: readonly Command[], text: string): Command[] {
  if (!text.trim()) return [...commands]
  const scored: { command: Command; score: number; order: number }[] = []
  commands.forEach((command, order) => {
    const hit = scoreEntry({ item: command, path: [] }, text)
    if (hit) scored.push({ command, score: hit.score, order })
  })
  scored.sort((a, b) => b.score - a.score || a.order - b.order)
  return scored.map((entry) => entry.command)
}

export function flattenCommands(items: readonly Command[], path: readonly Command[] = []): PaletteEntry[] {
  const out: PaletteEntry[] = []
  for (const item of items) {
    out.push({ item, path })
    if (item.children && item.children.length > 0) {
      out.push(...flattenCommands(item.children, [...path, item]))
    }
  }
  return out
}

function entryKey(entry: PaletteEntry, prefix = ""): string {
  const trail = entry.path.map((ancestor) => ancestor.id).join("/")
  const base = trail ? `${trail}/${entry.item.id}` : entry.item.id
  return prefix ? `${prefix}:${base}` : base
}

function groupRows(rows: readonly PaletteRow[], fallback?: string): PaletteSection[] {
  const byGroup = new Map<string, PaletteRow[]>()
  for (const row of rows) {
    const label = row.path[0]?.group ?? row.item.group ?? fallback ?? ""
    const list = byGroup.get(label)
    if (list) list.push(row)
    else byGroup.set(label, [row])
  }
  return [...byGroup].map(([label, list]) => ({
    key: label || "__items__",
    label: label || undefined,
    rows: list,
  }))
}

export function buildSections(
  page: Command | undefined,
  rootCommands: readonly Command[],
  query: string,
  recent: readonly PaletteEntry[],
  recentLabel: string,
): PaletteSection[] {
  const items = page?.children ?? rootCommands
  const fallback = page?.label
  if (!query.trim()) {
    const rows: PaletteRow[] = items.map((item) => ({
      item,
      path: [],
      key: entryKey({ item, path: [] }),
      matches: [],
      score: 0,
    }))
    const sections = groupRows(rows, fallback)
    if (!page && recent.length > 0) {
      sections.unshift({
        key: "__recent__",
        label: recentLabel,
        rows: recent.map((entry) => ({
          ...entry,
          key: entryKey(entry, "recent"),
          matches: [],
          score: 0,
        })),
      })
    }
    return sections
  }
  const scored: { row: PaletteRow; order: number }[] = []
  flattenCommands(items).forEach((entry, order) => {
    const hit = scoreEntry(entry, query)
    if (hit) {
      scored.push({
        row: { ...entry, key: entryKey(entry), matches: hit.matches, score: hit.score },
        order,
      })
    }
  })
  const orderOf = new Map(scored.map((item) => [item.row.key, item.order]))
  const sections = groupRows(
    scored.map((item) => item.row),
    fallback,
  )
  for (const section of sections) {
    section.rows.sort((a, b) => b.score - a.score || (orderOf.get(a.key) ?? 0) - (orderOf.get(b.key) ?? 0))
  }
  sections.sort((a, b) => (b.rows[0]?.score ?? 0) - (a.rows[0]?.score ?? 0))
  return sections
}
