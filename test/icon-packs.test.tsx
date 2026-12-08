// Multi-icon pack & theme-area contract: `NEOTOKYO_ICONS` (Neo-Tokyo) is the built-in default; three other Sigrid
// originals (Dreamdiver, Section 9, Xiox) and five shadcn-aligned sets (Lucide, Tabler, Phosphor, Hugeicons, Remix Icon)
// are optional packs selected at the app root via `IconProvider`. Every pack maps all semantic `IconName`s and
// 18 internal chrome glyphs, preserves `data-glyph` touch/stroke markers and `Button` optical padding (`isGlyph`), and
// shares the 11-area theme taxonomy and bilingual semantic search (`bin/icon-search.mjs`, `bin/sigrid-catalog.mjs`).
import { spawnSync } from 'node:child_process'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { createIconIndex, searchIcons } from '../bin/icon-search.mjs'
import { CHROME_GLYPH_NAMES, IconProvider, NEOTOKYO_ICONS, kindIcon, useIconPack, type IconPack } from '../src/index'
import { DREAMDIVER_ICONS } from '../src/icons-dreamdiver'
import { HUGEICONS } from '../src/icons-hugeicons'
import { LUCIDE_ICONS } from '../src/icons-lucide'
import { NEOTOKYO_ICONS as NEOTOKYO_SUBPATH } from '../src/icons-neotokyo'
import { PHOSPHOR_ICONS } from '../src/icons-phosphor'
import { REMIX_ICONS } from '../src/icons-remix'
import { SECTION9_ICONS } from '../src/icons-section9'
import { TABLER_ICONS } from '../src/icons-tabler'
import { XIOX_ICONS } from '../src/icons-xiox'
import { isGlyph } from '../src/internal/glyph'
import {
  Button, ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, ICON_NAMES, Icon, ProgressRing, Select,
  iconsInCategory, isIconCategory,
} from '../src/primitives'
import { SearchField } from '../src/components'
import { root, settle } from './helpers'

const ALL_PACKS: readonly { pack: IconPack; glyphAttr: string; sharp?: boolean; capAttr?: string }[] = [
  { pack: NEOTOKYO_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: DREAMDIVER_ICONS, glyphAttr: 'data-glyph=""', capAttr: 'data-glyph-cap="butt"' },
  { pack: SECTION9_ICONS, glyphAttr: 'data-glyph=""', sharp: true },
  { pack: XIOX_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: LUCIDE_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: TABLER_ICONS, glyphAttr: 'data-glyph=""' },
  { pack: HUGEICONS, glyphAttr: 'data-glyph=""' },
  { pack: PHOSPHOR_ICONS, glyphAttr: 'data-glyph="fill"' },
  { pack: REMIX_ICONS, glyphAttr: 'data-glyph="fill"' },
]

function PackBadge() {
  const pack = useIconPack()
  return <output>{pack.id}</output>
}

function FileKindSample() {
  const Glyph = kindIcon('file')
  return <Glyph aria-label="file kind" />
}

describe('icon packs, IconProvider and theme-area semantic search', () => {
  test('all nine official packs map every semantic icon and chrome glyph, switch Icon and preserve Button optical padding', () => {
    expect(NEOTOKYO_SUBPATH).toBe(NEOTOKYO_ICONS)
    for (const { pack } of ALL_PACKS) {
      expect(Object.keys(pack.icons).sort()).toEqual([...ICON_NAMES].sort())
      expect(Object.keys(pack.chrome).sort()).toEqual([...CHROME_GLYPH_NAMES].sort())
      for (const name of ICON_NAMES) expect(isGlyph(pack.icons[name]), `${pack.id}.${name}`).toBe(true)
      for (const key of CHROME_GLYPH_NAMES) expect(isGlyph(pack.chrome[key]), `${pack.id}.chrome.${key}`).toBe(true)
    }
    for (const name of ['bread', 'nonbinary', 'barcode', 'volume', 'mute', 'candlestick', 'cpu', 'queue', 'feature'] as const) {
      for (const pack of [DREAMDIVER_ICONS, SECTION9_ICONS, XIOX_ICONS]) {
        expect(pack.icons[name], `${pack.id}.${name}`).not.toBe(NEOTOKYO_ICONS.icons[name])
      }
      for (const pack of [LUCIDE_ICONS, TABLER_ICONS, HUGEICONS, PHOSPHOR_ICONS, REMIX_ICONS]) {
        expect(pack.icons[name], `${pack.id}.${name}`).toBe(NEOTOKYO_ICONS.icons[name])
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

    expect(screen.getByRole('status').textContent).toBe('neotokyo')
    const defaultBtn = screen.getByRole('button', { name: 'Settings' })
    expect(defaultBtn.getAttribute('data-icon-side')).toBe('start')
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
        </IconProvider>,
      )
      expect(screen.getByRole('status').textContent).toBe(pack.id)
      const btn = screen.getByRole('button', { name: 'Settings' })
      expect(btn.getAttribute('data-icon-side')).toBe('start')
      expect(btn.innerHTML, pack.id).toContain(glyphAttr)
      if (sharp) expect(btn.innerHTML, pack.id).toContain('data-glyph-sharp=""')
      if (capAttr) expect(btn.innerHTML, pack.id).toContain(capAttr)
      if (pack.id === 'dreamdiver') expect(btn.innerHTML, 'dreamdiver solid dot').toContain('stroke="none"')
      rendered.add(btn.innerHTML)
    }
    // Every official pack renders its own distinct drawing for `settings`.
    expect(rendered.size).toBe(ALL_PACKS.length)
  })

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
      'neotokyo', 'dreamdiver', 'section9', 'xiox', 'lucide', 'tabler', 'phosphor', 'hugeicons', 'remix',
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
})
