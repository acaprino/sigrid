// Focus and dismissal in real browser layers.
import { expect, test } from 'playwright/test'

test('dialogs take keyboard focus and return it to their openers on Escape', async ({ page }) => {
  await page.goto('/?view=components#overlays')
  await page.getByRole('button', { name: 'More examples' }).click()
  const opener = page.getByRole('button', { name: 'Dialog', exact: true })
  await opener.click()

  const dialog = page.getByRole('dialog', { name: 'Rename the folder' })
  const name = dialog.getByRole('textbox', { name: 'Name' })
  await expect(name).toBeFocused()
  await name.fill('Renamed contracts')
  await name.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Rename' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(name).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()

  for (const { animated, reducedMotion } of [
    { animated: true, reducedMotion: 'no-preference' },
    { animated: false, reducedMotion: 'no-preference' },
    { animated: true, reducedMotion: 'reduce' },
  ] as const) {
    await test.step(`Lightbox with animated=${animated} and prefers-reduced-motion=${reducedMotion}`, async () => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(`/?view=assemblies&animated=${animated ? '1' : '0'}#lightbox`)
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

test('a long dialog scrolls its message under a fixed title and buttons, and moves by its title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await page.goto('/?view=components#overlays')
  await page.getByRole('button', { name: 'More examples' }).click()
  await page.getByRole('button', { name: 'Dialog with a long message' }).click()

  const dialog = page.getByRole('dialog', { name: 'Replace the synced folder?' })
  const replace = dialog.getByRole('button', { name: 'Replace' })
  const close = dialog.getByRole('button', { name: 'Close' })
  await expect(replace).toBeInViewport({ ratio: 1 })
  await expect(close).toBeInViewport({ ratio: 1 })
  const body = dialog.locator('[data-slot="dialog-body"]')
  await body.evaluate((node) => node.scrollTo(0, node.scrollHeight))
  await expect(dialog.getByText('Change 14:')).toBeInViewport()
  await expect(replace).toBeInViewport({ ratio: 1 })
  await expect(close).toBeInViewport({ ratio: 1 })

  const title = dialog.getByRole('heading', { name: 'Replace the synced folder?' })
  const before = (await dialog.boundingBox())!
  const grip = (await title.boundingBox())!
  await page.mouse.move(grip.x + 10, grip.y + 5)
  await page.mouse.down()
  await page.mouse.move(grip.x - 90, grip.y + 45, { steps: 4 })
  await page.mouse.up()
  const after = (await dialog.boundingBox())!
  expect(Math.round(after.x - before.x)).toBe(-100)
  expect(Math.round(after.y - before.y)).toBe(40)
  // It is held inside the window: dragged far up, its top stops at the edge.
  await page.mouse.move(grip.x - 90, grip.y + 45)
  await page.mouse.down()
  await page.mouse.move(grip.x - 90, grip.y - 2000, { steps: 4 })
  await page.mouse.up()
  expect(Math.round((await dialog.boundingBox())!.y)).toBe(0)
  await expect(replace).toBeInViewport({ ratio: 1 })

  await close.click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Dialog with a long message' }).click()
  expect(Math.round((await dialog.boundingBox())!.x)).toBe(Math.round(before.x))
})

test('a non-modal dialog leaves actions on the page available', async ({ page }) => {
  await page.goto('/?view=components#overlays')
  await page.getByRole('button', { name: 'More examples' }).click()
  await page.getByRole('button', { name: 'Open a non-modal dialog' }).click()

  const dialog = page.getByRole('dialog', { name: 'Folder information' })
  await expect(dialog).toHaveAttribute('aria-modal', 'false')
  const ready = page.getByRole('button', { name: 'Mark folder ready' })
  await ready.click()
  await expect(ready).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog).toBeVisible()
})

test('a nested picker keeps its dialog theme, paints above it and has a forced-colors edge', async ({ page }) => {
  await page.goto('/?view=components&scheme=light#overlays')
  await page.getByRole('button', { name: 'More examples' }).click()
  await page.getByRole('button', { name: 'Assign to project' }).click()
  const dialog = page.getByRole('dialog', { name: 'Project assignment' })
  const trigger = dialog.getByRole('button', { name: 'Project' })
  await trigger.click()

  const popup = page.locator('[data-slot="searchable-select-content"]')
  const option = popup.getByRole('option', { name: 'Contracts' })
  await expect(option).toBeVisible()
  await expect(popup).toHaveCSS('background-color', 'rgb(34, 34, 34)')
  await expect(popup).toHaveCSS('border-radius', '14px')
  const dialogPositioner = page.locator('[data-slot="dialog-positioner"]').filter({ has: dialog })
  const dialogLayer = await dialogPositioner.evaluate((node) => Number(getComputedStyle(node).zIndex))
  await expect.poll(() => popup.evaluate((node) => Number(getComputedStyle(node.parentElement!).zIndex))).toBeGreaterThan(dialogLayer)

  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(dialog).toBeVisible()

  await page.emulateMedia({ forcedColors: 'active' })
  await trigger.click()
  await expect(popup).toHaveCSS('border-top-width', '1px')
  await option.click()
  await expect(trigger).toContainText('Contracts')
  await expect(dialog).toBeVisible()
})

test.describe('narrow dialog', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('a wide dialog stays usable at 390px', async ({ page }) => {
    await page.goto('/?view=components#overlays')
    await page.getByRole('button', { name: 'More examples' }).tap()
    await page.getByRole('button', { name: 'Dialog xl' }).tap()

    const dialog = page.getByRole('dialog', { name: 'Choose a folder' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await dialog.getByRole('textbox', { name: 'Search folders' }).fill('Invoices')
    await dialog.getByRole('button', { name: 'Done' }).tap()
    await expect(dialog).toBeHidden()

    await page.setViewportSize({ width: 700, height: 800 })
    await page.getByRole('button', { name: 'Dialog xl' }).click()
    await expect(dialog).toBeVisible()
    const midBox = (await dialog.boundingBox())!
    expect(midBox.x).toBeGreaterThanOrEqual(12)
    expect(700 - (midBox.x + midBox.width)).toBeGreaterThanOrEqual(12)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
})
