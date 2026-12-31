#!/usr/bin/env node
// `sigrid-catalog`: looks a name up in the catalogue of the toolkit (agents/catalog.json, written from the source),
// so that no prop and no argument is guessed and the whole file need not be read.
//   sigrid-catalog Button                             the component: the entry it is imported from, its comment, its props
//   sigrid-catalog applyKeptScheme                    a function or a hook: how it is called, its comment
//   sigrid-catalog ToastItem                          an object type: its fields
//   sigrid-catalog sound                              no such name: every name that has the word in it, with its entry
//   sigrid-catalog --icons                            the names `Icon` draws
//   sigrid-catalog --categories                       the icon theme areas with counts
//   sigrid-catalog --packs                            the official icon packs and their import entries
//   sigrid-catalog --search-icons "risparmio"         find a drawing by meaning (EN/IT)
//   sigrid-catalog --search-icons --category finance  browse or search within a theme area
//   sigrid-catalog --json Button                      the same as JSON, for a tool
// Exit code: 0 found, 1 no such name, 2 a wrong argument.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createIconIndex, searchIcons } from './icon-search.mjs'
import { needScore, searchMatcher, searchText } from './discovery.mjs'

const USE = `sigrid-catalog NAME [NAME ...] [--json]               a component, a function or a type of @acaprino/sigrid, or a word to search
sigrid-catalog --search QUERY [--json]                find patterns, UX flows, scenarios and example apps (EN/IT)
sigrid-catalog --icons                                 the names Icon draws
sigrid-catalog --categories [--json]                   icon theme areas and counts
sigrid-catalog --packs [--json]                        official icon packs and import entries
sigrid-catalog --search-icons [QUERY] [--category AREA] [--json]   find icons by meaning (EN/IT) or area`

const rawArgs = process.argv.slice(2)
if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
  console.log(USE)
  process.exit(0)
}

const flags = []
const names = []
let categoryFilter = null
for (let i = 0; i < rawArgs.length; i += 1) {
  const arg = rawArgs[i]
  if (arg === '--category') {
    const next = rawArgs[i + 1]
    if (!next || next.startsWith('-')) {
      console.error(`sigrid-catalog: --category requires an area id\n${USE}`)
      process.exit(2)
    }
    categoryFilter = next
    i += 1
  } else if (arg.startsWith('--category=')) {
    categoryFilter = arg.slice('--category='.length)
  } else if (arg.startsWith('-')) {
    flags.push(arg)
  } else {
    names.push(arg)
  }
}

const searchingIcons = flags.includes('--search-icons')
const searching = flags.includes('--search')
const listingCategories = flags.includes('--categories')
const listingPacks = flags.includes('--packs')
const listingIcons = flags.includes('--icons')
const unknown = flags.filter((flag) => !['--json', '--icons', '--search', '--search-icons', '--categories', '--packs'].includes(flag))
const modeCount = Number(searching) + Number(searchingIcons) + Number(listingCategories) + Number(listingPacks) + Number(listingIcons)

if (unknown.length > 0 || modeCount > 1 || (modeCount === 0 && names.length === 0) || (categoryFilter && !searchingIcons)) {
  const error = unknown.length > 0
    ? `unknown option ${unknown.join(' ')}`
    : categoryFilter && !searchingIcons
      ? '--category can only be used with --search-icons'
      : 'provide a name or an option'
  console.error(`sigrid-catalog: ${error}\n${USE}`)
  process.exit(2)
}

const json = flags.includes('--json')
const catalog = JSON.parse(readFileSync(fileURLToPath(new URL(searching ? '../agents/discovery.json' : '../agents/catalog.json', import.meta.url)), 'utf8'))
// A reader that stops early (`| head`) is not an error.
process.stdout.on('error', () => {})

