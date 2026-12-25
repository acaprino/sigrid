// Per-component Playwright E2E suite for `Dialog` and `DialogRoot` (behavior, interaction, resizing & adaptivity).
import { expect, test, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

const SCOPED_IGNORE = [
  { selector: '[data-testid="scoped-dark-host"]', reason: 'Scoped dark round theme test host' },
]

test('Dialog behavior, interaction, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'dialog')
  const telemetry = stage.getByTestId('dialog-telemetry')

  await test.step('modal dialog traps Tab focus, submits value, and returns focus to opener or restoreFocusTo', async () => {
    const opener = stage.getByRole('button', { name: 'Rename folder' })
    const lockVariable = await page.locator('html').evaluate((el) => getComputedStyle(el).getPropertyValue('--scrollbar-width'))
    await opener.click()

    const dialog = page.getByRole('dialog', { name: 'Rename the folder' })
    const name = dialog.getByRole('textbox', { name: 'Name' })
    await expect(name).toBeFocused()
    // The cross stands on the line of the title, and its glyph ends where the content does.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await waitFrames(page, 2)
      const [title, close, cross, foot] = await Promise.all([
        dialog.getByRole('heading', { name: 'Rename the folder' }), dialog.getByRole('button', { name: 'Close' }),
        dialog.getByRole('button', { name: 'Close' }).locator('svg'), name,
      ].map(async (part) => (await part.boundingBox())!))
      expect(Math.abs(title!.y + title!.height / 2 - (close!.y + close!.height / 2)), `${width}px: the cross on the title's line`).toBeLessThanOrEqual(1)
      expect(Math.abs(cross!.x + cross!.width - (foot!.x + foot!.width)), `${width}px: the cross at the end of the content`).toBeLessThanOrEqual(1)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    // The page is locked, and the lock's variable on the root still says what it said: a new value there would style
    // every element of the page again at each opening.
    await expect(page.locator('body')).toHaveCSS('overflow-y', 'hidden')
    expect(await page.locator('html').evaluate((el) => getComputedStyle(el).getPropertyValue('--scrollbar-width'))).toBe(lockVariable)
    await name.fill('Renamed contracts')
    await name.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Rename' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(name).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()

    // Explicit `restoreFocusTo` overrides opener return.
    await stage.getByRole('button', { name: 'Open custom restore' }).click()
    const customDialog = page.getByRole('dialog', { name: 'Confirm target focus' })
    await expect(customDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(customDialog).toBeHidden()
    await expect(stage.getByRole('button', { name: 'Custom restore target' })).toBeFocused()
  })

  await test.step('long dialog scrolls body under fixed header and footer, drags by title, clamps at top edge and resets on reopen', async () => {
    await page.setViewportSize({ width: 1280, height: 600 })
    await stage.getByRole('button', { name: 'Dialog with a long message' }).click()

    const dialog = page.getByRole('dialog', { name: 'Replace the synced folder?' })
    const replace = dialog.getByRole('button', { name: 'Replace' })
    const close = dialog.getByRole('button', { name: 'Close' })
    await expect(replace).toBeInViewport({ ratio: 1 })
    await expect(close).toBeInViewport({ ratio: 1 })

    const body = dialog.locator('[data-slot="dialog-body"]')
    await body.evaluate((node) => node.scrollTo(0, node.scrollHeight))
    await expect(dialog.getByText('Change 16:')).toBeInViewport()
    await expect(replace).toBeInViewport({ ratio: 1 })
    await expect(close).toBeInViewport({ ratio: 1 })

    const title = dialog.getByRole('heading', { name: 'Replace the synced folder?' })
    const before = (await dialog.boundingBox())!
    const grip = (await title.boundingBox())!
    await page.mouse.move(grip.x + 10, grip.y + 5)
    await page.mouse.down()
    await page.mouse.move(grip.x - 90, grip.y + 45, { steps: 4 })
    await page.mouse.up()
    const after = (await dialog.boundingBox())!
    expect(Math.round(after.x - before.x)).toBe(-100)
    expect(Math.round(after.y - before.y)).toBe(40)

    // Dragging past top edge clamps at y=0 and keeps footer inside viewport.
    await page.mouse.move(grip.x - 90, grip.y + 45)
    await page.mouse.down()
    await page.mouse.move(grip.x - 90, grip.y - 2000, { steps: 4 })
    await page.mouse.up()
    expect(Math.round((await dialog.boundingBox())!.y)).toBe(0)
    await expect(replace).toBeInViewport({ ratio: 1 })

    await close.click()
    await expect(dialog).toBeHidden()
    await stage.getByRole('button', { name: 'Dialog with a long message' }).click()
    expect(Math.round((await dialog.boundingBox())!.x)).toBe(Math.round(before.x))
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('drawer mode opens on right edge, preserves edits across viewport resize and returns focus on Escape', async () => {
    const opener = stage.getByRole('button', { name: 'Open drawer dialog' })
    await opener.click()
    const drawer = page.getByRole('dialog', { name: 'Folder details' })
    await expect(drawer).toBeVisible()
    const notes = drawer.getByRole('textbox', { name: 'Notes' })
    await notes.fill('Updated drawer note')

    await page.setViewportSize({ width: 390, height: 844 })
    await waitFrames(page, 2)
    await expect(drawer).toBeInViewport({ ratio: 1 })
    await expect(notes).toHaveValue('Updated drawer note')
    await expect(telemetry).toContainText('drawerNote:Updated drawer note')

    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)
    await expect(drawer).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(opener).toBeFocused()
  })

  await test.step('non-modal dialog leaves page controls interactive', async () => {
    await stage.getByRole('button', { name: 'Open a non-modal dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Folder information' })
    await expect(dialog).toHaveAttribute('aria-modal', 'false')
    const ready = stage.getByRole('button', { name: 'Mark folder ready' })
    await ready.click()
    await expect(ready).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Done' }).click()
    await expect(dialog).toBeHidden()
  })

  await test.step('nested SearchableSelect inherits scoped dialog theme, paints above it, layers Escape and shows forced-colors edge', async () => {
    await stage.getByRole('button', { name: 'Assign to project' }).click()
    const dialog = page.getByRole('dialog', { name: 'Project assignment' })
    const trigger = dialog.getByRole('button', { name: 'Project' })
    await trigger.click()

    const popup = page.locator('[data-slot="searchable-select-content"]')
    const option = popup.getByRole('option', { name: 'Contracts' })
    await expect(option).toBeVisible()
    await expect(popup).toHaveCSS('background-color', 'rgb(34, 34, 34)')
    await expect(popup).toHaveCSS('border-radius', '14px')

    const dialogPositioner = page.locator('[data-slot="dialog-positioner"]').filter({ has: dialog })
    const dialogLayer = await dialogPositioner.evaluate((node) => Number(getComputedStyle(node).zIndex))
    await expect.poll(() =>
      popup.evaluate((node) => Number(getComputedStyle(node.parentElement!).zIndex)),
    ).toBeGreaterThan(dialogLayer)

    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(dialog).toBeVisible()

    await page.emulateMedia({ forcedColors: 'active' })
    await trigger.click()
    await expect(popup).toHaveCSS('border-top-width', '1px')
    await option.click()
    await expect(trigger).toContainText('Contracts')
    await expect(dialog).toBeVisible()

    await page.emulateMedia({ forcedColors: 'none' })
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  await test.step('closing snapshot retains last open content while exit animation runs even when caller clears children', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await stage.getByRole('button', { name: 'Open snapshot dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Welcome tour' })
    await expect(dialog.getByText('Tour step body')).toBeVisible()

    // Pause CSS close animations on dialog content so we can verify retained content mid-exit in real browser DOM.
    await page.addStyleTag({
      content: '[data-slot="dialog-content"][data-state="closed"] { animation: sigrid-test-hold 1s linear forwards !important; } @keyframes sigrid-test-hold { from { opacity: 1; } to { opacity: 0.9; } }',
    })
    await dialog.getByRole('button', { name: 'Close and clear' }).click()
    await expect(dialog).toHaveAttribute('data-state', 'closed')
    await expect(dialog.getByText('Welcome tour')).toBeVisible()
    await expect(dialog.getByText('Tour step body')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Close and clear' })).toBeVisible()

    // Wait for the 1s hold animation to finish and unmount cleanly.
    await expect(dialog).toBeHidden({ timeout: 2500 })
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('wide xl dialog adapts cleanly across live desktop, 700px and 390px resizes and passes light, dark and RTL audit', async () => {
    await stage.getByRole('button', { name: 'Dialog xl' }).click()
    const dialog = page.getByRole('dialog', { name: 'Choose a folder' })
    const search = dialog.getByRole('textbox', { name: 'Search folders' })
    await search.fill('Invoices')

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 700, height: 800 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp)
      await waitFrames(page, 2)
      await expect(dialog).toBeInViewport({ ratio: 1 })
      await expect(search).toHaveValue('Invoices')
      if (vp.width === 700) {
        const midBox = (await dialog.boundingBox())!
        expect(midBox.x).toBeGreaterThanOrEqual(12)
        expect(700 - (midBox.x + midBox.width)).toBeGreaterThanOrEqual(12)
      }
    }

    await expectCleanAudit(page, { ignore: SCOPED_IGNORE })
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await expectCleanAudit(page, { ignore: SCOPED_IGNORE })
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    await dialog.getByRole('button', { name: 'Done' }).click()
    await expect(dialog).toBeHidden()

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 260],
      audit: { ignore: SCOPED_IGNORE },
    })
  })

  assertNoErrors()
})

test.describe('Dialog on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('wide xl dialog and drawer stay usable on 390px touch and pass mobile audit', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'dialog')

    await stage.getByRole('button', { name: 'Dialog xl' }).tap()
    const dialog = page.getByRole('dialog', { name: 'Choose a folder' })
    await expect(dialog).toBeInViewport({ ratio: 1 })
    await dialog.getByRole('textbox', { name: 'Search folders' }).fill('Invoices')
    await expectCleanAudit(page, { touch: true, ignore: SCOPED_IGNORE })
    await dialog.getByRole('button', { name: 'Done' }).tap()
    await expect(dialog).toBeHidden()

    await stage.getByRole('button', { name: 'Open drawer dialog' }).tap()
    const drawer = page.getByRole('dialog', { name: 'Folder details' })
    await expect(drawer).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(drawer)
    await expectCleanAudit(page, { touch: true, ignore: SCOPED_IGNORE })
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectCleanAudit(page, { touch: true, ignore: SCOPED_IGNORE })

    assertNoErrors()
  })
})

