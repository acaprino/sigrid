// System Playwright E2E suite for all built-in Sigrid ThemePresets + Base:
// verifies distinct computed surfaces/radii/typography, zero state loss on live theme swaps,
// and clean `auditPage` + zero overflow across all themes × light/dark × desktop (1440px) & phone (390px) + RTL.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

const ALL_THEMES = [
  'base',
  'dreamdiver',
  'neotokyo',
  'margin',
  'kinetic',
  'ashfall',
  'meridian',
  'brera',
  'andante',
  'velina',
  'lume',
  'office-pro',
] as const

test('all themes + base apply distinct tokens, preserve live state, and pass desktop light/dark/RTL audit', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'themes')
  const titleInput = stage.getByRole('textbox', { name: 'Project title' })
  const card = stage.getByTestId('theme-card')

  // Mutate live form + tab state once, then verify it survives switching across every theme and scheme.
  await titleInput.fill('Preserved across all themes')
  await stage.getByRole('tab', { name: 'Metrics' }).click()
  await expect(stage.getByText('142 ms')).toBeVisible()

  const inherited = stage.getByRole('button', { name: 'Copy inbox name' }).locator('..')
  const visible = stage.getByRole('button', { name: 'Copy settings name' }).locator('..')
  const delivery = stage.getByRole('button', { name: /^Delivery/ })
  await page.mouse.move(0, 0)
  const measuredRadii = new Map<string, string>()
  const measuredFonts = new Map<string, string>()
  const measuredHeadingFonts = new Map<string, string>()
  const heading = stage.getByRole('heading', { level: 1 })

  for (const theme of ALL_THEMES) {
    await test.step(`theme=${theme} light & dark desktop audit`, async () => {
      await setBenchState(page, { theme, scheme: 'light', dir: 'ltr' })
      await waitFrames(page, 2)

      // A theme changes the presentation while the row stays open. Explicit props win.
      const contextual = theme === 'ashfall' || theme === 'office-pro'
      const summaryWhenClosed = theme === 'meridian' || theme === 'office-pro'
      await expect(inherited).toHaveCSS('opacity', contextual ? '0' : '1')
      await expect(visible).toHaveCSS('opacity', '1')
      await expect(delivery).toHaveAttribute('aria-expanded', 'true')
      await expect(delivery).toHaveAccessibleName(summaryWhenClosed ? 'Delivery' : 'Delivery Daily')
      await expect(stage.getByRole('button', { name: 'Archive 30 days' })).toBeVisible()
      if (contextual) {
        await stage.getByRole('button', { name: 'Inbox', exact: true }).focus()
        await expect(inherited).toHaveCSS('opacity', '1')
        await titleInput.focus()
        await expect(inherited).toHaveCSS('opacity', '0')
      }
      if (summaryWhenClosed) {
        await delivery.press('Enter')
        await expect(delivery).toHaveAccessibleName('Delivery Daily')
        await delivery.press('Space')
        await expect(delivery).toHaveAccessibleName('Delivery')
      }

      // Live state survives every theme swap.
      await expect(titleInput).toHaveValue('Preserved across all themes')
      await expect(stage.getByText('142 ms')).toBeVisible()

      const radius = await card.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
      const font = await stage.evaluate((el) => getComputedStyle(el).fontFamily)
      const headingFont = await heading.evaluate((el) => getComputedStyle(el).fontFamily)
      measuredRadii.set(theme, radius)
      measuredFonts.set(theme, font)
      measuredHeadingFonts.set(theme, headingFont)

      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page)

      await setBenchState(page, { theme, scheme: 'dark', dir: 'ltr' })
      await waitFrames(page, 2)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page)
    })
  }

  // Contrasting theme identities must actually render distinct radii and font stacks
  // (hinted body families across System / IBM Plex Sans / Nunito, plus distinct heading faces).
  expect(measuredRadii.get('margin')).toBe('0px')
  expect(parseFloat(measuredRadii.get('dreamdiver') ?? '0')).toBeGreaterThan(0)
  expect(new Set(measuredFonts.values()).size).toBeGreaterThanOrEqual(3)
  expect(new Set(measuredHeadingFonts.values()).size).toBeGreaterThanOrEqual(6)

  // RTL check on contrasting themes (standard, HUD, boardroom serif, mobile wellness).
  for (const theme of ['dreamdiver', 'neotokyo', 'brera', 'kinetic', 'lume', 'office-pro'] as const) {
    await setBenchState(page, { theme, scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)
  }

  await test.step('the comparison keeps one draft and applies overrides only to the sample', async () => {
    await page.goto('/?view=components#adaptive-details')
    const demo = page.locator('[data-showcase-example="adaptive-details"]')
    const sample = demo.locator('[data-sample="adaptive-details"]')
    const action = sample.getByRole('button', { name: 'Copy report title' }).locator('..')
    const recipient = sample.getByRole('textbox', { name: 'Recipient' })
    const toggle = demo.getByRole('switch', { name: 'Keep both visible' }).locator('..')
    const panel = sample.getByRole('button', { name: /^Delivery/ })
    await recipient.fill('editor@example.com')
    await expect(panel).toHaveAccessibleName('Delivery editor@example.com')
    await demo.getByText('Ashfall', { exact: true }).click()
    await expect(action).toHaveCSS('opacity', '0')
    await sample.getByText('Weekly report').hover()
    await expect(action).toHaveCSS('opacity', '1')
    await toggle.click()
    await expect(action).toHaveCSS('opacity', '1')
    await demo.getByText('Meridian', { exact: true }).click()
    await expect(panel).toHaveAccessibleName('Delivery editor@example.com')
    await toggle.click()
    await expect(panel).toHaveAccessibleName('Delivery')
    await panel.press('Enter')
    await expect(panel).toHaveAccessibleName('Delivery editor@example.com')
    await panel.press('Space')
    await demo.getByText('Base', { exact: true }).click()
    await expect(panel).toHaveAccessibleName('Delivery editor@example.com')
    await expect(recipient).toHaveValue('editor@example.com')
    await expect(action).toHaveCSS('opacity', '1')
    await expectNoHorizontalOverflow(demo)
  })
  assertNoErrors()
})

