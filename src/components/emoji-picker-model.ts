// Pure search, section grouping, windowed virtualization layout, 2D keyboard grid navigation, and SSR-safe
// persistence helpers for `EmojiPicker`.
import {
  getPickerItemValue,
  stripSkinTone,
  type EmojiPickerCategory,
  type EmojiPickerItem,
  type EmojiSkinTone,
} from './emoji-picker-data'

/** How recents are ordered: `'frequent'` ranks by usage count + recency, `'recent'` by most recently picked. */
export type EmojiRecentMode = 'frequent' | 'recent'

/** Stored recent entry persisted in localStorage. */
export interface RecentRecord {
  readonly id: string
  readonly count: number
  readonly lastUsed: number
}

/** One logical section rendered inside `EmojiPickerList`. */
export interface PickerSection {
  readonly id: string
  readonly label: string
  readonly items: readonly EmojiPickerItem[]
}

/** One horizontal row of cells inside a virtualized `PickerSection`. */
export interface VirtualRow {
  readonly rowIndex: number
  readonly sectionId: string
  readonly top: number
  readonly topInSection: number
  readonly items: readonly { readonly item: EmojiPickerItem; readonly flatIndex: number }[]
}

/** Measured layout metadata for one section (enables native sticky headers + row virtualization). */
export interface VirtualSectionLayout {
  readonly id: string
  readonly label: string
  readonly top: number
  readonly height: number
  readonly rows: readonly VirtualRow[]
}

/** Complete measured layout of `EmojiPickerList`. */
export interface PickerGridLayout {
  readonly totalHeight: number
  readonly sections: readonly VirtualSectionLayout[]
  readonly rows: readonly VirtualRow[]
  readonly flatItems: readonly EmojiPickerItem[]
}

/** Options for `searchPickerItems`. */
export interface SearchPickerItemsOptions {
  /** Maximum number of matches returned (useful for inline `:shortcode` suggestions). */
  readonly limit?: number | undefined
}

const SAFE_IMAGE_URL = /^(?:https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|webp|gif|avif|svg\+xml)[;,])/i

/** Validates custom item image URLs before binding to `<img src>`, rejecting `javascript:` and unsafe schemes. */
export function isSafeImageUrl(url: string | undefined): url is string {
  if (!url) return false
  const trimmed = url.trim()
  if (trimmed === '') return false
  return SAFE_IMAGE_URL.test(trimmed)
}

