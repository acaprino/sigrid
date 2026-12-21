// Builder flow from comparison to interaction, a scoped agent handoff and a native Puck edit.
import { readFile } from 'node:fs/promises'
import { expect, test, type Locator } from 'playwright/test'
import type { BoardFrame } from '../../../showcase/editor/board-model'

test('the design canvas shares screens, keeps frame notes and applies only reviewed agent text', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const first = page.locator('[data-preview="frame-1"]')
  const preview = first.frameLocator('iframe')
  const frames = () => page.evaluate((): BoardFrame[] => JSON.parse(localStorage.getItem('sigrid-app-editor-1')!).board ?? [])
  const choose = async (label: string, name: RegExp) => {
    await page.getByRole('combobox', { name: label, exact: true }).click()
    await page.getByRole('option', { name }).click()
  }
  const drag = async (target: Locator, dx: number, dy: number) => {
    const box = (await target.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.waitForTimeout(80)
    await page.mouse.move(x + dx, y + dy, { steps: 8 })
    await page.mouse.up()
  }

  await page.goto('/builder.html?starter=tasks')
  await button('Open design canvas').click()
  await expect(page.locator('[data-preview]')).toHaveCount(3)
  await expect(preview.getByText('Complete', { exact: true })).toBeVisible()

  await test.step('a gesture is one undoable change and the layout survives reload', async () => {
    await drag(first.getByText('Today', { exact: true }), 26, 12)
    await expect.poll(async () => (await frames())[0]?.x).toBeGreaterThan(20)
    const x = (await frames())[0]!.x
    await drag(first.locator('.react-flow__resize-control.handle.bottom.right'), 18, -28)
    await expect.poll(async () => (await frames())[0]?.height).toBeLessThan(830)
    await button('Undo canvas change').click()
    await expect.poll(async () => (await frames())[0]?.height).toBe(844)
    expect((await frames())[0]!.x).toBe(x)
    await button('Redo canvas change').click()
    await expect.poll(async () => (await frames())[0]?.width).toBeGreaterThan(390)
    await page.getByRole('application', { name: 'Frame positions' }).press('Alt+ArrowLeft')
    await expect.poll(async () => (await frames())[0]?.x).toBe(x - 16)
    await page.reload()
    await button('Open design canvas').click()
    await expect(first).toContainText(String((await frames())[0]!.width))
  })

  await test.step('review a published Antidraw layout before applying it, then undo it', async () => {
    const original = await frames()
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
    expect(await frames()).toEqual(original)
    await button('Apply layout').click()
    await expect.poll(async () => (await frames())[0]?.width).toBe(360)
    expect((await frames()).slice(1)).toEqual(original.slice(1))
    await button('Undo canvas change').click()
    await expect.poll(frames).toEqual(original)
    await button('Arrange frames in a row').click()
    await expect.poll(async () => (await frames())[0]?.x).toBe(0)
    await page.getByRole('application', { name: 'Frame positions' }).press('Control+z')
    await expect.poll(frames).toEqual(original)
    await button('Antidraw layout').click()
  })

  await test.step('navigation in a preview does not move the editor or another frame', async () => {
    await button('Interact with selected frame').click()
    await preview.getByText('Settings', { exact: true }).last().click()
    await expect(preview.getByText('Reminders', { exact: true })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('Today')
    await button('Interact with selected frame').click()
    await expect(preview.getByText('Complete', { exact: true })).toBeVisible()
    await button('Duplicate frame').click()
    await expect(page.locator('[data-preview]')).toHaveCount(4)
    await choose('Preview size', /Tablet/)
    await expect.poll(async () => (await frames())[3]?.width).toBe(768)
    expect((await frames())[3]!.screen).toBe('today')
    await button('Fit all frames').click()
  })

  await test.step('a reviewed text proposal updates both frames and reopens the selected nested component', async () => {
    await choose('Comment on', /Button · Complete/)
    await page.getByLabel('New comment').fill('Shorten this label')
    await button('Add comment').click()
    await expect(page.getByText('Shorten this label')).toBeVisible()
    await button('Agent handoff').click()
    const file = page.waitForEvent('download')
    await button('Download selection').click()
    const snapshot = JSON.parse(await readFile(await (await file).path(), 'utf8'))
    expect(snapshot.comments).toEqual([{ part: snapshot.selection.part.id, text: 'Shorten this label' }])
    const proposal = { format: 'sigrid-text-v1', app: 'Tasks', frame: 'frame-4', screen: 'today', part: snapshot.selection.part.id, field: 'label', before: 'Complete', after: 'Done now' }
    const input = page.getByRole('textbox', { name: 'Agent proposal' })
    await input.fill(JSON.stringify({ ...proposal, before: 'Old' }))
    await expect(button('Apply text change')).toHaveCount(0)
    await input.fill(JSON.stringify(proposal))
    await expect(preview.getByText('Complete', { exact: true })).toBeVisible()
    await button('Apply text change').click()
    await expect(preview.getByText('Done now', { exact: true })).toBeVisible()
    await expect(page.frameLocator('[data-preview="frame-4"] iframe').getByText('Done now', { exact: true })).toBeVisible()
    await button('Undo canvas change').click()
    await expect(preview.getByText('Complete', { exact: true })).toBeVisible()
    await button('Redo canvas change').click()
    await button('Edit selected screen').click()
    await expect(page.locator('[data-panel="part"]').getByRole('textbox', { name: 'Label', exact: true })).toHaveValue('Done now')
    await button('Open design canvas').click()
    await expect(page.getByRole('combobox', { name: 'Comment on' })).toContainText('Done now')
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('4 · Today')
    await button('Resolve').click()
    await expect.poll(async () => (await frames())[3]?.comments).toEqual([])
    await button('Remove this frame').click()
    await expect.poll(async () => (await frames()).length).toBe(3)
  })
})

test('a narrow touch canvas starts on a readable frame and exposes the inspector', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'dark', reducedMotion: 'reduce' })
  try {
    await page.goto('/run.html')
    await page.evaluate(() => localStorage.setItem('sigrid-app-editor-1', JSON.stringify({
      name: 'Studio', look: { scheme: 'dark' }, screens: [{ name: 'First' }, { name: 'Second' }, { name: 'Third' }],
    })))
    await page.goto('/builder.html?mode=canvas')
    const first = page.locator('[data-preview="frame-1"]')
    await expect.poll(async () => (await first.boundingBox())?.width).toBeGreaterThan(250)
    await page.getByRole('button', { name: 'Frame settings and comments' }).tap()
    await expect(page.getByRole('combobox', { name: 'Selected frame' })).toBeVisible()
    await page.getByLabel('New comment').fill('Phone note')
    await page.getByRole('button', { name: 'Add comment' }).tap()
    await expect(page.getByText('Phone note')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  } finally {
    await page.close()
  }
})
