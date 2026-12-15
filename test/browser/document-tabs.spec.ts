// Showcase unified-frame JSX preview check for `#compose`.
// DocumentTabs `edge="top"`, fillets, `onReselect`, keyboard and adaptive coverage migrated to
// `test/browser/components/document-tabs.spec.ts`.
import { expect, test } from 'playwright/test'

test('the unified frame switches documents in the preview and in the copyable JSX', async ({ page }) => {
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