/** Accent-folds, lowercases, and strips surrounding colons and punctuation from a search string. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/^:+|:+$/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s+]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOP_WORDS = new Set(
  (
    'a an the and or for of to in on with from by about one i me my need want find show get give ' +
    'icon icons emoji emojis symbol symbols something anything thing some ' +
    'mi ti ci serve servono cerco cerca trova trovami mostrami dammi voglio vorrei ' +
    'icona icone simbolo simboli qualcosa qualcuno cosa cose ' +
    'un uno una il lo la le gli i l d c s t m n v di del dello della dei degli delle dell ' +
    'al allo alla ai agli alle all da dal dallo dalla dai dagli dalle dall ' +
    'nel nello nella nei negli nelle nell con su sul sullo sulla sui sugli sulle sull ' +
    'quell quest per tra fra e ed o che come'
  ).split(' '),
)

/** Compact bilingual intent/verb synonyms expanding natural queries onto canonical item concepts. */
const SEMANTIC_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  festeggiare: ['festa', 'celebrazione', 'celebrate', 'party', 'compleanno'],
  festeggio: ['festa', 'celebrazione', 'celebrate', 'party'],
  celebrare: ['festa', 'celebrazione', 'celebrate', 'party'],
  brindare: ['festa', 'celebrate', 'champagne', 'wine', 'beer'],
  risparmiare: ['risparmio', 'salvadanaio', 'soldi', 'savings'],
  accantonare: ['risparmio', 'salvadanaio', 'soldi', 'savings'],
  pagare: ['pagamento', 'carta', 'soldi', 'scontrino', 'payment'],
  comprare: ['carrello', 'acquisti', 'spesa', 'shopping'],
  lavorare: ['lavoro', 'ufficio', 'briefcase', 'work', 'laptop'],
  riunione: ['calendario', 'meeting', 'calendar', 'schedule'],
  viaggiare: ['viaggio', 'aereo', 'travel', 'plane', 'luggage'],
  vacanza: ['viaggio', 'spiaggia', 'travel', 'palm', 'plane'],
  vacanze: ['viaggio', 'spiaggia', 'travel', 'palm', 'plane'],
  ferie: ['viaggio', 'spiaggia', 'travel', 'palm'],
  volare: ['aereo', 'volo', 'plane', 'flight'],
  stanco: ['sonno', 'dormire', 'sleep', 'tired'],
  stanca: ['sonno', 'dormire', 'sleep', 'tired'],
  riposare: ['sonno', 'letto', 'dormire', 'sleep'],
  mangiare: ['cibo', 'food', 'pizza', 'posate'],
  fame: ['cibo', 'food', 'pizza', 'buono'],
  pranzo: ['cibo', 'food', 'pizza', 'posate'],
  cena: ['cibo', 'food', 'wine', 'posate'],
  colazione: ['caffe', 'coffee', 'pane', 'egg'],
  divertente: ['risata', 'ridere', 'laugh', 'funny', 'lol'],
  felice: ['gioia', 'sorriso', 'happy', 'smile'],
  contento: ['gioia', 'sorriso', 'happy', 'smile'],
  contenta: ['gioia', 'sorriso', 'happy', 'smile'],
  tristezza: ['triste', 'pianto', 'sad', 'cry'],
  rabbia: ['arrabbiato', 'angry', 'rage'],
  furioso: ['arrabbiato', 'angry', 'rage'],
  amare: ['amore', 'cuore', 'love', 'heart'],
  riflettere: ['pensare', 'idea', 'thinking', 'bulb'],
  genio: ['idea', 'lampadina', 'bulb', 'brain'],
  lanciare: ['razzo', 'lancio', 'rocket', 'launch'],
  pubblicare: ['razzo', 'lancio', 'release', 'rocket', 'send'],
  deployare: ['razzo', 'lancio', 'deploy', 'rocket'],
  buttare: ['elimina', 'cestino', 'delete', 'trash'],
  proteggere: ['sicurezza', 'lucchetto', 'security', 'lock'],
  bloccare: ['lucchetto', 'vietato', 'lock', 'ban'],
  scrivere: ['matita', 'penna', 'nota', 'edit', 'write'],
  annotare: ['nota', 'appunti', 'memo', 'clipboard'],
  telefonare: ['chiamata', 'telefono', 'call', 'phone'],
  messaggiare: ['messaggi', 'chat', 'commento', 'mail'],
  approvato: ['spunta', 'conferma', 'check', 'done'],
  vinto: ['trofeo', 'premio', 'vittoria', 'trophy', 'win'],
  vittoria: ['trofeo', 'premio', 'trophy', 'win'],
  problema: ['errore', 'avviso', 'bug', 'alert', 'warning'],
  guasto: ['errore', 'bug', 'wrench', 'warning'],
  urgente: ['attenzione', 'avviso', 'allarme', 'alert', 'warning'],
  allenarsi: ['allenamento', 'palestra', 'sport', 'workout'],
  correre: ['corsa', 'sport', 'run', 'workout'],
  malato: ['febbre', 'mascherina', 'sick', 'health'],
  ascoltare: ['musica', 'cuffie', 'audio', 'music', 'headphones'],
  cantare: ['musica', 'microfono', 'music', 'microphone'],
  suonare: ['musica', 'chitarra', 'piano', 'music', 'guitar'],
  giocare: ['gioco', 'videogioco', 'gamepad', 'game'],
  acqua: ['goccia', 'droplet', 'water', 'waves'],
  celebration: ['party', 'festa', 'celebrate', 'tada', 'confetti'],
  saving: ['savings', 'piggy', 'money', 'risparmio'],
  notes: ['memo', 'sticky', 'notebook', 'clipboard'],
}

