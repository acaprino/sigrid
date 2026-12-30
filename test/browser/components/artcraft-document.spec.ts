// The UI contract runs offline on both engines. SIGRID_ARTCRAFT_LIVE also exercises the real WordCraft release.
import { expect, test, type Page } from 'playwright/test'
import { readFile } from 'node:fs/promises'
import {
  expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getAudioSpy, installAudioSpy, openBench, setBenchState,
} from '../helpers/component-contract'

async function localTransport(page: Page) {
  const script = 'text/javascript'
  await page.context().route('**/artcraft/worker.mjs', route => route.fulfill({ contentType: script, body: `
    let text
    self.onmessage = ({ data }) => {
      if (data.bytes) {
        text = data.bytes.length > 200 ? 'Check in at 15:00' : new TextDecoder().decode(data.bytes)
        if (text === 'bad') return postMessage({error:'Invalid file'})
        postMessage({ pages: [{ width: 400, height: 600 }], warnings: [] })
      } else {
        const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='), c => c.charCodeAt(0))
        postMessage({page: data.page, text, png, warnings: []})
      }
    }` }))
  await page.route('**/artcraft/editor.js', route => route.fulfill({ contentType: script, body: `
    export async function openEditor(host, file, options) {
      const field = document.createElement('textarea')
      field.setAttribute('aria-label', file.name)
      field.value = file.size > 200 ? 'Check in at 15:00' : await file.text()
      field.oninput = () => options.onDirty(true)
      host.append(field)
      let previous
      return {
        warnings: [], close() { field.remove() },
        async save() { return new File([field.value], file.name) },
        async undo() { field.value = previous },
        agent: options.mode === 'agent' ? {
          tools: [{ name: 'read_document' }, { name: 'replace_text' }],
          async call(name, args) {
            if (name === 'read_document') return { text: field.value }
            previous = field.value
            field.value = previous.replaceAll(args.find, args.replacement)
            return {replaced: 1}
          }
        } : undefined,
      }
    }` }))
}

test('ArtCraft keeps edits in one document and limits access to the selected mode', async ({ page }) => {
  await localTransport(page)
  await installAudioSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'artcraft-document', { sound: true })
  const button = (name: string) => stage.getByRole('button', { name, exact: true })
  const field = stage.getByRole('textbox', { name: 'Weekend in Rome.docx' })
  const open = (name: string, value: string) => stage.locator('input[type=file]').setInputFiles({
    name, mimeType: 'application/octet-stream', buffer: Buffer.from(value),
  })
  await test.step('preview is local and adapts to viewport, container, scheme and direction', async () => {
    await expect(button('Page text')).toBeVisible()
    await expect(button('Replace all')).toHaveCount(0)
    await expectResponsiveSweep(page, stage)
    await button('Edit').focus()
    await page.keyboard.press('Enter')
    await expect(field).toBeVisible()
    await expect(button('Replace all')).toHaveCount(0)
  })
  await test.step('manual and agent edits survive switching, undo, a save and a second preview', async () => {
    expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await field.fill('Welcome at 15:00')
    await button('Live agent').click({ delay: 80 })
    await button('Replace all').click()
    await expect(field).toHaveValue('Welcome at 16:00')
    await button('Undo').click()
    await expect(field).toHaveValue('Welcome at 15:00')
    await button('Replace all').click()
    await button('Edit').click()
    await expect(button('Replace all')).toHaveCount(0)
    await expect(field).toHaveValue('Welcome at 16:00')
    const [download] = await Promise.all([page.waitForEvent('download'), button('Save a copy').click()])
    expect(await readFile(await download.path(), 'utf8')).toBe('Welcome at 16:00')
    await button('Preview').click()
    await expect(field).toHaveCount(0)
    await button('Page text').click()
    await expect(stage.getByText('Welcome at 16:00')).toBeVisible()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })
  await test.step('a new file replaces stale content, including errors and files with the same name', async () => {
    for (const ext of ['xlsm', 'pptm']) {
      await open('Report.' + ext, 'macro')
      await expect(stage.getByText('Macro-enabled files open in preview only.')).toBeVisible()
      await expect(button('Edit')).toHaveCount(0)
      await expect(button('Live agent')).toHaveCount(0)
    }
    await open('Report.pdf', 'bad')
    await expect(stage.getByText(/Could not open this document/)).toBeVisible()
    await open('Report.pdf', 'second')
    await button('Page text').click()
    await expect(stage.getByText('second', { exact: true })).toBeVisible()
  })
  assertNoErrors()
})

