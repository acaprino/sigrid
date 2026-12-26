// Per-component Playwright E2E suite for `@acaprino/sigrid/rich-text`: `RichTextField`, `RichTextEditor`, and
// `EmailComposer` (formatting, external value swap + aborted suggestion review, delayed echo protection, secondary
// toolbar toggle + imperative handle, Find & Replace, Hyperlink validation, Table grid popover, Source/Split/Fullscreen
// modes, `FormField` `aria-labelledby`, controlled HTML <-> Markdown mode switch, email validation/Cc/Bcc/attachments,
// resizing across `[720, 360, 240]`, RTL mirroring, and mobile touch targets/audit).
import { expect, test, type Locator } from 'playwright/test'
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

async function paste(box: Locator, text: string, html: string) {
  await box.evaluate((node, data) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', data.text)
    clipboardData.setData('text/html', data.html)
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }))
  }, { text, html })
}

test('source paste imports sanitized HTML and converts formatted text in Markdown mode', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const section = stage.getByTestId('rich-text-editor-form-section')
  const visual = section.getByRole('textbox', { name: 'Article body' })
  await visual.press(`${MOD}+Shift+h`)
  const source = section.getByRole('textbox', { name: 'HTML source' })
  await source.fill('AB')
  await source.press('ArrowLeft')
  await section.getByRole('button', { name: 'Paste format' }).click()
  await page.getByRole('menuitemradio', { name: 'Clean format' }).click()
  await expect(source).toBeFocused()
  await paste(source, 'test', '<strong style="color: red" onclick="bad()">test</strong>')
  await expect(source).toHaveValue('A<strong>test</strong>B')
  await section.getByRole('button', { name: 'Switch edit mode' }).click()
  const md = section.getByRole('textbox', { name: 'Markdown source' })
  await md.selectText()
  await section.getByRole('button', { name: 'Paste format' }).click()
  await page.getByRole('menuitemradio', { name: 'Convert to Markdown' }).click()
  await paste(md, 'New', '<p><strong>New</strong></p>')
  await expect(md).toHaveValue('**New**')
  await expect(section).toHaveAttribute('data-spec-doc', '**New**')
  assertNoErrors()
})

test('paste format keeps plain text literal and lets the user choose at the selection', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const section = stage.getByTestId('rich-text-editor-section')
  const box = section.getByRole('textbox', { name: 'Document', exact: true })
  const formats = section.getByRole('button', { name: 'Paste format' })
  await box.click()
  await page.keyboard.type('Before')
  await page.keyboard.press(`${MOD}+a`)
  await formats.click()
  await page.getByRole('menuitemradio', { name: 'Plain text' }).click()
  await expect(box).toBeFocused()
  await paste(box, '<b>literal</b>\nTwo', '<strong>formatted</strong>')
  await expect(box).toHaveText('<b>literal</b>Two')
  await expect(box.locator('strong')).toHaveCount(0)
  await expect(box.locator('p')).toHaveCount(2)
  await page.keyboard.press(`${MOD}+z`)
  await expect(box).toHaveText('Before')
  await formats.click()
  await page.getByRole('menuitemradio', { name: 'Ask every time' }).click()
  await page.keyboard.press(`${MOD}+a`)
  const html = '<p style="color: red"><strong>After</strong></p>'
  await paste(box, 'After', html)
  await expect(section.getByRole('button', { name: 'Keep format' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(box).toBeFocused()
  await expect(box).toHaveText('Before')
  await paste(box, 'After', html)
  await section.getByRole('button', { name: 'Clean format' }).click()
  await expect(box.locator('strong')).toHaveText('After')
  await expect(box).toHaveText('After')
  await expect(box.locator('[style*="color"]')).toHaveCount(0)
  assertNoErrors()
})

test('context menu paste honors the format and the mail field has an independent preference', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      read: async () => [{
        types: ['text/html', 'text/plain'],
        getType: async (type: string) => new Blob([type === 'text/html' ? '<strong>Mail</strong>' : 'Mail']),
      }],
    } })
  })
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const section = stage.getByTestId('rich-text-editor-section')
  const box = section.getByRole('textbox', { name: 'Document', exact: true })
  await section.getByRole('button', { name: 'Paste format' }).click()
  await page.getByRole('menuitemradio', { name: 'Ask every time' }).click()
  await box.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Paste', exact: true }).click()
  await section.getByRole('button', { name: 'Keep format' }).click()
  await expect(box.locator('strong')).toHaveText('Mail')
  const mail = stage.getByRole('form', { name: 'New message' })
  const message = mail.getByRole('textbox', { name: 'Message', exact: true })
  await mail.getByRole('button', { name: 'Paste format' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Keep format' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('menuitemradio', { name: 'Plain text' }).click()
  await expect(message).toBeFocused()
  await paste(message, 'Hello', '<strong>Hello</strong>')
  await expect(message).toHaveText('Hello')
  await expect(message.locator('strong')).toHaveCount(0)
  await page.keyboard.press(`${MOD}+a`)
  await paste(message, '', '<p><b>Only HTML</b></p><p>Second line</p>')
  await expect(message.locator('p')).toHaveText(['Only HTML', 'Second line'])
  await expect(message.locator('strong')).toHaveCount(0)
  await page.keyboard.press(`${MOD}+a`)
  await paste(message, '**literal**', '')
  await expect(message).toHaveText('**literal**')
  await expect(message.locator('strong')).toHaveCount(0)
  assertNoErrors()
})

