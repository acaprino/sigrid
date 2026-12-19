// Per-component Playwright E2E suite for `FormField`, `FieldGroup`, `FieldRow`, `FieldDefaults`,
// field variant parity (`soft` / `quiet`), `Select` quiet `edge="start"`, `InputGroup` parts,
// `FormField errorKey` recoil, and phone bottom-sheet & 44px touch parity.
import { expect, test } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  getInteractionEvents,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

test('FormField, FieldGroup, FieldRow, FieldDefaults, variants, recoil and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'form-field', { motion: 'premium' })
  const telemetry = stage.getByTestId('form-field-telemetry')
  const scheduleSection = stage.getByTestId('schedule-section')
  const messageSection = stage.getByTestId('message-section')
  const cardCascadeSection = stage.getByTestId('card-cascade-section')
  const recoilSection = stage.getByTestId('recoil-section')
  const pickersSection = stage.getByTestId('pickers-section')
  const softSection = stage.getByTestId('soft-variants')
  const quietSection = stage.getByTestId('quiet-variants')
  const inputGroupSection = stage.getByTestId('input-group-parts')

  await test.step('FieldGroup and FieldRow wire labels, alerts, quiet defaults, explicit outline overrides, stack help and icon deduplication', async () => {
    const group = scheduleSection.getByRole('group', { name: 'Schedule' })
    await expect(group).toHaveAttribute('data-slot', 'field-group')
    await expect(group).toHaveAttribute('data-variant', 'raised')

    const title = scheduleSection.getByRole('textbox', { name: 'Title', exact: true })
    const alert = scheduleSection.getByRole('alert')
    await expect(alert).toHaveText('Title is required')
    const alertId = (await alert.getAttribute('id'))!
    expect(alertId).toBeTruthy()
    await expect(title).toHaveAttribute('required', '')
    await expect(title).toHaveAttribute('aria-invalid', 'true')
    await expect(title).toHaveAttribute('aria-describedby', alertId)
    await expect(title).toHaveAttribute('data-variant', 'quiet')
    await expect(title).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(title).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    // Toggling error removes alert + aria-invalid and restores them cleanly.
    const toggleErr = scheduleSection.getByRole('button', { name: 'Toggle title error', exact: true })
    await toggleErr.click()
    await expect(scheduleSection.getByRole('alert')).toHaveCount(0)
    await expect(title).not.toHaveAttribute('aria-invalid', 'true')
    await toggleErr.click()
    await expect(scheduleSection.getByRole('alert')).toHaveText('Title is required')
    await expect(title).toHaveAttribute('aria-invalid', 'true')

    const place = scheduleSection.getByRole('combobox', { name: 'Place', exact: true })
    await expect(place).toHaveAttribute('data-variant', 'quiet')
    await place.click()
    await page.getByRole('option', { name: 'Work', exact: true }).click()
    await expect(telemetry).toContainText('place:work')

    // DateField inside a row with an icon suppresses its duplicate leading calendar icon and shows 1 chevron svg.
    const due = scheduleSection.getByRole('button', { name: 'Due date', exact: true })
    await expect(due).toHaveAttribute('data-variant', 'quiet')
    await expect(due.locator('svg')).toHaveCount(1)

    // With an `end` accessory beside the picker, the accessory takes the chevron column so DateField draws 0 svgs.
    const start = scheduleSection.getByRole('button', { name: 'Start date', exact: true })
    await expect(start.locator('svg')).toHaveCount(0)
    await scheduleSection.getByRole('button', { name: 'Clear', exact: true }).click()
    await expect(start).toContainText('No date')
    await expect(telemetry).toContainText('start:null')

    // Explicit `variant="outline"` overrides the row's quiet default.
    const explicit = scheduleSection.getByRole('textbox', { name: 'Explicit outline', exact: true })
    expect(await explicit.getAttribute('data-variant')).toBeNull()
    await expect(explicit).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    // `layout="stack"` wires help via `aria-describedby` and keeps quiet styling.
    const notes = scheduleSection.getByRole('textbox', { name: 'Notes', exact: true })
    const notesRow = notes.locator('xpath=ancestor::*[@data-slot="field-row"][1]')
    await expect(notesRow).toHaveAttribute('data-layout', 'stack')
    await expect(notes).toHaveAttribute('data-variant', 'quiet')
    const helpId = (await notes.getAttribute('aria-describedby'))!
    expect(helpId).toBeTruthy()
    await expect(scheduleSection.locator(`[id=${JSON.stringify(helpId)}]`)).toHaveText('Markdown is supported.')
  })

  await test.step('fill rows keep start-aligned label margin and start-read controls while inline rows align values to the end', async () => {
    const msgGroup = messageSection.getByRole('group', { name: 'Message header' })
    await expect(msgGroup).toHaveAttribute('data-variant', 'quiet')

    const subject = messageSection.getByRole('textbox', { name: 'Subject', exact: true })
    const subjectRow = subject.locator('xpath=ancestor::*[@data-slot="field-row"][1]')
    await expect(subjectRow).toHaveAttribute('data-layout', 'fill')
    const subjectLabel = subjectRow.locator('[data-slot="field-row-label"]')
    expect(await subjectLabel.evaluate((el) => el.className)).toContain('w-16')
    expect(await subjectLabel.evaluate((el) => el.className)).toContain('text-ink-mute')
    const labelBox = (await subjectLabel.boundingBox())!
    const subjectBox = (await subject.boundingBox())!
    expect(Math.round(labelBox.width)).toBe(64)
    expect(subjectBox.x).toBeGreaterThan(labelBox.x + labelBox.width)

    await expect(subject).toHaveAttribute('data-variant', 'quiet')
    const subjectClass = await subject.evaluate((el) => el.className)
    expect(subjectClass).not.toContain('text-end')
    expect(subjectClass).not.toContain('px-0')

    const inlineInput = messageSection.getByRole('textbox', { name: 'Inline', exact: true })
    expect(await inlineInput.evaluate((el) => el.className)).toContain('text-end')

    const from = messageSection.getByRole('combobox', { name: 'From', exact: true })
    const fromClass = await from.evaluate((el) => el.className)
    expect(fromClass).toContain('justify-between')
    expect(fromClass).toContain('text-start')
    await expect(from).toHaveCSS('justify-content', 'space-between')

    // `To` fill row with `end` accessory keeps ChipsInput filling the rest and `Cc` at inline-end.
    const cc = messageSection.getByRole('button', { name: 'Cc', exact: true })
    const toControl = cc.locator('xpath=ancestor::*[@data-slot="field-row-control"][1]')
    const toChipsControl = toControl.locator('[data-slot="chips-control"]')
    expect(await toControl.evaluate((el) => el.firstElementChild?.className ?? '')).toContain('flex-1')
    expect(await toChipsControl.evaluate((el) => el.className)).toContain('ps-[calc(var(--pad-sm)_-_0.25rem)]')
    const toInput = toChipsControl.locator('input')
    const toInputClass = await toInput.evaluate((el) => el.className)
    expect(toInputClass).toContain('flex-1')
    expect(toInputClass).not.toContain('text-end')

    const toChipsBox = (await toChipsControl.boundingBox())!
    const ccBox = (await cc.boundingBox())!
    expect(ccBox.x).toBeGreaterThanOrEqual(toChipsBox.x + toChipsBox.width - 1)
    await cc.click()
    await expect(cc).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('cc:true')

    // Inline `Tags` row packs ChipsInput to the end with content-sized input.
    const tags = messageSection.getByRole('textbox', { name: 'Tags', exact: true })
    const tagsClass = await tags.evaluate((el) => el.className)
    expect(tagsClass).toContain('text-end')
    expect(tagsClass).toContain('field-sizing-content')
    expect(tagsClass).not.toContain('flex-1')
    const tagsControl = tags.locator('xpath=ancestor::*[@data-slot="chips-control"][1]')
    const tagsControlClass = await tagsControl.evaluate((el) => el.className)
    expect(tagsControlClass).toContain('justify-end')
    expect(tagsControlClass).toContain('pe-[calc(var(--pad-sm)_-_0.25rem)]')
  })

  await test.step('quiet FieldGroup renders flush inside Card without R4 surface conflicts and FieldDefaults cascades with overrides', async () => {
    const quietGroup = cardCascadeSection.getByRole('group', { name: 'Quiet metadata' })
    await expect(quietGroup).toHaveAttribute('data-variant', 'quiet')
    await expect(quietGroup).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(quietGroup).toHaveCSS('box-shadow', 'none')
    const quietGroupClass = await quietGroup.evaluate((el) => el.className)
    expect(quietGroupClass).toContain('bg-transparent')
    expect(quietGroupClass).not.toContain('shadow-xs')

    // Zero R4 nested surface conflicts on the page.
    const conflicts = await page.evaluate(() => {
      const handle = (window as unknown as { __sigridSurfaces?: { conflicts: () => readonly unknown[] } }).__sigridSurfaces
      return handle ? handle.conflicts().length : 0
    })
    expect(conflicts).toBe(0)

    const quietSelect = cardCascadeSection.getByRole('combobox', { name: 'Metadata place', exact: true })
    await expect(quietSelect).toHaveAttribute('data-variant', 'quiet')
    expect(await quietSelect.evaluate((el) => el.className)).toContain('pe-0')
    await expect(quietSelect).toHaveCSS('padding-right', '0px')

    const flushNotes = cardCascadeSection.getByRole('textbox', { name: 'Metadata notes', exact: true })
    expect(await flushNotes.evaluate((el) => el.className)).toContain('px-0')
    await expect(flushNotes).toHaveCSS('padding-left', '0px')
    await expect(flushNotes).toHaveCSS('padding-right', '0px')

    // `FieldDefaults variant="quiet"` cascades into `FormField`, overridden by `FormField variant="soft"` and explicit `outline`.
    const inheritedQuiet = cardCascadeSection.getByRole('textbox', { name: 'Inherited quiet', exact: true })
    const formFieldSoft = cardCascadeSection.getByRole('combobox', { name: 'FormField soft', exact: true })
    const overrideOutline = cardCascadeSection.getByRole('textbox', { name: 'Override outline', exact: true })
    await expect(inheritedQuiet).toHaveAttribute('data-variant', 'quiet')
    await expect(formFieldSoft).toHaveAttribute('data-variant', 'soft')
    expect(await overrideOutline.getAttribute('data-variant')).toBeNull()
  })

  await test.step('soft and quiet variants across all 8 fields, Select quiet edge="start" and InputGroup parts work', async () => {
    const softControls = [
      softSection.getByRole('textbox', { name: 'Soft input', exact: true }),
      softSection.getByRole('textbox', { name: 'Soft notes', exact: true }),
      softSection.getByRole('combobox', { name: 'Soft select', exact: true }),
      softSection.getByRole('button', { name: 'Soft search', exact: true }),
      softSection.getByRole('button', { name: 'Soft date', exact: true }),
      softSection.getByRole('combobox', { name: 'Soft combo', exact: true }),
    ]
    for (const control of softControls) {
      await expect(control).toHaveAttribute('data-variant', 'soft')
      await expect(control).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
      await expect(control).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      const cls = await control.evaluate((el) => el.className)
      expect(cls).toContain('bg-ink/6')
      expect(cls).toContain('border-transparent')
    }

    // All single-line pickers carry coarse-pointer 44px height parity class.
    for (const picker of [
      softSection.getByRole('combobox', { name: 'Soft select', exact: true }),
      softSection.getByRole('button', { name: 'Soft search', exact: true }),
      softSection.getByRole('button', { name: 'Soft date', exact: true }),
      softSection.getByRole('combobox', { name: 'Soft combo', exact: true }),
    ]) {
      expect(await picker.evaluate((el) => el.className)).toContain('pointer-coarse:min-h-11')
    }

    const softChipsControl = softSection.getByRole('textbox', { name: 'Soft labels', exact: true }).locator('xpath=ancestor::*[@data-slot="chips-control"][1]')
    await expect(softChipsControl).toHaveAttribute('data-variant', 'soft')
    await expect(softChipsControl).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect(await softChipsControl.evaluate((el) => el.className)).toContain('pointer-coarse:min-h-11')

    const softGroupWrapper = softSection.getByRole('textbox', { name: 'Soft group', exact: true }).locator('xpath=ancestor::*[@data-slot="input-group"][1]')
    await expect(softGroupWrapper).toHaveAttribute('data-variant', 'soft')
    await expect(softGroupWrapper).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect(await softGroupWrapper.evaluate((el) => el.className)).toContain('bg-ink/6')

    // Quiet Input and quiet Select `edge="start"` vs outlined `edge="start"`.
    const quietInput = quietSection.getByRole('textbox', { name: 'Quiet input', exact: true })
    await expect(quietInput).toHaveAttribute('data-variant', 'quiet')
    await expect(quietInput).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
    await expect(quietInput).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    const statusEdge = quietSection.getByRole('combobox', { name: 'Status edge', exact: true })
    const outlinedEdge = quietSection.getByRole('combobox', { name: 'Outlined edge', exact: true })
    await expect(statusEdge).toHaveAttribute('data-edge', 'start')
    expect(await statusEdge.evaluate((el) => el.className)).toContain('-ms-[calc(var(--pad-sm)_+_1px)]')
    expect(await outlinedEdge.getAttribute('data-edge')).toBeNull()
    const statusBox = (await statusEdge.boundingBox())!
    const outlinedBox = (await outlinedEdge.boundingBox())!
    expect(statusBox.x).toBeLessThan(outlinedBox.x - 8)

    // InputGroup `start` icon button + `end` pills + `disabled` propagation.
    const filtersBtn = inputGroupSection.getByRole('button', { name: 'Filters', exact: true })
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'true')
    await filtersBtn.click()
    await expect(filtersBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('filters:false')

    const pills = inputGroupSection.getByRole('group', { name: 'Search in' })
    expect(await pills.evaluate((el) => el.closest('[data-slot="input-group-end"]') !== null)).toBe(true)
    await expect(pills.getByRole('button', { name: 'Name', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await pills.getByRole('button', { name: 'Content', exact: true }).click()
    await expect(pills.getByRole('button', { name: 'Content', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('searchIn:content')

    const toggleDisabled = inputGroupSection.getByRole('button', { name: 'Toggle find disabled', exact: true })
    await toggleDisabled.click()
    await expect(pills.getByRole('button', { name: 'Name', exact: true })).toBeDisabled()
    await expect(inputGroupSection.locator('[data-slot="input-group-start"]')).toHaveCount(0)
    await toggleDisabled.click()
    await expect(pills.getByRole('button', { name: 'Name', exact: true })).toBeEnabled()
    await expect(inputGroupSection.locator('[data-slot="input-group-start"]')).toHaveCount(1)
  })

  await test.step('SearchableSelect and Select inside FieldRow keep popup search input outlined and mount bottom-sheet classes', async () => {
    const projectBtn = pickersSection.getByRole('button', { name: 'Project', exact: true })
    await expect(projectBtn).toHaveAttribute('data-variant', 'quiet')
    await projectBtn.click()

    const searchInput = page.getByRole('combobox', { name: 'Search options', exact: true })
    await expect(searchInput).toBeVisible()
    // Popup search box stays outlined even inside a quiet FieldRow.
    expect(await searchInput.getAttribute('data-variant')).toBeNull()
    expect(await searchInput.evaluate((el) => el.className)).toContain('border-input')
    await expect(searchInput).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    const searchContent = page.locator('[data-slot="searchable-select-content"]')
    expect(await searchContent.evaluate((el) => el.parentElement?.className ?? '')).toContain('max-md:pointer-coarse:bottom-0!')
    expect(await searchContent.evaluate((el) => el.className)).toContain('max-md:pointer-coarse:w-full!')

    await page.keyboard.press('Escape')
    await expect(searchContent).toBeHidden()
    await expect(projectBtn).toBeFocused()

    const repeatSelect = pickersSection.getByRole('combobox', { name: 'Repeat', exact: true })
    await expect(repeatSelect).toHaveAttribute('data-variant', 'quiet')
    await repeatSelect.click()
    const selectListbox = page.locator('[data-slot="select-content"][role="listbox"]')
    await expect(selectListbox).toBeVisible()
    expect(await selectListbox.evaluate((el) => el.parentElement?.className ?? '')).toContain('max-md:pointer-coarse:bottom-0!')
    expect(await selectListbox.evaluate((el) => el.className)).toContain('max-md:pointer-coarse:w-full!')
    await selectListbox.getByRole('option', { name: 'Work', exact: true }).click()
    await expect(selectListbox).toBeHidden()
    await expect(telemetry).toContainText('repeat:work')
  })

  await test.step('FormField errorKey increments trigger data-error-recoil, data-error-motion and reject bridge event', async () => {
    const formField = recoilSection.locator('[data-slot="field"]')
    const revalidateBtn = recoilSection.getByRole('button', { name: 'Re-validate', exact: true })
    await expect(recoilSection.getByRole('alert')).toHaveText('Invalid email')
    expect(await formField.getAttribute('data-error-recoil')).toBeNull()

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await waitFrames(page, 2)

    await formField.evaluate((el) => {
      const seen = { recoil: false, motion: false }
      ;(window as unknown as { __sigridRecoilSeen?: typeof seen }).__sigridRecoilSeen = seen
      const obs = new MutationObserver(() => {
        if (el.hasAttribute('data-error-recoil')) seen.recoil = true
        if (el.hasAttribute('data-error-motion')) seen.motion = true
      })
      obs.observe(el, { attributes: true, attributeFilter: ['data-error-recoil', 'data-error-motion'] })
      ;(window as unknown as { __sigridRecoilObs?: MutationObserver }).__sigridRecoilObs = obs
    })

    await clearInteractionEvents(page)
    await revalidateBtn.click()
    await expect(telemetry).toContainText('recoilKey:1')

    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __sigridRecoilSeen?: { recoil: boolean; motion: boolean } }).__sigridRecoilSeen),
      )
      .toEqual({ recoil: true, motion: true })

    // Recoil clears automatically after RECOIL_MS (220ms) and emits reject interaction event.
    await expect(formField).not.toHaveAttribute('data-error-recoil', '')
    const events = await getInteractionEvents(page)
    expect(events.some((e) => e.kind === 'reject' && e.tone === 'reject' && e.label === 'Email')).toBe(true)

    // Under reducedMotion: 'reduce', `data-error-recoil` still fires while `data-error-motion` stays off.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
    await page.evaluate(() => {
      const seen = (window as unknown as { __sigridRecoilSeen?: { recoil: boolean; motion: boolean } }).__sigridRecoilSeen
      if (seen) {
        seen.recoil = false
        seen.motion = false
      }
    })
    await revalidateBtn.click()
    await expect(telemetry).toContainText('recoilKey:2')
    await expect
      .poll(async () =>
        page.evaluate(() => (window as unknown as { __sigridRecoilSeen?: { recoil: boolean; motion: boolean } }).__sigridRecoilSeen),
      )
      .toEqual({ recoil: true, motion: false })
    await expect(formField).not.toHaveAttribute('data-error-recoil', '')

    await page.evaluate(() => {
      const host = window as unknown as { __sigridRecoilObs?: MutationObserver; __sigridRecoilSeen?: unknown }
      host.__sigridRecoilObs?.disconnect()
      delete host.__sigridRecoilObs
      delete host.__sigridRecoilSeen
    })
  })

  await test.step('A folded group preserves a draft and reveals an invalid row until corrected', async () => {
    const fold = stage.getByRole('button', { name: /Export details/ })
    const field = stage.getByRole('textbox', { name: 'File name' })
    const validation = stage.getByRole('button', { name: 'Toggle export error' })
    await expect(fold).toContainText('PDF')
    await fold.press('Enter')
    await expect(fold).not.toContainText('PDF')
    await field.fill('Report 23')
    await fold.click()
    await expect(field).toBeHidden()
    await validation.click()
    await expect(field).toHaveValue('Report 23')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(fold).toBeDisabled()
    await validation.click()
    await expect(fold).toBeEnabled()
    await expect(field).toBeVisible()
    await fold.click()
    await expect(fold).toHaveAttribute('aria-expanded', 'false')
  })

  await test.step('RTL mirroring, container resizing [720, 360, 240] and light/dark/RTL audit pass cleanly', async () => {
    await setBenchState(page, { dir: 'rtl' })
    const subjectRow = messageSection.getByRole('textbox', { name: 'Subject', exact: true }).locator('xpath=ancestor::*[@data-slot="field-row"][1]')
    const labelBoxRtl = (await subjectRow.locator('[data-slot="field-row-label"]').boundingBox())!
    const inputBoxRtl = (await messageSection.getByRole('textbox', { name: 'Subject', exact: true }).boundingBox())!
    expect(labelBoxRtl.x).toBeGreaterThan(inputBoxRtl.x)
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('place:work')
        await expect(telemetry).toContainText('repeat:work')
        await expect(telemetry).toContainText('searchIn:content')
        await expect(telemetry).toContainText('recoilKey:2')
      },
    })
  })

  assertNoErrors()
})

