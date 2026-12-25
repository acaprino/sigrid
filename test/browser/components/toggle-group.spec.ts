// Per-component Playwright E2E suite for `ToggleGroup` and `ToggleGroupItem` (single-choice non-deselectable
// selection, icons + labels, disabled item skipping, roving focus arrows + Space/Enter activation, sliding
// `animated` pill, compact inline `FieldRow` wiring, `fill` auto-stacking to vertical orientation, non-`fill`
// `data-fit="scroll"` + `keepInSight`, RTL arrow mirroring, `[720, 360, 240]` resizing, and touch mobile audit).
import { expect, test, type Locator } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

/** Verifies the sliding `[data-slot="highlight"]` pill inside an active item matches its layout box. */
async function expectHighlightMatchesItem(item: Locator): Promise<void> {
  const highlight = item.locator('[data-slot="highlight"]')
  await expect(highlight).toHaveCount(1)
  await expect
    .poll(async () => {
      const [itemBox, hlBox] = await Promise.all([item.boundingBox(), highlight.boundingBox()])
      if (!itemBox || !hlBox) return false
      return (
        Math.abs(hlBox.x - itemBox.x) <= 1.5 &&
        Math.abs(hlBox.y - itemBox.y) <= 1.5 &&
        Math.abs(hlBox.width - itemBox.width) <= 1.5 &&
        Math.abs(hlBox.height - itemBox.height) <= 1.5
      )
    })
    .toBe(true)
}

