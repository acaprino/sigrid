// The installed search result opens the skill prompt and links to the actual diagrams.
import { expect, test } from 'playwright/test'

test('the repository guide links its C4 prompt to the diagram showcase', async ({ page }) => {
  await page.goto('/?view=agents#agents-diagrams')
  const guide = page.locator('#agents-diagrams')
  await expect(page.getByRole('tab', { name: 'Reference' })).toHaveAttribute('aria-selected', 'true')
  await expect(guide.getByRole('heading', { name: 'Document a repository' })).toBeVisible()
  await expect(guide.locator('pre')).toContainText('sigrid-diagrams')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => guide.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await guide.getByRole('link', { name: '21 example diagrams' }).click()
  await expect(page.locator('[data-sample="diagram"] svg[data-slot="diagram-notation"]')).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog')
  await palette.getByRole('combobox').fill('sigrid-diagrams')
  await palette.getByRole('option', { name: /Document a repository with sigrid-diagrams/ }).click()
  await expect(guide).toBeVisible()
  await expect(page).toHaveURL(/#agents-diagrams$/)
})