test.describe('FormField and FieldGroup on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('44px coarse-pointer height parity, phone bottom sheets for row pickers, tap interactions and mobile audit pass', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'form-field')
    const telemetry = stage.getByTestId('form-field-telemetry')
    const softSection = stage.getByTestId('soft-variants')
    const pickersSection = stage.getByTestId('pickers-section')
    const inputGroupSection = stage.getByTestId('input-group-parts')

    await test.step('all single-line fields, pickers, ChipsInput and InputGroup share real >= 44px touch height parity', async () => {
      const singleLineTargets = [
        softSection.getByRole('textbox', { name: 'Soft input', exact: true }),
        softSection.getByRole('combobox', { name: 'Soft select', exact: true }),
        softSection.getByRole('button', { name: 'Soft search', exact: true }),
        softSection.getByRole('button', { name: 'Soft date', exact: true }),
        softSection.getByRole('combobox', { name: 'Soft combo', exact: true }),
        softSection.getByRole('textbox', { name: 'Soft labels', exact: true }).locator('xpath=ancestor::*[@data-slot="chips-control"][1]'),
        softSection.getByRole('textbox', { name: 'Soft group', exact: true }).locator('xpath=ancestor::*[@data-slot="input-group"][1]'),
        pickersSection.getByRole('button', { name: 'Project', exact: true }),
        pickersSection.getByRole('combobox', { name: 'Repeat', exact: true }),
      ]
      for (const target of singleLineTargets) {
        const box = (await target.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(43.5)
      }
    })

    await test.step('SearchableSelect and Select inside FieldRow open as full-width bottom sheets and commit via tap', async () => {
      const projectBtn = pickersSection.getByRole('button', { name: 'Project', exact: true })
      await projectBtn.tap()

      const searchContent = page.locator('[data-slot="searchable-select-content"]')
      await expect(searchContent).toBeVisible()
      const searchPositioner = page.locator('[data-slot="searchable-select-positioner"]')
      await expect(searchPositioner).toHaveCSS('position', 'fixed')

      const searchSheetBox = (await searchContent.boundingBox())!
      expect(searchSheetBox.x).toBeGreaterThanOrEqual(0)
      expect(searchSheetBox.width).toBeGreaterThanOrEqual(380)
      expect(searchSheetBox.x + searchSheetBox.width).toBeLessThanOrEqual(391)
      expect(searchSheetBox.y + searchSheetBox.height).toBeGreaterThanOrEqual(835)
      expect(searchSheetBox.y + searchSheetBox.height).toBeLessThanOrEqual(845)
      await expectNoHorizontalOverflow(searchContent)

      // Search input inside the bottom sheet stays outlined.
      const searchInput = searchContent.getByRole('combobox', { name: 'Search options', exact: true })
      expect(await searchInput.getAttribute('data-variant')).toBeNull()
      await searchContent.getByRole('option', { name: 'Work', exact: true }).tap()
      await expect(searchContent).toBeHidden()
      await expect(telemetry).toContainText('project:work')

      const repeatSelect = pickersSection.getByRole('combobox', { name: 'Repeat', exact: true })
      await repeatSelect.tap()
      const selectListbox = page.locator('[data-slot="select-content"][role="listbox"]')
      await expect(selectListbox).toBeVisible()
      const selectPositioner = page.locator('[data-slot="select-positioner"]').filter({ has: selectListbox })
      await expect(selectPositioner).toHaveCSS('position', 'fixed')

      const selectSheetBox = (await selectListbox.boundingBox())!
      expect(selectSheetBox.x).toBeGreaterThanOrEqual(0)
      expect(selectSheetBox.width).toBeGreaterThanOrEqual(380)
      expect(selectSheetBox.x + selectSheetBox.width).toBeLessThanOrEqual(391)
      expect(selectSheetBox.y + selectSheetBox.height).toBeGreaterThanOrEqual(835)
      expect(selectSheetBox.y + selectSheetBox.height).toBeLessThanOrEqual(845)
      await expectNoHorizontalOverflow(selectListbox)

      await selectListbox.getByRole('option', { name: 'Work', exact: true }).tap()
      await expect(selectListbox).toBeHidden()
      await expect(telemetry).toContainText('repeat:work')

      // Tap interaction on InputGroup pills.
      await inputGroupSection.getByRole('button', { name: 'Content', exact: true }).tap()
      await expect(telemetry).toContainText('searchIn:content')
    })

    await test.step('mobile overflow and touch audit pass in light LTR, dark LTR and dark RTL', async () => {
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
    })

    assertNoErrors()
  })
})