test.describe('All themes on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('every theme passes 390px touch audit and zero overflow in light and dark', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'themes')

    for (const theme of ALL_THEMES) {
      await test.step(`mobile theme=${theme}`, async () => {
        await setBenchState(page, { theme, scheme: 'light', dir: 'ltr' })
        await waitFrames(page, 2)
        await expectNoHorizontalOverflow(stage)
        await expect(stage.getByRole('button', { name: 'Copy inbox name' }).locator('..')).toHaveCSS('opacity', '1')
        await expectCleanAudit(page, { touch: true })

        await setBenchState(page, { theme, scheme: 'dark', dir: 'ltr' })
        await waitFrames(page, 2)
        await expectNoHorizontalOverflow(stage)
        await expectCleanAudit(page, { touch: true })
      })
    }

    await test.step('the comparison keeps touch actions visible', async () => {
      await page.goto('/?view=components#adaptive-details')
      const demo = page.locator('[data-showcase-example="adaptive-details"]')
      await demo.getByText('Ashfall', { exact: true }).tap()
      await expect(demo.getByRole('button', { name: 'Copy report title' }).locator('..')).toHaveCSS('opacity', '1')
      await demo.getByText('Meridian', { exact: true }).tap()
      const email = 'recipient.with.a.long.name@company.example.com'
      await demo.getByRole('textbox', { name: 'Recipient' }).fill(email)
      const delivery = demo.getByRole('button', { name: 'Delivery' })
      await delivery.tap()
      await expect(delivery).toHaveAccessibleName('Delivery ' + email)
      await page.setViewportSize({ width: 320, height: 844 })
      const label = delivery.locator('[data-slot="disclosure-label"]')
      await expect(label).toBeVisible()
      expect(await label.evaluate(el => el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1)).toBe(true)
      await expectNoHorizontalOverflow(demo)
    })
    assertNoErrors()
  })
})
