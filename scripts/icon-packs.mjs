// Import the reviewed semantic map from integrity-pinned Iconify snapshots. Run with Node and tar.
// Standalone entries keep unselected styles out of the default pack and out of the app bundle.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const { sources, ...mapping } = read('./icon-map.json')
const packages = read('./icon-sources.json')
const packs = read('../showcase/icon-packs.json')
const { document } = new JSDOM('').window
const container = document.createElement('template')

async function load({ key, version, integrity }) {
  const url = `https://registry.npmjs.org/@iconify-json/${key}/-/${key}-${version}.tgz`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const input = Buffer.from(await res.arrayBuffer())
  if ('sha512-' + createHash('sha512').update(input).digest('base64') !== integrity) throw new Error(`Invalid integrity: ${key}`)
  return JSON.parse(execFileSync('tar', ['-xOzf', '-', 'package/icons.json'], { input, maxBuffer: 40e6 }))
}

// Flatten groups and local <use> references before shipping. No SVG markup, IDs or URLs reach React.
function shapes(body) {
  container.innerHTML = '<svg>' + body + '</svg>'
  const svg = container.content.firstElementChild
  const nodes = []
  function add(el, inherited) {
    if (el.localName === 'defs') return
    const attrs = { ...inherited }
    for (const { name, value } of el.attributes) {
      if (['id', 'class', 'href'].includes(name)) continue
      if (!/^(?:d|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-miterlimit|fill-rule|clip-rule|opacity|fill-opacity|stroke-opacity|transform|cx|cy|r|rx|ry|x|y|width|height|points|x1|x2|y1|y2)$/.test(name) || /url\(/.test(value)) throw new Error(name + '=' + value)
      attrs[name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value
    }
    if (el.localName === 'use') return add(svg.querySelector(el.getAttribute('href')), attrs)
    if (el.localName === 'g') {
      for (const child of el.children) add(child, attrs)
      return
    }
    if (!['path', 'circle', 'rect', 'ellipse', 'line', 'polygon', 'polyline'].includes(el.localName)) throw new Error(el.localName)
    if (attrs.fill === 'none' && !attrs.stroke) return
    nodes.push([el.localName, attrs])
  }
  for (const el of svg.children) add(el, {})
  if (!nodes.length) throw new Error(body)
  return nodes
}

function drawing(data, key, name, sharp, emphasis) {
  const icon = data.icons[key]
  if (!icon || icon.rotate || icon.hFlip || icon.vFlip) throw new Error(`Invalid icon ${data.prefix}:${key}`)
  const size = icon.width ?? data.width ?? 16
  const height = icon.height ?? data.height ?? size
  const nodes = shapes(icon.body)
  const stroke = nodes.some(([, a]) => a.stroke === 'currentColor' && a.fill !== 'currentColor')
  const weight = nodes.find(([, a]) => a.strokeWidth)?.[1].strokeWidth
  if (stroke && size !== 24) throw new Error(`Unexpected stroke grid: ${key}`)
  for (const node of nodes) {
    const attrs = node[1]
    if (stroke && attrs.stroke === 'currentColor') {
      delete attrs.stroke
      delete attrs.strokeWidth
      // A butt cap makes upstream dot segments (e.g. h.01) disappear at control sizes.
      if (sharp && /[hv]-?0?\.0+1(?!\d)/.test(attrs.d)) attrs.strokeLinecap = 'square'
      else delete attrs.strokeLinecap
      delete attrs.strokeLinejoin
      if (attrs.fill === 'none') delete attrs.fill
    } else if (stroke) attrs.stroke = 'none'
    else if (attrs.fill === 'currentColor') delete attrs.fill
    if (node[0] === 'path' && Object.keys(attrs).length === 1 && attrs.d) node[1] = attrs.d
  }
  const args = [JSON.stringify(name), JSON.stringify(nodes)]
  if (stroke) {
    const opts = { ...(sharp && { sharp }), ...(weight && +weight !== 2 && { stroke: +weight }), ...(emphasis && { weight: 'emphasis' }) }
    if (Object.keys(opts).length) args.push(JSON.stringify(opts))
  } else {
    if (size !== 24 || height !== 24 || emphasis) args.push(`'0 0 ${size} ${height}'`)
    if (emphasis) args.push("'emphasis'")
  }
  return (stroke ? 'svgGlyph' : 'fillGlyph') + '(' + args.join(', ') + ')'
}

function upstream(id, name, corner, style) {
  const filled = style === 'filled'
  if (id === 'coolicons') return name.slice(0, -6) + (filled ? '-fill' : style === 'line' ? '' : '-' + style) + (corner === 'regular' ? '' : '-' + corner)
  if (id === 'keyline') return name.slice(0, -6) + (corner === 'round' ? '' : '-sharp') + (filled ? '-fill' : style === 'stroke' ? '' : '-' + style)
  if (id === 'iconaut') return name + (filled ? '-solid' : style === 'two-tone' ? '-duo' : style === 'duotone' ? '-duotone' : '')
  if (id === 'phosphor') return name + (filled ? '-fill' : '-' + style)
  if (!filled) return name
  if (id === 'fluent') return name.replace(/-regular$/, '-filled')
  if (id === 'mingcute' || id === 'remix') return name.replace(/-line$/, '-fill')
  // In Carbon, checkmark-filled is a tick inside a disc, not a stand-alone check.
  if (id === 'carbon' && name === 'checkmark') return name
  if (id === 'carbon' && name === 'checkmark-outline') return 'checkmark-filled'
  if (id === 'carbon' && name.endsWith('-outline')) return name.slice(0, -8)
  return name + '-filled'
}

function drawings(id, data, corner, style) {
  const { dir, key } = packages[id]
  const column = sources.indexOf(key)
  const filled = style === 'filled'
  const defs = new Map()
  const icons = [], chrome = []
  for (const [semantic, row] of Object.entries(mapping)) {
    const base = row[column]
    if (!data.icons[base]) throw new Error(`Missing ${id}:${semantic} → ${base}`)
    const emphasis = semantic === '@emphasizedCheck'
    if (filled && emphasis) continue
    const name = emphasis && id === 'phosphor' ? 'check-bold' : upstream(id, base, corner, style)
    if (filled && (!data.icons[name] || name === base)) continue
    const symbol = 'I' + name.replaceAll('-', '_') + (emphasis ? '_emphasis' : '')
    if (!defs.has(symbol)) {
      const sharp = corner === 'sharp' || id === 'tdesign'
      defs.set(symbol, drawing(data, name, dir + '.' + name, sharp, emphasis))
    }
    const field = semantic.replace(/^@/, '')
    const target = semantic.startsWith('@') ? chrome : icons
    target.push(`  ${field.includes('-') ? JSON.stringify(field) : field}: ${symbol},`)
  }
  const lines = [...defs].map(([key, value]) => `const ${key} = ${value}`).join('\n')
  const helpers = ['fillGlyph', 'svgGlyph'].filter(name => lines.includes(name + '('))
  return { lines, helpers, icons: icons.join('\n'), chrome: chrome.join('\n') }
}

function generate(id, data) {
  const { dir, key, version } = packages[id]
  const { symbol, label, variants, corners } = packs[id]
  const folder = `internal/${dir}Icons`
  const save = (path, code) => {
    const url = new URL('../src/' + path, import.meta.url)
    mkdirSync(new URL('.', url), { recursive: true })
    writeFileSync(url, `// ${label} via @iconify-json/${key} ${version}. Generated by scripts/icon-packs.mjs. See THIRD_PARTY.md.\n${code}\n`)
  }
  for (const corner of corners.length ? corners : ['']) {
    const prefix = corner === corners[0] || !corner ? '' : corner + '-'
    const state = `${prefix}filled`
    const fill = drawings(id, data, corner, 'filled')
    save(`${folder}/${state}.ts`, `import { ${fill.helpers.join(', ')} } from '../glyph'
import type { IconPack } from '../icon-pack'

${fill.lines}

export const filled: NonNullable<IconPack['filled']> = {
${fill.icons}
}

export const filledChrome: Partial<IconPack['chrome']> = {
${fill.chrome}
}`)
    const basePath = prefix ? `./${id}-${prefix}${variants[0]}` : `../icons-${id}`
    save(`icon-variants/${id}-${state}.ts`, `import { ${symbol} as base } from '${basePath}'
import { filledChrome } from '../${folder}/${state}'
import type { IconPack } from '../internal/icon-pack'

export const ${symbol}: IconPack = {
  ...base, icons: { ...base.icons, ...base.filled }, chrome: { ...base.chrome, ...filledChrome },
}`)
    for (const style of variants) {
      if (style === 'filled') continue
      const primary = !prefix && style === variants[0]
      if (primary && ['phosphor', 'tabler', 'remix', 'carbon'].includes(id)) continue
      const draw = drawings(id, data, corner, style)
      const path = primary ? `${folder}/index.tsx` : `icon-variants/${id}-${prefix}${style}.ts`
      const internal = primary ? '..' : '../internal'
      const fillPath = primary ? './' : `../${folder}/`
      save(path, `import { ${draw.helpers.join(', ')} } from '${internal}/glyph'
import type { IconPack } from '${internal}/icon-pack'
import { filled } from '${fillPath}${state}'

${draw.lines}

const icons: IconPack['icons'] = {
${draw.icons}
}

const chrome: IconPack['chrome'] = {
${draw.chrome}
}

export const ${symbol}: IconPack = { id: '${id}', label: '${label}', icons, chrome, filled }`)
    }
  }
}

for (const [id, source] of Object.entries(packages)) {
  if (!process.argv[2] || id === process.argv[2]) generate(id, await load(source))
}
