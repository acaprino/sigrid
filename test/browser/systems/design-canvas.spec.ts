// Compare existing screens and hand a single frame’s notes to a local agent.
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'playwright/test'

test('the design canvas compares local screens with Antidraw layouts and scopes a review', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const first = page.locator('[data-preview="frame-1"]')
  const preview = first.frameLocator('iframe')
  const choose = async (label: string, name: RegExp) => {
    await page.getByRole('combobox', { name: label, exact: true }).click()
    await page.getByRole('option', { name }).click()
  }
  const pick = async (name: RegExp) => {
    await page.getByRole('combobox', { name: 'Example, app or flow' }).fill(name.source)
    await page.getByRole('option', { name }).first().click()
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
    await expect(page.getByText('The file is not an Antidraw canvas.json version 1.')).toBeVisible()
    await upload({
      version: 1, name: 'Original', components: [{ name: 'Today' }, { name: 'Unknown' }],
      layouts: ['Today', 'Unknown'].map(componentName => ({ componentName, x: -40, y: 80, width: 360, height: 800 })),
    })
    await expect(page.getByText('1 matched, 1 skipped.')).toBeVisible()
    await expect(page.getByText('Today → #1 · 360 × 800 at -40, 80')).toBeVisible()
    await expect(page.getByText('Unknown · no screen has this name')).toBeVisible()
    await expect(first).toContainText('390 × 844')
    // A component named after its file is matched by hand, and a size below the floor is reported.
    await choose('Screen for Unknown', /^Settings$/)
    await expect(page.getByText('2 matched, 0 skipped.')).toBeVisible()
    await expect(page.getByText('Unknown → #3 · 360 × 800 at -40, 80')).toBeVisible()
    await choose('Screen for Unknown', /^No screen$/)
    await expect(page.getByText('1 matched, 1 skipped.')).toBeVisible()
    await expect(button('Download selection')).toHaveAttribute('data-variant', 'outline')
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

  await test.step('a size outside the range is explained and a frame keeps its own look', async () => {
    const width = page.getByLabel('Width')
    await width.fill('300')
    await width.press('Enter')
    await expect(width).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Use a whole number from 320 to 4096.')).toBeVisible()
    await expect(page.locator('[data-preview="frame-4"]')).toContainText('768 × 1024')
    await width.fill('800')
    await width.press('Enter')
    await expect(page.locator('[data-preview="frame-4"]')).toContainText('800 × 1024')
    await choose('Theme', /^Brera$/)
    await page.getByRole('group', { name: 'Scheme' }).getByRole('button', { name: 'Dark' }).click()
    await expect(page.locator('[data-preview="frame-4"] iframe')).toHaveAttribute('src', /theme=brera&scheme=dark/)
    await expect(first.locator('iframe')).not.toHaveAttribute('src', /theme=/)
    await button('Undo').click()
    await expect(page.locator('[data-preview="frame-4"] iframe')).toHaveAttribute('src', /theme=brera$/)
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
    expect(data.comments).toEqual([{ id: 'note-2', text: 'Review phone spacing' }])
    expect(data.workspace.source).toEqual({ kind: 'example', id: 'tasks', file: 'agents/examples/tasks.tsx' })
    expect(Date.parse(data.exportedAt)).not.toBeNaN()
    expect(raw).not.toContain('tablet layout')
    await page.getByText('Include comments on every frame', { exact: true }).click()
    await expect(page.getByRole('checkbox', { name: 'Include comments on every frame' })).toBeChecked()
    const every = JSON.parse(await readFile(await (await Promise.all([page.waitForEvent('download'), button('Download selection').click()]))[0].path(), 'utf8'))
    expect(every.otherFrames).toEqual([{ frame: 'frame-4', screen: 'today', comments: [{ id: 'note-1', text: 'Review the tablet layout' }] }])
    await page.getByLabel('Frame comment').fill('Half written')
    await pick(/Mail/)
    await expect(page.locator('[data-preview]')).toHaveCount(2)
    await expect(page.getByText('Review phone spacing')).toHaveCount(0)
    await pick(/Tasks/)
    await expect(page.getByText('Review phone spacing')).toBeVisible()
    await expect(page.getByLabel('Frame comment')).toHaveValue('Half written')
    await button('Resolve').click()
    await expect(page.getByRole('button', { name: 'Resolved · 1' })).toBeVisible()
    await button('Undo').click()
    await expect(button('Resolve')).toBeVisible()
    await button('Remove this frame').click()
    await expect(page.locator('[data-preview]')).toHaveCount(3)
  })

  await test.step('the board and its drafts come back after a reload', async () => {
    // Removing frame 1 selected the other frame of its screen.
    await expect(page).toHaveURL(/\?source=tasks&frame=frame-4$/)
    await page.getByLabel('Frame comment').fill('Unsent thought')
    await page.reload()
    await expect(page.locator('[data-preview]')).toHaveCount(3)
    await expect(page.locator('[data-preview="frame-4"]')).toContainText('800 × 1024')
    await expect(page.getByText('Review the tablet layout')).toBeVisible()
    await expect(page.getByLabel('Frame comment')).toHaveValue('Unsent thought')
    await button('Reset board').click()
    await expect(page.getByText('Review the tablet layout')).toHaveCount(0)
    await button('Undo').click()
    await expect(page.getByText('Review the tablet layout')).toBeVisible()
  })
})

