// Per-component Playwright E2E suite for Batch 8C document-review components & assemblies
// (`DocumentAssistant`, `ContextPicker`, `CitedAnswer`, `SourceExcerpt`, `Citation`, `SourceList`,
// `DocumentSearch`, `TextDiff`, `RevisionReview`, `ExtractionField`, `ExtractionReview`,
// `RedactionPreview`, `RedactionReview`).
// Supersedes all UI assertions from `test/document-patterns.test.tsx` and the `DocumentAssistant`,
// `DocumentSearch`, `RevisionReview`, and `ExtractionReview` flows in `test/browser/narrow-previews.spec.ts`.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

type AskCallLog = {
  step: number
  question: string
  sourceIds: string[]
  aborted: boolean
}

type BenchLog = {
  openedSources: string[]
  askCalls: AskCallLog[]
  resultChanges: Array<string | null>
  searchMatches: Array<{ start: number; end: number } | null>
  revisionChanges: Array<{ text: string; decisions: Readonly<Record<string, 'accepted' | 'rejected' | 'pending'>> }>
}

type ClipboardSpyState = {
  writes: string[]
  deferNext: boolean
  pendingResolve: (() => void) | null
}

/**
 * Installs a deterministic `navigator.clipboard.writeText` spy before page load, supporting both
 * immediate resolution and opt-in deferred writes to verify stale-confirmation guards.
 */
async function installClipboardSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const spy: ClipboardSpyState = {
      writes: [],
      deferNext: false,
      pendingResolve: null,
    }
    ;(window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy = spy
    const mockClipboard = {
      writeText: (text: string) => {
        spy.writes.push(text)
        if (spy.deferNext) {
          spy.deferNext = false
          return new Promise<void>((resolve) => {
            spy.pendingResolve = resolve
          })
        }
        return Promise.resolve()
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

async function deferNextClipboardWrite(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (!spy) throw new Error('Call installClipboardSpy(page) before openBench(page, ...)')
    spy.deferNext = true
    spy.pendingResolve = null
  })
}

async function resolvePendingClipboardWrite(page: Page): Promise<void> {
  await page.evaluate(() => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (spy?.pendingResolve) {
      const done = spy.pendingResolve
      spy.pendingResolve = null
      done()
    }
  })
}

async function readLog(stage: Locator): Promise<BenchLog> {
  const raw = await stage.getByTestId('document-review-bench').getAttribute('data-log')
  expect(raw).not.toBeNull()
  return JSON.parse(raw!) as BenchLog
}

/** Resolves Ark's visually hidden `<input type="checkbox">` alongside its clickable `<label>` wrapper. */
function checkboxParts(container: Locator, name: string | RegExp) {
  const input = container.getByRole('checkbox', { name, exact: typeof name === 'string' })
  const root = input.locator('..')
  return { input, root }
}

/** Measures `[left, top]` of an `ExtractionField`'s verify checkbox label relative to its field wrapper. */
async function relativeVerifyLabelPosition(field: Locator): Promise<[number, number]> {
  return field.locator('[data-slot="checkbox-label"]').evaluate((el) => {
    const host = el.closest('[data-slot="extraction-field"]')!.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    return [Math.round((box.left - host.left) * 100) / 100, Math.round((box.top - host.top) * 100) / 100]
  })
}

/**
 * Verifies 44px coarse-pointer touch targets across visible enabled buttons, text/search inputs,
 * textareas, and Ark Checkbox controls (`[data-slot="checkbox-control"]`, excluding Ark's visually
 * hidden 1x1 `<input type="checkbox">`).
 */
