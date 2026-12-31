// Per-component Playwright E2E suite for `Sheet*`, `SheetBar`, `SheetBody`, `Dialog drawer`,
// containing-block isolation (`field-group.test.tsx` parity), shared-element `origin` expansion
// (`interaction.test.tsx` parity), RTL placement, container resizing and mobile touch adaptivity.
import { expect, test, type Locator } from 'playwright/test'
import { GROUP_LABEL } from '../../../src/lib/rows'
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

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

test('Sheet behavior, SheetBody scrolling, Dialog drawer, origin FLIP, RTL, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'sheet')
  const telemetry = stage.getByTestId('sheet-telemetry')

  await test.step('right sheet traps Tab focus, scrolls SheetBody while keeping SheetBar & SheetFooter pinned, reports SheetCloseReason and restores focus', async () => {
    const opener = stage.getByRole('button', { name: 'Open right sheet', exact: true })
    const lockVariable = () => page.locator('html').evaluate((el) => getComputedStyle(el).getPropertyValue('--scrollbar-width'))
    const unlocked = await lockVariable()
    await opener.click()

    const sheet = page.getByRole('dialog', { name: 'Sheet details' })
    await expect(sheet).toBeVisible()
    await expect(sheet).toHaveAttribute('data-slot', 'sheet-content')
    // Locked, without a new value on the root for every element to be styled again.
    await expect(page.locator('body')).toHaveCSS('overflow-y', 'hidden')
    expect(await lockVariable()).toBe(unlocked)
    await expect(sheet).toHaveAttribute('data-side', 'right')
    await expect(telemetry).toContainText('side:right width:sm')
    await expect(telemetry).toContainText('bodyRef:true')

    // Right sheet docks flush at the right edge and fills viewport height on desktop.
    const sheetBox = await requireBox(sheet)
    expect(Math.abs(sheetBox.x + sheetBox.width - 1440)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(sheetBox.height - 900)).toBeLessThanOrEqual(1.5)

    // Quiet Select with `edge="start"` in SheetBar carries `data-edge="start"` and negative inline-start margin;
    // outlined Select with `edge="start"` keeps its box without `data-edge`.
    const quietSelect = sheet.getByRole('combobox', { name: 'Status', exact: true })
    const outlinedSelect = sheet.getByRole('combobox', { name: 'Outlined', exact: true })
    await expect(quietSelect).toHaveAttribute('data-edge', 'start')
    expect(await quietSelect.evaluate((el) => el.className)).toContain('-ms-[calc(var(--pad-sm)_+_1px)]')
    expect(await quietSelect.evaluate((el) => parseFloat(getComputedStyle(el).marginInlineStart))).toBeLessThan(0)
    expect(await outlinedSelect.getAttribute('data-edge')).toBeNull()
    expect(await outlinedSelect.evaluate((el) => parseFloat(getComputedStyle(el).marginInlineStart))).toBe(0)

    // SheetBody is the scrolling element inside `sheet-scroll-frame`, forms a `relative` containing block,
    // and toggles `data-more-above` / `data-more-below` during real scrolling while SheetBar & SheetFooter stay pinned.
    const scroller = sheet.getByLabel('Details', { exact: true })
    await expect(scroller).toHaveAttribute('data-slot', 'sheet-scroll')
    expect(await scroller.evaluate((el) => el.parentElement?.getAttribute('data-slot'))).toBe('sheet-scroll-frame')
    expect(await scroller.evaluate((el) => el.classList.contains('relative'))).toBe(true)
    await expect(scroller).toHaveCSS('position', 'relative')
    await expect(scroller).not.toHaveAttribute('data-more-above', '')
    await expect(scroller).toHaveAttribute('data-more-below', '')

    const bar = sheet.locator('[data-slot="sheet-bar"]')
    const footer = sheet.locator('[data-slot="sheet-footer"]')
    const barBefore = await requireBox(bar)
    const footerBefore = await requireBox(footer)

    // Real scroll down reveals `data-more-above` while keeping bar & footer fixed.
    await scroller.evaluate((node) => {
      node.scrollTop = 260
      node.dispatchEvent(new Event('scroll'))
    })
    await expect(scroller).toHaveAttribute('data-more-above', '')
    expect(await scroller.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)

    await scroller.evaluate((node) => {
      node.scrollTop = node.scrollHeight
      node.dispatchEvent(new Event('scroll'))
    })
    await expect(sheet.getByText('Detail row 32:')).toBeInViewport()
    await expect(scroller).toHaveAttribute('data-more-above', '')
    await expect(scroller).not.toHaveAttribute('data-more-below', '')

    const barAfter = await requireBox(bar)
    const footerAfter = await requireBox(footer)
    expect(Math.abs(barAfter.y - barBefore.y)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(footerAfter.y - footerBefore.y)).toBeLessThanOrEqual(1.5)

    // Modal focus trap: repeated Tab presses stay strictly inside the open sheet.
    await sheet.getByRole('textbox', { name: 'Note' }).focus()
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press('Tab')
      const inside = await sheet.evaluate((node) => node.contains(document.activeElement))
      expect(inside, `Tab step ${i + 1} escaped modal sheet`).toBe(true)
    }

    // Escape dismisses with reason="escape" and restores focus to opener.
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(telemetry).toContainText('reason:escape')
    await expect(opener).toBeFocused()

    // Backdrop click dismisses with reason="outside" and restores focus to opener.
    await opener.click()
    await expect(sheet).toBeVisible()
    const openBox = await requireBox(sheet)
    await page.mouse.click(Math.max(12, Math.floor(openBox.x / 2)), Math.floor(openBox.y + openBox.height / 2))
    await expect(sheet).toBeHidden()
    await expect(telemetry).toContainText('reason:outside')
    await expect(opener).toBeFocused()

    // Close button in SheetBar dismisses with reason="other" and restores focus to opener.
    await opener.click()
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(sheet).toBeHidden()
    await expect(telemetry).toContainText('reason:other')
    await expect(opener).toBeFocused()
  })

  await test.step('side variants (right, left, bottom) and width variants (sm, md, lg) render expected geometry', async () => {
    const widths: Record<'sm' | 'md' | 'lg', number> = { sm: 0, md: 0, lg: 0 }
    for (const size of ['sm', 'md', 'lg'] as const) {
      await stage.getByRole('button', { name: `Width ${size}`, exact: true }).click()
      await stage.getByRole('button', { name: 'Open right sheet', exact: true }).click()
      const sheet = page.getByRole('dialog', { name: 'Sheet details' })
      await expect(sheet).toBeVisible()
      widths[size] = (await requireBox(sheet)).width
      await page.keyboard.press('Escape')
      await expect(sheet).toBeHidden()
    }
    expect(Math.abs(widths.sm - 384)).toBeLessThanOrEqual(2)
    expect(Math.abs(widths.md - 448)).toBeLessThanOrEqual(2)
    expect(Math.abs(widths.lg - 512)).toBeLessThanOrEqual(2)
    expect(widths.sm).toBeLessThan(widths.md)
    expect(widths.md).toBeLessThan(widths.lg)
    await stage.getByRole('button', { name: 'Width sm', exact: true }).click()

    // Left sheet docks at x=0 and fills full viewport height.
    const leftOpener = stage.getByRole('button', { name: 'Open left sheet', exact: true })
    await leftOpener.click()
    const leftSheet = page.getByRole('dialog', { name: 'Workspace navigation' })
    await expect(leftSheet).toBeVisible()
    await expect(leftSheet).toHaveAttribute('data-side', 'left')
    const leftBox = await requireBox(leftSheet)
    expect(leftBox.x).toBeLessThanOrEqual(1.5)
    expect(Math.abs(leftBox.height - 900)).toBeLessThanOrEqual(1.5)
    await page.keyboard.press('Escape')
    await expect(leftSheet).toBeHidden()
    await expect(leftOpener).toBeFocused()

    // Bottom sheet docks at bottom edge, spans full width, and shows the drag grabber.
    const bottomOpener = stage.getByRole('button', { name: 'Open bottom sheet', exact: true })
    await bottomOpener.click()
    const bottomSheet = page.getByRole('dialog', { name: 'Quick actions' })
    await expect(bottomSheet).toBeVisible()
    await expect(bottomSheet).toHaveAttribute('data-side', 'bottom')
    await expect(bottomSheet.locator('[data-slot="sheet-handle"]')).toBeVisible()
    const bottomBox = await requireBox(bottomSheet)
    expect(Math.abs(bottomBox.width - 1440)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(bottomBox.y + bottomBox.height - 900)).toBeLessThanOrEqual(1.5)
    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await expect(bottomSheet).toBeHidden()
    await expect(bottomOpener).toBeFocused()

    // A notice drawn above a modal sheet stays pressable (the sheet turns presses off on the page under it), a press
    // on it does not close the sheet, and the stack gets its own value back when the sheet closes.
    await stage.getByRole('button', { name: 'Own notice', exact: true }).click()
    const ownNotice = page.getByTestId('own-notice')
    await expect(ownNotice).toBeVisible()
    await bottomOpener.click()
    await expect(bottomSheet).toBeVisible()
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).pointerEvents)).toBe('none')
    await expect.poll(() => ownNotice.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto')
    await ownNotice.getByRole('button', { name: 'Accept update', exact: true }).click()
    await expect(telemetry).toContainText('notice:1')
    await expect(bottomSheet).toBeVisible()
    // A live region stays out of what the modal layer hides from assistive technology.
    await expect(ownNotice).not.toHaveAttribute('aria-hidden', 'true')
    await bottomSheet.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(bottomSheet).toBeHidden()
    expect(await ownNotice.evaluate((el) => (el as HTMLElement).style.pointerEvents)).toBe('')
    await ownNotice.getByRole('button', { name: 'Accept update', exact: true }).click()
    await expect(telemetry).toContainText('notice:2')
    await stage.getByRole('button', { name: 'Own notice', exact: true }).click()
    await expect(ownNotice).toHaveCount(0)
  })

  await test.step('Dialog drawer places its single close button in SheetBar with label heading, and Dialog + Checkbox keep relative containing blocks', async () => {
    // Legacy `field-group.test.tsx`: `<Dialog drawer title="Task details">` renders exactly one close button inside SheetBar.
    const drawerOpener = stage.getByRole('button', { name: 'Open task drawer', exact: true })
    await drawerOpener.click()
    const drawer = page.getByRole('dialog', { name: 'Task details' })
    await expect(drawer).toBeVisible()

    const closeButtons = page.getByRole('button', { name: 'Close', exact: true })
    await expect(closeButtons).toHaveCount(1)
    const closeBtn = closeButtons.first()
    const barText = await closeBtn.evaluate((el) => el.closest('[data-slot="sheet-bar"]')?.textContent ?? '')
    expect(barText).toContain('Task details')
    await expect(closeBtn).toHaveAttribute('data-slot', 'button')
    await expect(closeBtn).toHaveAttribute('data-edge', 'end')
    await expect(closeBtn).toHaveAttribute('data-no-autofocus', '')
    expect(await closeBtn.evaluate((el) => el.className)).not.toContain('absolute')
    expect(await closeBtn.evaluate((el) => getComputedStyle(el).position)).not.toBe('absolute')

    // `Heading size="label"` inside the drawer carries every GROUP_LABEL token (`type-label`).
    const groupHeading = drawer.getByRole('heading', { name: 'Subtasks', exact: true })
    await expect(groupHeading).toHaveAttribute('data-slot', 'heading')
    await expect(groupHeading).toHaveAttribute('data-size', 'label')
    const headingClasses = await groupHeading.evaluate((el) => el.className.split(/\s+/))
    for (const token of GROUP_LABEL.split(' ')) {
      expect(headingClasses).toContain(token)
    }

    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(drawerOpener).toBeFocused()

    // Legacy `field-group.test.tsx`: Dialog body and labeled Checkbox stay `position: relative` containing blocks
    // so focusing the visually-hidden checkbox input inside an `overflow-hidden` Dialog never scrolls the outer container.
    const cleanOpener = stage.getByRole('button', { name: 'Open cleaning dialog', exact: true })
    await cleanOpener.click()
    const cleanDialog = page.getByRole('dialog', { name: 'Start cleaning?' })
    await expect(cleanDialog).toBeVisible()

    const checkbox = cleanDialog.getByRole('checkbox', { name: 'I have read the warnings' })
    const containing = await checkbox.evaluate((input) => {
      const checkboxRoot = input.closest<HTMLElement>('[data-slot="checkbox-label"]')
      const dialogBody = input.closest<HTMLElement>('[data-slot="dialog-body"]')
      const dialogContent = input.closest<HTMLElement>('[data-slot="dialog-content"]')
      return {
        hasCheckboxRoot: checkboxRoot !== null,
        hasDialogBody: dialogBody !== null,
        checkboxRelativeClass: checkboxRoot?.classList.contains('relative') ?? false,
        dialogBodyRelativeClass: dialogBody?.classList.contains('relative') ?? false,
        checkboxPosition: checkboxRoot ? getComputedStyle(checkboxRoot).position : '',
        dialogBodyPosition: dialogBody ? getComputedStyle(dialogBody).position : '',
        dialogOverflow: dialogContent ? getComputedStyle(dialogContent).overflow : '',
      }
    })
    expect(containing.hasCheckboxRoot).toBe(true)
    expect(containing.hasDialogBody).toBe(true)
    expect(containing.checkboxRelativeClass).toBe(true)
    expect(containing.dialogBodyRelativeClass).toBe(true)
    expect(containing.checkboxPosition).toBe('relative')
    expect(containing.dialogBodyPosition).toBe('relative')
    expect(containing.dialogOverflow).toBe('hidden')

    await checkbox.focus()
    await expect(checkbox).toBeFocused()
    expect(await cleanDialog.evaluate((node) => node.scrollTop)).toBe(0)
    await page.keyboard.press('Space')
    await expect(checkbox).toBeChecked()
    await expect(telemetry).toContainText('warnings:true')

    await page.keyboard.press('Escape')
    await expect(cleanDialog).toBeHidden()
    await expect(cleanOpener).toBeFocused()
  })

  await test.step('Dialog and bottom SheetContent origin FLIP expansion set data-expand-origin and glass tint under motion', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    try {
      const dialogTrigger = stage.getByRole('button', { name: 'Open growing dialog', exact: true })
      await dialogTrigger.click()
      const growingDialog = page.getByRole('dialog', { name: 'Expanded card' })
      await expect(growingDialog).toBeVisible()
      await expect(growingDialog).toHaveAttribute('data-expand-origin', '')
      await expect(growingDialog).toHaveAttribute('data-tint-material', 'glass')
      await page.keyboard.press('Escape')
      await expect(growingDialog).toBeHidden()
      await expect(dialogTrigger).toBeFocused()

      const sheetTrigger = stage.getByRole('button', { name: 'Open growing sheet', exact: true })
      await sheetTrigger.click()
      const growingSheet = page.getByRole('dialog', { name: 'Expanded sheet' })
      await expect(growingSheet).toBeVisible()
      await expect(growingSheet).toHaveAttribute('data-side', 'bottom')
      await expect(growingSheet).toHaveAttribute('data-expand-origin', '')
      await page.keyboard.press('Escape')
      await expect(growingSheet).toBeHidden()
      await expect(sheetTrigger).toBeFocused()
    } finally {
      await setBenchState(page, { motion: 'off' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
  })

  await test.step('RTL mirrors side-sheet docking without overflow and responsive sweep [720, 360, 240] passes in light, dark and RTL', async () => {
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })

    // In RTL, `side="right"` (`justify-end`) docks on the inline-end (visual left) edge without horizontal overflow.
    await stage.getByRole('button', { name: 'Open right sheet', exact: true }).click()
    const rtlRight = page.getByRole('dialog', { name: 'Sheet details' })
    await expect(rtlRight).toBeVisible()
    const rtlRightBox = await requireBox(rtlRight)
    expect(rtlRightBox.x).toBeLessThanOrEqual(1.5)
    await expectNoHorizontalOverflow(rtlRight)
    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await expect(rtlRight).toBeHidden()

    // In RTL, `side="left"` (`justify-start`) docks on the inline-start (visual right) edge without horizontal overflow.
    await stage.getByRole('button', { name: 'Open left sheet', exact: true }).click()
    const rtlLeft = page.getByRole('dialog', { name: 'Workspace navigation' })
    await expect(rtlLeft).toBeVisible()
    const rtlLeftBox = await requireBox(rtlLeft)
    expect(Math.abs(rtlLeftBox.x + rtlLeftBox.width - 1440)).toBeLessThanOrEqual(1.5)
    await expectNoHorizontalOverflow(rtlLeft)
    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await expect(rtlLeft).toBeHidden()

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('warnings:true')
      },
    })
  })

  assertNoErrors()
})

