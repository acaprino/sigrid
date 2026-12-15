// @vitest-environment node
// `bin/css-optimize.mjs` (`@acaprino/sigrid/vite`): what it does to a compiled stylesheet, pass by pass, and the one
// rule of the source that makes its "unused" pass safe: a `data-slot` is always written whole.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { optimizeCss, sigrid, usedIn } from '../bin/css-optimize.mjs'
import { root, walk } from './helpers'

const MIX = '@supports (color:color-mix(in lab, red, red))'

describe('optimizeCss', () => {
  test('the real colour takes the place of the flat one and the pieces of a rule are one again', () => {
    const css = `.a{color:#0008;border-top-color:red}${MIX}{.a{color:color-mix(in oklab,var(--ink) 50%,transparent)}}.a{margin:0}.b{color:#fff}${MIX}{.c{color:color-mix(in oklab,red,blue)}}`
    expect(optimizeCss(css, { selectors: false }).css).toBe('.a{border-top-color:red;color:color-mix(in oklab,var(--ink) 50%,transparent);margin:0}.b{color:#fff}.c{color:color-mix(in oklab,red,blue)}')
    // Asked to keep the flat colours, it changes nothing.
    expect(optimizeCss(css, { selectors: false, colorMix: false })).toMatchObject({ css, changed: false })
  })

  test('a list that stands alone is written behind what Chromium files it under, weighing the same', () => {
    const one = (selector: string) => optimizeCss(`${selector}{top:0}`, { colorMix: false }).css.replace('{top:0}', '')
    // `:where()` weighs nothing: one selector for each thing its arguments are filed under.
    expect(one(':where(.a,.b)')).toBe(':where(.a),:where(.b)')
    expect(one(':where([data-slot=a],[data-slot=b] > [data-slot=c])')).toBe(':where([data-slot]):where([data-slot=a],[data-slot=b] > [data-slot=c])')
    // `:is()` weighs what its heaviest argument does: the whole list stays when the arguments differ.
    expect(one(':is(.a,.b):hover')).toBe(':is(.a):hover,:is(.b):hover')
    expect(one('.x :is([data-tint=toned],[data-slot=badge][data-on],svg.mark)')).toBe(
      '.x :where([data-tint]):is([data-tint=toned],[data-slot=badge][data-on],svg.mark),.x :where([data-slot]):is([data-tint=toned],[data-slot=badge][data-on],svg.mark),.x :where(.mark):is([data-tint=toned],[data-slot=badge][data-on],svg.mark)',
    )
    // Already filed, or nothing to file it under: left as written.
    for (const kept of ['.a:is(.b,.c)', ':is(.a,:hover)', ':where(.\\32xl\\:a,.b) > *', ':is(.a,.b)::before']) expect([kept, one(kept)]).toEqual([kept, kept === ':is(.a,.b)::before' ? ':is(.a)::before,:is(.b)::before' : kept])
  })

  test('with what the app uses, the rules of other classes and other parts go', () => {
    const css = '@layer theme{[data-slot=card]{top:0}[data-slot=turntable] > b,[data-slot=card]:hover{left:0}}@layer utilities{.flex{display:flex}.grid{display:grid}@media (width>=40rem){.sm\\:grid{display:grid}}.group:hover .group-hover\\:flex{display:flex}}.grid{gap:0}[data-slot=turntable]{top:1px}'
    const used = usedIn('<div class="flex group" data-slot="card">', 'cn("group-hover:flex")')
    expect(optimizeCss(css, { used, colorMix: false, selectors: false })).toEqual({
      // Outside the utilities a class is kept (it may be another library's); a slot is Sigrid's wherever it stands.
      css: '@layer theme{[data-slot=card]{top:0}[data-slot=card]:hover{left:0}}@layer utilities{.flex{display:flex}.group:hover .group-hover\\:flex{display:flex}}.grid{gap:0}',
      changed: true,
      dropped: 3,
    })
    expect(optimizeCss(css, { used, keep: ['turntable', /^sm:/], colorMix: false, selectors: false }).dropped).toBe(1)
    expect(optimizeCss(css, { colorMix: false, selectors: false }).changed).toBe(false)
  })

  test('what does not read as a stylesheet comes back as it was', () => {
    for (const css of ['.a{top:0}}', '.a{top:0', '']) expect(optimizeCss(css, { used: () => false })).toEqual({ css, changed: false, dropped: 0 })
  })
})

test('the plugin gives the stylesheet the name of its new text and writes that name where the old one was', () => {
  const bundle: Record<string, Record<string, unknown>> = {
    'assets/index-AAAAAAAA.css': { type: 'asset', fileName: 'assets/index-AAAAAAAA.css', source: '@layer utilities{.flex{display:flex}.grid{display:grid}}' },
    'index.html': { type: 'asset', fileName: 'index.html', source: '<link rel="stylesheet" href="/assets/index-AAAAAAAA.css"><div class="flex">' },
    'assets/index-BBBBBBBB.js': { type: 'chunk', fileName: 'assets/index-BBBBBBBB.js', code: 'preload("assets/index-AAAAAAAA.css")', viteMetadata: { importedCss: new Set(['assets/index-AAAAAAAA.css']) } },
  }
  const emitted: { fileName: string; source: string }[] = []
  sigrid().generateBundle.call({ emitFile: (file: { fileName: string; source: string }) => emitted.push(file) }, {}, bundle)
  expect(emitted).toHaveLength(1)
  const name = emitted[0]!.fileName
  expect(name).toMatch(/^assets\/index-[\w-]{8}\.css$/)
  expect(name).not.toBe('assets/index-AAAAAAAA.css')
  expect(emitted[0]!.source).toBe('@layer utilities{.flex{display:flex}}')
  expect(Object.keys(bundle)).toEqual(['index.html', 'assets/index-BBBBBBBB.js'])
  expect(bundle['index.html']!.source).toContain(`href="/${name}"`)
  expect(bundle['assets/index-BBBBBBBB.js']!.code).toBe(`preload("${name}")`)
  expect([...(bundle['assets/index-BBBBBBBB.js']!.viteMetadata as { importedCss: Set<string> }).importedCss]).toEqual([name])
  // Dreamdiver stays out of an app whose source mounts a pack of its own (the starter does), or when the app says so.
  const without = { define: { __SIGRID_DEFAULT_ICONS__: 'false' } }
  expect(sigrid().config({ root: join(root, 'agents/starter') })).toEqual(without)
  expect(sigrid().config({ root: join(root, 'bin') })).toEqual({})
  expect(sigrid({ defaultIcons: true }).config({ root: join(root, 'agents/starter') })).toEqual({})
  expect(sigrid({ defaultIcons: false }).config({ root: join(root, 'bin') })).toEqual(without)
})

test('no part puts a data-slot together from pieces', () => {
  // The plugin keeps the rules of a slot whose name is in the bundle: a name built at run time would not be there.
  const composed = /data-slot=\{[^}\n]*(?:\$\{|\+)|["']data-slot["']\s*:[^,}\n]*(?:\$\{|\+)/
  const found = [join(root, 'src'), join(root, 'tauri')]
    .flatMap(walk)
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => composed.test(readFileSync(file, 'utf8')))
  expect(found).toEqual([])
})
