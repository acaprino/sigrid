// Per-component Playwright E2E suite for `SearchableSelect` (behavior, interaction, resizing & adaptivity).
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  pointerLooks,
  readArrivals,
  setBenchState,
  setStageWidth,
  waitFrames,
  watchArrivals,
} from '../helpers/component-contract'

const LONG_OFFICE_LABEL = 'San Francisco — Pacific Operations & Distributed Architecture Hub'

test('SearchableSelect behavior, interaction, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'searchable-select')
  const telemetry = stage.getByTestId('searchable-select-telemetry')
  const trigger = stage.getByRole('button', { name: 'Office', exact: true })
  const popup = page.locator('[data-slot="searchable-select-content"]')
  const search = popup.getByRole('combobox', { name: 'Search offices', exact: true })
  const listbox = popup.getByRole('listbox')

  await test.step('opens via click, Enter and ArrowDown with auto-focused search input, and Escape closes returning focus', async () => {
    await expect(trigger).toContainText('Milan')
    // Its label names the button, so the office chosen is said in its description.
    await expect(trigger).toHaveAccessibleDescription('Milan')
    await expect(telemetry).toContainText('office:milan')

    // Click open -> 14 options rendered, search input auto-focused, Escape restores focus to trigger.
    await trigger.click()
    await expect(popup).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveCount(14)
    await expect(search).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()

    // Keyboard Enter open -> search auto-focused, Escape restores focus.
    await trigger.press('Enter')
    await expect(popup).toBeVisible()
    await expect(search).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()

    // Keyboard ArrowDown open -> search auto-focused, Escape restores focus.
    await trigger.press('ArrowDown')
    await expect(popup).toBeVisible()
    await expect(search).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()

    // Tab leaves the open popup as it leaves a Select: the list closes, the value stays and focus goes on to the
    // control after the trigger (never to the scrolling list or the end of the page). Shift+Tab goes back to the trigger.
    await trigger.press('Enter')
    await expect(search).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(popup).toBeHidden()
    await expect(stage.getByRole('button', { name: 'Toggle disabled', exact: true })).toBeFocused()
    await expect(telemetry).toContainText('office:milan')
    await page.keyboard.press('Shift+Tab')
    await expect(trigger).toBeFocused()
    await trigger.press('Enter')
    await expect(search).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  await test.step('typing filters options, skips disabled option, shows empty message, and keyboard selection commits and returns focus', async () => {
    await trigger.press('ArrowDown')
    await expect(popup).toBeVisible()
    await expect(search).toBeFocused()

    // Filtering by detail (`utc+0`) yields London, Reykjavik (disabled), and Lisbon; ArrowDown skips disabled.
    await search.fill('utc+0')
    await expect(listbox.getByRole('option')).toHaveCount(3)
    const london = listbox.getByRole('option', { name: /London/ })
    const reykjavik = listbox.getByRole('option', { name: /Reykjavik/ })
    const lisbon = listbox.getByRole('option', { name: /Lisbon/ })
    await expect(london).toHaveAttribute('data-highlighted', '')
    await expect(reykjavik).toHaveAttribute('aria-disabled', 'true')

    await search.press('ArrowDown')
    await expect(lisbon).toHaveAttribute('data-highlighted', '')
    await search.press('Enter')

    await expect(popup).toBeHidden()
    await expect(trigger).toContainText('Lisbon')
    await expect(telemetry).toContainText('office:lisbon')
    await expect(trigger).toBeFocused()

    // Reopening clears the prior search query and restores all 14 options.
    await trigger.click()
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('')
    await expect(listbox.getByRole('option')).toHaveCount(14)

    // Disabled option cannot be chosen via pointer click.
    await search.fill('reykjavik')
    await expect(listbox.getByRole('option')).toHaveCount(1)
    const disabledOption = listbox.getByRole('option', { name: /Reykjavik/ })
    await expect(disabledOption).toHaveAttribute('aria-disabled', 'true')
    await disabledOption.click({ force: true })
    await expect(telemetry).toContainText('office:lisbon')
    await expect(popup).toBeVisible()

    // Unmatched search shows emptyText visibly in status role with zero options.
    await search.fill('zzznomatch')
    await expect(listbox.getByRole('option')).toHaveCount(0)
    const emptyStatus = popup.getByRole('status')
    await expect(emptyStatus).toBeVisible()
    await expect(emptyStatus).toHaveText('No offices match')

    // Filtering to long-label option and pressing Enter commits value and returns focus to trigger.
    await search.fill('san francisco')
    await expect(listbox.getByRole('option')).toHaveCount(1)
    const longOption = listbox.getByRole('option', { name: /San Francisco/ })
    await expect(longOption).toHaveAttribute('data-highlighted', '')
    await search.press('Enter')

    await expect(popup).toBeHidden()
    await expect(trigger).toContainText(LONG_OFFICE_LABEL)
    await expect(telemetry).toContainText('office:san-francisco')
    await expect(trigger).toBeFocused()
  })

  await test.step('sm quiet and soft variants, disabled, invalid and portal escape outside overflow-hidden host work cleanly', async () => {
    await expect(trigger).toHaveAttribute('data-slot', 'searchable-select-trigger')
    await expect(trigger).not.toHaveAttribute('data-variant')

    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(trigger).toHaveAttribute('aria-invalid', 'true')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(trigger).not.toHaveAttribute('aria-invalid', 'true')

    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(trigger).toBeDisabled()
    await trigger.click({ force: true })
    await expect(popup).toBeHidden()
    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(trigger).toBeEnabled()

    // Compact sm quiet variant renders smaller height than default with transparent border and background.
    const quiet = stage.getByRole('button', { name: 'Quiet compact office', exact: true })
    const defaultBox = (await trigger.boundingBox())!
    const quietBox = (await quiet.boundingBox())!
    expect(quietBox.height).toBeLessThan(defaultBox.height)
    await expect(quiet).toHaveAttribute('data-slot', 'searchable-select-trigger')
    await expect(quiet).toHaveAttribute('data-variant', 'quiet')
    await expect(quiet).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(quiet).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    await quiet.click()
    await expect(popup).toBeVisible()
    // Visible is not placed: the popup takes its width a frame later.
    await expect.poll(async () => (await popup.boundingBox())!.width).toBeGreaterThanOrEqual(190)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(quiet).toBeFocused()

    // Soft variant carries data-variant="soft", transparent border, and tinted background fill.
    const soft = stage.getByRole('button', { name: 'Soft office', exact: true })
    await expect(soft).toHaveAttribute('data-variant', 'soft')
    await expect(soft).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(soft).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    for (const field of [soft, quiet]) {
      const looks = await pointerLooks(field)
      expect(looks.press.fill).not.toBe(looks.hover.fill)
    }

    // Portal escapes overflow:hidden host without clipping.
    const clippedTrigger = stage.getByRole('button', { name: 'Clipped host office', exact: true })
    await expect(clippedTrigger).toContainText('Opens outside clipped box')
    await clippedTrigger.click()
    await expect(popup).toBeVisible()
    const positioner = page.locator('[data-slot="searchable-select-positioner"]')
    const inHost = await stage.getByTestId('overflow-box').evaluate(
      (host, node) => node !== null && host.contains(node),
      await positioner.elementHandle(),
    )
    expect(inHost).toBe(false)
    await expect(popup).toBeInViewport({ ratio: 1 })
    await popup.getByRole('option', { name: /Zurich/ }).click()
    await expect(popup).toBeHidden()
    await expect(clippedTrigger).toContainText('Zurich')
    await expect(telemetry).toContainText('clipped:zurich')
    await expect(clippedTrigger).toBeFocused()
  })

  await test.step('adapts across container width narrowing [640, 340, 240], viewport edge placement and responsive sweep while preserving value', async () => {
    for (const width of [640, 340, 240]) {
      await setStageWidth(page, width)
      await trigger.click()
      await expect(popup).toBeVisible()
      await expect.poll(async () => Math.abs((await popup.boundingBox())!.width - (await trigger.boundingBox())!.width)).toBeLessThanOrEqual(4)
      const popupRect = (await popup.boundingBox())!
      const viewport = page.viewportSize()!
      expect(popupRect.x).toBeGreaterThanOrEqual(0)
      expect(popupRect.x + popupRect.width).toBeLessThanOrEqual(viewport.width + 1)
      await expect(popup).toBeInViewport()
      const popupOverflow = await popup.evaluate((node) => node.scrollWidth - node.clientWidth)
      expect(popupOverflow).toBeLessThanOrEqual(1)
      await page.keyboard.press('Escape')
      await expect(popup).toBeHidden()
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    // Bottom edge searchable select stays inside viewport when opened near the bottom edge.
    await page.setViewportSize({ width: 1024, height: 520 })
    const edge = stage.getByRole('button', { name: 'Edge office', exact: true })
    await edge.scrollIntoViewIfNeeded()
    await edge.click()
    await expect(popup).toBeVisible()
    const edgeRect = (await popup.boundingBox())!
    expect(edgeRect.y).toBeGreaterThanOrEqual(0)
    expect(edgeRect.y + edgeRect.height).toBeLessThanOrEqual(520 + 2)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 340, 240],
      preserveState: async () => {
        await expect(trigger).toContainText(LONG_OFFICE_LABEL)
        await expect(telemetry).toContainText('office:san-francisco')
        await expect(telemetry).toContainText('clipped:zurich')
      },
    })
  })

  assertNoErrors()
})