function contentTokens(normalized: string): string[] {
  if (!normalized) return []
  const raw = normalized.split(' ').filter(Boolean)
  const filtered = raw.filter((word) => !STOP_WORDS.has(word))
  return filtered.length > 0 ? filtered : raw
}

/** True when `a` and `b` are within 1 Damerau-Levenshtein edit (insert, delete, substitute, or adjacent swap). */
function withinOneEdit(a: string, b: string): boolean {
  const la = a.length
  const lb = b.length
  const diff = la - lb
  if (diff < -1 || diff > 1) return false
  if (a === b) return true
  let i = 0
  let j = 0
  let edits = 0
  while (i < la && j < lb) {
    if (a.charCodeAt(i) === b.charCodeAt(j)) {
      i += 1
      j += 1
      continue
    }
    if (edits > 0) return false
    edits = 1
    if (diff === 0) {
      if (i + 1 < la && a.charCodeAt(i) === b.charCodeAt(j + 1) && a.charCodeAt(i + 1) === b.charCodeAt(j)) {
        i += 2
        j += 2
      } else {
        i += 1
        j += 1
      }
    } else if (diff > 0) {
      i += 1
    } else {
      j += 1
    }
  }
  return true
}

interface IndexedSearchItem {
  readonly item: EmojiPickerItem
  readonly idLower: string
  readonly strippedValue: string
  readonly rawCode: string
  readonly code: string
  readonly label: string
  readonly keywords: readonly string[]
  readonly multiWordConcepts: readonly string[]
  readonly haystack: string
  readonly fuzzyWords: readonly string[]
}

const SEARCH_INDEX_CACHE = new WeakMap<readonly EmojiPickerItem[], readonly IndexedSearchItem[]>()

function getSearchIndex(items: readonly EmojiPickerItem[]): readonly IndexedSearchItem[] {
  const cached = SEARCH_INDEX_CACHE.get(items)
  if (cached) return cached
  const built: IndexedSearchItem[] = items.map((item) => {
    const rawCode = item.shortcode ? item.shortcode.toLowerCase() : ''
    const code = item.shortcode ? normalizeSearchText(item.shortcode) : ''
    const label = normalizeSearchText(item.label)
    const keywords = item.keywords ? item.keywords.map(normalizeSearchText).filter(Boolean) : []
    const multiWordConcepts: string[] = []
    for (const kw of keywords) {
      if (kw.includes(' ')) {
        const reduced = contentTokens(kw).join(' ')
        if (reduced.includes(' ')) multiWordConcepts.push(reduced)
      }
    }
    const haystack = ` ${label} ${code} ${keywords.join(' ')}`
    const fuzzyWords = [...new Set(haystack.split(' ').filter(word => word.length >= 4))]
    return {
      item,
      idLower: item.id.toLowerCase(),
      strippedValue: stripSkinTone(item.value),
      rawCode,
      code,
      label,
      keywords,
      multiWordConcepts,
      haystack,
      fuzzyWords,
    }
  })
  SEARCH_INDEX_CACHE.set(items, built)
  return built
}

// Normalize the query once, including word boundaries and any synonyms.
// A leading space matches the start of the first word as well as later ones.
function searchToken(word: string) {
  const synonyms = Object.prototype.hasOwnProperty.call(SEMANTIC_SYNONYMS, word) ? SEMANTIC_SYNONYMS[word] : undefined
  return { word, prefix: ' ' + word, synonyms: synonyms?.map(syn => ' ' + syn) }
}

type SearchToken = ReturnType<typeof searchToken>

function tokenMatchesEntry(entry: IndexedSearchItem, token: SearchToken): 'prefix' | 'substring' | 'synonym' | null {
  const { haystack } = entry
  if (haystack.includes(token.word)) {
    if (haystack.includes(token.prefix)) return 'prefix'
    if (token.word.length >= 3) return 'substring'
  }
  if (token.synonyms) {
    for (const prefix of token.synonyms) if (haystack.includes(prefix)) return 'synonym'
  }
  return null
}