test.describe('Sheet on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tapping right & bottom sheets, scrolling SheetBody, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'sheet')

    // Right sheet on 390px touch: tap open, scroll SheetBody, verify 44px targets & audit, tap Close.
    await stage.getByRole('button', { name: 'Open right sheet', exact: true }).tap()
    const rightSheet = page.getByRole('dialog', { name: 'Sheet details' })
    await expect(rightSheet).toBeVisible()
    await expect(rightSheet).toBeInViewport({ ratio: 0.99 })
    await expectNoHorizontalOverflow(rightSheet)
    await expectTouchTargets(rightSheet, 44)

    const scroller = rightSheet.getByLabel('Details', { exact: true })
    await expect(scroller).not.toHaveAttribute('data-more-above', '')
    await scroller.evaluate((node) => {
      node.scrollTop = 280
      node.dispatchEvent(new Event('scroll'))
    })
    await expect(scroller).toHaveAttribute('data-more-above', '')
    await expectCleanAudit(page, { touch: true })

    await rightSheet.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(rightSheet).toBeHidden()

    // Bottom sheet on 390px touch: tap open, docks cleanly at bottom with 44px targets & audit, tap Close.
    await stage.getByRole('button', { name: 'Open bottom sheet', exact: true }).tap()
    const bottomSheet = page.getByRole('dialog', { name: 'Quick actions' })
    await expect(bottomSheet).toBeVisible()
    await expect(bottomSheet).toBeInViewport({ ratio: 0.99 })
    const bottomBox = await requireBox(bottomSheet)
    expect(Math.abs(bottomBox.y + bottomBox.height - 844)).toBeLessThanOrEqual(1.5)
    await expectNoHorizontalOverflow(bottomSheet)
    await expectTouchTargets(bottomSheet, 44)
    await expectCleanAudit(page, { touch: true })

    await bottomSheet.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(bottomSheet).toBeHidden()

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await stage.getByRole('button', { name: 'Open right sheet', exact: true }).tap()
    await expect(rightSheet).toBeVisible()
    await expectNoHorizontalOverflow(rightSheet)
    await expectTouchTargets(rightSheet, 44)
    await expectCleanAudit(page, { touch: true })
    await rightSheet.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(rightSheet).toBeHidden()

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