if (searching) {
  const query = searchText(names.join(' '))
  if (!query) {
    console.error(USE)
    process.exit(2)
  }
  const matches = searchMatcher(query)
  const rows = catalog.map(({ keywords, ...item }) => ({
    keywords, item: { ...item, href: '?view=' + item.view + (item.id ? '#' + item.id : '') },
    label: searchText([item.app, item.title, item.id].join(' ')),
    text: searchText([item.view, keywords, item.screens?.join(' ')].join(' ')),
  }))
  const exact = rows.filter(row => matches(row.label + ' ' + row.text)).map(row => ({
    rank: matches(row.label) ? 0 : searchText(row.keywords).startsWith(query) ? 1 : 2, item: row.item,
  })).sort((a, b) => a.rank - b.rank)
  // A need told in a sentence rarely has every word in one entry: offer the parts that share most of its words.
  const near = exact.length ? [] : rows.filter(row => row.item.kind === 'demo')
    .map(row => ({ score: needScore(query, row.label + ' ' + row.text), item: { ...row.item, partial: true } }))
    .filter(row => row.score).sort((a, b) => b.score - a.score).slice(0, 5)
  const hits = (exact.length ? exact : near).map(hit => hit.item)
  const lines = hits.map(item => [
    `[${item.kind}] ${item.app ? item.app + ' · ' : ''}${item.title}  ${item.href}`,
    item.flowType && `  ${item.flowType} · Related demos: ${item.demos.join(', ')}`,
    item.patterns?.length && `  Patterns: ${item.patterns.join(', ')}`,
    item.source && `  Reference: ${item.source}`,
    item.relatedStudy && `  Related study: ?view=ux-flows#${item.relatedStudy}`,
    item.scenarios?.length && `  Related scenarios: ${item.scenarios.join(', ')}`,
    item.apps?.length && `  Related studies: ${item.apps.join(', ')}`,
    item.importSnippet && '  ' + item.importSnippet.replaceAll('\n', '\n  '),
  ].filter(Boolean).join('\n'))
  console.log(json ? JSON.stringify(hits, null, 2) : (near.length ? 'No entry has every word. Closest parts:\n' : '') + lines.join('\n') || 'No showcase matches.')
  process.exitCode = hits.length ? 0 : 1
} else if (listingPacks) {
  const packs = catalog.iconPacks ?? []
  const lines = packs.map((pack) => {
    const entry = `${pack.id.padEnd(10)} ${pack.label.padEnd(13)} import { ${pack.export} } from '${pack.import}'`
    const details = []
    if (pack.variants?.length) details.push('styles: ' + pack.variants.join(', '))
    if (pack.corners?.length) details.push('corners: ' + pack.corners.join(', '))
    if (pack.sizes?.length) details.push(`drawn for: ${pack.sizes.join(', ')}px${pack.someSizes ? ' (some icons)' : ''}`)
    else if (pack.grid) details.push(`one drawing (grid of ${pack.grid}), resized`)
    if (pack.grids?.length) details.push('one drawing only: ' + pack.grids.slice(1).map((g) => `${g}px`).join(', '))
    if (pack.stroke) details.push(`stroke as drawn: ${pack.stroke}`)
    if (pack.settings?.length) details.push('settings: ' + pack.settings.join(', '))
    return details.length ? `${entry}\n  ${details.join('   ')}` : entry
  })
  process.stdout.write(`${json ? JSON.stringify(packs, null, 2) : lines.join('\n')}\n`)
} else if (listingCategories) {
  const meta = catalog.iconCategoryMeta ?? {}
  const map = catalog.iconCategories ?? {}
  const list = Object.values(meta).map((area) => {
    const icons = catalog.icons.filter((name) => map[name] === area.id)
    return { id: area.id, label: area.label, labelIt: area.labelIt, count: icons.length, icons }
  })
  const lines = list.map((area) => `${area.id.padEnd(15)} ${String(area.count).padStart(3)}  ${area.label} (${area.labelIt})`)
  process.stdout.write(`${json ? JSON.stringify(list, null, 2) : lines.join('\n')}\n`)
} else if (searchingIcons) {
  const meta = catalog.iconCategoryMeta ?? {}
  if (categoryFilter && !Object.hasOwn(meta, categoryFilter)) {
    console.error(`sigrid-catalog: unknown category "${categoryFilter}". Available: ${Object.keys(meta).join(', ')}`)
    process.exit(2)
  }
  const query = names.join(' ').trim()
  if (!query && !categoryFilter) {
    console.error(USE)
    process.exit(2)
  }
  const index = createIconIndex(catalog.icons, [], catalog.iconCategories ?? {}, meta)
  const options = categoryFilter ? { kind: 'icon', category: categoryFilter } : 'icon'
  const matches = searchIcons(index, query, options).map(({ name, kind, category }) => ({
    name,
    kind,
    ...(category ? { category } : {}),
  }))
  const lines = matches.map(({ name, category }) => `${name}  <Icon name="${name}" />${category ? `  [${category}]` : ''}`)
  const output = matches.length > 0 ? lines.join('\n') : `No icons match for "${query || categoryFilter}".`
  process.stdout.write(`${json ? JSON.stringify(matches, null, 2) : output}\n`)
  process.exitCode = matches.length > 0 ? 0 : 1
} else {
  lookupNames()
}

