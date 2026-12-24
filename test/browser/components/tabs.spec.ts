// Per-component Playwright E2E suite for `Tabs` (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`):
// controlled selection, automatic vs manual activation, custom `ids`, disabled tab skipping, icons,
// standalone strip with `end` buttons, sliding `animated` highlight across selection & `[720, 360, 240]`
// resizing, `scroll` shade & `overflow="buttons"` scrolling, RTL ordering/keys, and touch mobile audit.
import { expect, test, type Locator } from 'playwright/test'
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

/** Verifies the sliding `[data-slot="highlight"]` pill inside an active trigger matches its layout rect. */
async function expectHighlightMatchesTrigger(trigger: Locator): Promise<void> {
  const highlight = trigger.locator('[data-slot="highlight"]')
  await expect(highlight).toHaveCount(1)
  await expect
    .poll(async () => {
      const [trigBox, hlBox] = await Promise.all([trigger.boundingBox(), highlight.boundingBox()])
      if (!trigBox || !hlBox) return false
      return (
        Math.abs(hlBox.x - trigBox.x) <= 1.5 &&
        Math.abs(hlBox.y - trigBox.y) <= 1.5 &&
        Math.abs(hlBox.width - trigBox.width) <= 1.5 &&
        Math.abs(hlBox.height - trigBox.height) <= 1.5
      )
    })
    .toBe(true)
}

/** Verifies zero document/stage overflow and that every tablist container stays within stage bounds. */
async function expectZeroTabsOverflow(stage: Locator): Promise<void> {
  const report = await stage.evaluate((node) => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const stageOverflow = node.scrollWidth - node.clientWidth
    const stageBox = node.getBoundingClientRect()
    const spilledLists: string[] = []
    for (const list of node.querySelectorAll<HTMLElement>('[data-slot="tabs-list"]')) {
      const box = list.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      if (box.left < stageBox.left - 1.5 || box.right > stageBox.right + 1.5) {
        spilledLists.push(list.getAttribute('aria-label') ?? 'tabs-list')
      }
    }
    return { docOverflow, stageOverflow, spilledLists }
  })
  expect(report.docOverflow, 'Document horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stageOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.spilledLists, 'TabsList containers spilling outside stage').toEqual([])
}

