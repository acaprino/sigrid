// Per-component Playwright E2E suite for `Input`, `Textarea`, `DurationField` and `InputGroup`
// (variants outline/soft/quiet, typing/clearing/selection, readOnly/disabled/aria-invalid, long unbroken text,
// multiline Enter + 240px wrapping, DurationField parts/normalization/stepping/presets/None, InputGroup icon switch,
// single-choice pills, soft variant, text prefix focus, disabled + empty `start={[]}`, resizing, RTL & mobile touch).
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  readPointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

const WRAPPING_MULTILINE_NOTES =
  'Line one\nField notes automatically wrap onto multiple visual lines whenever the surrounding container narrows to a compact sidebar or phone screen.'

/**
 * Verifies coarse-pointer touch targets inside `InputGroup` sections:
 * - Each enabled `[data-slot="input-group"]` wrapper exposes >= 44px height (`pointer-coarse:min-h-11`, and its
 *   `onMouseDown` focuses the inner input from anywhere in the wrapper).
 * - Each enabled button (`InputGroupButton` and `InputGroupPills` items) exposes >= 44px effective hit area via `.touch-area`.
 * - Each enabled inner `<input>` meets the 36px `--touch-control` floor (the wrapper's 1px border + `py-px` leaves 40px
 *   inside the 44px box, or 36px when wrapped onto a second row).
 */
