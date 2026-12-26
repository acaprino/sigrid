// Per-component Playwright E2E suite for `Select` (behavior, interaction, resizing & adaptivity).
import { expect, test } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectSamplesKeepColor,
  openBench,
  pointerLooks,
  readArrivals,
  setBenchState,
  setStageWidth,
  waitFrames,
  watchArrivals,
} from '../helpers/component-contract'

const LONG_VIEW_LABEL = 'Quarterly workspace architecture review & sign-off folder'
const KINETIC_DESC = 'Sport & nutrition telemetry cards tuned for mobile readability and quick glance checks.'

test('Select behavior, interaction, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'select')
  const telemetry = stage.getByTestId('select-telemetry')
  const viewTrigger = stage.getByRole('combobox', { name: 'View', exact: true })

  await test.step('keyboard navigation opens via Space/Enter, skips disabled option, commits with Enter and restores focus on Escape', async () => {
    await expect(viewTrigger).toContainText('Drafts')
    await expect(viewTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(telemetry).toContainText('view:drafts')

    // Space opens listbox, focuses it, ArrowDown/ArrowUp skip the disabled option, Enter commits and restores focus.
    await viewTrigger.focus()
    await page.keyboard.press('Space')

    const listbox = page.getByRole('listbox', { name: 'View' })
    await expect(listbox).toBeVisible()
    await expect(viewTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(listbox).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: 'Shared' })).toHaveAttribute('data-highlighted', '')

    // Next ArrowDown must jump past disabled "Archived vault (read-only)" to the long-label option.
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: LONG_VIEW_LABEL })).toHaveAttribute('data-highlighted', '')

    // ArrowUp jumps back past the disabled option to "Shared".
    await page.keyboard.press('ArrowUp')
    await expect(listbox.getByRole('option', { name: 'Shared' })).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(viewTrigger).toBeFocused()
    await expect(viewTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(viewTrigger).toContainText('Shared')
    await expect(telemetry).toContainText('view:shared')

    // Enter opens listbox; Escape closes without committing and returns focus to trigger.
    await page.keyboard.press('Enter')
    await expect(listbox).toBeVisible()
    await expect(listbox).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: LONG_VIEW_LABEL })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
    await expect(viewTrigger).toBeFocused()
    await expect(viewTrigger).toContainText('Shared')
    await expect(telemetry).toContainText('view:shared')

    // Clearing shows placeholder; disabled option cannot be selected by pointer; long label selects cleanly.
    await stage.getByRole('button', { name: 'Clear view' }).click()
    await expect(viewTrigger).toContainText('Choose a view')
    await expect(telemetry).toContainText('view:empty')

    await viewTrigger.click()
    await expect(listbox).toBeVisible()
    const disabledOption = listbox.getByRole('option', { name: 'Archived vault (read-only)' })
    await expect(disabledOption).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledOption).toHaveAttribute('data-disabled', '')
    await disabledOption.click({ force: true })
    await expect(listbox).toBeVisible()
    await expect(telemetry).toContainText('view:empty')

    await listbox.getByRole('option', { name: LONG_VIEW_LABEL }).click()
    await expect(listbox).toBeHidden()
    await expect(viewTrigger).toContainText(LONG_VIEW_LABEL)
    await expect(telemetry).toContainText('view:quarterly')
  })

  await test.step('grouped options, colour marks and tags render in popup while trigger keeps only mark and label', async () => {
    const folderTrigger = stage.getByRole('combobox', { name: 'Destination folder', exact: true })
    await expect(folderTrigger).toContainText('Travel')
    await expect(folderTrigger.locator('[data-slot="dot"]')).toHaveAttribute('data-mark-hue', '8')
    await expectSamplesKeepColor(folderTrigger.locator('[data-slot="dot"]'))

    await folderTrigger.click()
    const folderList = page.getByRole('listbox', { name: 'Destination folder' })
    await expect(folderList).toBeVisible()
    await expect(folderList.locator('[data-slot="select-group"]')).toHaveCount(2)
    await expect(folderList.locator('[data-slot="select-group-label"]')).toHaveText(['Personal', 'Team'])
    await expect(folderList.locator('[data-slot="dot"]')).toHaveCount(4)

    const contractsOption = folderList.getByRole('option', { name: /Contracts/ })
    await expect(contractsOption.locator('[data-slot="badge"]')).toHaveText(['Pinned'])

    const reportsOption = folderList.getByRole('option', { name: /Reports/ })
    await expect(reportsOption).toContainText('Quarterly snapshots')
    await expect(reportsOption.locator('[data-slot="badge"]')).toHaveText(['Read only', 'Shared'])
    await expectCleanAudit(page)

    await reportsOption.click()
    await expect(folderList).toBeHidden()
    await expect(folderTrigger).toContainText('Reports')
    await expect(folderTrigger).not.toContainText('Read only')
    await expect(folderTrigger.locator('[data-slot="dot"]')).toHaveAttribute('data-mark-hue', '1')
    await expect(telemetry).toContainText('folder:reports')
  })

  await test.step('renderPreview card layout renders 2-column cards, preview slot, line-clamp-2 description with title and commits selection', async () => {
    const directionTrigger = stage.getByRole('combobox', { name: 'Direction', exact: true })
    await expect(directionTrigger).toContainText('Focus')

    await directionTrigger.click()
    const cardList = page.getByRole('listbox', { name: 'Direction' })
    await expect(cardList).toBeVisible()
    await expect(cardList).toHaveAttribute('data-layout', 'cards')

    const cards = cardList.locator('[data-slot="select-item"][data-card]')
    await expect(cards).toHaveCount(4)

    // Cards arrange into two columns on desktop.
    const firstCardBox = (await cards.nth(0).boundingBox())!
    const secondCardBox = (await cards.nth(1).boundingBox())!
    expect(secondCardBox.x).toBeGreaterThan(firstCardBox.x)
    expect(Math.abs(secondCardBox.y - firstCardBox.y)).toBeLessThanOrEqual(2)

    // Highlighted checked card keeps outline ring and separates preview paper from checked footer fill.
    const focusCard = cards.nth(0)
    await expect(focusCard).toHaveAttribute('data-state', 'checked')
    await expect(focusCard).toHaveAttribute('data-highlighted', '')
    await expect(focusCard).toHaveCSS('outline-style', 'solid')
    await expect(focusCard).toHaveCSS('outline-width', '2px')

    const previewBox = focusCard.locator('[data-slot="select-item-preview"][data-primary-free][data-surface-free]')
    await expect(previewBox).toBeVisible()
    await expect(previewBox).toHaveAttribute('aria-hidden', 'true')
    await expect(previewBox).toHaveAttribute('inert', '')
    await expect(previewBox.locator('[data-preview-id="focus"]')).toBeVisible()
    expect(await previewBox.evaluate((el) => el.tagName)).toBe('DIV')

    const paperBg = await stage.evaluate((node) => getComputedStyle(node.parentElement!).backgroundColor)
    const previewBg = await previewBox.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(previewBg).toBe(paperBg)

    const cardBg = await focusCard.evaluate((el) => getComputedStyle(el).backgroundColor)
    const footerBg = await focusCard.evaluate((el) => getComputedStyle(el.children[1] as HTMLElement).backgroundColor)
    expect(cardBg).not.toBe(footerBg)

    // Description preserves full text in `title` and clamps to two lines.
    const kineticDesc = cardList.getByText(KINETIC_DESC)
    await expect(kineticDesc).toBeVisible()
    await expect(kineticDesc).toHaveAttribute('title', KINETIC_DESC)
    await expect(kineticDesc).toHaveCSS('-webkit-line-clamp', '2')
    await expect(kineticDesc).toHaveCSS('overflow', 'hidden')
    await expectCleanAudit(page)

    // The foot of the card under the pointer is seen in dark too.
    await setBenchState(page, { scheme: 'dark' })
    await cards.nth(1).hover()
    await expect(cards.nth(1)).toHaveAttribute('data-highlighted', '')
    const [foot, face] = await cards.nth(1).evaluate((el) => [el.children[1]!, el].map((node) => getComputedStyle(node).backgroundColor))
    expect(await contrastOf(page, foot!, face!)).toBeGreaterThan(1.12)
    await setBenchState(page, { scheme: 'light' })

    await cardList.getByRole('option', { name: /Kinetic/ }).click()
    await expect(cardList).toBeHidden()
    await expect(directionTrigger).toContainText('Kinetic')
    await expect(telemetry).toContainText('direction:kinetic')
  })

  await test.step('disabled, invalid, soft, compact sm quiet variants and portal escape out of overflow-hidden box', async () => {
    expect(await viewTrigger.getAttribute('aria-invalid')).toBeNull()
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(viewTrigger).toHaveAttribute('aria-invalid', 'true')
    await expect(viewTrigger).toHaveAttribute('data-invalid', '')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect.poll(() => viewTrigger.getAttribute('aria-invalid')).toBeNull()

    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(viewTrigger).toBeDisabled()
    await expect(viewTrigger).toHaveAttribute('tabindex', '-1')
    await expect(viewTrigger).toHaveAttribute('data-disabled', '')
    await viewTrigger.click({ force: true })
    await expect(page.getByRole('listbox', { name: 'View' })).toHaveCount(0)
    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(viewTrigger).toBeEnabled()

    // Compact sm quiet variant renders smaller height than default, transparent border and transparent fill.
    const quiet = stage.getByRole('combobox', { name: 'Quiet compact view', exact: true })
    const defaultBox = (await viewTrigger.boundingBox())!
    const quietBox = (await quiet.boundingBox())!
    expect(quietBox.height).toBeLessThan(defaultBox.height)
    await expect(quiet).toHaveAttribute('data-variant', 'quiet')
    await expect(quiet).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(quiet).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    // Soft variant keeps transparent border with subtle non-transparent fill.
    const soft = stage.getByRole('combobox', { name: 'Soft view', exact: true })
    await expect(soft).toHaveAttribute('data-variant', 'soft')
    await expect(soft).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    expect(await soft.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    // A press is one step over the hover on every surface.
    for (const field of [soft, quiet]) {
      const looks = await pointerLooks(field)
      expect(looks.hover.fill).not.toBe(looks.rest.fill)
      expect(looks.press.fill).not.toBe(looks.hover.fill)
    }

    // Portal escapes overflow:hidden host without clipping.
    const clippedTrigger = stage.getByRole('combobox', { name: 'Clipped host view', exact: true })
    await clippedTrigger.click()
    const clippedList = page.getByRole('listbox', { name: 'Clipped host view' })
    await expect(clippedList).toBeVisible()
    const inHost = await stage
      .getByTestId('overflow-box')
      .evaluate((host, list) => host.contains(list), await clippedList.elementHandle())
    expect(inHost).toBe(false)
    await expect(clippedList).toBeInViewport({ ratio: 1 })
    await clippedList.getByRole('option', { name: 'Shared' }).click()
    await expect(clippedList).toBeHidden()
    await expect(clippedTrigger).toContainText('Shared')
    await expect(telemetry).toContainText('clipped:shared')
  })

  await test.step('container resizes truncate long label cleanly, keep popup in viewport and survive responsive sweep in light, dark and RTL', async () => {
    for (const width of [640, 340, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      if (width === 240) {
        const valueEl = viewTrigger.locator('[data-slot="select-value"]')
        expect(await valueEl.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
      }

      await viewTrigger.click()
      const list = page.getByRole('listbox', { name: 'View' })
      await expect(list).toBeVisible()
      // Visible is not placed: the list takes the trigger's width a frame later.
      await expect.poll(async () => (await list.boundingBox())!.width - (await viewTrigger.boundingBox())!.width).toBeGreaterThanOrEqual(-1)
      await expect(list).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(list).toBeHidden()
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 340, 240],
      preserveState: async () => {
        await expect(viewTrigger).toContainText(LONG_VIEW_LABEL)
        await expect(telemetry).toContainText('view:quarterly')
        await expect(telemetry).toContainText('folder:reports')
        await expect(telemetry).toContainText('direction:kinetic')
      },
    })
  })

  assertNoErrors()
})

