// Per-component Playwright E2E suite for `PinInput` (cell count & accessible names, digit typing auto-advance,
// Backspace & Arrow navigation, paste wrong/valid/async codes, errorKey recoil, mask, alphanumeric, disabled,
// RTL digit direction, container resizing & mobile touch targets).
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getInteractionEvents,
  openBench,
  readPointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Dispatches a native ClipboardEvent paste with plain text on the currently focused PinInput cell. */
async function pasteIntoCell(cell: Locator, text: string): Promise<void> {
  await cell.focus()
  await expect(cell).toBeFocused()
  await cell.evaluate((el, code) => {
    const dt = new DataTransfer()
    dt.setData('text/plain', code)
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }))
  }, text)
}

/** Types characters one by one across a 4-cell PinInput, verifying focus advances cleanly on each cell. */
async function typeIntoCells(page: Page, cells: Locator, code: string): Promise<void> {
  await cells.nth(0).focus()
  await expect(cells.nth(0)).toBeFocused()
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i]!
    await page.keyboard.press(ch)
    await expect(cells.nth(i)).toHaveValue(ch)
    if (i < code.length - 1) {
      await expect(cells.nth(i + 1)).toBeFocused()
    }
  }
}

/**
 * Verifies 44px touch targets across all visible enabled PinInput cells (`size-11`) and enabled buttons,
 * skipping Ark UI's visually-hidden `aria-hidden="true"` `PinInputPrimitive.HiddenInput` (`1x1px`).
 */
