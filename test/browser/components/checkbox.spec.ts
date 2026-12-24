// Per-component Playwright E2E suite for `Checkbox` (controlled/uncontrolled, indeterminate Select all + children,
// standalone label-less control, keyboard Space, disabled, invalid, custom color, Web Audio cue, resizing & mobile touch).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectThreeLooks,
  getAudioSpy,
  getInteractionEvents,
  installAudioSpy,
  openBench,
  pointerLooks,
  resetAudioSpy,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Resolves the hidden checkbox input alongside its clickable Ark `<label>`, control box, indicators and label text. */
function checkboxParts(container: Locator, name: string | RegExp) {
  const input = container.getByRole('checkbox', { name, exact: typeof name === 'string' })
  const root = input.locator('..')
  const control = root.locator('[data-slot="checkbox-control"]')
  const label = root.locator('[data-part="label"]')
  const indicators = root.locator('[data-slot="checkbox-indicator"]')
  return {
    input,
    root,
    control,
    label,
    checkIndicator: indicators.nth(0),
    indeterminateIndicator: indicators.nth(1),
  }
}

/**
 * Verifies 44px touch targets on coarse-pointer viewports across enabled `[data-slot="checkbox-control"]` boxes
 * (whose `pointer-coarse:after:-inset-3.5` expands the hit target around Ark's visually-hidden `<input type="checkbox">`)
 * and enabled buttons.
 */
