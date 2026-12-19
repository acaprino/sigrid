// Per-component Playwright E2E suite for `CodeBox`, `CodeView` (@acaprino/sigrid/code) and `MarkdownDocument`
// (@acaprino/sigrid/markdown) — supersedes the `CodeBox` and `MarkdownDocument` rendering/interaction tests from
// `test/code-box.test.tsx`, plus real CodeMirror editing/theme sync, resizing, RTL and mobile touch coverage.
import { expect, test, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control'

test('Markdown paste converts rich links and emphasis only when requested, in one undo step', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'code-box')
  const doc = stage.getByRole('region', { name: 'Release draft' })
  await doc.getByRole('button', { name: 'Edit', exact: true }).click()
  const source = doc.getByRole('textbox', { name: 'Markdown source' })
  const before = await source.innerText()
  await doc.getByRole('button', { name: 'Paste format' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Plain text' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('menuitemradio', { name: 'Convert to Markdown' }).click()
  await expect(source).toBeFocused()
  await page.keyboard.press(`${MOD}+a`)
  await source.evaluate(node => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/html', '<strong>Read</strong> <a href="https://example.org">here</a>')
    clipboardData.setData('text/plain', 'Read here')
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
  })
  await expect(source).toHaveText('**Read** [here](https://example.org)')
  await page.keyboard.press(`${MOD}+z`)
  await expect(source).toHaveText(before, { useInnerText: true })
  assertNoErrors()
})
const SINGLE_SOURCE = "const greeting = 'hello'\n\nconst oldVal = 1\nconst nextVal = 2"

type ClipboardSpyState = {
  writes: string[]
}

/** Stubs `navigator.clipboard.writeText` before page load so headless Chromium never blocks on clipboard prompts. */
async function installClipboardSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const spy: ClipboardSpyState = { writes: [] }
    ;(window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy = spy
    const mockClipboard = {
      writeText: async (text: string) => {
        spy.writes.push(text)
      },
      readText: async () => spy.writes[spy.writes.length - 1] ?? '',
    }
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      get: () => mockClipboard,
    })
  })
}

async function getClipboardWrites(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (!spy) throw new Error('Call installClipboardSpy(page) before openBench(page, ...)')
    return [...spy.writes]
  })
}

async function clearClipboardWrites(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (spy) spy.writes = []
  })
}

test('CodeBox eases the height cap only for pointer toggles with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'code-box', { motion: 'calm' })
  const box = stage.getByTestId('codebox-capped-section')
  const body = box.getByLabel('long.ts', { exact: true })
  const toggle = box.locator('[data-slot="code-box-toggle"]')
  const runs = await body.evaluateHandle((pre) => {
    const changes: string[] = []
    pre.addEventListener('transitionrun', (event) => {
      if (event instanceof TransitionEvent && event.target === pre) changes.push(event.propertyName)
    })
    return changes
  })
  await toggle.click()
  await expect.poll(() => runs.evaluate((changes) => changes.includes('max-height'))).toBe(true)
  await expect.poll(() => body.evaluate((pre) => pre.clientHeight === pre.scrollHeight)).toBe(true)
  await toggle.press('Enter')
  await expect(toggle).toBeFocused()
  await expect(body).not.toHaveAttribute('data-reveal')
  await expect(body).toHaveCSS('max-height', '160px')

  await setBenchState(page, { motion: 'off' })
  await toggle.click()
  await expect(body).not.toHaveAttribute('data-reveal')
  await expect(body).not.toHaveAttribute('data-capped')
  assertNoErrors()
})

