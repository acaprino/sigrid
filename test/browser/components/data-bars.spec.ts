// Per-component Playwright E2E suite for `Sparkbars`, `BarList`, `CategoryBar`, and `Tracker`:
// behavior, keyboard roving focus, shared tooltip & Escape dismissal, motion transitions, monochromatic textures,
// Italian localization, live responsive & container resizing, physical RTL mirroring, and 44px mobile touch audits.
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

test('Sparkbars, BarList, CategoryBar and Tracker behavior, keyboard/pointer interaction, motion, RTL and resizing', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'data-bars')
  const telemetry = stage.getByTestId('data-bars-telemetry')

  await test.step('Sparkbars renders positive discrete series, win/loss negative baseline, and empty null fallback', async () => {
    const volumeSvg = stage.getByTestId('sparkbars-volume').locator('svg[data-slot="sparkbars"]')
    await expect(volumeSvg).toBeVisible()
    const volumeBars = volumeSvg.locator('[data-slot="sparkbars-bar"]')
    await expect(volumeBars).toHaveCount(6)
    await expect(volumeBars.first()).toHaveAttribute('fill-opacity', '0.38')
    await expect(volumeBars.last()).toHaveAttribute('fill-opacity', '1')
    await expect(volumeSvg.locator('[data-slot="sparkbars-zero"]')).toHaveCount(0)

    const pnlSvg = stage.getByTestId('sparkbars-pnl').locator('svg[data-slot="sparkbars"]')
    await expect(pnlSvg).toBeVisible()
    const zeroLine = pnlSvg.locator('[data-slot="sparkbars-zero"]')
    await expect(zeroLine).toHaveCount(1)
    const negBars = pnlSvg.locator('[data-slot="sparkbars-bar"][data-negative]')
    await expect(negBars).toHaveCount(2)

    const posBox = await requireBox(pnlSvg.locator('[data-slot="sparkbars-bar"]').first())
    const negBox = await requireBox(negBars.first())
    expect(negBox.y).toBeGreaterThan(posBox.y)

    await expect(stage.getByTestId('sparkbars-empty').locator('svg[data-slot="sparkbars"]')).toHaveCount(0)
  })

  await test.step('BarList sorts, toggles selection, neutralizes unsafe hrefs, and animates updates under Motion', async () => {
    const routesList = stage.getByRole('list', { name: 'Top routes' })
    const rows = routesList.locator('button[data-slot="bar-list-row"]')
    await expect(rows).toHaveCount(3)

    // Descending by default: /docs/start (480, 50%), /docs/charts (320, 33%), /docs/themes (160, 17%).
    await expect(rows.nth(0)).toContainText('/docs/start')
    await expect(rows.nth(0)).toContainText('50%')
    await expect(rows.nth(0)).toHaveAttribute('aria-pressed', 'true')

    // Clicking another row selects it; clicking it again clears selection to null.
    const fillOf = (row: Locator) => row.locator('[data-slot="bar-list-fill"]').evaluate((el) => getComputedStyle(el).backgroundColor)
    const restFill = await fillOf(rows.nth(1))
    const chosenFill = await fillOf(rows.nth(0))
    await rows.nth(1).hover()
    expect([restFill, chosenFill]).not.toContain(await fillOf(rows.nth(1)))
    await rows.nth(1).click()
    await expect(telemetry).toContainText('route:charts')
    // Under the pointer the chosen bar stays the strongest.
    expect(await fillOf(rows.nth(1))).toBe(chosenFill)
    await expect(rows.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(rows.nth(0)).toHaveAttribute('aria-pressed', 'false')

    await rows.nth(1).click()
    await expect(telemetry).toContainText('route:none')
    await expect(rows.nth(1)).toHaveAttribute('aria-pressed', 'false')

    // Cycle sort order to ascending: smallest value (/docs/themes) moves to index 0.
    await stage.getByRole('button', { name: 'Cycle sort' }).click()
    await expect(telemetry).toContainText('sort:ascending')
    await expect(rows.nth(0)).toContainText('/docs/themes')
    await stage.getByRole('button', { name: 'Cycle sort' }).click()
    await stage.getByRole('button', { name: 'Cycle sort' }).click()
    await expect(telemetry).toContainText('sort:descending')

    // Safe link renders <a>; unsafe javascript: URL renders a non-anchor <div>.
    const linkList = stage.getByRole('list', { name: 'Documentation links' })
    await expect(linkList.locator('a[data-slot="bar-list-row"]')).toHaveCount(1)
    await expect(linkList.locator('div[data-slot="bar-list-row"]')).toHaveCount(1)

    // Enable Rich motion and verify width transition fires when values update after first paint.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await page.evaluate(() => {
      ;(window as unknown as { __barTransitions?: number }).__barTransitions = 0
      document.addEventListener(
        'transitionrun',
        (e) => {
          if (
            e.target instanceof HTMLElement &&
            (e.target.matches('[data-slot="bar-list-fill"]') ||
              e.target.matches('[data-slot="category-bar-marker"]'))
          ) {
            ;(window as unknown as { __barTransitions: number }).__barTransitions += 1
          }
        },
        true,
      )
    })
    await stage.getByRole('button', { name: 'Update values' }).click()
    await stage.getByRole('button', { name: 'Move marker' }).click()
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __barTransitions?: number }).__barTransitions ?? 0))
      .toBeGreaterThan(0)
    await setBenchState(page, { motion: 'off' })
    // With motion off (even when system allows motion), zero transition or animation times remain.
    const keptWhenOff = await stage.evaluate((root) => {
      const longest = (list: string) =>
        Math.max(0, ...list.split(',').map((v) => (v.trim().endsWith('ms') ? parseFloat(v) / 1000 : parseFloat(v)) || 0))
      const found: string[] = []
      for (const el of root.querySelectorAll('*')) {
        const st = getComputedStyle(el)
        if (longest(st.transitionDuration) > 0 || (st.animationName !== 'none' && longest(st.animationDuration) > 0)) {
          found.push(el.getAttribute('data-slot') ?? el.tagName)
        }
      }
      return found
    })
    expect(keptWhenOff).toEqual([])
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('CategoryBar renders segments, ticks, marker tooltip, quota remainder, and monochromatic patterns', async () => {
    const latencyFig = stage.getByRole('figure', { name: 'Latency zones' })
    await expect(latencyFig.locator('[data-slot="category-bar-segment"]')).toHaveCount(3)
    await expect(latencyFig.locator('[data-slot="category-bar-labels"]')).toContainText('0 ms')
    await expect(latencyFig.locator('[data-slot="category-bar-labels"]')).toContainText('500 ms')

    const marker = latencyFig.locator('[data-slot="category-bar-marker"]')
    await expect(marker).toHaveAttribute('aria-label', 'Current p95: 375 ms')
    await marker.focus()
    await expect(page.locator('[data-slot="tooltip-content"]')).toContainText('Current p95: 375 ms')
    await page.keyboard.press('Escape')

    // Monochromatic harmony automatically activates non-colour segment textures (diagonal, dots).
    await stage.getByRole('button', { name: 'Toggle monochrome' }).click()
    await waitFrames(page, 2)
    await expect(latencyFig.locator('[data-slot="category-bar-segment"][data-pattern]')).toHaveCount(2)
    await stage.getByRole('button', { name: 'Toggle monochrome' }).click()

    // Quota bar with total={500} leaves unfilled remainder track beyond 120 + 180 = 300 GB (60%).
    const quotaFig = stage.getByRole('figure', { name: 'Storage quota' })
    const trackBox = await requireBox(quotaFig.locator('[data-slot="category-bar-track"]'))
    const segs = quotaFig.locator('[data-slot="category-bar-segment"]')
    const seg0Box = await requireBox(segs.nth(0))
    const seg1Box = await requireBox(segs.nth(1))
    expect(seg0Box.width + seg1Box.width).toBeLessThan(trackBox.width * 0.72)
  })

  await test.step('Tracker exposes non-colour silhouettes, single shared tooltip, roving keyboard focus, selection and Italian words', async () => {
    const apiTracker = stage.getByRole('figure', { name: 'API availability' })
    const slots = apiTracker.locator('[data-slot="tracker-slot"]')
    await expect(slots).toHaveCount(7)

    // Distinct non-colour geometry: `ok` has 1 full bar, `degraded` has shorter bar, `down` splits into 2 stacked bars.
    const okBar = await requireBox(slots.nth(0).locator('[data-slot="tracker-bar"]'))
    const degradedBar = await requireBox(slots.nth(2).locator('[data-slot="tracker-bar"]'))
    await expect(slots.nth(4).locator('[data-slot="tracker-bar"]')).toHaveCount(2)
    expect(degradedBar.height).toBeLessThan(okBar.height - 4)

    // Roving tabIndex + keyboard arrows + single shared tooltip + Escape dismissal.
    await slots.nth(0).focus()
    const tip = apiTracker.locator('[data-slot="tracker-tooltip"]')
    await expect(tip).toHaveCount(1)
    await expect(tip).toContainText('Dec 1')
    await expect(tip).toContainText('Operational')

    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(slots.nth(2)).toBeFocused()
    await expect(tip).toContainText('Dec 3')
    await expect(tip).toContainText('Degraded')
    await expect(tip).toContainText('p95 480ms')

    await page.keyboard.press('End')
    await expect(slots.nth(6)).toBeFocused()
    await expect(tip).toContainText('No data')

    await page.keyboard.press('Home')
    await expect(slots.nth(0)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)

    // Selectable tracker toggles aria-pressed and updates detail readout.
    const queueTracker = stage.getByRole('figure', { name: 'Queue checks' })
    const qSlots = queueTracker.locator('button[data-slot="tracker-slot"]')
    await expect(qSlots.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await qSlots.nth(2).click()
    await expect(telemetry).toContainText('slot:s3')
    await expect(qSlots.nth(2)).toHaveAttribute('aria-pressed', 'true')
    await expect(queueTracker.locator('[data-slot="tracker-detail"]')).toContainText('Slot 3: Outage (Down)')

    // Switch to Italian words and verify localized status labels and empty states.
    await stage.getByRole('button', { name: 'Toggle Italian' }).click()
    await expect(queueTracker.locator('[data-slot="tracker-detail"]')).toContainText('Slot 3: Interruzione (Down)')

    await stage.getByRole('button', { name: 'Toggle empty' }).click()
    await expect(stage.locator('[data-slot="bar-list-empty"]')).toHaveText('Nessun dato da mostrare')
    await expect(stage.locator('[data-slot="category-bar-empty"]')).toHaveText('Nessun dato da mostrare')
    await expect(stage.locator('[data-slot="tracker-empty"]')).toHaveText('Nessun dato da mostrare')

    // Restore non-empty English state before RTL and responsive sweep.
    await stage.getByRole('button', { name: 'Toggle empty' }).click()
    await stage.getByRole('button', { name: 'Toggle Italian' }).click()
  })

  await test.step('Physical RTL mirroring and live responsive sweep across [720, 360, 240] preserve state', async () => {
    // Set marker back to 125 / 500 (25% from inline-start -> right half in RTL).
    await stage.getByRole('button', { name: 'Move marker' }).click()
    await expect(telemetry).toContainText('marker:125')

    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)

    // 1. BarList fill anchors to right edge in RTL, and label sits to the right of value.
    const firstRow = stage.getByRole('list', { name: 'Top routes' }).locator('[data-slot="bar-list-row"]').nth(1)
    const rowBox = await requireBox(firstRow)
    const fillBox = await requireBox(firstRow.locator('[data-slot="bar-list-fill"]'))
    const labelBox = await requireBox(firstRow.locator('[data-slot="bar-list-label"]'))
    const valBox = await requireBox(firstRow.locator('[data-slot="bar-list-value"]'))
    expect(Math.abs(fillBox.x + fillBox.width - (rowBox.x + rowBox.width))).toBeLessThanOrEqual(2)
    expect(labelBox.x).toBeGreaterThan(valBox.x)

    // 2. CategoryBar segment 0 sits to the right of segment 2, and 25% marker sits in the right half.
    const latencyFig = stage.getByRole('figure', { name: 'Latency zones' })
    const railBox = await requireBox(latencyFig.locator('[data-slot="category-bar-rail"]'))
    const seg0 = await requireBox(latencyFig.locator('[data-slot="category-bar-segment"]').nth(0))
    const seg2 = await requireBox(latencyFig.locator('[data-slot="category-bar-segment"]').nth(2))
    const markerBox = await requireBox(latencyFig.locator('[data-slot="category-bar-marker"]'))
    expect(seg0.x).toBeGreaterThan(seg2.x)
    expect(markerBox.x + markerBox.width / 2).toBeGreaterThan(railBox.x + railBox.width / 2)

    // 3. Tracker slot 0 sits to the right of slot 6, and ArrowLeft advances from slot 0 to slot 1 in RTL.
    const apiSlots = stage.getByRole('figure', { name: 'API availability' }).locator('[data-slot="tracker-slot"]')
    const slot0Box = await requireBox(apiSlots.nth(0))
    const slot6Box = await requireBox(apiSlots.nth(6))
    expect(slot0Box.x).toBeGreaterThan(slot6Box.x)
    await apiSlots.nth(0).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(apiSlots.nth(1)).toBeFocused()
    await page.keyboard.press('Escape')

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('slot:s3')
      },
    })
  })

  assertNoErrors()
})

test.describe('Data bars on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap selection, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'data-bars')
    const telemetry = stage.getByTestId('data-bars-telemetry')

    const routes = stage.getByRole('list', { name: 'Top routes' }).locator('button[data-slot="bar-list-row"]')
    const fillOf = (row: Locator) => row.locator('[data-slot="bar-list-fill"]').evaluate((el) => getComputedStyle(el).backgroundColor)
    const chosenFill = await fillOf(routes.nth(0))
    const restFill = await fillOf(routes.nth(2))
    await routes.nth(2).tap()
    await expect(telemetry).toContainText('route:themes')
    // A tap leaves no hover on the bar: chosen it has the chosen fill, and let go it is like its neighbours.
    expect(await fillOf(routes.nth(2))).toBe(chosenFill)
    await routes.nth(2).tap()
    await expect(telemetry).toContainText('route:none')
    expect(await fillOf(routes.nth(2))).toBe(restFill)
    await routes.nth(2).tap()

    const qSlots = stage.getByRole('figure', { name: 'Queue checks' }).locator('button[data-slot="tracker-slot"]')
    await qSlots.nth(0).tap()
    await expect(telemetry).toContainText('slot:s1')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