async function expectPinInputTouchTargets(container: Locator, expectedCells: number, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    const cells = node.querySelectorAll<HTMLElement>('[data-slot="pin-input-cell"]:not(:disabled)')
    const buttons = node.querySelectorAll<HTMLElement>('button:not(:disabled)')
    for (const el of [...cells, ...buttons]) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { cellCount: cells.length, issues }
  }, minPx)
  expect(report.cellCount).toBe(expectedCells)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('PinInput keyboard, paste, recoil, mask, alphanumeric, disabled, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'pin-input')
  const telemetry = stage.getByTestId('pin-telemetry')

  const otpSection = stage.getByTestId('otp-section')
  const otpRoot = otpSection.locator('[data-slot="pin-input"]')
  const otpGroup = otpSection.getByRole('group', { name: 'OTP code', exact: true })
  const otpCells = otpGroup.getByRole('textbox', { name: /character \d+ of 4/i })

  const maskedSection = stage.getByTestId('masked-section')
  const maskedGroup = maskedSection.getByRole('group', { name: 'Vault PIN', exact: true })
  const maskedCells = maskedGroup.locator('[data-slot="pin-input-cell"]')

  const alphaSection = stage.getByTestId('alpha-section')
  const alphaGroup = alphaSection.getByRole('group', { name: 'Invite code', exact: true })
  const alphaCells = alphaGroup.getByRole('textbox', { name: /character \d+ of 4/i })

  const disabledSection = stage.getByTestId('disabled-section')
  const disabledRoot = disabledSection.locator('[data-slot="pin-input"]')
  const disabledGroup = disabledSection.getByRole('group', { name: 'Locked code', exact: true })
  const disabledCells = disabledGroup.getByRole('textbox', { name: /character \d+ of 4/i })

  await test.step('renders 4 accessible cells, auto-advances on typing, rejects non-digits, and supports Arrow & Backspace navigation', async () => {
    await expect(otpCells).toHaveCount(4)
    for (let i = 0; i < 4; i += 1) {
      await expect(otpCells.nth(i)).toHaveAttribute('aria-label', `Character ${i + 1} of 4`)
      await expect(otpCells.nth(i)).toHaveAttribute('autocomplete', 'one-time-code')
      await expect(otpCells.nth(i)).toHaveAttribute('inputmode', 'numeric')
    }

    // Typing digits auto-advances focus cell by cell; non-digits are ignored in numeric mode.
    await otpCells.nth(0).focus()
    // The pointer over the cell in focus leaves it the border of the ring.
    const focusBorder = await otpCells.nth(0).evaluate((el) => getComputedStyle(el).borderTopColor)
    await otpCells.nth(0).hover()
    await waitFrames(page, 2)
    await expect(otpCells.nth(0)).toHaveCSS('border-top-color', focusBorder)
    await expect(otpCells.nth(0)).toBeFocused()
    await page.keyboard.press('x')
    await expect(otpCells.nth(0)).toHaveValue('')
    await expect(otpCells.nth(0)).toBeFocused()

    await page.keyboard.press('4')
    await expect(otpCells.nth(0)).toHaveValue('4')
    await expect(otpCells.nth(1)).toBeFocused()

    await page.keyboard.press('9')
    await expect(otpCells.nth(1)).toHaveValue('9')
    await expect(otpCells.nth(2)).toBeFocused()

    await page.keyboard.press('1')
    await expect(otpCells.nth(2)).toHaveValue('1')
    await expect(otpCells.nth(3)).toBeFocused()
    await expect(telemetry).toContainText('otp:491 status:idle completes:0')

    // ArrowLeft and ArrowRight move focus across filled cells; Home and End jump to ends.
    await page.keyboard.press('ArrowLeft')
    await expect(otpCells.nth(2)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(otpCells.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(otpCells.nth(2)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(otpCells.nth(0)).toBeFocused()
    await page.keyboard.press('End')
    await expect(otpCells.nth(2)).toBeFocused()

    // Backspace deletes the digit and moves focus back cell by cell.
    await page.keyboard.press('Backspace')
    await expect(otpCells.nth(2)).toHaveValue('')
    await expect(otpCells.nth(1)).toBeFocused()
    await expect(telemetry).toContainText('otp:49 ')

    await page.keyboard.press('Backspace')
    await expect(otpCells.nth(1)).toHaveValue('')
    await expect(otpCells.nth(0)).toBeFocused()
    await expect(telemetry).toContainText('otp:4 ')

    await page.keyboard.press('Backspace')
    await expect(otpCells.nth(0)).toHaveValue('')
    await expect(otpCells.nth(0)).toBeFocused()
    await expect(telemetry).toContainText('otp:empty ')
  })

  await test.step('pasting wrong code emits reject, shows Wrong code alert, triggers and replays errorKey recoil, and valid paste clears error', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await clearInteractionEvents(page)

    // Pasting wrong code ('0000') calls onComplete -> false, displays 'Wrong code', emits reject, and recoils.
    await pasteIntoCell(otpCells.nth(0), '0000')
    await expect(otpRoot).toHaveAttribute('data-error-recoil', '')
    await expect(otpRoot).toHaveAttribute('data-error-motion', '')
    await expect(otpSection.getByRole('alert')).toHaveText('Wrong code')
    await expect(otpRoot).toHaveAttribute('data-invalid', '')
    await expect(otpCells.nth(0)).toHaveAttribute('aria-invalid', 'true')
    await expect(otpGroup).toHaveAttribute('aria-describedby', /.+/)
    await expect(telemetry).toContainText('otp:0000 status:rejected completes:1 errorKey:1')

    const wrongEvents = await getInteractionEvents(page)
    expect(wrongEvents.some((e) => e.kind === 'reject' && e.tone === 'reject' && e.label === 'OTP code')).toBe(true)

    // Wait for the 340ms recoil window to finish cleanly.
    await expect(otpRoot).not.toHaveAttribute('data-error-recoil', '')

    // Incrementing errorKey with the exact same 'Wrong code' error replays the horizontal recoil and emits reject.
    await clearInteractionEvents(page)
    await otpSection.getByRole('button', { name: 'Re-validate', exact: true }).click()
    await expect(otpRoot).toHaveAttribute('data-error-recoil', '')
    await expect(otpRoot).toHaveAttribute('data-error-motion', '')
    await expect(telemetry).toContainText('errorKey:2')
    const replayEvents = await getInteractionEvents(page)
    expect(replayEvents.some((e) => e.kind === 'reject' && e.label === 'OTP code')).toBe(true)
    await expect(otpRoot).not.toHaveAttribute('data-error-recoil', '')

    // Under prefers-reduced-motion: reduce, error recoil suppresses motion (`data-error-motion` stays absent).
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await otpSection.getByRole('button', { name: 'Re-validate', exact: true }).click()
    await expect(otpRoot).toHaveAttribute('data-error-recoil', '')
    await expect(otpRoot).not.toHaveAttribute('data-error-motion', '')
    await expect(telemetry).toContainText('errorKey:3')
    await expect(otpRoot).not.toHaveAttribute('data-error-recoil', '')

    // Backspacing one cell while keeping the error visible lets the next valid paste transition incomplete -> complete.
    await otpCells.nth(3).focus()
    await page.keyboard.press('Backspace')
    await expect(otpSection.getByRole('alert')).toHaveText('Wrong code')

    // Pasting valid code ('4913') calls onComplete -> true, clears error and invalid state without emitting reject.
    await clearInteractionEvents(page)
    await pasteIntoCell(otpCells.nth(0), '4913')
    await expect(otpSection.getByRole('alert')).toHaveCount(0)
    await expect(otpRoot).not.toHaveAttribute('data-invalid', '')
    await expect(otpRoot).toHaveAttribute('data-complete', '')
    await expect(otpCells.nth(0)).not.toHaveAttribute('aria-invalid', 'true')
    await expect(otpCells.nth(0)).toHaveValue('4')
    await expect(otpCells.nth(1)).toHaveValue('9')
    await expect(otpCells.nth(2)).toHaveValue('1')
    await expect(otpCells.nth(3)).toHaveValue('3')
    await expect(telemetry).toContainText('otp:4913 status:verified completes:2')
    const validEvents = await getInteractionEvents(page)
    expect(validEvents.filter((e) => e.kind === 'reject')).toEqual([])

    // Async Promise returning false ('9999') also rejects cleanly, then Clear + valid paste restores verified state.
    await otpSection.getByRole('button', { name: 'Clear code', exact: true }).click()
    await expect(telemetry).toContainText('otp:empty status:idle')
    await clearInteractionEvents(page)
    await pasteIntoCell(otpCells.nth(0), '9999')
    await expect(otpSection.getByRole('alert')).toHaveText('Wrong code')
    await expect(otpRoot).toHaveAttribute('data-invalid', '')
    await expect(telemetry).toContainText('otp:9999 status:rejected completes:3')
    const asyncEvents = await getInteractionEvents(page)
    expect(asyncEvents.some((e) => e.kind === 'reject' && e.label === 'OTP code')).toBe(true)

    await otpSection.getByRole('button', { name: 'Clear code', exact: true }).click()
    await pasteIntoCell(otpCells.nth(0), '4913')
    await expect(otpSection.getByRole('alert')).toHaveCount(0)
    await expect(telemetry).toContainText('otp:4913 status:verified completes:4')

    // A slow refusal ('1111', 400ms) that lands after the code was replaced by an accepted one is dropped.
    await otpSection.getByRole('button', { name: 'Clear code', exact: true }).click()
    await pasteIntoCell(otpCells.nth(0), '1111')
    await expect(telemetry).toContainText('otp:1111')
    await otpSection.getByRole('button', { name: 'Clear code', exact: true }).click()
    await pasteIntoCell(otpCells.nth(0), '4913')
    await expect(telemetry).toContainText('otp:4913 status:verified completes:6')
    await page.waitForTimeout(600)
    await expect(otpRoot).not.toHaveAttribute('data-invalid', /.*/)
    await expect(telemetry).toContainText('otp:4913 status:verified completes:6')
  })

  await test.step('mask mode, alphanumeric input, and disabled state enforce their contracts', async () => {
    // Masked PIN renders password inputs with otp disabled and accepts digits cleanly.
    await expect(maskedCells).toHaveCount(4)
    for (let i = 0; i < 4; i += 1) {
      await expect(maskedCells.nth(i)).toHaveAttribute('type', 'password')
      await expect(maskedCells.nth(i)).toHaveAttribute('autocomplete', 'off')
      await expect(maskedCells.nth(i)).toHaveAttribute('aria-label', `Character ${i + 1} of 4`)
    }
    await typeIntoCells(page, maskedCells, '2468')
    await expect(telemetry).toContainText('masked:2468')

    // Alphanumeric mode accepts letters and digits while rejecting punctuation.
    await expect(alphaCells).toHaveCount(4)
    await expect(alphaCells.nth(0)).toHaveAttribute('type', 'text')
    await expect(alphaCells.nth(0)).toHaveAttribute('inputmode', 'text')
    await expect(alphaCells.nth(0)).toHaveAttribute('autocomplete', 'off')

    await alphaCells.nth(0).focus()
    await page.keyboard.press('!')
    await expect(alphaCells.nth(0)).toHaveValue('')
    await typeIntoCells(page, alphaCells, 'A7B2')
    await expect(telemetry).toContainText('alpha:A7B2')

    // Disabled PinInput displays its locked digits, exposes data-disabled, and rejects focus/typing.
    await expect(disabledRoot).toHaveAttribute('data-disabled', '')
    await expect(disabledCells).toHaveCount(4)
    for (const [i, ch] of ['8', '2', '0', '4'].entries()) {
      await expect(disabledCells.nth(i)).toBeDisabled()
      await expect(disabledCells.nth(i)).toHaveValue(ch)
    }
    await disabledCells.nth(0).evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledCells.nth(0)).not.toBeFocused()
    await page.keyboard.press('9')
    await expect(disabledCells.nth(0)).toHaveValue('8')
    const lockedLook = await readPointerLooks(page, disabledCells.nth(1))
    expect(lockedLook.hover).toEqual(lockedLook.rest)
  })

  await test.step('RTL preserves LTR digit cell order and responsive sweep [720, 360, 240] preserves state cleanly', async () => {
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await expect(otpGroup).toHaveAttribute('dir', 'ltr')
    const rtlCellXs = await Promise.all(
      [0, 1, 2, 3].map(async (i) => ((await otpCells.nth(i).boundingBox())!).x),
    )
    expect(rtlCellXs[0]!).toBeLessThan(rtlCellXs[1]!)
    expect(rtlCellXs[1]!).toBeLessThan(rtlCellXs[2]!)
    expect(rtlCellXs[2]!).toBeLessThan(rtlCellXs[3]!)
    await expectNoHorizontalOverflow(stage)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('otp:4913 status:verified')
        await expect(telemetry).toContainText('masked:2468')
        await expect(telemetry).toContainText('alpha:A7B2')
        await expect(otpCells.nth(0)).toHaveValue('4')
        await expect(otpCells.nth(3)).toHaveValue('3')
      },
    })
  })

  assertNoErrors()
})

