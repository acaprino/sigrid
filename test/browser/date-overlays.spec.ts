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

  test('the mobile calendar keeps focus visible and dismisses each layer separately', async ({ page }) => {
    await test.step('inline calendar inside a padded card stays inside a 390px touch screen', async () => {
      await page.goto('/?view=components#date')
      const calendar = page.locator('#date [data-slot="calendar"]').first()
      await expect(calendar).toBeVisible()
      const box = (await calendar.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(390)
      const next = calendar.getByRole('button', { name: /Next month/i })
      const nextBox = (await next.boundingBox())!
      expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(390)
    })

    await test.step('keyboard focus keeps the full day outline visible in a short phone window', async () => {
      await page.setViewportSize({ width: 390, height: 400 })
      await page.goto('/?view=components&open=datetime#date')

      const calendar = page.getByRole('application', { name: 'Calendar' })
      const day = calendar.getByRole('button', { name: 'Saturday, November 28, 2026' })
      await expect(calendar.getByRole('button', { name: 'Saturday, November 21, 2026' })).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(day).toBeFocused()
      const fits = await day.evaluate((node) => {
        const card = node.closest('[data-slot="date-field-content"]')!
        const cardTop = card.getBoundingClientRect().top + card.clientTop
        const bounds = node.getBoundingClientRect()
        const style = getComputedStyle(node)
        const outset = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
        return style.outlineStyle === 'solid' && outset > 0
          && bounds.top - outset >= cardTop - 0.5
          && bounds.bottom + outset <= cardTop + card.clientHeight + 0.5
      })
      expect(fits).toBe(true)
    })

    await test.step('a calendar in a sheet receives taps and each Escape closes one layer', async () => {
      await page.setViewportSize({ width: 390, height: 844 })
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
})