test('ToggleGroup single-choice behavior, keyboard, disabled, sliding pill, fill stacking, scroll fit, RTL and resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'toggle-group', { motion: 'premium' })
  const telemetry = stage.getByTestId('toggle-group-telemetry')

  const periodSection = stage.getByTestId('period-section')
  const periodGroup = periodSection.getByRole('group', { name: 'Reporting period', exact: true })
  const dayItem = periodGroup.getByRole('button', { name: 'Day', exact: true })
  const weekItem = periodGroup.getByRole('button', { name: 'Week', exact: true })
  const yearItem = periodGroup.getByRole('button', { name: 'Year', exact: true })

  const viewSection = stage.getByTestId('view-section')
  const viewGroup = viewSection.getByRole('group', { name: 'Workspace view', exact: true })
  const backlogItem = viewGroup.getByRole('button', { name: 'Backlog', exact: true })
  const kanbanItem = viewGroup.getByRole('button', { name: 'Kanban', exact: true })
  const lockedItem = viewGroup.getByRole('button', { name: 'Locked', exact: true })
  const scheduleItem = viewGroup.getByRole('button', { name: 'Schedule', exact: true })

  const priorityGroup = stage.getByTestId('field-row-section').getByRole('group', { name: 'Priority', exact: true })
  const lowPriority = priorityGroup.getByRole('button', { name: 'Low', exact: true })
  const medPriority = priorityGroup.getByRole('button', { name: 'Med', exact: true })
  const highPriority = priorityGroup.getByRole('button', { name: 'High', exact: true })

  await test.step('single-choice pointer selection keeps active item pressed, blocks disabled item, renders icons and wires FieldRow compact layout', async () => {
    // Default fit-content group starts on `Week`; clicking already-pressed `Week` is a no-op (never turns off).
    await expect(periodGroup).toHaveAttribute('data-orientation', 'horizontal')
    await expect(weekItem).toHaveAttribute('aria-pressed', 'true')
    await expect(weekItem).toHaveAttribute('data-state', 'on')
    await expect(dayItem).toHaveAttribute('aria-pressed', 'false')
    await expect(dayItem).toHaveAttribute('data-state', 'off')

    await weekItem.click()
    await expect(weekItem).toHaveAttribute('aria-pressed', 'true')
    await expect(weekItem).toHaveAttribute('data-state', 'on')
    await expect(telemetry).toContainText('period:week periodChanges:0')

    // Clicking another item switches selection cleanly, and external controlled reset restores `Week`.
    await dayItem.click()
    await expect(dayItem).toHaveAttribute('aria-pressed', 'true')
    await expect(dayItem).toHaveAttribute('data-state', 'on')
    await expect(weekItem).toHaveAttribute('aria-pressed', 'false')
    await expect(weekItem).toHaveAttribute('data-state', 'off')
    await expect(telemetry).toContainText('period:day periodChanges:1')

    await periodSection.getByRole('button', { name: 'Reset period', exact: true }).click()
    await expect(weekItem).toHaveAttribute('aria-pressed', 'true')
    await expect(dayItem).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('period:week periodChanges:1')

    // `fill` group stretches across the stage with equal item widths on desktop and renders leading icons.
    await expect(viewGroup).toHaveAttribute('data-orientation', 'horizontal')
    await expect(viewGroup).not.toHaveAttribute('data-fit', /.+/)
    await expect(backlogItem.locator('[data-icon="tasks"]')).toHaveCount(1)
    await expect(kanbanItem.locator('[data-icon="column"]')).toHaveCount(1)
    await expect(lockedItem.locator('[data-icon="lock"]')).toHaveCount(1)
    await expect(scheduleItem.locator('[data-icon="calendarDays"]')).toHaveCount(1)

    const [backlogBox, kanbanBox, scheduleBox] = await Promise.all([
      backlogItem.boundingBox(),
      kanbanItem.boundingBox(),
      scheduleItem.boundingBox(),
    ])
    expect(Math.abs(backlogBox!.y - scheduleBox!.y)).toBeLessThan(4)
    expect(Math.abs(backlogBox!.width - kanbanBox!.width)).toBeLessThanOrEqual(2)
    expect(Math.abs(kanbanBox!.width - scheduleBox!.width)).toBeLessThanOrEqual(2)

    // Disabled item ignores pointer click even with `{ force: true }` and cannot take focus.
    await expect(lockedItem).toBeDisabled()
    await expect(lockedItem).toHaveAttribute('data-disabled', '')
    await lockedItem.click({ force: true })
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'true')
    await expect(lockedItem).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('view:backlog viewChanges:0')

    await lockedItem.evaluate((el: HTMLButtonElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(lockedItem).not.toBeFocused()

    await scheduleItem.click()
    await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('view:schedule viewChanges:1')

    // Re-clicking already-active `Schedule` stays pressed.
    await scheduleItem.click()
    await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:schedule viewChanges:1')

    // Inline `FieldRow` wires accessible description and compact side padding.
    await expect(priorityGroup).toHaveAccessibleDescription('Sets default triage urgency.')
    // A group is named by its `aria-label`: the visible label has no `for` that points at nothing.
    await expect(stage.locator('[data-slot="field-row-label"]', { hasText: 'Priority' })).not.toHaveAttribute('for')
    await expect(medPriority).toHaveAttribute('aria-pressed', 'true')
    const [periodPad, compactPad] = await Promise.all([
      dayItem.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft)),
      lowPriority.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft)),
    ])
    expect(compactPad).toBeLessThan(periodPad)

    await highPriority.click()
    await expect(highPriority).toHaveAttribute('aria-pressed', 'true')
    await expect(medPriority).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('priority:high')
  })

  await test.step('keyboard arrows rove focus skipping disabled items, Space/Enter activate, and dir="rtl" mirrors order and arrows', async () => {
    await backlogItem.click()
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'true')
    await backlogItem.focus()
    await expect(backlogItem).toBeFocused()

    // Arrows move focus only without changing selection until Space or Enter is pressed.
    await page.keyboard.press('ArrowRight')
    await expect(kanbanItem).toBeFocused()
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'true')
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'false')

    await page.keyboard.press('Space')
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'true')
    await expect(kanbanItem).toHaveAttribute('data-state', 'on')
    await expect(telemetry).toContainText('view:kanban viewChanges:3')

    // Pressing Space on the already-pressed item keeps it selected (non-deselectable).
    await page.keyboard.press('Space')
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:kanban viewChanges:3')

    // ArrowRight skips disabled `Locked` -> focuses `Schedule`; Enter activates it.
    await page.keyboard.press('ArrowRight')
    await expect(scheduleItem).toBeFocused()
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Enter')
    await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:schedule viewChanges:4')

    // Loop focus around ends and verify Home/End keys.
    await page.keyboard.press('ArrowRight')
    await expect(backlogItem).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(scheduleItem).toBeFocused()
    await page.keyboard.press('Home')
    await expect(backlogItem).toBeFocused()
    await page.keyboard.press('End')
    await expect(scheduleItem).toBeFocused()

    // RTL reverses visual geometry and swaps horizontal arrow keys via Sigrid's capture shim.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)

    const [rtlBacklog, rtlKanban, rtlSchedule] = await Promise.all([
      backlogItem.boundingBox(),
      kanbanItem.boundingBox(),
      scheduleItem.boundingBox(),
    ])
    expect(Math.abs(rtlBacklog!.y - rtlSchedule!.y)).toBeLessThan(4)
    expect(rtlBacklog!.x).toBeGreaterThan(rtlKanban!.x)
    expect(rtlKanban!.x).toBeGreaterThan(rtlSchedule!.x)

    await backlogItem.focus()
    await page.keyboard.press('Space')
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'true')

    // In RTL, ArrowLeft advances forward (Backlog -> Kanban -> skips disabled Locked -> Schedule).
    await page.keyboard.press('ArrowLeft')
    await expect(kanbanItem).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(scheduleItem).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')

    // In RTL, ArrowRight moves backward (Schedule -> skips disabled Locked -> Kanban -> Backlog).
    await page.keyboard.press('ArrowRight')
    await expect(kanbanItem).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(backlogItem).toBeFocused()
    await page.keyboard.press('Space')
    await expect(backlogItem).toHaveAttribute('aria-pressed', 'true')

    await setBenchState(page, { dir: 'ltr' })

    // A group with every item disabled is no Tab stop: the keys pass over it in both directions.
    const locked = stage.getByRole('group', { name: 'Locked scope' })
    await expect(locked).toHaveAttribute('tabindex', '-1')
    await expect(stage.getByRole('group', { name: 'Workspace view' })).not.toHaveAttribute('tabindex', '-1')
    for (const key of ['Tab', 'Shift+Tab']) {
      await backlogItem.focus()
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(key)
        expect(await locked.evaluate((el) => el === document.activeElement || el.contains(document.activeElement))).toBe(false)
      }
    }

    // Tab enters on the chosen item, forward and back, and leaves in one stop; with the keys the focus moves from there.
    await expect(weekItem).toHaveAttribute('aria-pressed', 'true')
    const reset = periodSection.getByRole('button').and(periodSection.locator(':not([data-slot="toggle-group-item"])')).first()
    await reset.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(weekItem).toBeFocused()
    await expect(weekItem).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('ArrowRight')
    await expect(yearItem).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(reset).toBeFocused()
    await expect(highPriority).toHaveAttribute('aria-pressed', 'true')
    await stage.getByRole('group', { name: 'Workspace view' }).getByRole('button', { name: 'Schedule', exact: true }).focus()
    for (let i = 0; i < 8 && !(await priorityGroup.evaluate((el) => el.contains(document.activeElement))); i++) await page.keyboard.press('Tab')
    await expect(highPriority).toBeFocused()

    // The ring of a focused item that is not the chosen one comes over the chosen sheet beside it; the chosen item
    // gets no stacking order of its own (it hosts the sliding pill).
    const ringItems = stage.getByTestId('view-section').locator('[data-slot="toggle-group-item"]')
    const offItem = ringItems.and(stage.locator('[data-state="off"]')).first()
    await offItem.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    const focusedItem = stage.getByTestId('view-section').locator('[data-slot="toggle-group-item"]:focus-visible')
    await expect(focusedItem).toHaveCount(1)
    if ((await focusedItem.getAttribute('data-state')) === 'on') await page.keyboard.press('ArrowRight')
    const ringed = stage.getByTestId('view-section').locator('[data-slot="toggle-group-item"]:focus-visible')
    if ((await ringed.getAttribute('data-state')) === 'off') await expect(ringed).toHaveCSS('z-index', '10')
    await expect(ringItems.and(stage.locator('[data-state="on"]')).first()).toHaveCSS('z-index', 'auto')

    // The words of an item that is not chosen darken under the pointer, also where the chrome repaints them (Lume).
    for (const [theme, scheme] of [['base', 'light'], ['lume', 'light'], ['kinetic', 'dark']] as const) {
      await setBenchState(page, { theme, scheme, motion: 'off' })
      const { rest, hover, press } = await pointerLooks(dayItem)
      expect(hover.ink, `${theme} hover`).not.toBe(rest.ink)
      expect(press.fill, `${theme} press`).not.toBe(hover.fill)
    }
    await setBenchState(page, { motion: 'premium' })

    // Under the quiet chrome in dark the chosen sheet is lighter than its track and carries a hairline.
    for (const theme of ['ashfall', 'velina'] as const) {
      await setBenchState(page, { theme, scheme: 'dark' })
      const sheet = await stage.getByTestId('view-section').locator('[data-slot="toggle-group-item"][data-state="on"]').evaluate((el) => {
        const mark = el.querySelector('[data-slot="highlight"]') ?? el
        // The ground under the track: the first ancestor that paints an opaque colour.
        let ground = 'rgb(0, 0, 0)'
        for (let node = el.parentElement!.parentElement; node; node = node.parentElement) {
          const color = getComputedStyle(node).backgroundColor
          if (!/(?:, 0\)|\/ 0\)|transparent)$/.test(color)) { ground = color; break }
        }
        return { fill: getComputedStyle(mark).backgroundColor, edge: getComputedStyle(mark).boxShadow, track: getComputedStyle(el.parentElement!).backgroundColor, ground }
      })
      expect(sheet.edge).not.toBe('none')
      // Both stand over the same ground: the sheet clearly lighter than the track's own wash.
      const lift = (await contrastOf(page, sheet.fill, sheet.ground)) / (await contrastOf(page, sheet.track, sheet.ground))
      expect(lift).toBeGreaterThanOrEqual(1.2)
    }
    await setBenchState(page, { theme: 'base', scheme: 'light' })
  })

  await test.step('animated sliding pill respects reduced motion and tracks selection and [720, 360, 240] resizing', async () => {
    await expect(periodGroup.locator('[data-slot="highlight"]')).toHaveCount(0)
    await expect(viewGroup.locator('[data-slot="highlight"]')).toHaveCount(0)

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(periodGroup.locator('[data-slot="highlight"]')).toHaveCount(1)
    await expectHighlightMatchesItem(weekItem)
    await expect(viewGroup.locator('[data-slot="highlight"]')).toHaveCount(1)
    await expectHighlightMatchesItem(backlogItem)

    // Switch to `Day` first, then do a realistic held press onto `Year` across `Week`:
    // the pill must glide monotonically without X reversal, height ballooning, or item stacking context covering `Week`.
    await dayItem.click()
    await expectHighlightMatchesItem(dayItem)
    const yearBox = (await yearItem.boundingBox())!
    await page.mouse.move(yearBox.x + yearBox.width / 2, yearBox.y + yearBox.height / 2)
    await periodGroup.evaluate((el) => {
      const frames: { x: number; h: number }[] = []
      let active = true
      ;(window as unknown as { __stopTgPill?: () => { x: number; h: number }[] }).__stopTgPill = () => ((active = false), frames)
      const tick = () => {
        const hl = el.querySelector('[data-slot="highlight"]')
        if (hl) {
          const r = hl.getBoundingClientRect()
          frames.push({ x: r.x, h: r.height })
        }
        if (active) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.mouse.down()
    await page.waitForTimeout(80)
    const heldStyle = await yearItem.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { isolation: cs.isolation, scale: cs.scale, zIndex: cs.zIndex }
    })
    expect(heldStyle).toEqual({ isolation: 'auto', scale: 'none', zIndex: 'auto' })
    await page.mouse.up()
    await page.waitForTimeout(360)
    const tgFrames = await page.evaluate(() => (window as unknown as { __stopTgPill: () => { x: number; h: number }[] }).__stopTgPill())
    expect(tgFrames.length).toBeGreaterThan(4)
    for (let i = 1; i < tgFrames.length; i += 1) {
      expect(tgFrames[i]!.x, 'ToggleGroup pill must not jerk backward on release').toBeGreaterThanOrEqual(tgFrames[i - 1]!.x - 0.25)
      expect(tgFrames[i]!.h, 'ToggleGroup pill must not balloon taller than item').toBeLessThanOrEqual(yearBox.height + 0.5)
    }
    expect(Math.max(...tgFrames.map((f) => f.x))).toBeLessThanOrEqual(yearBox.x + 0.75)
    await expect(yearItem).toHaveAttribute('aria-pressed', 'true')
    await expect(weekItem.locator('[data-slot="highlight"]')).toHaveCount(0)
    await expectHighlightMatchesItem(yearItem)

    await kanbanItem.click()
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'true')
    await expectHighlightMatchesItem(kanbanItem)

    // Resize `[720, 360, 240]`: `fill` group stays horizontal at 720px and auto-stacks (`data-fit="stack"`) at 360px/240px.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expectHighlightMatchesItem(yearItem)
      await expectHighlightMatchesItem(kanbanItem)

      if (width === 720) {
        await expect(viewGroup).not.toHaveAttribute('data-fit', /.+/)
        await expect(viewGroup).toHaveAttribute('data-orientation', 'horizontal')
      } else {
        await expect(viewGroup).toHaveAttribute('data-fit', 'stack')
        await expect(viewGroup).toHaveAttribute('data-orientation', 'vertical')
        const [bBox, kBox] = await Promise.all([backlogItem.boundingBox(), kanbanItem.boundingBox()])
        expect(kBox!.y).toBeGreaterThan(bBox!.y + 8)
      }
    }

    // While stacked vertically at 240px, ArrowDown/ArrowUp navigate vertically skipping disabled `Locked`.
    await kanbanItem.focus()
    await page.keyboard.press('ArrowDown')
    await expect(scheduleItem).toBeFocused()
    await page.keyboard.press('Space')
    await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')
    await expectHighlightMatchesItem(scheduleItem)
    await page.keyboard.press('ArrowUp')
    await expect(kanbanItem).toBeFocused()

    // Non-`fill` wide group activates `data-fit="scroll"` + `data-scroll-shade="x"` and scrolls chosen item into view.
    const wideToggle = periodSection.getByRole('button', { name: 'Wide scroll group', exact: true })
    await wideToggle.click()
    const wideSection = stage.getByTestId('wide-scroll-section')
    const wideGroup = wideSection.getByRole('group', { name: 'Project milestone', exact: true })

    await expect(wideGroup).toHaveAttribute('data-fit', 'scroll')
    await expect(wideGroup).toHaveAttribute('data-scroll-shade', 'x')
    expect(await wideGroup.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)

    const winScrollBefore = await page.evaluate(() => window.scrollX)
    await wideSection.getByRole('button', { name: 'Select Archive', exact: true }).click()
    await expect(wideGroup.getByRole('button', { name: 'Archive', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => wideGroup.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    expect(await page.evaluate(() => window.scrollX)).toBe(winScrollBefore)
    await expectCleanAudit(page)

    // Widening back to 720px clears both `data-fit="scroll"` and `data-fit="stack"`.
    await setStageWidth(page, 720)
    await expect(wideGroup).not.toHaveAttribute('data-fit', /.+/)
    await expect(wideGroup).not.toHaveAttribute('data-scroll-shade', /.+/)
    await expect(viewGroup).not.toHaveAttribute('data-fit', /.+/)
    await expect(viewGroup).toHaveAttribute('data-orientation', 'horizontal')

    await wideToggle.click()
    await expect(stage.getByTestId('wide-scroll-section')).toHaveCount(0)
    await setStageWidth(page, null)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(periodGroup.locator('[data-slot="highlight"]')).toHaveCount(0)
    await expect(viewGroup.locator('[data-slot="highlight"]')).toHaveCount(0)
  })

  await test.step('expectResponsiveSweep preserves selections across [720, 360, 240], viewports, light/dark and RTL', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(yearItem).toHaveAttribute('aria-pressed', 'true')
        await expect(scheduleItem).toHaveAttribute('aria-pressed', 'true')
        await expect(highPriority).toHaveAttribute('aria-pressed', 'true')
      },
    })
  })

  assertNoErrors()
})

