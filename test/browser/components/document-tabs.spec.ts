// Per-component Playwright E2E suite for `DocumentTabs` and `DocumentTab`:
// supersedes `test/document-tabs.test.tsx` and the DocumentTabs coverage of `test/browser/document-tabs.spec.ts` L1-52
// (pill vs attached over paper & under raised panel, fillets & flush modes, `onReselect` + `activation="manual"`,
// caller `onClick` without `onReselect`, status dot + steady truncated label, `closeDisabled` vs ×/Delete/middle-click,
// `onAdd`/`addLabel`/`addShortcut` + `ids` linkage, `[720, 360, 240]` resize, RTL, and mobile touch).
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

// Attached `DocumentTabs` sets `gap-(--radius-lg)` (10px on BASE_THEME soft shape) on `tabs-list` to clear corner
// fillets, and a `closeDisabled` × button uses `disabled:pointer-events-none` over its parent `TabsTrigger` padding.
const DOCUMENT_TABS_AUDIT_IGNORE = [
  {
    selector: '[data-slot="document-tabs"][data-appearance="attached"] [data-slot="tabs-list"]',
    rule: 'spacing' as const,
    reason: 'Attached DocumentTabs intentionally uses gap-(--radius-lg) for corner fillet clearance',
  },
  {
    selector: '[data-slot="document-tab"] button:disabled',
    rule: 'overlap' as const,
    reason: 'closeDisabled × button has disabled:pointer-events-none so elementFromPoint hits the parent TabsTrigger',
  },
] as const

const itemOf = (scope: Locator, name: string) =>
  scope
    .getByRole('tab', { name, exact: true })
    .locator('xpath=ancestor::*[@data-slot="document-tab"][1]')

const filletSides = (item: Locator) =>
  item
    .locator('[data-slot="document-tab-fillet"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-side')))

/** Verifies zero document/stage overflow and that every `DocumentTabs` and `TabsList` stays inside stage bounds. */
async function expectZeroDocumentTabsOverflow(stage: Locator): Promise<void> {
  const report = await stage.evaluate((node) => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const stageOverflow = node.scrollWidth - node.clientWidth
    const stageBox = node.getBoundingClientRect()
    const spilled: string[] = []
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="document-tabs"], [data-slot="tabs-list"]')) {
      const box = el.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      if (box.left < stageBox.left - 1.5 || box.right > stageBox.right + 1.5) {
        spilled.push(`${el.getAttribute('data-slot')}:${el.getAttribute('aria-label') ?? ''}`)
      }
    }
    return { docOverflow, stageOverflow, spilled }
  })
  expect(report.docOverflow, 'Document horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stageOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.spilled, 'DocumentTabs containers spilling outside stage').toEqual([])
}

test('DocumentTabs fills a closed tab’s space immediately with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'document-tabs', { motion: 'calm' })
  const left = (strip: Locator, name: string) => itemOf(strip, name).evaluate(el => el.getBoundingClientRect().left)

  // Keep the pointer over the strip and measure before moving it or waiting for an animation.
  const attached = stage.getByTestId('under-panel-section')
  const middle = await left(attached, 'Quote')
  await attached.getByRole('button', { name: 'Close Quote', exact: true }).click()
  expect(await left(attached, 'Log')).toBeCloseTo(middle, 0)
  await expect(attached.getByRole('tab', { name: 'Log', exact: true })).toBeFocused()

  await setBenchState(page, { motion: 'premium' })
  const pill = stage.getByTestId('pill-strip-section')
  const first = await left(pill, 'Trip to Lisbon')
  await pill.getByRole('tab', { name: 'Trip to Lisbon', exact: true }).press('Delete')
  expect(await left(pill, 'Ideas')).toBeCloseTo(first, 0)
  await expect(pill.getByRole('tab', { name: 'Ideas', exact: true })).toBeFocused()
  assertNoErrors()
})

