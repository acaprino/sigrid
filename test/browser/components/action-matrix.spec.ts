// Picking two coordinates is separate from activating them.
import { expect, test } from 'playwright/test'
import { expectCleanAudit, expectResponsiveSweep, expectTouchTargets, openBench, setBenchState } from '../helpers/component-contract'

test('inspect offline cells, move across rows and activate just the chosen pair', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'action-matrix')
  const cell = (name: RegExp) => stage.getByRole('gridcell', { name })
  await cell(/Studio · Windows/).click()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(cell(/Library · Remote/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stage.getByRole('status')).toBeEmpty()
  await expect(cell(/Library · Windows/)).toHaveAttribute('aria-selected', 'true')
  await setBenchState(page, { dir: 'rtl' })
  await page.keyboard.press('ArrowLeft')
  await expect(cell(/Library · macOS/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stage.getByRole('status')).toHaveText('Opened Library · macOS')
  await expectResponsiveSweep(page, stage)
  assertNoErrors()
})

test.describe('touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('action-matrix supports touch and mirroring', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'action-matrix')
    await stage.getByRole('gridcell', { name: /Library · Linux/ }).tap()
    await expect(stage.getByRole('gridcell', { name: /Library · Linux/ })).toHaveAttribute('aria-selected', 'true')
    for (const patch of [{ scheme: 'light' }, { scheme: 'dark' }, { dir: 'rtl' }] as const) {
      await setBenchState(page, patch)
      await expectTouchTargets(stage)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
