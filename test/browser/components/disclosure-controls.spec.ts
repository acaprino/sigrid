// Per-component Playwright E2E suite for `Disclosure`, `SearchField`, `CopyButton`, `FileDrop`,
// `FilterBar` and `FilterPopover` (supersedes `CopyButton confirmFill` assertions from `test/interaction.test.tsx`,
// plus keyboard reveal, clear/Escape focus, file upload/refusal, compound rules, resizing, RTL and mobile touch).
import { expect, test, type Locator, type Page } from 'playwright/test'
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

type ClipboardSpyState = {
  writes: string[]
  shouldFail: boolean
}

/** Stubs `navigator.clipboard.writeText` before page load so headless Chromium never blocks on permission prompts. */
async function installClipboardSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const spy: ClipboardSpyState = { writes: [], shouldFail: false }
    ;(window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy = spy
    const mockClipboard = {
      writeText: async (text: string) => {
        if (spy.shouldFail) throw new Error('clipboard denied')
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

async function setClipboardFail(page: Page, shouldFail: boolean): Promise<void> {
  await page.evaluate((fail) => {
    const spy = (window as unknown as { __sigridClipboardSpy?: ClipboardSpyState }).__sigridClipboardSpy
    if (!spy) throw new Error('Call installClipboardSpy(page) before openBench(page, ...)')
    spy.shouldFail = fail
  }, shouldFail)
}

/**
 * Verifies 44px touch targets for `FileDrop` while excluding Ark's visually-hidden `aria-hidden="true"` `1x1`
 * `<FileUpload.HiddenInput />` (which lives outside the accessibility tree and tab order).
 */
async function expectFileDropTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    for (const el of node.querySelectorAll<HTMLElement>('button:not(:disabled)')) {
      if (el.getAttribute('aria-hidden') === 'true') continue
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
        issues.push(`${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `FileDrop controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Disclosure honours its own animated prop when the global preference is off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'disclosure-controls', { motion: 'off' })
  const trigger = stage.getByRole('button', { name: /Initial overview/ })
  await trigger.click()
  await trigger.click()
  const panel = stage.locator('[data-slot="disclosure-panel"][data-reveal]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveCSS('transition-property', /height/)
  // The bench also sets Minimal in off mode. A local opt-in keeps that movement filter.
  await expect(panel).toHaveCSS('transition-duration', /^0s(, 0s)*$/)
  await setBenchState(page, { motion: 'calm' })
  await expect(panel).not.toHaveCSS('transition-duration', /^0s(, 0s)*$/)
  // What leaves is quicker than what arrives.
  await setBenchState(page, { motion: 'premium' })
  const slowest = (el: Element) => Math.max(...getComputedStyle(el).transitionDuration.split(',').map(parseFloat))
  const opening = await panel.evaluate(slowest)
  await trigger.click()
  expect(await stage.locator('[data-slot="disclosure-panel"][data-reveal][data-state="closed"]').evaluate(slowest)).toBeLessThan(opening)
  // The arrow that turns starts from its label in right to left too, and still ends pointing down.
  const turn = trigger.locator('[data-slot="disclosure-chevron"] > span')
  await setBenchState(page, { dir: 'rtl' })
  await expect(turn).toHaveCSS('scale', '-1 1')
  await expect(turn).toHaveCSS('transform', 'none')
  await trigger.click()
  await expect(turn).toHaveCSS('transform', /^matrix\(0, 1, -1, 0/)
  await setBenchState(page, { dir: 'ltr' })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(panel).toHaveCount(0)
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  assertNoErrors()
})

test('Disclosure, SearchField, CopyButton, FileDrop, FilterBar and FilterPopover behavior, resizing, RTL and adaptivity', async ({ page, browserName }) => {
  await installClipboardSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'disclosure-controls')
  // Escape in a focused search field empties it, natively. WebKit does so on the key identifier `U+001B`, which macOS
  // gives Escape; Playwright's WebKit gives it `Escape`, so there the field is emptied with its button.
  const escapeSearch = async (clear: Locator) => {
    if (browserName === 'webkit') await clear.click()
    else await page.keyboard.press('Escape')
  }
  const telemetry = stage.getByTestId('disclosure-controls-telemetry')

  const disclosureSection = stage.getByTestId('disclosure-section')
  const searchSection = stage.getByTestId('search-section')
  const copySection = stage.getByTestId('copy-section')
  const fileDropSection = stage.getByTestId('file-drop-section')
  const filterSection = stage.getByTestId('filter-section')

  const advTrigger = disclosureSection.getByRole('button', { name: /^Advanced options/ })
  const advRoot = advTrigger.locator('..')
  const advPanel = advRoot.locator('[data-slot="disclosure-panel"]')
  const couponInput = disclosureSection.getByRole('textbox', { name: 'Coupon code', exact: true })

  const catalogSearch = searchSection.getByRole('searchbox', { name: 'Search catalog', exact: true })
  const catalogWrapper = catalogSearch.locator('..')
  const filterSearch = filterSection.getByRole('searchbox', { name: 'Filter invoices', exact: true })
  const filterTrigger = filterSection.getByRole('button', { name: /^Filters/ })

  await test.step('Disclosure covers controlled & uncontrolled open/close via click and Enter/Space, aria-expanded, aria-controls, focusable panel, summary, defaultOpen and disabled', async () => {
    // Controlled Disclosure starts closed with valid `aria-controls` wiring and trailing summary.
    await expect(advTrigger).toHaveAttribute('data-slot', 'disclosure-row')
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(advTrigger).toHaveAttribute('data-state', 'closed')
    const advControlsId = await advTrigger.getAttribute('aria-controls')
    expect(advControlsId).toBeTruthy()
    await expect(advPanel).toHaveAttribute('id', advControlsId!)
    await expect(advPanel).toHaveAttribute('data-state', 'closed')
    await expect(advPanel).toHaveAttribute('hidden', '')
    await expect(advPanel).toBeHidden()
    await expect(advTrigger.locator('[data-slot="disclosure-summary"]')).toHaveText('2 defaults')
    await expect(telemetry).toContainText('discCtrl:false discCtrlChanges:0')

    // Click opens controlled disclosure; revealed content becomes visible and reachable by Tab.
    await advTrigger.click()
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(advTrigger).toHaveAttribute('data-state', 'open')
    await expect(advPanel).toHaveAttribute('data-state', 'open')
    await expect(advPanel).not.toHaveAttribute('hidden', /.*/)
    await expect(advPanel).toBeVisible()
    await expect(telemetry).toContainText('discCtrl:true discCtrlChanges:1')

    await advTrigger.focus()
    await page.keyboard.press('Tab')
    await expect(couponInput).toBeFocused()
    await page.keyboard.type('SAVE15')
    await expect(couponInput).toHaveValue('SAVE15')
    await expect(advTrigger.locator('[data-slot="disclosure-summary"]')).toHaveText('1 coupon set')
    await expect(telemetry).toContainText('coupon:SAVE15')

    // Keyboard Enter closes and Space reopens while keeping in-place panel DOM state intact.
    await advTrigger.focus()
    await expect(advTrigger).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(advPanel).toBeHidden()
    await expect(telemetry).toContainText('discCtrl:false discCtrlChanges:2')

    await page.keyboard.press('Space')
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(advPanel).toBeVisible()
    await expect(couponInput).toHaveValue('SAVE15')
    await expect(telemetry).toContainText('discCtrl:true discCtrlChanges:3')

    // External controlled prop toggle flips open/closed cleanly without calling trigger onClick.
    const externalToggle = disclosureSection.getByRole('button', { name: 'Toggle controlled disclosure', exact: true })
    await externalToggle.click()
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(advPanel).toBeHidden()
    await expect(telemetry).toContainText('discCtrl:false discCtrlChanges:3')

    await externalToggle.click()
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(advPanel).toBeVisible()
    await expect(couponInput).toHaveValue('SAVE15')

    // Uncontrolled Disclosure opens on click, reveals focusable button, and toggles via Enter/Space.
    const kbTrigger = disclosureSection.getByRole('button', { name: /^Keyboard details/ })
    const kbPanel = kbTrigger.locator('..').locator('[data-slot="disclosure-panel"]')
    const kbControlsId = await kbTrigger.getAttribute('aria-controls')
    expect(kbControlsId).toBeTruthy()
    await expect(kbPanel).toHaveAttribute('id', kbControlsId!)
    await expect(kbTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(kbTrigger.locator('[data-slot="disclosure-summary"]')).toHaveText('2 shortcuts')
    await expect(kbPanel).toBeHidden()

    await kbTrigger.click()
    await expect(kbTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(kbPanel).toBeVisible()
    await expect(telemetry).toContainText('discUnctrl:true')
    const revealedBtn = kbPanel.getByRole('button', { name: 'Open advanced options', exact: true })
    await expect(revealedBtn).toBeVisible()
    await revealedBtn.focus()
    await expect(revealedBtn).toBeFocused()

    await kbTrigger.focus()
    await page.keyboard.press('Enter')
    await expect(kbTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(kbPanel).toBeHidden()
    await expect(telemetry).toContainText('discUnctrl:false')

    await page.keyboard.press('Space')
    await expect(kbTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(kbPanel).toBeVisible()
    await expect(telemetry).toContainText('discUnctrl:true')

    // `defaultOpen` uncontrolled Disclosure starts expanded and closes/reopens normally.
    const defaultOpenTrigger = disclosureSection.getByRole('button', { name: /^Initial overview/ })
    const defaultOpenPanel = defaultOpenTrigger.locator('..').locator('[data-slot="disclosure-panel"]')
    await expect(defaultOpenTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(defaultOpenPanel).toBeVisible()
    await expect(defaultOpenPanel).toContainText('Visible immediately on first render')
    await defaultOpenTrigger.click()
    await expect(defaultOpenTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(defaultOpenPanel).toBeHidden()
    await defaultOpenTrigger.click()
    await expect(defaultOpenTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(defaultOpenPanel).toBeVisible()

    // Disabled Disclosure rejects pointer clicks, cannot receive focus and ignores Enter/Space.
    const disabledTrigger = disclosureSection.getByRole('button', { name: /^Restricted settings/ })
    const disabledPanel = disabledTrigger.locator('..').locator('[data-slot="disclosure-panel"]')
    await expect(disabledTrigger).toBeDisabled()
    await expect(disabledTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(disabledPanel).toBeHidden()
    await disabledTrigger.click({ force: true })
    await expect(disabledTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(disabledPanel).toBeHidden()
    await expect(telemetry).toContainText('discDisabled:0')

    await disabledTrigger.evaluate((el: HTMLButtonElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledTrigger).not.toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(disabledPanel).toBeHidden()
    await expect(telemetry).toContainText('discDisabled:0')
  })

  await test.step('the same editor stays mounted and focused across changes of container width', async () => {
    const field = stage.getByRole('textbox', { name: 'Instructions' })
    const trigger = stage.getByRole('button', { name: /Delivery note/ })
    await setStageWidth(page, 720)
    await expect(trigger).toHaveCount(0)
    await field.fill('Reception')
    await setStageWidth(page, 360)
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(field).toBeFocused()
    await trigger.press('Enter')
    await expect(trigger).toHaveAccessibleName('Delivery note Optional')
    await expect(field).toBeHidden()
    await setStageWidth(page, 720)
    await expect(field).toHaveValue('Reception')
    await expect(stage.locator('[data-slot="disclosure-panel"]').filter({ has: page.getByRole('textbox', { name: 'Instructions' }) })).toBeFocused()
    await setStageWidth(page, 360)
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.press('Space')
    await expect(field).toHaveValue('Reception')
    await setStageWidth(page, null)
  })

  await test.step('SearchField filters telemetry, toggles clear button, restores focus on clear, clears on Escape, and handles variants and disabled', async () => {
    const matches = searchSection.getByTestId('search-matches')
    const clearBtn = catalogWrapper.locator('[data-slot="search-field-clear"]')

    await expect(catalogWrapper).toHaveAttribute('data-slot', 'search-field')
    await expect(catalogWrapper).not.toHaveAttribute('data-variant', /.+/)
    await expect(catalogSearch).toHaveAttribute('type', 'search')
    await expect(clearBtn).toHaveCount(0)
    await expect(matches).toContainText('Matches (4):')

    // Typing updates telemetry, filters matches, and reveals the clear button.
    await catalogSearch.click()
    await page.keyboard.type('copper')
    await expect(catalogSearch).toHaveValue('copper')
    await expect(telemetry).toContainText('search:copper')
    await expect(matches).toHaveText('Matches (1): Copper dripper')
    await expect(clearBtn).toBeVisible()
    await expect(clearBtn).toHaveAttribute('aria-label', 'Clear the search')

    // Clicking clear empties value, hides clear button and restores focus to the input.
    await clearBtn.click()
    await expect(catalogSearch).toHaveValue('')
    await expect(telemetry).toContainText('search:empty')
    await expect(matches).toContainText('Matches (4):')
    await expect(clearBtn).toHaveCount(0)
    await expect(catalogSearch).toBeFocused()

    // Pressing Escape on focused `<input type="search">` clears value via native search input semantics and keeps focus.
    await page.keyboard.type('brass')
    await expect(catalogSearch).toHaveValue('brass')
    await expect(clearBtn).toBeVisible()
    await expect(telemetry).toContainText('search:brass')

    await escapeSearch(clearBtn)
    await expect(catalogSearch).toHaveValue('')
    await expect(clearBtn).toHaveCount(0)
    await expect(telemetry).toContainText('search:empty')
    await expect(catalogSearch).toBeFocused()

    // Leave a non-empty search query for RTL clear-position & responsive state-preservation checks.
    await page.keyboard.type('alpine')
    await expect(catalogSearch).toHaveValue('alpine')
    await expect(matches).toHaveText('Matches (1): Alpine compass')
    await expect(clearBtn).toBeVisible()

    // `variant="quiet"` exposes `data-variant="quiet"`, pill radius, custom `clearLabel`, and focus restore.
    const quietSearch = searchSection.getByRole('searchbox', { name: 'Quick search', exact: true })
    const quietWrapper = quietSearch.locator('..')
    await expect(quietWrapper).toHaveAttribute('data-variant', 'quiet')
    await quietSearch.fill('kettle')
    await expect(telemetry).toContainText('quiet:kettle')
    const quietClear = quietWrapper.getByRole('button', { name: 'Reset quick search', exact: true })
    await expect(quietClear).toBeVisible()
    await quietClear.click()
    await expect(quietSearch).toHaveValue('')
    await expect(quietSearch).toBeFocused()
    await expect(quietClear).toHaveCount(0)

    // `variant="inset"` exposes `data-variant="inset"` and clears cleanly on Escape.
    const insetSearch = searchSection.getByRole('searchbox', { name: 'Toolbar search', exact: true })
    const insetWrapper = insetSearch.locator('..')
    await expect(insetWrapper).toHaveAttribute('data-variant', 'inset')
    await insetSearch.click()
    await page.keyboard.type('cedar')
    await expect(insetSearch).toHaveValue('cedar')
    await expect(telemetry).toContainText('inset:cedar')
    await escapeSearch(insetWrapper.locator('[data-slot="search-field-clear"]'))
    await expect(insetSearch).toHaveValue('')
    await expect(telemetry).toContainText('inset:empty')

    // Disabled `SearchField` cannot be focused and hides the clear button even with a non-empty value.
    const disabledSearch = searchSection.getByRole('searchbox', { name: 'Disabled search', exact: true })
    const disabledWrapper = disabledSearch.locator('..')
    await expect(disabledSearch).toBeDisabled()
    await expect(disabledSearch).toHaveValue('Locked query')
    await expect(disabledWrapper.locator('[data-slot="search-field-clear"]')).toHaveCount(0)
    await disabledSearch.evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledSearch).not.toBeFocused()
  })

  await test.step('CopyButton covers confirmFill, data-confirm-fill, data-state="copied", label swap to "Copied!", COPIED_MS reset, icon-only, error and disabled', async () => {
    const confirmHost = copySection.getByTestId('copy-confirm-host')
    const copyConfirmBtn = confirmHost.getByRole('button', { name: 'Copy code', exact: true })
    const confirmStatus = confirmHost.locator('[data-slot="copy-button-status"]')
    const confirmIcon = copyConfirmBtn.locator('[data-slot="copy-button-icon"]')
    const swapSpans = copyConfirmBtn.locator('[data-slot="copy-button-label"] > span')

    await clearClipboardWrites(page)
    await page.mouse.move(0, 0)

    // Idle assertions matching `test/interaction.test.tsx`.
    await expect(copyConfirmBtn).toHaveAttribute('data-slot', 'copy-button')
    await expect(copyConfirmBtn).toHaveAttribute('data-confirm-fill', '')
    await expect(copyConfirmBtn).toHaveAttribute('data-state', 'idle')
    await expect(confirmIcon).not.toHaveAttribute('data-copied', /.*/)
    await expect(swapSpans).toHaveCount(2)
    await expect(swapSpans.nth(0)).toHaveText('Copy code')
    await expect(swapSpans.nth(0)).toBeVisible()
    await expect(swapSpans.nth(0)).not.toHaveAttribute('aria-hidden', 'true')
    await expect(swapSpans.nth(1)).toHaveText('Copied!')
    await expect(swapSpans.nth(1)).toBeHidden()
    await expect(swapSpans.nth(1)).toHaveAttribute('aria-hidden', 'true')
    await expect(confirmStatus).toHaveText('')

    const idleBox = (await copyConfirmBtn.boundingBox())!
    const idleBg = await copyConfirmBtn.evaluate((el) => getComputedStyle(el).backgroundColor)

    // Click writes `'POUR-7Q4K'`, sets `data-state="copied"`, paints confirmFill success surface, and swaps visible label to `'Copied!'`.
    await copyConfirmBtn.click()
    await expect(copyConfirmBtn).toHaveAttribute('data-state', 'copied')
    await expect(copyConfirmBtn).toContainText('Copied!')
    expect(await getClipboardWrites(page)).toEqual(['POUR-7Q4K'])
    await expect(confirmIcon).toHaveAttribute('data-copied', '')
    await expect(swapSpans.nth(0)).toBeHidden()
    await expect(swapSpans.nth(0)).toHaveAttribute('aria-hidden', 'true')
    await expect(swapSpans.nth(1)).toBeVisible()
    await expect(swapSpans.nth(1)).not.toHaveAttribute('aria-hidden', 'true')
    await expect(confirmStatus).toHaveText('Copied!')
    await expect(telemetry).toContainText('copied:POUR-7Q4K copyCount:1')

    await page.mouse.move(0, 0)
    const copiedBox = (await copyConfirmBtn.boundingBox())!
    expect(Math.abs(copiedBox.width - idleBox.width)).toBeLessThanOrEqual(1)
    const copiedBg = await copyConfirmBtn.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(copiedBg).not.toBe(idleBg)

    // After `COPIED_MS` (2000 ms), button resets cleanly back to idle without layout shift.
    await expect(copyConfirmBtn).toHaveAttribute('data-state', 'idle', { timeout: 4500 })
    await expect(confirmIcon).not.toHaveAttribute('data-copied', /.*/)
    await expect(swapSpans.nth(0)).toBeVisible()
    await expect(swapSpans.nth(1)).toBeHidden()
    await expect(confirmStatus).toHaveText('')
    await expect(copyConfirmBtn).toHaveCSS('background-color', idleBg)

    // Icon-only `CopyButton` (no `showLabel`, no `confirmFill`) writes clipboard, sets `data-state="copied"` and resets cleanly.
    const iconHost = copySection.getByTestId('copy-icon-host')
    const copyIconBtn = iconHost.getByRole('button', { name: 'Copy token', exact: true })
    const iconStatus = iconHost.locator('[data-slot="copy-button-status"]')

    await expect(copyIconBtn).not.toHaveAttribute('data-confirm-fill', /.*/)
    await expect(copyIconBtn.locator('[data-slot="copy-button-label"]')).toHaveCount(0)
    await expect(copyIconBtn).toHaveAttribute('data-state', 'idle')

    await copyIconBtn.click()
    await expect(copyIconBtn).toHaveAttribute('data-state', 'copied')
    await expect(copyIconBtn.locator('[data-slot="copy-button-icon"]')).toHaveAttribute('data-copied', '')
    expect(await getClipboardWrites(page)).toEqual(['POUR-7Q4K', 'SIGRID-ICON-88'])
    await expect(iconStatus).toHaveText('Copied')
    await expect(telemetry).toContainText('copied:SIGRID-ICON-88 copyCount:2')
    await expect(copyIconBtn).toHaveAttribute('data-state', 'idle', { timeout: 4500 })
    await expect(iconStatus).toHaveText('')

    // Clipboard refusal transitions cleanly to `data-state="failed"`, fires `onCopyError`, and resets.
    await setClipboardFail(page, true)
    await copyIconBtn.click()
    await expect(copyIconBtn).toHaveAttribute('data-state', 'failed')
    await expect(iconStatus).toHaveText('Could not copy')
    await expect(telemetry).toContainText('copyErrors:1')
    await setClipboardFail(page, false)
    await expect(copyIconBtn).toHaveAttribute('data-state', 'idle', { timeout: 4500 })
    await page.mouse.move(0, 0)

    // Disabled `CopyButton` rejects pointer activation and never writes clipboard.
    const disabledCopyBtn = copySection.getByTestId('copy-disabled-host').getByRole('button', { name: 'Copy locked code', exact: true })
    await expect(disabledCopyBtn).toBeDisabled()
    await disabledCopyBtn.click({ force: true })
    expect(await getClipboardWrites(page)).toEqual(['POUR-7Q4K', 'SIGRID-ICON-88'])
    await expect(telemetry).toContainText('copyCount:2')
  })

  await test.step('FileDrop accepts valid PDF via setInputFiles, refuses disallowed type and oversized file, activates via keyboard, and respects busy and disabled', async () => {
    const activeHost = fileDropSection.getByTestId('file-drop-active')
    const activeZone = activeHost.locator('[data-slot="file-drop"]')
    const activeTrigger = activeHost.getByRole('button', { name: 'Drop PDF or CSV here, or choose a file', exact: true })
    const activeInput = activeHost.locator('input[type="file"]')

    await expect(activeTrigger).toHaveAttribute('data-slot', 'file-drop-trigger')
    await expect(activeTrigger).toHaveAccessibleDescription('PDF or CSV, up to 4 KB')
    await expect(activeZone).not.toHaveAttribute('data-invalid', /.+/)
    await expect(activeHost.getByRole('alert')).toHaveCount(0)

    // Valid PDF upload via `setInputFiles` invokes `onFiles` and updates telemetry.
    await activeInput.setInputFiles({
      name: 'report.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    })
    await expect(telemetry).toContainText('files:report.pdf refused:none')
    await expect(activeHost.getByRole('alert')).toHaveCount(0)
    await expect(activeZone).not.toHaveAttribute('data-invalid', /.+/)

    // Disallowed MIME/extension invokes `onRefuse` (`reason: "type"`) and renders accessible alert error.
    await activeInput.setInputFiles({
      name: 'archive.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('PK\x03\x04'),
    })
    await expect(telemetry).toContainText('files:report.pdf refused:archive.zip:type')
    await expect(activeZone).toHaveAttribute('data-invalid', 'true')
    await expect(activeHost.getByRole('alert')).toHaveText('archive.zip is not a PDF or CSV file.')
    await expect(activeTrigger).toHaveAccessibleDescription(/archive\.zip is not a PDF or CSV file\./)

    // Oversized file (> 4 KB) invokes `onRefuse` (`reason: "size"`) and updates refusal alert.
    await activeInput.setInputFiles({
      name: 'huge.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.alloc(5000, 0x25),
    })
    await expect(telemetry).toContainText('files:report.pdf refused:huge.pdf:size')
    await expect(activeZone).toHaveAttribute('data-invalid', 'true')
    await expect(activeHost.getByRole('alert')).toHaveText('huge.pdf exceeds the 4 KB limit.')

    // Keyboard Enter and Space on focused trigger open the file chooser and accept valid files cleanly.
    await activeTrigger.focus()
    await expect(activeTrigger).toBeFocused()
    const [enterChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.keyboard.press('Enter'),
    ])
    await enterChooser.setFiles({
      name: 'ledger.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('id,amount\n1,42\n'),
    })
    await expect(telemetry).toContainText('files:report.pdf,ledger.csv refused:none')
    await expect(activeHost.getByRole('alert')).toHaveCount(0)
    await expect(activeZone).not.toHaveAttribute('data-invalid', /.+/)

    await activeTrigger.focus()
    await expect(activeTrigger).toBeFocused()
    const [spaceChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.keyboard.press('Space'),
    ])
    await spaceChooser.setFiles({
      name: 'notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n'),
    })
    await expect(telemetry).toContainText('files:report.pdf,ledger.csv,notes.pdf refused:none')

    // Busy state sets `aria-busy`, `aria-disabled`, announces status and keeps focus without opening picker.
    const toggleBusyBtn = fileDropSection.getByRole('button', { name: 'Toggle file busy', exact: true })
    await toggleBusyBtn.click()
    await expect(activeZone).toHaveAttribute('data-busy', 'true')
    await expect(activeTrigger).toHaveAttribute('aria-busy', 'true')
    await expect(activeTrigger).toHaveAttribute('aria-disabled', 'true')
    await expect(activeTrigger).toContainText('Scanning attachment…')
    await expect(activeHost.getByRole('status')).toHaveText('Scanning attachment…')
    await toggleBusyBtn.click()
    await expect(activeZone).not.toHaveAttribute('data-busy', /.+/)
    await expect(activeTrigger).not.toHaveAttribute('aria-busy', /.+/)

    // Disabled `FileDrop` disables trigger & hidden input, skips focus, and never fires `onFiles`.
    const disabledHost = fileDropSection.getByTestId('file-drop-disabled')
    const disabledZone = disabledHost.locator('[data-slot="file-drop"]')
    const disabledTrigger = disabledHost.getByRole('button', { name: 'Uploads locked', exact: true })
    const disabledInput = disabledHost.locator('input[type="file"]')

    await expect(disabledZone).toHaveAttribute('data-disabled', '')
    await expect(disabledTrigger).toBeDisabled()
    await expect(disabledInput).toBeDisabled()
    await disabledTrigger.evaluate((el: HTMLButtonElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledTrigger).not.toBeFocused()
    await disabledTrigger.click({ force: true })
    await expect(telemetry).toContainText('files:report.pdf,ledger.csv,notes.pdf')
  })

  await test.step('FilterBar and FilterPopover support search, adding/editing/removing compound rules, between range, Escape cancel and clear all', async () => {
    const clearAllBtn = filterSection.locator('[data-slot="filter-bar-clear"]')
    const results = filterSection.getByTestId('filter-results')
    const shownBadge = filterSection.getByTestId('filter-shown-badge')
    const popover = page.locator('[data-slot="filter-popover-content"]')

    await expect(filterSection.locator('[data-slot="filter-bar"]')).toBeVisible()
    await expect(clearAllBtn).toHaveCount(0)
    await expect(filterTrigger.locator('[data-slot="count"]')).toHaveCount(0)
    await expect(shownBadge).toHaveText('4 shown')

    // Search query filters results and shows FilterBar's Clear filters button.
    await filterSearch.fill('Marta')
    await expect(telemetry).toContainText('filterQuery:Marta')
    await expect(telemetry).toContainText('filterShown:2')
    await expect(shownBadge).toHaveText('2 shown')
    await expect(results).toContainText('Studio lighting invoice')
    await expect(results).toContainText('Prototype hardware kit')
    await expect(clearAllBtn).toBeVisible()

    await filterSection.locator('[data-slot="search-field-clear"]').click()
    await expect(filterSearch).toHaveValue('')
    await expect(telemetry).toContainText('filterShown:4')
    await expect(clearAllBtn).toHaveCount(0)

    // Open FilterPopover, verify empty message and R3 secondary Apply button.
    await filterTrigger.click()
    await expect(popover).toBeVisible()
    await expect(popover).toContainText('No filters added yet.')
    await expect(popover.getByRole('button', { name: 'Apply', exact: true })).toHaveAttribute('data-variant', 'secondary')

    // Add Rule 1: Field = Status, Operator = is, Value = Open (verifying nested Select keeps popover open).
    await popover.getByRole('button', { name: 'Add filter', exact: true }).click()
    const rule1 = popover.getByRole('group', { name: 'Filter 1', exact: true })
    await expect(rule1).toBeVisible()

    await rule1.getByRole('combobox', { name: 'Field', exact: true }).click()
    await page.getByRole('listbox', { name: 'Field', exact: true }).getByRole('option', { name: 'Status', exact: true }).click()
    await expect(popover).toBeVisible()
    await expect(rule1.getByRole('combobox', { name: 'Condition', exact: true })).toContainText('is')
    await expect(rule1.getByRole('combobox', { name: 'Value', exact: true })).toContainText('Open')

    // Add Rule 2: Field = Amount, Operator = between, From = 400, To = 500.
    await popover.getByRole('button', { name: 'Add filter', exact: true }).click()
    const rule2 = popover.getByRole('group', { name: 'Filter 2', exact: true })
    await expect(rule2).toBeVisible()

    await rule2.getByRole('combobox', { name: 'Field', exact: true }).click()
    await page.getByRole('listbox', { name: 'Field', exact: true }).getByRole('option', { name: 'Amount', exact: true }).click()
    await expect(popover).toBeVisible()

    await rule2.getByRole('combobox', { name: 'Condition', exact: true }).click()
    await page.getByRole('listbox', { name: 'Condition', exact: true }).getByRole('option', { name: 'between', exact: true }).click()
    await expect(popover).toBeVisible()

    const fromInput = rule2.getByRole('spinbutton', { name: 'From', exact: true })
    const toInput = rule2.getByRole('spinbutton', { name: 'To', exact: true })
    await expect(fromInput).toBeVisible()
    await expect(toInput).toBeVisible()
    await fromInput.fill('400')
    await toInput.fill('500')

    await popover.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(popover).toBeHidden()
    await expect(filterTrigger.locator('[data-slot="count"]')).toHaveText('2')
    await expect(telemetry).toContainText('filterRules:2 filterShown:1')
    await expect(shownBadge).toHaveText('1 shown')
    await expect(results).toContainText('Studio lighting invoice')
    await expect(results).not.toContainText('Prototype hardware kit')
    await expect(clearAllBtn).toBeVisible()

    // Reopen popover, edit Rule 2 from `between` to `greater than` 500, and apply.
    await filterTrigger.click()
    await expect(popover).toBeVisible()
    await expect(popover.locator('[data-slot="filter-rule"]')).toHaveCount(2)

    await rule2.getByRole('combobox', { name: 'Condition', exact: true }).click()
    await page.getByRole('listbox', { name: 'Condition', exact: true }).getByRole('option', { name: 'greater than', exact: true }).click()
    await expect(rule2.getByRole('spinbutton', { name: 'To', exact: true })).toHaveCount(0)
    await rule2.getByRole('spinbutton', { name: 'Value', exact: true }).fill('500')
    await popover.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(popover).toBeHidden()
    await expect(telemetry).toContainText('filterRules:2 filterShown:1')
    await expect(results).toContainText('Prototype hardware kit')
    await expect(results).not.toContainText('Studio lighting invoice')

    // Reopen, add an unsaved rule, press Escape -> draft discarded; reopen and remove Rule 2 -> focus moves to Rule 1 remove.
    await filterTrigger.click()
    await expect(popover).toBeVisible()
    await popover.getByRole('button', { name: 'Add filter', exact: true }).click()
    await expect(popover.locator('[data-slot="filter-rule"]')).toHaveCount(3)
    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()
    await expect(telemetry).toContainText('filterRules:2')

    await filterTrigger.click()
    await expect(popover.locator('[data-slot="filter-rule"]')).toHaveCount(2)
    await rule2.getByRole('button', { name: 'Remove filter', exact: true }).click()
    await expect(popover.locator('[data-slot="filter-rule"]')).toHaveCount(1)
    await expect(rule1.getByRole('button', { name: 'Remove filter', exact: true })).toBeFocused()

    await popover.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(popover).toBeHidden()
    await expect(filterTrigger.locator('[data-slot="count"]')).toHaveText('1')
    await expect(telemetry).toContainText('filterRules:1 filterShown:2')

    // Quick status + search + rule all clear together via FilterBar `Clear filters`.
    await filterSearch.fill('Studio')
    await expect(telemetry).toContainText('filterShown:1')
    await clearAllBtn.click()
    await expect(filterSearch).toHaveValue('')
    await expect(filterTrigger.locator('[data-slot="count"]')).toHaveCount(0)
    await expect(clearAllBtn).toHaveCount(0)
    await expect(telemetry).toContainText('filterQuery:empty filterStatus:all filterRules:0 filterShown:4')
    await expect(shownBadge).toHaveText('4 shown')

    // Set one active rule + search query so narrow wrapping and responsive sweep exercise live populated state.
    await filterTrigger.click()
    await popover.getByRole('button', { name: 'Add filter', exact: true }).click()
    await rule1.getByRole('textbox', { name: 'Value', exact: true }).fill('Marta')
    await popover.getByRole('button', { name: 'Apply', exact: true }).click()
    await expect(popover).toBeHidden()
    await filterSearch.fill('Studio')
    await expect(telemetry).toContainText('filterQuery:Studio filterStatus:all filterRules:1 filterShown:1')
  })

  await test.step('FilterBar wraps across [720, 360, 240], RTL mirrors SearchField clear slot, and responsive sweep preserves state in light, dark and RTL', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      const searchBox = (await filterSearch.boundingBox())!
      const triggerBox = (await filterTrigger.boundingBox())!
      const summary = stage.getByRole('button', { name: 'Any status', exact: true })
      const quick = stage.locator('[data-slot="filter-quick"] [aria-label="Quick status"]').first()
      if (width === 720) {
        await expect(summary).toBeHidden()
        await expect(quick).toBeVisible()
        // Above `@[40rem]/filter-bar`, SearchField locks to `w-64` (~256px) alongside the filter trigger.
        expect(searchBox.width).toBeLessThanOrEqual(270)
      } else {
        // Below `@[40rem]/filter-bar`, SearchField spans full bar width and controls wrap underneath.
        expect(triggerBox.y).toBeGreaterThanOrEqual(searchBox.y + searchBox.height - 2)
        await expect(quick).toBeHidden()
        await summary.click()
        await expect(quick).toBeVisible()
        await summary.click()
        await expect(filterSearch).toHaveValue('Studio')
      }
    }
    await setStageWidth(page, null)

    // Verify `dir="rtl"` flips SearchField's clear button from the visual right edge to the visual left edge.
    const catalogClear = catalogWrapper.locator('[data-slot="search-field-clear"]')
    const ltrInputBox = (await catalogSearch.boundingBox())!
    const ltrClearBox = (await catalogClear.boundingBox())!
    expect(ltrClearBox.x).toBeGreaterThan(ltrInputBox.x + ltrInputBox.width / 2)

    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    const rtlInputBox = (await catalogSearch.boundingBox())!
    const rtlClearBox = (await catalogClear.boundingBox())!
    expect(rtlClearBox.x).toBeLessThan(rtlInputBox.x + rtlInputBox.width / 2)

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(advTrigger).toHaveAttribute('aria-expanded', 'true')
        await expect(couponInput).toHaveValue('SAVE15')
        await expect(catalogSearch).toHaveValue('alpine')
        await expect(filterSearch).toHaveValue('Studio')
        await expect(filterTrigger.locator('[data-slot="count"]')).toHaveText('1')
        await expect(telemetry).toContainText('files:report.pdf,ledger.csv,notes.pdf')
        await expect(telemetry).toContainText('filterRules:1 filterShown:1')
      },
    })
  })

  assertNoErrors()
})

test('With motion a removed FilterPopover rule fades, holds its room and closes up, and the list stays while its last rule leaves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'disclosure-controls', { motion: 'premium' })
  const filterSection = stage.getByTestId('filter-section')
  await filterSection.scrollIntoViewIfNeeded()
  const popover = page.locator('[data-slot="filter-popover-content"]')
  const rules = popover.locator('[data-slot="filter-rule"]')
  const leaving = popover.locator('[data-slot="item-exit"]')
  await filterSection.getByRole('button', { name: /^Filters/ }).click()
  await expect(popover).toBeVisible()
  for (let n = 0; n < 2; n += 1) await popover.getByRole('button', { name: 'Add filter', exact: true }).click()
  await expect(rules).toHaveCount(2)

  /** Samples the popover every frame while a rule is leaving: its words, its room and how far they went. */
  const watch = () =>
    popover.evaluate(
      (node) =>
        new Promise<{ heldRoom: boolean; leftmost: number; ms: number }>((done) => {
          const start = performance.now()
          const out = { heldRoom: false, leftmost: Infinity, ms: 0 }
          const frame = () => {
            const exit = node.querySelector<HTMLElement>('[data-slot="item-exit"]')
            const inner = exit?.firstElementChild
            if (exit && inner) {
              out.leftmost = Math.min(out.leftmost, inner.getBoundingClientRect().left - exit.getBoundingClientRect().left)
              if (Number(getComputedStyle(inner).opacity) === 0 && exit.getBoundingClientRect().height > 20) out.heldRoom = true
            }
            const elapsed = performance.now() - start
            if ((exit || elapsed < 400) && elapsed < 3000) requestAnimationFrame(frame)
            else done({ ...out, ms: elapsed })
          }
          requestAnimationFrame(frame)
        }),
    )

  await test.step('a removed rule leaves inert while focus moves to the next rule, holds its room, then closes up', async () => {
    const watching = watch()
    await popover.getByRole('group', { name: 'Filter 1', exact: true }).getByRole('button', { name: 'Remove filter', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await expect(leaving).toHaveAttribute('inert', '')
    await expect(leaving).toHaveAttribute('aria-hidden', 'true')
    await expect(rules).toHaveCount(1)
    await expect(rules.getByRole('button', { name: 'Remove filter', exact: true })).toBeFocused()
    const { heldRoom, leftmost, ms } = await watching
    expect(heldRoom, 'the faded rule kept its room for the pause').toBe(true)
    expect(leftmost, 'its words leave toward the left').toBeLessThan(-4)
    expect(ms, 'leave, pause and close take their time').toBeGreaterThan(300)
    await expect(leaving).toHaveCount(0)
  })

  await test.step('the last rule leaves before the empty message appears', async () => {
    await rules.getByRole('button', { name: 'Remove filter', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await expect(popover.getByText('No filters added yet.', { exact: true })).toHaveCount(0)
    await expect(popover.getByText('No filters added yet.', { exact: true })).toBeVisible()
    await expect(leaving).toHaveCount(0)
  })
  await assertNoErrors()
})

test.describe('Disclosure, SearchField, CopyButton, FileDrop and FilterBar on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero horizontal overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    await installClipboardSpy(page)
    const { stage, assertNoErrors } = await openBench(page, 'disclosure-controls')
    const telemetry = stage.getByTestId('disclosure-controls-telemetry')

    const disclosureSection = stage.getByTestId('disclosure-section')
    const searchSection = stage.getByTestId('search-section')
    const copySection = stage.getByTestId('copy-section')
    const fileDropSection = stage.getByTestId('file-drop-section')
    const filterSection = stage.getByTestId('filter-section')

    // Tap Disclosure to open and type into its revealed field.
    const advTrigger = disclosureSection.getByRole('button', { name: /^Advanced options/ })
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'false')
    await advTrigger.tap()
    await expect(advTrigger).toHaveAttribute('aria-expanded', 'true')
    const couponInput = disclosureSection.getByRole('textbox', { name: 'Coupon code', exact: true })
    await couponInput.tap()
    await page.keyboard.type('MOBILE10')
    await expect(couponInput).toHaveValue('MOBILE10')
    await expect(telemetry).toContainText('discCtrl:true')
    await expect(telemetry).toContainText('coupon:MOBILE10')

    // Tap SearchField, type, clear via tap, then type again so the clear button is also audited on touch.
    const catalogSearch = searchSection.getByRole('searchbox', { name: 'Search catalog', exact: true })
    const catalogWrapper = catalogSearch.locator('..')
    await catalogSearch.tap()
    await page.keyboard.type('kettle')
    await expect(catalogSearch).toHaveValue('kettle')
    const catalogClear = catalogWrapper.locator('[data-slot="search-field-clear"]')
    await expect(catalogClear).toBeVisible()
    await catalogClear.tap()
    await expect(catalogSearch).toHaveValue('')
    await expect(catalogSearch).toBeFocused()
    await page.keyboard.type('brass')
    await expect(catalogSearch).toHaveValue('brass')
    await expect(catalogClear).toBeVisible()

    // Tap CopyButton (`confirmFill`) and verify clipboard write + label swap.
    const copyConfirmBtn = copySection.getByTestId('copy-confirm-host').getByRole('button', { name: 'Copy code', exact: true })
    await copyConfirmBtn.tap()
    await expect(copyConfirmBtn).toHaveAttribute('data-state', 'copied')
    await expect(copyConfirmBtn).toContainText('Copied!')
    expect(await getClipboardWrites(page)).toEqual(['POUR-7Q4K'])

    // Tap FilterPopover trigger, add a Status rule via mobile Select bottom sheet, and apply cleanly.
    const filterTrigger = filterSection.getByRole('button', { name: /^Filters/ })
    const popover = page.locator('[data-slot="filter-popover-content"]')
    await filterTrigger.tap()
    await expect(popover).toBeVisible()
    await expectNoHorizontalOverflow(popover)

    await popover.getByRole('button', { name: 'Add filter', exact: true }).tap()
    const rule1 = popover.getByRole('group', { name: 'Filter 1', exact: true })
    await rule1.getByRole('combobox', { name: 'Field', exact: true }).tap()
    const fieldSheet = page.getByRole('listbox', { name: 'Field', exact: true })
    await expect(fieldSheet).toBeVisible()
    await expectNoHorizontalOverflow(fieldSheet)
    await fieldSheet.getByRole('option', { name: 'Status', exact: true }).tap()
    await expect(fieldSheet).toBeHidden()
    await expect(popover).toBeVisible()

    await popover.getByRole('button', { name: 'Apply', exact: true }).tap()
    await expect(popover).toBeHidden()
    await expect(filterTrigger.locator('[data-slot="count"]')).toHaveText('1')
    await expect(telemetry).toContainText('filterRules:1 filterShown:2')
    await expect(filterSection.locator('[data-slot="filter-bar-clear"]')).toBeVisible()

    // Let CopyButton settle back to idle and move focus off controls before touch geometry and contrast audit.
    await expect(copyConfirmBtn).toHaveAttribute('data-state', 'idle', { timeout: 4500 })
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    // Verify 44px touch targets across all 5 sections (plus >= 96px FileDrop trigger) and zero overflow.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(disclosureSection, 44)
    await expectTouchTargets(searchSection, 44)
    await expectTouchTargets(copySection, 44)
    await expectFileDropTouchTargets(fileDropSection, 44)
    const fileDropBox = (await fileDropSection.getByTestId('file-drop-active').locator('[data-slot="file-drop-trigger"]').boundingBox())!
    expect(fileDropBox.height).toBeGreaterThanOrEqual(96)
    await expectTouchTargets(filterSection, 44)
    await expectCleanAudit(page, { touch: true })

    // Dark LTR audit
    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    // Light RTL audit
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    // Dark RTL touch targets & audit
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(disclosureSection, 44)
    await expectTouchTargets(searchSection, 44)
    await expectTouchTargets(copySection, 44)
    await expectFileDropTouchTargets(fileDropSection, 44)
    await expectTouchTargets(filterSection, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
