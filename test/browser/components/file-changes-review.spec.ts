// The review stays with each file as the diff folds, the host re-renders and the available width changes.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getAudioSpy, getInteractionEvents, installAudioSpy, openBench, setBenchState, waitFrames,
} from '../helpers/component-contract'
import { allowClipboard } from '../helpers/engines'
import { expectHeldPress } from '../helpers/press'

test('review patches with keyboard, pointer, copy, revisions and a controlled host', async ({ page, context }) => {
  await allowClipboard(context)
  await installAudioSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'file-changes-review', { sound: true })
  const review = stage.locator('[data-slot="file-changes-review"]').first()
  const first = review.getByRole('button', { name: /^src\/retry/ })
  const second = review.getByRole('button', { name: /default-configuration/ }).first()
  const check = review.getByRole('checkbox', { name: /retry.ts/ })
  const status = review.getByRole('status').filter({ hasText: 'Reviewed' })
  await test.step('old and new line numbers, signed totals, wrap and the original patch', async () => {
    await expect(review).toContainText('2 files changed')
    await expect(review).toContainText('+2−2')
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(second).toHaveAttribute('aria-expanded', 'false')
    await expectHeldPress(second)
    const region = review.locator('pre').first()
    await expect(region.locator('[data-slot="diff-before"]')).toHaveText(['', '18', '', '', '19'])
    await expect(region.locator('[data-slot="diff-after"]')).toHaveText(['', '', '24', '25', '26'])
    await review.getByRole('button', { name: 'Wrap' }).click()
    await expect(region.locator('[data-slot="code-box-text"]').first()).toHaveCSS('white-space', 'pre')
    await review.getByRole('button', { name: 'Copy patch for src/retry.ts' }).click()
    const clipboard = () => page.evaluate(async () => (await navigator.clipboard.readText()).replace(/\r\n/g, '\n'))
    await expect.poll(clipboard).toBe('@@ -18,2 +24,3 @@\n-return 1000\n+const backoff = 250 * 2 ** attempt\n+return Math.min(backoff, 8000)\n }\n')
  })
  await test.step('keyboard toggles and reviewed state survive other files and equivalent renders', async () => {
    await first.focus()
    await page.keyboard.press('Enter')
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Tab')
    await expect(check).toBeFocused()
    expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(() => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false)
    await page.keyboard.press('Space')
    await expect(check).toBeChecked()
    await expect.poll(() => getInteractionEvents(page)).toContainEqual(expect.objectContaining({ source: 'keyboard', tone: 'toggle' }))
    // Audio startup can exceed the late cue cutoff. Check the next toggle on the running context.
    await expect.poll(async () => (await getAudioSpy(page)).contextsCreated).toBe(1)
    const sounds = (await getAudioSpy(page)).oscillatorsStarted
    await page.keyboard.press('Space')
    await expect(check).not.toBeChecked()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(sounds)
    await page.keyboard.press('Space')
    await expect(check).toBeChecked()
    await second.click()
    await expect(review.getByText('-export const delay = 1000')).toBeVisible()
    await expect(stage.getByText('Diff testuale non disponibile')).toBeVisible()
    await stage.locator('[data-slot="checkbox-label"]').filter({ hasText: 'Verificato' }).click()
    await expect(stage.getByRole('checkbox', { name: /logo.png/ })).toBeChecked()
    await expectResponsiveSweep(page, stage, { preserveState: async () => {
      await expect(status).toHaveText('Reviewed 1 / 2')
      await expect(check).toBeChecked()
      await expect(second).toHaveAttribute('aria-expanded', 'true')
    } })
    await stage.getByRole('button', { name: 'New revision' }).click()
    await expect(check).not.toBeChecked()
    await stage.getByRole('button', { name: 'Duplicate path' }).click()
    await expect(stage.getByRole('alert')).toHaveText('Give each file a unique path.')
    await stage.getByRole('button', { name: 'Toggle files' }).click()
    await expect(stage.getByText('No file changes')).toBeVisible()
  })
  assertNoErrors()
})

test.describe('phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('file toggles and review marks remain independent and reachable', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'file-changes-review')
    const file = stage.getByRole('button', { name: /^src\/retry/ })
    await file.tap()
    await stage.locator('[data-slot="checkbox-label"]').first().tap()
    await expect(file).toHaveAttribute('aria-expanded', 'false')
    await expect(stage.getByRole('checkbox').first()).toBeChecked()
    await file.tap()
    for (const scheme of ['light', 'dark'] as const) {
      for (const dir of ['ltr', 'rtl'] as const) {
        await setBenchState(page, { scheme, dir })
        await waitFrames(page)
        await expectNoHorizontalOverflow(stage)
        await expectTouchTargets(stage)
        await expectCleanAudit(page, { touch: true })
      }
    }
    assertNoErrors()
  })
})
