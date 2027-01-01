// Multi-icon pack & theme-area contract: Dreamdiver is the built-in default. Fourteen upstream sets
// are optional packs selected at the app root via `IconProvider`. Every pack maps all semantic `IconName`s and
// 18 internal chrome glyphs, preserves `data-glyph` touch/stroke markers and `Button` optical padding (`isGlyph`),
// exposes its native styles, corners, the drawings made for each size and live `IconProvider` rendering parameters (`strokeWidth`, `cap`,
// `join`, `secondaryOpacity`, `secondaryTone`), and shares the 11-area theme taxonomy and bilingual semantic search.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { createIconIndex, searchIcons } from '../bin/icon-search.mjs'
import {
  CHROME_GLYPH_NAMES, DREAMDIVER_ICONS, IconProvider, applyIconSettings, kindIcon,
  readIconSettings, useIconPack, useIconSettings, type IconPack,
} from '../src/index'
import { DREAMDIVER_ICONS as DREAMDIVER_SUBPATH } from '../src/icons-dreamdiver'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { CARBON_ICONS } from '../src/icons-carbon'
import { TABLER_ICONS } from '../src/icons-tabler'
import { COOLICONS } from '../src/icons-coolicons'
import { KEYLINE_ICONS } from '../src/icons-keyline'
import { TDESIGN_ICONS } from '../src/icons-tdesign'
import { SIEMENS_IX_ICONS } from '../src/icons-siemens-ix'
import { ICONAUT_ICONS } from '../src/icons-iconaut'
import { FLUENT_ICONS } from '../src/icons-fluent'
import { MINGCUTE_ICONS } from '../src/icons-mingcute'
import { OMAKASE_ICONS } from '../src/icons-omakase'
import { isGlyph } from '../src/internal/glyph'
import {
  Button, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES, Icon, ProgressRing, Select,
  iconsInCategory, isIconCategory,
} from '../src/primitives'
import { SearchField } from '../src/components'
import { ICON_PACK_IMPORTS, iconVariant, isIconPackId } from '../showcase/icon-pack-imports'
import { loadIcons } from '../showcase/preview-icons'
import { root, settle, walk } from './helpers'

const ALL_PACKS: readonly { pack: IconPack; glyphAttr: string; sharp?: boolean; capAttr?: string }[] = [
  { pack: DREAMDIVER_ICONS, glyphAttr: 'data-glyph=""', capAttr: 'data-glyph-cap="butt"' },
  { pack: COOLICONS, glyphAttr: 'data-glyph=""', sharp: true },
  { pack: KEYLINE_ICONS, glyphAttr: 'data-glyph=""', sharp: true },
  { pack: TDESIGN_ICONS, glyphAttr: 'data-glyph=""', sharp: true },
  { pack: SIEMENS_IX_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: ICONAUT_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: FLUENT_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: MINGCUTE_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: LUCIDE_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: TABLER_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: HUGEICONS, glyphAttr: 'data-glyph=""' },
  { pack: PHOSPHOR_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: REMIX_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: CARBON_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: OMAKASE_ICONS, glyphAttr: 'data-glyph=""' },
]

function PackBadge() {
  const pack = useIconPack()
  const settings = useIconSettings()
  return <output>{pack.id}{settings.strokeWidth ? `@${settings.strokeWidth}` : ''}</output>
}

function FileKindSample() {
  const Glyph = kindIcon('file')
  return <Glyph aria-label="file kind" />
}