function tokenMatchesFuzzy(entry: IndexedSearchItem, token: string): boolean {
  const len = token.length
  if (len < 4) return false
  const minLen = len - 1
  const maxLen = len + 1
  const c0 = token.charCodeAt(0)
  const c1 = token.charCodeAt(1)
  for (const word of entry.fuzzyWords) {
    const wl = word.length
    if (wl < minLen || wl > maxLen) continue
    // Within 1 edit, at least one of the first two chars must match position 0 or 1 of `word`.
    const w0 = word.charCodeAt(0)
    const w1 = word.charCodeAt(1)
    if (c0 !== w0 && c0 !== w1 && c1 !== w0 && c1 !== w1) continue
    if (withinOneEdit(token, word)) return true
  }
  return false
}

function rankIndexed(
  entry: IndexedSearchItem,
  strippedRaw: string,
  strippedRawLower: string,
  strippedColonQuery: string,
  normalized: string,
  tokens: readonly SearchToken[],
  filteredPhrase: string,
): number {
  if (strippedRaw !== '' && (entry.strippedValue === strippedRaw || entry.idLower === strippedRawLower)) {
    return 1000
  }
  // Skip the field scans on misses. Raw shortcodes keep punctuation that
  // normalization can remove, so they also need an independent prefix check.
  const possible = entry.haystack.includes(normalized) || (entry.code !== '' && entry.rawCode.startsWith(strippedColonQuery))
  if (possible) {
    if (entry.code !== '' && (entry.code === normalized || entry.rawCode === strippedColonQuery)) return 900
    if (entry.label === normalized) return 850
    if (entry.keywords.includes(normalized)) return 800
    if (entry.code !== '' && (entry.code.startsWith(normalized) || entry.rawCode.startsWith(strippedColonQuery))) return 720
    if (entry.label.startsWith(normalized)) return 680
  }
  if (filteredPhrase !== '' && filteredPhrase !== normalized && entry.keywords.includes(filteredPhrase)) return 660
  if (filteredPhrase !== '' && entry.multiWordConcepts.includes(filteredPhrase)) return 640
  if (possible) {
    if (!normalized.includes(' ') && entry.label.includes(' ' + normalized)) return 600
    if (entry.keywords.some((kw) => kw.startsWith(normalized))) return 560
  }

  if (tokens.length === 0) return 0
  if (entry.multiWordConcepts.length && tokens.length > 1) {
    const padded = ` ${filteredPhrase} `
    if (entry.multiWordConcepts.some((concept) => padded.includes(` ${concept} `))) return 580
  }

  let allDirect = true
  let usedSynonym = false
  let usedFuzzy = false
  for (const token of tokens) {
    const match = tokenMatchesEntry(entry, token)
    if (match === 'prefix') continue
    if (match === 'substring') {
      allDirect = false
      continue
    }
    if (match === 'synonym') {
      allDirect = false
      usedSynonym = true
      continue
    }
    if (tokenMatchesFuzzy(entry, token.word)) {
      allDirect = false
      usedFuzzy = true
      continue
    }
    return 0
  }
  if (allDirect) return 520
  if (!usedFuzzy && !usedSynonym) return 480
  if (!usedFuzzy) return 450
  return 320
}

function rankPartialFallback(entry: IndexedSearchItem, tokens: readonly SearchToken[]): number {
  let hits = 0
  let firstHit = false
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!
    if (token.word.length < 3) continue
    if (tokenMatchesEntry(entry, token) !== null || tokenMatchesFuzzy(entry, token.word)) {
      hits += 1
      if (i === 0) firstHit = true
    }
  }
  if (hits === 0) return 0
  return 180 + hits * 25 + (firstHit ? 10 : 0)
}

/**
 * Offline bilingual (EN+IT) semantic ranker for emoji, Sigrid icon, and custom picker items.
 * Matches exact values, shortcodes, multi-word phrases, stop-word-stripped natural queries, intent synonyms,
 * 1-edit typos (for 4+ char tokens), and partial multi-word fallbacks. Caches normalized indices per array.
 */