async function expectInputGroupTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0

    for (const wrapper of node.querySelectorAll<HTMLElement>('[data-slot="input-group"]')) {
      const input = wrapper.querySelector<HTMLInputElement>('input')
      if (!input || input.disabled) continue
      const rect = wrapper.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.width < min - 0.5 || rect.height < min - 0.5) {
        issues.push(`input-group(${input.getAttribute('aria-label') ?? input.id}) (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
      const inputRect = input.getBoundingClientRect()
      if (inputRect.height < 36 - 0.5) {
        issues.push(`input-group-inner-input(${input.id}) height ${Math.round(inputRect.height)}px < 36px`)
      }
    }

    for (const btn of node.querySelectorAll<HTMLElement>('button:not(:disabled)')) {
      const style = getComputedStyle(btn)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = btn.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(btn, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        issues.push(`${btn.getAttribute('aria-label') ?? btn.textContent?.trim() ?? 'button'} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }

    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `InputGroup controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Input, Textarea, DurationField and InputGroup behavior, states, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'input-textarea')
  const telemetry = stage.getByTestId('input-textarea-telemetry')

  const inputSection = stage.getByTestId('input-section')
  const projectInput = inputSection.getByRole('textbox', { name: 'Project name', exact: true })
  const softInput = inputSection.getByRole('textbox', { name: 'Soft input', exact: true })
  const quietInput = inputSection.getByRole('textbox', { name: 'Quiet input', exact: true })
  const readOnlyInput = inputSection.getByRole('textbox', { name: 'Read-only input', exact: true })
  const disabledInput = inputSection.getByRole('textbox', { name: 'Disabled input', exact: true })
  const longTokenInput = inputSection.getByRole('textbox', { name: 'Long token input', exact: true })

  const textareaSection = stage.getByTestId('textarea-section')
  const notesInput = textareaSection.getByRole('textbox', { name: 'Release notes', exact: true })
  const softNotes = textareaSection.getByRole('textbox', { name: 'Soft notes', exact: true })
  const quietNotes = textareaSection.getByRole('textbox', { name: 'Quiet notes', exact: true })
  const readOnlyNotes = textareaSection.getByRole('textbox', { name: 'Read-only notes', exact: true })
  const disabledNotes = textareaSection.getByRole('textbox', { name: 'Disabled notes', exact: true })

  const durationSection = stage.getByTestId('duration-section')
  const hoursInput = durationSection.getByLabel('hours', { exact: true })
  const minutesInput = durationSection.getByLabel('minutes', { exact: true })

  const groupSection = stage.getByTestId('input-group-section')
  const findFileInput = groupSection.getByRole('textbox', { name: 'Find a file', exact: true })
  const findFileWrapper = findFileInput.locator('..')
  const softGroupInput = groupSection.getByRole('textbox', { name: 'Soft group', exact: true })
  const softGroupWrapper = softGroupInput.locator('..')
  const lockedInput = groupSection.getByRole('textbox', { name: 'Locked search', exact: true })
  const lockedWrapper = lockedInput.locator('..')

  await test.step('Input supports outline/soft/quiet variants, placeholder, typing, keyboard selection, clearing, aria-invalid, readOnly, disabled and long unbroken text', async () => {
    // Variant markers and computed surfaces (including legacy `bg-ink/6` + `border-transparent` soft parity).
    await expect(projectInput).toHaveAttribute('data-slot', 'input')
    await expect(projectInput).not.toHaveAttribute('data-variant', /.+/)
    await expect(projectInput).toHaveAttribute('placeholder', 'Enter project name')
    const outlineBorder = await projectInput.evaluate((el) => getComputedStyle(el).borderTopColor)
    expect(outlineBorder).not.toBe('rgba(0, 0, 0, 0)')

    await expect(softInput).toHaveAttribute('data-variant', 'soft')
    await expect(softInput).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    const softMeta = await softInput.evaluate((el) => ({
      bg: getComputedStyle(el).backgroundColor,
      className: el.className,
    }))
    expect(softMeta.bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(softMeta.className).toContain('bg-ink/6')
    expect(softMeta.className).toContain('border-transparent')

    await expect(quietInput).toHaveAttribute('data-variant', 'quiet')
    await expect(quietInput).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(quietInput).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    await softInput.fill('Soft draft')
    await expect(softInput).toHaveValue('Soft draft')
    await expect(telemetry).toContainText('soft:Soft draft')

    await quietInput.fill('Quiet draft')
    await expect(quietInput).toHaveValue('Quiet draft')
    await expect(telemetry).toContainText('quiet:Quiet draft')

    // Keyboard focus, typing, Select All + replace, and clearing.
    await projectInput.focus()
    await expect(projectInput).toBeFocused()
    await page.keyboard.type('Alpha plan')
    await expect(projectInput).toHaveValue('Alpha plan')
    await expect(telemetry).toContainText('input:Alpha plan')

    await page.keyboard.press('ControlOrMeta+a')
    const selection = await projectInput.evaluate((el: HTMLInputElement) => ({
      start: el.selectionStart,
      end: el.selectionEnd,
      len: el.value.length,
    }))
    expect(selection.start).toBe(0)
    expect(selection.end).toBe(selection.len)

    await page.keyboard.type('Beta release')
    await expect(projectInput).toHaveValue('Beta release')
    await expect(telemetry).toContainText('input:Beta release')

    await inputSection.getByRole('button', { name: 'Clear project name', exact: true }).click()
    await expect(projectInput).toHaveValue('')
    await expect(telemetry).toContainText('input:empty')

    await projectInput.fill('Quarterly roadmap')
    await expect(projectInput).toHaveValue('Quarterly roadmap')

    // `aria-invalid` toggles attribute and changes border to destructive color, then restores cleanly.
    await stage.getByRole('heading', { level: 1 }).click()
    await page.mouse.move(0, 0)
    const validBorder = await projectInput.evaluate((el) => getComputedStyle(el).borderTopColor)
    await expect(projectInput).not.toHaveAttribute('aria-invalid', 'true')

    const toggleInputInvalid = inputSection.getByRole('button', { name: 'Toggle input invalid', exact: true })
    await toggleInputInvalid.click()
    await page.mouse.move(0, 0)
    await expect(projectInput).toHaveAttribute('aria-invalid', 'true')
    const invalidBorder = await projectInput.evaluate((el) => getComputedStyle(el).borderTopColor)
    expect(invalidBorder).not.toBe(validBorder)

    await toggleInputInvalid.click()
    await page.mouse.move(0, 0)
    await expect(projectInput).not.toHaveAttribute('aria-invalid', 'true')
    await expect(projectInput).toHaveCSS('border-top-color', validBorder)

    // `readOnly` remains focusable and selectable, yet ignores typing.
    await expect(readOnlyInput).toHaveJSProperty('readOnly', true)
    await expect(readOnlyInput).toBeEditable({ editable: false })
    await expect(readOnlyInput).toHaveValue('Locked reference ID')
    await readOnlyInput.focus()
    await expect(readOnlyInput).toBeFocused()
    await page.keyboard.type('Mutated')
    await expect(readOnlyInput).toHaveValue('Locked reference ID')
    // The border sharpens under the pointer only where something can be written.
    await readOnlyInput.blur()
    const fixedLook = await readPointerLooks(page, readOnlyInput)
    expect(fixedLook.hover).toEqual(fixedLook.rest)
    const openLook = await readPointerLooks(page, projectInput)
    expect(openLook.hover.border).not.toBe(openLook.rest.border)

    // `disabled` rejects focus and is skipped by Tab from `Read-only input` -> `Long token input`.
    await expect(disabledInput).toBeDisabled()
    await expect(disabledInput).toHaveValue('Unavailable value')
    await disabledInput.evaluate((el: HTMLInputElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledInput).not.toBeFocused()

    await readOnlyInput.focus()
    await page.keyboard.press('Tab')
    await expect(longTokenInput).toBeFocused()
    await expect(longTokenInput).toHaveValue(/deployments\.internal\.example\.com/)
    await expectNoHorizontalOverflow(stage)
  })

  await test.step('Textarea supports multiline Enter typing, soft/quiet variants, readOnly, disabled and FormField aria-invalid', async () => {
    await expect(notesInput).toHaveAttribute('data-slot', 'textarea')
    await expect(notesInput).not.toHaveAttribute('data-variant', /.+/)

    // FormField error wires `aria-invalid`, `role="alert"` and accessible description cleanly.
    await expect(notesInput).toHaveAttribute('aria-invalid', 'true')
    await expect(notesInput).toHaveAccessibleDescription('Release notes are required.')
    await expect(textareaSection.getByRole('alert')).toHaveText('Release notes are required.')

    const toggleNotesInvalid = textareaSection.getByRole('button', { name: 'Toggle notes invalid', exact: true })
    await toggleNotesInvalid.click()
    await expect(notesInput).not.toHaveAttribute('aria-invalid', 'true')
    await expect(textareaSection.getByRole('alert')).toHaveCount(0)
    await toggleNotesInvalid.click()
    await expect(notesInput).toHaveAttribute('aria-invalid', 'true')
    await expect(textareaSection.getByRole('alert')).toHaveText('Release notes are required.')

    // Real multiline typing with `Enter`.
    await notesInput.click()
    await notesInput.fill('Line one')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Line two')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Line three')
    await expect(notesInput).toHaveValue('Line one\nLine two\nLine three')
    await expect(telemetry).toContainText('notesLines:3')

    // Set a multiline value whose second line wraps under narrow 240px container checks below.
    await notesInput.fill(WRAPPING_MULTILINE_NOTES)
    await expect(notesInput).toHaveValue(WRAPPING_MULTILINE_NOTES)
    await expect(telemetry).toContainText('notesLines:2')

    // `variant="soft"` and `variant="quiet"` markers and computed surfaces.
    await expect(softNotes).toHaveAttribute('data-variant', 'soft')
    await expect(softNotes).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    const softNotesMeta = await softNotes.evaluate((el) => ({
      bg: getComputedStyle(el).backgroundColor,
      className: el.className,
    }))
    expect(softNotesMeta.bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(softNotesMeta.className).toContain('bg-ink/6')
    expect(softNotesMeta.className).toContain('border-transparent')

    await expect(quietNotes).toHaveAttribute('data-variant', 'quiet')
    await expect(quietNotes).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(quietNotes).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    // `readOnly` textarea stays focusable without accepting edits; `disabled` cannot be focused.
    await expect(readOnlyNotes).toHaveJSProperty('readOnly', true)
    await expect(readOnlyNotes).toBeEditable({ editable: false })
    await readOnlyNotes.focus()
    await expect(readOnlyNotes).toBeFocused()
    await page.keyboard.type('Ignored')
    await expect(readOnlyNotes).toHaveValue('Published changelog entry that stays readable.')

    await expect(disabledNotes).toBeDisabled()
    await disabledNotes.evaluate((el: HTMLTextAreaElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(disabledNotes).not.toBeFocused()
    // Off, a long note still scrolls under the pointer: it keeps its look there, as a read-only one does.
    for (const field of [readOnlyNotes, disabledNotes]) {
      const looks = await readPointerLooks(page, field)
      expect(looks.hover).toEqual(looks.rest)
    }
  })

  await test.step('DurationField supports entering parts, normalizing negative/empty to 0, keyboard stepping bounds, preset shortcuts and None', async () => {
    const preset15 = durationSection.getByRole('button', { name: '15m', exact: true })
    const preset30 = durationSection.getByRole('button', { name: '30m', exact: true })
    const preset1h = durationSection.getByRole('button', { name: '1h', exact: true })
    const preset2h = durationSection.getByRole('button', { name: '2h', exact: true })
    const noneBtn = durationSection.getByRole('button', { name: 'None', exact: true })

    await expect(hoursInput).toHaveAttribute('type', 'number')
    await expect(hoursInput).toHaveAttribute('min', '0')
    await expect(hoursInput).toHaveAttribute('max', '24')
    await expect(hoursInput).toHaveAttribute('step', '1')
    await expect(minutesInput).toHaveAttribute('type', 'number')
    await expect(minutesInput).toHaveAttribute('min', '0')
    await expect(minutesInput).toHaveAttribute('max', '59')
    await expect(minutesInput).toHaveAttribute('step', '5')

    await expect(hoursInput).toHaveValue('1')
    await expect(minutesInput).toHaveValue('30')
    await expect(preset15).toHaveAttribute('aria-pressed', 'false')
    await expect(preset30).toHaveAttribute('aria-pressed', 'false')
    await expect(preset1h).toHaveAttribute('aria-pressed', 'false')
    await expect(preset2h).toHaveAttribute('aria-pressed', 'false')

    // Entering hours and minutes updates controlled state.
    await hoursInput.fill('3')
    await minutesInput.fill('45')
    await expect(hoursInput).toHaveValue('3')
    await expect(minutesInput).toHaveValue('45')
    await expect(telemetry).toContainText('duration:3h45m')

    // `read()` normalizes negative and empty input to `0` while keeping the sibling part intact.
    await hoursInput.fill('-5')
    await expect(hoursInput).toHaveValue('0')
    await expect(telemetry).toContainText('duration:0h45m')

    await hoursInput.fill('2')
    await expect(hoursInput).toHaveValue('2')
    await hoursInput.fill('')
    await expect(hoursInput).toHaveValue('0')
    await expect(telemetry).toContainText('duration:0h45m')

    // Keyboard ArrowUp/ArrowDown stepping respects step=1 / step=5 and HTML min/max clamping.
    await hoursInput.focus()
    await page.keyboard.press('ArrowDown')
    await expect(hoursInput).toHaveValue('0')
    await page.keyboard.press('ArrowUp')
    await expect(hoursInput).toHaveValue('1')
    await expect(telemetry).toContainText('duration:1h45m')

    await hoursInput.fill('24')
    await hoursInput.focus()
    await page.keyboard.press('ArrowUp')
    await expect(hoursInput).toHaveValue('24')

    await minutesInput.focus()
    await page.keyboard.press('ArrowUp')
    await expect(minutesInput).toHaveValue('50')
    await expect(telemetry).toContainText('duration:24h50m')
    await page.keyboard.press('ArrowDown')
    await expect(minutesInput).toHaveValue('45')

    await minutesInput.fill('55')
    await minutesInput.focus()
    await page.keyboard.press('ArrowUp')
    await expect(minutesInput).toHaveValue('55')

    // Preset shortcuts update parts and `aria-pressed`; `None` clears to `null` (empty inputs).
    await preset30.click()
    await expect(hoursInput).toHaveValue('0')
    await expect(minutesInput).toHaveValue('30')
    await expect(preset30).toHaveAttribute('aria-pressed', 'true')
    await expect(preset15).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('duration:0h30m')

    await preset2h.click()
    await expect(hoursInput).toHaveValue('2')
    await expect(minutesInput).toHaveValue('0')
    await expect(preset2h).toHaveAttribute('aria-pressed', 'true')
    await expect(preset30).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('duration:2h0m')

    await noneBtn.click()
    await expect(hoursInput).toHaveValue('')
    await expect(minutesInput).toHaveValue('')
    await expect(preset2h).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('duration:none')

    // Entering minutes from `null` initializes hours to 0 and highlights matching preset `15m`.
    await minutesInput.fill('15')
    await expect(hoursInput).toHaveValue('0')
    await expect(minutesInput).toHaveValue('15')
    await expect(preset15).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('duration:0h15m')
  })

  await test.step('InputGroup covers start icon toggle, end single-choice pills, soft variant, text prefix focus and disabled propagation with empty start={[]}', async () => {
    await expect(findFileWrapper).toHaveAttribute('data-slot', 'input-group')
    await expect(findFileWrapper).not.toHaveAttribute('data-variant', /.+/)

    // Start icon button with `pressed` toggles via pointer click and keyboard Space/Enter.
    const filtersBtn = findFileWrapper.getByRole('button', { name: 'Filters', exact: true })
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'true')
    expect(await filtersBtn.evaluate((el) => el.closest('[data-slot="input-group-start"]') !== null)).toBe(true)

    await filtersBtn.click()
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('filters:false')
    await expect(telemetry).toContainText('filterClicks:1')

    await filtersBtn.focus()
    await expect(filtersBtn).toBeFocused()
    await page.keyboard.press('Space')
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('filters:true')
    await expect(telemetry).toContainText('filterClicks:2')

    await page.keyboard.press('Enter')
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('filters:false')
    await expect(telemetry).toContainText('filterClicks:3')

    // End single-choice pills (`role="group"`, `aria-pressed`) live in `[data-slot="input-group-end"]` and update state.
    const pillsGroup = findFileWrapper.getByRole('group', { name: 'Search in', exact: true })
    expect(await pillsGroup.evaluate((el) => el.closest('[data-slot="input-group-end"]') !== null)).toBe(true)
    const namePill = pillsGroup.getByRole('button', { name: 'Name', exact: true })
    const contentPill = pillsGroup.getByRole('button', { name: 'Content', exact: true })

    await expect(namePill).toHaveAttribute('aria-pressed', 'true')
    await expect(contentPill).toHaveAttribute('aria-pressed', 'false')

    await contentPill.click()
    await expect(contentPill).toHaveAttribute('aria-pressed', 'true')
    await expect(namePill).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('searchIn:content')

    // Clicking the already-pressed pill keeps it pressed (single-choice contract).
    await contentPill.click()
    await expect(contentPill).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('searchIn:content')

    await findFileInput.fill('roadmap.md')
    await expect(findFileInput).toHaveValue('roadmap.md')
    await expect(telemetry).toContainText('query:roadmap.md')

    // Toggling `disabled` + `start={[]}` propagates disabled to inner pills and omits `[data-slot="input-group-start"]`.
    const toggleDisabledSearch = groupSection.getByRole('button', { name: 'Toggle search disabled', exact: true })
    await toggleDisabledSearch.click()
    await expect(findFileInput).toBeDisabled()
    await expect(namePill).toBeDisabled()
    await expect(contentPill).toBeDisabled()
    await expect(findFileWrapper.locator('[data-slot="input-group-start"]')).toHaveCount(0)

    await namePill.click({ force: true })
    await expect(telemetry).toContainText('searchIn:content')

    // Re-enabling restores start slot and preserves typed query + pill choice.
    await toggleDisabledSearch.click()
    await expect(findFileInput).toBeEnabled()
    await expect(namePill).toBeEnabled()
    await expect(findFileWrapper.locator('[data-slot="input-group-start"]')).toHaveCount(1)
    await expect(findFileWrapper.getByRole('button', { name: 'Filters', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await expect(contentPill).toHaveAttribute('aria-pressed', 'true')

    // `variant="soft"` wrapper carries `data-variant="soft"`, `bg-ink/6`, transparent border, and prefix click focuses input.
    await expect(softGroupWrapper).toHaveAttribute('data-slot', 'input-group')
    await expect(softGroupWrapper).toHaveAttribute('data-variant', 'soft')
    await expect(softGroupWrapper).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    const softGroupMeta = await softGroupWrapper.evaluate((el) => ({
      bg: getComputedStyle(el).backgroundColor,
      className: el.className,
    }))
    expect(softGroupMeta.bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(softGroupMeta.className).toContain('bg-ink/6')
    expect(softGroupMeta.className).toContain('border-transparent')

    await softGroupWrapper.locator('[data-slot="input-group-text"]').click()
    await expect(softGroupInput).toBeFocused()

    // Static disabled `InputGroup` with `start={[]}` disables its inner pills and renders no start slot.
    await expect(lockedInput).toBeDisabled()
    await expect(lockedWrapper.locator('[data-slot="input-group-start"]')).toHaveCount(0)
    const archivePill = lockedWrapper.getByRole('button', { name: 'Archive', exact: true })
    const vaultPill = lockedWrapper.getByRole('button', { name: 'Vault', exact: true })
    await expect(archivePill).toBeDisabled()
    await expect(vaultPill).toBeDisabled()
    await vaultPill.click({ force: true })
    await expect(telemetry).toContainText('lockedClicks:0')
  })

  await test.step('resizing container widths [720, 360, 240] wraps Textarea, contains long Input token, reverses InputGroup in RTL and preserves state', async () => {
    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    const wideNotesBox = (await notesInput.boundingBox())!

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      if (width === 240) {
        const stageBox = (await stage.boundingBox())!
        const narrowNotesBox = (await notesInput.boundingBox())!
        expect(narrowNotesBox.height).toBeGreaterThan(wideNotesBox.height)
        expect(narrowNotesBox.x + narrowNotesBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
        const notesHorizOverflow = await notesInput.evaluate((el) => el.scrollWidth - el.clientWidth)
        expect(notesHorizOverflow).toBeLessThanOrEqual(1)

        const tokenBox = (await longTokenInput.boundingBox())!
        expect(tokenBox.x + tokenBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
        const tokenScrollsInternally = await longTokenInput.evaluate((el) => el.scrollWidth > el.clientWidth)
        expect(tokenScrollsInternally).toBe(true)
      }
    }
    await setStageWidth(page, null)

    // Verify `dir="rtl"` flips InputGroup start/end slots visually without overflow.
    const ltrStart = (await findFileWrapper.locator('[data-slot="input-group-start"]').boundingBox())!
    const ltrEnd = (await findFileWrapper.locator('[data-slot="input-group-end"]').boundingBox())!
    expect(ltrStart.x).toBeLessThan(ltrEnd.x)

    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    const rtlStart = (await findFileWrapper.locator('[data-slot="input-group-start"]').boundingBox())!
    const rtlEnd = (await findFileWrapper.locator('[data-slot="input-group-end"]').boundingBox())!
    expect(rtlStart.x).toBeGreaterThan(rtlEnd.x)

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(projectInput).toHaveValue('Quarterly roadmap')
        await expect(notesInput).toHaveValue(WRAPPING_MULTILINE_NOTES)
        await expect(hoursInput).toHaveValue('0')
        await expect(minutesInput).toHaveValue('15')
        await expect(findFileInput).toHaveValue('roadmap.md')
        await expect(findFileWrapper.getByRole('button', { name: 'Filters', exact: true })).toHaveAttribute('aria-pressed', 'false')
        await expect(findFileWrapper.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute('aria-pressed', 'true')
      },
    })
  })

  assertNoErrors()
})

test.describe('Input, Textarea, DurationField and InputGroup on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'input-textarea')
    const telemetry = stage.getByTestId('input-textarea-telemetry')

    const inputSection = stage.getByTestId('input-section')
    const textareaSection = stage.getByTestId('textarea-section')
    const durationSection = stage.getByTestId('duration-section')
    const groupSection = stage.getByTestId('input-group-section')

    const projectInput = inputSection.getByRole('textbox', { name: 'Project name', exact: true })
    await expect(projectInput).toHaveCSS('font-size', '16px')
    await projectInput.tap()
    await page.keyboard.type('Mobile draft')
    await expect(projectInput).toHaveValue('Mobile draft')
    await expect(telemetry).toContainText('input:Mobile draft')

    const notesInput = textareaSection.getByRole('textbox', { name: 'Release notes', exact: true })
    await expect(notesInput).toHaveCSS('font-size', '16px')
    await notesInput.tap()
    await notesInput.fill('Tap line one')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Tap line two')
    await expect(notesInput).toHaveValue('Tap line one\nTap line two')
    await expect(telemetry).toContainText('notesLines:2')

    const preset15 = durationSection.getByRole('button', { name: '15m', exact: true })
    const noneBtn = durationSection.getByRole('button', { name: 'None', exact: true })
    await preset15.tap()
    await expect(preset15).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('duration:0h15m')
    await noneBtn.tap()
    await expect(durationSection.getByLabel('hours', { exact: true })).toHaveValue('')
    await expect(durationSection.getByLabel('minutes', { exact: true })).toHaveValue('')
    await expect(telemetry).toContainText('duration:none')

    const findFileInput = groupSection.getByRole('textbox', { name: 'Find a file', exact: true })
    const findFileWrapper = findFileInput.locator('..')
    const filtersBtn = findFileWrapper.getByRole('button', { name: 'Filters', exact: true })
    const contentPill = findFileWrapper.getByRole('button', { name: 'Content', exact: true })

    await filtersBtn.tap()
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('filters:false')

    await contentPill.tap()
    await expect(contentPill).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('searchIn:content')

    await findFileInput.tap()
    await page.keyboard.type('notes')
    await expect(findFileInput).toHaveValue('notes')
    await expect(telemetry).toContainText('query:notes')

    // Move focus off controls before auditing touch geometry and contrast.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(inputSection, 44)
    await expectTouchTargets(textareaSection, 44)
    await expectTouchTargets(durationSection, 44)
    await expectInputGroupTouchTargets(groupSection, 44)
    const enabledTextareaMinH = await textareaSection.evaluate((node) => {
      const heights = Array.from(node.querySelectorAll<HTMLTextAreaElement>('textarea:not(:disabled)')).map(
        (el) => el.getBoundingClientRect().height,
      )
      return Math.min(...heights)
    })
    expect(enabledTextareaMinH).toBeGreaterThanOrEqual(44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(inputSection, 44)
    await expectTouchTargets(durationSection, 44)
    await expectInputGroupTouchTargets(groupSection, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
