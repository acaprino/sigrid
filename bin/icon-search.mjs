// Search the same SigridIcons inventory in the CLI and the showcase without a network service.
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

function termsFor(name) {
  return Object.hasOwn(ICON_TERMS, name) ? ICON_TERMS[name].split('|').map(normalize) : []
}

function entry(name, kind, asset) {
  const normalized = normalize(name)
  const words = normalized.split(' ')
  const aliases = termsFor(normalized)
  // A variant such as `arrow-down-circle` inherits the language of its parts and of `arrow down`.
  const related = words.flatMap((word, index) => [
    ...termsFor(word),
    ...termsFor(words.slice(index, index + 2).join(' ')),
  ])
  return {
    name, kind, asset, normalized, aliases,
    words: new Set([...words, ...[...aliases, ...related].flatMap(keywords)]),
  }
}

export function createIconIndex(iconNames, assets) {
  const icons = iconNames.map((name) => entry(name, 'icon', undefined))
  const standalone = assets.map((asset) => entry(asset.replace(/^outline\//, '').replace(/\.svg$/, ''), 'svg', asset))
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
  if (entry.aliases.some((alias) => {
    const concept = keywords(alias).join(' ')
    return concept.includes(' ') && ` ${phrase} `.includes(` ${concept} `)
  })) return 125 + bonus
  const last = words.at(-1)
  if (last.length >= 2 && words.slice(0, -1).every((word) => entry.words.has(word)) &&
      [...entry.words].some((word) => word.startsWith(last))) return 75 + bonus
  return 0
}

function partialScore(entry, words) {
  const hits = words.filter((word) => word.length >= 3 && entry.words.has(word))
  if (!hits.length) return 0
  // A description can contain extra context such as "a place to sleep". Prefer the earliest matching concept.
  return hits.length * 10 + (hits[0] === words[0] ? 4 : 0) + (entry.kind === 'icon' ? 2 : 0)
}

function ranked(entries, getScore) {
  return entries.map((entry) => ({ entry, rank: getScore(entry) }))
    .filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .map(({ entry }) => entry)
}

export function searchIcons(index, text, kind = 'all') {
  const available = kind === 'all' ? index : index.filter((entry) => entry.kind === kind)
  const assetPath = text.trim().replaceAll('\\', '/').replace(/^.*\/SigridIcons\//i, '').toLowerCase()
  if (assetPath.endsWith('.svg')) {
    return available.filter(({ asset }) => asset === assetPath || (!assetPath.includes('/') && asset?.split('/').at(-1) === assetPath))
  }
  const query = normalize(text)
  if (!query) return text.trim() ? [] : available
  const words = keywords(query)
  const matches = ranked(available, (entry) => score(entry, query, words))
  return matches.length || words.length < 2 ? matches : ranked(available, (entry) => partialScore(entry, words))
}
