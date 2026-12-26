// System Playwright E2E suite for Sigrid's OKLCH Color System:
// live seed switching, all 4 wheel harmonies, all 3 vividness tones, light/dark contrast via auditPage,
// ColorPicker + ColorMatch + Swatches interaction, forced-colors resilience, resizing and mobile touch.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectSamplesKeepColor,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

const HARMONIES = ['Monochromatic', 'Complementary', 'Analogous', 'Tetradic'] as const
const TONES = ['Calm', 'Balanced', 'Vivid'] as const

test('Color system updates computed tokens and preserves contrast across seeds, harmonies, tones, schemes and forced-colors', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'color-system')
  const telemetry = stage.getByTestId('color-telemetry')
  const primaryBtn = stage.getByTestId('semantic-primary')

  await test.step('Swatches and ColorPicker change brand seed and repaint computed primary background', async () => {
    const initialBg = await primaryBtn.evaluate((el) => getComputedStyle(el).backgroundColor)

    const quickSwatches = stage.getByRole('radiogroup', { name: 'Quick seed swatches' })
    await quickSwatches.locator('[data-slot="radio-group-item"]').nth(1).click()
    await expect.poll(() => primaryBtn.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(initialBg)

    // ColorPicker popover opens, edits hex directly, updates seed and closes cleanly on Escape.
    const pickerTrigger = stage.getByRole('button', { name: /Seed color picker/i })
    // The name is the label's, the colour is said after it: also under a `FormField`, whose label names the card too.
    await expect(pickerTrigger).toHaveAccessibleDescription(await pickerTrigger.locator('[data-slot="color-picker-value"]').textContent() ?? '')
    const folder = stage.getByRole('button', { name: 'Folder colour', exact: true })
    await expect(folder).toHaveAccessibleDescription('#0f766e')
    await folder.click()
    await expect(page.getByRole('dialog', { name: 'Folder colour' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(folder).toBeFocused()
    // A text in place of the code does not hide the colour, and is not said twice.
    await expect(stage.getByRole('button', { name: 'Spot colour: Custom', exact: true })).toHaveAccessibleDescription(/^#[0-9a-f]{6}$/)
    await pickerTrigger.click()
    const hexInput = page.getByRole('textbox', { name: /hex/i })
    await expect(hexInput).toBeVisible()
    await hexInput.fill('#b45309')
    await hexInput.press('Enter')
    await expect(telemetry).toContainText('seed:#b45309')
    await page.keyboard.press('Escape')
    await expect(hexInput).toBeHidden()
  })

  await test.step('all 4 wheel harmonies and all 3 vividness tones pass real browser auditPage contrast in light and dark', async () => {
    const harmonyGroup = stage.getByRole('radiogroup', { name: 'Colour harmony' })
    const toneGroup = stage.getByRole('radiogroup', { name: 'Vividness' })
    const schemeBtn = stage.getByRole('button', { name: /Switch scheme/ })

    for (const scheme of ['light', 'dark'] as const) {
      if (!(await telemetry.textContent())?.includes(`scheme:${scheme}`)) {
        await schemeBtn.click()
        await expect(telemetry).toContainText(`scheme:${scheme}`)
        await waitFrames(page, 2)
      }

      for (const harmony of HARMONIES) {
        await harmonyGroup.getByRole('radio', { name: new RegExp(`^${harmony}`) }).click()
        await expect(telemetry).toContainText(`harmony:${harmony.toLowerCase()}`)
        await waitFrames(page, 2)
        await expectCleanAudit(page)
      }

      for (const tone of TONES) {
        await toneGroup.getByRole('radio', { name: tone, exact: true }).click()
        await waitFrames(page, 2)
        await expectCleanAudit(page)
      }
    }

    // Return to light scheme for forced-colors & responsive sweep.
    await schemeBtn.click()
    await expect(telemetry).toContainText('scheme:light')
  })

  await test.step('forced-colors keeps every sample of a colour: the swatches, the picker and its card, the harmonies', async () => {
    await stage.getByRole('button', { name: /Seed color picker/i }).click()
    const card = page.locator('[data-slot="color-picker-content"]')
    await expect(card).toBeVisible()
    await expect(stage.locator('[data-slot="color-picker-trigger"] [data-color-sample]')).toHaveCount(4)
    expect(await stage.getByRole('radiogroup', { name: 'Colour harmony' }).locator('[data-color-sample]').count()).toBeGreaterThan(4)
    // The colour in the card's field, the four of its tetradic harmony and the eighteen ready to pick.
    await expect(card.locator('[data-color-sample]')).toHaveCount(1 + 4 + 18)
    await expectSamplesKeepColor(page.locator('[data-color-sample]'))
    await page.keyboard.press('Escape')
    await expect(card).toBeHidden()
  })

  await test.step('forced-colors keeps interactive controls visibly outlined', async () => {
    await page.emulateMedia({ forcedColors: 'active' })
    const outlineBtn = stage.getByRole('button', { name: 'Outline action' })
    await expect(outlineBtn).toHaveCSS('border-top-width', '1px')
    await page.emulateMedia({ forcedColors: 'none' })
  })

  await test.step('ColorMatch and semantic surfaces adapt cleanly across viewports, container widths and RTL', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 420, 300],
      preserveState: async () => {
        await expect(telemetry).toContainText('seed:#b45309')
      },
    })
  })

  assertNoErrors()
})

test.describe('Color system on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch picking and mobile contrast audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'color-system')
    const quickSwatches = stage.getByRole('radiogroup', { name: 'Quick seed swatches' })
    await quickSwatches.locator('[data-slot="radio-group-item"]').nth(2).tap()
    await expect(stage.getByTestId('color-telemetry')).not.toContainText('seed:#2563eb')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await stage.getByRole('button', { name: /Switch scheme/ }).tap()
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