test('DocumentTabs pill/attached looks, fillets, onReselect, close handling, ids, resizing and RTL', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'document-tabs')
  const telemetry = stage.getByTestId('document-tabs-telemetry')

  const pillSection = stage.getByTestId('pill-strip-section')
  const sheetSection = stage.getByTestId('attached-sheet-section')
  const underSection = stage.getByTestId('under-panel-section')
  const statusSection = stage.getByTestId('status-close-section')

  await test.step('pill look omits data-edge/data-surface, wires ids + tabpanel + add tooltip, and routes chosen click to caller onClick', async () => {
    const pillRoot = pillSection.locator('[data-slot="document-tabs"]')
    await expect(pillRoot).toHaveAttribute('data-appearance', 'pill')
    expect(await pillRoot.getAttribute('data-edge')).toBeNull()
    expect(await pillRoot.getAttribute('data-surface')).toBeNull()

    const lisbonTab = pillSection.getByRole('tab', { name: 'Trip to Lisbon', exact: true })
    const ideasTab = pillSection.getByRole('tab', { name: 'Ideas', exact: true })
    const panel = pillSection.getByRole('tabpanel')

    // `ids` pass through to tab `id` and `aria-controls`, matching the rendered `tabpanel`.
    await expect(lisbonTab).toHaveAttribute('id', 'draft-tab-a')
    await expect(lisbonTab).toHaveAttribute('aria-controls', 'draft-panel-a')
    await expect(panel).toHaveAttribute('id', 'draft-panel-a')
    await expect(panel).toHaveAccessibleName('Trip to Lisbon')
    await lisbonTab.focus()
    for (let i = 0; i < 6 && !(await panel.evaluate((node) => node === document.activeElement)); i += 1) await page.keyboard.press('Tab')
    await expect(panel).toBeFocused()
    await expect(panel).toHaveCSS('outline', /2px solid/)

    // Without `onReselect`, clicking the already-chosen tab reaches the caller's own `onClick` and does not call `onValueChange`.
    await lisbonTab.click()
    await expect(telemetry).toContainText('pill:a pillChanges:0 ownClicks:1')

    // Switching tab updates `tabpanel` accessible name and `aria-controls` linkage.
    await ideasTab.click()
    await expect(panel).toHaveAccessibleName('Ideas')
    const panelId = await panel.getAttribute('id')
    expect(panelId).toBe('draft-panel-b')
    await expect(ideasTab).toHaveAttribute('aria-controls', panelId!)
    await expect(telemetry).toContainText('pill:b pillChanges:1 ownClicks:1')

    // `+` button exposes `addLabel="New draft"`, shows shortcut `"N"` in its tooltip on Tab focus, and adds a new draft.
    const addBtn = pillSection.getByRole('button', { name: 'New draft', exact: true })
    await expect(addBtn).toBeVisible()
    await ideasTab.focus()
    await page.keyboard.press('Tab')
    await expect(addBtn).toBeFocused()
    const tooltip = page.locator('[data-slot="tooltip-content"]')
    await expect(tooltip).toBeVisible({ timeout: 500 })
    await expect(tooltip).toContainText('New draft')
    await expect(tooltip.locator('[data-slot="tooltip-shortcut"]')).toHaveText('N')
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()

    await addBtn.click()
    const draft3Tab = pillSection.getByRole('tab', { name: 'Draft 3', exact: true })
    await expect(draft3Tab).toHaveAttribute('aria-selected', 'true')
    await expect(panel).toHaveAccessibleName('Draft 3')

    // Close the added draft and return to `Trip to Lisbon` so the strip stays compact for narrow sweep.
    await pillSection.getByRole('button', { name: 'Close Draft 3', exact: true }).click()
    await expect(draft3Tab).toHaveCount(0)
    await lisbonTab.click()
    await expect(lisbonTab).toHaveAttribute('aria-selected', 'true')
  })

  await test.step('attached over paper sheet defaults to edge="bottom", surface="paper", top accent bar and first-tab hidden start fillet', async () => {
    const sheetRoot = sheetSection.locator('[data-slot="document-tabs"]')
    const replyTab = sheetSection.getByRole('tab', { name: 'Reply', exact: true })
    const replyItem = itemOf(sheetSection, 'Reply')
    const sheetBody = sheetSection.getByTestId('attached-sheet-body')

    expect(await replyTab.getAttribute('aria-controls')).toBeNull()
    await expect(sheetRoot).toHaveAttribute('data-appearance', 'attached')
    await expect(sheetRoot).toHaveAttribute('data-edge', 'bottom')
    await expect(sheetRoot).toHaveAttribute('data-surface', 'paper')
    await expect(replyItem).toHaveClass(/rounded-t-lg/)
    await expect(replyItem).toHaveClass(/bg-paper/)
    await expect(replyItem.locator('[data-slot="document-tab-accent"]')).toHaveClass(/top-0/)

    const sheetBg = await sheetBody.evaluate((el) => getComputedStyle(el).backgroundColor)
    await expect(replyItem).toHaveCSS('background-color', sheetBg)

    // Both corners are hidden on glass. On an opaque sheet only the first tab's start corner stays hidden.
    expect(await filletSides(replyItem)).toEqual(['start', 'end'])
    await expect(replyItem.locator('[data-slot="document-tab-fillet"][data-side="start"]')).toHaveClass(/group-first\/document-tab:hidden/)
    await expect(replyItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(0)
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(replyItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(1)
    await page.emulateMedia({ forcedColors: 'none' })

    await setBenchState(page, { theme: 'ashfall' })
    await expect(replyItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(1)

    // Selecting the second tab shows both start and end fillets under a solid theme.
    await sheetSection.getByRole('tab', { name: 'Quote', exact: true }).click()
    const quoteItem = itemOf(sheetSection, 'Quote')
    await expect(quoteItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(2)
    await replyTab.click()
    await setBenchState(page, { theme: 'dreamdiver' })
  })

  await test.step('attached under raised panel hangs 1px below panel, keeps tab geometry steady on reselect/manual activation, and respects flush modes', async () => {
    const sample = underSection.getByTestId('under-panel-sample')
    const panel = sample.getByTestId('under-panel')
    const underRoot = sample.locator('[data-slot="document-tabs"]')
    const chosen = sample.locator('[data-slot="document-tab"][data-selected]')
    const tabs = sample.getByRole('tab')
    const box = async (locator: Locator) => (await locator.boundingBox())!

    // First tab (`flush="first"`): flush with panel start, 1px over panel bottom line, matching raised surface, 1 visible fillet.
    let [sheet, tab] = [await box(panel), await box(chosen)]
    expect(Math.abs(tab.x - sheet.x)).toBeLessThan(1)
    expect(Math.abs(tab.y - (sheet.y + sheet.height - 1))).toBeLessThan(1)
    await expect(chosen.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(1)
    await expect(panel).toHaveCSS('border-end-start-radius', '0px')
    const raisedSurface = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
    await expect(chosen).toHaveCSS('background-color', raisedSurface)

    // Second tab (`Quote`): both fillets visible, inside panel span, tab #3 (`Log`) does not move.
    const beforeTab3 = await box(tabs.nth(2))
    await tabs.nth(1).click()
    await expect(chosen.getByRole('tab')).toHaveAttribute('aria-expanded', 'true')
    await expect(chosen.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(2)
    ;[sheet, tab] = [await box(panel), await box(chosen)]
    expect(tab.x).toBeGreaterThan(sheet.x)
    expect(tab.x + tab.width).toBeLessThan(sheet.x + sheet.width)
    expect(await box(tabs.nth(2))).toEqual(beforeTab3)
    await expect(telemetry).toContainText('under:b underChanges:1 underReselects:0')

    // Click already-chosen tab: `onReselect` closes panel without calling `onValueChange` or moving tab #3.
    await tabs.nth(1).click()
    await expect(panel).toHaveCount(0)
    await expect(chosen).toHaveCount(0)
    await expect(tabs.nth(1)).toHaveAttribute('aria-expanded', 'false')
    expect(await box(tabs.nth(2))).toEqual(beforeTab3)
    await expect(telemetry).toContainText('under:none underChanges:1 underReselects:1')

    // Enter reopens panel (`onValueChange`); Space on already-chosen tab closes it (`onReselect`, no `onValueChange`).
    await tabs.nth(1).press('Enter')
    await expect(panel).toBeVisible()
    await expect(tabs.nth(1)).toHaveAttribute('aria-expanded', 'true')
    await expect(telemetry).toContainText('under:b underChanges:2 underReselects:1')

    await tabs.nth(1).press('Space')
    await expect(panel).toHaveCount(0)
    await expect(tabs.nth(1)).toHaveAttribute('aria-expanded', 'false')
    await expect(telemetry).toContainText('under:none underChanges:2 underReselects:2')

    // Space reopens panel; Enter on already-chosen tab also invokes `onReselect` without calling `onValueChange`.
    await tabs.nth(1).press('Space')
    await expect(panel).toBeVisible()
    await expect(telemetry).toContainText('under:b underChanges:3 underReselects:2')

    await tabs.nth(1).press('Enter')
    await expect(panel).toHaveCount(0)
    await expect(telemetry).toContainText('under:none underChanges:3 underReselects:3')

    // Manual activation: `ArrowRight` moves focus from chosen `Reply` to `Quote` without calling `onReselect` or `onValueChange`.
    await tabs.nth(0).click()
    await expect(panel).toBeVisible()
    await expect(tabs.nth(0)).toHaveAttribute('aria-expanded', 'true')
    await expect(telemetry).toContainText('under:a underChanges:4 underReselects:3')

    await tabs.nth(0).focus()
    await page.keyboard.press('ArrowRight')
    await expect(tabs.nth(1)).toBeFocused()
    await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('under:a underChanges:4 underReselects:3')

    // Clicking another tab switches selection without calling `onReselect`.
    await tabs.nth(1).click()
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('under:b underChanges:5 underReselects:3')

    // `flush="none"`: first tab hangs under raised panel with bottom bar, `-mt-px`, `gap-(--radius-lg)`, and both fillets visible.
    await underSection.getByRole('button', { name: 'Flush: none', exact: true }).click()
    await tabs.nth(0).click()
    const replyUnderItem = itemOf(sample, 'Reply')
    await expect(underRoot).toHaveAttribute('data-edge', 'top')
    await expect(underRoot).toHaveAttribute('data-surface', 'raised')
    await expect(underRoot).toHaveClass(/-mt-px/)
    await expect(sample.getByRole('tablist')).toHaveClass(/gap-\(--radius-lg\)/)
    await expect(replyUnderItem).toHaveClass(/rounded-b-lg/)
    await expect(replyUnderItem).toHaveClass(/border-b/)
    await expect(replyUnderItem).toHaveClass(/bg-raised/)
    await expect(replyUnderItem).not.toHaveClass(/bg-paper/)
    await expect(replyUnderItem.locator('[data-slot="document-tab-accent"]')).toHaveClass(/bottom-0/)

    expect(await filletSides(replyUnderItem)).toEqual(['start', 'end'])
    await expect(replyUnderItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(2)
    const filletChecks = await replyUnderItem.locator('[data-slot="document-tab-fillet"]').evaluateAll((els) =>
      els.map((el) => ({
        className: el.className,
        svgClass: el.querySelector('svg')?.getAttribute('class') ?? '',
        fillClass: el.querySelector('path:last-child')?.getAttribute('class') ?? '',
      })),
    )
    for (const check of filletChecks) {
      expect(check.className).toContain('top-0')
      expect(check.className).not.toContain('group-first/document-tab:hidden')
      expect(check.svgClass).toContain('-scale-y-100')
      expect(check.fillClass).toBe('fill-raised')
    }

    // `flush="chosen"`: chosen tab omits the start fillet completely from the DOM.
    await underSection.getByRole('button', { name: 'Flush: chosen', exact: true }).click()
    expect(await filletSides(replyUnderItem)).toEqual(['end'])

    // Restore default `flush="first"` on `Reply`.
    await underSection.getByRole('button', { name: 'Flush: first', exact: true }).click()
    await expect(replyUnderItem.locator('[data-slot="document-tab-fillet"]:visible')).toHaveCount(1)
  })

  await test.step('status dot follows steady truncated label, and closeDisabled guards ×, Delete and middle-click while enabled tabs close cleanly', async () => {
    const replyTab = statusSection.getByRole('tab', { name: 'Reply', exact: true })
    const quoteTab = statusSection.getByRole('tab', { name: 'Quote', exact: true })
    const logTab = statusSection.getByRole('tab', { name: 'Log', exact: true })

    // Status dot (`tone="accent"`) appears after `[data-label]` steady truncated title; untoned tab has no dot.
    const dotInfo = await quoteTab.evaluate((tabEl) => {
      const dot = tabEl.querySelector('[data-slot="dot"]')
      const prev = dot?.previousElementSibling ?? null
      return {
        dotClass: dot?.className ?? '',
        prevText: prev?.textContent ?? '',
        prevLabel: prev?.getAttribute('data-label') ?? '',
        innerClass: prev?.firstElementChild?.className ?? '',
      }
    })
    expect(dotInfo.dotClass).toContain('bg-accent-mark')
    expect(dotInfo.prevText).toBe('Quote')
    expect(dotInfo.prevLabel).toBe('Quote')
    expect(dotInfo.innerClass).toContain('truncate')
    await expect(replyTab.locator('[data-slot="dot"]')).toHaveCount(0)

    // The × is out of the Tab order: a tab that closes says the key, one that cannot does not.
    await expect(quoteTab).toHaveAttribute('aria-keyshortcuts', 'Delete')
    await expect(replyTab).not.toHaveAttribute('aria-keyshortcuts')

    // `closeDisabled`: × button stays present and disabled, and Delete + middle-click `auxclick` are ignored.
    const replyCross = statusSection.getByRole('button', { name: 'Close Reply', exact: true })
    await expect(replyCross).toBeDisabled()
    await replyTab.focus()
    await page.keyboard.press('Delete')
    await replyTab.click({ button: 'middle' })
    await expect(replyTab).toHaveCount(1)
    await expect(telemetry).toContainText('statusOpen:a,b,c statusCloses:0')

    // Enabled tab closes via Delete key and transfers focus to the next tab (`Log`).
    await quoteTab.focus()
    await page.keyboard.press('Delete')
    await expect(quoteTab).toHaveCount(0)
    await expect(logTab).toBeFocused()
    await expect(telemetry).toContainText('statusOpen:a,c statusCloses:1')

    // Enabled tab closes via × button click and transfers focus to the previous tab (`Reply`).
    await statusSection.getByRole('button', { name: 'Close Log', exact: true }).click()
    await expect(logTab).toHaveCount(0)
    await expect(replyTab).toBeFocused()
    await expect(telemetry).toContainText('statusOpen:a statusCloses:2')

    // Restore tabs and verify middle-click (`auxclick` button 1) closes an enabled tab.
    await statusSection.getByRole('button', { name: 'Restore tabs', exact: true }).click()
    await expect(quoteTab).toHaveCount(1)
    await quoteTab.click({ button: 'middle' })
    await expect(quoteTab).toHaveCount(0)
    await expect(telemetry).toContainText('statusOpen:a,c statusCloses:3')

    // Restore all 3 tabs before resize & responsive sweep.
    await statusSection.getByRole('button', { name: 'Restore tabs', exact: true }).click()
    await expect(quoteTab).toHaveCount(1)
    await expect(telemetry).toContainText('statusOpen:a,b,c')
  })

  await test.step('resizing across [720, 360, 240], RTL geometry/keyboard reversal and expectResponsiveSweep pass cleanly', async () => {
    const pillList = pillSection.getByRole('tablist', { name: 'Open notes', exact: true })
    const pillNext = pillSection.locator('[data-slot="tabs-scroll-next"]')
    const pillPrev = pillSection.locator('[data-slot="tabs-scroll-prev"]')

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectZeroDocumentTabsOverflow(stage)
    }

    // At 240px, the pill strip overflows its tablist and scroll buttons step horizontally without page overflow.
    await expect(pillNext).toBeEnabled()
    await expect(pillPrev).toBeDisabled()
    await pillNext.click()
    await expect.poll(() => pillList.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await expect(pillPrev).toBeEnabled()
    await pillPrev.click()
    await expect.poll(() => pillList.evaluate((el) => el.scrollLeft)).toBe(0)
    await setStageWidth(page, null)

    // RTL: visual tab order reverses, `+` moves to the visual left, first tab stays flush with panel start (right edge),
    // and ArrowLeft moves forward while ArrowRight moves backward.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectZeroDocumentTabsOverflow(stage)

    const sample = underSection.getByTestId('under-panel-sample')
    const panel = sample.getByTestId('under-panel')
    const underTabs = sample.getByRole('tab')
    const [rBox, qBox, lBox, panelBox] = await Promise.all([
      underTabs.nth(0).boundingBox(),
      underTabs.nth(1).boundingBox(),
      underTabs.nth(2).boundingBox(),
      panel.boundingBox(),
    ])
    expect(rBox!.x).toBeGreaterThan(qBox!.x)
    expect(qBox!.x).toBeGreaterThan(lBox!.x)
    const chosenBox = (await sample.locator('[data-slot="document-tab"][data-selected]').boundingBox())!
    expect(Math.abs(chosenBox.x + chosenBox.width - (panelBox!.x + panelBox!.width))).toBeLessThan(1)

    const addBox = (await sample.locator('[data-slot="document-tabs-add"]').boundingBox())!
    const listBox = (await sample.getByRole('tablist').boundingBox())!
    expect(addBox.x).toBeLessThan(listBox.x)

    await underTabs.nth(0).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(underTabs.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(underTabs.nth(0)).toBeFocused()

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360],
      audit: { ignore: DOCUMENT_TABS_AUDIT_IGNORE },
      preserveState: async () => {
        await expect(pillSection.getByRole('tab', { name: 'Trip to Lisbon', exact: true })).toHaveAttribute('aria-selected', 'true')
        await expect(underSection.getByTestId('under-panel')).toBeVisible()
        await expect(telemetry).toContainText('statusOpen:a,b,c')
      },
    })
  })

  assertNoErrors()
})

test.describe('DocumentTabs on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap switching, tap reselect, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'document-tabs')
    const telemetry = stage.getByTestId('document-tabs-telemetry')
    const pillSection = stage.getByTestId('pill-strip-section')
    const underSection = stage.getByTestId('under-panel-section')
    const underSample = underSection.getByTestId('under-panel-sample')
    const underPanel = underSample.getByTestId('under-panel')
    const underReply = underSample.getByRole('tab', { name: 'Reply', exact: true })

    // Tap switching on pill strip and return to first tab so `tabs-list` rests at scroll 0.
    await pillSection.getByRole('tab', { name: 'Ideas', exact: true }).tap()
    await expect(pillSection.getByRole('tabpanel')).toHaveAccessibleName('Ideas')
    await expect(telemetry).toContainText('pill:b')
    await pillSection.getByRole('tab', { name: 'Trip to Lisbon', exact: true }).tap()
    await expect(pillSection.getByRole('tabpanel')).toHaveAccessibleName('Trip to Lisbon')

    // Tap already-chosen tab in under-panel strip toggles panel closed and back open.
    await expect(underPanel).toBeVisible()
    await underReply.tap()
    await expect(underPanel).toHaveCount(0)
    await expect(underReply).toHaveAttribute('aria-expanded', 'false')
    await underReply.tap()
    await expect(underPanel).toBeVisible()
    await expect(underReply).toHaveAttribute('aria-expanded', 'true')

    const auditOpts = { touch: true, ignore: DOCUMENT_TABS_AUDIT_IGNORE }
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, auditOpts)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, auditOpts)

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, auditOpts)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, auditOpts)

    assertNoErrors()
  })
})
