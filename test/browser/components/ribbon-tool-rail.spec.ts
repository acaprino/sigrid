// Per-component Playwright E2E suite for `Ribbon` and `ToolRail`:
// Ribbon full keyboard path (ArrowRight/ArrowLeft tab switch -> Tab directly into newly selected tab's tools ->
// Enter/Space activation, disabled tab skipping, end action, disappearing-tab fallback, narrow [720, 360, 240]
// scrolling/folding/wrapping, RTL); ToolRail vertical arrow crossing over closed menus without opening them,
// Enter/Space menu + submenu activation, Escape focus return, active tools, toggles, disabled skipping, RTL & touch.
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

/**
 * Verifies zero document/stage overflow and that Ribbon tablists, toolbars, and non-scrolling buttons stay
 * strictly inside stage bounds (tabs inside horizontally-scrolling `[data-slot="tabs-list"]` scroll cleanly).
 */
async function expectZeroRibbonOverflow(stage: Locator): Promise<void> {
  const report = await stage.evaluate((node) => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const stageOverflow = node.scrollWidth - node.clientWidth
    const stageBox = node.getBoundingClientRect()
    const spilled: string[] = []
    for (const boxEl of node.querySelectorAll<HTMLElement>('[data-slot="tabs-list"], [data-slot="toolbar"], [data-slot="tool-rail"]')) {
      const style = getComputedStyle(boxEl)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const box = boxEl.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      if (box.left < stageBox.left - 1.5 || box.right > stageBox.right + 1.5) {
        spilled.push(`${boxEl.getAttribute('data-slot')} (${Math.round(box.left)}..${Math.round(box.right)})`)
      }
    }
    for (const btn of node.querySelectorAll<HTMLElement>('button')) {
      if (btn.closest('[data-slot="tabs-list"]')) continue
      const style = getComputedStyle(btn)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const box = btn.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      if (box.left < stageBox.left - 1.5 || box.right > stageBox.right + 1.5) {
        spilled.push(btn.getAttribute('aria-label') ?? btn.textContent?.trim() ?? 'button')
      }
    }
    return { docOverflow, stageOverflow, spilled }
  })
  expect(report.docOverflow, 'Document horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stageOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.spilled, 'Controls or bars spilling outside stage').toEqual([])
}