test.describe('ToggleGroup on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap toggling, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'toggle-group')
    const telemetry = stage.getByTestId('toggle-group-telemetry')

    const periodGroup = stage.getByTestId('period-section').getByRole('group', { name: 'Reporting period', exact: true })
    const dayItem = periodGroup.getByRole('button', { name: 'Day', exact: true })

    const viewGroup = stage.getByTestId('view-section').getByRole('group', { name: 'Workspace view', exact: true })
    const kanbanItem = viewGroup.getByRole('button', { name: 'Kanban', exact: true })

    const priorityGroup = stage.getByTestId('field-row-section').getByRole('group', { name: 'Priority', exact: true })
    const highPriority = priorityGroup.getByRole('button', { name: 'High', exact: true })

    await dayItem.tap()
    await expect(dayItem).toHaveAttribute('aria-pressed', 'true')
    await expect(dayItem).toHaveAttribute('data-state', 'on')
    await expect(telemetry).toContainText('period:day periodChanges:1')

    // Re-tapping active item stays pressed.
    await dayItem.tap()
    await expect(dayItem).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('period:day periodChanges:1')

    await kanbanItem.tap()
    await expect(kanbanItem).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('view:kanban viewChanges:1')

    await highPriority.tap()
    await expect(highPriority).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('priority:high')

    // Stacked, every pixel an item draws is its own: a press 3px inside its lower edge chooses it, not the next one.
    for (const theme of ['kinetic', 'base']) {
      await setBenchState(page, { theme })
      await expect(viewGroup).toHaveAttribute('data-fit', 'stack')
      for (const name of ['Backlog', 'Kanban']) {
        const item = viewGroup.getByRole('button', { name, exact: true })
        await item.scrollIntoViewIfNeeded()
        const box = (await item.boundingBox())!
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height - 3)
        await expect(item, `${theme} ${name}`).toHaveAttribute('aria-pressed', 'true')
      }
      // The track holds the pill of its first item: its corner is no rounder than the item's and the inset between them.
      const room = await viewGroup.evaluate((el) => {
        const item = el.firstElementChild!
        const corner = (node: Element) => Math.min(parseFloat(getComputedStyle(node).borderTopLeftRadius), node.getBoundingClientRect().height / 2)
        return corner(item) + (item.getBoundingClientRect().top - el.getBoundingClientRect().top) - corner(el)
      })
      expect(room, `${theme}: the corner of the track`).toBeGreaterThanOrEqual(-0.5)
    }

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

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
