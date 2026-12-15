// Scrollable previews leave room for the focus indicators on their controls, and legacy showcase bookmarks redirect.
// Swatches keyboard/outline/adaptive coverage migrated to `test/browser/components/swatches.spec.ts`.
import { expect, test } from 'playwright/test'

test('scrollable previews keep the chat composer focus indicator visible and legacy #swatches bookmark redirects', async ({ page }) => {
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
})