export function searchPickerItems(
  items: readonly EmojiPickerItem[],
  query: string,
  options: SearchPickerItemsOptions = {},
): EmojiPickerItem[] {
  const trimmed = query.trim()
  if (trimmed === '') return options.limit !== undefined ? items.slice(0, options.limit) : [...items]
  const normalized = normalizeSearchText(trimmed)
  const words = contentTokens(normalized)
  const tokens = words.map(searchToken)
  const filteredPhrase = words.join(' ')
  const strippedRaw = stripSkinTone(trimmed)
  const strippedRawLower = strippedRaw.toLowerCase()
  const strippedColonQuery = trimmed.toLowerCase().replace(/^:+|:+$/g, '')
  const indexed = getSearchIndex(items)
  const scored: { item: EmojiPickerItem; score: number; index: number }[] = []
  for (let index = 0; index < indexed.length; index += 1) {
    const entry = indexed[index]!
    const score = rankIndexed(entry, strippedRaw, strippedRawLower, strippedColonQuery, normalized, tokens, filteredPhrase)
    if (score > 0) scored.push({ item: entry.item, score, index })
  }
  // Conversational fallback: if a multi-word natural phrase matched nothing strictly, score partial concept hits.
  if (scored.length === 0 && tokens.length > 1) {
    for (let index = 0; index < indexed.length; index += 1) {
      const entry = indexed[index]!
      const score = rankPartialFallback(entry, tokens)
      if (score > 0) scored.push({ item: entry.item, score, index })
    }
  }
  scored.sort((a, b) => b.score - a.score || a.index - b.index)
  const matched = scored.map((entry) => entry.item)
  return options.limit !== undefined ? matched.slice(0, options.limit) : matched
}

/** Finds an item in `items` matching a stored value (handles skin-toned emoji values cleanly). */
export function findPickerItem(
  items: readonly EmojiPickerItem[],
  value: string | null | undefined,
): EmojiPickerItem | undefined {
  if (!value) return undefined
  const exact = items.find((item) => item.value === value || item.id === value)
  if (exact) return exact
  const stripped = stripSkinTone(value)
  if (stripped !== value) {
    return items.find((item) => item.kind === 'emoji' && stripSkinTone(item.value) === stripped)
  }
  return undefined
}

/** Checks whether a stored value matches any item in `items`. */
export function isPickerValue(items: readonly EmojiPickerItem[], value: string | null | undefined): boolean {
  return findPickerItem(items, value) !== undefined
}

/** Groups items into ordered browsing sections (optional recent section + categories) or a flat search section. */
export function buildPickerSections(params: {
  readonly items: readonly EmojiPickerItem[]
  readonly categories: readonly EmojiPickerCategory[]
  readonly query: string
  readonly recentIds: readonly string[]
  readonly recentLimit: number
  readonly recentLabel: string
  readonly resultsLabel: string
  readonly precomputedMatches?: readonly EmojiPickerItem[] | null | undefined
}): PickerSection[] {
  const { items, categories, query, recentIds, recentLimit, recentLabel, resultsLabel, precomputedMatches } = params
  if (query.trim() !== '') {
    const matches = precomputedMatches !== undefined && precomputedMatches !== null
      ? precomputedMatches
      : searchPickerItems(items, query)
    return matches.length > 0 ? [{ id: 'results', label: resultsLabel, items: matches }] : []
  }

  const sections: PickerSection[] = []
  if (recentLimit > 0 && recentIds.length > 0) {
    const byId = new Map<string, EmojiPickerItem>()
    for (const item of items) {
      byId.set(item.id, item)
      byId.set(item.value, item)
    }
    const recentItems: EmojiPickerItem[] = []
    const seen = new Set<string>()
    for (const id of recentIds) {
      const found = byId.get(id) ?? findPickerItem(items, id)
      if (!found || seen.has(found.id)) continue
      seen.add(found.id)
      recentItems.push(found)
      if (recentItems.length >= recentLimit) break
    }
    if (recentItems.length > 0) {
      sections.push({ id: 'recent', label: recentLabel, items: recentItems })
    }
  }

  const byCategory = new Map<string, EmojiPickerItem[]>()
  for (const item of items) {
    let bucket = byCategory.get(item.category)
    if (!bucket) {
      bucket = []
      byCategory.set(item.category, bucket)
    }
    bucket.push(item)
  }

  for (const category of categories) {
    const bucket = byCategory.get(category.id)
    if (bucket && bucket.length > 0) {
      sections.push({ id: category.id, label: category.label, items: bucket })
    }
  }
  return sections
}

