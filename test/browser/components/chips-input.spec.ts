// Per-component Playwright E2E suite for `ChipsInput` (suggestions with/without `openOnClick`, filtering,
// custom Enter/comma/blur creation, deduplication, remove button & Backspace deletion, recipients display/invalid)
// and `ChipStrip` (selection, disabled guard, keyboard navigation, wrapping & horizontal scrolling).
import { expect, test } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectSamplesKeepColor,
  expectThreeLooks,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('ChipsInput and ChipStrip behavior, keyboard, wrapping, scrolling and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'chips-input')
  const telemetry = stage.getByTestId('chips-telemetry')
  const suggestionsSection = stage.getByTestId('suggestions-section')
  const plainSection = stage.getByTestId('plain-chips-section')
  const chipStripSection = stage.getByTestId('chip-strip-section')

  await test.step('ChipsInput with openOnClick opens suggestions excluding already chosen chips and adds selected option', async () => {
    const openClickInput = suggestionsSection.getByRole('combobox', { name: 'Open on click', exact: true })
    await openClickInput.click()

    const listbox = page.locator('[data-slot="chips-suggestions"]')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['home', 'errands'])

    await listbox.getByRole('option', { name: 'home', exact: true }).click()
    await expect(listbox).toBeHidden()
    await expect(openClickInput).toHaveValue('')
    await expect(telemetry).toContainText('openClick:work home |')

    // Reopening now excludes both `work` and `home`.
    await openClickInput.click()
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['errands'])

    await page.keyboard.press('Escape')
    await expect(listbox).toBeHidden()
  })

  await test.step('ChipsInput without openOnClick waits for typing, filters suggestions, commits choice and allows custom chips', async () => {
    const typedInput = suggestionsSection.getByRole('combobox', { name: 'Typed labels', exact: true })
    await typedInput.click()
    await page.waitForTimeout(60)
    await waitFrames(page, 2)
    await expect(page.getByRole('option')).toHaveCount(0)

    // Typing filters suggestions excluding already chosen `work`.
    await typedInput.pressSequentially('er')
    const listbox = page.locator('[data-slot="chips-suggestions"]')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['errands'])

    await listbox.getByRole('option', { name: 'errands', exact: true }).click()
    await expect(listbox).toBeHidden()
    await expect(typedInput).toHaveValue('')
    await expect(telemetry).toContainText('typed:work errands |')

    // Keyboard ArrowDown + Enter picks the filtered suggestion and clears query.
    await typedInput.pressSequentially('hom')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['home'])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(typedInput).toHaveValue('')
    await expect(telemetry).toContainText('typed:work errands home |')

    // Custom chip via Enter works when no suggestions match (`allowCustomValue`).
    await typedInput.pressSequentially('custom')
    await page.keyboard.press('Enter')
    await expect(typedInput).toHaveValue('')
    await expect(telemetry).toContainText('typed:work errands home custom |')

    // With no suggestion left to show the list is not said to be open, and the arrows walk the chips.
    await expect(typedInput).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('ArrowLeft')
    await expect(suggestionsSection.locator('[data-slot="chip"][data-highlighted]')).toHaveText('custom')
    await page.keyboard.press('Delete')
    await expect(telemetry).toContainText('typed:work errands home |')

    // The first letters of the next label, typed before the frame after Enter, are kept.
    await expect(typedInput).toHaveValue('')
    // `page.keyboard` waits for a frame after each key here: these keys come from the page, with the frames held back.
    await typedInput.evaluate(async (box) => {
      const frame = window.requestAnimationFrame
      const held: FrameRequestCallback[] = []
      window.requestAnimationFrame = (callback) => held.push(callback)
      const nextKey = () => new Promise((resolve) => setTimeout(resolve))
      document.execCommand('insertText', false, 'one')
      await nextKey()
      box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await nextKey()
      document.execCommand('insertText', false, 'two')
      await nextKey()
      window.requestAnimationFrame = frame
      for (const callback of held) frame(callback)
    })
    await waitFrames(page, 2)
    await expect(typedInput).toHaveValue('two')
    await page.keyboard.press('Enter')
    await expect(typedInput).toHaveValue('')
    await expect(telemetry).toContainText('typed:work errands home one two |')

    // Enter with a suggestion shown and not reached adds what was typed, and the list closes.
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await expect(telemetry).toContainText('typed:work errands |')
    await typedInput.pressSequentially('hom')
    await expect(listbox).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(listbox).toBeHidden()
    await expect(telemetry).toContainText('typed:work errands hom |')
    await page.keyboard.press('Backspace')
    await expect(telemetry).toContainText('typed:work errands |')
  })

  await test.step('ChipsInput creates chips via Enter, comma and blur, deduplicates case-insensitively and removes via Backspace, button and ArrowLeft+Delete', async () => {
    const plainField = plainSection.locator('[data-slot="field"]').first()
    const plainInput = plainField.getByRole('textbox', { name: 'Project tags', exact: true })
    await expect(plainField.locator('[data-slot="chip"]')).toHaveCount(2)
    await expect(plainField.locator('[data-slot="chip-dot"]')).toHaveCount(2)

    // Enter adds custom chip.
    await plainInput.click()
    await plainInput.pressSequentially('sprint')
    await page.keyboard.press('Enter')
    await expect(plainInput).toHaveValue('')
    await expect(telemetry).toContainText('plain:design mobile sprint |')

    // A chip is no taller than its field allows: with one row of them the control keeps its height, Margin's 26px too.
    await setBenchState(page, { theme: 'margin' })
    const [tall, control] = await plainField.locator('[data-slot="chips-control"]').evaluate((el) => [el.getBoundingClientRect().height, parseFloat(getComputedStyle(el).minHeight)])
    expect(tall).toBe(control)
    await setBenchState(page, { theme: 'base' })

    // Comma separator commits chip immediately and clears input.
    await plainInput.pressSequentially('release,')
    await expect(plainInput).toHaveValue('')
    await expect(telemetry).toContainText('plain:design mobile sprint release |')

    // Case-insensitive deduplication ignores `DESIGN` (Enter) and `Mobile,` (comma).
    await plainInput.pressSequentially('DESIGN')
    await page.keyboard.press('Enter')
    await expect(plainField.locator('[data-slot="chip"]')).toHaveCount(4)
    await expect(telemetry).toContainText('plain:design mobile sprint release |')

    await plainInput.fill('')
    await plainInput.pressSequentially('Mobile,')
    await expect(plainInput).toHaveValue('')
    await expect(plainField.locator('[data-slot="chip"]')).toHaveCount(4)

    // Blur commits pending text as a chip.
    await plainInput.pressSequentially('notes')
    await plainInput.blur()
    await expect(plainInput).toHaveValue('')
    await expect(telemetry).toContainText('plain:design mobile sprint release notes |')

    // Backspace on empty input removes the last chip immediately.
    await plainInput.focus()
    await expect(plainInput).toHaveValue('')
    await page.keyboard.press('Backspace')
    await expect(telemetry).toContainText('plain:design mobile sprint release |')

    // Chip remove button removes the targeted chip.
    await plainField.getByRole('button', { name: 'Remove label mobile', exact: true }).click()
    await expect(telemetry).toContainText('plain:design sprint release |')

    // ArrowLeft highlights the last chip; Delete removes it.
    await plainInput.focus()
    await page.keyboard.press('ArrowLeft')
    const lastChip = plainField.locator('[data-slot="chip"]').last()
    await expect(lastChip).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Delete')
    await expect(telemetry).toContainText('plain:design sprint |')
  })

  await test.step('the dot of a label keeps its colour in the high contrast colours of the system', async () => {
    await expectSamplesKeepColor(stage.locator('[data-slot="chip-dot"]'))
  })

  await test.step('recipients ChipsInput maps display names, hides dots, splits custom separators and reports invalid chips to FormField', async () => {
    const recipientsField = plainSection.locator('[data-slot="field"]').nth(1)
    const recipientsInput = recipientsField.getByRole('combobox', { name: 'Recipients', exact: true })

    await expect(recipientsField.locator('[data-slot="chip-text"]')).toHaveText(['Ada Lovelace'])
    await expect(recipientsField.locator('[data-slot="chip-dot"]')).toHaveCount(0)
    await expect(recipientsField.getByRole('alert')).toHaveCount(0)

    // Suggestion shows display name plus muted raw address value.
    await recipientsInput.click()
    await recipientsInput.pressSequentially('alan')
    const listbox = page.locator('[data-slot="chips-suggestions"]')
    await expect(listbox).toBeVisible()
    await expect(listbox.locator('[data-slot="chips-suggestion-value"]')).toHaveText(['alan@example.com'])
    await listbox.getByRole('option', { name: /Alan Turing/ }).click()
    await expect(recipientsField.locator('[data-slot="chip-text"]')).toHaveText(['Ada Lovelace', 'Alan Turing'])

    // Semicolon separator commits an invalid address, marking chip `data-invalid` and surfacing `FormField` alert.
    await recipientsInput.pressSequentially('bad-addr;')
    await expect(recipientsInput).toHaveValue('')
    await expect(recipientsField.locator('[data-slot="chip"][data-invalid]')).toHaveCount(1)
    await expect(recipientsField.getByRole('alert')).toContainText('“bad-addr” is not valid.')

    // Removing the invalid chip with Backspace clears the FormField alert and restores help text.
    await recipientsInput.focus()
    await page.keyboard.press('Backspace')
    await expect(recipientsField.locator('[data-slot="chip"][data-invalid]')).toHaveCount(0)
    await expect(recipientsField.getByRole('alert')).toHaveCount(0)
    await expect(recipientsField.locator('[data-slot="field-help"]')).toContainText('Separate addresses')

    // Letters typed in the same instant as the separator belong to the next address and are all kept.
    await recipientsInput.focus()
    await recipientsInput.evaluate((box) => {
      for (const text of ['fast@example.com', ';', 'n', 'e', 'xt']) box.ownerDocument.execCommand('insertText', false, text)
    })
    await waitFrames(page, 2)
    await expect(recipientsInput).toHaveValue('next')
    await expect(recipientsField.locator('[data-slot="chip-text"]')).toHaveText(['Ada Lovelace', 'Alan Turing', 'fast@example.com'])
    await recipientsInput.fill('')
    await page.keyboard.press('Backspace')
    await expect(recipientsField.locator('[data-slot="chip"]')).toHaveCount(2)
  })

  await test.step('ChipStrip supports toggling, disabled guard, keyboard Tab/Space/Enter and narrow wrapping/scrolling at [720, 360, 240]', async () => {
    const wrapStrip = chipStripSection.getByRole('group', { name: 'Category filters' })
    const scrollStrip = chipStripSection.getByRole('group', { name: 'Quick views' })

    await expect(wrapStrip).toHaveAttribute('data-slot', 'chip-strip')
    await expect(wrapStrip).toHaveAttribute('data-surface', 'card')
    await expect(wrapStrip).toHaveAttribute('data-wrap', '')
    expect(await wrapStrip.getAttribute('data-scroll-x')).toBeNull()

    await expect(scrollStrip).toHaveAttribute('data-slot', 'chip-strip')
    await expect(scrollStrip).toHaveAttribute('data-surface', 'sheet')
    await expect(scrollStrip).toHaveAttribute('data-scroll-x', '')
    await expect(scrollStrip).toHaveAttribute('data-scroll-shade', 'x')

    const inboxChip = wrapStrip.getByRole('button', { name: 'Inbox', exact: true })
    const workChip = wrapStrip.getByRole('button', { name: 'Work', exact: true })
    const errandsChip = wrapStrip.getByRole('button', { name: 'Errands', exact: true })
    const archivedChip = wrapStrip.getByRole('button', { name: 'Archived', exact: true })
    const urgentChip = wrapStrip.getByRole('button', { name: 'Urgent', exact: true })

    await expect(workChip).toHaveAttribute('aria-pressed', 'true')
    await expect(inboxChip).toHaveAttribute('aria-pressed', 'false')
    await expect(inboxChip.locator('[data-slot="dot"]')).toHaveCount(1)

    const unpressedBg = await inboxChip.evaluate((el) => getComputedStyle(el).backgroundColor)
    await inboxChip.click()
    await expect(inboxChip).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('filters:work inbox |')
    const pressedBg = await inboxChip.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(pressedBg).not.toBe(unpressedBg)

    // A chip, chosen or not, has three looks in every chrome. The fill of one that is not chosen is opaque, so the step
    // is seen over its own surface and not over the page.
    for (const [theme, scheme] of [['base', 'light'], ['base', 'dark'], ['lume', 'light'], ['kinetic', 'dark'], ['margin', 'dark']] as const) {
      await setBenchState(page, { theme, scheme, motion: 'off' })
      for (const [name, chip] of [['chosen', workChip], ['on a card', errandsChip], ['on a sheet', scrollStrip.locator('[aria-pressed="false"]').first()]] as const) {
        const looks = await pointerLooks(chip)
        expectThreeLooks(looks, `${name} ${theme} ${scheme}`)
        expect(looks.hover.fill, `${name} ${theme} ${scheme}`).not.toMatch(/rgba|\/ /)
        expect(await contrastOf(page, looks.hover.fill, looks.rest.fill), `${name} ${theme} ${scheme}`).toBeGreaterThan(1.05)
      }
      // As tall as the control of its density; the tactile chrome keeps a height of its own.
      if (theme === 'margin') {
        const control = await stage.evaluate((el) => {
          const probe = el.appendChild(document.createElement('div'))
          probe.style.height = 'var(--control-md)'
          const height = probe.getBoundingClientRect().height
          probe.remove()
          return height
        })
        expect(control).toBeLessThan(36)
        expect((await workChip.boundingBox())!.height).toBeCloseTo(control, 0)
      }
    }
    await page.mouse.move(0, 0)
    await setBenchState(page, { theme: 'base', scheme: 'light' })

    // Disabled chip cannot be activated and is skipped by keyboard Tab.
    await expect(archivedChip).toBeDisabled()
    await archivedChip.click({ force: true })
    await expect(archivedChip).toHaveAttribute('aria-pressed', 'false')
    await errandsChip.focus()
    await page.keyboard.press('Tab')
    await expect(urgentChip).toBeFocused()

    // Space and Enter toggle the focused chip.
    await page.keyboard.press('Space')
    await expect(urgentChip).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Enter')
    await expect(urgentChip).toHaveAttribute('aria-pressed', 'false')

    // Expand scrollable ChipStrip and test wrapping vs horizontal scrolling across [720, 360, 240].
    const moreBtn = chipStripSection.getByRole('button', { name: 'More strip chips', exact: true })
    await moreBtn.click()
    await expect(scrollStrip.getByRole('button')).toHaveCount(8)

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)

      const overflow = await stage.evaluate((node) => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        own: node.scrollWidth - node.clientWidth,
      }))
      expect(overflow.doc).toBeLessThanOrEqual(1)
      expect(overflow.own).toBeLessThanOrEqual(1)

      // Wrapping strip keeps every chip inside stage bounds and wraps to multiple rows when narrow.
      const stageBox = (await stage.boundingBox())!
      const wrapChips = wrapStrip.getByRole('button')
      const firstWrapBox = (await wrapChips.first().boundingBox())!
      const lastWrapBox = (await wrapChips.last().boundingBox())!
      expect(lastWrapBox.x + lastWrapBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      if (width === 240) {
        expect(lastWrapBox.y).toBeGreaterThan(firstWrapBox.y)
      }

      // Scrollable strip scrolls horizontally inside its own container without overflowing stage.
      if (width <= 360) {
        const stripScroll = await scrollStrip.evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }))
        expect(stripScroll.scrollWidth).toBeGreaterThan(stripScroll.clientWidth)
      }
    }

    // At 240px, scroll to the far-end chip inside the horizontal strip and activate it cleanly.
    const closedChip = scrollStrip.getByRole('button', { name: 'Closed', exact: true })
    await closedChip.scrollIntoViewIfNeeded()
    expect(await scrollStrip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await closedChip.click()
    await expect(closedChip).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:closed')
    await expectCleanAudit(page)

    // Restore compact strip before full responsive sweep.
    await moreBtn.click()
    await setStageWidth(page, null)
  })

  await test.step('responsive sweep [720, 360, 240] preserves state and passes light, dark and RTL audit', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('openClick:work home |')
        await expect(telemetry).toContainText('plain:design sprint |')
        await expect(telemetry).toContainText('filters:work inbox |')
        await expect(telemetry).toContainText('view:closed')
      },
    })
  })

  assertNoErrors()
})