function lookupNames() {
  // Every name of every entry, with what it is.
  const all = []
  for (const entry of catalog.entries) {
    const typeOnly = new Set(entry.typeOnly)
    const addName = (name, file, doc) => all.push({ kind: typeOnly.has(name) ? 'type' : 'name', from: entry.import, file, name, ...(doc ? { doc } : {}) })
    for (const file of entry.files) {
      for (const item of file.components ?? []) all.push({ kind: 'component', from: entry.import, file: file.file, ...item })
      for (const item of file.functions ?? []) all.push({ kind: 'function', from: entry.import, file: file.file, ...item })
      for (const item of file.types ?? []) all.push({ kind: 'type', from: entry.import, file: file.file, ...item })
      for (const name of file.also ?? []) addName(name, file.file, file.alsoDocs?.[name])
    }
    for (const name of entry.fromLibraries ?? []) addName(name, 're-exported from a dependency')
  }

  const out = []
  const lines = []
  let missing = 0
  if (listingIcons) {
    out.push({ icons: catalog.icons })
    lines.push(`Icon draws ${catalog.icons.length} names (<Icon name="…" />, from @acaprino/sigrid/primitives):`, catalog.icons.join(' '), '')
  }
  const field = (item) => `  ${item.name}${item.required ? '' : '?'}: ${item.type}${item.doc ? `\n      ${item.doc}` : ''}`
  for (const wanted of names) {
    const exact = all.filter((item) => item.name === wanted)
    if (exact.length === 0) {
      if (catalog.icons.includes(wanted)) {
        const category = catalog.iconCategories?.[wanted]
        out.push({ name: wanted, kind: 'icon', from: '@acaprino/sigrid/primitives', ...(category ? { category } : {}) })
        lines.push(`${wanted}  (icon, @acaprino/sigrid/primitives${category ? `, ${category}` : ''})`, `  <Icon name="${wanted}" />`, '')
        continue
      }
      const near = all.filter((item) => item.name.toLowerCase().includes(wanted.toLowerCase()))
      out.push({ name: wanted, found: false, near: near.map(({ name, kind, from }) => ({ name, kind, from })) })
      if (near.length === 0) {
        missing += 1
        lines.push(`${wanted}: no such name in the catalogue, and none that has the word in it. The toolkit does not have it: do not guess one.`, '')
      } else lines.push(`${wanted}: no such name. The names that have the word in them:`, ...near.map((item) => `  ${item.name}  (${item.kind}, ${item.from})`), '')
      continue
    }
    for (const item of exact) {
      out.push(item)
      const keyword = item.kind === 'type' ? 'import type' : 'import'
      lines.push(`${item.name}  (${item.kind})`, `  ${keyword} { ${item.name} } from '${item.from}'`, `  source: ${item.file}`)
      if (item.call) lines.push(`  call: ${item.name}${item.call}`)
      if (item.doc) lines.push(`  ${item.doc}`)
      if (item.passesOn) lines.push(`  It also takes the props of ${typeof item.passesOn === 'string' ? item.passesOn : 'the element or the part it draws'}.`)
      if (item.props?.length) lines.push('  props (a ? marks one that can be left out):', ...item.props.map((prop) => `  ${field(prop)}`))
      if (item.fields?.length) lines.push('  fields:', ...item.fields.map((prop) => `  ${field(prop)}`))
      if (!item.doc && (item.kind === 'name' || (item.kind === 'type' && !item.fields))) lines.push('  See the declaration for the full definition.')
      lines.push('')
    }
  }
  const text = json ? `${JSON.stringify(out, null, 2)}\n` : `${lines.join('\n')}\n`
  process.stdout.write(text)
  process.exitCode = missing > 0 ? 1 : 0
}
