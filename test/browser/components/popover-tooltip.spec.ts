// Per-component Playwright E2E suite for `Popover*`, `Tooltip`, and scoped portal theme sync
// (migrating deep 22-level portal theme sync and tinted `TitleBar` override tests from jsdom to real Chromium).
import { expect, test } from 'playwright/test'
import { NUMERIC_STRETCH_VARIABLE } from '../../../src/themes'
import {
  escapeLayer,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('Popover, Tooltip and scoped portal theme sync behavior, collision, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'popover-tooltip')
  const telemetry = stage.getByTestId('popover-tooltip-telemetry')

  await test.step('Popover opens/closes on trigger click, exposes header/title/description ARIA, focuses input, updates state, and restores focus on Escape and outside click', async () => {
    const trigger = stage.getByRole('button', { name: 'Filter settings', exact: true })
    const popover = page.getByRole('dialog', { name: 'Filter settings' })

    await expect(trigger).toHaveAttribute('data-state', 'closed')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    const resting = await trigger.evaluate((el) => getComputedStyle(el).backgroundColor)
    await trigger.click()
    await expect(popover).toBeVisible()
    await expect(trigger).toHaveAttribute('data-state', 'open')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    // Open, the trigger keeps the fill of the pointer once the pointer has left it.
    await page.mouse.move(0, 0)
    await waitFrames(page, 2)
    expect(await trigger.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(resting)

    // PopoverHeader / PopoverTitle / PopoverDescription wire aria-labelledby and aria-describedby.
    const title = popover.locator('[data-slot="popover-title"]')
    const description = popover.locator('[data-slot="popover-description"]')
    await expect(title).toHaveText('Filter settings')
    await expect(description).toHaveText('Narrow workspace entries by keyword or tag.')
    await expect(popover).toHaveAttribute('aria-labelledby', (await title.getAttribute('id'))!)
    await expect(popover).toHaveAttribute('aria-describedby', (await description.getAttribute('id'))!)

    // Interactive Input inside PopoverContent receives keyboard focus and Button submits updated state.
    const queryInput = popover.getByRole('textbox', { name: 'Filter query' })
    await expect(queryInput).toBeFocused()
    await queryInput.fill('invoices')
    await popover.getByRole('button', { name: 'Apply filter' }).click()
    await expect(popover).toBeHidden()
    await expect(trigger).toHaveAttribute('data-state', 'closed')
    await expect(telemetry).toContainText('query:invoices')

    // Clicking trigger toggles open and clicking trigger again closes it cleanly.
    await trigger.click()
    await expect(popover).toBeVisible()
    await trigger.click()
    await expect(popover).toBeHidden()

    // Escape dismisses popover and restores focus to trigger.
    await trigger.click()
    await expect(popover).toBeVisible()
    await expect(queryInput).toBeFocused()
    await escapeLayer(page, popover)
    await expect(popover).toBeHidden()
    await expect(trigger).toBeFocused()

    // Outside click on non-focusable heading dismisses popover and restores focus to trigger.
    await trigger.click()
    await expect(popover).toBeVisible()
    await stage.getByRole('heading', { level: 1, name: 'Popover and tooltip bench' }).click()
    await expect(popover).toBeHidden()
    await expect(trigger).toBeFocused()

    // `PopoverTrigger hint` coordinates a Tooltip and Popover on the same shared trigger id without breaking click open.
    const infoBtn = stage.getByRole('button', { name: 'Quick info', exact: true })
    await infoBtn.click()
    const infoPopover = page.getByRole('dialog', { name: 'Quick info' })
    await expect(infoPopover).toBeVisible()
    await escapeLayer(page, infoPopover)
    await expect(infoPopover).toBeHidden()
    await expect(infoBtn).toBeFocused()
  })

  await test.step('Popover width variants scale monotonically on desktop and clamp inside narrow viewports, and edge collision flips/shifts inside viewport', async () => {
    const sizedTrigger = stage.getByRole('button', { name: 'Open sized popover', exact: true })
    const sizedPopover = page.getByRole('dialog', { name: 'Sized popover' })
    const measured: Record<string, number> = {}

    for (const [label, key] of [
      ['Default width', 'default'],
      ['Small width', 'sm'],
      ['Medium width', 'md'],
      ['Large width', 'lg'],
      ['Extra-large width', 'xl'],
    ] as const) {
      await stage.getByRole('button', { name: label, exact: true }).click()
      await sizedTrigger.click()
      await expect(sizedPopover).toBeVisible()
      measured[key] = (await sizedPopover.boundingBox())!.width
      await escapeLayer(page, sizedPopover)
      await expect(sizedPopover).toBeHidden()
    }

    expect(measured['sm']).toBeGreaterThan(measured['default']!)
    expect(measured['md']).toBeGreaterThan(measured['sm']!)
    expect(measured['lg']).toBeGreaterThan(measured['md']!)
    expect(measured['xl']).toBeGreaterThan(measured['lg']!)

    // Edge popover stays inside trailing right edge and flips above near bottom viewport edge.
    const edgeTrigger = stage.getByRole('button', { name: 'Edge popover', exact: true })
    const edgePopover = page.getByRole('dialog', { name: 'Edge collision' })

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })

    await edgeTrigger.click()
    await expect(edgePopover).toBeVisible()
    await expect(edgePopover).toHaveAttribute('data-surface-motion', 'popup')
    await expect(edgePopover).toHaveAttribute('data-anchor-side', 'bottom')
    await expect(edgePopover).toHaveAttribute('data-side', 'bottom')
    const rightEdgeBox = (await edgePopover.boundingBox())!
    expect(rightEdgeBox.x).toBeGreaterThanOrEqual(0)
    expect(rightEdgeBox.x + rightEdgeBox.width).toBeLessThanOrEqual(1440 + 1)
    await expect(edgePopover).toBeInViewport({ ratio: 1 })
    await escapeLayer(page, edgePopover)
    await expect(edgePopover).toBeHidden()

    const edgeTriggerBox = (await edgeTrigger.boundingBox())!
    const tightHeight = Math.max(300, Math.round(edgeTriggerBox.y + edgeTriggerBox.height + 24))
    await page.setViewportSize({ width: 1440, height: tightHeight })
    await waitFrames(page, 2)

    const lowTriggerBox = (await edgeTrigger.boundingBox())!
    await edgeTrigger.click()
    await expect(edgePopover).toBeVisible()
    await expect(edgePopover).toHaveAttribute('data-side', 'top')
    await expect(edgePopover).toHaveAttribute('data-placement', /^top/)
    const flippedBox = (await edgePopover.boundingBox())!
    expect(flippedBox.y).toBeGreaterThanOrEqual(0)
    expect(flippedBox.y + flippedBox.height).toBeLessThanOrEqual(lowTriggerBox.y + 2)
    await expect(edgePopover).toBeInViewport({ ratio: 1 })
    await escapeLayer(page, edgePopover)
    await expect(edgePopover).toBeHidden()

    await page.setViewportSize({ width: 1440, height: 900 })
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
  })

  await test.step('Tooltip opens after TOOLTIP_DELAY_MS on hover, opens immediately on keyboard Tab focus, exposes role="tooltip" and dismisses on Escape', async () => {
    const focusBefore = stage.getByRole('button', { name: 'Focus before tooltip', exact: true })
    const archiveBtn = stage.getByRole('button', { name: 'Archive thread', exact: true })
    const tooltip = page.locator('[data-slot="tooltip-content"]')

    // Park pointer away first so warm-handoff close delay is clear.
    await page.mouse.move(0, 0)
    await expect(tooltip).toHaveCount(0)

    // Hover waits `TOOLTIP_DELAY_MS` (450 ms) before opening.
    await archiveBtn.hover()
    await page.waitForTimeout(100)
    await expect(tooltip).toHaveCount(0)
    await expect(tooltip).toBeVisible({ timeout: 1500 })

    // Sigrid's Tooltip sets `role="tooltip"` and `aria-hidden="true"` while stripping redundant `aria-describedby`
    // from the trigger so screen readers announce an icon-only button's `aria-label` once.
    await expect(tooltip).toHaveAttribute('role', 'tooltip')
    await expect(tooltip).toHaveAttribute('aria-hidden', 'true')
    await expect(tooltip).toHaveAttribute('data-state', 'open')
    await expect(tooltip).toHaveAttribute('id', /.+/)
    await expect(tooltip).toContainText('Archive thread')
    await expect(tooltip.locator('[data-slot="tooltip-shortcut"]')).toHaveText('E')
    await expect(archiveBtn).toHaveAttribute('aria-label', 'Archive thread')
    expect(await archiveBtn.getAttribute('aria-describedby')).toBeNull()

    // Moving pointer away closes the tooltip after close delay.
    await page.mouse.move(0, 0)
    await expect(tooltip).toBeHidden({ timeout: 1500 })

    // Keyboard Tab focus opens the tooltip immediately without waiting for hover delay, and Escape dismisses it cleanly.
    await focusBefore.focus()
    await expect(focusBefore).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(archiveBtn).toBeFocused()
    await expect(tooltip).toBeVisible({ timeout: 300 })
    await expect(tooltip).toHaveAttribute('role', 'tooltip')
    await expect(tooltip).toContainText('Archive thread')

    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await expect(archiveBtn).toBeFocused()

    // A pointer parked in the window's corner, where the hint lies until it has its place, does not close it.
    await page.mouse.move(5, 5)
    await focusBefore.focus()
    await page.keyboard.press('Tab')
    await expect(tooltip).toContainText('Archive thread')
    await page.waitForTimeout(600)
    await expect(tooltip).toBeVisible()
    // Placed, the hint takes the pointer: crossing from the button onto it keeps it open.
    await archiveBtn.hover()
    await tooltip.hover()
    await page.waitForTimeout(600)
    await expect(tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await page.mouse.move(0, 0)

    // Tab from an open hint to the next icon button hands the hint over: the next one opens, the first one closes.
    await focusBefore.focus()
    await page.keyboard.press('Tab')
    await expect(tooltip).toContainText('Archive thread')
    await page.keyboard.press('Tab')
    await expect(stage.getByRole('button', { name: 'Share document', exact: true })).toBeFocused()
    await expect(tooltip.filter({ hasText: 'Share document' })).toBeVisible()
    await expect(tooltip).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()

    // Focus that lands on a hinted button without opening its hint (a script after a pointer move) still closes the
    // first hint.
    await page.keyboard.press('Shift+Tab')
    await expect(tooltip).toContainText('Archive thread')
    await page.mouse.move(4, 4)
    const shareBtn = stage.getByRole('button', { name: 'Share document', exact: true })
    await shareBtn.evaluate((el: HTMLElement) => el.focus())
    await expect(shareBtn).toBeFocused()
    await expect(tooltip).toBeHidden()

    // The hint of a button lies over the one below it. A pointer that goes down is after that one: the hint gives way,
    // and the press is the button's.
    const lower = stage.getByRole('button', { name: 'Copy the number', exact: true })
    const upperHint = tooltip.filter({ hasText: 'Copy the address' })
    await stage.getByRole('button', { name: 'Copy the address', exact: true }).hover()
    await expect(upperHint).toBeVisible()
    const covered = (await lower.boundingBox())!
    const goal = { x: covered.x + covered.width / 2, y: covered.y + covered.height / 2 }
    // The hint is visible one step before it has its place.
    await expect.poll(async () => {
      const over = await upperHint.boundingBox()
      return over !== null && over.y < goal.y && over.y + over.height > goal.y
    }).toBe(true)
    const before = Number(/actions:(\d+)/.exec(await telemetry.innerText())![1])
    await page.mouse.move(goal.x, goal.y, { steps: 8 })
    await expect(upperHint).toHaveCount(0)
    await page.mouse.click(goal.x, goal.y)
    await expect(telemetry).toContainText(`actions:${before + 1}`)
    await page.mouse.move(0, 0)
    await expect(tooltip).toHaveCount(0)
  })

  await test.step('deeply nested (22 levels) portaled overlays sync scoped dark theme, numeric font stretch, icon stroke and RTL direction', async () => {
    const toggleDeep = stage.getByRole('button', { name: 'Toggle deep scoped probe', exact: true })
    await toggleDeep.click()

    const scopedRegion = stage.getByRole('region', { name: 'Scoped theme' })
    await expect(scopedRegion).toBeVisible()
    const scopedPaper = await scopedRegion.evaluate((el) => el.style.getPropertyValue('--color-paper').trim())
    expect(scopedPaper).not.toBe('')

    // Verify 22-level deep DialogRoot portal sync.
    await scopedRegion.getByRole('button', { name: 'Open deep dialog' }).click()
    const deepDialog = page.getByRole('dialog', { name: 'Deep', exact: true })
    await expect(deepDialog).toBeVisible()

    const dialogSync = await deepDialog.evaluate((dialogEl, stretchVar) => {
      const portal = dialogEl.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
      if (!portal) return null
      return {
        theme: portal.getAttribute('data-theme'),
        scheme: portal.getAttribute('data-scheme'),
        fontNumeric: portal.getAttribute('data-font-numeric'),
        dir: portal.dir,
        paper: portal.style.getPropertyValue('--color-paper').trim(),
        iconStroke: portal.style.getPropertyValue('--font-icon-stroke').trim(),
        numericStretch: portal.style.getPropertyValue(stretchVar).trim(),
      }
    }, NUMERIC_STRETCH_VARIABLE)

    expect(dialogSync).toEqual({
      theme: 'base',
      scheme: 'dark',
      fontNumeric: 'archivo',
      dir: 'rtl',
      paper: scopedPaper,
      iconStroke: '1.75',
      numericStretch: '108%',
    })

    await escapeLayer(page, deepDialog)
    await expect(deepDialog).toBeHidden()

    // Verify 22-level deep Popover portal sync matches identically.
    await scopedRegion.getByRole('button', { name: 'Open deep popover' }).click()
    const deepPopover = page.getByRole('dialog', { name: 'Deep popover' })
    await expect(deepPopover).toBeVisible()

    const popoverSync = await deepPopover.evaluate((popoverEl, stretchVar) => {
      const portal = popoverEl.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
      if (!portal) return null
      return {
        theme: portal.getAttribute('data-theme'),
        scheme: portal.getAttribute('data-scheme'),
        fontNumeric: portal.getAttribute('data-font-numeric'),
        dir: portal.dir,
        paper: portal.style.getPropertyValue('--color-paper').trim(),
        iconStroke: portal.style.getPropertyValue('--font-icon-stroke').trim(),
        numericStretch: portal.style.getPropertyValue(stretchVar).trim(),
      }
    }, NUMERIC_STRETCH_VARIABLE)

    expect(popoverSync).toEqual({
      theme: 'base',
      scheme: 'dark',
      fontNumeric: 'archivo',
      dir: 'rtl',
      paper: scopedPaper,
      iconStroke: '1.75',
      numericStretch: '108%',
    })

    await escapeLayer(page, deepPopover)
    await expect(deepPopover).toBeHidden()

    // Unmount probe before audit checks.
    await toggleDeep.click()
    await expect(scopedRegion).toHaveCount(0)
  })

  await test.step('portaled Dialog opened from inside a tinted TitleBar inherits the enclosing light theme scope rather than darker bar overrides', async () => {
    const toggleTinted = stage.getByRole('button', { name: 'Toggle tinted TitleBar probe', exact: true })
    await toggleTinted.click()

    const lightScope = stage.getByTestId('light-theme-scope')
    await expect(lightScope).toBeVisible()
    const lightPaper = await lightScope.evaluate((el) => el.style.getPropertyValue('--color-paper').trim())
    expect(lightPaper).not.toBe('')
    expect(lightPaper).not.toBe('#14191f')

    // Under light root, portal computed tokens match lightScope rather than the tinted TitleBar's `#14191f`.
    await lightScope.getByRole('button', { name: 'Settings' }).click()
    const settingsDialog = page.getByRole('dialog', { name: 'App Settings' })
    await expect(settingsDialog).toBeVisible()

    const lightModeSync = await settingsDialog.evaluate((dialogEl) => {
      const portal = dialogEl.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
      if (!portal) return null
      const computed = getComputedStyle(portal)
      return {
        computedPaper: computed.getPropertyValue('--color-paper').trim(),
        computedOverlay: computed.getPropertyValue('--color-overlay').trim(),
        inlinePaper: portal.style.getPropertyValue('--color-paper').trim(),
        inlineOverlay: portal.style.getPropertyValue('--color-overlay').trim(),
      }
    })
    expect(lightModeSync).not.toBeNull()
    expect(lightModeSync!.computedPaper).toBe(lightPaper)
    expect(lightModeSync!.computedOverlay).not.toBe('#14191f')
    expect(lightModeSync!.inlinePaper).not.toBe('#14191f')
    expect(lightModeSync!.inlineOverlay).not.toBe('#14191f')

    await escapeLayer(page, settingsDialog)
    await expect(settingsDialog).toBeHidden()

    // Under dark root, `syncTheme` explicitly writes lightScope's `--color-paper` onto `portal.style` and still skips `#14191f`.
    await setBenchState(page, { scheme: 'dark' })
    await lightScope.getByRole('button', { name: 'Settings' }).click()
    await expect(settingsDialog).toBeVisible()

    const darkRootSync = await settingsDialog.evaluate((dialogEl) => {
      const portal = dialogEl.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
      if (!portal) return null
      const computed = getComputedStyle(portal)
      return {
        scheme: portal.getAttribute('data-scheme'),
        inlinePaper: portal.style.getPropertyValue('--color-paper').trim(),
        inlineOverlay: portal.style.getPropertyValue('--color-overlay').trim(),
        computedPaper: computed.getPropertyValue('--color-paper').trim(),
        computedOverlay: computed.getPropertyValue('--color-overlay').trim(),
      }
    })
    expect(darkRootSync).not.toBeNull()
    expect(darkRootSync!.scheme).toBe('light')
    expect(darkRootSync!.inlinePaper).toBe(lightPaper)
    expect(darkRootSync!.inlineOverlay).not.toBe('#14191f')
    expect(darkRootSync!.computedPaper).toBe(lightPaper)
    expect(darkRootSync!.computedOverlay).not.toBe('#14191f')

    await escapeLayer(page, settingsDialog)
    await expect(settingsDialog).toBeHidden()
    await setBenchState(page, { scheme: 'light' })

    // Unmount probe before audit checks.
    await toggleTinted.click()
    await expect(lightScope).toHaveCount(0)
  })

  await test.step('resizing across [720, 360, 240], RTL direction and responsive sweep pass light, dark and RTL audits', async () => {
    const sizedTrigger = stage.getByRole('button', { name: 'Open sized popover', exact: true })
    const sizedPopover = page.getByRole('dialog', { name: 'Sized popover' })

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await sizedTrigger.click()
      await expect(sizedPopover).toBeVisible()
      await expect(sizedPopover).toBeInViewport()
      await escapeLayer(page, sizedPopover)
      await expect(sizedPopover).toBeHidden()
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('query:invoices')
      },
    })
  })

  assertNoErrors()
})

