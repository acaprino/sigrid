// Search the shared semantic icon inventory (all official packs) in the CLI and showcase.
import { ICON_TERMS } from './icon-terms.mjs'

const STOP_WORDS = new Set(('a an the and for of to in on with one i need want find show icon icons symbol something thing ' +
  'mi serve cerco cerca mostrami icona icone simbolo un uno una il lo la le gli i di del della delle dei ' +
  'per e ed in con da al sul su nel nella che come cosa').split(' '))

function normalize(value) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function keywords(value) {
  return value.split(' ').filter((word) => word && !STOP_WORDS.has(word))
}

// Singular and plural meet: «prezzi» finds «prezzo», «notifiche» «notifica», «nights» «night», «costi» «cost».
function fold(word) {
  if (word.length < 5) return word
  const singular = word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word
  const stem = singular.length >= 5 && /[aeio]$/.test(singular) ? singular.slice(0, -1) : singular
  return stem.replace(/([cg])h$/, '$1')
}

function termsFor(name) {
  return Object.hasOwn(ICON_TERMS, name) ? ICON_TERMS[name].split('|').map(normalize) : []
}

function categoryWordsFor(category, categoryMeta) {
  if (!category || !categoryMeta || !Object.hasOwn(categoryMeta, category)) return new Set()
  const meta = categoryMeta[category]
  const raw = [category, meta.label ?? '', meta.labelIt ?? '', ...(meta.terms ?? [])]
  return new Set(raw.flatMap((text) => keywords(normalize(text))))
}

function inferCategory(words, categoryEntries) {
  if (!categoryEntries.length) return undefined
  let best = undefined
  let bestHits = 0
  for (const [id, terms] of categoryEntries) {
    let hits = 0
    for (const word of words) if (terms.has(word)) hits += 1
    if (hits > bestHits) {
      bestHits = hits
      best = id
    }
  }
  return best
}

function entry(name, kind, asset, category, categoryMeta, categoryEntries) {
  const normalized = normalize(name)
  const words = normalized.split(' ')
  const aliases = termsFor(normalized)
  // A variant such as `arrow-down-circle` inherits the language of its parts and of `arrow down`.
  const related = words.flatMap((word, index) => [
    ...termsFor(word),
    ...termsFor(words.slice(index, index + 2).join(' ')),
  ])
  const wordSet = new Set([...words, ...[...aliases, ...related].flatMap(keywords)])
  const resolvedCategory = category ?? (kind === 'svg' ? inferCategory(wordSet, categoryEntries) : undefined)
  return {
    name,
    kind,
    asset,
    category: resolvedCategory,
    normalized,
    aliases,
    words: wordSet,
    stems: new Set([...wordSet].map(fold)),
    categoryWords: categoryWordsFor(resolvedCategory, categoryMeta),
  }
}

export function createIconIndex(iconNames, assets = [], categories = {}, categoryMeta = {}) {
  const categoryEntries = Object.entries(categoryMeta).map(([id, meta]) => [id, categoryWordsFor(id, { [id]: meta })])
  const icons = iconNames.map((name) => entry(name, 'icon', undefined, Object.hasOwn(categories, name) ? categories[name] : undefined, categoryMeta, categoryEntries))
  const standalone = assets.map((asset) => entry(asset.replace(/^outline\//, '').replace(/\.svg$/, ''), 'svg', asset, undefined, categoryMeta, categoryEntries))
  return [...icons, ...standalone].sort((a, b) => a.name.localeCompare(b.name, 'en'))
}

function score(entry, query, words) {
  const bonus = entry.kind === 'icon' ? 45 : 0
  if (query === entry.normalized) return 300 + bonus
  if (entry.aliases.includes(query)) return 265 + bonus
  if (!words.length) return 0
  const phrase = words.join(' ')
  if (entry.aliases.some((alias) => keywords(alias).join(' ') === phrase)) return 230 + bonus
  if (words.every((word) => entry.words.has(word))) return 165 + bonus - entry.normalized.split(' ').length
  if (words.every((word) => entry.words.has(word) || entry.stems.has(fold(word)))) {
    return 150 + bonus - entry.normalized.split(' ').length
  }
  if (entry.aliases.some((alias) => {
    const concept = keywords(alias).join(' ')
    return concept.includes(' ') && ` ${phrase} `.includes(` ${concept} `)
  })) return 125 + bonus
  const last = words.at(-1)
  if (last.length >= 2 && words.slice(0, -1).every((word) => entry.words.has(word)) &&
      [...entry.words].some((word) => word.startsWith(last))) return 75 + bonus
  // Broad match on theme area (e.g. "finanza", "sviluppo", "communication") ranks below direct icon matches.
  if (entry.categoryWords.size > 0 && words.every((word) => entry.words.has(word) || entry.categoryWords.has(word))) {
    return 40 + bonus
  }
  if (entry.categoryWords.size > 0 && last.length >= 3 && words.slice(0, -1).every((word) => entry.words.has(word) || entry.categoryWords.has(word)) &&
      [...entry.categoryWords].some((word) => word.startsWith(last))) {
    return 25 + bonus
  }
  return 0
}

function partialScore(entry, words) {
  // A word found as written weighs twice one found only by its singular or plural.
  const weights = words.map((word) => {
    if (word.length < 3) return 0
    if (entry.words.has(word) || entry.categoryWords.has(word)) return 10
    return entry.stems.has(fold(word)) ? 5 : 0
  })
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  if (!total) return 0
  // A description can contain extra context such as "a place to sleep". Prefer the earliest matching concept.
  return total + (weights[0] ? 4 : 0) + (entry.kind === 'icon' ? 2 : 0)
}

function ranked(entries, getScore) {
  return entries.map((entry) => ({ entry, rank: getScore(entry) }))
    .filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .map(({ entry }) => entry)
}

export function searchIcons(index, text, kindOrOptions = 'all') {
  const kind = typeof kindOrOptions === 'string' ? kindOrOptions : (kindOrOptions?.kind ?? 'all')
  const category = typeof kindOrOptions === 'string' ? 'all' : (kindOrOptions?.category ?? 'all')
  let available = kind === 'all' ? index : index.filter((entry) => entry.kind === kind)
  if (category && category !== 'all') available = available.filter((entry) => entry.category === category)
  const assetPath = text.trim().replaceAll('\\', '/').toLowerCase()
  if (assetPath.endsWith('.svg')) {
    return available.filter(({ asset }) => asset === assetPath || (!assetPath.includes('/') && asset?.split('/').at(-1) === assetPath))
  }
  const query = normalize(text)
  if (!query) return text.trim() ? [] : available
  const words = keywords(query)
  const matches = ranked(available, (entry) => score(entry, query, words))
  return matches.length || words.length < 2 ? matches : ranked(available, (entry) => partialScore(entry, words))
}