/** Measures all sections and rows into absolute vertical coordinates for native sticky headers + row virtualization. */
export function buildGridLayout(
  sections: readonly PickerSection[],
  columns: number,
  headerHeight: number,
  rowHeight: number,
): PickerGridLayout {
  const safeColumns = Math.max(1, Math.floor(columns))
  const measuredSections: VirtualSectionLayout[] = []
  const allRows: VirtualRow[] = []
  const flatItems: EmojiPickerItem[] = []
  let cursorTop = 0

  for (const section of sections) {
    const sectionTop = cursorTop
    const sectionRows: VirtualRow[] = []
    let rowOffset = headerHeight

    for (let i = 0; i < section.items.length; i += safeColumns) {
      const slice = section.items.slice(i, i + safeColumns)
      const rowItems: { item: EmojiPickerItem; flatIndex: number }[] = []
      for (const item of slice) {
        rowItems.push({ item, flatIndex: flatItems.length })
        flatItems.push(item)
      }
      const row: VirtualRow = {
        rowIndex: allRows.length,
        sectionId: section.id,
        top: sectionTop + rowOffset,
        topInSection: rowOffset,
        items: rowItems,
      }
      sectionRows.push(row)
      allRows.push(row)
      rowOffset += rowHeight
    }

    const sectionHeight = rowOffset + 4
    measuredSections.push({
      id: section.id,
      label: section.label,
      top: sectionTop,
      height: sectionHeight,
      rows: sectionRows,
    })
    cursorTop += sectionHeight
  }

  return { totalHeight: cursorTop, sections: measuredSections, rows: allRows, flatItems }
}

/** Finds which category section is currently pinned at the top of the scroll viewport. */
export function activeSectionAtScroll(sections: readonly VirtualSectionLayout[], scrollTop: number): string | undefined {
  if (sections.length === 0) return undefined
  let current = sections[0]!.id
  const threshold = scrollTop + 4
  for (const section of sections) {
    if (section.top <= threshold) current = section.id
    else break
  }
  return current
}

/** Computes the next flat item index for 2D grid keyboard navigation across variable-length section rows (RTL-aware). */
export function nextGridIndex(params: {
  readonly currentIndex: number
  readonly key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown'
  readonly rows: readonly VirtualRow[]
  readonly totalItems: number
  readonly pageRows?: number | undefined
  readonly rtl?: boolean | undefined
}): number | 'search' {
  const { currentIndex, key, rows, totalItems, pageRows = 6, rtl = false } = params
  if (totalItems === 0 || rows.length === 0) return 'search'

  if (key === 'Home') return 0
  if (key === 'End') return totalItems - 1

  if (currentIndex < 0 || currentIndex >= totalItems) {
    return key === 'ArrowUp' ? 'search' : 0
  }

  let rowPos = -1
  let colPos = 0
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r]!
    const first = row.items[0]!.flatIndex
    const last = row.items[row.items.length - 1]!.flatIndex
    if (currentIndex >= first && currentIndex <= last) {
      rowPos = r
      colPos = currentIndex - first
      break
    }
  }
  if (rowPos < 0) return 0

  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const step = (key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
    return Math.max(0, Math.min(totalItems - 1, currentIndex + step))
  }

  if (key === 'ArrowUp') {
    if (rowPos === 0) return 'search'
    const targetRow = rows[rowPos - 1]!
    const clampedCol = Math.min(colPos, targetRow.items.length - 1)
    return targetRow.items[clampedCol]!.flatIndex
  }

  if (key === 'ArrowDown') {
    if (rowPos >= rows.length - 1) return currentIndex
    const targetRow = rows[rowPos + 1]!
    const clampedCol = Math.min(colPos, targetRow.items.length - 1)
    return targetRow.items[clampedCol]!.flatIndex
  }

  if (key === 'PageUp') {
    const targetRow = rows[Math.max(0, rowPos - pageRows)]!
    const clampedCol = Math.min(colPos, targetRow.items.length - 1)
    return targetRow.items[clampedCol]!.flatIndex
  }

  // PageDown
  const targetRow = rows[Math.min(rows.length - 1, rowPos + pageRows)]!
  const clampedCol = Math.min(colPos, targetRow.items.length - 1)
  return targetRow.items[clampedCol]!.flatIndex
}