describe('icon packs, IconProvider and theme-area semantic search', () => {
  test('all official packs map every semantic icon and chrome glyph, switch Icon and preserve Button optical padding', async () => {
    expect(ALL_PACKS).toHaveLength(15)
    expect(DREAMDIVER_SUBPATH).toBe(DREAMDIVER_ICONS)
    for (const { pack } of ALL_PACKS) {
      expect(Object.keys(pack.icons).sort()).toEqual([...ICON_NAMES].sort())
      expect(Object.keys(pack.chrome).sort()).toEqual([...CHROME_GLYPH_NAMES].sort())
      for (const name of ICON_NAMES) expect(isGlyph(pack.icons[name]), `${pack.id}.${name}`).toBe(true)
      for (const key of CHROME_GLYPH_NAMES) expect(isGlyph(pack.chrome[key]), `${pack.id}.chrome.${key}`).toBe(true)
    }
    for (const { pack } of ALL_PACKS) {
      if (!isIconPackId(pack.id)) throw new Error('Unlisted pack ' + pack.id)
      const { variants, corners, grids = [] } = ICON_PACK_IMPORTS[pack.id]
      for (const corner of corners.length ? corners : ['']) {
        for (const style of variants) {
          const gridList = grids.length && style !== 'filled' && style !== 'bold' ? grids : ['']
          for (const grid of gridList) {
            const variant = iconVariant(pack.id, style, corner, grid)
            const chosen = await loadIcons(pack.id, variant)
            expect(chosen?.id, `${pack.id}-${variant}`).toBe(pack.id)
            expect(Object.keys(chosen!.icons).sort()).toEqual([...ICON_NAMES].sort())
            expect(Object.keys(chosen!.chrome).sort()).toEqual([...CHROME_GLYPH_NAMES].sort())
            expect(chosen!.icons.all).not.toBe(chosen!.icons.bulletList)
            if (style === 'filled') {
              expect(Object.keys(chosen!.filled!).length).toBeGreaterThan(0)
              for (const name of ICON_NAMES) {
                if (chosen!.filled![name]) expect(chosen!.icons[name]).toBe(chosen!.filled![name])
              }
            }
          }
        }
      }
    }
    const carbonFilled = await loadIcons('carbon', 'filled')
    expect(carbonFilled!.icons.check).toBe(CARBON_ICONS.icons.check)
    expect(carbonFilled!.icons.checkCircle).not.toBe(carbonFilled!.icons.check)
    // Axiom (no cross-pack fallback): every pack supplies its own native glyphs for all semantic icons and chrome —
    // never sharing or falling back to DREAMDIVER_ICONS or any other pack.
    for (let i = 0; i < ALL_PACKS.length; i++) {
      for (let j = i + 1; j < ALL_PACKS.length; j++) {
        const a = ALL_PACKS[i]!.pack
        const b = ALL_PACKS[j]!.pack
        for (const name of ICON_NAMES) {
          expect(a.icons[name], `${a.id}.${name} must not share glyph with ${b.id}`).not.toBe(b.icons[name])
        }
        for (const key of CHROME_GLYPH_NAMES) {
          expect(a.chrome[key], `${a.id}.chrome.${key} must not share glyph with ${b.id}`).not.toBe(b.chrome[key])
        }
      }
    }

    const { rerender } = render(
      <>
        <PackBadge />
        <Button>
          <Icon name="settings" />
          Settings
        </Button>
        <Button>
          <Icon name="not-a-real-icon" />
          Fallback
        </Button>
      </>,
    )

    expect(screen.getByRole('status').textContent).toBe('dreamdiver')
    const defaultBtn = screen.getByRole('button', { name: 'Settings' })
    expect(defaultBtn.getAttribute('data-icon-side')).toBe('start')
    expect(defaultBtn.innerHTML, 'dreamdiver default cap').toContain('data-glyph-cap="butt"')
    expect(defaultBtn.innerHTML, 'dreamdiver solid dot').toContain('stroke="none"')
    expect(screen.getByRole('button', { name: 'Fallback' }).innerHTML).toContain('data-icon-empty=""')

    const rendered = new Set<string>([defaultBtn.innerHTML])
    for (const { pack, glyphAttr, sharp, capAttr } of ALL_PACKS.slice(1)) {
      rerender(
        <IconProvider pack={pack}>
          <PackBadge />
          <Button>
            <Icon name="settings" />
            Settings
          </Button>
          <Button>
            <Icon name="candlestick" />
            Candlestick
          </Button>
        </IconProvider>,
      )
      expect(screen.getByRole('status').textContent).toBe(pack.id)
      const btn = screen.getByRole('button', { name: 'Settings' })
      expect(btn.getAttribute('data-icon-side')).toBe('start')
      expect(btn.innerHTML, pack.id).toContain(glyphAttr)
      if (sharp) expect(btn.innerHTML, pack.id).toContain('data-glyph-sharp=""')
      if (capAttr) expect(btn.innerHTML, pack.id).toContain(capAttr)
      const candleBtn = screen.getByRole('button', { name: 'Candlestick' })
      expect(candleBtn.innerHTML, `${pack.id}.candlestick`).toContain(glyphAttr)
      expect(candleBtn.innerHTML, `${pack.id}.candlestick must not leak Dreamdiver cap`).not.toContain('data-glyph-cap="butt"')
      rendered.add(btn.innerHTML)
    }
    // Every official pack renders its own distinct drawing for `settings`.
    expect(rendered.size).toBe(ALL_PACKS.length)
  }, 20_000)

  test('internal toolkit controls (Select, SearchField, ProgressRing, kindIcon) follow stroke and fill packs', () => {
    const view = (
      <>
        <Select aria-label="View" options={[{ value: 'a', label: 'Alpha' }]} value="a" onValueChange={() => {}} />
        <SearchField aria-label="Filter items" value="" onValueChange={() => {}} />
        <ProgressRing aria-label="Upload" value={100} />
        <FileKindSample />
      </>
    )

    const { rerender } = render(view)
    const defaultSelect = screen.getByRole('combobox', { name: 'View' }).innerHTML
    const defaultSearch = screen.getByRole('searchbox', { name: 'Filter items' }).parentElement!.innerHTML
    const defaultRing = screen.getByRole('progressbar', { name: 'Upload' }).innerHTML
    const defaultKind = screen.getByLabelText('file kind').innerHTML

    for (const { pack, glyphAttr } of ALL_PACKS.slice(1)) {
      rerender(<IconProvider pack={pack}>{view}</IconProvider>)
      expect(screen.getByRole('searchbox', { name: 'Filter items' }).parentElement!.innerHTML, pack.id).not.toBe(defaultSearch)
      expect(screen.getByRole('progressbar', { name: 'Upload' }).innerHTML, pack.id).not.toBe(defaultRing)
      expect(screen.getByLabelText('file kind').innerHTML, pack.id).not.toBe(defaultKind)
      expect(screen.getByRole('combobox', { name: 'View' }).innerHTML, pack.id).toContain(glyphAttr)
      expect(screen.getByRole('progressbar', { name: 'Upload' }).innerHTML, pack.id).toContain(glyphAttr)
    }

    // Confirm Select's trigger chevron also reads from context even when two packs share the same chevron geometry.
    rerender(
      <IconProvider pack={{ ...LUCIDE_ICONS, chrome: { ...LUCIDE_ICONS.chrome, chevronDown: LUCIDE_ICONS.chrome.chevronUp } }}>
        {view}
      </IconProvider>,
    )
    expect(screen.getByRole('combobox', { name: 'View' }).innerHTML).not.toBe(defaultSelect)
  })

  test('portaled Select options inherit IconProvider and keep selection behavior', async () => {
    let selected = 'a'
    render(
      <IconProvider pack={LUCIDE_ICONS}>
        <Select
          aria-label="Choose pack item"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
          value={selected}
          onValueChange={(next) => {
            selected = next
          }}
        />
      </IconProvider>,
    )

    fireEvent.click(screen.getByRole('combobox', { name: 'Choose pack item' }))
    await settle()

    const alphaOption = screen.getByRole('option', { name: 'Alpha' })
    expect(alphaOption.innerHTML).toContain('data-icon="check"')
    expect(alphaOption.innerHTML).toContain('M20 6 9 17l-5-5')

    fireEvent.click(screen.getByRole('option', { name: 'Beta' }))
    await settle()
    expect(selected).toBe('b')
  })

  test('theme areas partition all semantic icons and power bilingual semantic search and sigrid-catalog', () => {
    const groupedCount = ICON_CATEGORIES.reduce((sum, area) => sum + iconsInCategory(area).length, 0)
    expect(groupedCount).toBe(ICON_NAMES.length)
    expect(isIconCategory('finance')).toBe(true)
    expect(isIconCategory('unknown-area')).toBe(false)

    const index = createIconIndex(ICON_NAMES, [], ICON_CATEGORY_OF, ICON_CATEGORY_META)
    const financeByArea = searchIcons(index, '', { kind: 'icon', category: 'finance' })
    expect(financeByArea.map((entry) => entry.name)).toEqual(expect.arrayContaining(['wallet', 'receipt', 'piggyBank', 'bank']))
    const devByItalianTerm = searchIcons(index, 'sviluppo', { kind: 'icon' })
    expect(devByItalianTerm.map((entry) => entry.name)).toEqual(expect.arrayContaining(['code', 'branch', 'terminal', 'bug']))
    const filteredArrow = searchIcons(index, 'freccia', { kind: 'icon', category: 'navigation' })
    expect(filteredArrow.every((entry) => entry.category === 'navigation')).toBe(true)
    expect(filteredArrow.map((entry) => entry.name)).toEqual(expect.arrayContaining(['moveLeft', 'moveRight', 'moveUp', 'moveDown']))

    const runCatalog = (args: string[]) => spawnSync(process.execPath, [`${root}bin/sigrid-catalog.mjs`, ...args], { encoding: 'utf8' })
    const packsRes = runCatalog(['--packs', '--json'])
    expect(packsRes.status, packsRes.stderr).toBe(0)
    expect(JSON.parse(packsRes.stdout).map((p: { id: string }) => p.id)).toEqual([
      'dreamdiver', 'lucide', 'tabler', 'phosphor', 'hugeicons', 'remix', 'carbon',
      'coolicons', 'keyline', 'tdesign', 'siemens-ix', 'iconaut', 'fluent', 'mingcute', 'omakase',
    ])

    const catsRes = runCatalog(['--categories', '--json'])
    expect(catsRes.status, catsRes.stderr).toBe(0)
    const cats = JSON.parse(catsRes.stdout) as { id: string; count: number }[]
    expect(cats.map((c) => c.id)).toEqual([...ICON_CATEGORIES])
    expect(cats.reduce((sum, c) => sum + c.count, 0)).toBe(ICON_NAMES.length)

    const areaSearch = runCatalog(['--search-icons', '--category', 'finance', '--json'])
    expect(areaSearch.status, areaSearch.stderr).toBe(0)
    expect(JSON.parse(areaSearch.stdout).some((entry: { name: string; category?: string }) => entry.name === 'piggyBank' && entry.category === 'finance')).toBe(true)
    const timeArea = searchIcons(index, '', { kind: 'icon', category: 'time' })
    expect(timeArea.map((entry) => entry.name)).toEqual(expect.arrayContaining(['calendarDays', 'sunrise', 'calendarRange', 'alarm', 'snooze', 'timer']))
    expect(searchIcons(index, 'nota adesiva', { kind: 'icon' })[0]?.name).toBe('stickyNote')
    expect(searchIcons(index, 'progetto', { kind: 'icon' })[0]?.name).toBe('clipboardList')
    expect(searchIcons(index, 'gatto', { kind: 'icon' })[0]?.name).toBe('cat')
    expect(searchIcons(index, 'chitarra', { kind: 'icon' })[0]?.name).toBe('guitar')
    expect(searchIcons(index, 'divano', { kind: 'icon' })[0]?.name).toBe('sofa')
    expect(searchIcons(index, 'colazione salata', { kind: 'icon' })[0]?.name).toBe('egg')
    expect(searchIcons(index, 'non binario', { kind: 'icon' })[0]?.name).toBe('nonbinary')
    expect(searchIcons(index, 'codice a barre', { kind: 'icon' })[0]?.name).toBe('barcode')
    expect(searchIcons(index, 'model temperature', { kind: 'icon' })[0]?.name).toBe('temperature')
  })

  test('IconProvider, applyIconSettings and Omakase variants support live stroke, cap/join, secondary layer and unique slash mask IDs', async () => {
    const omakaseSharpDuotone = (await loadIcons('omakase', 'sharp-16-duotone'))!
    const omakaseBold = (await loadIcons('omakase', 'bold'))!
    expect(omakaseSharpDuotone.icons.home).not.toBe(OMAKASE_ICONS.icons.home)
    expect(omakaseBold.icons.home).not.toBe(OMAKASE_ICONS.filled!.home)

    const { container } = render(
      <IconProvider
        pack={omakaseSharpDuotone}
        strokeWidth={1.75}
        cap="square"
        join="miter"
        secondaryOpacity={0.45}
        secondaryTone="accent"
      >
        <PackBadge />
        <Icon name="tag" />
        <Icon name="hide" />
        <Icon name="hide" />
        <FileKindSample />
      </IconProvider>,
    )

    expect(screen.getByRole('status').textContent).toBe('omakase@1.75')
    const tagSvg = container.querySelector('[data-icon="tag"] svg') as SVGSVGElement
    expect(tagSvg.getAttribute('data-glyph-sharp')).toBe('square')
    expect(tagSvg.getAttribute('data-local-sec-opacity')).toBe('')
    expect(tagSvg.getAttribute('data-local-sec-tone')).toBe('accent')
    expect(tagSvg.style.getPropertyValue('--local-icon-stroke')).toBe('1.75')
    expect(tagSvg.style.getPropertyValue('--local-icon-cap')).toBe('square')
    expect(tagSvg.style.getPropertyValue('--local-icon-join')).toBe('miter')
    expect(tagSvg.style.getPropertyValue('--local-icon-secondary-opacity')).toBe('0.45')
    expect(tagSvg.querySelector('[data-glyph-sec="fill"]')).not.toBeNull()

    // Two mounted slash icons (`hide` → Omakase `eye-off`) generate distinct React `useId()` mask IDs.
    const masks = [...container.querySelectorAll('[data-icon="hide"] mask')]
    expect(masks).toHaveLength(2)
    expect(masks[0]!.id).not.toBe(masks[1]!.id)

    // `kindIcon` glyphs inherit `IconProvider` parameters too.
    const fileKind = screen.getByLabelText('file kind')
    expect(fileKind.style.getPropertyValue('--local-icon-stroke')).toBe('1.75')

    // Imperative `applyIconSettings` writes and clears root/scoped CSS variables and flags cleanly.
    const host = document.createElement('div')
    applyIconSettings(host, readIconSettings({ strokeWidth: 2, cap: 'butt', join: 'bevel', secondaryOpacity: 0.35, secondaryTone: 'spot' }))
    expect(host.style.getPropertyValue('--font-icon-stroke')).toBe('2')
    expect(host.style.getPropertyValue('--icon-cap-override')).toBe('butt')
    expect(host.style.getPropertyValue('--icon-join-override')).toBe('bevel')
    expect(host.style.getPropertyValue('--icon-secondary-opacity')).toBe('0.35')
    expect(host.hasAttribute('data-icon-sec-opacity')).toBe(true)
    expect(host.getAttribute('data-icon-sec-tone')).toBe('spot')
    applyIconSettings(host, null)
    expect(host.style.cssText).toBe('')
    expect(host.hasAttribute('data-icon-sec-opacity')).toBe(false)
    expect(host.hasAttribute('data-icon-sec-tone')).toBe(false)
  })
})

