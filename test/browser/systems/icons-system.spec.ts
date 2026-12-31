// System Playwright E2E suite for Sigrid's Icons System:
// live `IconProvider` switching across 6 official icon packs (Dreamdiver, Lucide, Tabler, Phosphor, Carbon, Fluent UI),
// verifying unique SVG inner markup for every displayed semantic icon (zero stale cache or cross-pack fallback),
// valid non-zero SVG bounding boxes, `aria-hidden="true"` on decorative icons, filled heart/star variants,
// `MorphIcon` (`plus` & `menu`) active morphing, RTL directional mirroring, responsive sweep and mobile touch audit,
// and the drawing a set made for each size (Omakase's 16, 20 and 24px with their strokes, Fluent's grids), live.
import { expect, test, type Locator } from 'playwright/test'
import {
  arrowsAgainstReading,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

type PackSpec = {
  readonly id: 'dreamdiver' | 'lucide' | 'tabler' | 'phosphor' | 'carbon' | 'fluent' | 'omakase'
  readonly label: string
  readonly glyphAttr: '' | 'fill'
  readonly buttCap?: boolean
}

const PACKS: readonly PackSpec[] = [
  { id: 'dreamdiver', label: 'Dreamdiver', glyphAttr: '', buttCap: true },
  { id: 'lucide', label: 'Lucide', glyphAttr: '' },
  { id: 'tabler', label: 'Tabler', glyphAttr: '' },
  { id: 'phosphor', label: 'Phosphor', glyphAttr: 'fill' },
  { id: 'carbon', label: 'Carbon', glyphAttr: 'fill' },
  { id: 'omakase', label: 'Omakase', glyphAttr: '' },
  { id: 'fluent', label: 'Fluent UI', glyphAttr: 'fill' },
]

const SEMANTIC_IDS = [
  'home',
  'inbox',
  'settings',
  'search',
  'plus',
  'delete',
  'copy',
  'download',
  'check',
  'info',
  'alert',
  'error',
  'back',
  'forward',
  'moveLeft',
  'moveRight',
  'love',
  'favorite',
] as const

const DIRECTIONAL_IDS = ['back', 'forward', 'moveLeft', 'moveRight'] as const

type TileSvgSnapshot = {
  readonly id: string
  readonly innerHTML: string
  readonly glyph: string | null
  readonly buttCap: string | null
  readonly wrapperAriaHidden: string | null
  readonly filledAttr: string | null
  readonly width: number
  readonly height: number
}

async function readSemanticGridSnapshot(grid: Locator): Promise<TileSvgSnapshot[]> {
  return grid.evaluate((root) => {
    const tiles = [...root.querySelectorAll<HTMLElement>('[data-testid^="icon-tile-"]')]
    return tiles.map((tile) => {
      const id = (tile.getAttribute('data-testid') ?? '').replace(/^icon-tile-/, '')
      const wrapper = tile.querySelector<HTMLElement>('[data-icon]')
      const svg = wrapper?.querySelector<SVGSVGElement>('svg') ?? null
      const rect = svg?.getBoundingClientRect()
      return {
        id,
        innerHTML: svg?.innerHTML ?? '',
        glyph: svg?.getAttribute('data-glyph') ?? null,
        buttCap: svg?.getAttribute('data-glyph-cap') ?? null,
        wrapperAriaHidden: wrapper?.getAttribute('aria-hidden') ?? null,
        filledAttr: wrapper?.getAttribute('data-filled') ?? null,
        width: rect?.width ?? 0,
        height: rect?.height ?? 0,
      }
    })
  })
}

async function expectAllVisibleSvgsValidAndDecorative(stage: Locator): Promise<void> {
  const svgs = stage.locator('svg')
  const count = await svgs.count()
  expect(count, 'Expected rendered semantic, chrome and morph SVGs').toBeGreaterThanOrEqual(SEMANTIC_IDS.length + 4)

  for (let i = 0; i < count; i += 1) {
    const svg = svgs.nth(i)
    const box = await svg.boundingBox()
    expect(box, `SVG #${i} must have a non-null boundingBox`).not.toBeNull()
    expect(box!.width, `SVG #${i} width`).toBeGreaterThan(0)
    expect(box!.height, `SVG #${i} height`).toBeGreaterThan(0)
  }

  const unhidden = await stage.evaluate((root) => {
    const missing: string[] = []
    for (const svg of root.querySelectorAll<SVGSVGElement>('svg')) {
      if (!svg.closest('[aria-hidden="true"]')) {
        missing.push(svg.getAttribute('data-slot') ?? svg.getAttribute('data-glyph') ?? 'svg')
      }
    }
    return missing
  })
  expect(unhidden, 'Every decorative SVG must sit inside aria-hidden="true"').toEqual([])
}

test('IconProvider switches 6 official packs with unique SVG markup, valid boxes, MorphIcon states, RTL mirroring and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'icons-system')
  const telemetry = stage.getByTestId('icons-telemetry')
  const grid = stage.getByTestId('semantic-icon-grid')
  const morphPlusBtn = stage.getByTestId('morph-plus-btn')
  const morphMenuBtn = stage.getByTestId('morph-menu-btn')
  const morphPlusIcon = stage.getByTestId('morph-plus-icon')
  const morphMenuIcon = stage.getByTestId('morph-menu-icon')

  await test.step('live switching across all 6 official packs updates every semantic SVG with zero stale cache or cross-pack fallback', async () => {
    const markupByIcon = new Map<string, Set<string>>()
    for (const id of SEMANTIC_IDS) markupByIcon.set(id, new Set())

    const selectChevronMarkup = new Set<string>()
    const packSelect = stage.getByRole('combobox', { name: 'Icon pack' })

    for (const pack of PACKS) {
      if (pack.id === 'fluent') {
        // Exercise the Select combobox as well so portaled option chrome + Select state stay verified.
        await packSelect.click()
        await page.getByRole('option', { name: pack.label, exact: true }).click()
      } else if (pack.id !== 'dreamdiver') {
        await stage.getByTestId(`pack-btn-${pack.id}`).click()
      }

      await expect(telemetry).toContainText(`pack:${pack.id}`)
      await expect(stage.getByTestId('pack-badge')).toHaveText(pack.label)
      await expect(stage.getByTestId(`pack-btn-${pack.id}`)).toHaveAttribute('aria-pressed', 'true')
      await waitFrames(page, 2)

      const snapshot = await readSemanticGridSnapshot(grid)
      expect(snapshot.map((entry) => entry.id)).toEqual([...SEMANTIC_IDS])

      for (const tile of snapshot) {
        expect(tile.innerHTML.trim().length, `${pack.id}.${tile.id} SVG paths`).toBeGreaterThan(0)
        expect(tile.wrapperAriaHidden, `${pack.id}.${tile.id} aria-hidden`).toBe('true')
        expect(tile.width, `${pack.id}.${tile.id} width`).toBeGreaterThan(0)
        expect(tile.height, `${pack.id}.${tile.id} height`).toBeGreaterThan(0)

        const isFilledTile = tile.id === 'love' || tile.id === 'favorite'
        if (isFilledTile) {
          expect(tile.filledAttr, `${pack.id}.${tile.id} data-filled`).toBe('')
        } else {
          expect(tile.glyph, `${pack.id}.${tile.id} data-glyph`).toBe(pack.glyphAttr)
        }

        if (pack.buttCap) {
          expect(tile.buttCap, `${pack.id}.${tile.id} Dreamdiver butt cap`).toBe('butt')
        } else {
          expect(tile.buttCap, `${pack.id}.${tile.id} must not fall back to Dreamdiver`).toBeNull()
        }

        markupByIcon.get(tile.id)!.add(tile.innerHTML)
      }

      const chevronHtml = await packSelect.locator('svg').first().evaluate((svg) => svg.innerHTML)
      expect(chevronHtml.trim().length, `${pack.id} Select chevron SVG`).toBeGreaterThan(0)
      selectChevronMarkup.add(chevronHtml)

      await expectAllVisibleSvgsValidAndDecorative(stage)
    }

    // Every single displayed semantic icon must render 6 distinct SVG path trees across the 6 packs.
    for (const id of SEMANTIC_IDS) {
      expect(
        markupByIcon.get(id)?.size,
        `Icon "${id}" must update its SVG markup across all ${PACKS.length} packs`,
      ).toBe(PACKS.length)
    }
    expect(selectChevronMarkup.size, 'Internal Select chrome chevron updates across all 6 packs').toBe(PACKS.length)
  })

  await test.step('filled heart and star toggle updates data-filled and switches native filled SVG paths', async () => {
    // Active pack is Fluent UI, which ships distinct native filled heart & star paths.
    const loveSvg = stage.getByTestId('icon-tile-love').locator('svg')
    const favSvg = stage.getByTestId('icon-tile-favorite').locator('svg')
    const loveWrapper = stage.getByTestId('icon-tile-love').locator('[data-icon="love"]')
    const favWrapper = stage.getByTestId('icon-tile-favorite').locator('[data-icon="favorite"]')

    const filledLoveMarkup = await loveSvg.evaluate((svg) => svg.innerHTML)
    const filledFavMarkup = await favSvg.evaluate((svg) => svg.innerHTML)

    await stage.getByTestId('toggle-filled-btn').click()
    await expect(telemetry).toContainText('filled:false')
    await expect(loveWrapper).not.toHaveAttribute('data-filled', '')
    await expect(favWrapper).not.toHaveAttribute('data-filled', '')

    const outlineLoveMarkup = await loveSvg.evaluate((svg) => svg.innerHTML)
    const outlineFavMarkup = await favSvg.evaluate((svg) => svg.innerHTML)
    expect(outlineLoveMarkup).not.toBe(filledLoveMarkup)
    expect(outlineFavMarkup).not.toBe(filledFavMarkup)

    // Restore filled state.
    await stage.getByTestId('toggle-filled-btn').click()
    await expect(telemetry).toContainText('filled:true')
    await expect(loveWrapper).toHaveAttribute('data-filled', '')
    await expect(favWrapper).toHaveAttribute('data-filled', '')
    expect(await loveSvg.evaluate((svg) => svg.innerHTML)).toBe(filledLoveMarkup)
    expect(await favSvg.evaluate((svg) => svg.innerHTML)).toBe(filledFavMarkup)
  })

  await test.step('IconProvider live strokeWidth, cap and Omakase sharp accent duotone update computed SVG styles in Chromium', async () => {
    await stage.getByTestId('toggle-omakase-duotone-btn').click()
    await expect(telemetry).toContainText('pack:omakase')
    await expect(telemetry).toContainText('duotone:true')
    await stage.getByTestId('toggle-stroke-btn').click()
    await expect(telemetry).toContainText('stroke:2 cap:square')
    await waitFrames(page, 2)

    const homeSvg = stage.getByTestId('icon-tile-home').locator('svg')
    const computed = await homeSvg.evaluate((svg) => {
      const style = getComputedStyle(svg)
      const sec = svg.querySelector<SVGPathElement>('[data-glyph-sec="fill"]')
      const secStyle = sec ? getComputedStyle(sec) : null
      return {
        strokeWidth: style.strokeWidth,
        strokeLinecap: style.strokeLinecap,
        strokeLinejoin: style.strokeLinejoin,
        primaryColor: style.color,
        secFill: secStyle?.fill ?? null,
        secFillOpacity: secStyle?.fillOpacity ?? null,
      }
    })
    expect(computed.strokeWidth).toBe('2px')
    expect(computed.strokeLinecap).toBe('square')
    expect(computed.strokeLinejoin).toBe('miter')
    expect(computed.secFill).not.toBeNull()
    expect(computed.secFill).not.toBe(computed.primaryColor)
    expect(Number(computed.secFillOpacity)).toBeCloseTo(0.45, 2)

    // Return to Fluent UI so the filled and responsive steps keep their expected state.
    await stage.getByTestId('toggle-stroke-btn').click()
    await stage.getByTestId('toggle-omakase-duotone-btn').click()
    await stage.getByTestId('pack-btn-fluent').click()
    await expect(telemetry).toContainText('pack:fluent')
  })

  await test.step('a set with a drawing for each size draws each size from its own, with its stroke', async () => {
    const drawing = (testId: string) => stage.getByTestId(testId).locator('svg').first().evaluate((svg) => ({
      width: svg.getBoundingClientRect().width,
      stroke: getComputedStyle(svg).strokeWidth,
      viewBox: svg.getAttribute('viewBox'),
      d: svg.querySelector('path')?.getAttribute('d') ?? '',
    }))
    const sizes = ['fit-14', 'fit-16', 'fit-20', 'fit-24', 'fit-48'] as const

    // Omakase: the 16, 20 and 24px drawings on one grid, each with the stroke its author fitted to it.
    await stage.getByTestId('pack-btn-omakase').click()
    await expect(telemetry).toContainText('pack:omakase')
    const omakase = await Promise.all(sizes.map(drawing))
    expect(omakase.map((glyph) => glyph.width)).toEqual([14, 16, 20, 24, 48])
    expect(omakase.map((glyph) => glyph.stroke)).toEqual(['2.25px', '2.25px', '1.8px', '1.5px', '1.25px'])
    expect(omakase[0]!.d, 'under the smallest drawing, the smallest').toBe(omakase[1]!.d)
    expect(new Set(omakase.slice(1, 4).map((glyph) => glyph.d)).size, '16, 20 and 24px are three drawings').toBe(3)
    expect(omakase[4]!.d, 'above the largest drawing, the largest').toBe(omakase[3]!.d)
    // The morphing icon beside them takes the stroke the set draws at its size.
    await expect(morphMenuIcon).toHaveCSS('stroke-width', '2.25px')
    // Each stroke is a pixel and a half at its own size.
    for (const glyph of omakase.slice(1, 4)) expect(parseFloat(glyph.stroke) * glyph.width / 24).toBeCloseTo(1.5, 5)

    // A glyph that changes size takes the other drawing before it is painted, and comes back.
    const live = stage.getByTestId('toggle-fit-size-btn')
    expect(await drawing('toggle-fit-size-btn')).toEqual(omakase[1])
    await live.click()
    await waitFrames(page, 1)
    expect(await drawing('toggle-fit-size-btn')).toEqual(omakase[3])
    await live.click()
    await waitFrames(page, 1)
    expect(await drawing('toggle-fit-size-btn')).toEqual(omakase[1])

    // A stroke the app chooses replaces the fitted one, and gives it back.
    await stage.getByTestId('toggle-stroke-btn').click()
    await expect(telemetry).toContainText('stroke:2 cap:square')
    expect((await drawing('fit-16')).stroke).toBe('2px')
    expect((await drawing('fit-24')).stroke).toBe('2px')
    await expect(morphMenuIcon).toHaveCSS('stroke-width', '2px')
    await stage.getByTestId('toggle-stroke-btn').click()
    await expect.poll(async () => (await drawing('fit-16')).stroke).toBe('2.25px')

    // Fluent: a grid of its own for each size, outline and filled.
    await stage.getByTestId('pack-btn-fluent').click()
    await expect(telemetry).toContainText('pack:fluent')
    expect((await Promise.all(sizes.map(drawing))).map((glyph) => glyph.viewBox)).toEqual(['0 0 12 12', '0 0 16 16', '0 0 20 20', '0 0 24 24', '0 0 48 48'])
    expect((await drawing('fit-16-filled')).viewBox).toBe('0 0 16 16')
    expect((await drawing('fit-24-filled')).viewBox).toBe('0 0 24 24')
    // Beside filled contours there is no stroke to follow: the morphing icon keeps its own.
    await expect(morphMenuIcon).toHaveCSS('stroke-width', '1.75px')

    // A set with one drawing resizes it, on the stroke its author drew it with: the toolkit sets none of its own.
    for (const [pack, stroke] of [['lucide', '2px'], ['tabler', '2px'], ['dreamdiver', '1.35px']] as const) {
      await stage.getByTestId(`pack-btn-${pack}`).click()
      await expect(telemetry).toContainText(`pack:${pack} `)
      await expect(telemetry).toContainText('stroke:drawn')
      const glyphs = await Promise.all(sizes.map(drawing))
      expect(new Set(glyphs.map((glyph) => glyph.d)).size, pack).toBe(1)
      expect(new Set(glyphs.map((glyph) => glyph.stroke)), pack).toEqual(new Set([stroke]))
      await expect(morphMenuIcon).toHaveCSS('stroke-width', stroke)
    }

    await stage.getByTestId('pack-btn-fluent').click()
    await expect(telemetry).toContainText('pack:fluent')
  })

  await test.step('MorphIcon plus and menu toggle data-active, aria-hidden and active line transforms', async () => {
    await expect(morphPlusIcon).toHaveAttribute('aria-hidden', 'true')
    await expect(morphPlusIcon).toHaveAttribute('data-slot', 'morph-icon')
    await expect(morphPlusIcon).toHaveAttribute('data-name', 'plus')
    await expect(morphPlusIcon).not.toHaveAttribute('data-active', '')

    await expect(morphMenuIcon).toHaveAttribute('aria-hidden', 'true')
    await expect(morphMenuIcon).toHaveAttribute('data-slot', 'morph-icon')
    await expect(morphMenuIcon).toHaveAttribute('data-name', 'menu')
    await expect(morphMenuIcon).not.toHaveAttribute('data-active', '')

    await morphPlusBtn.click()
    await expect(morphPlusBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(morphPlusIcon).toHaveAttribute('data-active', '')
    await expect(morphPlusIcon).toHaveCSS('rotate', '45deg')

    await morphMenuBtn.click()
    await expect(morphMenuBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(morphMenuIcon).toHaveAttribute('data-active', '')
    const menuMidOpacity = await morphMenuIcon.locator('[data-line="mid"]').evaluate((el) => getComputedStyle(el).opacity)
    expect(menuMidOpacity).toBe('0')

    // Toggle plus off and back on to confirm clean round-trip before responsive sweep.
    await morphPlusBtn.click()
    await expect(morphPlusIcon).not.toHaveAttribute('data-active', '')
    await morphPlusBtn.click()
    await expect(morphPlusIcon).toHaveAttribute('data-active', '')
  })

  await test.step('RTL mirrors directional arrow icons while keeping non-directional icons unmirrored', async () => {
    await setBenchState(page, { dir: 'rtl' })
    for (const id of DIRECTIONAL_IDS) {
      const scale = await stage.getByTestId(`icon-tile-${id}`).locator('[data-icon]').evaluate((el) => getComputedStyle(el).scale)
      expect(scale, `Directional icon "${id}" should mirror under RTL`).toMatch(/^-1(\s+1)?$/)
    }
    const homeScale = await stage.getByTestId('icon-tile-home').locator('[data-icon]').evaluate((el) => getComputedStyle(el).scale)
    expect(homeScale, 'Non-directional "home" icon must not mirror under RTL').toBe('none')
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('adapts cleanly across viewports, [720, 360, 240] containers, light/dark and RTL', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('pack:fluent')
        await expect(morphPlusIcon).toHaveAttribute('data-active', '')
        await expect(morphMenuIcon).toHaveAttribute('data-active', '')
      },
    })
  })

  assertNoErrors()
})

