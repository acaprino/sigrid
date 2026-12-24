// Per-component Playwright E2E suite for `RadioGroup` (vertical with descriptions & disabled option,
// horizontal orientation, pointer selection, keyboard roving tabindex & wrapping, RTL arrow reversal,
// disabled group, invalid state, controlled external reset, resizing & mobile touch adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectThreeLooks,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Resolves the hidden radio input alongside its clickable Ark `<label data-part="item">`, circle, dot and label text. */
function radioParts(group: Locator, name: string | RegExp) {
  const input = group.getByRole('radio', { name, exact: typeof name === 'string' })
  const item = input.locator('..')
  const control = item.locator('[data-slot="radio-group-item"]')
  const indicator = item.locator('[data-slot="radio-group-indicator"]')
  const text = item.locator('[data-part="item-text"]')
  return { input, item, control, indicator, text }
}

/**
 * Verifies 44px touch targets on coarse-pointer viewports across enabled `[data-slot="radio-group-item"]` controls
 * (whose `pointer-coarse:after:-inset-3.5` and row `pointer-coarse:min-h-11` expand hit targets around Ark's
 * visually-hidden `<input type="radio">`) and enabled buttons.
 */
async function expectRadioTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[data-slot="radio-group-item"]:not([data-disabled]), button:not(:disabled)',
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
      const labelEl = el.closest<HTMLElement>('label[data-part="item"]')
      const labelRect = labelEl ? labelEl.getBoundingClientRect() : null
      const rowTooSmall = labelRect !== null && (labelRect.width < min - 0.5 || labelRect.height < min - 0.5)
      if (hitW < min - 0.5 || hitH < min - 0.5 || rowTooSmall) {
        const name =
          labelEl?.textContent?.trim() ||
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName
        const rowInfo = labelRect ? `, row ${Math.round(labelRect.width)}x${Math.round(labelRect.height)}` : ''
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)}${rowInfo})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('RadioGroup behavior, keyboard roving tabindex, RTL reversal, states, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'radio-group')
  const telemetry = stage.getByTestId('radio-group-telemetry')

  const deliveryGroup = stage.getByRole('radiogroup', { name: 'Delivery cadence', exact: true })
  const instant = radioParts(deliveryGroup, 'Instant alerts')
  const daily = radioParts(deliveryGroup, 'Daily digest')
  const archive = radioParts(deliveryGroup, 'Archive only')
  const weekly = radioParts(deliveryGroup, 'Weekly summary')
  const resetDelivery = stage.getByRole('button', { name: 'Reset delivery', exact: true })

  const densityGroup = stage.getByRole('radiogroup', { name: 'Row density', exact: true })
  const compact = radioParts(densityGroup, 'Compact')
  const regular = radioParts(densityGroup, 'Regular')
  const locked = radioParts(densityGroup, 'Locked')
  const spacious = radioParts(densityGroup, 'Spacious')

  const disabledGroup = stage.getByRole('radiogroup', { name: 'Retention tier', exact: true })
  const standardTier = radioParts(disabledGroup, 'Standard retention (30 days)')
  const extendedTier = radioParts(disabledGroup, 'Extended retention (1 year)')

  const invalidGroup = stage.getByRole('radiogroup', { name: 'Approval policy', exact: true })
  const peer = radioParts(invalidGroup, 'Peer review')
  const lead = radioParts(invalidGroup, 'Team lead sign-off')
  const toggleInvalid = stage.getByRole('button', { name: 'Toggle invalid', exact: true })

  await test.step('vertical group renders descriptions, selects via visible label wrapper, blocks disabled option and resets externally', async () => {
    await expect(deliveryGroup).toHaveAttribute('data-orientation', 'vertical')
    await expect(deliveryGroup).not.toHaveAttribute('data-touched', '')
    await expect(daily.input).toBeChecked()
    await expect(daily.input).toHaveAttribute('aria-checked', 'true')
    await expect(daily.item).toHaveAttribute('data-state', 'checked')
    await expect(daily.indicator).toHaveCount(1)
    await expect(instant.indicator).toHaveCount(0)
    await expect(weekly.indicator).toHaveCount(0)

    // Descriptions are visible and wired via aria-describedby.
    await expect(instant.input).toHaveAccessibleDescription('Send a notification the moment an update arrives.')
    await expect(daily.input).toHaveAccessibleDescription('Bundle updates into one morning summary at 08:00.')
    await expect(archive.input).toHaveAccessibleDescription('Paused while workspace retention policy is locked.')
    await expect(weekly.input).toHaveAccessibleDescription('Send one recap every Monday morning.')

    // Disabled option cannot be selected via pointer click.
    await expect(archive.input).toBeDisabled()
    await expect(archive.item).toHaveAttribute('data-disabled', '')
    await expect(archive.control).toHaveAttribute('data-disabled', '')
    await archive.item.click({ force: true })
    await expect(daily.input).toBeChecked()
    await expect(archive.input).not.toBeChecked()
    await expect(telemetry).toContainText('delivery:daily')
    await expect(telemetry).toContainText('changes:0')

    // The circle answers the pointer and the press from its words too; a disabled choice stays still.
    expectThreeLooks(await pointerLooks(weekly.item, { at: 'end', painted: weekly.control }), 'the words of a radio')
    const off = await pointerLooks(archive.item, { painted: archive.control })
    expect(off.press).toEqual(off.rest)

    // Clicking the visible label text selects the option and marks the group as touched.
    await weekly.text.click()
    await expect(weekly.input).toBeChecked()
    await expect(daily.input).not.toBeChecked()
    await expect(weekly.indicator).toHaveCount(1)
    await expect(daily.indicator).toHaveCount(0)
    await expect(deliveryGroup).toHaveAttribute('data-touched', '')
    await expect(telemetry).toContainText('delivery:weekly')
    await expect(telemetry).toContainText('changes:1')

    // Clicking the item wrapper selects another option.
    await instant.item.click()
    await expect(instant.input).toBeChecked()
    await expect(weekly.input).not.toBeChecked()
    await expect(telemetry).toContainText('delivery:instant')
    await expect(telemetry).toContainText('changes:2')

    // Controlled external reset restores the initial choice and updates roving tabindex.
    await resetDelivery.click()
    await expect(daily.input).toBeChecked()
    await expect(instant.input).not.toBeChecked()
    await expect(daily.indicator).toHaveCount(1)
    await expect(instant.indicator).toHaveCount(0)
    await expect(daily.input).toHaveAttribute('tabindex', '0')
    await expect(instant.input).toHaveAttribute('tabindex', '-1')
    await expect(telemetry).toContainText('delivery:daily')
  })

  await test.step('roving tabindex enters on checked item, exits in one Tab stop, skips disabled options and wraps on arrows', async () => {
    // Only the checked item carries tabindex="0" in each enabled group.
    await expect(daily.input).toHaveAttribute('tabindex', '0')
    await expect(instant.input).toHaveAttribute('tabindex', '-1')
    await expect(archive.input).toHaveAttribute('tabindex', '-1')
    await expect(weekly.input).toHaveAttribute('tabindex', '-1')

    await expect(regular.input).toHaveAttribute('tabindex', '0')
    await expect(compact.input).toHaveAttribute('tabindex', '-1')
    await expect(locked.input).toHaveAttribute('tabindex', '-1')
    await expect(spacious.input).toHaveAttribute('tabindex', '-1')

    // Shift+Tab from the button below enters the vertical group directly on its checked item ("Daily digest").
    // The button still has the focus of the click in the step before, and WebKit starts Shift+Tab from the point the
    // mouse pressed, inside the button, so the key stays on it: the focus is given to it again, from no other control.
    await resetDelivery.blur()
    await resetDelivery.focus()
    await expect(resetDelivery).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(daily.input).toBeFocused()

    // Vertical ArrowDown skips disabled "Archive only" -> "Weekly summary", then wraps -> "Instant alerts".
    await page.keyboard.press('ArrowDown')
    await expect(weekly.input).toBeFocused()
    await expect(weekly.input).toBeChecked()
    await expect(telemetry).toContainText('delivery:weekly')

    await page.keyboard.press('ArrowDown')
    await expect(instant.input).toBeFocused()
    await expect(instant.input).toBeChecked()
    await expect(telemetry).toContainText('delivery:instant')

    // Vertical ArrowUp wraps backward -> "Weekly summary", then skips disabled "Archive only" -> "Daily digest".
    await page.keyboard.press('ArrowUp')
    await expect(weekly.input).toBeFocused()
    await expect(weekly.input).toBeChecked()

    await page.keyboard.press('ArrowUp')
    await expect(daily.input).toBeFocused()
    await expect(daily.input).toBeChecked()

    // Home / End jump to first and last enabled options.
    await page.keyboard.press('End')
    await expect(weekly.input).toBeFocused()
    await expect(weekly.input).toBeChecked()
    await page.keyboard.press('Home')
    await expect(instant.input).toBeFocused()
    await expect(instant.input).toBeChecked()
    await page.keyboard.press('ArrowDown')
    await expect(daily.input).toBeFocused()
    await expect(daily.input).toBeChecked()

    // Single Tab stop exits the vertical group directly to the Reset button, then enters horizontal on its checked item.
    await page.keyboard.press('Tab')
    await expect(resetDelivery).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(regular.input).toBeFocused()
    await expect(regular.input).toBeChecked()

    // Horizontal orientation metadata and single-row LTR geometry at desktop width.
    await expect(densityGroup).toHaveAttribute('data-orientation', 'horizontal')
    await expect(densityGroup).toHaveAttribute('aria-orientation', 'horizontal')
    const ltrCompactBox = (await compact.item.boundingBox())!
    const ltrRegularBox = (await regular.item.boundingBox())!
    const ltrSpaciousBox = (await spacious.item.boundingBox())!
    expect(Math.abs(ltrCompactBox.y - ltrSpaciousBox.y)).toBeLessThan(4)
    expect(ltrCompactBox.x).toBeLessThan(ltrRegularBox.x)
    expect(ltrRegularBox.x).toBeLessThan(ltrSpaciousBox.x)

    // LTR ArrowRight skips disabled "Locked" -> "Spacious", then wraps -> "Compact".
    await page.keyboard.press('ArrowRight')
    await expect(spacious.input).toBeFocused()
    await expect(spacious.input).toBeChecked()
    await expect(telemetry).toContainText('density:spacious')

    await page.keyboard.press('ArrowRight')
    await expect(compact.input).toBeFocused()
    await expect(compact.input).toBeChecked()
    await expect(telemetry).toContainText('density:compact')

    // LTR ArrowLeft wraps backward -> "Spacious", then skips disabled "Locked" -> "Regular".
    await page.keyboard.press('ArrowLeft')
    await expect(spacious.input).toBeFocused()
    await expect(spacious.input).toBeChecked()

    await page.keyboard.press('ArrowLeft')
    await expect(regular.input).toBeFocused()
    await expect(regular.input).toBeChecked()
    await expect(telemetry).toContainText('density:regular')
  })

  await test.step('dir="rtl" reverses horizontal visual flow and arrow navigation direction', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)

    const rtlCompactBox = (await compact.item.boundingBox())!
    const rtlRegularBox = (await regular.item.boundingBox())!
    const rtlSpaciousBox = (await spacious.item.boundingBox())!
    expect(Math.abs(rtlCompactBox.y - rtlSpaciousBox.y)).toBeLessThan(4)
    expect(rtlCompactBox.x).toBeGreaterThan(rtlRegularBox.x)
    expect(rtlRegularBox.x).toBeGreaterThan(rtlSpaciousBox.x)

    // In RTL, ArrowLeft advances forward (regular -> skips locked -> spacious -> wraps to compact).
    await regular.input.focus()
    await expect(regular.input).toBeFocused()

    await page.keyboard.press('ArrowLeft')
    await expect(spacious.input).toBeFocused()
    await expect(spacious.input).toBeChecked()
    await expect(telemetry).toContainText('density:spacious')

    await page.keyboard.press('ArrowLeft')
    await expect(compact.input).toBeFocused()
    await expect(compact.input).toBeChecked()
    await expect(telemetry).toContainText('density:compact')

    // In RTL, ArrowRight moves backward (compact -> wraps to spacious -> skips locked -> regular).
    await page.keyboard.press('ArrowRight')
    await expect(spacious.input).toBeFocused()
    await expect(spacious.input).toBeChecked()

    await page.keyboard.press('ArrowRight')
    await expect(regular.input).toBeFocused()
    await expect(regular.input).toBeChecked()
    await expect(telemetry).toContainText('density:regular')

    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('disabled group blocks pointer and keyboard input and is skipped by Tab; invalid state exposes ARIA and destructive border', async () => {
    // A group is named by its `aria-label`: the visible label has no `for` that points at nothing.
    await expect(stage.locator('[data-slot="field-label"]', { hasText: 'Approval policy' })).not.toHaveAttribute('for')
    await expect(disabledGroup).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledGroup).toHaveAttribute('data-disabled', '')
    await expect(standardTier.input).toBeDisabled()
    await expect(extendedTier.input).toBeDisabled()
    await expect(standardTier.input).toBeChecked()
    await expect(extendedTier.input).not.toBeChecked()
    await expect(standardTier.input).toHaveAttribute('tabindex', '-1')
    await expect(extendedTier.input).toHaveAttribute('tabindex', '-1')

    await extendedTier.item.click({ force: true })
    await expect(standardTier.input).toBeChecked()
    await expect(extendedTier.input).not.toBeChecked()
    await expect(telemetry).toContainText('locked:0')

    await extendedTier.input.evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(extendedTier.input).not.toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(standardTier.input).toBeChecked()
    await expect(telemetry).toContainText('locked:0')

    // Tabbing out of the horizontal group skips the entire disabled group and lands on the invalid group's first radio.
    // WebKit takes radios without a name for one group and would skip that one too: `RadioGroup` names its own for Tab.
    await regular.input.focus()
    await page.keyboard.press('Tab')
    await expect(peer.input).toBeFocused()

    // Invalid group exposes aria-invalid, alert error description, and destructive border color on its radio items.
    await expect(invalidGroup).toHaveAttribute('aria-invalid', 'true')
    await expect(invalidGroup).toHaveAccessibleDescription('Select an approval policy before publishing.')
    await expect(stage.getByRole('alert')).toHaveText('Select an approval policy before publishing.')
    await expect(peer.input).toHaveAttribute('aria-invalid', 'true')
    await expect(lead.control).toHaveAttribute('data-invalid', '')

    await page.mouse.move(0, 0)
    const invalidBorderColor = await lead.control.evaluate((el) => getComputedStyle(el).borderTopColor)

    // Selection still works while invalid, and clearing invalid removes error alert, aria-invalid and destructive border.
    await peer.item.click()
    await expect(peer.input).toBeChecked()
    await expect(telemetry).toContainText('approval:peer')
    await expect(invalidGroup).toHaveAttribute('aria-invalid', 'true')

    await toggleInvalid.click()
    await expect(invalidGroup).not.toHaveAttribute('aria-invalid', 'true')
    await expect(peer.input).not.toHaveAttribute('aria-invalid', 'true')
    await expect(lead.control).not.toHaveAttribute('data-invalid', '')
    await expect(stage.getByRole('alert')).toHaveCount(0)

    await page.mouse.move(0, 0)
    const validBorderColor = await lead.control.evaluate((el) => getComputedStyle(el).borderTopColor)
    expect(validBorderColor).not.toBe(invalidBorderColor)

    await toggleInvalid.click()
    await expect(invalidGroup).toHaveAttribute('aria-invalid', 'true')
    await expect(lead.control).toHaveAttribute('data-invalid', '')
  })

  await test.step('resizing container widths wraps horizontal group without overflow and preserves selections across responsive sweep', async () => {
    // Choose non-default values before resizing to verify state persists across widths and viewports.
    await weekly.item.click()
    await spacious.item.click()
    await expect(weekly.input).toBeChecked()
    await expect(spacious.input).toBeChecked()

    for (const width of [640, 340, 220]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      const stageBox = (await stage.boundingBox())!
      const compactBox = (await compact.item.boundingBox())!
      const spaciousBox = (await spacious.item.boundingBox())!
      expect(compactBox.x + compactBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      expect(spaciousBox.x + spaciousBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)

      if (width === 640) {
        expect(Math.abs(spaciousBox.y - compactBox.y)).toBeLessThan(4)
      }
      if (width === 220) {
        expect(spaciousBox.y).toBeGreaterThan(compactBox.y + 8)
      }
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 340, 220],
      preserveState: async () => {
        await expect(weekly.input).toBeChecked()
        await expect(spacious.input).toBeChecked()
      },
    })
  })

  assertNoErrors()
})