async function expectDocumentReviewTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not([type="hidden"]):not([type="checkbox"]):not(:disabled), textarea:not(:disabled), [data-slot="checkbox-control"]:not([data-disabled])',
    )
    for (const el of targets) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const checkboxRoot = el.closest('[data-slot="checkbox"], [data-slot="checkbox-label"]')
        const name =
          el.getAttribute('aria-label') ||
          checkboxRoot?.textContent?.trim() ||
          el.textContent?.trim() ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Document review components and assemblies cover full behavior, resizing, RTL and adaptivity', async ({ page }) => {
  await installClipboardSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'document-review')

  const assistantSection = stage.getByTestId('assistant-section')
  const citationsSection = stage.getByTestId('citations-section')
  const searchSection = stage.getByTestId('search-section')
  const revisionSection = stage.getByTestId('revision-section')
  const extractionSection = stage.getByTestId('extraction-section')
  const redactionSection = stage.getByTestId('redaction-section')

  // Strictly one h1 on the bench page.
  await expect(stage.locator('h1')).toHaveCount(1)

  await test.step('DocumentSearch finds regex-safe literal matches, reports UTF-16 offsets, wraps via Enter/Shift+Enter and clears cleanly', async () => {
    const field = searchSection.getByRole('searchbox', { name: 'Find in document', exact: true })
    const status = searchSection.getByRole('status')
    const prevBtn = searchSection.getByRole('button', { name: 'Previous match', exact: true })
    const nextBtn = searchSection.getByRole('button', { name: 'Next match', exact: true })

    await expect(status).toContainText('0 / 0')
    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeDisabled()

    // Literal `[a]` (regex metacharacters escaped) matches both `[A]` at UTF-16 1..4 and `[a]` after surrogate pair `👋` at 7..10.
    await field.fill('[a]')
    await expect(status).toContainText('1 / 2')
    await expect(searchSection.locator('mark')).toHaveText('[A]')
    expect((await readLog(stage)).searchMatches.at(-1)).toEqual({ start: 1, end: 4 })

    // Shift+Enter wraps backward to match 2; Enter wraps forward back to match 1.
    await field.press('Shift+Enter')
    await expect(status).toContainText('2 / 2')
    await expect(searchSection.locator('mark')).toHaveText('[a]')
    expect((await readLog(stage)).searchMatches.at(-1)).toEqual({ start: 7, end: 10 })

    await field.press('Enter')
    await expect(status).toContainText('1 / 2')
    await expect(searchSection.locator('mark')).toHaveText('[A]')
    expect((await readLog(stage)).searchMatches.at(-1)).toEqual({ start: 1, end: 4 })

    // Pointer Next / Previous buttons also step and wrap.
    await nextBtn.click()
    await expect(status).toContainText('2 / 2')
    await prevBtn.click()
    await expect(status).toContainText('1 / 2')

    // Non-matching query announces zero matches and disables navigation buttons.
    await field.fill('missing')
    await expect(status).toContainText('0 / 0')
    await expect(searchSection.getByText('No matching passages', { exact: true })).toBeVisible()
    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeDisabled()
    expect((await readLog(stage)).searchMatches.at(-1)).toBeNull()

    // Clear button empties query and returns focus to the searchbox.
    await searchSection.getByRole('button', { name: 'Clear the search', exact: true }).click()
    await expect(field).toHaveValue('')
    await expect(field).toBeFocused()

    // Leave `[a]` active so the responsive/theme/RTL sweep also audits `<mark>` and enabled match controls.
    await field.fill('[a]')
    await expect(status).toContainText('1 / 2')
  })

  await test.step('TextDiff and RevisionReview cover copy/idle reset, deferred stale write guard, accept, clone stability, undo, reject focus, revision reset and conflict alert', async () => {
    // Standalone TextDiff with changes preserves whitespace and exposes sr-only Removed / Added prefixes.
    const changedDiff = revisionSection.getByTestId('text-diff-changed').locator('[data-slot="text-diff"]')
    await expect(changedDiff).toHaveCSS('white-space', 'pre-wrap')
    await expect(changedDiff.locator('del').first()).toContainText('Removed')
    await expect(changedDiff.locator('ins').first()).toContainText('Added')

    // Unchanged TextDiff renders `No changes` with zero `<del>` / `<ins>`.
    const unchangedDiff = revisionSection.getByTestId('text-diff-unchanged').locator('[data-slot="text-diff"]')
    await expect(unchangedDiff).toContainText('No changes')
    await expect(unchangedDiff).toContainText('Same copy')
    await expect(unchangedDiff.locator('del')).toHaveCount(0)
    await expect(unchangedDiff.locator('ins')).toHaveCount(0)

    const review = revisionSection.getByTestId('revision-review-wrap')
    const copyBtn = review.getByRole('button', { name: 'Copy', exact: true })

    // Copy writes the original text and flips data-state to `copied`.
    await clearClipboardWrites(page)
    await copyBtn.click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['📚 Print by 14 May'])
    await expect(copyBtn).toHaveAttribute('data-state', 'copied')

    // Accepting the first edit immediately resets CopyButton back to `idle` and updates revised text.
    const acceptBtn = review.getByRole('button', { name: 'Accept', exact: true }).first()
    const acceptWidth = (await acceptBtn.boundingBox())!.width
    await acceptBtn.click()
    // The same button undoes the choice, as wide as it was, so what stands beside it does not move.
    expect((await review.getByRole('button', { name: 'Undo', exact: true }).boundingBox())!.width).toBeCloseTo(acceptWidth, 0)
    await expect(copyBtn).toHaveAttribute('data-state', 'idle')
    await expect(review.getByText('📚 Print by 16 May', { exact: true })).toBeVisible()
    await expect(review.getByText('Accepted', { exact: true })).toBeVisible()
    expect((await readLog(stage)).revisionChanges.at(-1)).toEqual({
      text: '📚 Print by 16 May',
      decisions: { date: 'accepted' },
    })

    // Structurally identical cloned edits keep decisions intact via `useDocumentSnapshot`.
    await revisionSection.getByRole('button', { name: 'Clone edits', exact: true }).click()
    await expect(review.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(1)
    await expect(review.getByText('📚 Print by 16 May', { exact: true })).toBeVisible()

    // Deferred clipboard write superseded by Undo must keep CopyButton in `idle` once the old promise settles.
    await deferNextClipboardWrite(page)
    await copyBtn.click()
    await review.getByRole('button', { name: 'Undo', exact: true }).click()
    await resolvePendingClipboardWrite(page)
    await waitFrames(page, 2)
    await expect(copyBtn).toHaveAttribute('data-state', 'idle')
    expect((await readLog(stage)).revisionChanges.at(-1)).toEqual({
      text: '📚 Print by 14 May',
      decisions: { date: 'pending' },
    })

    // Rejecting edit 0 moves focus directly to the Undo button in that group.
    await review.getByRole('button', { name: 'Reject', exact: true }).first().click()
    const undoBtn = review.getByRole('button', { name: 'Undo', exact: true })
    await expect(undoBtn).toBeFocused()
    await expect(review.getByText('Rejected', { exact: true })).toBeVisible()

    // Bumping `revision` prop resets local decisions even when text & edits are unchanged.
    await revisionSection.getByRole('button', { name: 'Bump revision', exact: true }).click()
    await expect(review.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
    await expect(review.getByRole('status').first()).toContainText('0 / 2')

    // Changing `original` to a conflicting string shows `role="alert"` and renders zero buttons.
    await revisionSection.getByRole('button', { name: 'Change original', exact: true }).click()
    await expect(review.getByRole('alert')).toBeVisible()
    await expect(review.getByRole('button')).toHaveCount(0)

    // Restore live RevisionReview and accept edit 0 so responsive/audit sweep checks active decision state.
    await revisionSection.getByRole('button', { name: 'Reset revision', exact: true }).click()
    await review.getByRole('button', { name: 'Accept', exact: true }).first().click()
    await expect(review.getByText('Accepted', { exact: true })).toBeVisible()
  })

  await test.step('ExtractionField and ExtractionReview gate JSON copy on verification, clear verify on edit, keep verify label stationary and guard duplicate ids', async () => {
    // Standalone ExtractionField: verify, clear disables verify, edit swaps Confidence -> Corrected.
    const standaloneField = extractionSection.getByTestId('standalone-extraction-field')
    const invoiceInput = standaloneField.getByRole('textbox', { name: 'Invoice code', exact: true })
    const invoiceVerify = checkboxParts(standaloneField, 'Verify Invoice code')

    await expect(standaloneField.getByText(/^Confidence · 92\s*%$/)).toBeVisible()
    await expect(standaloneField.getByText('Corrected', { exact: true })).toBeHidden()
    await invoiceVerify.root.click()
    await expect(invoiceVerify.input).toBeChecked()

    await invoiceInput.fill('')
    await expect(invoiceVerify.input).not.toBeChecked()
    await expect(invoiceVerify.input).toBeDisabled()

    await invoiceInput.fill('INV-99')
    await expect(invoiceVerify.input).toBeEnabled()
    await expect(invoiceVerify.input).not.toBeChecked()
    await expect(standaloneField.getByText('Corrected', { exact: true })).toBeVisible()
    await expect(standaloneField.getByText(/^Confidence · 92\s*%$/)).toBeHidden()

    // ExtractionReview: JSON copy stays disabled until every field is verified.
    const review = extractionSection.getByTestId('extraction-review-wrap')
    const jsonBtn = review.getByRole('button', { name: 'JSON', exact: true })
    const costRow = review.locator('[data-slot="extraction-field"]').nth(0)
    const shipRow = review.locator('[data-slot="extraction-field"]').nth(1)
    const costVerify = checkboxParts(costRow, 'Verify Cost')
    const shipVerify = checkboxParts(shipRow, 'Verify Shipping budget')

    await expect(jsonBtn).toBeDisabled()
    await costVerify.root.click()
    await expect(costVerify.input).toBeChecked()
    await expect(jsonBtn).toBeDisabled()

    // Measure Verify Shipping budget label position before verifying and editing: must not shift.
    const beforeShipPos = await relativeVerifyLabelPosition(shipRow)
    await shipVerify.root.click()
    await expect(shipVerify.input).toBeChecked()
    await expect(jsonBtn).toBeEnabled()

    await clearClipboardWrites(page)
    await jsonBtn.click()
    await expect.poll(() => getClipboardWrites(page)).toEqual([
      JSON.stringify({ cost: '45', shipping: '€310' }, null, 2),
    ])

    // Editing Cost invalidates verification and disables JSON copy again.
    await costRow.getByRole('textbox', { name: 'Cost', exact: true }).fill('46')
    await expect(costVerify.input).not.toBeChecked()
    await expect(jsonBtn).toBeDisabled()

    // Editing Shipping budget unchecks verify, reveals Corrected, and preserves exact label coordinates.
    await shipRow.getByRole('textbox', { name: 'Shipping budget', exact: true }).fill('€320')
    await expect(shipVerify.input).not.toBeChecked()
    await expect(shipRow.getByText('Corrected', { exact: true })).toBeVisible()
    expect(await relativeVerifyLabelPosition(shipRow)).toEqual(beforeShipPos)

    // Duplicate field ids render an alert instead of fields.
    const dupBtn = extractionSection.getByRole('button', { name: 'Toggle duplicate fields', exact: true })
    await dupBtn.click()
    await expect(review.getByRole('alert')).toContainText('unique identifier')
    await dupBtn.click()
    await expect(review.locator('[data-slot="extraction-field"]')).toHaveCount(2)
    await review.locator('[data-slot="extraction-field"]').nth(1).getByRole('textbox', { name: 'Shipping budget', exact: true }).fill('€320')
    await expect(review.locator('[data-slot="extraction-field"]').nth(1).getByText('Corrected', { exact: true })).toBeVisible()
  })

  await test.step('RedactionPreview hides raw PII completely and RedactionReview toggles email, phone and custom terms live', async () => {
    const standalone = redactionSection.getByTestId('standalone-redaction-preview')
    // Raw email passed to standalone RedactionPreview must never appear anywhere in the document DOM.
    expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('dana@example.org')
    await expect(standalone.getByText('Send to [MASK_1]', { exact: true })).toBeVisible()
    await expect(standalone.getByRole('status').first()).toContainText('Masked text · 1')

    await clearClipboardWrites(page)
    await standalone.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect.poll(() => getClipboardWrites(page)).toEqual(['Send to [MASK_1]'])

    const review = redactionSection.getByTestId('redaction-review-wrap')
    const preview = review.locator('[data-slot="redaction-preview"]')
    const emailCheck = checkboxParts(review, 'Email address')
    const phoneCheck = checkboxParts(review, 'Phone number')
    const originalBox = review.getByRole('textbox', { name: 'Original text', exact: true })
    const termsBox = review.getByRole('textbox', { name: 'Exact terms, one per line', exact: true })
    const copyMaskedBtn = preview.getByRole('button', { name: 'Copy', exact: true })

    await expect(preview.getByRole('status').first()).toContainText('Masked text · 3')
    await expect(preview.getByText('Send proof [MASK_1] to [MASK_2] or [MASK_3].', { exact: true })).toBeVisible()
    const initialPreviewHtml = await preview.evaluate((el) => el.innerHTML)
    expect(initialPreviewHtml).not.toContain('marco@example.org')
    expect(initialPreviewHtml).not.toContain('+39 06 1234 5678')
    expect(initialPreviewHtml).not.toContain('AT-042')

    // Unchecking email reveals email only; unchecking phone reveals phone; clearing terms shows No matches detected.
    await emailCheck.root.click()
    await expect(emailCheck.input).not.toBeChecked()
    await expect(preview.getByRole('status').first()).toContainText('Masked text · 2')
    await expect(preview).toContainText('marco@example.org')

    await phoneCheck.root.click()
    await expect(phoneCheck.input).not.toBeChecked()
    await expect(preview.getByRole('status').first()).toContainText('Masked text · 1')
    await expect(preview).toContainText('+39 06 1234 5678')

    await termsBox.fill('')
    await expect(preview.getByRole('status').first()).toContainText('No matches detected')
    await expect(preview).toContainText('AT-042')

    // Emptying original text disables Copy; restoring masks all 4 entries and copies masked text.
    await originalBox.fill('')
    await expect(copyMaskedBtn).toBeDisabled()

    await originalBox.fill('Send proof AT-042 to marco@example.org or +39 06 1234 5678.')
    await emailCheck.root.click()
    await phoneCheck.root.click()
    await termsBox.fill('AT-042\nproof')
    await expect(preview.getByRole('status').first()).toContainText('Masked text · 4')
    await expect(preview.getByText('Send [MASK_1] [MASK_2] to [MASK_3] or [MASK_4].', { exact: true })).toBeVisible()

    await clearClipboardWrites(page)
    await copyMaskedBtn.click()
    await expect
      .poll(() => getClipboardWrites(page))
      .toEqual(['Send [MASK_1] [MASK_2] to [MASK_3] or [MASK_4].'])
  })

  await test.step('Standalone ContextPicker, CitedAnswer, Citation, SourceExcerpt, SourceList and Italian WordsProvider work', async () => {
    // Standalone ContextPicker: selection, empty state and duplicate-id alert.
    const pickerWrap = citationsSection.getByTestId('standalone-context-picker')
    const s2Check = checkboxParts(pickerWrap, /Paper quote/)
    await expect(s2Check.input).not.toBeChecked()
    await s2Check.root.click()
    await expect(s2Check.input).toBeChecked()

    const emptyToggle = pickerWrap.getByRole('button', { name: 'Toggle empty picker', exact: true })
    await emptyToggle.click()
    await expect(pickerWrap.getByText('No sources available', { exact: true })).toBeVisible()
    await emptyToggle.click()

    const dupToggle = pickerWrap.getByRole('button', { name: 'Toggle duplicate picker', exact: true })
    await dupToggle.click()
    await expect(pickerWrap.getByRole('alert')).toContainText('unique identifier')
    await dupToggle.click()

    // Standalone CitedAnswer: dedupes repeated `s1`, renders `[Source unavailable]` for missing id, `[No citation]` for unverified part.
    const citedWrap = citationsSection.getByTestId('standalone-cited-answer')
    await expect(citedWrap.getByRole('button', { name: /Citation/ })).toHaveCount(2)
    await expect(citedWrap.getByText('[Source unavailable]', { exact: true })).toBeVisible()
    await expect(citedWrap.getByText('[No citation]', { exact: true })).toBeVisible()

    // Standalone Citation opens HoverCard dialog, fires onOpenSource, and closes on Escape returning focus.
    const standaloneCitations = citationsSection.getByTestId('standalone-citations')
    const openCitationBtn = standaloneCitations.getByRole('button', { name: /Open source · Editorial brief/ })
    await openCitationBtn.click()
    const previewDialog = page.getByRole('dialog', { name: /Editorial brief/ })
    await expect(previewDialog).toBeVisible()
    await expect(previewDialog).toContainText('800 numbered copies')
    await previewDialog.getByRole('button', { name: 'Open source', exact: true }).click()
    expect((await readLog(stage)).openedSources).toContain('s1')
    await page.keyboard.press('Escape')
    await expect(previewDialog).toBeHidden()
    await expect(openCitationBtn).toBeFocused()

    // Standalone SourceExcerpt fires onOpenSource directly.
    await citationsSection.getByTestId('standalone-source-excerpt').getByRole('button', { name: 'Open source', exact: true }).click()
    expect((await readLog(stage)).openedSources.filter((id) => id === 's1')).toHaveLength(2)

    // Standalone SourceList expands/collapses its Disclosure and empty SourceList shows `No sources available`.
    const listWrap = citationsSection.getByTestId('standalone-source-list')
    const disclosureBtn = listWrap.getByRole('button', { name: /Sources/ })
    await expect(disclosureBtn).toHaveAttribute('aria-expanded', 'false')
    await disclosureBtn.click()
    await expect(disclosureBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(listWrap.locator('[data-slot="source-excerpt"]')).toHaveCount(2)
    await disclosureBtn.click()
    await expect(disclosureBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(listWrap.getByTestId('empty-source-list')).toContainText('No sources available')

    // Italian WordsProvider with duplicate source ids renders `[Fonte non disponibile]`.
    await expect(citationsSection.getByTestId('italian-cited-section')).toContainText('[Fonte non disponibile]')
  })

  await test.step('DocumentAssistant enforces source gating, Stop abort, Retry error/recovery, late-answer ignore, snapshot invalidation, controlled result, duplicate ids and local search', async () => {
    const providerModeBtn = assistantSection.getByRole('button', { name: 'Provider mode', exact: true })
    await providerModeBtn.click()
    const providerControls = assistantSection.getByTestId('provider-controls')

    // Provider starts with zero sources selected -> Ask is disabled.
    const askBtn = () => assistantSection.getByRole('button', { name: 'Ask', exact: true })
    const promptBox = () => assistantSection.getByRole('textbox', { name: 'Ask about these sources', exact: true })
    await expect(askBtn()).toBeDisabled()
    await expect(assistantSection.getByText('Select at least one source', { exact: true })).toBeVisible()

    // Select only source `a` (`Print`) -> Ask enables; submitting sends only `[sources[0]]`.
    await checkboxParts(assistantSection, 'Print').root.click()
    await expect(askBtn()).toBeEnabled()
    await askBtn().click()
    await expect.poll(async () => (await readLog(stage)).askCalls[0]?.sourceIds).toEqual(['a'])

    // Stop aborts the in-flight signal immediately and reveals Retry.
    await assistantSection.getByRole('button', { name: 'Stop', exact: true }).click()
    await expect.poll(async () => (await readLog(stage)).askCalls[0]?.aborted).toBe(true)
    await expect(promptBox()).toBeFocused()
    await expect(assistantSection.getByText('Request stopped', { exact: true })).toBeVisible()

    // First Retry fails without leaking internal error text.
    await assistantSection.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(assistantSection.getByText('Could not retrieve an answer', { exact: true })).toBeVisible()
    await expect(assistantSection).not.toContainText('private error')

    // Second Retry resolves `Current` with deduped citation `a` and `[Source unavailable]` for unselected `b`.
    await assistantSection.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(assistantSection.getByText('Current', { exact: true })).toBeVisible()

    // Resolving stale call #1 late must never overwrite the current answer.
    await providerControls.getByRole('button', { name: 'Resolve late 1', exact: true }).click()
    await waitFrames(page, 2)
    await expect(assistantSection.getByText('Late answer')).toHaveCount(0)
    await expect(assistantSection.getByText('Current', { exact: true })).toBeVisible()
    await expect(assistantSection.getByText('[Source unavailable]', { exact: true })).toBeVisible()
    await expect(assistantSection.getByRole('button', { name: /Citation/ })).toHaveCount(1)

    // Typing a draft and adding a 3rd source preserves answer, checked states (`true, false, false`), and draft.
    await promptBox().fill('Next draft')
    await providerControls.getByRole('button', { name: 'Add private source', exact: true }).click()
    await expect(assistantSection.getByText('Current', { exact: true })).toBeVisible()
    const checkedAfterAdd = await assistantSection
      .getByRole('checkbox')
      .evaluateAll((els) => els.map((el) => el.getAttribute('aria-checked')))
    expect(checkedAfterAdd).toEqual(['true', 'false', 'false'])
    await expect(promptBox()).toHaveValue('Next draft')

    // Editing source 0 text invalidates the current answer; starting call #4 then clearing sources aborts it.
    await providerControls.getByRole('button', { name: 'Edit source text', exact: true }).click()
    await expect(assistantSection.getByText('Current', { exact: true })).toHaveCount(0)
    await askBtn().click()
    await expect.poll(async () => (await readLog(stage)).askCalls.length).toBe(4)

    await providerControls.getByRole('button', { name: 'Clear sources', exact: true }).click()
    await expect.poll(async () => (await readLog(stage)).askCalls[3]?.aborted).toBe(true)

    // Restoring sources forgets removed permission and ignores stale call #4 resolution (`Obsolete`).
    await providerControls.getByRole('button', { name: 'Restore sources', exact: true }).click()
    await providerControls.getByRole('button', { name: 'Resolve late 2', exact: true }).click()
    await waitFrames(page, 2)
    await expect(assistantSection.getByText('Obsolete')).toHaveCount(0)
    await expect(askBtn()).toBeDisabled()
    await expect(promptBox()).toBeDisabled()

    // Controlled `selectedIds` + `result`: matches on `['a', 'b']`, clears and invokes `onResultChange(null)` on `['b']`.
    await providerControls.getByRole('button', { name: 'Controlled result a b', exact: true }).click()
    await expect(assistantSection.getByText('Current', { exact: true })).toBeVisible()
    await providerControls.getByRole('button', { name: 'Controlled result b', exact: true }).click()
    await expect(assistantSection.getByText('Current', { exact: true })).toHaveCount(0)
    await expect.poll(async () => (await readLog(stage)).resultChanges).toContain(null)

    // Duplicate source ids show `role="alert"` (`unique identifier`) and remove the Ask button.
    await providerControls.getByRole('button', { name: 'Duplicate source ids', exact: true }).click()
    await expect(assistantSection.getByRole('alert')).toContainText('unique identifier')
    await expect(assistantSection.getByRole('button', { name: 'Ask', exact: true })).toHaveCount(0)

    // Switch back to Local mode and execute a local passage search with citation preview.
    await assistantSection.getByRole('button', { name: 'Local mode', exact: true }).click()
    await checkboxParts(assistantSection, /Delivery note/).root.click()
    await expect(checkboxParts(assistantSection, /Delivery note/).input).not.toBeChecked()
    const localDraft = assistantSection.getByRole('textbox', { name: 'Ask about these sources', exact: true })
    await localDraft.fill('budget')
    await assistantSection.getByRole('button', { name: 'Search passages', exact: true }).click()
    await expect(localDraft).toBeFocused()

    const localAnswer = assistantSection.locator('[data-slot="cited-answer"]')
    await expect(localAnswer).toContainText('€4,800')
    await expect(localAnswer).not.toContainText('€320')

    const cite = localAnswer.getByRole('button', { name: /Citation.*Print estimate/ })
    await cite.click()
    const citeDialog = page.getByRole('dialog', { name: /Print estimate/ })
    await expect(citeDialog).toContainText('including proofs')
    await page.keyboard.press('Escape')
    await expect(citeDialog).toBeHidden()
  })

  await test.step('resizing across [720, 360, 240], RTL logical mirroring and responsive sweep preserve state cleanly', async () => {
    // RTL flips DocumentSearch controls and SourceExcerpt logical start border cleanly.
    const searchField = searchSection.getByRole('searchbox', { name: 'Find in document', exact: true })
    const prevBtn = searchSection.getByRole('button', { name: 'Previous match', exact: true })
    const nextBtn = searchSection.getByRole('button', { name: 'Next match', exact: true })
    const excerptQuote = citationsSection.getByTestId('standalone-source-excerpt').locator('blockquote')

    await expect(excerptQuote).toHaveCSS('border-left-width', '2px')
    expect((await searchField.boundingBox())!.x).toBeLessThan((await prevBtn.boundingBox())!.x)
    expect((await prevBtn.boundingBox())!.x).toBeLessThan((await nextBtn.boundingBox())!.x)

    await setBenchState(page, { dir: 'rtl' })
    await expectNoHorizontalOverflow(stage)
    // SourceExcerpt intentionally sets `dir="auto"` on blockquote so Latin prose keeps its LTR start border inside RTL UI.
    await expect(excerptQuote).toHaveAttribute('dir', 'auto')
    await expect(excerptQuote).toHaveCSS('border-left-width', '2px')
    expect((await searchField.boundingBox())!.x).toBeGreaterThan((await prevBtn.boundingBox())!.x)
    expect((await prevBtn.boundingBox())!.x).toBeGreaterThan((await nextBtn.boundingBox())!.x)
    await setBenchState(page, { dir: 'ltr' })

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(assistantSection.locator('[data-slot="cited-answer"]')).toContainText('€4,800')
        await expect(searchSection.getByRole('status')).toContainText('1 / 2')
        await expect(revisionSection.getByTestId('revision-review-wrap').getByText('Accepted', { exact: true })).toBeVisible()
        await expect(
          extractionSection.getByTestId('extraction-review-wrap').locator('[data-slot="extraction-field"]').nth(1).getByText('Corrected', { exact: true }),
        ).toBeVisible()
        await expect(
          redactionSection.getByTestId('redaction-review-wrap').locator('[data-slot="redaction-preview"] [role="status"]').first(),
        ).toContainText('Masked text · 4')
      },
    })
  })

  assertNoErrors()
})

