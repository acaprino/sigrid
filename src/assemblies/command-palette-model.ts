// Pure command palette matching, flattening, grouping and section-building helpers (zero React).
// Fuzzy subsequence scoring with word-start and camelCase priority adapted from Kokonut UI's Action Search Bar
// (NV-05, MIT) and extended with multi-word cross-field matching across labels, ancestor paths and keywords.
// A query matches a text as one contiguous run (an exact name first, then a prefix, then a word start, then anywhere),
// or as runs that each begin at a word start: initials («gc» for GraphCanvas, «nd» for New document, «setrow» for
// SettingRow). Only the first word it enters may be shortened, letters skipped inside it («btn» for Button, «cmdpal» for
// CommandPalette). Never letters picked out of the middle of words, which in a long list of commands match almost
// everything.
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
const WORD_BREAK_RUN = /[\s\-_/.]+/
const WHITESPACE = /\s+/g

export const hasChildren = (command: Command): boolean => Boolean(command.children && command.children.length > 0)

function isWordStart(original: string, i: number): boolean {
  if (i === 0) return true
  const prev = original[i - 1] ?? ""
  const curr = original[i] ?? ""
  return WORD_BREAK.test(prev) || (/[a-z]/.test(prev) && /[A-Z]/.test(curr))
}

/**
 * The best match of `query` (lowercase, no spaces) in `text` as runs that each begin at a word start (including
 * camelCase), where inside the first word entered a letter may also skip ahead. `null` when there is none. Contiguous
 * runs, word starts and early matches score higher.
 */
function wordRuns(original: string, lower: string, query: string): FuzzyMatch | null {
  const starts = Array.from({ length: lower.length }, (_, i) => isWordStart(original, i))
  // The word each character belongs to, counted from 1 (0: before the first word start, which never happens).
  const words: number[] = []
  starts.forEach((start, i) => { words.push((words[i - 1] ?? 0) + (start ? 1 : 0)) })
  const memo = new Map<number, FuzzyMatch | null>()
  // The best match of query[at…] when query[at - 1] was matched at `prev` (-1: nothing matched yet), `first` while
  // every letter so far is in the first word entered.
  const rest = (at: number, prev: number, first: boolean): FuzzyMatch | null => {
    if (at === query.length) return { score: 0, matches: [] }
    const key = (at * (lower.length + 1) + prev + 1) * 2 + (first ? 1 : 0)
    if (memo.has(key)) return memo.get(key) ?? null
    const ch = query[at]
    let best: FuzzyMatch | null = null
    for (let i = prev + 1; i < lower.length; i += 1) {
      if (lower[i] !== ch) continue
      const continues = prev >= 0 && i === prev + 1
      const sameWord = prev >= 0 && words[i] === words[prev]
      // A run starts at a word start, or goes on from the letter before, or skips ahead inside the first word.
      if (!starts[i] && !continues && !(first && sameWord)) continue
      const tail = rest(at + 1, i, prev < 0 || (first && sameWord))
      if (!tail) continue
      const gap = prev < 0 ? i * 0.5 : (i - prev - 1) * 0.2
      const score = (continues ? 6 : 1) + (starts[i] ? 8 : 0) - gap + tail.score
      if (!best || score > best.score) best = { score, matches: [i, ...tail.matches] }
    }
    memo.set(key, best)
    return best
  }
  return rest(0, -1, true)
}

/**
 * `query` as one contiguous run in `text`, where it scores best: an exact text first, then a prefix, then a word start,
 * then anywhere, earlier before later.
 */
function contiguous(text: string, lower: string, query: string, base: number): FuzzyMatch | null {
  let best: FuzzyMatch | null = null
  for (let at = lower.indexOf(query); at >= 0; at = lower.indexOf(query, at + 1)) {
    const exact = at === 0 && query.length === lower.length ? 20 : 0
    const score = base - at + (isWordStart(text, at) ? 30 : 0) + exact
    if (!best || score > best.score) best = { score, matches: Array.from({ length: query.length }, (_, k) => at + k) }
  }
  return best
}

/**
 * Fuzzy match against `text`. Returns the matched character indices and a score favouring an exact text, a prefix,
 * contiguous runs, word starts (including camelCase boundaries) and early matches; `null` when `query` does not match,
 * as one run or as runs that each begin at a word start.
 */
export function fuzzyMatch(text: string, query: string): FuzzyMatch | null {
  const lower = text.toLowerCase()
  const trimmed = query.trim().toLowerCase()
  if (!trimmed) return { score: 0, matches: [] }
  const direct = contiguous(text, lower, trimmed, 100)
  if (direct) return direct
  const compact = trimmed.replace(WHITESPACE, "")
  if (compact !== trimmed) {
    const collapsed = contiguous(text, lower, compact, 95)
    if (collapsed) return collapsed
  }
  return wordRuns(text, lower, compact)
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
  let best: number | null = null
  for (const candidate of extra) {
    const hit = fuzzyMatch(candidate, query)
    if (hit && (best === null || hit.score > best)) best = hit.score
  }
  // A phrase across keywords («nodes edges») matches the keywords together, as one run only.
  if (keywords.length > 1) {
    const phrase = keywords.join(" ")
    const hit = contiguous(phrase, phrase.toLowerCase(), query.trim().toLowerCase(), 100)
    if (hit && (best === null || hit.score > best)) best = hit.score
  }
  if (best !== null) return { score: best / 2, matches: [] }
  // Multi-word queries can span label, ancestor path and keywords in any order (e.g. "mail inbox", "human-in-the-loop").
  const tokens = query.trim().split(WORD_BREAK_RUN).filter(Boolean)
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
        const hit = fuzzyMatch(candidate, token)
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