test('the mail field hands out two spaces in a row so that HTML keeps them', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const section = stage.getByTestId('rich-text-field-section')
  const box = section.getByRole('textbox', { name: 'Draft notes', exact: true })
  await box.click()
  await expect(box).toBeFocused()
  await page.keyboard.press(`${MOD}+a`)
  await page.keyboard.type('Size  40')
  await expect(section).toHaveAttribute('data-field-html', '<p>Size&nbsp; 40</p>')
  assertNoErrors()
})

test('a draft opened again has the spaces that were typed', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const section = stage.getByTestId('rich-text-autosave-section')
  const toggle = section.getByRole('button', { name: 'Toggle autosave notes', exact: true })
  const notes = section.getByRole('textbox', { name: 'Autosave notes', exact: true })
  await toggle.click()
  await notes.click()
  await expect(notes).toBeFocused()
  await page.keyboard.type('Size  40')
  // Closing the editor stores the draft, and the next one opens it.
  await toggle.click()
  await expect(notes).toHaveCount(0)
  await toggle.click()
  // `toHaveText` would squeeze the spaces itself.
  await expect.poll(() => notes.evaluate((el) => el.textContent)).toBe('Size\u00a0 40')
  assertNoErrors()
})

test('the subscript and superscript keys belong to the editor only where its toolbar offers them', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  // The tool is in this toolbar, so its key works.
  const offered = stage.getByTestId('rich-text-editor-section').getByRole('textbox', { name: 'Document', exact: true })
  await offered.click()
  await expect(offered).toBeFocused()
  await page.keyboard.type('H2O')
  await expect(offered).toHaveText('H2O')
  await page.keyboard.press(`${MOD}+a`)
  await page.keyboard.press(`${MOD}+=`)
  await expect(offered.locator('sub')).toHaveText('H2O')

  // This one has neither tool: the keys are not the editor's, and reach the app (its zoom).
  const section = stage.getByTestId('rich-text-autosave-section')
  const notes = section.getByRole('textbox', { name: 'Autosave notes', exact: true })
  await section.getByRole('button', { name: 'Toggle autosave notes', exact: true }).click()
  await notes.click()
  await expect(notes).toBeFocused()
  await page.keyboard.type('x')
  await page.evaluate(() => {
    const taken: boolean[] = []
    Object.assign(window, { taken })
    window.addEventListener('keydown', (event) => { if (event.code === 'Equal') taken.push(event.defaultPrevented) })
  })
  await page.keyboard.press(`${MOD}+=`)
  await page.keyboard.press(`${MOD}+Shift+=`)
  expect(await page.evaluate(() => (window as unknown as { taken: boolean[] }).taken)).toEqual([false, false])
  await page.keyboard.type('y')
  await expect(notes).toHaveText('xy')
  await expect(notes.locator('sub, sup')).toHaveCount(0)
  assertNoErrors()
})

/**
 * Verifies every visible enabled `<button>` inside `container` exposes at least `minPx` effective touch hit area
 * (either on its own box or via Sigrid's `.touch-area` / chip-remove `::after` pseudo-element), and checks that
 * `EmailComposer` single-line fields (`[data-slot="chips-control"]` and `Subject` input) hold >= 44px height.
 */