test.describe('Document review components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap flows, 44px DocumentSearch button spacing, stationary ExtractionField verify label, touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    await installClipboardSpy(page)
    const { stage, assertNoErrors } = await openBench(page, 'document-review')

    const assistantSection = stage.getByTestId('assistant-section')
    const searchSection = stage.getByTestId('search-section')
    const revisionSection = stage.getByTestId('revision-section')
    const extractionSection = stage.getByTestId('extraction-section')
    const redactionSection = stage.getByTestId('redaction-section')

    // 1. Local DocumentAssistant tap search, focus preservation, and citation HoverCard preview.
    await checkboxParts(assistantSection, /Delivery note/).root.tap()
    const draft = assistantSection.getByRole('textbox', { name: 'Ask about these sources', exact: true })
    await draft.fill('budget')
    await assistantSection.getByRole('button', { name: 'Search passages', exact: true }).tap()
    await expect(draft).toBeFocused()
    await expect(draft).toBeInViewport()

    const answer = assistantSection.locator('[data-slot="cited-answer"]')
    await expect(answer).toContainText('€4,800')
    await expect(answer).not.toContainText('€320')

    await answer.getByRole('button', { name: /Citation.*Print estimate/ }).tap()
    const preview = page.getByRole('dialog', { name: /Print estimate/ })
    await expect(preview).toContainText('including proofs')
    await page.keyboard.press('Escape')
    await expect(preview).toBeHidden()

    // 2. DocumentSearch: Prev/Next buttons maintain >= 44px center-to-center spacing on coarse touch pointers.
    const searchField = searchSection.getByRole('searchbox', { name: 'Find in document', exact: true })
    await searchField.fill('[a]')
    const prevBtn = searchSection.getByRole('button', { name: 'Previous match', exact: true })
    const nextBtn = searchSection.getByRole('button', { name: 'Next match', exact: true })
    const prevBox = (await prevBtn.boundingBox())!
    const nextBox = (await nextBtn.boundingBox())!
    expect(nextBox.x - prevBox.x).toBeGreaterThanOrEqual(44)
    await nextBtn.tap()
    await expect(searchSection.getByRole('status')).toContainText('2 / 2')

    // 3. RevisionReview: tap Accept -> Undo updates revised text cleanly.
    const revWrap = revisionSection.getByTestId('revision-review-wrap')
    await revWrap.getByRole('button', { name: 'Accept', exact: true }).first().tap()
    await expect(revWrap.getByText('📚 Print by 16 May', { exact: true })).toBeVisible()
    await revWrap.getByRole('button', { name: 'Undo', exact: true }).tap()
    await expect(revWrap.getByText('📚 Print by 14 May', { exact: true })).toBeVisible()

    // 4. ExtractionReview: verify checkbox label stays completely stationary across tap Verify + edit to Corrected.
    const extWrap = extractionSection.getByTestId('extraction-review-wrap')
    const shipRow = extWrap.locator('[data-slot="extraction-field"]').nth(1)
    const shipVerify = checkboxParts(shipRow, 'Verify Shipping budget')
    await shipVerify.root.scrollIntoViewIfNeeded()
    const before = await relativeVerifyLabelPosition(shipRow)
    await shipVerify.root.tap()
    await expect(shipVerify.input).toBeChecked()
    await shipRow.getByRole('textbox', { name: 'Shipping budget', exact: true }).fill('€320')
    await expect(shipVerify.input).not.toBeChecked()
    await expect(shipRow.getByText('Corrected', { exact: true })).toBeVisible()
    expect(await relativeVerifyLabelPosition(shipRow)).toEqual(before)

    // 5. RedactionReview: tap Email address checkbox toggles mask count live.
    const redWrap = redactionSection.getByTestId('redaction-review-wrap')
    const emailCheck = checkboxParts(redWrap, 'Email address')
    await emailCheck.root.tap()
    await expect(emailCheck.input).not.toBeChecked()
    await expect(redWrap.locator('[data-slot="redaction-preview"] [role="status"]').first()).toContainText('Masked text · 2')
    await emailCheck.root.tap()
    await expect(emailCheck.input).toBeChecked()
    await expect(redWrap.locator('[data-slot="redaction-preview"] [role="status"]').first()).toContainText('Masked text · 3')

    // Move focus off interactive controls before geometry and contrast audits.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectDocumentReviewTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectDocumentReviewTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectDocumentReviewTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
