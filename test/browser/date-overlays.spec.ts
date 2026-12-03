// Date fields fit short windows and open in a nested layer on a phone.
import { expect, test } from 'playwright/test'

test('a calendar in a short desktop window keeps its scroll and Done action within reach', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 330 })
  await page.goto('/?view=components#date')
  await page.getByRole('button', { name: 'More examples' }).click()
  const trigger = page.locator('[data-open-target="datetime"]').getByRole('button')
  await trigger.click()

  const calendar = page.getByRole('application', { name: 'Calendar' })
  const main = page.getByRole('main')
  await expect(calendar).toBeInViewport({ ratio: 0.99 })
  const pageTop = await main.evaluate((element) => element.scrollTop)
  const calendarTop = await calendar.evaluate((element) => element.scrollTop)
  await calendar.hover()
  await page.mouse.wheel(0, 1000)
  await expect.poll(() => calendar.evaluate((element) => element.scrollTop)).toBeGreaterThan(calendarTop)
  await page.mouse.wheel(0, 1000)

  const done = calendar.getByRole('button', { name: 'Done' })
  await expect(done).toBeInViewport()
  expect(await main.evaluate((element) => element.scrollTop)).toBe(pageTop)
  await done.click()
  await expect(calendar).toBeHidden()
  await expect(trigger).toBeFocused()
})

test.describe('phone calendar in a sheet', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the calendar receives taps and each Escape closes only its own layer', async ({ page }) => {
    await page.goto('/?view=foundations#motion-surfaces')
    const sheetTrigger = page.getByRole('button', { name: 'A sheet at the foot' })
    await sheetTrigger.tap()
    const sheet = page.getByRole('dialog', { name: 'A sheet' })
    const dateTrigger = sheet.getByRole('button', { name: 'Due date' })
    await dateTrigger.tap()

    const calendar = page.getByRole('application', { name: 'Calendar' })
    await expect(calendar).toBeInViewport({ ratio: 0.99 })
    await page.keyboard.press('Escape')
    await expect(calendar).toBeHidden()
    await expect(sheet).toBeVisible()
    await expect(dateTrigger).toBeFocused()

    await dateTrigger.tap()
    await calendar.locator('button[data-part="table-cell-trigger"][data-view="day"][data-focus]').tap()
    await expect(calendar).toBeHidden()
    await expect(dateTrigger).not.toContainText('No date')
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(sheetTrigger).toBeFocused()
  })
})
