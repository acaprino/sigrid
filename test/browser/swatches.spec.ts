// Scrollable previews leave room for the focus indicators on their controls, and legacy showcase bookmarks redirect.
// Swatches keyboard/outline/adaptive coverage migrated to `test/browser/components/swatches.spec.ts`.
import { expect, test } from 'playwright/test'

test('scrollable previews keep the chat composer focus indicator visible and legacy #swatches bookmark redirects', async ({ page }) => {
  const preview = page.getByRole('region', { name: 'Live preview' })
  await test.step('the composer keeps its full focus halo and human-in-the-loop chat is visible and searchable', async () => {
    await page.goto('/?theme=blue-clean&view=assemblies#chat')
    const question = 'How should I word the Acme reminder?'
    await expect(preview.getByRole('log').getByText(question, { exact: true })).toBeVisible()
    await expect(preview.locator('[data-slot="chat-status"]')).toHaveText('Your answer is needed: ' + question)
    await expect(preview.getByRole('button', { name: 'Human-in-the-loop text', exact: true })).toBeVisible()
    await expect(preview.getByRole('button', { name: 'Human-in-the-loop choices', exact: true })).toBeVisible()
    await expect(preview.getByRole('button', { name: 'Human-in-the-loop permission', exact: true })).toBeVisible()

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

    await page.getByRole('button', { name: /Search showcase/ }).click()
    const paletteDialog = page.getByRole('dialog')
    await paletteDialog.getByRole('combobox').fill('chat human-in-the-loop')
    await expect(paletteDialog.getByRole('option', { name: /Chat and AI/ })).toBeVisible()
    await page.keyboard.press('Escape')
  })

  // A bookmark from before the move should open the primitive in its new section.
  await page.goto('/?theme=blue-clean&scheme=light&view=components#swatches')
  await expect(page.getByRole('navigation', { name: 'Showcase navigation' })
    .getByRole('link', { name: 'Primitives', exact: true })).toHaveAttribute('aria-current', 'page')
})
