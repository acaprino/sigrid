// A stable choice, including the key that began outside the visible row.
import { expect, test } from 'playwright/test'
import { expectCleanAudit, expectResponsiveSweep, expectTouchTargets, openBench, setBenchState } from '../helpers/component-contract'

test('key choices skip disabled items and follow reading direction', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'action-keys')
  const radio = (name: string) => stage.getByRole('radio', { name })
  await radio('Linux').focus()
  await page.keyboard.press('ArrowRight')
  await expect(radio('Windows')).toBeChecked()
  await page.keyboard.press('ArrowRight')
  await expect(radio('macOS')).toBeChecked()
  await page.keyboard.press('End')
  await expect(radio('VM')).toBeFocused()
  await expect(radio('Remote')).toBeDisabled()
  await setBenchState(page, { dir: 'rtl' })
  await page.keyboard.press('ArrowRight')
  await expect(radio('macOS')).toBeChecked()
  await expectResponsiveSweep(page, stage, { preserveState: async () => { await expect(radio('macOS')).toBeChecked() } })
  assertNoErrors()
})

test.describe('touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('action-keys supports touch and mirroring', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'action-keys')
    await stage.getByRole('button', { name: /more/ }).tap()
    await page.getByRole('menuitem', { name: 'VM' }).tap()
    await expect(stage.getByRole('radio', { name: 'VM' })).toBeChecked()
    for (const patch of [{ scheme: 'light' }, { scheme: 'dark' }, { dir: 'rtl' }] as const) {
      await setBenchState(page, patch)
      await expectTouchTargets(stage)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
