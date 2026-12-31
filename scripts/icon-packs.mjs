// Import the reviewed semantic map from integrity-pinned Iconify and npm snapshots. Run with Node and tar.
// Standalone entries keep unselected styles and corners out of the default pack and out of the app bundle. A set that
// draws an icon again for other sizes (Omakase, Fluent UI, Carbon) gives every such drawing to one glyph, as `fits`.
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

async function fetchPinned(url, integrity) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const input = Buffer.from(await res.arrayBuffer())
  if ('sha512-' + createHash('sha512').update(input).digest('base64') !== integrity) throw new Error(`Invalid integrity: ${url}`)
  return input
}

// Carbon draws some icons again for 16, 20 and 24px (`svg/16/search.svg` in `@carbon/icons`); Iconify carries only the
// 32px master. Read by name with one hyphen (`warning-filled`), as Iconify writes it.
async function carbonGlyphs({ package: pkgName, version, integrity }) {
  const input = await fetchPinned(`https://registry.npmjs.org/${pkgName}/-/${pkgName.split('/').pop()}-${version}.tgz`, integrity)
  const files = execFileSync('tar', ['-tzf', '-'], { input, maxBuffer: 40e6 }).toString().split('\n')
  const glyphs = {}
  for (const file of files) {
    const match = /^package\/svg\/(16|20|24)\/(.+)\.svg$/.exec(file)
    if (!match) continue
    const svg = execFileSync('tar', ['-xOzf', '-', file], { input, maxBuffer: 40e6 }).toString()
    // The invisible inner path only marks where a second colour could go.
    const body = svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, '').replace(/<path[^>]*opacity="0"[^>]*\/>/g, '').replace(/\s+/g, ' ')
    ;(glyphs[match[2].replaceAll('--', '-')] ??= {})[match[1]] = body
  }
  return glyphs
}