test.describe('ArtCraft on touch screens', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('the preview controls fit on a phone', async ({ page }) => {
    await localTransport(page)
    const { stage, assertNoErrors } = await openBench(page, 'artcraft-document')
    const viewer = stage.locator('[data-slot="artcraft-document"]')
    for (const [scheme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['light', 'rtl']] as const) {
      await setBenchState(page, { scheme, dir })
      await viewer.getByRole('button', { name: 'Page text' }).tap()
      await expectTouchTargets(viewer)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})

test('a chat attachment runs a read and a write on the open copy, then keeps it for manual edits', async ({ page, browserName }) => {
  const real = process.env.SIGRID_ARTCRAFT_LIVE && browserName === 'chromium'
  if (real) test.setTimeout(180_000)
  else await localTransport(page)
  const { stage, assertNoErrors } = await openBench(page, 'artcraft-document')
  const attachment = stage.getByRole('button', { name: 'Weekend in Rome.docx' })
  await attachment.click()
  const dialog = page.getByRole('dialog', { name: 'Weekend in Rome.docx' })
  const click = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
  await expect(dialog.locator('[data-page="0"] img')).toBeVisible({ timeout: 30_000 })
  await click('Live agent')
  const prompt = dialog.getByRole('textbox', { name: 'What should change in this document?' })
  await prompt.waitFor({ timeout: real ? 100_000 : 10_000 })
  await prompt.fill('Replace 15:00 with 16:00')
  await prompt.press('Enter')
  await expect(dialog.getByText('Steps completed 2 · Replacements made: 1')).toBeVisible({ timeout: 30_000 })
  await click('Edit')
  await expect(prompt).toHaveCount(0)
  await click('Close')
  await expect(dialog.getByText('Discard changes')).toBeVisible()
  await click('Cancel')
  await click('Preview')
  await click('Page text')
  await expect(dialog.getByText(/16:00/)).toBeVisible()
  await click('Close')
  await click('Discard changes')
  await expect(dialog).toHaveCount(0)
  await attachment.click()
  await click('Page text')
  await expect(dialog.getByText(/15:00/)).toBeVisible()
  assertNoErrors()
})

if (process.env.SIGRID_ARTCRAFT_LIVE) {
  test('WordCraft edits the sample with the keyboard and a tool in the same live iframe', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'The upstream editor requires WebGL2 and Uint8Array.toBase64')
    test.setTimeout(180_000)
    const { stage } = await openBench(page, 'artcraft-document')
    const click = (name: string) => stage.getByRole('button', { name, exact: true }).click()
    await stage.locator('[data-page="0"] img').waitFor()
    await click('Edit')
    await stage.getByRole('button', { name: 'Undo' }).waitFor({ timeout: 100_000 })
    await stage.frameLocator('iframe').locator('#wordcraft_canvas').click()
    await page.keyboard.press('Control+End')
    await page.keyboard.type('manual edit')
    await click('Live agent')
    await click('Replace all')
    await expect(stage.getByText(/"replaced":1/)).toBeVisible({ timeout: 30_000 })
    const [download] = await Promise.all([page.waitForEvent('download'), click('Save a copy')])
    await stage.locator('input[type=file]').setInputFiles({ name: 'Edited.docx', mimeType: 'application/octet-stream', buffer: await readFile(await download.path()) })
    await click('Page text')
    const text = stage.getByRole('region', { name: 'Page text' }).last()
    await expect(text).toContainText('manual edit')
    await expect(text).toContainText('16:00')
  })
}
