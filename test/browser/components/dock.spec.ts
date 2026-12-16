// Per-component Playwright E2E suite for `Dock`:
// default layout (`Build`, `Notes`, `Log`), closable vs non-closable tabs (`aria-description`, `aria-keyshortcuts`,
// `[data-slot="dock-tab-close"]`, `Delete`/`Backspace` guard + focus handoff), right-click tab context menu
// (localized actions, `Split right`, `disableFloatingGroups` hiding `Float`), adding panels, saving/restoring
// `toJSON()` layouts, broken-layout fallback to `defaultLayout`, narrow-container collapse `[720, 360, 240]`, the
// wide proportions back after the tabs (also for a dock made narrow, a tab chosen while pressed, a group split while
// narrow, a panel with a most width, a gap between the groups), no switch told as a change, the other groups inert while
// one fills the dock, RTL,
// `expectResponsiveSweep`, and `390x844` touch mobile adaptivity (the list of the tabs past the edge pressed 44px).
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('Dock tabs, keyboard close guards, context menu, layout persistence, narrow collapse and RTL', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'dock')
  const telemetry = stage.getByTestId('dock-telemetry')
  const region = stage.getByRole('region', { name: 'Sessions', exact: true })

  await test.step('default layout renders Sessions region, tab ARIA contracts, tab switching and Delete/Backspace guards', async () => {
    await expect(region).toBeVisible()
    await expect(region).toHaveAttribute('data-slot', 'dock')
    await expect(region.locator('.dv-groupview')).toHaveCount(2)
    await expect(telemetry).toContainText('panels:build,log,notes')
    await expect(telemetry).toContainText('groups:2')
    await expect(telemetry).toContainText('defaults:1')

    // Notes is active in group 1 and Log is active in the right-split group 2.
    await expect(region.getByText('body of notes', { exact: true })).toHaveCount(1)
    await expect(region.getByText('body of notes', { exact: true })).toBeVisible()
    await expect(region.getByText('body of log', { exact: true })).toBeVisible()

    const buildTab = region.getByRole('tab', { name: 'Build', exact: true })
    const notesTab = region.getByRole('tab', { name: 'Notes', exact: true })
    const logTab = region.getByRole('tab', { name: 'Log', exact: true })
    await expect(buildTab).toBeVisible()
    await expect(notesTab).toBeVisible()
    await expect(logTab).toBeVisible()

    // Closable Build tab exposes close shortcut metadata and a non-button close slot; Notes (`closable: false`) exposes neither.
    await expect(buildTab).toHaveAttribute('aria-description', 'Close Build')
    await expect(buildTab).toHaveAttribute('aria-keyshortcuts', 'Delete Backspace')
    await expect(buildTab.locator('button')).toHaveCount(0)
    await expect(buildTab.locator('[data-slot="dock-tab-close"]')).toHaveAttribute('title', 'Close Build')
    await expect(notesTab.locator('[data-slot="dock-tab-close"]')).toHaveCount(0)
    await expect(notesTab).not.toHaveAttribute('aria-keyshortcuts', /.+/)

    // Clicking tabs switches the active panel in group 1.
    await buildTab.click()
    await expect(buildTab).toHaveAttribute('aria-selected', 'true')
    await expect(region.getByText('body of build', { exact: true })).toBeVisible()

    await notesTab.click()
    await expect(notesTab).toHaveAttribute('aria-selected', 'true')
    await expect(region.getByText('body of notes', { exact: true })).toBeVisible()

    // Non-closable Notes ignores Delete and Backspace while focused.
    await notesTab.focus()
    await expect(notesTab).toBeFocused()
    await page.keyboard.press('Delete')
    await page.keyboard.press('Backspace')
    await expect(notesTab).toHaveCount(1)
    await expect(notesTab).toBeVisible()

    // Closable Build closes on Delete and moves keyboard focus to Notes.
    await buildTab.focus()
    await expect(buildTab).toBeFocused()
    await page.keyboard.press('Delete')
    await expect(buildTab).toHaveCount(0)
    await expect(notesTab).toBeFocused()
    await expect(telemetry).toContainText('panels:log,notes')

    // Restore default 3-panel layout before testing tab context menu actions.
    await stage.getByRole('button', { name: 'Reset layout', exact: true }).click()
    await expect(region.getByRole('tab', { name: 'Build', exact: true })).toBeVisible()
    await expect(region.locator('.dv-groupview')).toHaveCount(2)
    await expect(telemetry).toContainText('panels:build,log,notes')
  })

  await test.step('tab context menu shows localized actions, Split right creates a new group, and disableFloatingGroups hides Float', async () => {
    const buildTab = region.getByRole('tab', { name: 'Build', exact: true })
    const notesTab = region.getByRole('tab', { name: 'Notes', exact: true })
    const menu = region.locator('.dv-context-menu[role="menu"]')

    // Group header bar exposes Float while floating groups are enabled.
    expect(await region.getByRole('button', { name: 'Float', exact: true }).count()).toBeGreaterThan(0)

    // Right-click on Build opens the localized tab context menu.
    await buildTab.click({ button: 'right' })
    await expect(menu).toBeVisible()
    for (const label of [
      'Close Build',
      'Close the others',
      'Close all',
      'Move to',
      'Split right',
      'Split below',
      'Fill the dock with this group',
      'Float',
    ]) {
      await expect(menu.getByRole('menuitem', { name: label, exact: true })).toBeVisible()
    }
    // Notes is non-closable, so Close the others is disabled.
    await expect(menu.getByRole('menuitem', { name: 'Close the others', exact: true })).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    // Triggering Split right puts Build into its own group (2 -> 3 groups).
    await menu.getByRole('menuitem', { name: 'Split right', exact: true }).click()
    await expect(menu).toHaveCount(0)
    await expect(region.locator('.dv-groupview')).toHaveCount(3)
    await expect(telemetry).toContainText('groups:3')

    // Enabling `disableFloatingGroups` removes Float from both group bars and tab context menus.
    const floatToggle = stage.getByRole('button', { name: 'Disable floating', exact: true })
    await floatToggle.click()
    await expect(floatToggle).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('floating:off')
    await expect(region.getByRole('button', { name: 'Float', exact: true })).toHaveCount(0)

    await notesTab.click({ button: 'right' })
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitem', { name: 'Float', exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)

    // Re-enable floating and reset to clean 2-group layout.
    await floatToggle.click()
    await expect(floatToggle).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('floating:on')
    await stage.getByRole('button', { name: 'Reset layout', exact: true }).click()
    await expect(region.locator('.dv-groupview')).toHaveCount(2)
  })

  await test.step('adding panels, saving toJSON layout, restoring saved layout, resetting and broken-layout fallback work', async () => {
    const addBtn = stage.getByRole('button', { name: 'Add panel', exact: true })
    const saveBtn = stage.getByRole('button', { name: 'Save layout', exact: true })
    const restoreSavedBtn = stage.getByRole('button', { name: 'Restore saved', exact: true })
    const restoreBrokenBtn = stage.getByRole('button', { name: 'Restore broken', exact: true })
    const resetBtn = stage.getByRole('button', { name: 'Reset layout', exact: true })

    await expect(restoreSavedBtn).toBeDisabled()

    // Add a panel and snapshot the serialized layout via `toJSON()`.
    await addBtn.click()
    const shellTab = region.getByRole('tab', { name: 'Shell 1', exact: true })
    await expect(shellTab).toBeVisible()
    await expect(region.getByText('body of shell-1', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('panels:build,log,notes,shell-1')

    await saveBtn.click()
    await expect(telemetry).toContainText('saved:4')
    await expect(restoreSavedBtn).toBeEnabled()

    // Close the added panel via its pointer close trigger, then restore the saved layout without running defaultLayout.
    await shellTab.locator('[data-slot="dock-tab-close"]').click()
    await expect(shellTab).toHaveCount(0)
    await expect(telemetry).toContainText('panels:build,log,notes')

    const defaultsBeforeRestore = Number(
      (await telemetry.textContent())?.match(/defaults:(\d+)/)?.[1] ?? '0',
    )
    await restoreSavedBtn.click()
    await expect(region.getByRole('tab', { name: 'Shell 1', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('panels:build,log,notes,shell-1')
    await expect(telemetry).toContainText(`defaults:${defaultsBeforeRestore}`)

    // Restoring a broken layout (`contentComponent: 'gone'`) fails `isDockLayout` and falls back to `defaultLayout`.
    await restoreBrokenBtn.click()
    await expect(region.getByRole('tab', { name: 'Shell 1', exact: true })).toHaveCount(0)
    await expect(region.getByText('body of log', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('panels:build,log,notes')
    await expect(telemetry).toContainText(`defaults:${defaultsBeforeRestore + 1}`)

    // Resetting restores the clean initial 3-panel 2-group layout.
    await resetBtn.click()
    await expect(region.locator('.dv-groupview')).toHaveCount(2)
    await expect(telemetry).toContainText('panels:build,log,notes')
  })

  await test.step('resizing across [720, 360, 240] collapses narrow groups cleanly without overflow and passes RTL & responsive sweep', async () => {
    // 720px (>= DOCK_TABS_BELOW 480px): keeps 2 split groups side by side.
    await setStageWidth(page, 720)
    await expect(region).not.toHaveAttribute('data-narrow', '')
    await expect(region.locator('.dv-groupview')).toHaveCount(2)
    await expectNoHorizontalOverflow(stage)

    // 360px (< 480px): collapses all groups into a single tabbed group while keeping every tab reachable.
    await setStageWidth(page, 360)
    await expect(region).toHaveAttribute('data-narrow', '')
    await expect(region.locator('.dv-groupview')).toHaveCount(1)
    await expect(region.getByRole('tab', { name: 'Build', exact: true })).toHaveCount(1)
    await expect(region.getByRole('tab', { name: 'Notes', exact: true })).toHaveCount(1)
    await expect(region.getByRole('tab', { name: 'Log', exact: true })).toHaveCount(1)
    await expectNoHorizontalOverflow(stage)

    // 240px: remains cleanly collapsed in one group with zero horizontal page or stage overflow.
    await setStageWidth(page, 240)
    await expect(region).toHaveAttribute('data-narrow', '')
    await expect(region.locator('.dv-groupview')).toHaveCount(1)
    await expectNoHorizontalOverflow(stage)

    // Widening back restores the person's 2-group layout cleanly.
    await setStageWidth(page, null)
    await expect(region).not.toHaveAttribute('data-narrow', '')
    await expect(region.locator('.dv-groupview')).toHaveCount(2)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(region.getByRole('tab', { name: 'Notes', exact: true })).toHaveCount(1)
      },
    })
  })

  await test.step('back from tabs, the groups have their wide proportions again, also in a dock made narrow', async () => {
    const reset = stage.getByRole('button', { name: 'Reset layout', exact: true })
    const groups = region.locator('.dv-groupview')
    const widths = () => groups.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)))
    const near = (want: number[]) => async () => {
      const got = await widths()
      return got.length === want.length && got.every((w, i) => Math.abs(w - want[i]!) <= 2)
    }
    await setStageWidth(page, null)
    await reset.click()
    await expect(groups).toHaveCount(2)
    const before = await widths()

    // At 520px the dock is still wide and Dockview presses Build to keep Log's 200px; at 360px the groups are tabs. A
    // tab chosen while pressed is not a new layout: the proportions are still the wide ones, and the tab stays chosen.
    await setStageWidth(page, 520)
    await expect(region).not.toHaveAttribute('data-narrow', '')
    const buildTab = region.getByRole('tab', { name: 'Build', exact: true })
    await buildTab.click()
    await expect(buildTab).toHaveAttribute('aria-selected', 'true')
    await setStageWidth(page, 360)
    await expect(region).toHaveAttribute('data-narrow', '')
    await region.getByRole('tab', { name: 'Log', exact: true }).click()
    await setStageWidth(page, null)
    await expect(groups).toHaveCount(2)
    await expect.poll(near(before)).toBe(true)
    await expect(buildTab).toHaveAttribute('aria-selected', 'true')
    await expect(region.getByText('body of log', { exact: true })).toBeVisible()

    // From the tabs to a width just above `tabsBelow` (a phone turned on its side), the tabs again, then wide.
    for (const width of [360, 520, 360, null]) {
      await setStageWidth(page, width)
      await expect(groups).toHaveCount(width === 360 ? 1 : 2)
    }
    await expect.poll(near(before)).toBe(true)

    // Made at 360px, then widened: the default layout as it is laid out wide (Build the wider, Log near its 240px),
    // not as it was pressed into 326px (Log the wider). A dock made narrow does not know its wide width: it lays the
    // layout out at a desktop window's and scales it.
    await setStageWidth(page, 360)
    await reset.click()
    await expect(region).toHaveAttribute('data-narrow', '')
    await setStageWidth(page, null)
    await expect(groups).toHaveCount(2)
    await expect
      .poll(async () => {
        const [build = 0, log = 0] = await widths()
        return build > log * 2 && log < before[1]! * 2
      })
      .toBe(true)

    // The app is told the layout where it differs, not at every switch between the tabs and the groups: the bench's
    // `layoutDelay` is 100ms, so a tell would have come within the wait.
    const told = async () => Number((await telemetry.textContent())?.match(/changes:(\d+)/)?.[1] ?? '0')
    await page.waitForTimeout(300)
    const settled = await told()
    for (let turn = 0; turn < 2; turn++) {
      await setStageWidth(page, 360)
      await expect(region).toHaveAttribute('data-narrow', '')
      await page.waitForTimeout(300)
      await setStageWidth(page, null)
      await expect(groups).toHaveCount(2)
      await page.waitForTimeout(300)
    }
    expect(await told()).toBe(settled)
  })

  await test.step('a panel with a most width, and groups with a gap between them, keep their sizes after the tabs', async () => {
    const reset = stage.getByRole('button', { name: 'Reset layout', exact: true })
    const groups = region.locator('.dv-groupview')
    const widths = () => groups.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)))
    const within = (want: number[], px: number) => async () => {
      const got = await widths()
      return got.length === want.length && got.every((w, i) => Math.abs(w - want[i]!) <= px)
    }
    const told = async () => Number((await telemetry.textContent())?.match(/changes:(\d+)/)?.[1] ?? '0')

    // A dock never wider than 760px, Log held at its most 300px: never a share of a wider grid after the tabs.
    const cap = stage.getByRole('button', { name: 'Cap Log at 300px', exact: true })
    await setStageWidth(page, 760)
    await cap.click()
    await expect(cap).toHaveAttribute('aria-pressed', 'true')
    await expect(groups).toHaveCount(2)
    await expect.poll(async () => (await widths())[1]).toBe(300)
    const capped = await widths()
    await page.waitForTimeout(300)
    const before = await told()
    for (let turn = 0; turn < 2; turn++) {
      await setStageWidth(page, 360)
      await expect(region).toHaveAttribute('data-narrow', '')
      // Longer than the bench's `layoutDelay`: a switch told would be told by now.
      await page.waitForTimeout(300)
      await setStageWidth(page, 760)
      await expect(groups).toHaveCount(2)
      await expect.poll(within(capped, 1)).toBe(true)
    }
    await page.waitForTimeout(300)
    expect(await told()).toBe(before)
    await cap.click()
    await expect(cap).toHaveAttribute('aria-pressed', 'false')

    // With a gap the groups are read a little smaller than they are laid out: switching again and again does not wear
    // them down, and is never told as a change.
    const gap = stage.getByRole('button', { name: 'Gap between groups', exact: true })
    await setStageWidth(page, null)
    await gap.click()
    await reset.click()
    await expect(groups).toHaveCount(2)
    await page.waitForTimeout(300)
    const settled = await told()
    const spaced = await widths()
    for (let turn = 0; turn < 3; turn++) {
      await setStageWidth(page, 360)
      await expect(region).toHaveAttribute('data-narrow', '')
      await setStageWidth(page, null)
      await expect(groups).toHaveCount(2)
      await expect.poll(within(spaced, 0)).toBe(true)
    }
    await page.waitForTimeout(300)
    expect(await told()).toBe(settled)
    // A panel opened between the switches changes no proportion either.
    for (let turn = 0; turn < 3; turn++) {
      await stage.getByRole('button', { name: 'Add panel', exact: true }).click()
      await setStageWidth(page, 360)
      await expect(region).toHaveAttribute('data-narrow', '')
      await setStageWidth(page, null)
      await expect(groups).toHaveCount(2)
      await expect.poll(within(spaced, 0)).toBe(true)
    }
    await gap.click()
    await expect(gap).toHaveAttribute('aria-pressed', 'false')
  })

  await test.step('a group split while the dock is narrow but not in tabs stays after the tabs', async () => {
    const reset = stage.getByRole('button', { name: 'Reset layout', exact: true })
    const groups = region.locator('.dv-groupview')
    const menu = region.locator('.dv-context-menu[role="menu"]')
    await setStageWidth(page, null)
    await reset.click()
    await expect(groups).toHaveCount(2)
    await region.getByRole('tab', { name: 'Log', exact: true }).locator('[data-slot="dock-tab-close"]').click()
    await expect(groups).toHaveCount(1)

    // One group at 360px: nothing to show as tabs, so the menu still splits.
    await setStageWidth(page, 360)
    await expect(region).not.toHaveAttribute('data-narrow', '')
    await region.getByRole('tab', { name: 'Build', exact: true }).click({ button: 'right' })
    await menu.getByRole('menuitem', { name: 'Split right', exact: true }).click()
    await expect(groups).toHaveCount(2)

    await setStageWidth(page, null)
    await expect(groups).toHaveCount(2)
    await setStageWidth(page, 360)
    await expect(region).toHaveAttribute('data-narrow', '')
    await setStageWidth(page, null)
    await expect(groups).toHaveCount(2)
    await expect(groups.nth(1).getByRole('tab', { name: 'Build', exact: true })).toHaveCount(1)
  })

  await test.step('back from tabs, the grid is as Dockview keeps it, whatever was done while it was pressed', async () => {
    const reset = stage.getByRole('button', { name: 'Reset layout', exact: true })
    const groups = region.locator('.dv-groupview')
    const sizes = () => groups.evaluateAll((els) => els.map((el) => [Math.round(el.getBoundingClientRect().width), Math.round(el.getBoundingClientRect().height)]))
    const near = (want: number[][]) => async () => {
      const got = await sizes()
      return got.length === want.length && got.every((size, i) => size.every((px, axis) => Math.abs(px - want[i]![axis]!) <= 1))
    }
    const cycle = async (shorter = false) => {
      if (shorter) await stage.getByRole('button', { name: 'Short dock', exact: true }).click()
      await setStageWidth(page, 360)
      await expect(region).toHaveAttribute('data-narrow', '')
      if (shorter) await stage.getByRole('button', { name: 'Short dock', exact: true }).click()
      await setStageWidth(page, null)
      await expect(region).not.toHaveAttribute('data-narrow', '')
    }
    await setStageWidth(page, null)
    await reset.click()
    await expect(groups).toHaveCount(2)
    const before = await sizes()

    // A tab closed while Log is held at its least (520px) saves no new proportions: Dockview alone gives the wide ones.
    await setStageWidth(page, 520)
    await region.getByRole('tab', { name: 'Build', exact: true }).locator('[data-slot="dock-tab-close"]').click()
    await expect(region.getByRole('tab', { name: 'Build', exact: true })).toHaveCount(0)
    await cycle()
    await expect.poll(near(before)).toBe(true)

    // A layout put back in place while pressed has the proportions it was saved with.
    await reset.click()
    await expect(groups).toHaveCount(2)
    await stage.getByRole('button', { name: 'Save layout', exact: true }).click()
    await setStageWidth(page, 520)
    await stage.getByRole('button', { name: 'Restore in place', exact: true }).click()
    await cycle()
    await expect.poll(near(before)).toBe(true)

    // Narrower and shorter at once (a window shrunk from its corner): the heights come back as well as the widths.
    await reset.click()
    await stage.getByRole('button', { name: 'Add panel under Log', exact: true }).click()
    await expect(groups).toHaveCount(3)
    const stacked = await sizes()
    await cycle(true)
    await expect(groups).toHaveCount(3)
    await expect.poll(near(stacked)).toBe(true)

    // A group that filled the dock fills it again.
    await reset.click()
    await expect(groups).toHaveCount(2)
    const state = () => groups.evaluateAll((els) => els.map((el) => (el.closest('[inert]') ? 'inert' : 'live')))
    await region.getByRole('button', { name: 'Fill the dock with this group', exact: true }).last().click()
    await expect.poll(state).toEqual(['inert', 'live'])
    await cycle()
    await expect.poll(state).toEqual(['inert', 'live'])
    await region.getByRole('button', { name: 'Put the groups back', exact: true }).click()
    await expect.poll(state).toEqual(['live', 'live'])
  })

  await test.step('a group filling the dock leaves the others out of the keys and the readers', async () => {
    const groups = region.locator('.dv-groupview')
    await stage.getByRole('button', { name: 'Reset layout', exact: true }).click()
    await expect(groups).toHaveCount(2)
    const state = () => groups.evaluateAll((els) => els.map((el) => (el.closest('[inert]') ? 'inert' : 'live')))
    await region.getByRole('button', { name: 'Fill the dock with this group', exact: true }).first().click()
    await expect.poll(state).toEqual(['live', 'inert'])
    // A group pressed to nothing takes no focus, not even from a script.
    const focusable = () => region.locator('.dv-tab', { hasText: 'Log' }).evaluate((tab: HTMLElement) => (tab.focus(), document.activeElement === tab))
    expect(await focusable()).toBe(false)
    await region.getByRole('button', { name: 'Put the groups back', exact: true }).click()
    await expect.poll(state).toEqual(['live', 'live'])
    expect(await focusable()).toBe(true)
  })

  assertNoErrors()
})