test('SearchableSelect options arrive in sequence when the list opens and stay still while it is filtered', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'searchable-select', { motion: 'premium' })
  const trigger = stage.getByRole('button', { name: 'Office', exact: true })
  const popup = page.locator('[data-slot="searchable-select-content"]')
  const search = popup.getByRole('combobox', { name: 'Search offices', exact: true })
  const listbox = popup.getByRole('listbox')

  await watchArrivals(page)
  await trigger.click()
  await expect(popup).toBeVisible()
  // The search field is ready at once: it belongs to the surface, not to the choices.
  await expect(search).toBeFocused()
  await expect.poll(async () => (await readArrivals(page)).length).toBe(14)
  const arrivals = await readArrivals(page)
  expect(arrivals.slice(0, 6).map((row) => row.delay)).toEqual([0, 16, 32, 48, 64, 80])
  expect(new Set(arrivals.slice(6).map((row) => row.delay))).toEqual(new Set([96]))
  expect(arrivals[0]?.text).toContain('Milan')
  await expect(popup).not.toHaveAttribute('data-items-arriving')

  // Typing and clearing mounts options again: once the list has arrived, none of them moves.
  await watchArrivals(page)
  await search.fill('utc+0')
  await expect(listbox.getByRole('option')).toHaveCount(3)
  await search.fill('')
  await expect(listbox.getByRole('option')).toHaveCount(14)
  await expect(listbox.getByRole('option').last()).toHaveCSS('opacity', '1')
  await waitFrames(page, 4)
  expect(await readArrivals(page)).toEqual([])

  await page.keyboard.press('Escape')
  await expect(popup).toBeHidden()
  await expect(trigger).toBeFocused()
  assertNoErrors()
})

test.describe('SearchableSelect on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch open, search, select, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'searchable-select')
    const telemetry = stage.getByTestId('searchable-select-telemetry')
    const trigger = stage.getByRole('button', { name: 'Office', exact: true })
    const popup = page.locator('[data-slot="searchable-select-content"]')

    await trigger.tap()
    await expect(popup).toBeVisible()
    await expect(popup).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(popup)

    const search = popup.getByRole('combobox', { name: 'Search offices', exact: true })
    await search.tap()
    await search.fill('san francisco')

    const option = popup.getByRole('option', { name: /San Francisco/ })
    await expect(option).toBeVisible()
    await option.tap()

    await expect(popup).toBeHidden()
    await expect(trigger).toContainText(LONG_OFFICE_LABEL)
    await expect(telemetry).toContainText('office:san-francisco')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