async function expectCheckboxTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[data-slot="checkbox-control"]:not([data-disabled]), button:not(:disabled)',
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
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const root = el.closest('[data-slot="checkbox"], [data-slot="checkbox-label"]')
        const name =
          root?.textContent?.trim() ||
          root?.querySelector('input')?.getAttribute('aria-label') ||
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Checkbox behavior, indeterminate group, audio cue, resizing and adaptivity', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'checkbox', {
    sound: true,
  })
  const telemetry = stage.getByTestId('checkbox-telemetry')

  const controlled = checkboxParts(stage, 'Automatic backups')
  const uncontrolled = checkboxParts(stage, 'Email notifications')
  const disabled = checkboxParts(stage, 'Maintenance lock')
  const invalid = checkboxParts(stage, 'Accept terms')
  const selectAll = checkboxParts(stage, 'Select all')
  const childDrafts = checkboxParts(stage, 'Include drafts')
  const childArchived = checkboxParts(stage, 'Include archived')
  const standalone = checkboxParts(stage, 'Pin to sidebar')
  const defaultAccent = checkboxParts(stage, 'Default accent')
  const redAccent = checkboxParts(stage, 'Red accent')
  const tealAccent = checkboxParts(stage, 'Teal hex accent')
  const longCheckbox = checkboxParts(stage, /Automatically synchronize offline field recordings/)

  await test.step('controlled, uncontrolled, standalone label-less, keyboard Space, disabled guard, invalid aria-invalid and custom colors work', async () => {
    // Controlled checkbox starts unchecked; clicking its Ark `<label>` checks it and shows the check indicator.
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.input).toHaveAttribute('aria-checked', 'false')
    await expect(controlled.root).toHaveAttribute('data-slot', 'checkbox-label')
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(controlled.checkIndicator).toBeHidden()
    await expect(controlled.indeterminateIndicator).toBeHidden()

    await controlled.root.click()
    await expect(controlled.input).toBeChecked()
    await expect(stage.getByRole('checkbox', { name: 'Automatic backups', exact: true, checked: true })).toHaveCount(1)
    await expect(controlled.input).toHaveAttribute('aria-checked', 'true')
    await expect(controlled.root).toHaveAttribute('data-state', 'checked')
    await expect(controlled.control).toHaveAttribute('data-state', 'checked')
    await expect(controlled.checkIndicator).toBeVisible()
    await expect(controlled.indeterminateIndicator).toBeHidden()
    await expect(telemetry).toContainText('controlled:true')
    await expect(telemetry).toContainText('changes:1')

    // Keyboard Space toggles while focused; Enter is ignored on native checkboxes.
    await controlled.input.focus()
    await expect(controlled.input).toBeFocused()
    await page.keyboard.press('Space')
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('controlled:false')
    await expect(telemetry).toContainText('changes:2')

    await page.keyboard.press('Enter')
    await expect(controlled.input).not.toBeChecked()
    await expect(telemetry).toContainText('changes:2')

    await page.keyboard.press('Space')
    await expect(controlled.input).toBeChecked()
    await expect(telemetry).toContainText('controlled:true')
    await expect(telemetry).toContainText('changes:3')

    // External controlled prop change updates the rendered state.
    await stage.getByRole('button', { name: 'Flip controlled' }).click()
    await expect(controlled.input).not.toBeChecked()
    await expect(controlled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('controlled:false')

    // Uncontrolled checkbox starts checked (`defaultChecked`) and toggles via label click and Space.
    await expect(uncontrolled.input).toBeChecked()
    await expect(uncontrolled.root).toHaveAttribute('data-state', 'checked')
    await uncontrolled.root.click()
    await expect(uncontrolled.input).not.toBeChecked()
    await expect(uncontrolled.root).toHaveAttribute('data-state', 'unchecked')
    await expect(telemetry).toContainText('uncontrolled:false')

    await uncontrolled.input.focus()
    await expect(uncontrolled.input).toBeFocused()
    await page.keyboard.press('Space')
    await expect(uncontrolled.input).toBeChecked()
    await expect(telemetry).toContainText('uncontrolled:true')

    // Standalone label-less checkbox exposes `<label data-slot="checkbox">`, strips dangling `aria-labelledby`,
    // and toggles on pointer click and Space.
    await expect(standalone.root).toHaveAttribute('data-slot', 'checkbox')
    await expect(standalone.input).not.toHaveAttribute('aria-labelledby', /.+/)
    await expect(standalone.input).not.toBeChecked()
    await standalone.root.click()
    await expect(standalone.input).toBeChecked()
    await expect(standalone.root).toHaveAttribute('data-state', 'checked')
    await expect(telemetry).toContainText('standalone:true')

    await standalone.input.focus()
    await expect(standalone.input).toBeFocused()
    await page.keyboard.press('Space')
    await expect(standalone.input).not.toBeChecked()
    await expect(telemetry).toContainText('standalone:false')

    // Disabled checkbox rejects forced label click, cannot receive focus, is skipped by Tab, and ignores Space.
    await expect(disabled.input).toBeDisabled()
    await expect(disabled.root).toHaveAttribute('data-disabled', '')
    await expect(disabled.control).toHaveAttribute('data-disabled', '')
    await expect(disabled.input).not.toBeChecked()
    await disabled.root.click({ force: true })
    await expect(disabled.input).not.toBeChecked()
    await expect(telemetry).toContainText('disabled:0')

    await disabled.input.evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabled.input).not.toBeFocused()
    await page.keyboard.press('Space')
    await expect(disabled.input).not.toBeChecked()
    await expect(telemetry).toContainText('disabled:0')

    await uncontrolled.input.focus()
    await page.keyboard.press('Tab')
    await expect(invalid.input).toBeFocused()

    // Invalid checkbox exposes `aria-invalid="true"` and `data-invalid`, and clears cleanly when valid.
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')
    await expect(invalid.root).toHaveAttribute('data-invalid', '')
    await expect(invalid.control).toHaveAttribute('data-invalid', '')
    await invalid.root.click()
    await expect(invalid.input).toBeChecked()
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')

    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(invalid.input).not.toHaveAttribute('aria-invalid', 'true')
    await expect(invalid.root).not.toHaveAttribute('data-invalid', '')
    await expect(invalid.control).not.toHaveAttribute('data-invalid', '')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(invalid.input).toHaveAttribute('aria-invalid', 'true')
    await expect(invalid.root).toHaveAttribute('data-invalid', '')
    await expect(invalid.control).toHaveAttribute('data-invalid', '')

    // Custom `color` accents (`hue` and custom hex) paint distinct checked box fills from the theme accent.
    await expect(defaultAccent.root).not.toHaveAttribute('data-own-color', /.+/)
    await expect(redAccent.root).toHaveAttribute('data-own-color', 'hue')
    await expect(redAccent.root).toHaveAttribute('data-hue', 'red')
    await expect(tealAccent.root).toHaveAttribute('data-own-color', 'given')

    const defaultBg = await defaultAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    const redBg = await redAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    const tealBg = await tealAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(redBg).not.toBe(defaultBg)
    expect(tealBg).not.toBe(defaultBg)
    expect(redBg).not.toBe(tealBg)

    await redAccent.root.click()
    await expect(redAccent.input).not.toBeChecked()
    await page.mouse.move(0, 0)
    const redOffBg = await redAccent.control.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(redOffBg).not.toBe(redBg)
    await redAccent.root.click()
    await expect(redAccent.input).toBeChecked()
    await page.mouse.move(0, 0)
    await expect(redAccent.control).toHaveCSS('background-color', redBg)
  })

  await test.step('the box answers the pointer and the press from anywhere on its row, words included, in every chrome', async () => {
    for (const [theme, scheme] of [['base', 'light'], ['lume', 'light'], ['kinetic', 'dark']] as const) {
      await setBenchState(page, { theme, scheme })
      for (let i = 0; i < 2; i++) {
        const looks = await pointerLooks(defaultAccent.root, { at: 'end', painted: defaultAccent.control })
        expectThreeLooks(looks, `${theme} ${scheme} ${await defaultAccent.input.isChecked() ? 'checked' : 'unchecked'}`)
        await defaultAccent.root.click()
      }
      const off = await pointerLooks(disabled.root, { at: 'end', painted: disabled.control })
      expect(off.press, `${theme} disabled`).toEqual(off.rest)
    }
    await setBenchState(page, { theme: 'base', scheme: 'light' })
  })

  await test.step('indeterminate Select all parent syncs with its two child checkboxes', async () => {
    // Starts partial (1 of 2 children checked) -> parent exposes `aria-checked="mixed"` and indeterminate dash.
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await expect(selectAll.input).toHaveAttribute('data-state', 'indeterminate')
    await expect(selectAll.root).toHaveAttribute('data-state', 'indeterminate')
    await expect(selectAll.control).toHaveAttribute('data-state', 'indeterminate')
    await expect(selectAll.indeterminateIndicator).toBeVisible()
    await expect(selectAll.checkIndicator).toBeHidden()
    await expect(childDrafts.input).toBeChecked()
    await expect(childArchived.input).not.toBeChecked()
    await expect(telemetry).toContainText('group:indeterminate')
    await expect(telemetry).toContainText('children:1/2')

    // Clicking parent from mixed checks all children and switches to checked state.
    await selectAll.root.click()
    await expect(selectAll.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'true')
    await expect(selectAll.root).toHaveAttribute('data-state', 'checked')
    await expect(selectAll.checkIndicator).toBeVisible()
    await expect(selectAll.indeterminateIndicator).toBeHidden()
    await expect(childDrafts.input).toBeChecked()
    await expect(childArchived.input).toBeChecked()
    await expect(telemetry).toContainText('group:true')
    await expect(telemetry).toContainText('children:2/2')

    // Clicking parent again unchecks all children and clears both indicators.
    await selectAll.root.click()
    await expect(selectAll.input).not.toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'false')
    await expect(selectAll.root).toHaveAttribute('data-state', 'unchecked')
    await expect(selectAll.checkIndicator).toBeHidden()
    await expect(selectAll.indeterminateIndicator).toBeHidden()
    await expect(childDrafts.input).not.toBeChecked()
    await expect(childArchived.input).not.toBeChecked()
    await expect(telemetry).toContainText('group:false')
    await expect(telemetry).toContainText('children:0/2')

    // Checking one child restores mixed/indeterminate on the parent; checking both promotes it to checked.
    await childDrafts.root.click()
    await expect(childDrafts.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await expect(selectAll.root).toHaveAttribute('data-state', 'indeterminate')
    await expect(selectAll.indeterminateIndicator).toBeVisible()
    await expect(telemetry).toContainText('group:indeterminate')
    await expect(telemetry).toContainText('children:1/2')

    await childArchived.root.click()
    await expect(childArchived.input).toBeChecked()
    await expect(selectAll.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('group:true')
    await expect(telemetry).toContainText('children:2/2')

    // Unchecking one child via Space leaves parent indeterminate for the responsive sweep check below.
    await childArchived.input.focus()
    await page.keyboard.press('Space')
    await expect(childArchived.input).not.toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await expect(selectAll.root).toHaveAttribute('data-state', 'indeterminate')
  })

  await test.step('toggling emits bridge commit (tone="toggle") and schedules real Web Audio synthesis without WAV fetches', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await clearInteractionEvents(page)
    await resetAudioSpy(page)
    await page.waitForTimeout(45)

    // Pointer/label toggle emits toggle commit and schedules procedural Web Audio nodes.
    await controlled.root.click()
    await expect(controlled.input).toBeChecked()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    const clickEvents = await getInteractionEvents(page)
    expect(
      clickEvents.some((e) => e.kind === 'commit' && e.tone === 'toggle' && e.label === 'Automatic backups'),
    ).toBe(true)

    // Keyboard Space toggle after cooldown also emits toggle commit (`source: 'keyboard'`) and synthesizes audio.
    const beforeSpace = (await getAudioSpy(page)).oscillatorsStarted
    await clearInteractionEvents(page)
    await page.waitForTimeout(45)
    await controlled.input.focus()
    await page.keyboard.press('Space')
    await expect(controlled.input).not.toBeChecked()
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(beforeSpace)
    const keyEvents = await getInteractionEvents(page)
    expect(
      keyEvents.some(
        (e) => e.kind === 'commit' && e.tone === 'toggle' && e.source === 'keyboard' && e.label === 'Automatic backups',
      ),
    ).toBe(true)

    // Programmatic `checked` prop change must not emit a toggle bridge event.
    await clearInteractionEvents(page)
    await page.waitForTimeout(45)
    await stage.getByRole('button', { name: 'Flip controlled' }).click()
    await expect(controlled.input).toBeChecked()
    await waitFrames(page, 2)
    const propEvents = await getInteractionEvents(page)
    expect(propEvents.filter((e) => e.tone === 'toggle')).toEqual([])

    expect(audioRequests).toEqual([])
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('resizing viewport and container widths wraps long label cleanly without overflow and preserves checked and indeterminate states', async () => {
    for (const width of [640, 320, 220]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      if (width === 220) {
        const stageBox = (await stage.boundingBox())!
        const labelBox = (await longCheckbox.label.boundingBox())!
        expect(labelBox.height).toBeGreaterThan(24)
        expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      }
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [640, 320, 220],
      preserveState: async () => {
        await expect(controlled.input).toBeChecked()
        await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
        await expect(selectAll.root).toHaveAttribute('data-state', 'indeterminate')
        await expect(childDrafts.input).toBeChecked()
        await expect(childArchived.input).not.toBeChecked()
      },
    })
  })

  expect(audioRequests).toEqual([])
  assertNoErrors()
})

