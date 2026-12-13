// The strip of open documents under what it opens (`DocumentTabs edge="top"`): the chosen tab and the panel above it
// are one piece, and the chosen tab pressed again puts the panel away without moving the strip.
import { expect, test } from 'playwright/test'

test('a tab under its panel hangs from it, and pressed again puts the panel away', async ({ page }) => {
  await page.goto('/?view=layouts#document-tabs')
  const section = page.locator('#document-tabs')
  const live = section.locator('[data-showcase-example]')
  await expect(live.getByRole('tabpanel')).toHaveAccessibleName('Trip to Lisbon')
  await live.getByRole('tab', { name: 'Ideas' }).click()
  const current = live.getByRole('tab', { selected: true })
  await expect(live.getByRole('tabpanel')).toHaveAccessibleName('Ideas')
  await expect(current).toHaveAttribute('aria-controls', (await live.getByRole('tabpanel').getAttribute('id'))!)
  const closed = section.locator('button[aria-expanded="false"]:not([role="tab"])')
  if (await closed.count()) await closed.first().click()
  const sample = page.locator('[data-sample="document-tabs-under"]')
  await sample.scrollIntoViewIfNeeded()
  const panel = sample.locator('[data-sample="document-tabs-panel"]')
  const chosen = sample.locator('[data-slot="document-tab"][data-selected]')
  const box = async (locator: typeof panel) => (await locator.boundingBox())!

  // The first tab: flush with the panel's start, no start corner, and 1px over the panel's bottom line.
  let [sheet, tab] = [await box(panel), await box(chosen)]
  expect(Math.abs(tab.x - sheet.x)).toBeLessThan(1)
  expect(Math.abs(tab.y - (sheet.y + sheet.height - 1))).toBeLessThan(1)
  await expect(chosen.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(1)
  await expect(panel).toHaveCSS('border-end-start-radius', '0px')
  const surface = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
  await expect(chosen).toHaveCSS('background-color', surface)

  // Another tab: both corners curve into the panel's line, and the strip has not moved.
  const tabs = sample.getByRole('tab')
  const before = await box(tabs.nth(2))
  await tabs.nth(1).click()
  await expect(chosen.getByRole('tab')).toHaveAttribute('aria-expanded', 'true')
  await expect(chosen.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(2)
  ;[sheet, tab] = [await box(panel), await box(chosen)]
  expect(tab.x).toBeGreaterThan(sheet.x)
  expect(tab.x + tab.width).toBeLessThan(sheet.x + sheet.width)
  expect(await box(tabs.nth(2))).toEqual(before)

  // Pressed again: no tab is chosen, the panel is gone, the tabs stay where they were.
  await tabs.nth(1).click()
  await expect(panel).toHaveCount(0)
  await expect(chosen).toHaveCount(0)
  await expect(tabs.nth(1)).toHaveAttribute('aria-expanded', 'false')
  expect(await box(tabs.nth(2))).toEqual(before)
  await tabs.nth(1).press('Enter')
  await expect(panel).toBeVisible()
  await tabs.nth(1).press('Space')
  await expect(panel).toHaveCount(0)

  await test.step('the unified frame switches documents in the preview and in the copyable JSX', async () => {
    await page.goto('/?view=layouts#compose')
    await page.getByRole('radio', { name: /^Sheet, one top row/ }).click()
    const frame = page.locator('[data-sample="composed-frame"]')
    await frame.getByRole('tab', { name: 'Contract' }).click()
    await expect(frame.getByRole('region', { name: 'Electricity contract' })).toBeVisible()
    await page.getByRole('button', { name: 'The code of this frame' }).click()
    const code = page.locator('[data-sample="composed-code"]')
    await expect(code).toContainText("{doc === 'tasks' ? (")
    await expect(code).toContainText('Electricity contract')
    await frame.getByRole('tab').first().click()
    await expect(frame.getByRole('heading', { name: 'Electricity contract' })).toHaveCount(0)
  })
})