test('a set with a drawing for each size gives a glyph the one for its size, and its stroke', async () => {
  const drawn = (pack: IconPack, name: 'home' | 'search', className?: string) => {
    const { container, unmount } = render(<IconProvider pack={pack}><Icon name={name} className={className} /></IconProvider>)
    const svg = container.querySelector('svg')!
    const read = { viewBox: svg.getAttribute('viewBox'), fit: svg.style.getPropertyValue('--glyph-stroke'), d: svg.querySelector('path')!.getAttribute('d') }
    unmount()
    return read
  }
  // Omakase: one grid, three drawings, each with the stroke its author fitted to it.
  const [o16, o20, o24, o48] = [undefined, 'size-5', 'size-6', 'size-12'].map((size) => drawn(OMAKASE_ICONS, 'home', size))
  expect([o16!.fit, o20!.fit, o24!.fit, o48!.fit]).toEqual(['2.25', '1.8', '1.5', '1.25'])
  expect(new Set([o16!.d, o20!.d, o24!.d]).size).toBe(3)
  expect(o48!.d).toBe(o24!.d)
  expect(drawn(OMAKASE_ICONS, 'home', 'size-3.5')).toEqual(o16)
  // One drawing of Omakase at every size keeps the stroke of that drawing.
  const only16 = (await loadIcons('omakase', '16-stroke'))!
  expect(drawn(only16, 'home', 'size-6')).toEqual(o16)
  // Fluent and Carbon: a grid for each size.
  expect([undefined, 'size-5', 'size-6', 'size-12'].map((size) => drawn(FLUENT_ICONS, 'home', size).viewBox)).toEqual(['0 0 16 16', '0 0 20 20', '0 0 24 24', '0 0 48 48'])
  expect([undefined, 'size-5', 'size-8'].map((size) => drawn(CARBON_ICONS, 'search', size).viewBox)).toEqual(['0 0 16 16', '0 0 32 32', '0 0 32 32'])
  // A set with one drawing resizes it, on the stroke its author drew it with.
  const [l16, l24] = [undefined, 'size-6'].map((size) => drawn(LUCIDE_ICONS, 'home', size))
  expect(l16).toEqual(l24)
  expect(l16!.fit).toBe('2')
})