test('test apps and UX flows open in frames, and Escape leaves a preview only when nothing in it is open', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/canvas.html?source=flow:flow-copilot&frame=frame-2')
  await expect(page.locator('[data-preview]')).toHaveCount(4)
  await expect(page.locator('[data-preview="frame-2"]')).toContainText('2. ')
  const step = page.locator('[data-preview="frame-2"]').frameLocator('iframe')
  await expect(step.getByText('Step 2 of 4')).toBeVisible()
  // An answer stays inside the frame: the gallery's saved choices are not written.
  await button('Interact with selected frame').click()
  await step.getByText('$2,400 / mo').click()
  await expect(step.getByText('$2,400 / mo')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('sigrid.ux-choices')))).toEqual([])
  await button('Interact with selected frame').click()

  await page.goto('/canvas.html?source=flow:case-001')
  await expect(page.locator('[data-preview]')).toHaveCount(1)
  await expect(page.locator('[data-preview="frame-1"]')).toContainText('1. Replace an expired sign-in code')
  const scenario = page.locator('[data-preview="frame-1"]').frameLocator('iframe')
  await expect(scenario.locator('#root > *').first()).toBeAttached()
  await expect(scenario.getByText('This screen could not be drawn.')).toHaveCount(0)

  await page.goto('/canvas.html?source=missing-example')
  await expect(page.getByText('Nothing called “missing-example” can open here. Showing Tasks.')).toBeVisible()
  await expect(page).toHaveURL(/\?source=tasks&frame=frame-1$/)

  await page.goto('/canvas.html?source=app:specimen&frame=frame-2')
  const fields = page.locator('[data-preview="frame-2"]').frameLocator('iframe')
  await expect(page.getByRole('combobox', { name: 'Selected frame' })).toContainText('Fields')
  await button('Interact with selected frame').click()
  const region = fields.getByRole('combobox', { name: 'Region' })
  await region.click()
  await expect(fields.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(fields.getByRole('listbox')).toBeHidden()
  await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(button('Interact with selected frame')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('application', { name: 'Frame positions' })).toBeFocused()
})

// The real MCP server, as an agent calls it: one resolve_comment on the file.
function resolveAsAgent(file: string, note: string, reply: string) {
  const input = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'resolve_comment', arguments: { note, reply } } }) + '\n'
  const run = spawnSync(process.execPath, [join(process.cwd(), 'bin', 'sigrid-canvas-mcp.mjs'), file], { input, encoding: 'utf8' })
  expect(run.status, run.stderr).toBe(0)
  return JSON.parse(run.stdout.trim()).result as { isError?: boolean; content: { text: string }[] }
}