// A centred dialog keeps its foot clear of the stack of notices (`--toasts-room`, above the frame's foot), and stands
// where it stood once the notices are gone.
async function checkDialogFootClear(page: Page, press: 'click' | 'tap') {
  const { stage, assertNoErrors } = await openBench(page, 'toasts-footers', { fullscreen: true })
  const telemetry = stage.getByTestId('toasts-footers-telemetry')
  const notices = page.locator('body > [data-sigrid-portal="notice"] [data-toasts] [data-toast-id]')
  for (const state of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'light', dir: 'rtl' }] as const) {
    await setBenchState(page, state)
    await waitFrames(page, 2)
    await stage.getByRole('button', { name: 'Open receipt', exact: true })[press]()
    const dialog = page.getByRole('dialog', { name: 'Receipt' })
    await expect(dialog).toBeVisible()
    // The overlay takes the theme's sidebar from the page, not the place of the frame's sidebar, which has the same name.
    const themeSidebar = await page.locator('html').getAttribute('data-sidebar')
    expect(themeSidebar).toMatch(/^(shared|own)$/)
    await expect(page.locator('[data-sigrid-portal="overlay"]').filter({ has: dialog })).toHaveAttribute('data-sidebar', themeSidebar!)
    const close = dialog.locator('[data-slot="dialog-footer"]').getByRole('button', { name: 'Close', exact: true })
    await waitFrames(page, 2)
    const resting = await close.boundingBox()

    await dialog.getByRole('button', { name: 'Show error', exact: true })[press]()
    await expect(notices.first()).toBeVisible()
    await waitFrames(page, 2)
    const box = (await close.boundingBox())!
    const notice = (await notices.first().boundingBox())!
    // The whole button stands above the top of the notice.
    expect(box.y + box.height).toBeLessThanOrEqual(notice.y)

    // Closing the notice puts the dialog back where it was.
    await page.getByRole('button', { name: /^Close the notice/ }).first()[press]()
    await expect(notices).toHaveCount(0)
    await waitFrames(page, 2)
    expect(await close.boundingBox()).toEqual(resting)

    await close[press]()
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('receipt:closed')
  }
  assertNoErrors()
}

test('A centred Dialog keeps its foot clear of an error notice at 1440px', async ({ page }) => {
  await checkDialogFootClear(page, 'click')
})

test.describe('Dialog foot and notices on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('A centred Dialog keeps its foot clear of an error notice at 390px', async ({ page }) => {
    await checkDialogFootClear(page, 'tap')
  })
})