test.describe('PinInput on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap cell, digit entry, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'pin-input')
    const telemetry = stage.getByTestId('pin-telemetry')

    const otpGroup = stage.getByRole('group', { name: 'OTP code', exact: true })
    const otpCells = otpGroup.getByRole('textbox', { name: /character \d+ of 4/i })
    const maskedGroup = stage.getByRole('group', { name: 'Vault PIN', exact: true })
    const maskedCells = maskedGroup.locator('[data-slot="pin-input-cell"]')

    // Tap first cell and type valid 4-digit code.
    await otpCells.nth(0).tap()
    await expect(otpCells.nth(0)).toBeFocused()
    for (const [i, ch] of ['4', '9', '1', '3'].entries()) {
      await page.keyboard.press(ch)
      await expect(otpCells.nth(i)).toHaveValue(ch)
      if (i < 3) await expect(otpCells.nth(i + 1)).toBeFocused()
    }
    await expect(telemetry).toContainText('otp:4913 status:verified')

    // Tap masked PIN first cell and type 4 digits.
    await maskedCells.nth(0).tap()
    await expect(maskedCells.nth(0)).toBeFocused()
    for (const [i, ch] of ['1', '3', '5', '7'].entries()) {
      await page.keyboard.press(ch)
      await expect(maskedCells.nth(i)).toHaveValue(ch)
      if (i < 3) await expect(maskedCells.nth(i + 1)).toBeFocused()
    }
    await expect(telemetry).toContainText('masked:1357')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(otpGroup, 44)
    await expectPinInputTouchTargets(stage, 12, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(otpGroup, 44)
    await expectPinInputTouchTargets(stage, 12, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
