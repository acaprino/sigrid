// Per-component Playwright E2E suite for `ConfirmDialog` (destructive vs default tone, safe Cancel focus,
// Escape/Cancel/Confirm focus return, async busy locking, rejection recovery and retry resolution) and
// `ConfirmButton` (two-step arming, 400ms double-click guard, Escape/blur/timeout disarm, keyboard & disabled).
import { expect, test } from 'playwright/test'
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

test('ConfirmDialog and ConfirmButton behavior, async recovery, keyboard, RTL, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'confirm-dialog')
  const telemetry = stage.getByTestId('confirm-telemetry')

  await test.step('destructive ConfirmDialog focuses safe Cancel button, cancels via Enter/Escape/Cancel, renders children and confirms cleanly', async () => {
    const opener = stage.getByRole('button', { name: 'Delete project', exact: true })
    await opener.click()

    const dialog = page.getByRole('dialog', { name: 'Delete «Budget 2026»?' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Its 14 tasks are deleted too. This cannot be undone.')).toBeVisible()
    await expect(dialog.getByText('14 active tasks across 3 milestones')).toBeVisible()

    const cancelBtn = dialog.getByRole('button', { name: 'Cancel', exact: true })
    const confirmBtn = dialog.locator('[data-slot="confirm-dialog-action"]')
    await expect(confirmBtn).toHaveText('Delete the project')
    await expect(confirmBtn).toHaveAttribute('data-variant', 'destructive')

    // Safe focus starts on Cancel so pressing Enter out of habit cancels instead of destroying data.
    await expect(cancelBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('deleted:0')
    await expect(opener).toBeFocused()

    // Escape cancels and restores focus to opener.
    await opener.click()
    await expect(dialog).toBeVisible()
    await expect(cancelBtn).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('deleted:0')
    await expect(opener).toBeFocused()

    // Clicking Cancel cancels and restores focus to opener.
    await opener.click()
    await expect(dialog).toBeVisible()
    await expectCleanAudit(page)
    await cancelBtn.click()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('deleted:0')
    await expect(opener).toBeFocused()

    // Clicking the destructive confirm action commits and closes.
    await opener.click()
    await expect(dialog).toBeVisible()
    await confirmBtn.click()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('deleted:1')
    await expect(opener).toBeFocused()
  })

  await test.step('non-destructive ConfirmDialog uses default solid tone and custom cancelLabel', async () => {
    const opener = stage.getByRole('button', { name: 'Publish release', exact: true })
    await opener.click()

    const dialog = page.getByRole('dialog', { name: 'Publish version 2.4?' })
    await expect(dialog).toBeVisible()
    const cancelBtn = dialog.getByRole('button', { name: 'Not now', exact: true })
    const confirmBtn = dialog.locator('[data-slot="confirm-dialog-action"]')
    await expect(cancelBtn).toBeFocused()
    await expect(confirmBtn).toHaveText('Publish now')
    await expect(confirmBtn).toHaveAttribute('data-variant', 'default')

    await confirmBtn.click()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('published:1')
    await expect(opener).toBeFocused()
  })

  await test.step('async ConfirmDialog locks dismissal while busy, stays open on rejection, and closes after retry resolves', async () => {
    const opener = stage.getByRole('button', { name: 'Send newsletter', exact: true })
    await opener.click()

    const dialog = page.getByRole('dialog', { name: 'Send to 240 subscribers?' })
    await expect(dialog).toBeVisible()
    const cancelBtn = dialog.getByRole('button', { name: 'Cancel', exact: true })
    const confirmBtn = dialog.locator('[data-slot="confirm-dialog-action"]')
    const closeBtn = dialog.getByRole('button', { name: 'Close', exact: true })
    await expect(cancelBtn).toBeFocused()

    // Start async confirm: busy disables Cancel, marks confirm button busy/non-interactive, and blocks Escape/Close.
    await confirmBtn.click()
    await expect(telemetry).toContainText('asyncCalls:1 asyncDone:0')
    await expect(cancelBtn).toBeDisabled()
    await expect(confirmBtn).toHaveAttribute('aria-busy', 'true')
    await expect(confirmBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(confirmBtn).toHaveCSS('pointer-events', 'none')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await closeBtn.click()
    await expect(dialog).toBeVisible()

    // Rejection releases busy state, surfaces the error note, and keeps the dialog open for retry.
    await dialog.getByRole('button', { name: 'Reject request', exact: true }).click()
    await expect(dialog).toBeVisible()
    await expect(cancelBtn).toBeEnabled()
    expect(await confirmBtn.getAttribute('aria-busy')).toBeNull()
    await expect(dialog.getByRole('alert')).toContainText('Server timeout — try again.')
    await expect(telemetry).toContainText('asyncCalls:1 asyncDone:0')

    // Retry clears error, re-enters busy, and resolving closes the dialog and restores focus.
    await confirmBtn.click()
    await expect(telemetry).toContainText('asyncCalls:2 asyncDone:0')
    await expect(confirmBtn).toHaveAttribute('aria-busy', 'true')
    await expect(dialog.getByRole('alert')).toHaveCount(0)

    await dialog.getByRole('button', { name: 'Resolve request', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('asyncCalls:2 asyncDone:1')
    await expect(opener).toBeFocused()
  })

  await test.step('ConfirmButton guards double-click, disarms on Escape/blur/timeout, confirms via pointer & keyboard, and respects disabled', async () => {
    const resetBtn = stage.getByTestId('confirm-reset')
    const timeoutBtn = stage.getByTestId('confirm-timeout')
    const disabledBtn = stage.getByTestId('confirm-disabled')

    await expect(resetBtn).toHaveAttribute('data-slot', 'confirm-button')
    await expect(resetBtn).toHaveAttribute('data-variant', 'outline')
    expect(await resetBtn.getAttribute('data-armed')).toBeNull()
    // The word is the button's name (a status inside it would take the name away); the status beside it is silent at rest.
    await expect(stage.getByRole('button', { name: 'Reset workspace', exact: true })).toHaveCount(1)
    const resetStatus = stage.locator('[data-testid="confirm-reset"] + [data-slot="confirm-button-status"]')
    await expect(resetBtn).toHaveText('Reset workspace', { useInnerText: true })
    await expect(resetStatus).toHaveText('')

    // Double-click within the 400ms same-gesture window arms the button without firing onConfirm.
    await resetBtn.dblclick()
    await expect(resetBtn).toHaveAttribute('data-armed', '')
    await expect(resetBtn).toHaveAttribute('data-variant', 'destructive')
    await expect(resetBtn).toHaveText('Reset now?', { useInnerText: true })
    await expect(stage.getByRole('button', { name: 'Reset now?', exact: true })).toHaveCount(1)
    await expect(resetStatus).toHaveAttribute('role', 'status')
    await expect(resetStatus).toHaveText('Reset now?')
    await expect(telemetry).toContainText('resets:0')

    // Armed ConfirmButton passes contrast and R3 audit.
    await expectCleanAudit(page)

    // Escape disarms immediately without calling onConfirm and keeps focus on the button.
    await page.keyboard.press('Escape')
    await expect(resetBtn).not.toHaveAttribute('data-armed', '')
    await expect(resetBtn).toHaveAttribute('data-variant', 'outline')
    await expect(resetBtn).toHaveText('Reset workspace', { useInnerText: true })
    await expect(resetBtn).toBeFocused()
    await expect(telemetry).toContainText('resets:0')

    // Keyboard Enter arms; moving focus away via Tab (blur) disarms immediately without confirming.
    await page.keyboard.press('Enter')
    await expect(resetBtn).toHaveAttribute('data-armed', '')
    await page.keyboard.press('Tab')
    await expect(resetBtn).not.toHaveAttribute('data-armed', '')
    await expect(timeoutBtn).toBeFocused()
    await expect(telemetry).toContainText('resets:0')

    // Keyboard Space arms; after the 400ms guard elapses, Enter confirms and disarms.
    await resetBtn.focus()
    await page.keyboard.press('Space')
    await expect(resetBtn).toHaveAttribute('data-armed', '')
    await page.waitForTimeout(450)
    await page.keyboard.press('Enter')
    await expect(resetBtn).not.toHaveAttribute('data-armed', '')
    await expect(resetBtn).toHaveAttribute('data-variant', 'outline')
    await expect(telemetry).toContainText('resets:1')

    // Pointer two-step confirmation commits cleanly after the 400ms window. Armed, the button and the one beside it have
    // not moved, so a second press at the same point, near its end, lands on it.
    const place = async () => [await resetBtn.boundingBox(), await timeoutBtn.boundingBox()]
    const atRest = await place()
    const point = { x: atRest[0]!.x + atRest[0]!.width * 0.9, y: atRest[0]!.y + atRest[0]!.height / 2 }
    await page.mouse.click(point.x, point.y)
    await expect(resetBtn).toHaveAttribute('data-armed', '')
    expect(await place()).toEqual(atRest)
    await page.waitForTimeout(450)
    await page.mouse.click(point.x, point.y)
    await expect(resetBtn).not.toHaveAttribute('data-armed', '')
    await expect(telemetry).toContainText('resets:2')

    // Custom timeout auto-disarms without confirming.
    await timeoutBtn.click()
    await expect(timeoutBtn).toHaveAttribute('data-armed', '')
    await expect(timeoutBtn).toHaveText('Clear cache?', { useInnerText: true })
    await expect(timeoutBtn).not.toHaveAttribute('data-armed', '', { timeout: 2500 })
    await expect(timeoutBtn).toHaveText('Clear cache', { useInnerText: true })
    await expect(telemetry).toContainText('cache:0')

    // An icon shown alone still says what the button does, then asks the question beside it.
    const iconBtn = stage.getByTestId('confirm-icon')
    await expect(iconBtn).toHaveAccessibleName('Discard draft')
    await iconBtn.click()
    await expect(iconBtn).toHaveAccessibleName('Discard now?')
    await page.waitForTimeout(450)
    await iconBtn.click()
    await expect(iconBtn).toHaveAccessibleName('Discard draft')
    await expect(telemetry).toContainText('drafts:1')

    // Disabled ConfirmButton ignores activation and never arms.
    await expect(disabledBtn).toBeDisabled()
    await disabledBtn.click({ force: true })
    expect(await disabledBtn.getAttribute('data-armed')).toBeNull()
    await expect(telemetry).toContainText('disabled:0')
  })

  await test.step('ConfirmDialog and stage stay clean across light, dark, RTL and container resizes [720, 360, 240]', async () => {
    await stage.getByRole('button', { name: 'Delete project', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Delete «Budget 2026»?' })
    await expect(dialog).toBeVisible()
    await expectNoHorizontalOverflow(dialog)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(dialog)
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expectCleanAudit(page)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('deleted:1 published:1 asyncCalls:2 asyncDone:1 resets:2')
      },
    })
  })

  assertNoErrors()
})

test.describe('ConfirmDialog & ConfirmButton on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch tap flows, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'confirm-dialog')
    const telemetry = stage.getByTestId('confirm-telemetry')

    // Tap to open ConfirmDialog, verify viewport fit, 44px touch targets and audit, then tap confirm.
    await stage.getByRole('button', { name: 'Delete project', exact: true }).tap()
    const dialog = page.getByRole('dialog', { name: 'Delete «Budget 2026»?' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(dialog)
    await expectTouchTargets(dialog, 44)
    await expectCleanAudit(page, { touch: true })

    await dialog.locator('[data-slot="confirm-dialog-action"]').tap()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('deleted:1')

    // Tap ConfirmButton to arm, wait past 400ms same-gesture guard, tap again to confirm.
    const resetBtn = stage.getByTestId('confirm-reset')
    await resetBtn.tap()
    await expect(resetBtn).toHaveAttribute('data-armed', '')
    await expect(resetBtn).toHaveText('Reset now?', { useInnerText: true })
    await page.waitForTimeout(450)
    await resetBtn.tap()
    await expect(resetBtn).not.toHaveAttribute('data-armed', '')
    await expect(telemetry).toContainText('resets:1')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    // Verify open ConfirmDialog in dark + RTL on 390px touch.
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await stage.getByRole('button', { name: 'Publish release', exact: true }).tap()
    const publishDialog = page.getByRole('dialog', { name: 'Publish version 2.4?' })
    await expect(publishDialog).toBeVisible()
    await expect(publishDialog).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(publishDialog)
    await expectTouchTargets(publishDialog, 44)
    await expectCleanAudit(page, { touch: true })
    await publishDialog.getByRole('button', { name: 'Not now', exact: true }).tap()
    await expect(publishDialog).toBeHidden()

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
