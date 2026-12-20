// System Playwright E2E suite for `Places` and the change of place (R15): every place prepared before its first visit,
// a place seen before kept as it was left (its draft, its scroll, no second mount), the structure of a place drawn in
// the frame of the tap, and `auditPlaces` clean on `Places` and reporting a web-style switch that waits for its data.
import { expect, test } from 'playwright/test'
import { auditPlaces } from '../../../bin/page-audit.mjs'
import { expectCleanAudit, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

test('Places keeps each place as it was left, draws the next one at once, and auditPlaces tells it from a web-style switch', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'places', { fullscreen: true })
  const telemetry = stage.getByTestId('places-telemetry')
  const content = page.locator('[data-slot="app-shell-content"]')
  const go = (name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true }).click()

  const instance = (place: string) => page.locator(`[data-slot="place"][data-place="${place}"] [data-instance]`).first()

  await test.step('every place is prepared out of sight before its first visit, and made once', async () => {
    await expect(page.locator('[data-slot="place"]')).toHaveCount(3)
    await expect(page.locator('[data-slot="place"][data-current]')).toHaveAttribute('data-place', 'inbox')
    await expect(page.locator('[data-slot="place"][data-place="report"]')).toBeHidden()
    // Prepared out of sight: rendered, with its effects at rest, so it has no number yet (the bench counts a screen as
    // its effects start) and its figures have not been asked for.
    await expect(page.locator('[data-slot="place"][data-place="report"]').getByRole('heading', { name: 'Report', includeHidden: true })).toHaveCount(1)
    await expect(page.locator('[data-slot="place"][data-place="report"] [data-instance]')).toHaveCount(0)
    await expect(page.locator('[data-slot="place"][data-place="report"] [data-testid="report-figures"]')).toHaveCount(0)
    await go('Report')
    await expect(content.getByRole('heading', { name: 'Report', level: 1 })).toBeVisible()
    await expect(content.locator('[data-slot="loading"]')).toBeVisible()
    await expect(content.getByTestId('report-figures')).toBeVisible()
    await go('Inbox')
    await go('Report')
    // Coming back makes nothing again, and the figures that came are still there.
    await expect(content.getByTestId('report-figures')).toBeVisible()
    for (const place of ['inbox', 'report']) await expect(instance(place)).toHaveAttribute('data-instance', '1')
  })

  await test.step('a place seen before comes back with its draft and its scroll; a new place starts at the top', async () => {
    await go('Inbox')
    await content.getByRole('textbox', { name: 'Draft' }).fill('Half a sentence')
    await content.evaluate((main) => (main.scrollTop = 600))
    await waitFrames(page, 2)
    await go('Settings')
    await expect(content.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
    expect(await content.evaluate((main) => main.scrollTop)).toBe(0)
    await go('Inbox')
    await expect(content.getByRole('textbox', { name: 'Draft' })).toHaveValue('Half a sentence')
    await expect.poll(() => content.evaluate((main) => Math.round(main.scrollTop))).toBe(600)
    for (const place of ['inbox', 'report', 'settings']) await expect(instance(place)).toHaveAttribute('data-instance', '1')
  })

  await test.step('the structure of the next place is in the first frame after the press', async () => {
    const first = await page.evaluate(async () => {
      const button = [...document.querySelectorAll('nav button')].find((el) => el.textContent?.trim() === 'Settings') as HTMLElement
      button.click()
      await new Promise((done) => requestAnimationFrame(done))
      const main = document.querySelector('[data-slot="app-shell-content"]')!
      return [...main.querySelectorAll('h1')].filter((h) => h.getBoundingClientRect().height > 0).map((h) => h.textContent)
    })
    expect(first).toEqual(['Settings'])
    await go('Inbox')
  })

  await test.step('auditPlaces finds nothing on Places, in light and dark', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      await setBenchState(page, { scheme })
      await waitFrames(page, 2)
      const report = await page.evaluate(auditPlaces, { limit: 2 })
      expect(report.places).toBe(2)
      expect(report.checked).toEqual(expect.arrayContaining(['place-blank', 'place-late', 'place-kept']))
      expect(report.findings).toEqual([])
      await expect(page.locator('[data-slot="place"][data-current]')).toHaveAttribute('data-place', 'inbox')
    }
    await setBenchState(page, { scheme: 'light' })
    await expectCleanAudit(page)
  })

  await test.step('a web-style switch with a screen that waits for its data is reported', async () => {
    await stage.getByRole('button', { name: 'Use a web-style switch' }).click()
    await expect(page.locator('[data-slot="place"]')).toHaveCount(0)
    const report = await page.evaluate(auditPlaces, { limit: 2 })
    const rules = report.findings.map((finding) => `${finding.rule} ${finding.where}`)
    expect(rules).toEqual(expect.arrayContaining(['place-blank Report', 'place-kept Inbox']))
    await stage.getByRole('button', { name: 'Use Places' }).click()
  })

  await test.step('with nothing prepared, a place is made at its first visit and kept after', async () => {
    await page.reload()
    await expect(page.locator('[data-bench-ready="places"]')).toBeVisible()
    await stage.getByRole('button', { name: 'Prepare none' }).click()
    await expect(telemetry).toContainText('prepare:false')
    await expect(page.locator('[data-slot="place"]')).toHaveCount(1)
    await go('Report')
    await expect(content.getByRole('heading', { name: 'Report', level: 1 })).toBeVisible()
    await go('Inbox')
    await expect(page.locator('[data-slot="place"]')).toHaveCount(2)
    await expect(page.locator('[data-slot="place"][data-place="report"]')).toBeHidden()
  })

  assertNoErrors()
})

test.describe('Places on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the places stay kept through the tabs at the foot and the mobile audit is clean', async ({ page }) => {
    const { assertNoErrors } = await openBench(page, 'places', { fullscreen: true })
    const content = page.locator('[data-slot="app-shell-content"]')
    const tabs = page.locator('[data-slot="bottom-tabs"]')
    await content.getByRole('textbox', { name: 'Draft' }).fill('On the phone')
    await tabs.getByRole('button', { name: 'Settings' }).tap()
    await expect(content.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
    await tabs.getByRole('button', { name: 'Inbox' }).tap()
    await expect(content.getByRole('textbox', { name: 'Draft' })).toHaveValue('On the phone')
    const report = await page.evaluate(auditPlaces, { limit: 2 })
    expect(report.places).toBe(2)
    expect(report.findings).toEqual([])
    await expectCleanAudit(page, { touch: true })
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectCleanAudit(page, { touch: true })
    assertNoErrors()
  })
})