test('Tabs behavior, keyboard activation modes, sliding highlight, overflow scrolling, RTL and resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'tabs', { motion: 'premium' })
  const telemetry = stage.getByTestId('tabs-telemetry')

  const workspaceSection = stage.getByTestId('workspace-tabs-section')
  const workspaceList = workspaceSection.getByRole('tablist', { name: 'Workspace sections', exact: true })
  const planTab = workspaceList.getByRole('tab', { name: 'Plan', exact: true })
  const logsTab = workspaceList.getByRole('tab', { name: 'Logs', exact: true })
  const holdTab = workspaceList.getByRole('tab', { name: 'Hold', exact: true })
  const keysTab = workspaceList.getByRole('tab', { name: 'Keys', exact: true })
  const planPanel = workspaceSection.locator('#ws-panel-plan')
  const logsPanel = workspaceSection.locator('#ws-panel-logs')
  const keysPanel = workspaceSection.locator('#ws-panel-keys')

  const manualSection = stage.getByTestId('manual-tabs-section')
  const manualList = manualSection.getByRole('tablist', { name: 'Manual views', exact: true })
  const homeTab = manualList.getByRole('tab', { name: 'Home', exact: true })
  const docsTab = manualList.getByRole('tab', { name: 'Docs', exact: true })
  const prefsTab = manualList.getByRole('tab', { name: 'Prefs', exact: true })

  const standaloneSection = stage.getByTestId('standalone-tabs-section')
  const standaloneList = standaloneSection.getByRole('tablist', { name: 'Open documents', exact: true })

  await test.step('controlled click switching, custom ids, disabled guard, reselect onClick, panel direction and tabindex sync work', async () => {
    await expect(workspaceList).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(workspaceList).toHaveAttribute('data-orientation', 'horizontal')
    await expect(workspaceList).toHaveAttribute('data-scroll-shade', 'x')

    // Initial selection, custom `ids` wiring, roving tabindex, and no entrance fade on initial mount.
    await expect(planTab).toHaveAttribute('id', 'ws-tab-plan')
    await expect(planTab).toHaveAttribute('aria-selected', 'true')
    await expect(planTab).toHaveAttribute('data-selected', '')
    await expect(planTab).toHaveAttribute('aria-controls', 'ws-panel-plan')
    await expect(planTab).toHaveAttribute('tabindex', '0')

    await expect(logsTab).toHaveAttribute('id', 'ws-tab-logs')
    await expect(logsTab).toHaveAttribute('aria-selected', 'false')
    await expect(logsTab).not.toHaveAttribute('data-selected', '')
    await expect(logsTab).not.toHaveAttribute('aria-controls', /.+/)
    await expect(logsTab).toHaveAttribute('tabindex', '-1')

    await expect(planPanel).toBeVisible()
    await expect(planPanel).toHaveAttribute('role', 'tabpanel')
    await expect(planPanel).toHaveAttribute('aria-labelledby', 'ws-tab-plan')
    await expect(planPanel).toHaveAttribute('data-selected', '')
    await expect(planPanel).toHaveAttribute('tabindex', '0')
    await expect(planPanel).not.toHaveAttribute('data-reveal', /.+/)
    await expect(planPanel).not.toHaveAttribute('data-from', /.+/)
    await expect(logsPanel).toBeHidden()
    await expect(keysPanel).toBeHidden()

    // Disabled trigger rejects pointer clicks and stays unselected.
    await expect(holdTab).toBeDisabled()
    await expect(holdTab).toHaveAttribute('data-disabled', '')
    await expect(holdTab).toHaveAttribute('aria-disabled', 'true')
    await holdTab.click({ force: true })
    await expect(planTab).toHaveAttribute('aria-selected', 'true')
    await expect(holdTab).toHaveAttribute('aria-selected', 'false')
    await expect(telemetry).toContainText('workspace:plan changes:0')

    // Clicking the already-active tab calls caller `onClick` without firing `onValueChange`.
    await planTab.click()
    await expect(telemetry).toContainText('workspace:plan changes:0 reselects:1')

    // Clicking a later tab switches panel with forward `data-from="end"` and transfers focusable tabindex cleanly.
    await logsTab.click()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')
    await expect(logsTab).toHaveAttribute('data-selected', '')
    await expect(logsTab).toHaveAttribute('aria-controls', 'ws-panel-logs')
    await expect(logsTab).toHaveAttribute('tabindex', '0')
    await expect(planTab).toHaveAttribute('aria-selected', 'false')
    await expect(planTab).toHaveAttribute('tabindex', '-1')

    await expect(logsPanel).toBeVisible()
    await expect(logsPanel).toHaveAttribute('data-reveal', 'fade')
    await expect(logsPanel).toHaveAttribute('data-from', 'end')
    await expect(planPanel).toBeHidden()

    // Panel containing a focusable button omits its own `tabindex` so Tab lands directly on the button.
    const pingLogsBtn = logsPanel.getByRole('button', { name: 'Ping logs (0)', exact: true })
    await expect(logsPanel).not.toHaveAttribute('tabindex', '0')
    await logsTab.focus()
    await page.keyboard.press('Tab')
    await expect(pingLogsBtn).toBeFocused()
    await pingLogsBtn.click()
    await expect(logsPanel.getByRole('button', { name: 'Ping logs (1)', exact: true })).toBeVisible()

    // Moving back to an earlier tab sets `data-from="start"`.
    await planTab.click()
    await expect(planPanel).toBeVisible()
    await expect(planPanel).toHaveAttribute('data-reveal', 'fade')
    await expect(planPanel).toHaveAttribute('data-from', 'start')
    await expect(telemetry).toContainText('workspace:plan changes:2')

    // External controlled reset updates tab and panel state cleanly.
    await keysTab.click()
    await expect(keysPanel).toBeVisible()
    await workspaceSection.getByRole('button', { name: 'Reset workspace', exact: true }).click()
    await expect(planTab).toHaveAttribute('aria-selected', 'true')
    await expect(planTab).toHaveAttribute('tabindex', '0')
    await expect(planPanel).toBeVisible()
    await expect(keysPanel).toBeHidden()
  })

  await test.step('keyboard ArrowRight/ArrowLeft/Home/End skip disabled tabs, manual activation waits for Enter/Space, and standalone end buttons keep separate Tab stops', async () => {
    // Automatic activation: arrows move focus, skip disabled `Hold`, loop ends, and immediately switch panels.
    await planTab.focus()
    await expect(planTab).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(logsTab).toBeFocused()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')
    await expect(logsPanel).toBeVisible()

    await page.keyboard.press('ArrowRight')
    await expect(keysTab).toBeFocused()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(keysPanel).toBeVisible()

    await page.keyboard.press('ArrowRight')
    await expect(planTab).toBeFocused()
    await expect(planTab).toHaveAttribute('aria-selected', 'true')
    await expect(planPanel).toBeVisible()

    await page.keyboard.press('ArrowLeft')
    await expect(keysTab).toBeFocused()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('ArrowLeft')
    await expect(logsTab).toBeFocused()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('Home')
    await expect(planTab).toBeFocused()
    await expect(planTab).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('End')
    await expect(keysTab).toBeFocused()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(keysPanel).toBeVisible()

    // Manual activation with leading icons: arrows move focus only; Enter or Space confirms selection.
    await expect(homeTab.locator('[data-icon="home"]')).toHaveCount(1)
    await expect(docsTab.locator('[data-icon="file"]')).toHaveCount(1)
    await expect(prefsTab.locator('[data-icon="settings"]')).toHaveCount(1)
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')

    await homeTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(docsTab).toBeFocused()
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await expect(docsTab).toHaveAttribute('aria-selected', 'false')
    await expect(telemetry).toContainText('manual:home manualChanges:0')

    await page.keyboard.press('End')
    await expect(prefsTab).toBeFocused()
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    await expect(prefsTab).toHaveAttribute('aria-selected', 'true')
    // By its name: for a frame after Enter the panel left is still in the page, and a locator that finds two fails at once.
    await expect(manualSection.getByRole('tabpanel', { name: 'Prefs', exact: true })).toContainText('Notification and display preferences.')
    await expect(telemetry).toContainText('manual:prefs manualChanges:1')

    await page.keyboard.press('Home')
    await expect(homeTab).toBeFocused()
    await expect(prefsTab).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Space')
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('manual:home manualChanges:2')

    // Standalone strip omits `aria-controls`; `end` close buttons keep their own Tab stop while arrows stay on tabs.
    const notesTab = standaloneList.getByRole('tab', { name: 'Notes', exact: true })
    const draftTab = standaloneList.getByRole('tab', { name: 'Draft', exact: true })
    const closeNotes = standaloneList.getByRole('button', { name: 'Close Notes', exact: true })
    const closeDraft = standaloneList.getByRole('button', { name: 'Close Draft', exact: true })

    await expect(notesTab).not.toHaveAttribute('aria-controls', /.+/)
    await expect(standaloneList.locator('[data-slot="tabs-item"]')).toHaveCount(2)

    await notesTab.focus()
    await page.keyboard.press('Tab')
    await expect(closeNotes).toBeFocused()
    // Its ring is whole: on the side of the chosen tab it is drawn over it, not under it.
    const ringOver = await closeNotes.evaluate((el) => {
      const box = el.getBoundingClientRect()
      const area = parseFloat(getComputedStyle(el).outlineOffset) + 1
      const tab = el.parentElement!.querySelector<HTMLElement>('[data-slot="tabs-trigger"]')!
      const over = (node: Element) => [getComputedStyle(node).position === 'static' ? -1 : Number(getComputedStyle(node).zIndex) || 0]
      return { reaches: tab.getBoundingClientRect().right > box.left - area, chosen: tab.getAttribute('aria-selected'), above: over(el)[0]! > over(tab)[0]! }
    })
    expect(ringOver).toEqual({ reaches: true, chosen: 'true', above: true })

    await notesTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(draftTab).toBeFocused()
    await expect(draftTab).toHaveAttribute('aria-selected', 'true')

    await closeDraft.click()
    await expect(standaloneList.getByRole('tab', { name: 'Draft', exact: true })).toHaveCount(0)
    await expect(telemetry).toContainText('doc:notes open:notes,specs')

    await standaloneSection.getByRole('button', { name: 'Restore tabs', exact: true }).click()
    await expect(standaloneList.getByRole('tab', { name: 'Draft', exact: true })).toHaveCount(1)
    await expect(telemetry).toContainText('doc:notes open:notes,draft,specs')
  })

  await test.step('animated sliding highlight respects reduced motion and tracks active trigger across selection and [720, 360, 240] resizing', async () => {
    // Under Playwright's default `reducedMotion: 'reduce'`, no sliding highlight element is mounted.
    await expect(workspaceList.locator('[data-slot="highlight"]')).toHaveCount(0)

    // Allowing motion activates the single sliding `[data-slot="highlight"]` inside the chosen trigger.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(workspaceList.locator('[data-slot="highlight"]')).toHaveCount(1)
    await expectHighlightMatchesTrigger(keysTab)

    await planTab.click()
    await expect(workspaceList.locator('[data-slot="highlight"]')).toHaveCount(1)
    await expect(keysTab.locator('[data-slot="highlight"]')).toHaveCount(0)
    await expectHighlightMatchesTrigger(planTab)

    // Realistic held press onto `Keys` across `Logs`: monotonic X, zero height ballooning, and no trigger stacking context covering siblings.
    const keysBox = (await keysTab.boundingBox())!
    await page.mouse.move(keysBox.x + keysBox.width / 2, keysBox.y + keysBox.height / 2)
    await workspaceList.evaluate((el) => {
      const frames: { x: number; h: number }[] = []
      let active = true
      ;(window as unknown as { __stopTabsPill?: () => { x: number; h: number }[] }).__stopTabsPill = () => ((active = false), frames)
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
    const heldTabStyle = await keysTab.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { isolation: cs.isolation, scale: cs.scale, zIndex: cs.zIndex }
    })
    expect(heldTabStyle).toEqual({ isolation: 'auto', scale: 'none', zIndex: 'auto' })
    await page.mouse.up()
    await page.waitForTimeout(360)
    const tabFrames = await page.evaluate(() => (window as unknown as { __stopTabsPill: () => { x: number; h: number }[] }).__stopTabsPill())
    expect(tabFrames.length).toBeGreaterThan(4)
    for (let i = 1; i < tabFrames.length; i += 1) {
      expect(tabFrames[i]!.x, 'Tabs highlight must not jerk backward on release').toBeGreaterThanOrEqual(tabFrames[i - 1]!.x - 0.25)
      expect(tabFrames[i]!.h, 'Tabs highlight must not balloon taller than trigger').toBeLessThanOrEqual(keysBox.height + 0.5)
    }
    expect(Math.max(...tabFrames.map((f) => f.x))).toBeLessThanOrEqual(keysBox.x + 0.75)
    await expectHighlightMatchesTrigger(keysTab)

    await logsTab.click()
    await expect(workspaceList.locator('[data-slot="highlight"]')).toHaveCount(1)
    await expectHighlightMatchesTrigger(logsTab)

    // Resizing the stage across `[720, 360, 240]` keeps zero stage overflow and keeps the highlight locked on `Logs`.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectZeroTabsOverflow(stage)
      await expect(logsTab).toHaveAttribute('aria-selected', 'true')
      await expect(logsPanel).toBeVisible()
      await expectHighlightMatchesTrigger(logsTab)
    }

    // At 240px, the 4-tab `scroll` list genuinely scrolls horizontally and brings the active `End` tab into view.
    const narrowScroll = await workspaceList.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }))
    expect(narrowScroll.scrollWidth).toBeGreaterThan(narrowScroll.clientWidth)

    await logsTab.focus()
    await page.keyboard.press('End')
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(keysPanel).toBeVisible()
    await expectHighlightMatchesTrigger(keysTab)
    await expect
      .poll(() =>
        workspaceList.evaluate((el) => {
          const listBox = el.getBoundingClientRect()
          const chosen = el.querySelector<HTMLElement>('[data-slot="tabs-trigger"][data-selected]')
          if (!chosen) return false
          const box = chosen.getBoundingClientRect()
          return box.left >= listBox.left - 1.5 && box.right <= listBox.right + 1.5
        }),
      )
      .toBe(true)

    await expectCleanAudit(page)

    await setStageWidth(page, null)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(workspaceList.locator('[data-slot="highlight"]')).toHaveCount(0)
  })

  await test.step('scroll shade, overflow="buttons" arrows, and dir="rtl" ordering/navigation work accurately', async () => {
    const overflowToggle = workspaceSection.getByRole('button', { name: 'Overflow strips', exact: true })
    await overflowToggle.click()
    const overflowSection = stage.getByTestId('overflow-strips-section')
    const shadeList = overflowSection.getByRole('tablist', { name: 'Scrollable shade tabs', exact: true })
    const buttonOverflow = overflowSection.locator('[data-slot="tabs-overflow"]')
    const buttonList = buttonOverflow.getByRole('tablist', { name: 'Scrollable button tabs', exact: true })
    const scrollPrev = buttonOverflow.locator('[data-slot="tabs-scroll-prev"]')
    const scrollNext = buttonOverflow.locator('[data-slot="tabs-scroll-next"]')

    await setStageWidth(page, 360)
    await expectZeroTabsOverflow(stage)

    // `scroll` shade strip carries `data-scroll-shade="x"` and scrolls only its own row on selection (`bringIntoSight`).
    await expect(shadeList).toHaveAttribute('data-scroll-shade', 'x')
    expect(await shadeList.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)

    const winScrollBefore = await page.evaluate(() => window.scrollX)
    await overflowSection.getByRole('button', { name: 'Select Audit', exact: true }).click()
    await expect(shadeList.getByRole('tab', { name: 'Audit', exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect.poll(() => shadeList.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    expect(await page.evaluate(() => window.scrollX)).toBe(winScrollBefore)

    // `overflow="buttons"` omits `data-scroll-shade`, keeps arrows out of Tab order, steps scroll without stealing focus.
    await expect(buttonList).not.toHaveAttribute('data-scroll-shade', /.+/)
    await expect(scrollPrev).toHaveAttribute('tabindex', '-1')
    await expect(scrollNext).toHaveAttribute('tabindex', '-1')
    await expect(scrollPrev).toBeDisabled()
    await expect(scrollNext).toBeEnabled()

    const overviewTab = buttonList.getByRole('tab', { name: 'Overview', exact: true })
    await overviewTab.focus()
    await expect(overviewTab).toBeFocused()
    await scrollNext.click()
    await expect.poll(() => buttonList.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await expect(scrollPrev).toBeEnabled()
    await expect(overviewTab).toBeFocused()

    await scrollPrev.click()
    await expect.poll(() => buttonList.evaluate((el) => el.scrollLeft)).toBe(0)
    await expect(scrollPrev).toBeDisabled()

    await expectCleanAudit(page)

    // RTL: arrows mirror (`-scale-x-100`), overflow scrolls negatively, and trigger order + ArrowLeft/ArrowRight reverse.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectZeroTabsOverflow(stage)

    await expect(scrollPrev.locator('svg')).toHaveClass(/-scale-x-100/)
    await expect(scrollNext.locator('svg')).toHaveClass(/-scale-x-100/)
    // The strip turns its arrow by itself: the theme leaves it, or it would turn back.
    await expect(scrollPrev.locator('[data-icon]')).toHaveCSS('scale', 'none')
    await expect(scrollPrev).toBeDisabled()
    await expect(scrollNext).toBeEnabled()
    await scrollNext.click()
    await expect.poll(() => buttonList.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(0)
    await expect(scrollPrev).toBeEnabled()

    await setStageWidth(page, null)
    const rtlPlanBox = (await planTab.boundingBox())!
    const rtlLogsBox = (await logsTab.boundingBox())!
    const rtlKeysBox = (await keysTab.boundingBox())!
    expect(Math.abs(rtlPlanBox.y - rtlKeysBox.y)).toBeLessThan(4)
    expect(rtlPlanBox.x).toBeGreaterThan(rtlLogsBox.x)
    expect(rtlLogsBox.x).toBeGreaterThan(rtlKeysBox.x)

    await planTab.click()
    await expect(planTab).toHaveAttribute('aria-selected', 'true')
    await planTab.focus()

    // In RTL, ArrowLeft moves forward (Plan -> Logs -> skips disabled Hold -> Keys).
    await page.keyboard.press('ArrowLeft')
    await expect(logsTab).toBeFocused()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')
    await expect(logsPanel).toBeVisible()

    await page.keyboard.press('ArrowLeft')
    await expect(keysTab).toBeFocused()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(keysPanel).toBeVisible()

    // In RTL, ArrowRight moves backward (Keys -> skips disabled Hold -> Logs -> Plan).
    await page.keyboard.press('ArrowRight')
    await expect(logsTab).toBeFocused()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('ArrowRight')
    await expect(planTab).toBeFocused()
    await expect(planTab).toHaveAttribute('aria-selected', 'true')

    await setBenchState(page, { dir: 'ltr' })
    await overflowToggle.click()
    await expect(stage.getByTestId('overflow-strips-section')).toHaveCount(0)
  })

  await test.step('expectResponsiveSweep preserves active tab across viewports, widths, light/dark and RTL', async () => {
    await keysTab.click()
    await docsTab.click()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(keysPanel).toBeVisible()
    await expect(docsTab).toHaveAttribute('aria-selected', 'true')

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360],
      preserveState: async () => {
        await expect(keysTab).toHaveAttribute('aria-selected', 'true')
        await expect(keysPanel).toBeVisible()
        await expect(docsTab).toHaveAttribute('aria-selected', 'true')
      },
    })
  })

  assertNoErrors()
})

test.describe('Tabs on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap tab switching, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'tabs')
    const telemetry = stage.getByTestId('tabs-telemetry')

    const workspaceSection = stage.getByTestId('workspace-tabs-section')
    const workspaceList = workspaceSection.getByRole('tablist', { name: 'Workspace sections', exact: true })
    const logsTab = workspaceList.getByRole('tab', { name: 'Logs', exact: true })
    const keysTab = workspaceList.getByRole('tab', { name: 'Keys', exact: true })

    const manualList = stage.getByTestId('manual-tabs-section').getByRole('tablist', { name: 'Manual views', exact: true })
    const docsTab = manualList.getByRole('tab', { name: 'Docs', exact: true })

    await logsTab.tap()
    await expect(logsTab).toHaveAttribute('aria-selected', 'true')
    await expect(logsTab).toHaveAttribute('data-selected', '')
    await expect(workspaceSection.locator('#ws-panel-logs')).toBeVisible()
    await expect(telemetry).toContainText('workspace:logs')

    await keysTab.tap()
    await expect(keysTab).toHaveAttribute('aria-selected', 'true')
    await expect(workspaceSection.locator('#ws-panel-keys')).toBeVisible()
    await expect(telemetry).toContainText('workspace:keys')

    await docsTab.tap()
    await expect(docsTab).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('manual:docs')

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