test.describe('RadioGroup on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap selection, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'radio-group')
    const telemetry = stage.getByTestId('radio-group-telemetry')

    const deliveryGroup = stage.getByRole('radiogroup', { name: 'Delivery cadence', exact: true })
    const daily = radioParts(deliveryGroup, 'Daily digest')
    const weekly = radioParts(deliveryGroup, 'Weekly summary')

    const densityGroup = stage.getByRole('radiogroup', { name: 'Row density', exact: true })
    const regular = radioParts(densityGroup, 'Regular')
    const spacious = radioParts(densityGroup, 'Spacious')

    await expect(daily.input).toBeChecked()
    await weekly.item.tap()
    await expect(weekly.input).toBeChecked()
    await expect(daily.input).not.toBeChecked()
    await expect(telemetry).toContainText('delivery:weekly')

    await expect(regular.input).toBeChecked()
    await spacious.item.tap()
    await expect(spacious.input).toBeChecked()
    await expect(regular.input).not.toBeChecked()
    await expect(telemetry).toContainText('density:spacious')

    await stage.getByRole('button', { name: 'Reset delivery', exact: true }).tap()
    await expect(daily.input).toBeChecked()
    await expect(telemetry).toContainText('delivery:daily')

    await expectNoHorizontalOverflow(stage)
    await expectRadioTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectRadioTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