test('CodeBox, CodeView and MarkdownDocument behavior, resizing, RTL and adaptivity', async ({ page }) => {
  await installClipboardSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'code-box')
  const telemetry = stage.getByTestId('code-box-telemetry')

  const singleSection = stage.getByTestId('codebox-single-section')
  const multiSection = stage.getByTestId('codebox-multi-section')
  const cappedSection = stage.getByTestId('codebox-capped-section')
  const codeViewSection = stage.getByTestId('codeview-section')
  const readonlyDocSection = stage.getByTestId('md-doc-readonly-section')
  const editableDocSection = stage.getByTestId('md-doc-editable-section')

  // Strictly one h1 per view.
  await expect(stage.locator('h1')).toHaveCount(1)

  await test.step('single-file CodeBox highlights via Lezer, keeps LTR body, marks non-selectable diff/gutter chrome, preserves blank lines, toggles wrap and copies raw code', async () => {
    await expect(singleSection.getByText('src/greet.ts', { exact: true })).toBeVisible()
    await expect(singleSection.getByText('TypeScript', { exact: true })).toBeVisible()

    const body = singleSection.getByLabel('src/greet.ts', { exact: true })
    const box = singleSection.locator('[data-slot="code-box"]')
    await expect(body).toHaveAttribute('dir', 'ltr')
    await expect(box).toHaveAttribute('data-highlighted', '')

    // Screen-reader diff prefixes and line-number gutters stay non-selectable so manual drag-copy excludes them.
    const removedSr = singleSection.getByText('Removed line:', { exact: true })
    const addedSr = singleSection.getByText('Added line:', { exact: true })
    await expect(removedSr).toHaveAttribute('data-selectable', 'false')
    await expect(addedSr).toHaveAttribute('data-selectable', 'false')

    const line10 = body.locator('[data-line="10"]')
    const line11 = body.locator('[data-line="11"]')
    const line12 = body.locator('[data-line="12"]')
    const line13 = body.locator('[data-line="13"]')

    await expect(line10).toHaveAttribute('data-line-state', 'highlight')
    await expect(line10.locator('[data-slot="code-box-gutter"]')).toHaveAttribute('data-selectable', 'false')
    expect(await line11.locator('[data-slot="code-box-text"]').evaluate((el) => el.textContent)).toBe('\n')
    await expect(line12).toHaveAttribute('data-line-state', 'removed')
    await expect(line13).toHaveAttribute('data-line-state', 'added')

    // Wrap toggle updates `aria-pressed` and `data-wrap`.
    const wrapBtn = singleSection.getByRole('button', { name: 'Wrap', exact: true })
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(body).not.toHaveAttribute('data-wrap', /.*/)
    await wrapBtn.click()
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(body).toHaveAttribute('data-wrap', '')

    // Copy copies exact raw source with zero line numbers or diff markers.
    await clearClipboardWrites(page)
    await singleSection.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([SINGLE_SOURCE])
  })

  await test.step('multi-file CodeBox localizes into Italian, respects item.wrap, switches to diff tab without duplicate gutter, copies active tab and clamps stale controlled activeTab + wrap', async () => {
    const tablist = multiSection.getByRole('tablist', { name: 'File di codice', exact: true })
    const tsTab = tablist.getByRole('tab', { name: 'app.ts', exact: true })
    const diffTab = tablist.getByRole('tab', { name: 'fix.diff', exact: true })
    const wrapBtn = multiSection.getByRole('button', { name: 'A capo', exact: true })

    await expect(tsTab).toHaveAttribute('aria-selected', 'true')
    // Per-tab `item.wrap` applies even when `wrapToggle` is enabled.
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'true')

    // Switching to `fix.diff` renders Italian screen-reader diff prefixes with zero duplicate diff sign gutter.
    await diffTab.click()
    const panel = multiSection.getByRole('tabpanel')
    await expect(panel.getByText('Riga rimossa:', { exact: true })).toHaveCount(1)
    await expect(panel.getByText('Riga aggiunta:', { exact: true })).toHaveCount(1)
    await expect(panel.locator('[data-slot="code-box-diff-sign"]')).toHaveCount(0)

    // `Copia` copies the active tab's raw diff text.
    await clearClipboardWrites(page)
    await multiSection.getByRole('button', { name: 'Copia', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['-old()\n+new()'])

    // Stale controlled `activeTab="removed-id"` clamps back to `app.ts` and controlled `wrap={false}` updates `A capo`.
    await multiSection.getByRole('button', { name: 'Apply stale controlled props', exact: true }).click()
    await expect(tsTab).toHaveAttribute('aria-selected', 'true')
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('controlled:true')
  })

  await test.step('CodeBox maxHeight caps 16-line snippet and toggles Show all / Show less', async () => {
    const body = cappedSection.getByLabel('long.ts', { exact: true })
    const lines = cappedSection.getByRole('button', { name: 'Lines', exact: true })
    await page.mouse.move(0, 0)
    await expect(lines.locator('..')).toHaveCSS('opacity', '0')
    await expect(cappedSection.getByRole('button', { name: 'Copy' })).toHaveCSS('opacity', '1')
    await lines.focus()
    await expect(lines.locator('..')).toHaveCSS('opacity', '1')
    await lines.press('Space')
    await expect(body.locator('[data-slot="code-box-gutter"]').first()).toBeVisible()
    await lines.press('Space')
    await expect(body.locator('[data-slot="code-box-gutter"]')).toHaveCount(0)
    await expect(body).toHaveAttribute('data-capped', '')
    const cappedBox = (await body.boundingBox())!
    expect(cappedBox.height).toBeLessThanOrEqual(164)

    const toggle = cappedSection.getByRole('button', { name: 'Show all (16 lines)', exact: true })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await toggle.click()
    await expect(body).not.toHaveAttribute('data-capped', /.*/)
    const expandedBox = (await body.boundingBox())!
    expect(expandedBox.height).toBeGreaterThan(260)

    const lessBtn = cappedSection.getByRole('button', { name: 'Show less', exact: true })
    await expect(lessBtn).toHaveAttribute('aria-expanded', 'true')
    await lessBtn.click()
    await expect(body).toHaveAttribute('data-capped', '')
    await expect(cappedSection.getByRole('button', { name: 'Show all (16 lines)', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  await test.step('CodeView renders real CodeMirror editable & read-only views, toggles line numbers/wrap, switches docId and syncs theme', async () => {
    const editableHost = codeViewSection.getByTestId('codeview-editable')
    const editableRoot = editableHost.locator('[data-slot="code-view"]')
    const editableCm = editableHost.locator('.cm-content')

    await expect(editableRoot).not.toHaveAttribute('data-readonly', /.*/)
    await expect(editableCm).toHaveAttribute('aria-label', 'Editable code view')
    await expect(editableHost.locator('.cm-lineNumbers')).toBeVisible()

    // Toggle line numbers off and back on.
    const toggleLinesBtn = codeViewSection.getByRole('button', { name: 'Toggle line numbers', exact: true })
    await toggleLinesBtn.click()
    await expect(editableHost.locator('.cm-lineNumbers')).toHaveCount(0)
    await toggleLinesBtn.click()
    await expect(editableHost.locator('.cm-lineNumbers')).toBeVisible()

    // Toggle line wrapping on and inspect CodeMirror's `.cm-lineWrapping` class.
    const toggleWrapBtn = codeViewSection.getByRole('button', { name: 'Toggle code wrap', exact: true })
    await expect(editableCm).not.toHaveClass(/cm-lineWrapping/)
    await toggleWrapBtn.click()
    await expect(editableCm).toHaveClass(/cm-lineWrapping/)

    // Edit text in CodeMirror, verify onChange updates state, open & close search panel cleanly, and switch docId.
    await editableCm.click()
    await page.keyboard.press('End')
    await page.keyboard.type(' // ok')
    await expect(editableCm).toContainText('// ok')

    await page.keyboard.press(`${MOD}+f`)
    await expect(editableHost.locator('.cm-search')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(editableHost.locator('.cm-search')).toHaveCount(0)

    const switchBtn = codeViewSection.getByRole('button', { name: 'Switch editor file', exact: true })
    await switchBtn.click()
    await expect(telemetry).toContainText('editorDoc:md')
    await expect(editableCm).toContainText('Release note')
    await switchBtn.click()
    await expect(telemetry).toContainText('editorDoc:ts')
    await expect(editableCm).toContainText('// ok')

    // Read-only CodeView exposes `data-readonly`, `aria-readonly="true"`, and rejects edits.
    const roHost = codeViewSection.getByTestId('codeview-readonly')
    const roRoot = roHost.locator('[data-slot="code-view"]')
    const roCm = roHost.locator('.cm-content')
    await expect(roRoot).toHaveAttribute('data-readonly', '')
    await expect(roCm).toHaveAttribute('aria-readonly', 'true')
    await expect(roCm).toHaveAttribute('aria-label', 'Read-only code view, read only')
    const roBefore = await roCm.textContent()
    await roCm.click()
    await page.keyboard.type('MUTATED')
    await expect(roCm).toHaveText(roBefore!)

    // Live light <-> dark scheme switch reconfigures CodeMirror's theme compartment immediately.
    const lightBg = await editableHost.locator('.cm-editor').evaluate((el) => getComputedStyle(el).backgroundColor)
    await setBenchState(page, { scheme: 'dark' })
    await expect
      .poll(() => editableHost.locator('.cm-editor').evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(lightBg)
    await setBenchState(page, { scheme: 'light' })
    await expect
      .poll(() => editableHost.locator('.cm-editor').evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe(lightBg)
  })

  await test.step('read-only Italian MarkdownDocument covers outline, Ctrl+F search stepping/empty state and internal heading anchor; editable MarkdownDocument toggles Read/Edit/Split', async () => {
    const view = readonlyDocSection.getByRole('region', { name: 'Appunti', exact: true })
    await expect(view).toHaveAttribute('data-mode', 'read')
    await expect(view.getByRole('button', { name: 'Modifica' })).toHaveCount(0)

    // Wide desktop renders the 2 outline links in the side column; narrow (< 840px) folds them into `[data-slot="reading-index"]`.
    await expect(view.locator('[data-slot="on-this-page"] a')).toHaveCount(2)
    await setStageWidth(page, 720)
    await expect(view.locator('[data-slot="reading-index"] a')).toHaveCount(2)
    await setStageWidth(page, null)

    // Ctrl+F inside `Appunti` opens and focuses `'Cerca nel documento'`, counts matches, wraps with Enter / Shift+Enter / Next, and handles zero matches.
    const headingLink = view.getByRole('link', { name: 'a link', exact: true })
    await headingLink.focus()
    await page.keyboard.press(`${MOD}+f`)
    const field = view.getByRole('searchbox', { name: 'Cerca nel documento', exact: true })
    await expect(field).toBeVisible()
    await expect(field).toBeFocused()

    const count = view.locator('[data-slot="markdown-document-count"]')
    await field.fill('ALPHA')
    await expect(count).toHaveText('1 di 3')

    await page.keyboard.press('Enter')
    await expect(count).toHaveText('2 di 3')

    await page.keyboard.press('Shift+Enter')
    await page.keyboard.press('Shift+Enter')
    await expect(count).toHaveText('3 di 3')

    const nextBtn = view.getByRole('button', { name: 'Risultato successivo', exact: true })
    await nextBtn.click()
    await expect(count).toHaveText('1 di 3')

    await field.fill('omega')
    await expect(count).toHaveText('Nessun risultato')
    const nextDisabled = await nextBtn.evaluate(
      (btn) => btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true',
    )
    expect(nextDisabled).toBe(true)

    // Escape empties and closes the document search cleanly.
    await field.focus()
    await page.keyboard.press('Escape')
    await expect(count).toHaveCount(0)

    // Clicking `#first` heading link is handled internally without invoking `onLink`.
    await headingLink.click()
    await expect(telemetry).toContainText('readonlyLinks:none')

    // Editable MarkdownDocument switches cleanly between Read, Edit and Split, and falls back from Split to Edit when narrow.
    const editable = editableDocSection.getByRole('region', { name: 'Release draft', exact: true })
    await expect(editable).toHaveAttribute('data-mode', 'read')
    await expect(editable.getByRole('button', { name: 'Read', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(editable.getByRole('button', { name: 'Side by side', exact: true })).toBeVisible()

    await editable.getByRole('button', { name: 'Edit', exact: true }).click()
    await expect(editable).toHaveAttribute('data-mode', 'edit')
    await expect(editable.getByRole('button', { name: 'Edit', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(editable.getByRole('toolbar', { name: 'Format', exact: true })).toBeVisible()

    const mdEditorCm = editable.locator('[data-slot="markdown-document-source"] .cm-content')
    await expect(mdEditorCm).toHaveAttribute('aria-label', 'Markdown source')
    await mdEditorCm.click()
    await page.keyboard.press('End')
    await page.keyboard.type(' Updated.')

    await editable.getByRole('button', { name: 'Side by side', exact: true }).click()
    await expect(editable).toHaveAttribute('data-mode', 'split')
    await expect(editable.locator('[data-slot="markdown-document-text"]')).toContainText('Updated.')

    // Narrow below `SPLIT_FROM` (720px) automatically degrades `split` to `edit`.
    await setStageWidth(page, 360)
    await expect(editable).toHaveAttribute('data-mode', 'edit')
    await expect(editable.getByRole('button', { name: 'Side by side', exact: true })).toHaveCount(0)
    await setStageWidth(page, null)
    await expect(editable).toHaveAttribute('data-mode', 'split')

    await editable.getByRole('button', { name: 'Read', exact: true }).click()
    await expect(editable).toHaveAttribute('data-mode', 'read')
    await expect(editable.locator('[data-slot="markdown-document-text"]')).toContainText('Updated.')
  })

  await test.step('resizing across [720, 360, 240], LTR code preservation under RTL and responsive sweep pass cleanly', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    // CodeBox body keeps `dir="ltr"` even when the surrounding document switches to RTL.
    await setBenchState(page, { dir: 'rtl' })
    await expect(singleSection.getByLabel('src/greet.ts', { exact: true })).toHaveAttribute('dir', 'ltr')
    await expectNoHorizontalOverflow(stage)
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(singleSection.getByRole('button', { name: 'Wrap', exact: true })).toHaveAttribute('aria-pressed', 'true')
        await expect(telemetry).toContainText('controlled:true')
        await expect(telemetry).toContainText('readonlyLinks:none')
        await expect(editableDocSection.getByRole('region', { name: 'Release draft', exact: true })).toHaveAttribute('data-mode', 'read')
      },
    })
  })

  assertNoErrors()
})

test.describe('CodeBox, CodeView and MarkdownDocument on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    await installClipboardSpy(page)
    const { stage, assertNoErrors } = await openBench(page, 'code-box')

    const singleSection = stage.getByTestId('codebox-single-section')
    const multiSection = stage.getByTestId('codebox-multi-section')
    const cappedSection = stage.getByTestId('codebox-capped-section')
    const readonlyDocSection = stage.getByTestId('md-doc-readonly-section')
    const editableDocSection = stage.getByTestId('md-doc-editable-section')

    // Tap Wrap and Copy on single-file CodeBox.
    const wrapBtn = singleSection.getByRole('button', { name: 'Wrap', exact: true })
    await wrapBtn.tap()
    await expect(wrapBtn).toHaveAttribute('aria-pressed', 'true')
    await singleSection.getByRole('button', { name: 'Copy', exact: true }).tap()
    await expect.poll(() => getClipboardWrites(page)).toEqual([SINGLE_SOURCE])

    // Tap diff tab on Italian multi-file CodeBox.
    await multiSection.getByRole('tab', { name: 'fix.diff', exact: true }).tap()
    await expect(multiSection.getByRole('tabpanel').getByText('Riga rimossa:', { exact: true })).toHaveCount(1)

    // Tap Show all / Show less on capped CodeBox.
    await expect(cappedSection.getByRole('button', { name: 'Lines', exact: true }).locator('..')).toHaveCSS('opacity', '1')
    await cappedSection.getByRole('button', { name: 'Show all (16 lines)', exact: true }).tap()
    await expect(cappedSection.getByRole('button', { name: 'Show less', exact: true })).toHaveAttribute('aria-expanded', 'true')
    await cappedSection.getByRole('button', { name: 'Show less', exact: true }).tap()
    await expect(cappedSection.getByLabel('long.ts', { exact: true })).toHaveAttribute('data-capped', '')

    // Tap folded outline disclosure on Italian MarkdownDocument and toggle Edit -> Read on editable document.
    const appunti = readonlyDocSection.getByRole('region', { name: 'Appunti', exact: true })
    const foldBtn = appunti.getByRole('button', { name: 'In questa pagina', exact: true })
    await expect(foldBtn).toHaveAttribute('aria-expanded', 'false')
    await foldBtn.tap()
    await expect(foldBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(appunti.locator('[data-slot="reading-index"] a')).toHaveCount(2)

    const editable = editableDocSection.getByRole('region', { name: 'Release draft', exact: true })
    await expect(editable.getByRole('button', { name: 'Side by side', exact: true })).toHaveCount(0)
    await editable.getByRole('button', { name: 'Edit', exact: true }).tap()
    await expect(editable).toHaveAttribute('data-mode', 'edit')
    await editable.getByRole('button', { name: 'Paste format' }).tap()
    await page.getByRole('menuitemradio', { name: 'Ask every time' }).tap()
    const md = editable.getByRole('textbox', { name: 'Markdown source' })
    await expect(md).toBeFocused()
    await md.evaluate((node) => {
      const clipboardData = new DataTransfer()
      clipboardData.setData('text/html', '<hr>')
      node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
    })
    const choice = editable.getByRole('group', { name: /How do you want to paste/ })
    await expect(choice).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })
    await choice.getByRole('button', { name: 'Cancel' }).tap()
    await expect(md).toBeFocused()
    await editable.getByRole('button', { name: 'Read', exact: true }).tap()
    await expect(editable).toHaveAttribute('data-mode', 'read')

    // Move focus off buttons before touch target and contrast audit.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
