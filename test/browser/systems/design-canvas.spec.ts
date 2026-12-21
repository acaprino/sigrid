// Compare existing screens and hand a single frame’s notes to a local agent.
import { readFile } from 'node:fs/promises'
import { expect, test } from 'playwright/test'

test('the design canvas compares local screens with Antidraw layouts and scopes a review', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const first = page.locator('[data-preview="frame-1"]')
  const preview = first.frameLocator('iframe')
  const choose = async (label: string, name: RegExp) => {
    await page.getByRole('combobox', { name: label, exact: true }).click()
    await page.getByRole('option', { name }).click()
  }
  await page.goto('/canvas.html')
  await expect(page.locator('[data-preview]')).toHaveCount(3)
  await expect(preview.getByText('Complete', { exact: true })).toBeVisible()
  await expect(first).toContainText('390 × 844')
  await test.step('keyboard moves and gestures can be undone', async () => {
    const start = (await first.boundingBox())!
    const x = start.x + start.width / 2
    const y = start.y + 16
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.waitForTimeout(80)
    await page.mouse.move(x + 28, y + 12, { steps: 8 })
    await page.mouse.up()
    await expect.poll(async () => (await first.boundingBox())!.x).toBeGreaterThan(start.x + 15)
    await page.getByRole('application', { name: 'Frame positions' }).press('Alt+ArrowLeft')
    await button('Undo').click()
    await button('Undo').click()
    await expect.poll(async () => Math.abs((await first.boundingBox())!.x - start.x)).toBeLessThan(2)
  })

  await test.step('review a published Antidraw layout before applying it, then undo it', async () => {
    await button('Antidraw layout').click()
    const file = page.getByLabel('Antidraw canvas.json')
    const upload = (data: unknown) => file.setInputFiles({ name: 'canvas.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) })
    await upload({ version: 2 })
    await expect(page.getByText(/Choose a canvas.json v1/)).toBeVisible()
    await upload({
      version: 1, name: 'Original', components: [{ name: 'Today' }, { name: 'Unknown' }],
      layouts: ['Today', 'Unknown'].map(componentName => ({ componentName, x: -40, y: 80, width: 360, height: 800 })),
    })
    await expect(page.getByText('1 matched, 1 skipped.')).toBeVisible()
    await expect(page.getByText('Today → #1 · 360 × 800 at -40, 80')).toBeVisible()
    await expect(page.getByText('Skipped · Unknown')).toBeVisible()
    await expect(first).toContainText('390 × 844')
    await button('Apply layout').click()
    await expect(first).toContainText('360 × 800')
    await expect(page.locator('[data-preview="frame-2"]')).toContainText('390 × 844')
    await button('Undo').click()
    await expect(first).toContainText('390 × 844')
    await button('Redo').click()
    await expect(first).toContainText('360 × 800')
    await page.getByRole('application', { name: 'Frame positions' }).press('Control+z')
    await expect(first).toContainText('390 × 844')
    await button('Antidraw layout').click()
  })

  await test.step('navigation in a preview does not move the selection or another frame', async () => {
    await button('Interact with selected frame').click()
    await preview.getByText('Settings', { exact: true }).last().click()
    await expect(preview.getByText('Reminders', { exact: true })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('Today')
    await button('Interact with selected frame').click()
    await expect(preview.getByText('Complete', { exact: true })).toBeVisible()
    await button('Duplicate frame').click()
    await expect(page.locator('[data-preview]')).toHaveCount(4)
    await choose('Preview size', /Tablet/)
    await expect(page.locator('[data-preview="frame-4"]')).toContainText('768 × 1024')
    await expect(first).toContainText('390 × 844')
    await button('Fit all frames').click()
  })

  await test.step('only the selected frame’s notes leave the tab', async () => {
    await page.getByLabel('Frame comment').fill('Review the tablet layout')
    await button('Add comment').click()
    await choose('Selected frame', /1 · Today/)
    await page.getByLabel('Frame comment').fill('Review phone spacing')
    await button('Add comment').click()
    const file = page.waitForEvent('download')
    await button('Download selection').click()
    const raw = await readFile(await (await file).path(), 'utf8')
    const data = JSON.parse(raw)
    expect(data.format).toBe('sigrid-review-v1')
    expect(data.workspace.frames).toHaveLength(4)
    expect(data.selection).toEqual({ frame: 'frame-1', screen: 'today' })
    expect(data.comments).toEqual(['Review phone spacing'])
    expect(raw).not.toContain('tablet layout')
    await choose('Example', /Mail/)
    await expect(page.locator('[data-preview]')).toHaveCount(2)
    await expect(page.getByText('Review phone spacing')).toHaveCount(0)
    await choose('Example', /Tasks/)
    await expect(page.getByText('Review phone spacing')).toBeVisible()
    await button('Resolve').click()
    await expect(page.getByText('Review phone spacing')).toHaveCount(0)
    await button('Remove this frame').click()
    await expect(page.locator('[data-preview]')).toHaveCount(3)
  })
})

test('a narrow touch canvas starts on a readable frame and exposes the inspector', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', reducedMotion: 'reduce' })
  try {
    await page.goto('/canvas.html')
    const first = page.locator('[data-preview="frame-1"]')
    await expect.poll(async () => (await first.boundingBox())?.width).toBeGreaterThan(250)
    await page.getByRole('button', { name: 'Frame settings and comments' }).tap()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toBeVisible()
    await page.getByLabel('Frame comment').fill('Phone note')
    await page.getByRole('button', { name: 'Add comment' }).tap()
    await expect(page.getByText('Phone note')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  } finally {
    await page.close()
  }
})

test('showcase tools and the agent guide lead to the same Sigrid Canvas workspace', async ({ page }) => {
  await page.goto('/?view=agents#agents-canvas')
  await expect(page.getByRole('heading', { name: 'From a frame to an agent' })).toBeVisible()
  await expect(page.getByText('Review a selection', { exact: true })).toBeVisible()
  const links = page.getByRole('link', { name: 'Sigrid Canvas', exact: true })
  await expect(links).toHaveCount(2)
  for (const link of await links.all()) await expect(link).toHaveAttribute('href', 'canvas.html')
  await page.keyboard.press('ControlOrMeta+k')
  const palette = page.getByRole('dialog')
  await palette.getByRole('combobox').fill('Antidraw')
  await expect(palette.getByRole('option', { name: 'Open Sigrid Canvas' })).toBeVisible()
})

test('large boards keep comparison frames available without loading every screen', async ({ page }) => {
  await page.goto('/canvas.html')
  for (let n = 0; n < 7; n++) await page.getByRole('button', { name: 'Duplicate frame' }).click()
  await expect(page.locator('[data-preview]')).toHaveCount(10)
  await expect(page.locator('[data-preview] iframe')).toHaveCount(6)
  const unloaded = page.locator('[data-preview]').filter({ hasText: 'Select to load preview' })
  await expect(unloaded).toHaveCount(4)
  const id = await unloaded.first().getAttribute('data-preview')
  const target = page.locator(`[data-preview="${id}"]`)
  await target.getByText('Select to load preview').click()
  await expect(target.locator('iframe')).toBeAttached()
  await expect(page.locator('[data-preview] iframe')).toHaveCount(6)
})