test('a set keeps the stroke its author drew it with until the app chooses one', async () => {
  const stroke = (pack: IconPack, strokeWidth?: number) => {
    const { container, unmount } = render(<IconProvider pack={pack} strokeWidth={strokeWidth}><Icon name="home" /></IconProvider>)
    const svg = container.querySelector('svg')!
    const read = { own: svg.style.getPropertyValue('--glyph-stroke'), chosen: svg.style.getPropertyValue('--local-icon-stroke') }
    unmount()
    return read
  }
  // What the icon view says of each set (`stroke` in `showcase/icon-packs.json`) is what its glyphs draw.
  const single = Object.entries(ICON_PACK_IMPORTS).filter(([, info]) => info.stroke && !info.sizes)
  expect(single.map(([id]) => id)).toEqual(['dreamdiver', 'lucide', 'tabler', 'hugeicons', 'coolicons', 'keyline', 'tdesign', 'iconaut'])
  for (const [id, info] of single) {
    if (!isIconPackId(id)) throw new Error('Unlisted pack ' + id)
    expect(stroke((await loadIcons(id, ''))!), id).toEqual({ own: info.stroke, chosen: '' })
  }
  // The app's stroke rides beside the set's own, which the stylesheet then passes over.
  expect(stroke(LUCIDE_ICONS, 1.5)).toEqual({ own: '2', chosen: '1.5' })
  // 1.75 is a stroke like any other: once the toolkit's own, it was read as no choice.
  expect(readIconSettings({ strokeWidth: 1.75 })).toEqual({ strokeWidth: 1.75 })
  expect(readIconSettings({})).toBeUndefined()
  // The emphasised check keeps its heavier stroke in the attribute, which no rule replaces.
  const { container } = render(<LUCIDE_ICONS.chrome.emphasizedCheck />)
  const check = container.querySelector('svg')!
  expect([check.getAttribute('stroke-width'), check.style.getPropertyValue('--glyph-stroke')]).toEqual(['2.5', ''])
})

test('no icon that the theme mirrors in right to left has a flip of its own', () => {
  const css = readFileSync(`${root}src/styles/theme/chrome.css`, 'utf8')
  const rule = /:is\(([^()]*)\)\s*\{\s*scale: -1 1;/.exec(css)![1]!
  const mirrored = [...rule.matchAll(/\[data-icon="(\w+)"\]/g)].map((match) => match[1]!)
  expect(mirrored).toContain('back')
  const twice = ['src', 'showcase', 'agents/starter/src'].flatMap((dir) => walk(`${root}${dir}`)).filter((file) => file.endsWith('.tsx')).flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/<Icon\b[^>]*?\/>/g)].map(([tag]) => tag)
      .filter((tag) => /\brtl:/.test(tag) && mirrored.some((name) => /name=(?:"[^"]*"|\{[^}]*\})/.exec(tag)?.[0].match(new RegExp(`['"]${name}['"]`))))
      .map((tag) => `${file.slice(root.length)}: ${tag}`))
  expect(twice).toEqual([])
})
