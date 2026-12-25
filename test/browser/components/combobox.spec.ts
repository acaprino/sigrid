// Per-component Playwright E2E suite for `Combobox` (behavior, interaction, resizing & adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const selectedText = (box: Locator) => box.evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart!, el.selectionEnd!))

test('Combobox behavior, interaction, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'combobox')
  const telemetry = stage.getByTestId('combobox-telemetry')
  const box = stage.getByRole('combobox', { name: 'Assignee', exact: true })

  await test.step('typing filters options, keyboard arrows and Enter select, disabled option is skipped, blur reverts unknown text', async () => {
    await expect(box).toHaveValue('Ada Lovelace')
    await box.click()
    await box.fill('grace')

    // The list has the name of its box. An option cut by the width of the list says its whole text on hover.
    const listbox = page.getByRole('listbox', { name: 'Assignee', exact: true })
    await expect(listbox).toBeVisible()
    await expect(listbox).not.toHaveAttribute('aria-labelledby')
    await expect(listbox.getByRole('option')).toHaveCount(1)
    await expect(listbox.getByTitle('Grace Hopper', { exact: true })).toBeVisible()
    await expect(listbox.getByTitle('grace@compiler.navy', { exact: true })).toBeVisible()
    await box.press('ArrowDown')
    await box.press('Enter')

    await expect(listbox).toBeHidden()
    await expect(box).toHaveValue('Grace Hopper')
    await expect(telemetry).toContainText('assignee:grace')

    // Disabled option cannot be selected.
    await box.fill('margaret')
    const disabledOption = listbox.getByRole('option', { name: /Margaret Hamilton/ })
    await expect(disabledOption).toHaveAttribute('aria-disabled', 'true')
    await disabledOption.click({ force: true })
    await expect(telemetry).toContainText('assignee:grace')

    // Unmatched query shows emptyText visually and announces it via live status, then reverts on blur.
    await box.fill('zzznomatch')
    await expect(page.locator('[data-slot="combobox-empty"]', { hasText: 'No people match' })).toBeVisible()
    await expect(stage.getByRole('status').filter({ hasText: 'No people match' })).toHaveCount(1)
    await stage.getByRole('heading', { name: 'Combobox bench' }).click()
    await expect(box).toHaveValue('Grace Hopper')
    await expect(telemetry).toContainText('assignee:grace')
  })

  await test.step('opening the list selects the chosen text, so typing searches instead of adding to it', async () => {
    const open = {
      click: () => box.click(),
      button: () => stage.getByRole('button', { name: 'Show the options' }).first().click(),
      arrow: () => box.press('ArrowDown'),
    }
    for (const [how, act] of Object.entries(open)) {
      await act()
      await expect.poll(() => selectedText(box), how).toBe('Grace Hopper')
      await page.keyboard.type('kath')
      await expect(box).toHaveValue('kath')
      await expect(page.getByRole('option')).toHaveCount(1)
      await page.keyboard.press('Escape')
      await stage.getByRole('heading', { name: 'Combobox bench' }).click()
      await expect(box).toHaveValue('Grace Hopper')
      await box.focus()
    }
    // A letter that opens the list is not selected: the next one would replace it.
    await box.fill('')
    await page.keyboard.type('ka', { delay: 60 })
    await expect(box).toHaveValue('ka')
    await page.keyboard.press('Escape')
    await stage.getByRole('heading', { name: 'Combobox bench' }).click()
    await expect(telemetry).toContainText('assignee:grace')
  })

  await test.step('loading, error, disabled, invalid, soft and quiet sm states work cleanly', async () => {
    await stage.getByRole('button', { name: 'Toggle loading' }).click()
    await box.click()
    await expect(page.locator('[data-slot="combobox-empty"]', { hasText: 'Searching directory…' })).toBeVisible()
    await expect(stage.getByRole('status').filter({ hasText: 'Searching directory…' })).toHaveCount(1)
    await expect(page.getByRole('option')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await stage.getByRole('button', { name: 'Toggle loading' }).click()

    await stage.getByRole('button', { name: 'Toggle error' }).click()
    await box.click()
    await expect(page.locator('[data-slot="combobox-empty"]', { hasText: 'Directory unavailable' })).toBeVisible()
    await expect(stage.getByRole('status').filter({ hasText: 'Directory unavailable' })).toHaveCount(1)
    await page.keyboard.press('Escape')
    await stage.getByRole('button', { name: 'Toggle error' }).click()

    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(box).toHaveAttribute('aria-invalid', 'true')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()

    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(box).toBeDisabled()
    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(box).toBeEnabled()

    // The option the arrows reached is seen on the dark card.
    await setBenchState(page, { scheme: 'dark' })
    for (const theme of ['base', 'ashfall']) {
      await setBenchState(page, { theme })
      await box.click()
      await box.press('ArrowDown')
      const reached = page.locator('[role="option"][data-highlighted]')
      await expect(reached).toHaveCount(1)
      const [fill, card] = await reached.evaluate((el) => [el, el.closest('[role="listbox"]')!].map((node) => getComputedStyle(node).backgroundColor))
      expect(await contrastOf(page, fill!, card!), `${theme}: the option reached on its card`).toBeGreaterThan(1.12)
      await page.keyboard.press('Escape')
    }
    await setBenchState(page, { scheme: 'light', theme: 'base' })

    // Compact sm quiet variant renders smaller height than default and transparent border.
    const quiet = stage.getByRole('combobox', { name: 'Quiet compact assignee' })
    const defaultBox = (await box.boundingBox())!
    const quietBox = (await quiet.boundingBox())!
    expect(quietBox.height).toBeLessThan(defaultBox.height)
    await expect(quiet).toHaveAttribute('data-variant', 'quiet')
    await expect(quiet).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    const soft = stage.getByRole('combobox', { name: 'Soft assignee' })
    await expect(soft).toHaveAttribute('data-variant', 'soft')
  })

  await test.step('portal escapes overflow:hidden host without clipping', async () => {
    const clippedInput = stage.getByRole('combobox', { name: 'Clipped host assignee' })
    await clippedInput.click()
    await clippedInput.fill('a')
    const listbox = page.getByRole('listbox')
    await expect(listbox).toBeVisible()
    const inHost = await stage.getByTestId('overflow-box').evaluate((host, list) => host.contains(list), await listbox.elementHandle())
    expect(inHost).toBe(false)
    await expect(listbox).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
  })

  await test.step('Escape inside Dialog and Popover closes only the combobox list first, then closes the outer surface', async () => {
    // Inside Dialog
    await stage.getByRole('button', { name: 'Open combobox in dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit event' })
    await expect(dialog).toBeVisible()
    const dialogBox = dialog.getByRole('combobox', { name: 'Dialog owner' })
    await dialogBox.click()
    await dialogBox.fill('a')
    const dialogList = page.getByRole('listbox')
    await expect(dialogList).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialogList).toBeHidden()
    await expect(dialog).toBeVisible()
    await expect(dialogBox).toBeFocused()
    await expect(telemetry).toContainText('dialogClosed:0')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(telemetry).toContainText('dialogClosed:1')
    // A dialog opened by state alone, without a trigger, gives the focus back to the button that opened it.
    await expect(stage.getByRole('button', { name: 'Open combobox in dialog' })).toBeFocused()

    // Inside Popover
    await stage.getByRole('button', { name: 'Open combobox in popover' }).click()
    const popover = page.getByRole('dialog', { name: 'Filter popover' })
    await expect(popover).toBeVisible()
    const popBox = popover.getByRole('combobox', { name: 'Popover owner' })
    await popBox.click()
    await popBox.fill('a')
    const popList = page.getByRole('listbox')
    await expect(popList).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(popList).toBeHidden()
    await expect(popover).toBeVisible()
    await expect(popBox).toBeFocused()
    await expect(telemetry).toContainText('popoverClosed:0')
    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()
    await expect(telemetry).toContainText('popoverClosed:1')
  })

  await test.step('popup matches control width across container resizes and survives viewport adaptation in light, dark and RTL', async () => {
    for (const width of [560, 320, 240]) {
      await setStageWidth(page, width)
      await box.click()
      const list = page.getByRole('listbox')
      await expect(list).toBeVisible()
      // Visible is not placed: the popup takes the control's width a frame later.
      await expect.poll(async () => Math.abs((await list.boundingBox())!.width - (await box.boundingBox())!.width)).toBeLessThanOrEqual(4)
      await expect(list).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(list).toBeHidden()
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    // Bottom edge combobox stays inside viewport when opened near the bottom edge.
    await page.setViewportSize({ width: 1024, height: 520 })
    const edge = stage.getByRole('combobox', { name: 'Edge assignee' })
    await edge.scrollIntoViewIfNeeded()
    await edge.click()
    await edge.fill('a')
    // In a field the list has the name of the visible label.
    const edgeList = page.getByRole('listbox', { name: 'Edge assignee', exact: true })
    await expect(edgeList).toBeVisible()
    const edgeRect = (await edgeList.boundingBox())!
    expect(edgeRect.y).toBeGreaterThanOrEqual(0)
    expect(edgeRect.y + edgeRect.height).toBeLessThanOrEqual(520 + 2)
    await page.keyboard.press('Escape')

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 340, 240],
      preserveState: async () => {
        await expect(box).toHaveValue('Grace Hopper')
      },
    })
  })

  assertNoErrors()
})

test.describe('Combobox on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch selection, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'combobox')
    const box = stage.getByRole('combobox', { name: 'Assignee', exact: true })
    await box.tap()
    // The list opens a frame later and selects the text: what is typed takes its place.
    await expect.poll(() => selectedText(box)).toBe('Ada Lovelace')
    await page.keyboard.type('katherine')
    const option = page.getByRole('option', { name: /Katherine Johnson/ })
    await expect(option).toBeVisible()
    await option.tap()
    await expect(box).toHaveValue('Katherine Johnson — Orbital Mechanics Lead')
    await expect(stage.getByTestId('combobox-telemetry')).toContainText('assignee:katherine')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
