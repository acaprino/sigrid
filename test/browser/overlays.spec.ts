// Focus and dismissal in real browser layers.
import { expect, test } from 'playwright/test'

test('a dialog contains keyboard focus and returns it to its opener on Escape', async ({ page }) => {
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
  })
})