test('Select choices arrive in sequence in Rich and stay still in Calm, with motion off and under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'select', { motion: 'premium' })
  const viewTrigger = stage.getByRole('combobox', { name: 'View', exact: true })
  const listbox = page.getByRole('listbox', { name: 'View' })
  const numbered = listbox.locator('[role="option"][style*="--i"]')

  await test.step('Rich: the four choices fade in 16 ms apart over 140 ms, in reading order, and the mark goes', async () => {
    await watchArrivals(page)
    await viewTrigger.click()
    await expect(listbox).toBeVisible()
    await expect.poll(async () => (await readArrivals(page)).length).toBe(4)
    expect(await readArrivals(page)).toEqual([
      { text: 'Drafts', delay: 0, duration: 140 },
      { text: 'Shared', delay: 16, duration: 140 },
      { text: 'Archived vault (read-only)', delay: 32, duration: 140 },
      { text: LONG_VIEW_LABEL, delay: 48, duration: 140 },
    ])
    // Keys act at once: the highlight does not wait for the choices to finish arriving.
    await page.keyboard.press('ArrowDown')
    await expect(listbox.getByRole('option', { name: 'Shared' })).toHaveAttribute('data-highlighted', '')
    await expect(listbox).not.toHaveAttribute('data-items-arriving')
    await expect(numbered).toHaveCount(0)
    await expect(listbox.getByRole('option', { name: 'Shared' })).toHaveCSS('opacity', '1')
    // Closing takes the choices with the surface: none of them starts a movement of its own.
    await watchArrivals(page)
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
    expect(await readArrivals(page)).toEqual([])
  })

  await test.step('Calm: the surface still opens with motion, the choices are there at once', async () => {
    await setBenchState(page, { motion: 'calm' })
    await watchArrivals(page)
    await viewTrigger.click()
    await expect(listbox).toBeVisible()
    await expect(listbox).toHaveAttribute('data-surface-motion', 'popup')
    await expect(listbox.getByRole('option', { name: LONG_VIEW_LABEL })).toHaveCSS('opacity', '1')
    await waitFrames(page, 4)
    expect(await readArrivals(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
  })

  await test.step('motion off and system reduced motion: nothing is marked or numbered', async () => {
    await setBenchState(page, { motion: 'off' })
    await viewTrigger.click()
    await expect(listbox).toBeVisible()
    await expect(listbox).not.toHaveAttribute('data-items-arriving')
    await expect(numbered).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()

    await setBenchState(page, { motion: 'premium' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
    await watchArrivals(page)
    await viewTrigger.click()
    await expect(listbox).toBeVisible()
    await expect(listbox).not.toHaveAttribute('data-items-arriving')
    await expect(numbered).toHaveCount(0)
    await expect(listbox.getByRole('option', { name: 'Drafts' })).toHaveCSS('opacity', '1')
    expect(await readArrivals(page)).toEqual([])
    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
  })

  assertNoErrors()
})

test.describe('Select on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('bottom sheet tap selection, card preview sheet, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'select')
    const telemetry = stage.getByTestId('select-telemetry')
    const viewTrigger = stage.getByRole('combobox', { name: 'View', exact: true })

    await viewTrigger.tap()
    const listbox = page.getByRole('listbox', { name: 'View' })
    await expect(listbox).toBeVisible()

    const positioner = page.locator('[data-slot="select-positioner"]').filter({ has: listbox })
    await expect(positioner).toHaveCSS('position', 'fixed')
    const sheetBox = (await listbox.boundingBox())!
    expect(sheetBox.x).toBeGreaterThanOrEqual(0)
    expect(sheetBox.width).toBeGreaterThanOrEqual(380)
    expect(sheetBox.x + sheetBox.width).toBeLessThanOrEqual(391)
    expect(sheetBox.y + sheetBox.height).toBeGreaterThanOrEqual(835)
    expect(sheetBox.y + sheetBox.height).toBeLessThanOrEqual(845)
    await expectNoHorizontalOverflow(stage)
    await expectNoHorizontalOverflow(listbox)

    await listbox.getByRole('option', { name: LONG_VIEW_LABEL }).tap()
    await expect(listbox).toBeHidden()
    await expect(viewTrigger).toContainText(LONG_VIEW_LABEL)
    await expect(telemetry).toContainText('view:quarterly')

    // Card preview Select also opens cleanly as a bottom sheet without overflow and commits via tap.
    const directionTrigger = stage.getByRole('combobox', { name: 'Direction', exact: true })
    await directionTrigger.tap()
    const cardSheet = page.getByRole('listbox', { name: 'Direction' })
    await expect(cardSheet).toBeVisible()
    await expect(cardSheet).toHaveAttribute('data-layout', 'cards')
    await expectNoHorizontalOverflow(cardSheet)
    await cardSheet.getByRole('option', { name: /Kinetic/ }).tap()
    await expect(cardSheet).toBeHidden()
    await expect(directionTrigger).toContainText('Kinetic')
    await expect(telemetry).toContainText('direction:kinetic')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })

  test('a phone picker that becomes a sheet brings its choices with it in Rich', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const { stage, assertNoErrors } = await openBench(page, 'select', { motion: 'premium' })
    const listbox = page.getByRole('listbox', { name: 'View' })

    await watchArrivals(page)
    await stage.getByRole('combobox', { name: 'View', exact: true }).tap()
    await expect(listbox).toBeVisible()
    await expect(listbox).toHaveAttribute('data-surface-motion', 'popup')
    await expect(listbox.getByRole('option', { name: LONG_VIEW_LABEL })).toHaveCSS('opacity', '1')
    await waitFrames(page, 4)
    expect(await readArrivals(page)).toEqual([])
    await listbox.getByRole('option', { name: 'Shared' }).tap()
    await expect(listbox).toBeHidden()

    assertNoErrors()
  })
})