test.describe('Checkbox on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap toggle, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'checkbox')
    const telemetry = stage.getByTestId('checkbox-telemetry')
    const controlled = checkboxParts(stage, 'Automatic backups')
    const standalone = checkboxParts(stage, 'Pin to sidebar')
    const selectAll = checkboxParts(stage, 'Select all')
    const childDrafts = checkboxParts(stage, 'Include drafts')
    const childArchived = checkboxParts(stage, 'Include archived')
    const longCheckbox = checkboxParts(stage, /Automatically synchronize offline field recordings/)

    await expect(controlled.input).not.toBeChecked()
    await controlled.root.tap()
    await expect(controlled.input).toBeChecked()
    await expect(telemetry).toContainText('controlled:true')

    await expect(standalone.root).toHaveAttribute('data-slot', 'checkbox')
    await standalone.root.tap()
    await expect(standalone.input).toBeChecked()
    await expect(telemetry).toContainText('standalone:true')

    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await selectAll.root.tap()
    await expect(selectAll.input).toBeChecked()
    await expect(childDrafts.input).toBeChecked()
    await expect(childArchived.input).toBeChecked()
    await selectAll.root.tap()
    await expect(selectAll.input).not.toBeChecked()
    await expect(childDrafts.input).not.toBeChecked()
    await expect(childArchived.input).not.toBeChecked()

    await expect(longCheckbox.input).toBeChecked()
    await longCheckbox.root.tap()
    await expect(longCheckbox.input).not.toBeChecked()

    await expectNoHorizontalOverflow(stage)
    await expectCheckboxTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCheckboxTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
