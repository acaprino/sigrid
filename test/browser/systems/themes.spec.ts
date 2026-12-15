// System Playwright E2E suite for all 9 built-in Sigrid ThemePresets + Base:
// verifies distinct computed surfaces/radii/typography, zero state loss on live theme swaps,
// and clean `auditPage` + zero overflow across all 9 themes × light/dark × desktop (1440px) & phone (390px) + RTL.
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
] as const

test('all 9 themes + base apply distinct tokens, preserve live state, and pass desktop light/dark/RTL audit', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'themes')
  const titleInput = stage.getByRole('textbox', { name: 'Project title' })
  const card = stage.getByTestId('theme-card')

  // Mutate live form + tab state once, then verify it survives switching across every theme and scheme.
  await titleInput.fill('Preserved across all themes')
  await stage.getByRole('tab', { name: 'Metrics' }).click()
  await expect(stage.getByText('142 ms')).toBeVisible()

  const measuredRadii = new Map<string, string>()
  const measuredFonts = new Map<string, string>()

  for (const theme of ALL_THEMES) {
    await test.step(`theme=${theme} light & dark desktop audit`, async () => {
      await setBenchState(page, { theme, scheme: 'light', dir: 'ltr' })
      await waitFrames(page, 2)

      // Live state survives every theme swap.
      await expect(titleInput).toHaveValue('Preserved across all themes')
      await expect(stage.getByText('142 ms')).toBeVisible()

      const radius = await card.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
      const font = await stage.evaluate((el) => getComputedStyle(el).fontFamily)
      measuredRadii.set(theme, radius)
      measuredFonts.set(theme, font)

      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page)

      await setBenchState(page, { theme, scheme: 'dark', dir: 'ltr' })
      await waitFrames(page, 2)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page)
    })
  }

  // Contrasting theme identities must actually render distinct radii and font stacks.
  expect(measuredRadii.get('margin')).toBe('0px')
  expect(parseFloat(measuredRadii.get('dreamdiver') ?? '0')).toBeGreaterThan(0)
  expect(new Set(measuredFonts.values()).size).toBeGreaterThanOrEqual(4)

  // RTL check on contrasting themes (standard, HUD, boardroom serif, mobile wellness).
  for (const theme of ['dreamdiver', 'neotokyo', 'brera', 'kinetic'] as const) {
    await setBenchState(page, { theme, scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)
  }

  assertNoErrors()
})

test.describe('All 9 themes on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('every theme passes 390px touch audit and zero overflow in light and dark', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'themes')

    for (const theme of ALL_THEMES) {
      await test.step(`mobile theme=${theme}`, async () => {
        await setBenchState(page, { theme, scheme: 'light', dir: 'ltr' })
        await waitFrames(page, 2)
        await expectNoHorizontalOverflow(stage)
        await expectCleanAudit(page, { touch: true })

        await setBenchState(page, { theme, scheme: 'dark', dir: 'ltr' })
        await waitFrames(page, 2)
        await expectNoHorizontalOverflow(stage)
        await expectCleanAudit(page, { touch: true })
      })
    }

    assertNoErrors()
  })
})