async function load(source) {
  const { key, version, integrity, package: pkgName } = source
  const url = pkgName
    ? `https://registry.npmjs.org/${pkgName}/-/${pkgName.split('/').pop()}-${version}.tgz`
    : `https://registry.npmjs.org/@iconify-json/${key}/-/${key}-${version}.tgz`
  const input = await fetchPinned(url, integrity)
  if (pkgName === '@uv-foundry/icons-core') {
    const indexJs = execFileSync('tar', ['-xOzf', '-', 'package/index.js'], { input, maxBuffer: 40e6 }).toString()
    const icons = {}
    for (const line of indexJs.split('\n')) {
      const match = line.match(/^export const \w+ = (\{.+\});$/)
      if (match) {
        const parsed = JSON.parse(match[1])
        icons[parsed.n] = parsed
      }
    }
    return { kind: 'omakase', prefix: key, icons }
  }
  const data = JSON.parse(execFileSync('tar', ['-xOzf', '-', 'package/icons.json'], { input, maxBuffer: 40e6 }))
  if (source.glyphs) data.glyphs = await carbonGlyphs(source.glyphs)
  return data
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

// The sizes a set drew an icon for beside the one the map names (`home-24-regular` → `home-16-regular`): Fluent draws
// its system icons again for 10, 12, 16, 20, 28, 32 and 48px, each on that size's own grid.
function sized(data, key) {
  const glyphs = data.glyphs?.[key]
  if (glyphs) {
    // The 32px master halves exactly onto 16px, so it stays under a drawing made for 20px and takes over again above
    // the last small drawing.
    const natives = Object.keys(glyphs).map(Number).sort((a, b) => a - b)
    const next = [20, 24, 32][[16, 20, 24].indexOf(natives.at(-1))]
    return [...(natives[0] > 16 ? [{ size: 16 }] : []), ...natives.map(size => ({ size, body: glyphs[size], grid: size })), { size: next }]
  }
  const match = /^(.+)-(\d+)-(regular|filled)$/.exec(key)
  if (!match) return []
  const [, stem, own, style] = match
  const found = []
  for (const size of [10, 12, 16, 20, 24, 28, 32, 48]) {
    if (size === +own) found.push({ size })
    else if (data.icons[`${stem}-${size}-${style}`]) found.push({ size, key: `${stem}-${size}-${style}` })
  }
  return found.length > 1 ? found : []
}

// A path that carries only its outline is written as the outline alone.
const compact = list => list.map(node => (node[0] === 'path' && Object.keys(node[1]).length === 1 && node[1].d ? ['path', node[1].d] : node))

function sizedFits(data, key, tidy = compact) {
  return sized(data, key).map(fit => {
    if (fit.body) {
      const seen = new Set()
      const nodes = tidy(shapes(fit.body)).filter(node => !seen.has(JSON.stringify(node)) && seen.add(JSON.stringify(node)))
      return { size: fit.size, nodes, viewBox: `0 0 ${fit.grid} ${fit.grid}` }
    }
    if (!fit.key) return { size: fit.size }
    const other = data.icons[fit.key]
    const grid = other.width ?? data.width ?? 16
    if (other.rotate || other.hFlip || other.vFlip || (other.height ?? data.height ?? grid) !== grid) throw new Error(`Invalid icon ${data.prefix}:${fit.key}`)
    return { size: fit.size, nodes: tidy(shapes(other.body)), viewBox: `0 0 ${grid} ${grid}` }
  })
}

function drawing(data, key, name, sharp, emphasis, sizes = false) {
  const icon = data.icons[key]
  if (!icon || icon.rotate || icon.hFlip || icon.vFlip) throw new Error(`Invalid icon ${data.prefix}:${key}`)
  const size = icon.width ?? data.width ?? 16
  const height = icon.height ?? data.height ?? size
  const nodes = shapes(icon.body)
  const stroke = nodes.some(([, a]) => a.stroke === 'currentColor' && a.fill !== 'currentColor')
  const weight = nodes.find(([, a]) => a.strokeWidth)?.[1].strokeWidth
  if (stroke && size !== 24) throw new Error(`Unexpected stroke grid: ${key}`)
  const tidy = list => {
    for (const node of list) {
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
    return list
  }
  tidy(nodes)
  const args = [JSON.stringify(name), JSON.stringify(nodes)]
  if (stroke) {
    const opts = { ...(sharp && { sharp }), ...(weight && +weight !== 2 && { stroke: +weight }), ...(emphasis && { weight: 'emphasis' }) }
    if (Object.keys(opts).length) args.push(JSON.stringify(opts))
  } else {
    const fits = !sizes || emphasis ? [] : sizedFits(data, key, tidy)
    if (size !== 24 || height !== 24 || emphasis || fits.length) args.push(`'0 0 ${size} ${height}'`)
    if (emphasis || fits.length) args.push(emphasis ? "'emphasis'" : "'standard'")
    if (fits.length) args.push(JSON.stringify(fits))
  }
  return (stroke ? 'svgGlyph' : 'fillGlyph') + '(' + args.join(', ') + ')'
}

// The stroke the author of Omakase fitted to each size (`OPTICAL` in its `render.js`): a drawing snapped to the 16px
// grid is meant for 2.25, never for another weight.
const OMAKASE_OPTICAL = { 16: 2.25, 20: 1.8, 24: 1.5, 48: 1.25 }

// `grid` '' or '24' gives the glyph that takes the drawing and stroke of the size it is drawn at; '16' and '20' give
// that one drawing, with its stroke, at every size.
function omakaseDrawing(data, key, name, corner, style, grid, emphasis) {
  const icon = data.icons[key]
  if (!icon) throw new Error(`Missing omakase icon: ${key}`)
  const isSharp = corner === 'sharp'
  const solids = isSharp ? icon.s.s : icon.r.s
  const geo = isSharp && icon.s.e ? icon.s : icon.r
  if (style === 'filled' || style === 'bold') {
    if (style === 'filled' && !geo.e.some(([role]) => role === 0)) return null
    const solid = weight => {
      const [d, eo] = solids[weight]
      return [eo ? ['path', { d, fillRule: 'evenodd' }] : ['path', d]]
    }
    const heavy = style === 'bold' || emphasis
    const args = [JSON.stringify(name), JSON.stringify(solid(heavy ? '2' : '1.5'))]
    if (emphasis) args.push("'0 0 24 24'", "'emphasis'")
    // Upstream fills a 16px icon from the heavier contour, as its 2.25 stroke asks.
    else if (!heavy && solids['2'][0] !== solids['1.5'][0]) args.push("'0 0 24 24'", "'standard'", JSON.stringify([{ size: 16, nodes: solid('2') }, { size: 20 }]))
    return `fillGlyph(${args.join(', ')})`
  }
  const draw = snapped => {
    const dOf = index => (snapped ? snapped[index] : geo.e[index][1])
    const nodes = []
    const slash = []
    if (style === 'duotone') {
      geo.e.forEach(([role], index) => {
        if (role === 0) {
          nodes.push(['path', { d: dOf(index), fill: 'currentColor', fillOpacity: '.3', stroke: 'none' }])
        }
      })
    }
    for (let index = 0; index < geo.e.length; index += 1) {
      const [role, , sec] = geo.e[index]
      const d = dOf(index)
      if (role === 3) {
        slash.push(d)
        continue
      }
      const dim = style === 'two-tone' && sec ? '.6' : undefined
      const attrs = { d }
      if (role === 2) {
        attrs.fill = 'currentColor'
        if (dim) attrs.fillOpacity = dim
      }
      if (dim) attrs.strokeOpacity = dim
      // Preserve zero-length dot ticks (e.g. `v.05` in `alert-octagon` and `server`) if a caller sets `cap="butt"`.
      if (/(?:^|[^a-zA-Z])[hv]-?0?\.0+\d(?!\d)/.test(d)) {
        attrs.strokeLinecap = isSharp ? 'square' : 'round'
      }
      nodes.push(Object.keys(attrs).length === 1 ? ['path', d] : ['path', attrs])
    }
    return { nodes, slash }
  }
  const single = grid === '16' || grid === '20'
  const own = draw(single ? geo.h?.[grid] : undefined)
  // The emphasised check keeps its own heavier stroke at every size.
  const fit = size => {
    const entry = { size, ...(!emphasis && { stroke: OMAKASE_OPTICAL[size] }) }
    const snapped = geo.h?.[size]
    if (!snapped) return entry
    const { nodes, slash } = draw(snapped)
    return { ...entry, nodes, ...(slash.length > 0 && { slash }) }
  }
  const opts = {
    ...(isSharp && { sharp: 'square' }),
    stroke: single ? OMAKASE_OPTICAL[grid] : 1.5,
    ...(emphasis && { weight: 'emphasis' }),
    ...(own.slash.length > 0 && { slash: own.slash }),
    ...(single ? !emphasis && { fitted: true } : { fits: [fit(16), fit(20), fit(24), fit(48)] }),
  }
  return `svgGlyph(${JSON.stringify(name)}, ${JSON.stringify(own.nodes)}, ${JSON.stringify(opts)})`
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

function drawings(id, data, corner, style, grid = '') {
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
    if (data.kind === 'omakase') {
      const variantTag = [corner, grid && grid !== '24' ? grid : '', style].filter(Boolean).join('-')
      const rendered = omakaseDrawing(data, base, `${dir}.${base}-${variantTag}`, corner, style, grid, emphasis)
      if (!rendered) continue
      const symbol = 'I' + base.replaceAll('-', '_') + (emphasis ? '_emphasis' : '')
      if (!defs.has(symbol)) {
        defs.set(symbol, rendered)
      }
      const field = semantic.replace(/^@/, '')
      const target = semantic.startsWith('@') ? chrome : icons
      target.push(`  ${field.includes('-') ? JSON.stringify(field) : field}: ${symbol},`)
      continue
    }
    const name = emphasis && id === 'phosphor' ? 'check-bold' : upstream(id, base, corner, style)
    if (filled && (!data.icons[name] || name === base)) continue
    const symbol = 'I' + name.replaceAll('-', '_') + (emphasis ? '_emphasis' : '')
    if (!defs.has(symbol)) {
      const sharp = corner === 'sharp' || id === 'tdesign'
      defs.set(symbol, drawing(data, name, dir + '.' + name, sharp, emphasis, id === 'fluent' || id === 'carbon'))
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
  const { dir, key, version, package: pkgName } = packages[id]
  const { symbol, label, variants, corners, grids = [] } = packs[id]
  const folder = `internal/${dir}Icons`
  const origin = pkgName ?? `@iconify-json/${key}`
  const save = (path, code) => {
    const url = new URL('../src/' + path, import.meta.url)
    mkdirSync(new URL('.', url), { recursive: true })
    writeFileSync(url, `// ${label} via ${origin} ${version}. Generated by scripts/icon-packs.mjs. See THIRD_PARTY.md.\n${code}\n`)
  }
  if (data.glyphs) {
    // The pack's own file is kept by hand (see `primary` below): it reads its small drawings from here, by the name
    // of each glyph it draws.
    const { glyphs } = packages[id]
    const index = readFileSync(new URL(`../src/${folder}/index.tsx`, import.meta.url), 'utf8')
    const pascal = name => dir + name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')
    const rows = Object.keys(data.glyphs).filter(name => index.includes(`fillGlyph('${pascal(name)}',`)).sort()
      .map(name => `  ${pascal(name)}: ${JSON.stringify(sizedFits(data, name))},`)
    const url = new URL(`../src/${folder}/sizes.ts`, import.meta.url)
    writeFileSync(url, `// ${label}'s own drawings for 16, 20 and 24px, from svg/16, svg/20 and svg/24 of ${glyphs.package} ${glyphs.version}. Generated by scripts/icon-packs.mjs. See THIRD_PARTY.md.
import type { GlyphFit } from '../glyph'

export const sizes = {
${rows.join('\n')}
} satisfies Record<string, readonly GlyphFit[]>
`)
  }
  for (const corner of corners.length ? corners : ['']) {
    const cornerPrefix = corner === corners[0] || !corner ? '' : corner + '-'
    const state = `${cornerPrefix}filled`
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
    const basePath = cornerPrefix ? `./${id}-${cornerPrefix}${variants[0]}` : `../icons-${id}`
    save(`icon-variants/${id}-${state}.ts`, `import { ${symbol} as base } from '${basePath}'
import { filledChrome } from '../${folder}/${state}'
import type { IconPack } from '../internal/icon-pack'

export const ${symbol}: IconPack = {
  ...base, icons: { ...base.icons, ...base.filled }, chrome: { ...base.chrome, ...filledChrome },
}`)
    const gridList = grids.length ? grids : ['']
    for (const style of variants) {
      if (style === 'filled') continue
      const styleUsesGrid = grids.length > 0 && style !== 'bold'
      for (const grid of styleUsesGrid ? gridList : ['']) {
        const gridPrefix = !grid || grid === grids[0] ? '' : grid + '-'
        const prefix = cornerPrefix + gridPrefix
        const primary = !prefix && style === variants[0]
        if (primary && ['phosphor', 'tabler', 'remix', 'carbon'].includes(id)) continue
        const draw = drawings(id, data, corner, style, grid)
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
}

for (const [id, source] of Object.entries(packages)) {
  if (!process.argv[2] || id === process.argv[2]) generate(id, await load(source))
}
