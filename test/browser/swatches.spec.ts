// The scrollable preview must leave room for the swatch's selection and keyboard focus rings.
import { expect, test } from 'playwright/test'

test('the first and last swatches keep their full keyboard focus outline', async ({ page }) => {
  await page.goto('/?theme=blue-clean&scheme=light&view=components#swatches')
  const preview = page.getByRole('region', { name: 'Live preview' })
  const group = preview.getByRole('radiogroup', { name: 'Color' })

  await group.getByRole('radio', { checked: true }).press('End')
  await expect(group.getByRole('radio', { checked: true })).toHaveAccessibleName('Burgundy')

  const outlineFits = () => preview.evaluate((viewport) => {
    const swatch = viewport.querySelector('[data-slot="radio-group-item"][data-state="checked"]')
    if (!swatch) return false
    const style = getComputedStyle(swatch)
    if (style.outlineStyle === 'none') return false
    const extent = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
    const item = swatch.getBoundingClientRect()
    const bounds = viewport.getBoundingClientRect()
    return item.left - extent >= bounds.left - 0.5
      && item.right + extent <= bounds.right + 0.5
      && item.top - extent >= bounds.top - 0.5
      && item.bottom + extent <= bounds.bottom + 0.5
  })

  await expect.poll(outlineFits).toBe(true)
  await group.getByRole('radio', { checked: true }).press('Home')
  await expect(group.getByRole('radio', { checked: true })).toHaveAccessibleName('Red')
  await expect.poll(outlineFits).toBe(true)
})
