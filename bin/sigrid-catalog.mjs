#!/usr/bin/env node
// `sigrid-catalog`: looks a name up in the catalogue of the toolkit (agents/catalog.json, written from the source),
// so that no prop and no argument is guessed and the whole file need not be read.
//   sigrid-catalog Button            the component: the entry it is imported from, its comment, its props
//   sigrid-catalog applyKeptScheme   a function or a hook: how it is called, its comment
//   sigrid-catalog ToastItem         an object type: its fields
//   sigrid-catalog sound             no such name: every name that has the word in it, with its entry
//   sigrid-catalog --icons           the names `Icon` draws
//   sigrid-catalog --search-icons "risparmio"   find a drawing by meaning
//   sigrid-catalog --json Button     the same as JSON, for a tool
// Exit code: 0 found, 1 no such name, 2 a wrong argument.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createIconIndex, searchIcons } from './icon-search.mjs'

const USE = `sigrid-catalog NAME [NAME ...] [--json]   a component, a function or a type of @acaprino/sigrid, or a word to search
sigrid-catalog --icons                     the names Icon draws
sigrid-catalog --search-icons QUERY [--json]   find icons by meaning, in English or Italian`
const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log(USE)
  process.exit(0)
}
const flags = args.filter((arg) => arg.startsWith('-'))
const names = args.filter((arg) => !arg.startsWith('-'))
const searchingIcons = flags.includes('--search-icons')
const unknown = flags.filter((flag) => !['--json', '--icons', '--search-icons'].includes(flag))
if (unknown.length > 0 || (names.length === 0 && !flags.includes('--icons')) || (searchingIcons && flags.includes('--icons'))) {
  const error = unknown.length > 0 ? `unknown option ${unknown.join(' ')}` : 'provide a name or an icon query'
  console.error(`sigrid-catalog: ${error}\n${USE}`)
  process.exit(2)
}
const json = flags.includes('--json')
const catalog = JSON.parse(readFileSync(fileURLToPath(new URL('../agents/catalog.json', import.meta.url)), 'utf8'))
// A reader that stops early (`| head`) is not an error.
process.stdout.on('error', () => {})

if (searchingIcons) {
  const directory = new URL('../src/internal/SigridIcons/', import.meta.url)
  const svgNames = (url) => readdirSync(url).filter((file) => file.endsWith('.svg'))
  const assets = [...svgNames(directory), ...svgNames(new URL('outline/', directory)).map((file) => `outline/${file}`)]
  const query = names.join(' ').trim()
  if (!query) {
    console.error(USE)
    process.exit(2)
  }
  const matches = searchIcons(createIconIndex(catalog.icons, assets), query).map(({ name, kind, asset }) => ({
    name, kind, ...(asset ? { asset: `@acaprino/sigrid/SigridIcons/${asset}` } : {}),
  }))
  const lines = matches.map(({ name, kind, asset }) => kind === 'icon' ? `${name}  <Icon name="${name}" />` : `${name}  SVG asset (${asset})`)
  const output = matches.length > 0 ? lines.join('\n') : `No SigridIcons match for "${query}".`
  process.stdout.write(`${json ? JSON.stringify(matches, null, 2) : output}\n`)
  process.exitCode = matches.length > 0 ? 0 : 1
} else {
  lookupNames()
}

function lookupNames() {
  // Every name of every entry, with what it is.
  const all = []
  for (const entry of catalog.entries) {
    for (const file of entry.files) {
      for (const item of file.components ?? []) all.push({ kind: 'component', from: entry.import, file: file.file, ...item })
      for (const item of file.functions ?? []) all.push({ kind: 'function', from: entry.import, file: file.file, ...item })
      for (const item of file.types ?? []) all.push({ kind: 'type', from: entry.import, file: file.file, ...item })
      for (const name of file.also ?? []) all.push({ kind: 'name', from: entry.import, file: file.file, name })
    }
    for (const name of entry.fromLibraries ?? []) all.push({ kind: 'name', from: entry.import, file: 'a part of Ark UI or Base UI, handed on unchanged', name })
  }

  const out = []
  const lines = []
  let missing = 0
  if (flags.includes('--icons')) {
    out.push({ icons: catalog.icons })
    lines.push(`Icon draws ${catalog.icons.length} names (<Icon name="…" />, from @acaprino/sigrid/primitives):`, catalog.icons.join(' '), '')
  }
  const field = (item) => `  ${item.name}${item.required ? '' : '?'}: ${item.type}${item.doc ? `\n      ${item.doc}` : ''}`
  for (const wanted of names) {
    const exact = all.filter((item) => item.name === wanted)
    if (exact.length === 0) {
      if (catalog.icons.includes(wanted)) {
        out.push({ name: wanted, kind: 'icon', from: '@acaprino/sigrid/primitives' })
        lines.push(`${wanted}  (icon, @acaprino/sigrid/primitives)`, `  <Icon name="${wanted}" />`, '')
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
      lines.push(`${item.name}  (${item.kind})`, `  import { ${item.name} } from '${item.from}'`, `  source: ${item.file}`)
      if (item.call) lines.push(`  call: ${item.name}${item.call}`)
      if (item.doc) lines.push(`  ${item.doc}`)
      if (item.passesOn) lines.push(`  It also takes the props of ${typeof item.passesOn === 'string' ? item.passesOn : 'the element or the part it draws'}.`)
      if (item.props?.length) lines.push('  props (a ? marks one that can be left out):', ...item.props.map((prop) => `  ${field(prop)}`))
      if (item.fields?.length) lines.push('  fields:', ...item.fields.map((prop) => `  ${field(prop)}`))
      if (item.kind === 'name') lines.push('  A constant or a type with no entry of its own here: read it in the source file above.')
      lines.push('')
    }
  }
  const text = json ? `${JSON.stringify(out, null, 2)}\n` : `${lines.join('\n')}\n`
  process.stdout.write(text)
  process.exitCode = missing > 0 ? 1 : 0
}