test('a file kept in sync follows the board, and a comment an agent resolves in it comes back once', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dir = await mkdtemp(join(tmpdir(), 'sigrid-canvas-'))
  const file = join(dir, 'review.json')
  try {
    // A stand-in for the browser's save dialog, backed by a real file the MCP server also writes.
    let writes = 0
    await page.exposeFunction('canvasWrite', async (text: string) => {
      writes++
      await writeFile(file, text)
    })
    await page.exposeFunction('canvasRead', async () => {
      try {
        return { text: await readFile(file, 'utf8'), modified: (await stat(file)).mtimeMs }
      } catch {
        return { text: '', modified: 0 }
      }
    })
    await page.addInitScript(() => {
      const host = window as unknown as {
        canvasWrite(text: string): Promise<void>; canvasRead(): Promise<{ text: string; modified: number }>; canvasFailRead?: boolean
      }
      Object.assign(window, {
        showSaveFilePicker: async () => ({
          name: 'review.json',
          createWritable: async () => {
            let data = ''
            return { write: async (text: string) => { data = text }, close: () => host.canvasWrite(data) }
          },
          getFile: async () => {
            const { text, modified } = await host.canvasRead()
            return {
              lastModified: modified,
              text: async () => {
                // A read that fails once, as when another program holds the file for a moment.
                if (!host.canvasFailRead) return text
                host.canvasFailRead = false
                throw new Error('busy')
              },
            }
          },
        }),
      })
    })
    const written = async () => JSON.parse(await readFile(file, 'utf8'))
    await page.goto('/canvas.html')
    await button('Keep a file in sync').click()
    await expect(page.getByText(/Keeping review.json in sync · written/)).toBeVisible()
    await expect.poll(() => writes).toBe(1)
    await page.getByLabel('Frame comment').fill('Synced note')
    // A draft is not part of the selection: it is not written.
    await page.waitForTimeout(500)
    expect(writes).toBe(1)
    await button('Add comment').click()
    await expect.poll(async () => (await written()).comments).toEqual([{ id: 'note-1', text: 'Synced note' }])

    await test.step('the agent resolves the note in the file and Canvas reads the reply, after a failed read', async () => {
      await page.evaluate(() => { (window as unknown as { canvasFailRead: boolean }).canvasFailRead = true })
      const result = resolveAsAgent(file, 'note-1', 'Made the change and checked it at 390 px.')
      expect(result.isError, result.content[0]!.text).toBeUndefined()
      await expect(page.getByText('Could not read the file. Choose it again.')).toBeVisible()
      await expect(page.getByText('The agent resolved 1 comment. Undo reopens it.')).toBeVisible({ timeout: 8000 })
      await expect(page.getByText('Could not read the file. Choose it again.')).toHaveCount(0)
      await button('Resolved · 1').click()
      await expect(page.getByText('Made the change and checked it at 390 px.')).toBeVisible()
      // Canvas writes again: the note is no longer open and the answer is not kept.
      await expect.poll(async () => {
        const data = await written()
        return [data.comments, data.resolutions]
      }).toEqual([[], undefined])
    })

    await test.step('Undo reopens it and later reads do not close it again', async () => {
      await button('Undo').click()
      await expect(button('Resolve')).toBeVisible()
      await expect(page.getByText(/The agent resolved/)).toHaveCount(0)
      await expect.poll(async () => (await written()).comments).toEqual([{ id: 'note-1', text: 'Synced note' }])
      await page.waitForTimeout(2500)
      await expect(button('Resolve')).toBeVisible()
      await expect(button('Resolved · 1')).toHaveCount(0)
    })

    await test.step('without sync, the answers are read back from a file', async () => {
      await button('Stop keeping the file in sync').click()
      const count = writes
      await page.getByLabel('Frame comment').fill('Not synced')
      await button('Add comment').click()
      await expect(page.getByText('Not synced', { exact: true })).toBeVisible()
      expect(writes).toBe(count)
      const download = page.waitForEvent('download')
      await button('Download selection').click()
      const exported = join(dir, 'exported.json')
      await (await download).saveAs(exported)
      expect(resolveAsAgent(exported, 'note-2', 'Done.').isError).toBeUndefined()
      const answers = page.getByLabel('Selection file with the agent’s answers')
      // Beside the button, and in the footer for the inspector that covers it on a phone.
      await answers.setInputFiles(exported)
      await expect(page.getByText('The agent resolved 1 comment. Undo reopens it.')).toHaveCount(2)
      await expect(button('Resolved · 1')).toBeVisible()
      await answers.setInputFiles(exported)
      await expect(page.getByText('The file has no new answers.').first()).toBeVisible()
      await answers.setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"x"}') })
      await expect(page.getByText('The file is not a Sigrid Canvas selection.').first()).toBeVisible()
    })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a preview address shows one screen, and an unknown one says so', async ({ page }) => {
  await page.goto('/canvas.html?source=app:specimen&screen=controls&theme=brera&scheme=dark')
  await expect(page.getByRole('heading', { name: 'Buttons' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark')
  await page.goto('/canvas.html?source=tasks&screen=nowhere')
  await expect(page.getByText('Unknown example screen.')).toBeVisible()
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