test('Ribbon and ToolRail full keyboard paths, menu crossing, narrow layout and RTL', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'ribbon-tool-rail')
  const telemetry = stage.getByTestId('ribbon-tool-rail-telemetry')

  const ribbonSection = stage.getByTestId('ribbon-section')
  const ribbon = ribbonSection.locator('[data-slot="ribbon"]')
  const tabList = ribbon.getByRole('tablist', { name: 'Document ribbon', exact: true })
  const homeTab = tabList.getByRole('tab', { name: 'Home', exact: true })
  const insertTab = tabList.getByRole('tab', { name: 'Insert', exact: true })
  const reviewTab = tabList.getByRole('tab', { name: 'Review', exact: true })
  const lockTab = tabList.getByRole('tab', { name: 'Lock', exact: true })

  const railSection = stage.getByTestId('tool-rail-section')
  const rail = railSection.locator('[data-slot="tool-rail"]')
  const brushMenuBtn = rail.getByRole('button', { name: 'Brush style', exact: true })
  const penBtn = rail.getByRole('button', { name: 'Pen tool', exact: true })
  const cropBtn = rail.getByRole('button', { name: 'Crop tool', exact: true })
  const snapBtn = rail.getByRole('button', { name: 'Snap grid', exact: true })
  const layersBtn = rail.getByRole('button', { name: 'Show layers', exact: true })
  const lockedMenuBtn = rail.getByRole('button', { name: 'Locked presets', exact: true })
  const disabledRulerBtn = rail.getByRole('button', { name: 'Disabled ruler', exact: true })
  const layerPresetsBtn = rail.getByRole('button', { name: 'Layer presets', exact: true })

  await test.step('Ribbon full keyboard path: switch tabs via arrows, Tab directly into newly selected tools, and activate via Enter/Space', async () => {
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await expect(lockTab).toBeDisabled()

    // Hidden tab toolbars pre-establish their roving Tab stop so Tab enters the toolbar immediately after switching.
    await expect(ribbon.locator('[role="tabpanel"][hidden] [data-toolbar-nav]').first()).toHaveAttribute('tabindex', '0')

    // ArrowRight switches Home -> Insert; single Tab lands directly on Insert's first tool (`Insert link`).
    await homeTab.focus()
    await expect(homeTab).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(insertTab).toBeFocused()
    await expect(insertTab).toHaveAttribute('aria-selected', 'true')

    const insertBar = ribbon.getByRole('toolbar', { name: 'Insert', exact: true })
    await expect(insertBar).toBeVisible()
    // The panel's corners share their centre with those of the tools inside it.
    const corners = await insertBar.evaluate((bar) => [bar.closest('[data-slot="tabs-content"]')!, bar.querySelector('button')!].map((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)))
    expect(corners[0]).toBe(corners[1]! + 4)

    await page.keyboard.press('Tab')
    const insertLink = insertBar.getByRole('button', { name: 'Insert link', exact: true })
    const insertImage = insertBar.getByRole('button', { name: 'Insert image', exact: true })
    const insertNote = insertBar.getByRole('button', { name: 'Insert note', exact: true })
    const insertBlock = insertBar.getByRole('button', { name: 'Insert block', exact: true })
    await expect(insertLink).toBeFocused()

    // Activate via Enter, arrow to next tool, activate via Space, then open menu tool in the ribbon toolbar.
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('ribbonAction:insert-link')

    await page.keyboard.press('ArrowRight')
    await expect(insertImage).toBeFocused()
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('ribbonAction:insert-image')

    await page.keyboard.press('ArrowRight')
    await expect(insertNote).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(insertBlock).toBeFocused()
    await page.keyboard.press('Enter')
    const insertBlockMenu = page.getByRole('menu', { name: 'Insert block' })
    await expect(insertBlockMenu).toBeVisible()
    await expect(insertBlockMenu).toBeFocused()
    await expect(insertBlockMenu.getByRole('menuitem', { name: 'Callout' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(insertBlockMenu).toBeHidden()
    await expect(insertBlock).toBeFocused()
    await expect(telemetry).toContainText('ribbonAction:block-callout')

    // Switch Insert -> Review via ArrowRight, then Tab directly into Review's toolbar and toggle Track changes via Space.
    await insertTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(reviewTab).toBeFocused()
    await expect(reviewTab).toHaveAttribute('aria-selected', 'true')

    const reviewBar = ribbon.getByRole('toolbar', { name: 'Review', exact: true })
    await expect(reviewBar).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(reviewBar.getByRole('button', { name: 'Add comment', exact: true })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    const trackBtn = reviewBar.getByRole('button', { name: 'Track changes', exact: true })
    await expect(trackBtn).toBeFocused()
    await page.keyboard.press('Space')
    await expect(trackBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('track:true')

    // ArrowRight from Review skips disabled Lock and wraps to Home; ArrowLeft wraps back to Review.
    await reviewTab.focus()
    await page.keyboard.press('ArrowRight')
    await expect(homeTab).toBeFocused()
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowLeft')
    await expect(reviewTab).toBeFocused()
    await expect(reviewTab).toHaveAttribute('aria-selected', 'true')

    // Disappearing selected tab falls back cleanly to the first available tab (`Home`).
    await ribbonSection.getByRole('button', { name: 'Hide review tab', exact: true }).click()
    await expect(reviewTab).toHaveCount(0)
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await expect(ribbon.getByRole('toolbar', { name: 'Home', exact: true })).toBeVisible()
    await ribbonSection.getByRole('button', { name: 'Show review tab', exact: true }).click()
    await expect(reviewTab).toBeVisible()

    // Persistent `end` action sits between tablist and active toolbar in Tab order and resets ribbon state.
    const showEndBtn = ribbonSection.getByRole('button', { name: 'Show end action', exact: true })
    await showEndBtn.click()
    await homeTab.click()
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Tab')
    const resetBtn = ribbon.getByRole('button', { name: 'Reset ribbon', exact: true })
    await expect(resetBtn).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(ribbon.getByRole('button', { name: 'Bold', exact: true })).toBeFocused()
    await resetBtn.click()
    await expect(telemetry).toContainText('marks:none ribbonAction:reset track:false')
    await showEndBtn.click()
    await expect(resetBtn).toHaveCount(0)
  })

  await test.step('ToolRail arrows cross closed menus without opening them, skip disabled menu, open submenu and restore focus on Escape', async () => {
    await expect(rail).toHaveAttribute('role', 'toolbar')
    await expect(rail).toHaveAttribute('aria-orientation', 'vertical')
    await expect(lockedMenuBtn).toBeDisabled()
    await expect(disabledRulerBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledRulerBtn).toHaveAttribute('data-disabled', '')

    // Closed menu items stay closed when ArrowDown / ArrowUp / Home / End traverse across them.
    await brushMenuBtn.focus()
    await expect(brushMenuBtn).toBeFocused()
    await expect(brushMenuBtn).toHaveAttribute('aria-expanded', 'false')

    await page.keyboard.press('ArrowDown')
    await expect(penBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    await page.keyboard.press('ArrowDown')
    await expect(cropBtn).toBeFocused()
    await page.keyboard.press('Space')
    await expect(cropBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(penBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('tool:crop')

    await page.keyboard.press('ArrowDown')
    await expect(snapBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(snapBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('snap:true')

    await page.keyboard.press('ArrowDown')
    await expect(layersBtn).toBeFocused()
    await page.keyboard.press('Space')
    await expect(layersBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('layers:false')

    // ArrowDown skips native-disabled ToolbarMenu (`Locked presets`) and reaches `aria-disabled` ToolbarButton (`Disabled ruler`),
    // which rejects activation, then crosses smoothly onto the trailing closed menu (`Layer presets`) without opening it.
    await page.keyboard.press('ArrowDown')
    await expect(disabledRulerBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('disabledHits:0')

    await page.keyboard.press('ArrowDown')
    await expect(layerPresetsBtn).toBeFocused()
    await expect(layerPresetsBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByRole('menu')).toHaveCount(0)

    // ArrowDown wraps to Brush style without popping Layer presets open; ArrowUp reverses cleanly skipping Locked presets.
    await page.keyboard.press('ArrowDown')
    await expect(brushMenuBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    await page.keyboard.press('ArrowUp')
    await expect(layerPresetsBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    await page.keyboard.press('ArrowUp')
    await expect(disabledRulerBtn).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(layersBtn).toBeFocused()

    await page.keyboard.press('Home')
    await expect(brushMenuBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    // Enter opens focused Brush style menu, keyboard navigates into Paper grain submenu, activates Rough grain, and returns focus to rail.
    await page.keyboard.press('Enter')
    const brushMenu = page.getByRole('menu', { name: 'Brush style' })
    await expect(brushMenu).toBeVisible()
    await expect(brushMenu).toBeFocused()
    await expect(brushMenuBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(brushMenu.getByRole('menuitem', { name: 'Fine pen' })).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('ArrowDown')
    await expect(brushMenu.getByRole('menuitem', { name: 'Marker' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowDown')
    await expect(brushMenu.getByRole('menuitem', { name: 'Paper grain' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowRight')
    const grainSub = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(grainSub).toBeVisible()
    await expect(grainSub).toBeFocused()
    await expect(grainSub.getByRole('menuitem', { name: 'Smooth grain' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowDown')
    await expect(grainSub.getByRole('menuitem', { name: 'Rough grain' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(grainSub).toBeHidden()
    await expect(brushMenu).toBeHidden()
    await expect(brushMenuBtn).toBeFocused()
    await expect(telemetry).toContainText('brush:rough')

    // End jumps to Layer presets (still closed); Space opens it, Escape closes and returns focus cleanly to the rail.
    await page.keyboard.press('End')
    await expect(layerPresetsBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    await page.keyboard.press('Space')
    const presetsMenu = page.getByRole('menu', { name: 'Layer presets' })
    await expect(presetsMenu).toBeVisible()
    await expect(presetsMenu).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(presetsMenu).toBeHidden()
    await expect(layerPresetsBtn).toBeFocused()
    await expect(layerPresetsBtn).toHaveAttribute('aria-expanded', 'false')

    // Re-open with Enter and activate Stacked view.
    await page.keyboard.press('Enter')
    await expect(presetsMenu).toBeVisible()
    await expect(presetsMenu).toBeFocused()
    await expect(presetsMenu.getByRole('menuitem', { name: 'Flat view' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowDown')
    await expect(presetsMenu.getByRole('menuitem', { name: 'Stacked view' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(presetsMenu).toBeHidden()
    await expect(layerPresetsBtn).toBeFocused()
    await expect(telemetry).toContainText('layerPreset:stacked')
  })

  await test.step('narrow container [720, 360, 240] scrolling/folding/wrapping and RTL direction work without breaking layout', async () => {
    await homeTab.click()
    await expect(homeTab).toHaveAttribute('aria-selected', 'true')
    const homeBar = ribbon.getByRole('toolbar', { name: 'Home', exact: true })

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectZeroRibbonOverflow(stage)
    }

    // At 240px with wrap=false, tablist scrolls horizontally and trailing tools fold into ToolbarMore cleanly.
    const tabScroll = await tabList.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }))
    expect(tabScroll.scrollWidth).toBeGreaterThan(tabScroll.clientWidth)
    const moreBtn = homeBar.locator('[data-slot="toolbar-more"]')
    await expect(moreBtn).toBeVisible()
    await moreBtn.click()
    const moreMenu = page.getByRole('menu')
    await expect(moreMenu).toBeVisible()
    await moreMenu.getByRole('menuitem', { name: 'Cut' }).click()
    await expect(moreMenu).toBeHidden()
    await expect(telemetry).toContainText('ribbonAction:cut')
    await expectCleanAudit(page)

    // Toggling wrap=true at 240px removes ToolbarMore and wraps tools cleanly onto multiple rows without overflow.
    const wrapBtn = ribbonSection.getByRole('button', { name: 'Wrap tools', exact: true })
    await wrapBtn.click()
    await waitFrames(page, 3)
    await expect(moreBtn).toHaveCount(0)
    await expectZeroRibbonOverflow(stage)
    await expectCleanAudit(page)
    await wrapBtn.click()
    await waitFrames(page, 2)

    await setStageWidth(page, null)

    // RTL: Ribbon tabs and toolbar reverse horizontal order & ArrowLeft/ArrowRight; ToolRail sits on inline-start (right) and keeps Up/Down.
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    const rtlHomeBox = (await homeTab.boundingBox())!
    const rtlInsertBox = (await insertTab.boundingBox())!
    const rtlReviewBox = (await reviewTab.boundingBox())!
    expect(rtlHomeBox.x).toBeGreaterThan(rtlInsertBox.x)
    expect(rtlInsertBox.x).toBeGreaterThan(rtlReviewBox.x)

    await homeTab.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(insertTab).toBeFocused()
    await expect(insertTab).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Tab')
    const rtlInsertBar = ribbon.getByRole('toolbar', { name: 'Insert', exact: true })
    // Roving tabindex remembers Insert's previous focused tool (`Insert block`); Home returns to the start item (`Insert link`).
    await expect(rtlInsertBar.getByRole('button', { name: 'Insert block', exact: true })).toBeFocused()
    await page.keyboard.press('Home')
    await expect(rtlInsertBar.getByRole('button', { name: 'Insert link', exact: true })).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(rtlInsertBar.getByRole('button', { name: 'Insert image', exact: true })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(rtlInsertBar.getByRole('button', { name: 'Insert link', exact: true })).toBeFocused()

    const railBox = (await rail.boundingBox())!
    const cardBox = (await railSection.locator('[data-slot="card"]').boundingBox())!
    expect(railBox.x).toBeGreaterThan(cardBox.x)

    await brushMenuBtn.focus()
    await page.keyboard.press('ArrowDown')
    await expect(penBtn).toBeFocused()
    await expect(page.getByRole('menu')).toHaveCount(0)

    await brushMenuBtn.click()
    const rtlMenu = page.getByRole('menu', { name: 'Brush style' })
    await expect(rtlMenu).toBeVisible()
    await expect(rtlMenu).toHaveAttribute('dir', 'rtl')
    await expect(rtlMenu).toBeInViewport()
    await page.keyboard.press('Escape')
    await expect(rtlMenu).toBeHidden()
    await expect(brushMenuBtn).toBeFocused()

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360],
      preserveState: async () => {
        await expect(telemetry).toContainText('tool:crop')
        await expect(telemetry).toContainText('brush:rough')
        await expect(telemetry).toContainText('layerPreset:stacked')
      },
    })
  })

  assertNoErrors()
})

test.describe('Ribbon and ToolRail on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap ribbon tabs and rail tools/menus, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'ribbon-tool-rail')
    const telemetry = stage.getByTestId('ribbon-tool-rail-telemetry')
    const ribbon = stage.locator('[data-slot="ribbon"]')
    const rail = stage.locator('[data-slot="tool-rail"]')

    await ribbon.getByRole('tab', { name: 'Insert', exact: true }).tap()
    await expect(ribbon.getByRole('tab', { name: 'Insert', exact: true })).toHaveAttribute('aria-selected', 'true')
    await ribbon.getByRole('button', { name: 'Insert note', exact: true }).tap()
    await expect(telemetry).toContainText('ribbonAction:insert-note')

    await rail.getByRole('button', { name: 'Crop tool', exact: true }).tap()
    await expect(rail.getByRole('button', { name: 'Crop tool', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('tool:crop')

    await rail.getByRole('button', { name: 'Brush style', exact: true }).tap()
    const brushMenu = page.getByRole('menu', { name: 'Brush style' })
    await expect(brushMenu).toBeVisible()
    await brushMenu.getByRole('menuitem', { name: 'Marker' }).tap()
    await expect(brushMenu).toBeHidden()
    await expect(telemetry).toContainText('brush:marker')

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
