// Scrollable previews leave room for the focus indicators on their controls.
import { expect, test } from 'playwright/test'

test('scrollable previews keep the swatches and chat composer focus indicators visible', async ({ page }) => {
  const preview = page.getByRole('region', { name: 'Live preview' })
  await test.step('the composer keeps its full focus halo', async () => {
    await page.goto('/?theme=blue-clean&view=assemblies#chat')
    const message = preview.getByRole('textbox', { name: 'Message' })
    await message.click()
    await expect(message).toBeFocused()
    await expect.poll(() => message.evaluate((textarea) => {
      const composer = textarea.closest('form')!
      const viewport = composer.closest('[aria-label="Live preview"]')!
      const field = composer.getBoundingClientRect()
      const clip = viewport.getBoundingClientRect()
      const clearance = Math.min(field.left - clip.left, clip.right - field.right, field.top - clip.top, clip.bottom - field.bottom)
      return getComputedStyle(composer).outlineStyle === 'solid' && clearance >= 4
    })).toBe(true)
  })

  // A bookmark from before the move should open the primitive in its new section.
  await page.goto('/?theme=blue-clean&scheme=light&view=components#swatches')
  await expect(page.getByRole('navigation', { name: 'Showcase navigation' })
    .getByRole('link', { name: 'Primitives', exact: true })).toHaveAttribute('aria-current', 'page')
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
