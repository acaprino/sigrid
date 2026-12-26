// One set of rows, readable in a wide table and a narrow container in both directions.
import { expect, test } from 'playwright/test'
import { openBench, expectCleanAudit, expectNoHorizontalOverflow, setStageWidth, setBenchState } from '../helpers/component-contract'

test('A comparison labels each amount at the available width', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'comparison-list')
  const table = stage.getByRole('table', { name: 'One night for two' })
  await expect(table.getByRole('columnheader')).toHaveCount(3)
  await expect(table.getByText('Not available')).toBeVisible()
  await expect(table).toContainText('Hotel receives €12.50 less')
  const label = table.locator('tbody').getByText('Guest pays').first()
  for (const width of [720, 360, 240, 720]) {
    await setStageWidth(page, width)
    await setBenchState(page, { scheme: width === 240 ? 'dark' : 'light', dir: width === 240 ? 'rtl' : 'ltr' })
    if (width === 720) await expect(label).toBeHidden()
    else await expect(label).toBeVisible()
    await expectNoHorizontalOverflow(table)
  }
  await expectCleanAudit(page)
  assertNoErrors()
})