test.describe('Dock on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('narrow single-group collapse, tap switching, touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'dock')
    const region = stage.getByRole('region', { name: 'Sessions', exact: true })
    const telemetry = stage.getByTestId('dock-telemetry')

    // At 390px (< 480px), Dock auto-collapses into a single tabbed group.
    await expect(region).toHaveAttribute('data-narrow', '')
    await expect(region.locator('.dv-groupview')).toHaveCount(1)

    // A tap in the middle of a tab chooses it and never closes it, also on the short one (`Log`, whose close × starts
    // at its middle): on touch only the chosen tab has its ×.
    await region.getByRole('tab', { name: 'Build', exact: true }).tap()
    await expect(region.getByText('body of build', { exact: true })).toBeVisible()

    const logTab = region.getByRole('tab', { name: 'Log', exact: true })
    await logTab.tap()
    await expect(region.getByText('body of log', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('panels:build,log,notes')
    await expect(logTab.locator('[data-slot="dock-tab-close"]')).toBeVisible()
    await expect(region.getByRole('tab', { name: 'Build', exact: true }).locator('[data-slot="dock-tab-close"]')).toBeHidden()

    await stage.getByRole('button', { name: 'Add panel', exact: true }).tap()
    await expect(region.getByText('body of shell-1', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('panels:build,log,notes,shell-1')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    // The tabs past the edge of the strip: a finger presses the button that lists them over 44px, counted down the
    // button where a press lands (the group's top edge would cut off an area drawn above the strip); across, its area
    // is drawn 44px wide, the button beside it keeping its own as every pair of controls does.
    const more = region.locator('.dv-tabs-overflow-dropdown-default')
    await expect(more).toHaveCount(1)
    const pressed = await more.evaluate((el) => {
      const box = el.getBoundingClientRect()
      let tall = 0
      for (let y = box.top - 20; y < box.bottom + 20; y++) if (el.contains(el.ownerDocument.elementFromPoint(box.left + box.width / 2, y))) tall++
      return [parseFloat(getComputedStyle(el, '::after').width), tall]
    })
    expect(Math.min(...pressed)).toBeGreaterThanOrEqual(44)
    await more.tap()
    const rows = region.locator('.dv-tabs-overflow-container > .dv-tab')
    await expect(rows.first()).toBeVisible()
    const placed = await rows.evaluateAll((els) =>
      els.map((row) => {
        const box = row.getBoundingClientRect()
        const title = row.querySelector('[data-slot="dock-tab"] .truncate')!.getBoundingClientRect()
        return [Math.round(box.height), Math.abs((box.top + box.bottom) / 2 - (title.top + title.bottom) / 2)]
      }),
    )
    for (const [height, off] of placed) {
      expect(height).toBeGreaterThanOrEqual(44)
      expect(off).toBeLessThanOrEqual(1.5)
    }
    await rows.first().tap()
    await expect(rows).toHaveCount(0)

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