test.describe('ChipsInput and ChipStrip on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap suggestion pick, chip removal, 44px control height, scrollable ChipStrip and mobile audit pass', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'chips-input')
    const telemetry = stage.getByTestId('chips-telemetry')
    const suggestionsSection = stage.getByTestId('suggestions-section')
    const chipStripSection = stage.getByTestId('chip-strip-section')

    // Coarse-pointer ChipsInput container holds >= 44px height.
    const openClickInput = suggestionsSection.getByRole('combobox', { name: 'Open on click', exact: true })
    const chipsControl = openClickInput.locator('xpath=ancestor::*[@data-slot="chips-control"][1]')
    const controlBox = (await chipsControl.boundingBox())!
    expect(controlBox.height).toBeGreaterThanOrEqual(43.5)

    // Tap opens suggestions immediately and picks `home`.
    await openClickInput.tap()
    const listbox = page.locator('[data-slot="chips-suggestions"]')
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option')).toHaveText(['home', 'errands'])
    await listbox.getByRole('option', { name: 'home', exact: true }).tap()
    await expect(listbox).toBeHidden()
    await expect(telemetry).toContainText('openClick:work home |')

    // Tap chip remove button deletes `work`.
    await suggestionsSection.getByRole('button', { name: 'Remove label work', exact: true }).first().tap()
    await expect(telemetry).toContainText('openClick:home')

    // Tap ChipStrip item toggles selection.
    const wrapStrip = chipStripSection.getByRole('group', { name: 'Category filters' })
    const inboxChip = wrapStrip.getByRole('button', { name: 'Inbox', exact: true })
    await inboxChip.tap()
    await expect(inboxChip).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('filters:work inbox |')

    // Scrollable ChipStrip overflows internally without overflowing the 390px viewport and passes touch audit.
    const moreBtn = chipStripSection.getByRole('button', { name: 'More strip chips', exact: true })
    await moreBtn.tap()
    const scrollStrip = chipStripSection.getByRole('group', { name: 'Quick views' })
    const scrollInfo = await scrollStrip.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }))
    expect(scrollInfo.scrollWidth).toBeGreaterThan(scrollInfo.clientWidth)
    expect(scrollInfo.docOverflow).toBeLessThanOrEqual(1)
    const closedChip = scrollStrip.getByRole('button', { name: 'Closed', exact: true })
    await closedChip.scrollIntoViewIfNeeded()
    await closedChip.tap()
    await expect(closedChip).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:closed')
    await expectCleanAudit(page, { touch: true })

    await moreBtn.tap()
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