/** Updates a recent/frequent history list immutably and returns ordered ids capped at `maxEntries`. */
export function recordRecentPick(
  records: readonly RecentRecord[],
  itemId: string,
  mode: EmojiRecentMode,
  maxEntries = 32,
  now = Date.now(),
): RecentRecord[] {
  const existing = records.find((entry) => entry.id === itemId)
  const updated: RecentRecord = existing
    ? { id: itemId, count: existing.count + 1, lastUsed: now }
    : { id: itemId, count: 1, lastUsed: now }
  const next = [updated, ...records.filter((entry) => entry.id !== itemId)]
  if (mode === 'frequent') {
    next.sort((a, b) => b.count - a.count || b.lastUsed - a.lastUsed)
  } else {
    next.sort((a, b) => b.lastUsed - a.lastUsed)
  }
  const cap = Number.isFinite(maxEntries) ? Math.max(0, Math.floor(maxEntries)) : 32
  return next.slice(0, cap)
}

/** Extracts ordered item ids from persisted recent records. */
export function recentIdsFromRecords(records: readonly RecentRecord[], mode: EmojiRecentMode): string[] {
  const copy = [...records]
  if (mode === 'frequent') copy.sort((a, b) => b.count - a.count || b.lastUsed - a.lastUsed)
  else copy.sort((a, b) => b.lastUsed - a.lastUsed)
  return copy.map((entry) => entry.id)
}

/** SSR-safe read of recent records from localStorage (supports plain string arrays or structured records). */
export function readRecentStorage(key: string | null | undefined): RecentRecord[] {
  if (!key || typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const out: RecentRecord[] = []
    for (let i = 0; i < parsed.length; i += 1) {
      const entry = parsed[i]
      if (typeof entry === 'string' && entry.length > 0) {
        out.push({ id: entry, count: 1, lastUsed: parsed.length - i })
      } else if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as RecentRecord).id === 'string' &&
        (entry as RecentRecord).id.length > 0 &&
        typeof (entry as RecentRecord).count === 'number' &&
        Number.isFinite((entry as RecentRecord).count) &&
        typeof (entry as RecentRecord).lastUsed === 'number' &&
        Number.isFinite((entry as RecentRecord).lastUsed)
      ) {
        out.push(entry as RecentRecord)
      }
    }
    return out
  } catch {
    return []
  }
}

/** SSR-safe write of recent records to localStorage. */
export function writeRecentStorage(key: string | null | undefined, records: readonly RecentRecord[]): void {
  if (!key || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(records))
  } catch {
    // Private browsing or quota limits must never break picking.
  }
}

/** SSR-safe read of skin tone (`0`–`5`) from localStorage. */
export function readSkinToneStorage(key: string | null | undefined): EmojiSkinTone {
  if (!key || typeof window === 'undefined') return 0
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return 0
    const parsed = Number.parseInt(raw, 10)
    if (parsed >= 0 && parsed <= 5) return parsed as EmojiSkinTone
    return 0
  } catch {
    return 0
  }
}

/** SSR-safe write of skin tone (`0`–`5`) to localStorage. */
export function writeSkinToneStorage(key: string | null | undefined, tone: EmojiSkinTone): void {
  if (!key || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, String(tone))
  } catch {
    // Private browsing or quota limits must never break picking.
  }
}

/** Returns the display value of an item with skin tone resolved (re-exported convenience for autocomplete consumers). */
export { getPickerItemValue }