async function expectRichTextTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0

    for (const btn of node.querySelectorAll<HTMLElement>('button:not(:disabled):not([aria-disabled="true"])')) {
      const style = getComputedStyle(btn)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = btn.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(btn, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${btn.getAttribute('aria-label') ?? btn.textContent?.trim() ?? 'button'} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }

    for (const control of node.querySelectorAll<HTMLElement>('[data-slot="chips-control"], [data-slot="input"]')) {
      const style = getComputedStyle(control)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = control.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.height < min - 0.5) {
        issues.push(`${control.getAttribute('data-slot')} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }

    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('RichTextField, RichTextEditor and EmailComposer behavior, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'rich-text')
  const telemetry = stage.getByTestId('rich-text-telemetry')

  const fieldSection = stage.getByTestId('rich-text-field-section')
  const editorSection = stage.getByTestId('rich-text-editor-section')
  const formSection = stage.getByTestId('rich-text-editor-form-section')
  const emailSection = stage.getByTestId('email-composer-section')

  const fieldBox = fieldSection.getByRole('textbox', { name: 'Draft notes', exact: true })
  const editorRoot = editorSection.locator('[data-slot="rich-text-editor"]')
  const mainToolbar = editorSection.locator('[data-slot="rich-text-editor-toolbar"]')
  const docBox = editorSection.getByRole('textbox', { name: 'Document', exact: true })
  const articleBox = formSection.getByRole('textbox', { name: 'Article body', exact: true })
  const emailForm = emailSection.getByRole('form', { name: 'New message', exact: true })
  const subjectInput = emailForm.getByRole('textbox', { name: 'Subject', exact: true })

  await test.step('RichTextField external value swap aborts suggestReplacement without adding an undo step, formats typed text and ignores late echoes', async () => {
    await expect(fieldBox).toHaveText('Draft A')

    // Select text within the paragraph (`SelectionReview` enables for a single-textblock range, not ProseMirror AllSelection).
    const reviewBtn = fieldSection.getByRole('button', { name: 'Review selection', exact: true })
    await expect(reviewBtn).toBeDisabled()
    await fieldBox.click()
    // The keys that select go to the editor only once it holds the focus.
    await expect(fieldBox).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('Shift+End')
    await expect(reviewBtn).toBeEnabled()
    await reviewBtn.click()
    await expect(fieldSection.getByRole('status')).toHaveText('Preparing suggestion…')

    // External value swap (`Open B`) replaces Draft A -> Draft B, aborts pending suggestion, leaves Undo disabled,
    // does not fire onChange, and Ctrl+Z never brings Draft A back.
    await fieldSection.getByRole('button', { name: 'Open B', exact: true }).click()
    await expect(fieldBox).toHaveText('Draft B')
    await expect(telemetry).toContainText('aborted:1')
    await expect(telemetry).toContainText('fieldChanges:0')

    // Even if the stale suggestion promise settles later, no Accept action mounts.
    await fieldSection.getByRole('button', { name: 'Resolve suggestion', exact: true }).click()
    await waitFrames(page, 2)
    await expect(fieldSection.getByRole('button', { name: 'Accept', exact: true })).toHaveCount(0)

    const undoBtn = fieldSection.getByRole('button', { name: 'Undo', exact: true })
    await expect(undoBtn).toHaveAttribute('aria-disabled', 'true')
    await fieldBox.click()
    await page.keyboard.press(`${MOD}+z`)
    await expect(fieldBox).toHaveText('Draft B')
    await expect(telemetry).toContainText('fieldChanges:0')

    // Real typing, selecting and formatting via RichTextField toolbar.
    const boldBtn = fieldSection.getByRole('button', { name: 'Bold', exact: true })
    const italicBtn = fieldSection.getByRole('button', { name: 'Italic', exact: true })
    const underlineBtn = fieldSection.getByRole('button', { name: 'Underline', exact: true })

    await fieldBox.click()
    await page.keyboard.press(`${MOD}+a`)
    await page.keyboard.type('Hello world')
    await expect(fieldBox).toHaveText('Hello world')

    await page.keyboard.press(`${MOD}+a`)
    await boldBtn.click()
    await expect(boldBtn).toHaveAttribute('aria-pressed', 'true')
    await italicBtn.click()
    await expect(italicBtn).toHaveAttribute('aria-pressed', 'true')
    await underlineBtn.click()
    await expect(underlineBtn).toHaveAttribute('aria-pressed', 'true')

    await expect(fieldSection).toHaveAttribute('data-field-html', /<strong>/)
    await expect(fieldSection).toHaveAttribute('data-field-html', /<em>/)
    await expect(fieldSection).toHaveAttribute('data-field-html', /<u>/)

    await fieldSection.getByRole('button', { name: 'Bulleted list', exact: true }).click()
    await expect(fieldBox.locator('ul li')).toHaveCount(1)
    await fieldSection.getByRole('button', { name: 'Quote', exact: true }).click()
    await expect(fieldBox.locator('blockquote')).toHaveCount(1)

    await expect(undoBtn).not.toHaveAttribute('aria-disabled', 'true')
    await undoBtn.click()
    await expect(fieldBox.locator('blockquote')).toHaveCount(0)

    // Delayed echo of an earlier value from the field itself does not overwrite subsequent edits.
    const deferBtn = fieldSection.getByRole('button', { name: 'Defer sync', exact: true })
    await deferBtn.click()
    await expect(deferBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(fieldBox).toHaveText('One')

    await fieldBox.click()
    await page.keyboard.press(`${MOD}+a`)
    await boldBtn.click()
    await italicBtn.click()
    await expect(telemetry).toContainText('echoes:2')

    await fieldSection.getByRole('button', { name: 'Deliver first echo', exact: true }).click()
    await expect(fieldBox.locator('em')).toHaveText('One')

    // A genuinely external value still replaces the field cleanly.
    await fieldSection.getByRole('button', { name: 'Open B', exact: true }).click()
    await expect(fieldBox).toHaveText('Draft B')
    await deferBtn.click()
    await expect(deferBtn).toHaveAttribute('aria-pressed', 'false')
  })

  await test.step('RichTextEditor supports typing, Bold/Strikethrough/Uppercase, footer word count, secondary toolbar toggle + handle, Find & Replace, Hyperlink validation, Table grid, Source/Split/Fullscreen and export', async () => {
    const footer = editorSection.locator('[data-slot="rich-text-editor-footer"]')
    const inlineToolbar = editorSection.locator('[data-slot="rich-text-editor-inline-toolbar"]')

    // The names of the block formats are not equally long: the controls after the menu stay where they are.
    await docBox.click()
    const formatMenu = mainToolbar.getByRole('button', { name: /^Block format/ })
    const boldBtn = mainToolbar.getByRole('button', { name: 'Bold', exact: true })
    const toolPlaces = () => mainToolbar.getByRole('button').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)))
    const pickFormat = async (name: string) => {
      await formatMenu.click()
      await page.getByRole('menuitemradio', { name, exact: true }).click()
      await expect(formatMenu).toContainText(name)
    }
    await expect(formatMenu).toContainText('Paragraph')
    await expect(formatMenu).toHaveAccessibleDescription('Paragraph')
    await expect(boldBtn).toBeEnabled()
    const placesBefore = await toolPlaces()
    await pickFormat('Heading 1')
    expect(await toolPlaces()).toEqual(placesBefore)
    await pickFormat('Paragraph')

    // Real typing, select-all + Bold + Strikethrough + Uppercase -> HTML marks + '3 words' footer.
    await docBox.click()
    await page.keyboard.type('alpha beta alpha')
    await expect(docBox).toHaveText('alpha beta alpha')

    await page.keyboard.press(`${MOD}+a`)
    await expect(mainToolbar.getByRole('button', { name: 'Uppercase', exact: true })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await expect(inlineToolbar).toBeVisible()
    // On the first line there is no room above: the toolbar goes under the words, not over them.
    const wordsBox = await docBox.getByText('alpha beta alpha').boundingBox()
    const inlineBox = await inlineToolbar.boundingBox()
    expect(inlineBox!.y).toBeGreaterThanOrEqual(wordsBox!.y + wordsBox!.height)
    // It floats over the text: without shadows (forced colours) it keeps a line around it.
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(inlineToolbar).toHaveCSS('border-top-width', '1px')
    await page.emulateMedia({ forcedColors: 'none' })

    await mainToolbar.getByRole('button', { name: 'Bold', exact: true }).click()
    await expect(mainToolbar.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await mainToolbar.getByRole('button', { name: 'Strikethrough', exact: true }).click()
    await expect(mainToolbar.getByRole('button', { name: 'Strikethrough', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await mainToolbar.getByRole('button', { name: 'Uppercase', exact: true }).click()

    await expect(editorSection).toHaveAttribute('data-editor-html', /ALPHA BETA ALPHA/)
    await expect(editorSection).toHaveAttribute('data-editor-html', /<strong>/)
    await expect(editorSection).toHaveAttribute('data-editor-html', /<s>/)
    await expect(footer).toContainText('3 words')

    // Toggle secondary toolbar via button and restore via imperative `expandToolbar()` handle.
    await mainToolbar.getByRole('button', { name: 'Hide extra tools', exact: true }).click()
    await expect(mainToolbar.getByRole('button', { name: 'Source code', exact: true })).toHaveCount(0)
    await expect(mainToolbar.getByRole('button', { name: 'Show more tools', exact: true })).toBeVisible()

    await editorSection.getByRole('button', { name: 'Expand toolbar handle', exact: true }).click()
    await expect(mainToolbar.getByRole('button', { name: 'Source code', exact: true })).toBeVisible()
    await expect(mainToolbar.getByRole('button', { name: 'Hide extra tools', exact: true })).toBeVisible()

    // Find and replace bar (`alpha` -> `1 of 2` -> replace all `omega` -> `omega BETA omega` -> close).
    await mainToolbar.getByRole('button', { name: 'Find and replace', exact: true }).click()
    const searchBar = editorSection.locator('[data-slot="rich-text-editor-search"]')
    await expect(searchBar).toBeVisible()
    const findInput = searchBar.getByPlaceholder('Find in document…')
    await expect(findInput).toBeFocused()
    await findInput.fill('alpha')
    await expect(searchBar.getByText('1 of 2', { exact: true })).toBeVisible()

    await searchBar.getByRole('button', { name: 'Toggle replace', exact: true }).click()
    await searchBar.getByPlaceholder('Replace with…').fill('omega')
    await searchBar.getByRole('button', { name: 'Replace all', exact: true }).click()
    await expect(docBox).toContainText('omega BETA omega')
    await expect(editorSection).toHaveAttribute('data-editor-html', /omega BETA omega/)

    await searchBar.getByRole('button', { name: 'Close search', exact: true }).click()
    await expect(searchBar).toHaveCount(0)

    // Move to a fresh line before inserting link and table so Paragraph 1 stays intact, far enough that the inline toolbar
    // of one never lies on the other.
    await docBox.getByText('omega BETA omega').click()
    await page.keyboard.press('End')
    for (let line = 0; line < 4; line += 1) await page.keyboard.press('Enter')

    // Hyperlink dialog rejects `javascript:alert(1)` with an error and inserts `https://sigrid.dev` + `Sigrid`.
    await mainToolbar.getByRole('button', { name: 'Hyperlink', exact: true }).click()
    const linkDialog = page.getByRole('dialog', { name: 'Hyperlink', exact: true })
    await expect(linkDialog).toBeVisible()
    const urlInput = linkDialog.getByPlaceholder('https://example.com')
    await urlInput.fill('javascript:alert(1)')
    await linkDialog.getByRole('button', { name: 'Insert', exact: true }).click()
    await expect(linkDialog.getByRole('alert')).toContainText('Enter a valid web')
    await expect(linkDialog).toBeVisible()

    await urlInput.fill('https://sigrid.dev')
    await linkDialog.getByPlaceholder('Link text').fill('Sigrid')
    await linkDialog.getByRole('button', { name: 'Insert', exact: true }).click()
    await expect(linkDialog).toHaveCount(0)
    await expect(docBox.locator('a[href="https://sigrid.dev"]')).toHaveText('Sigrid')
    await expect(editorSection).toHaveAttribute('data-editor-html', /href="https:\/\/sigrid\.dev"/)

    // A right press on the link while other text is selected works on the link: the dialog holds its address and its
    // words, and a new address leaves the words as they were.
    await waitFrames(page, 1)
    await docBox.getByText('omega BETA omega').dblclick()
    await docBox.locator('a').click({ button: 'right' })
    await page.getByRole('menuitem', { name: 'Link properties', exact: true }).click()
    await expect(linkDialog.getByPlaceholder('Link text')).toHaveValue('Sigrid')
    await expect(urlInput).toHaveValue('https://sigrid.dev')
    await urlInput.fill('https://sigrid.dev/docs')
    await linkDialog.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(linkDialog).toHaveCount(0)
    await expect(docBox.locator('a[href="https://sigrid.dev/docs"]')).toHaveText('Sigrid')
    await expect(docBox).toContainText('omega BETA omega')

    // Wait past Dialog's async focus restoration (`useCloseFocus`), return focus to the editor, then insert a 2 × 2 table.
    await waitFrames(page, 1)
    await docBox.focus()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await mainToolbar.getByRole('button', { name: 'Table', exact: true }).click()
    const tableGrid = page.getByRole('group', { name: 'Table', exact: true })
    await expect(tableGrid).toBeVisible()
    await tableGrid.getByRole('button', { name: '2 × 2 table', exact: true }).click()
    await expect(tableGrid).toHaveCount(0)
    await expect(docBox.locator('table')).toHaveCount(1)
    await expect(docBox.locator('table tr')).toHaveCount(2)
    await expect(editorSection).toHaveAttribute('data-editor-html', /<table/)

    // Source code mode shows HTML source containing `<table`, disables Bold, keeps Split editor enabled.
    await mainToolbar.getByRole('button', { name: 'Source code', exact: true }).click()
    const sourceArea = editorSection.getByRole('textbox', { name: 'HTML source', exact: true })
    await expect(sourceArea).toBeVisible()
    await expect(sourceArea).toHaveValue(/<table/)
    await expect(mainToolbar.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-disabled', 'true')
    await expect(mainToolbar.getByRole('button', { name: 'Split editor', exact: true })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await expect(docBox).toHaveCount(0)

    // Split editor renders both visual Document and HTML source side-by-side on wide desktop.
    await mainToolbar.getByRole('button', { name: 'Split editor', exact: true }).click()
    await expect(docBox).toBeVisible()
    await expect(sourceArea).toBeVisible()
    const visualBox = (await docBox.boundingBox())!
    const sourceBox = (await sourceArea.boundingBox())!
    expect(visualBox.x).toBeLessThan(sourceBox.x)
    expect(Math.abs(visualBox.y - sourceBox.y)).toBeLessThan(12)

    // Full screen enters fullscreen mode and Escape inside the editor exits cleanly.
    await mainToolbar.getByRole('button', { name: 'Full screen', exact: true }).click()
    await expect(editorRoot).toHaveAttribute('data-fullscreen', '')
    await expect(mainToolbar.getByRole('button', { name: 'Exit full screen', exact: true })).toBeVisible()
    await docBox.focus()
    await page.keyboard.press('Escape')
    await expect(editorRoot).not.toHaveAttribute('data-fullscreen', '')
    await expect(mainToolbar.getByRole('button', { name: 'Full screen', exact: true })).toBeVisible()

    // Return to visual mode and verify imperative Markdown export + toolbar Export menu.
    await mainToolbar.getByRole('button', { name: 'Split editor', exact: true }).click()
    await expect(sourceArea).toHaveCount(0)
    await expect(docBox).toBeVisible()

    await editorSection.getByRole('button', { name: 'Read markdown handle', exact: true }).click()
    await expect(editorSection).toHaveAttribute('data-editor-md', /omega/)

    await mainToolbar.getByRole('button', { name: 'Export', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Export Markdown', exact: true }).click()
    await expect(telemetry).toContainText('export:markdown:')

    // Collapse caret onto plain paragraph text (outside link/table) so the floating inline toolbar hides.
    await docBox.getByText('omega BETA omega').click()
    await expect(inlineToolbar).toHaveCount(0)
  })

  await test.step('FormField wires aria-labelledby on RichTextEditor, preserves live TableView attrs and controlled html <-> markdown editMode switches', async () => {
    await expect(articleBox).toBeVisible()

    const labelledBy = await articleBox.getAttribute('aria-labelledby')
    expect(labelledBy).toBeTruthy()
    await expect(page.locator(`[id="${labelledBy}"]`)).toHaveText('Article body')

    // Clicking the FormField `<label>` transfers focus to the editor textbox.
    await stage.getByRole('heading', { level: 1 }).click()
    await formSection.locator('label', { hasText: 'Article body' }).click()
    await expect(articleBox).toBeFocused()

    // Live TableView DOM attributes stay synced on the rendered table element.
    const specTable = articleBox.locator('table')
    await expect(specTable).toHaveAttribute('data-alt-rows', '')
    await expect(specTable).toHaveAttribute('data-dashed', '')
    await expect(specTable).toHaveAttribute('data-resizable', 'false')

    // Switching HTML -> Markdown -> HTML preserves headings & tables without escaping HTML tags.
    const switchModeBtn = formSection.getByRole('button', { name: 'Switch edit mode', exact: true })
    await switchModeBtn.click()
    await expect(formSection).toHaveAttribute('data-spec-mode', 'markdown')
    await expect(telemetry).toContainText('specMode:markdown')
    await expect(formSection).toHaveAttribute('data-spec-doc', /## Product brief/)
    await expect(formSection).not.toHaveAttribute('data-spec-doc', /<h2>/)
    await expect(articleBox.getByRole('heading', { level: 2, name: 'Product brief' })).toBeVisible()
    await expect(articleBox.locator('table')).toHaveCount(1)

    await switchModeBtn.click()
    await expect(formSection).toHaveAttribute('data-spec-mode', 'html')
    await expect(telemetry).toContainText('specMode:html')
    await expect(formSection).toHaveAttribute('data-spec-doc', /<h2>Product brief<\/h2>/)
    await expect(formSection).not.toHaveAttribute('data-spec-doc', /&lt;h2&gt;/)
    await expect(articleBox.getByRole('heading', { level: 2, name: 'Product brief' })).toBeVisible()
    await expect(articleBox.locator('table')).toHaveCount(1)

    // Place caret on heading outside table so no floating table inline toolbar lingers during audits.
    await articleBox.getByRole('heading', { level: 2, name: 'Product brief' }).click()
    await expect(formSection.locator('[data-slot="rich-text-editor-inline-toolbar"]')).toHaveCount(0)
  })

  await test.step('autosave writes the pending draft when the editor unmounts before its timer', async () => {
    const autosaveSection = stage.getByTestId('rich-text-autosave-section')
    const toggle = autosaveSection.getByRole('button', { name: 'Toggle autosave notes', exact: true })
    await page.evaluate(() => window.localStorage.removeItem('bench-autosave-notes'))
    await toggle.click()
    const notesBox = autosaveSection.getByRole('textbox', { name: 'Autosave notes', exact: true })
    await notesBox.click()
    await page.keyboard.type('Unsaved thought')
    await expect(notesBox).toHaveText('Unsaved thought')
    // The interval is a minute: nothing is stored yet, and closing now is what writes it.
    expect(await page.evaluate(() => window.localStorage.getItem('bench-autosave-notes'))).toBeNull()
    // Hiding the page (closing the tab, switching app on a phone) writes it too, with the editor still mounted.
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    expect(await page.evaluate(() => window.localStorage.getItem('bench-autosave-notes'))).toContain('Unsaved thought')
    await page.evaluate(() => window.localStorage.removeItem('bench-autosave-notes'))
    await page.keyboard.type(' again')
    expect(await page.evaluate(() => window.localStorage.getItem('bench-autosave-notes'))).toBeNull()
    await toggle.click()
    await expect(notesBox).toHaveCount(0)
    expect(await page.evaluate(() => window.localStorage.getItem('bench-autosave-notes'))).toContain('Unsaved thought again')
    await page.evaluate(() => window.localStorage.removeItem('bench-autosave-notes'))
  })

  await test.step('EmailComposer validates recipients, toggles Cc/Bcc, fills subject/rich body/attachments and fires send callbacks', async () => {
    const toInput = emailForm.getByRole('combobox', { name: 'To', exact: true })
    const copiesBtn = emailForm.getByRole('button', { name: 'Cc, Bcc', exact: true })
    const bodyBox = emailForm.getByRole('textbox', { name: 'Message', exact: true })
    const sendBtn = emailForm.getByRole('button', { name: 'Send', exact: true })
    const problemAlert = emailForm.locator('[data-slot="email-composer-problem"]')

    // Empty draft blocks send with `noRecipient` alert and focuses `To`.
    await sendBtn.click()
    await expect(problemAlert).toHaveText('Add at least one address to send it to.')
    await expect(toInput).toBeFocused()
    await expect(telemetry).toContainText('mailSent:0')

    // Invalid address marks chip `data-invalid`, surfaces ChipsInput alert, and blocks send with `badAddress`.
    await toInput.pressSequentially('not-an-email')
    await page.keyboard.press('Enter')
    await expect(emailForm.locator('[data-slot="chip"][data-invalid]')).toHaveCount(1)
    await expect(emailForm.locator('[data-slot="chips-invalid"]')).toContainText('“not-an-email” is not valid.')

    await sendBtn.click()
    await expect(problemAlert).toHaveText('One of the addresses is not valid.')
    await expect(toInput).toBeFocused()
    await expect(telemetry).toContainText('mailSent:0')

    // Remove invalid chip, then add valid addresses via contact autocomplete and comma separator.
    await emailForm.getByRole('button', { name: 'Remove label not-an-email', exact: true }).click()
    await expect(emailForm.locator('[data-slot="chip"][data-invalid]')).toHaveCount(0)
    await expect(emailForm.locator('[data-slot="chips-invalid"]')).toHaveCount(0)

    await toInput.click()
    await toInput.pressSequentially('ada')
    const suggestions = page.locator('[data-slot="chips-suggestions"]')
    await expect(suggestions).toBeVisible()
    await suggestions.getByRole('option', { name: /Ada Lovelace/ }).click()
    await expect(suggestions).toBeHidden()

    await toInput.click()
    await toInput.pressSequentially('team@sigrid.dev,')
    await expect(emailForm.locator('[data-slot="chip"]')).toHaveCount(2)
    await expect(emailForm.locator('[data-slot="chip"][data-invalid]')).toHaveCount(0)

    // Toggle Cc/Bcc open, shut, then open again and populate both copy fields.
    await expect(copiesBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(emailForm.getByRole('combobox', { name: 'Cc', exact: true })).toHaveCount(0)

    await copiesBtn.click()
    await expect(copiesBtn).toHaveAttribute('aria-expanded', 'true')
    const ccInput = emailForm.getByRole('combobox', { name: 'Cc', exact: true })
    const bccInput = emailForm.getByRole('combobox', { name: 'Bcc', exact: true })
    await expect(ccInput).toBeVisible()
    await expect(bccInput).toBeVisible()

    await copiesBtn.click()
    await expect(copiesBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(emailForm.locator('[data-slot="email-composer-copies"]')).toBeHidden()

    await copiesBtn.click()
    await expect(copiesBtn).toHaveAttribute('aria-expanded', 'true')
    await ccInput.click()
    await ccInput.pressSequentially('grace@example.com,')
    await bccInput.click()
    await bccInput.pressSequentially('alan@example.com,')
    // Once Cc or Bcc holds an address, the toggle stays disabled so recipients cannot be hidden.
    await expect(copiesBtn).toBeDisabled()

    // Subject, rich formatted body, attachment tool & Send button + Ctrl+Enter shortcut.
    await subjectInput.fill('Launch checklist')
    await bodyBox.click()
    await page.keyboard.type('Ready to ship')
    await page.keyboard.press(`${MOD}+a`)
    await emailForm.getByRole('button', { name: 'Bold', exact: true }).click()
    await expect(bodyBox.locator('strong')).toHaveText('Ready to ship')
    await page.keyboard.press('ArrowRight')

    await emailForm.getByRole('button', { name: 'Attach file', exact: true }).click()
    await expect(emailForm.locator('[data-slot="email-composer-attachments"]')).toContainText('budget.pdf')
    await expect(telemetry).toContainText('mailFiles:1')

    await sendBtn.click()
    await expect(problemAlert).toHaveCount(0)
    await expect(telemetry).toContainText('mailSent:1')
    await expect(emailSection).toHaveAttribute('data-mail-sent', /to:ada@example\.com,team@sigrid\.dev/)
    await expect(emailSection).toHaveAttribute('data-mail-sent', /cc:grace@example\.com/)
    await expect(emailSection).toHaveAttribute('data-mail-sent', /bcc:alan@example\.com/)
    await expect(emailSection).toHaveAttribute('data-mail-sent', /subj:Launch checklist/)
    await expect(emailSection).toHaveAttribute('data-mail-sent', /files:1/)

    await subjectInput.focus()
    await page.keyboard.press(`${MOD}+Enter`)
    await expect(telemetry).toContainText('mailSent:2')
  })

  await test.step('resizing across [720, 360, 240], RTL mirroring and responsive sweep preserve state cleanly', async () => {
    const emailWidths: number[] = []
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      const box = (await emailForm.boundingBox())!
      emailWidths.push(box.width)
    }
    expect(emailWidths[0]!).toBeGreaterThan(emailWidths[1]!)
    expect(emailWidths[1]!).toBeGreaterThan(emailWidths[2]!)
    await setStageWidth(page, null)

    // Verify RTL layout flips EmailComposer label to the right of its input without overflow.
    await setBenchState(page, { dir: 'rtl' })
    await expectNoHorizontalOverflow(stage)
    const subjectLabelBox = (await emailForm.locator('label', { hasText: 'Subject' }).boundingBox())!
    const subjectInputBox = (await subjectInput.boundingBox())!
    expect(subjectLabelBox.x).toBeGreaterThan(subjectInputBox.x)
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(fieldBox).toHaveText('Draft B')
        await expect(docBox).toContainText('omega BETA omega')
        await expect(docBox.locator('table')).toHaveCount(1)
        await expect(articleBox.getByRole('heading', { level: 2, name: 'Product brief' })).toBeVisible()
        await expect(subjectInput).toHaveValue('Launch checklist')
        await expect(telemetry).toContainText('aborted:1')
        await expect(telemetry).toContainText('mailSent:2')
        await expect(telemetry).toContainText('mailFiles:1')
      },
    })
  })

  assertNoErrors()
})

test.describe('RichTextField, RichTextEditor and EmailComposer on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap formatting buttons, typing in RichTextEditor & EmailComposer, 44px touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'rich-text')
    const telemetry = stage.getByTestId('rich-text-telemetry')

    const fieldSection = stage.getByTestId('rich-text-field-section')
    const editorSection = stage.getByTestId('rich-text-editor-section')
    const formSection = stage.getByTestId('rich-text-editor-form-section')
    const emailSection = stage.getByTestId('email-composer-section')

    // Tap and type inside RichTextEditor, then tap formatting buttons.
    const mainToolbar = editorSection.locator('[data-slot="rich-text-editor-toolbar"]')
    const docBox = editorSection.getByRole('textbox', { name: 'Document', exact: true })
    await docBox.tap()
    await page.keyboard.type('Touch draft')
    await expect(docBox).toHaveText('Touch draft')
    await mainToolbar.getByRole('button', { name: 'Paste format' }).tap()
    await page.getByRole('menuitemradio', { name: 'Ask every time' }).tap()
    await expect(docBox).toBeFocused()
    await paste(docBox, 'New', '<p>New</p>')
    const choice = editorSection.getByRole('group', { name: /How do you want to paste/ })
    await expect(choice).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })
    await choice.getByRole('button', { name: 'Cancel' }).tap()
    await expect(docBox).toBeFocused()
    await expect(docBox).toHaveText('Touch draft')
    await expect(editorSection.locator('[data-slot="rich-text-editor-footer"]')).toContainText('2 words')

    // Selected through the page: in a touch context Playwright's WebKit selects nothing on a select-all key.
    await docBox.selectText()
    const editorBold = mainToolbar.getByRole('button', { name: 'Bold', exact: true })
    const editorItalic = mainToolbar.getByRole('button', { name: 'Italic', exact: true })
    await editorBold.tap()
    await expect(editorBold).toHaveAttribute('aria-pressed', 'true')
    await editorItalic.tap()
    await expect(editorItalic).toHaveAttribute('aria-pressed', 'true')
    await expect(editorSection).toHaveAttribute('data-editor-html', /<strong>/)
    await expect(editorSection).toHaveAttribute('data-editor-html', /<em>/)

    // Collapse selection so floating inline toolbar hides before touch audit.
    await page.keyboard.press('ArrowRight')
    await expect(editorSection.locator('[data-slot="rich-text-editor-inline-toolbar"]')).toHaveCount(0)

    // Tap through EmailComposer: recipient suggestion, Cc/Bcc toggle, subject, rich body formatting, attachment & send.
    const emailForm = emailSection.getByRole('form', { name: 'New message', exact: true })
    const toInput = emailForm.getByRole('combobox', { name: 'To', exact: true })
    await toInput.tap()
    await toInput.pressSequentially('ada')
    const suggestions = page.locator('[data-slot="chips-suggestions"]')
    await expect(suggestions).toBeVisible()
    await suggestions.getByRole('option', { name: /Ada Lovelace/ }).tap()
    await expect(suggestions).toBeHidden()
    await expect(emailForm.locator('[data-slot="chip-text"]')).toHaveText(['Ada Lovelace'])

    const copiesBtn = emailForm.getByRole('button', { name: 'Cc, Bcc', exact: true })
    await copiesBtn.tap()
    await expect(copiesBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(emailForm.getByRole('combobox', { name: 'Cc', exact: true })).toBeVisible()

    const subjectInput = emailForm.getByRole('textbox', { name: 'Subject', exact: true })
    await subjectInput.tap()
    await page.keyboard.type('Phone update')
    await expect(subjectInput).toHaveValue('Phone update')

    const bodyBox = emailForm.getByRole('textbox', { name: 'Message', exact: true })
    await bodyBox.tap()
    await page.keyboard.type('Sent from phone')
    await bodyBox.selectText()
    const mailBold = emailForm.getByRole('button', { name: 'Bold', exact: true })
    await mailBold.tap()
    await expect(mailBold).toHaveAttribute('aria-pressed', 'true')
    await expect(bodyBox.locator('strong')).toHaveText('Sent from phone')
    await page.keyboard.press('ArrowRight')

    await emailForm.getByRole('button', { name: 'Attach file', exact: true }).tap()
    await expect(telemetry).toContainText('mailFiles:1')

    await emailForm.getByRole('button', { name: 'Send', exact: true }).tap()
    await expect(telemetry).toContainText('mailSent:1')
    await expect(emailSection).toHaveAttribute('data-mail-sent', /to:ada@example\.com/)
    await expect(emailSection).toHaveAttribute('data-mail-sent', /subj:Phone update/)

    // Move focus off form controls before auditing geometry and touch targets.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(fieldSection, 44)
    await expectTouchTargets(editorSection, 44)
    await expectTouchTargets(formSection, 44)
    await expectRichTextTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectRichTextTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
