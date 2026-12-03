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
  await expect(popup).toHaveCSS('background-color', 'rgb(42, 42, 42)')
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
  })
})
