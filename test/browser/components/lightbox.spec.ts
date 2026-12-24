// Per-component Playwright E2E suite for `Lightbox` (inline data-URI media, keyboard & pointer navigation,
// captions & live counter, all 3 motion modes & return flight, resizing & adaptivity, mobile touch, light/dark/RTL audit).
// Supersedes `test/browser/overlays.spec.ts`.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

type FlightPatchWindow = Window & {
  __restoreLightboxAnimate?: (() => void) | undefined
}

const FLIGHT_PROXY_SELECTOR = 'img[aria-hidden="true"][style*="position: fixed"]'

test('Lightbox keyboard, pointer navigation, resizing and adaptivity', async ({ page }) => {
  const externalRequests: string[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return
    const { hostname, pathname } = new URL(url)
    const isLocal = hostname === '127.0.0.1' || hostname === 'localhost'
    const isRasterImage = /\.(png|jpe?g|webp|avif|gif)$/i.test(pathname)
    if (!isLocal || isRasterImage) externalRequests.push(url)
  })

  const { stage, assertNoErrors } = await openBench(page, 'lightbox')
  const telemetry = stage.getByTestId('lightbox-telemetry')
  const thumb1 = stage.getByRole('button', { name: 'Open: A hill under a morning sun' })
  const thumb3 = stage.getByRole('button', { name: 'Open: The hill at night' })
  const lightbox = page.getByRole('dialog', { name: 'Photos of the site' })

  await test.step('inline SVG thumbnails load without network fetches; keyboard Enter opens, arrows navigate and Escape restores focus', async () => {
    const thumbImages = stage.locator('button img')
    await expect(thumbImages).toHaveCount(3)
    const thumbMeta = await thumbImages.evaluateAll((imgs) =>
      imgs.map((el) => {
        const img = el as HTMLImageElement
        return { isSvgDataUri: img.src.startsWith('data:image/svg+xml,'), naturalWidth: img.naturalWidth }
      }),
    )
    for (const meta of thumbMeta) {
      expect(meta.isSvgDataUri).toBe(true)
      expect(meta.naturalWidth).toBeGreaterThan(0)
    }

    await page.keyboard.press('Tab')
    await expect(thumb1).toBeFocused()
    await expect(thumb1).toHaveCSS('outline-style', 'solid')
    await thumb1.press('Enter')

    await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
    await expect(page.getByRole('tooltip', { name: 'Next picture' })).toBeHidden()
    await expect(telemetry).toContainText('open:true index:0 picture:p1')

    const count = lightbox.locator('[data-slot="lightbox-count"]')
    const prevBtn = lightbox.getByRole('button', { name: 'Previous picture' })
    const nextBtn = lightbox.getByRole('button', { name: 'Next picture' })
    const activeImg = lightbox.locator('[data-slot="lightbox-figure"] img')

    await expect(count).toHaveAttribute('role', 'status')
    await expect(count).toHaveText('1 of 3')
    await expect(activeImg).toHaveAttribute('alt', 'A hill under a morning sun')
    await expect(lightbox.locator('figcaption')).toHaveText('The site from the north, in the morning.')
    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeEnabled()

    const prevBox0 = (await prevBtn.boundingBox())!
    const nextBox0 = (await nextBtn.boundingBox())!

    // ArrowLeft clamps at the start of the set.
    await page.keyboard.press('ArrowLeft')
    await expect(count).toHaveText('1 of 3')

    // ArrowRight moves to the captionless middle slide while keeping action buttons stationary (R14).
    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('2 of 3')
    await expect(activeImg).toHaveAttribute('alt', 'The same hill at sunset')
    await expect(lightbox.locator('figcaption')).toHaveCount(0)
    await expect(prevBtn).toBeEnabled()
    await expect(nextBtn).toBeEnabled()
    await expect(telemetry).toContainText('open:true index:1 picture:p2')

    const prevBox1 = (await prevBtn.boundingBox())!
    const nextBox1 = (await nextBtn.boundingBox())!
    expect(Math.abs(prevBox1.x - prevBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(prevBox1.y - prevBox0.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.x - nextBox0.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(nextBox1.y - nextBox0.y)).toBeLessThanOrEqual(1)

    // ArrowRight reaches the last slide, disables Next, and clamps on further ArrowRight.
    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 3')
    await expect(activeImg).toHaveAttribute('alt', 'The hill at night')
    await expect(lightbox.locator('figcaption')).toHaveText('After the lights were set.')
    await expect(prevBtn).toBeEnabled()
    await expect(nextBtn).toBeDisabled()

    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 3')

    // ArrowLeft returns to slide 2.
    await page.keyboard.press('ArrowLeft')
    await expect(count).toHaveText('2 of 3')

    // Escape closes the Lightbox and restores focus to the opener thumbnail.
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-lightbox]')).toHaveCount(0)
    await expect(telemetry).toContainText('open:false')
    await expect(thumb1).toBeFocused()
  })

  await test.step('pointer click opens at the clicked thumbnail, button clicks navigate, Close restores focus, and no-origin open works', async () => {
    await thumb3.click()
    await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
    const count = lightbox.locator('[data-slot="lightbox-count"]')
    const prevBtn = lightbox.getByRole('button', { name: 'Previous picture' })
    const nextBtn = lightbox.getByRole('button', { name: 'Next picture' })

    await expect(count).toHaveText('3 of 3')
    await expect(lightbox.locator('figcaption')).toHaveText('After the lights were set.')
    await expect(nextBtn).toBeDisabled()

    await prevBtn.click()
    await expect(count).toHaveText('2 of 3')
    await prevBtn.click()
    await expect(count).toHaveText('1 of 3')
    await expect(prevBtn).toBeDisabled()
    await expect(lightbox.locator('figcaption')).toHaveText('The site from the north, in the morning.')

    await lightbox.getByRole('button', { name: 'Close' }).click()
    await expect(page.locator('[data-lightbox]')).toHaveCount(0)
    await expect(thumb3).toBeFocused()

    // Opening via a regular button without thumbnail origin also focuses heading and restores focus on Escape.
    const galleryBtn = stage.getByRole('button', { name: 'Open gallery' })
    await galleryBtn.click()
    await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
    await expect(count).toHaveText('1 of 3')
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-lightbox]')).toHaveCount(0)
    await expect(galleryBtn).toBeFocused()
  })

  await test.step('open Lightbox adapts across live viewport resizes preserving slide index, passes light/dark/RTL audit, and closed stage sweeps cleanly', async () => {
    await thumb1.click()
    const count = lightbox.locator('[data-slot="lightbox-count"]')
    // Each arrow waits for the slide the one before it showed: a key pressed while the lightbox opens can be lost.
    await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
    await expect(count).toHaveText('1 of 3')
    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('2 of 3')
    await page.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 3')

    const activeImg = lightbox.locator('[data-slot="lightbox-figure"] img')
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp)
      await waitFrames(page, 2)
      await expect(lightbox).toBeVisible()
      await expect(lightbox).toBeInViewport({ ratio: 1 })
      await expect(count).toHaveText('3 of 3')
      await expect(lightbox.locator('figcaption')).toHaveText('After the lights were set.')
      await expect(telemetry).toContainText('open:true index:2 picture:p3')

      const dialogBox = (await lightbox.boundingBox())!
      const imgBox = (await activeImg.boundingBox())!
      expect(dialogBox.x).toBeGreaterThanOrEqual(0)
      expect(dialogBox.y).toBeGreaterThanOrEqual(0)
      expect(dialogBox.x + dialogBox.width).toBeLessThanOrEqual(vp.width + 1)
      expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(vp.height + 1)
      expect(imgBox.width).toBeGreaterThan(0)
      expect(imgBox.height).toBeGreaterThan(0)
      expect(imgBox.x).toBeGreaterThanOrEqual(dialogBox.x - 1)
      expect(imgBox.x + imgBox.width).toBeLessThanOrEqual(dialogBox.x + dialogBox.width + 1)
      expect(imgBox.y).toBeGreaterThanOrEqual(dialogBox.y - 1)
      expect(imgBox.y + imgBox.height).toBeLessThanOrEqual(dialogBox.y + dialogBox.height + 1)

      const docOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(docOverflow).toBeLessThanOrEqual(1)
    }

    // Light, dark and RTL cleanliness while Lightbox is open.
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await expect(lightbox).toBeInViewport({ ratio: 1 })
    const prevBoxRtl = (await lightbox.getByRole('button', { name: 'Previous picture' }).boundingBox())!
    const nextBoxRtl = (await lightbox.getByRole('button', { name: 'Next picture' }).boundingBox())!
    expect(prevBoxRtl.x).toBeLessThan(nextBoxRtl.x)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-lightbox]')).toHaveCount(0)
    await expect(thumb1).toBeFocused()

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 260],
    })
  })

  expect(externalRequests, 'Unexpected external or raster image requests').toEqual([])
  assertNoErrors()
})

