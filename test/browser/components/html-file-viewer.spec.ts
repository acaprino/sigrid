// The file stays local, the preview is isolated and the source and clipboard retain the original text.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getAudioSpy, getInteractionEvents, installAudioSpy, openBench, setBenchState, waitFrames,
} from '../helpers/component-contract'

// The trace snapshotter injects scripts into every frame, which Chromium correctly rejects in this sandbox.
test.use({ trace: { mode: 'retain-on-failure', snapshots: false } })

test('HTML files, sandbox, copy, tab navigation and live resizing', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await installAudioSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'html-file-viewer', { motion: 'premium' })
  const viewer = stage.locator('[data-slot="html-file-viewer"]').first()
  const frame = viewer.locator('iframe')
  const preview = viewer.getByRole('tab', { name: 'Preview' })
  const source = viewer.getByRole('tab', { name: 'Source' })
  const copy = viewer.getByRole('button', { name: 'Copy HTML' })
  const choose = (html: string) => stage.locator('input[type=file]').setInputFiles({
    name: 'note.html', mimeType: 'text/html', buffer: Buffer.from(html),
  })

  await test.step('inline HTML opens in a named frame and the tabs work from the keyboard', async () => {
    await expect(frame).toHaveAttribute('title', 'Preview · HTML document')
    await expect(frame).toHaveAttribute('sandbox', '')
    await expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer')
    await expect(frame.contentFrame().getByRole('heading', { name: 'Field notes' })).toHaveCSS('font-style', 'italic')
    expect(await frame.evaluate((el: HTMLIFrameElement) => el.contentDocument === null)).toBe(true)
    await preview.focus()
    await page.keyboard.press('ArrowRight')
    await expect(source).toBeFocused()
    await expect(viewer.getByRole('tabpanel', { name: 'Source' })).toContainText('<h1>Field notes</h1>')
    await expect(frame).toHaveCount(0)
    await page.keyboard.press('Home')
    await expect(preview).toBeFocused()
    await expect(frame).toBeVisible()
    await expectCleanAudit(page)
  })

  await test.step('the preview cannot navigate through links or refreshes and form fields stay inactive', async () => {
    const requests: string[] = []
    await page.route('**/viewer-check/**', route => {
      requests.push(route.request().url())
      return route.abort()
    })
    const html = '<html lang="it" dir="rtl"><meta http-equiv="refresh" content="0;url=/viewer-check/refresh">' +
      '<body><form name="documentElement"><input type="file" autofocus><button>Send</button></form>' +
      '<a href="/viewer-check/link">Read</a><iframe src="/viewer-check/frame"></iframe>' +
      '<svg><a xlink:href="/viewer-check/svg"><set attributeName="href" to="/viewer-check/change"/></a></svg>' +
      '<math><mi href="/viewer-check/math">x</mi></math><p contenteditable>Text</p></body></html>'
    await choose(html)
    const doc = frame.contentFrame()
    await expect(doc.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(doc.locator('input')).toBeDisabled()
    await expect(doc.locator('button')).toBeDisabled()
    await expect(doc.locator('iframe, [autofocus], [contenteditable], [*|href], set, meta[http-equiv=refresh]')).toHaveCount(0)
    await doc.getByText('Read', { exact: true }).click()
    await expect(doc.getByText('Text', { exact: true })).toBeVisible()
    expect(requests).toEqual([])
  })

  await test.step('a late read cannot replace a newer file and copy includes the untouched markup', async () => {
    await stage.getByRole('button', { name: 'Slow file' }).click()
    await expect(viewer.locator('[aria-busy=true]')).toBeVisible()
    await expect(copy).toBeDisabled()
    const html = '<!doctype html><html lang="it"><head><meta http-equiv="refresh" content="0;url=/replace"></head>' +
      '<body><form name="querySelectorAll"></form><h1>Caffè</h1>\n<a href="/leave">Link</a><script>document.body.remove()</script></body></html>'
    await choose(html)
    await expect(frame.contentFrame().getByRole('heading')).toHaveText('Caffè')
    await expect(frame.contentFrame().locator('a')).not.toHaveAttribute('href', /./)
    await expect(frame.contentFrame().locator('script, meta[http-equiv=refresh]')).toHaveCount(0)
    await expect(frame.contentFrame().locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /default-src 'none'/)
    await stage.getByRole('button', { name: 'Finish read' }).click()
    await source.click()
    await expect(viewer.locator('code')).toHaveText(html)
    await expect(stage.getByRole('tablist', { name: 'note.html' })).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { sound: { enabled: true } })
    await copy.click({ delay: 80 })
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(html)
    await expect.poll(async () => (await getInteractionEvents(page)).some(event => event.label === 'Copy HTML' && event.kind === 'commit')).toBe(true)
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    await setBenchState(page, { sound: { enabled: false } })
  })

  await test.step('the most recent choice survives repeated changes, motion preferences and narrow containers', async () => {
    for (const motion of ['premium', 'calm', 'off'] as const) {
      await setBenchState(page, { motion })
      await preview.click({ delay: 80 })
      await source.click({ delay: 80 })
      await expect(source).toHaveAttribute('aria-selected', 'true')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await setBenchState(page, { motion: 'premium' })
    await choose('<p>' + 'x'.repeat(800) + '</p>')
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(source).toHaveAttribute('aria-selected', 'true')
        await expect(viewer.getByRole('tabpanel', { name: 'Source' })).toContainText('x'.repeat(800))
        await expectNoHorizontalOverflow(viewer)
      },
    })
    await setBenchState(page, { dir: 'rtl' })
    expect((await preview.boundingBox())!.x).toBeGreaterThan((await source.boundingBox())!.x)
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('empty and unreadable files replace previous content and allow recovery', async () => {
    await choose('')
    await expect(viewer.getByText('The HTML file is empty.')).toBeVisible()
    await expect(copy).toBeDisabled()
    await stage.getByRole('button', { name: 'Missing file' }).click()
    await expect(viewer.getByRole('alert')).toContainText('Could not read')
    await expect(copy).toBeDisabled()
    await stage.getByRole('button', { name: 'Reset' }).click()
    await expect(viewer.getByRole('tabpanel', { name: 'Source' })).toContainText('<h1>Field notes</h1>')
    await expect(copy).toBeEnabled()
  })

  await test.step('oversized UTF-8 input is refused and complex documents can still be read as source', async () => {
    await choose('x'.repeat(5 * 1024 * 1024 + 1))
    await expect(viewer.getByRole('alert')).toContainText('5 MB')
    await expect(copy).toBeDisabled()
    await stage.getByRole('button', { name: 'Large string' }).click()
    await expect(viewer.getByRole('tablist', { name: 'HTML document' })).toBeVisible()
    await expect(viewer.getByRole('alert')).toContainText('5 MB')
    await expect(copy).toBeDisabled()
    const dense = '<br>'.repeat(51_000)
    await choose(dense)
    await expect(viewer.locator('code')).toHaveText(dense)
    await expect(frame).toHaveCount(0)
    await preview.click()
    await expect(viewer.getByRole('alert')).toContainText('Preview unavailable')
    await expect(copy).toBeEnabled()
    await stage.getByRole('button', { name: 'Reset' }).click()
    await expect(frame.contentFrame().getByRole('heading', { name: 'Field notes' })).toBeVisible()
  })
  assertNoErrors()
})

test.describe('HTML file viewer on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('controlled Italian tabs, touch targets, theme and direction changes', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'html-file-viewer')
    const viewer = stage.locator('[data-slot="html-file-viewer"]').last()
    const source = viewer.getByRole('tab', { name: 'Sorgente' })
    const preview = viewer.getByRole('tab', { name: 'Anteprima' })
    await expect(source).toHaveAttribute('aria-selected', 'true')
    await expect(viewer.getByRole('button', { name: 'Copia HTML' })).toBeVisible()
    for (const [scheme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['light', 'rtl']] as const) {
      await setBenchState(page, { scheme, dir })
      await preview.tap()
      await expect(stage.getByTestId('html-file-viewer-telemetry')).toHaveText('view:preview')
      await expect(viewer.frameLocator('iframe').getByRole('heading')).toHaveText('Appunti')
      await source.tap()
      await expect(viewer.getByRole('tabpanel', { name: 'Sorgente' })).toHaveText('<h1>Appunti</h1>')
      await waitFrames(page)
      await expectTouchTargets(viewer)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