test.describe('Popover and Tooltip on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap popover interaction, xl width clamping, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'popover-tooltip')
    const telemetry = stage.getByTestId('popover-tooltip-telemetry')

    // Tap interactive popover, edit input and submit.
    await stage.getByRole('button', { name: 'Filter settings', exact: true }).tap()
    const popover = page.getByRole('dialog', { name: 'Filter settings' })
    await expect(popover).toBeVisible()
    await expect(popover).toBeInViewport({ ratio: 1 })
    await expectNoHorizontalOverflow(popover)

    const input = popover.getByRole('textbox', { name: 'Filter query' })
    await input.fill('mobile-tag')
    await popover.getByRole('button', { name: 'Apply filter' }).tap()
    await expect(popover).toBeHidden()
    await expect(telemetry).toContainText('query:mobile-tag')

    // Extra-large popover clamps cleanly within 390px viewport with zero horizontal overflow.
    await stage.getByRole('button', { name: 'Extra-large width', exact: true }).tap()
    await stage.getByRole('button', { name: 'Open sized popover', exact: true }).tap()
    const sizedPopover = page.getByRole('dialog', { name: 'Sized popover' })
    await expect(sizedPopover).toBeVisible()
    // The popover is visible one step before its position gives it the width that is free.
    await expect.poll(async () => {
      const box = (await sizedPopover.boundingBox())!
      return box.x >= 0 && box.x + box.width <= 391
    }).toBe(true)
    await expectNoHorizontalOverflow(stage)
    await expectNoHorizontalOverflow(sizedPopover)
    await escapeLayer(page, sizedPopover)
    await expect(sizedPopover).toBeHidden()

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
