// Remaining Lightbox browser check (Dialog tests migrated to `test/browser/components/dialog.spec.ts`).
// Retire this file once `test/browser/components/lightbox.spec.ts` lands.
import { expect, test } from 'playwright/test'

test('lightbox takes keyboard focus, animates return flight and restores opener focus on Escape', async ({ page }) => {
  for (const { animated, reducedMotion } of [
    { animated: true, reducedMotion: 'no-preference' },
    { animated: false, reducedMotion: 'no-preference' },
    { animated: true, reducedMotion: 'reduce' },
  ] as const) {
    await test.step(`Lightbox with animated=${animated} and prefers-reduced-motion=${reducedMotion}`, async () => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(`/?view=components&animated=${animated ? '1' : '0'}#lightbox`)
      const thumbnail = page.getByRole('button', { name: 'Open: A hill under a morning sun' })
      await thumbnail.press('Enter')

      const lightbox = page.getByRole('dialog', { name: 'Photos of the site' })
      await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
      await expect(page.getByRole('tooltip', { name: 'Next picture' })).toBeHidden()
      const pictureInFlight = page.locator('img[aria-hidden="true"][style*="position: fixed"]')
      if (animated && reducedMotion === 'no-preference') {
        // Freeze the return flight so we can inspect it after the dialog's own layer has left.
        await expect(pictureInFlight).toHaveCount(0)
        await page.evaluate(() => {
          const animate = HTMLImageElement.prototype.animate
          HTMLImageElement.prototype.animate = function (keyframes, options) {
            const movement = animate.call(this, keyframes, options)
            if (this.getAttribute('aria-hidden') === 'true') {
              movement.pause()
              HTMLImageElement.prototype.animate = animate
            }
            return movement
          }
        })
      }
      await page.keyboard.press('Escape')
      await expect(page.locator('[data-lightbox]')).toHaveCount(0)
      await expect(thumbnail).toBeFocused()
      if (animated && reducedMotion === 'no-preference') {
        await expect(pictureInFlight).toBeVisible()
        await pictureInFlight.evaluate((element) => element.getAnimations()[0]?.finish())
      }
      await expect(pictureInFlight).toHaveCount(0)
    })
  }
})