test('In RTL every arrow of the parts turns once with the reading, never twice', async ({ page }) => {
  test.slow()
  const drawings = new Set<string>()
  const benches = [
    'schedule', 'agent-workflows', 'chat', 'document-tabs', 'article', 'motion-primitives', 'disclosure-controls',
    'lists-tree', 'nav-controls', 'sidebar-rail-drawer', 'file-changes-review', 'media', 'card', 'date-field', 'app-shell',
  ]
  for (const bench of benches) {
    const { assertNoErrors } = await openBench(page, bench)
    expect(await arrowsAgainstReading(page, drawings), `${bench}: arrows that point against the reading`).toEqual([])
    assertNoErrors()
  }
  expect(drawings.size).toBeGreaterThan(3)
})

test.describe('Icons system on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch pack switching, MorphIcon taps and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'icons-system')
    const telemetry = stage.getByTestId('icons-telemetry')
    const settingsSvg = stage.getByTestId('icon-tile-settings').locator('svg')

    const initialMarkup = await settingsSvg.evaluate((svg) => svg.innerHTML)
    await stage.getByTestId('pack-btn-phosphor').tap()
    await expect(telemetry).toContainText('pack:phosphor')
    await waitFrames(page, 2)
    expect(await settingsSvg.evaluate((svg) => svg.innerHTML)).not.toBe(initialMarkup)

    await stage.getByTestId('morph-plus-btn').tap()
    await expect(stage.getByTestId('morph-plus-icon')).toHaveAttribute('data-active', '')
    await stage.getByTestId('morph-menu-btn').tap()
    await expect(stage.getByTestId('morph-menu-icon')).toHaveAttribute('data-active', '')

    await expectAllVisibleSvgsValidAndDecorative(stage)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