test('Lightbox takes keyboard focus, animates return flight and restores opener focus across all 3 motion modes', async ({ page }) => {
  const pauseFlight = async () => {
    await page.evaluate(() => {
      const win = window as FlightPatchWindow
      win.__restoreLightboxAnimate?.()
      const animate = HTMLImageElement.prototype.animate
      const restore = () => {
        HTMLImageElement.prototype.animate = animate
        win.__restoreLightboxAnimate = undefined
      }
      win.__restoreLightboxAnimate = restore
      HTMLImageElement.prototype.animate = function (keyframes, options) {
        const movement = animate.call(this, keyframes, options)
        if (this.getAttribute('aria-hidden') === 'true') {
          movement.pause()
          restore()
        }
        return movement
      }
    })
  }

  const restoreFlight = async () => {
    await page.evaluate(() => {
      ;(window as FlightPatchWindow).__restoreLightboxAnimate?.()
    })
  }

  for (const { animated, reducedMotion } of [
    { animated: true, reducedMotion: 'no-preference' },
    { animated: false, reducedMotion: 'no-preference' },
    { animated: true, reducedMotion: 'reduce' },
  ] as const) {
    await test.step(`Lightbox with animated=${animated} and prefers-reduced-motion=${reducedMotion}`, async () => {
      await page.emulateMedia({ reducedMotion })
      const { assertNoErrors } = await openBench(page, 'lightbox', { motion: animated ? 'premium' : 'off' })
      const thumbnail = page.getByRole('button', { name: 'Open: A hill under a morning sun' })
      await thumbnail.press('Enter')

      const lightbox = page.getByRole('dialog', { name: 'Photos of the site' })
      await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
      await expect(page.getByRole('tooltip', { name: 'Next picture' })).toBeHidden()

      const pictureInFlight = page.locator(FLIGHT_PROXY_SELECTOR)
      const activeImg = lightbox.locator('[data-slot="lightbox-figure"] img')
      await expect.poll(() => activeImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
      await waitFrames(page, 2)
      await expect(pictureInFlight).toHaveCount(0)
      await expect(activeImg).toHaveCSS('opacity', '1')

      // Freeze any return-flight animation so we can inspect it after the dialog layer unmounts.
      await pauseFlight()

      await page.keyboard.press('Escape')
      await expect(page.locator('[data-lightbox]')).toHaveCount(0)
      await expect(thumbnail).toBeFocused()

      if (animated && reducedMotion === 'no-preference') {
        await expect(pictureInFlight).toBeVisible()
        await pictureInFlight.evaluate((element) => element.getAnimations()[0]?.finish())
        await expect(pictureInFlight).toHaveCount(0)
        await expect(thumbnail.locator('img')).toHaveCSS('opacity', '1')

        // Navigating to a different picture before Escape skips return flight while still restoring opener focus.
        await thumbnail.press('Enter')
        await expect(lightbox.getByRole('heading', { name: 'Photos of the site' })).toBeFocused()
        await waitFrames(page, 2)
        await expect(pictureInFlight).toHaveCount(0)
        await page.keyboard.press('ArrowRight')
        await expect(lightbox.locator('[data-slot="lightbox-count"]')).toHaveText('2 of 3')
        await pauseFlight()
        await page.keyboard.press('Escape')
        await expect(page.locator('[data-lightbox]')).toHaveCount(0)
        await expect(thumbnail).toBeFocused()
        await expect(pictureInFlight).toHaveCount(0)
      } else {
        await expect(pictureInFlight).toHaveCount(0)
      }

      await restoreFlight()
      assertNoErrors()
    })
  }
})

test.describe('Lightbox on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap open, next, close, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'lightbox')
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    const thumb1 = stage.getByRole('button', { name: 'Open: A hill under a morning sun' })
    await thumb1.tap()

    const lightbox = page.getByRole('dialog', { name: 'Photos of the site' })
    const count = lightbox.locator('[data-slot="lightbox-count"]')
    await expect(lightbox).toBeInViewport({ ratio: 1 })
    await expect(count).toHaveText('1 of 3')
    await expectCleanAudit(page, { touch: true })

    await lightbox.getByRole('button', { name: 'Next picture' }).tap()
    await expect(count).toHaveText('2 of 3')
    await expectTouchTargets(lightbox, 44)

    await lightbox.getByRole('button', { name: 'Next picture' }).tap()
    await expect(count).toHaveText('3 of 3')
    await expect(lightbox.locator('figcaption')).toHaveText('After the lights were set.')

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expect(lightbox).toBeInViewport({ ratio: 1 })
    await expectCleanAudit(page, { touch: true })

    await lightbox.getByRole('button', { name: 'Close' }).tap()
    await expect(page.locator('[data-lightbox]')).toHaveCount(0)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
