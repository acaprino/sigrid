// Per-component Playwright E2E suite for `TitleBar`, `WindowControls`, the `Toolbar` family (`ToolbarBrand`,
// `ToolbarButton`, `ToolbarGroup`, `ToolbarPager`, `ToolbarSearch`, `ToolbarSeparator`, `ToolbarSpacer`,
// `ToolbarTab`, `ToolbarTabs`, `ToolbarTitle`), `Menubar`, `AppMenu`, `ToolbarMenu`, `ToolbarSplitButton`,
// and `SelectionToolbar` (pointer & keyboard navigation, resizing, RTL, and mobile touch adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  readArrivals,
  readTabLine,
  setBenchState,
  setStageWidth,
  waitFrames,
  watchArrivals,
} from '../helpers/component-contract'

/** Verifies every enabled menu item inside an open menu meets the 44px touch target floor on coarse pointers. */
async function expectMenuItemTouchHeight(menu: Locator, minPx = 44): Promise<void> {
  const report = await menu.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const items = node.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([data-disabled]), [role="menuitemcheckbox"]:not([data-disabled]), [role="menuitemradio"]:not([data-disabled])',
    )
    for (const el of items) {
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.height < min - 0.5 || rect.width < min - 0.5) {
        issues.push(`${el.textContent?.trim() ?? el.tagName} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Menu items smaller than ${minPx}px touch height`).toEqual([])
}

test('Toolbar buttons answer a press in place and respect disabled, local and system preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar', { motion: 'premium' })
  const actions = stage.getByRole('toolbar', { name: 'Message actions' })
  const bold = actions.getByRole('button', { name: 'Bold' })
  const pin = actions.getByRole('button', { name: 'Pin', exact: true })
  const disabled = actions.getByRole('button', { name: 'Delete message' })
  const width = (button: Locator) => button.evaluate(node => node.getBoundingClientRect().width)
  await bold.hover()
  const resting = await width(bold)
  const neighbor = await pin.boundingBox()
  await page.mouse.down()
  await expect.poll(() => width(bold)).toBeLessThan(resting - 0.5)
  expect(await pin.boundingBox()).toEqual(neighbor)
  await page.mouse.up()
  await expect(bold).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => width(bold)).toBeCloseTo(resting, 2)

  await setBenchState(page, { motion: 'calm' })
  await bold.focus()
  await page.keyboard.down('Space')
  await expect.poll(() => width(bold)).toBeLessThan(resting - 0.5)
  await page.keyboard.up('Space')
  await expect(bold).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => width(bold)).toBeCloseTo(resting, 2)

  for (const button of [pin, disabled, bold]) {
    if (button === bold) await page.emulateMedia({ reducedMotion: 'reduce' })
    await button.focus()
    const before = await width(button)
    await page.keyboard.down('Space')
    await waitFrames(page, 4)
    expect(await width(button)).toBe(before)
    await page.keyboard.up('Space')
  }
  await expect(pin).toHaveAttribute('aria-pressed', 'true')
  await expect(bold).toHaveAttribute('aria-pressed', 'true')

  // A button its own click turns off is left while it comes back from the press: it ends at its resting size, by
  // pointer and by both keys, and so does a button held down when motion is turned off.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await setBenchState(page, { motion: 'premium' })
  const reply = actions.getByRole('button', { name: 'Reply', exact: true })
  const replyResting = await width(reply)
  await stage.getByRole('button', { name: 'Reply takes a moment' }).click()
  await reply.hover()
  await page.mouse.down()
  await page.waitForTimeout(80)
  await page.mouse.up()
  await expect(reply).toBeDisabled()
  await expect(reply).toBeEnabled()
  await expect.poll(() => width(reply)).toBeCloseTo(replyResting, 2)
  for (const key of ['Enter', 'Space']) {
    await reply.focus()
    await page.keyboard.down(key)
    await page.waitForTimeout(80)
    await page.keyboard.up(key)
    await expect(reply).toBeEnabled()
    await expect.poll(() => width(reply)).toBeCloseTo(replyResting, 2)
  }
  await bold.hover()
  await page.mouse.down()
  await expect.poll(() => width(bold)).toBeLessThan(resting - 0.5)
  await setBenchState(page, { motion: 'off' })
  await expect.poll(() => width(bold)).toBeCloseTo(resting, 2)
  await page.mouse.up()
  assertNoErrors()
})

/** The left edge of an element in the viewport. */
async function requireLeft(locator: Locator): Promise<number> {
  return locator.evaluate((node) => node.getBoundingClientRect().left)
}

test('ToolbarTabs slide the line of the chosen view, keep it still under the arrows and jump with motion off or reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar', { motion: 'off' })
  const tabs = stage.getByRole('group', { name: 'Workspace views' })
  const inbox = tabs.getByRole('button', { name: 'Inbox', exact: true })
  const drafts = tabs.getByRole('button', { name: 'Drafts', exact: true })
  const sent = tabs.getByRole('button', { name: 'Sent', exact: true })
  const marks = tabs.locator('[data-slot="highlight"]')

  // Motion off: one line, under the chosen view only, and nothing moves it.
  await expect(marks).toHaveCount(1)
  await expect(inbox.locator('[data-slot="highlight"]')).toHaveCount(1)
  const still = await readTabLine(inbox)
  expect(still.shown).toBe(true)
  expect((await readTabLine(drafts)).shown).toBe(false)

  // Motion on: the same line at rest (inset, edge, thickness, colour, corners), still one element, now one that slides.
  await setBenchState(page, { motion: 'premium' })
  await expect(inbox.locator('[data-slot="highlight"]')).toHaveCount(1)
  await expect(marks).toHaveCount(1)
  expect(await readTabLine(inbox)).toEqual(still)
  expect(await inbox.evaluate((node) => getComputedStyle(node, '::after').content)).toBe('none')

  const slide = await page.evaluate(async () => {
    const group = document.querySelector('[role="group"][aria-label="Workspace views"]')!
    const tab = (name: string) => [...group.querySelectorAll<HTMLElement>('[data-slot="toolbar-tab"]')].find((node) => node.textContent?.trim() === name)!
    const left = (name: string) => tab(name).querySelector('[data-slot="highlight"]')!.getBoundingClientRect().left
    const frame = () => new Promise((done) => requestAnimationFrame(done))
    const from = left('Inbox')
    tab('Sent').click()
    await frame()
    await frame()
    await frame()
    return { from, mid: left('Sent'), to: tab('Sent').getBoundingClientRect().left + 12 }
  })
  expect(slide.to).toBeGreaterThan(slide.from + 20)
  // On its way from Inbox to Sent: neither where it was nor already there.
  expect(slide.mid).toBeGreaterThan(slide.from + 0.5)
  expect(slide.mid).toBeLessThan(slide.to - 2)
  await expect(sent).toHaveAttribute('aria-current', 'page')
  // It lands exactly where the tab's own line would be.
  await expect.poll(async () => Math.abs((await requireLeft(sent.locator('[data-slot="highlight"]'))) - slide.to)).toBeLessThan(0.01)
  await expect(marks).toHaveCount(1)

  // The arrows only move the focus: the line stays under Sent, still, until a view is chosen.
  await sent.focus()
  const settled = await requireLeft(sent.locator('[data-slot="highlight"]'))
  await page.keyboard.press('ArrowLeft')
  await expect(drafts).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(inbox).toBeFocused()
  for (let frame = 0; frame < 4; frame += 1) {
    await waitFrames(page, 1)
    expect(await requireLeft(sent.locator('[data-slot="highlight"]'))).toBe(settled)
  }
  await expect(sent).toHaveAttribute('aria-current', 'page')

  // Motion off, then reduced motion: the line is under the new view at once, and no transition runs on it.
  for (const step of ['off', 'reduce'] as const) {
    if (step === 'off') await setBenchState(page, { motion: 'off' })
    else {
      await setBenchState(page, { motion: 'premium' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    await expect(marks).toHaveCount(1)
    const target = step === 'off' ? drafts : inbox
    const jump = await target.evaluate(async (node) => {
      ;(node as HTMLElement).click()
      await new Promise((done) => requestAnimationFrame(done))
      const mark = node.querySelector(':scope > [data-slot="highlight"]')
      const at = mark ? Math.round((mark.getBoundingClientRect().left - node.getBoundingClientRect().left) * 100) / 100 : null
      return { current: node.getAttribute('aria-current'), at, running: node.getAnimations({ subtree: true }).length }
    })
    expect(jump).toEqual({ current: 'page', at: 12, running: 0 })
    expect((await readTabLine(target)).shown).toBe(true)
    await expect(marks).toHaveCount(1)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assertNoErrors()
})

test('ToolbarTabs draw the same line at rest with motion on under bold tabs and a neutral selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  for (const theme of ['dreamdiver', 'kinetic'] as const) {
    const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar', { motion: 'off', theme })
    const inbox = stage.getByRole('group', { name: 'Workspace views' }).getByRole('button', { name: 'Inbox', exact: true })
    const still = await readTabLine(inbox)
    expect(still.shown, theme).toBe(true)
    await setBenchState(page, { motion: 'premium' })
    await expect(inbox.locator('[data-slot="highlight"]')).toHaveCount(1)
    expect(await readTabLine(inbox), theme).toEqual(still)
    assertNoErrors()
  }
})

test('Menubar menus keep their items still in Rich while a toolbar menu lets them arrive', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar', { motion: 'premium' })
  const menubar = stage.getByTestId('menubar-section').getByRole('menubar', { name: 'Editor menu' })
  const fileMenu = page.getByRole('menu', { name: 'File' })
  const editMenu = page.getByRole('menu', { name: 'Edit' })

  // A bar is swept with the pointer and the arrows: each menu opens with its surface and all of its items.
  await watchArrivals(page)
  await menubar.getByRole('menuitem', { name: 'File', exact: true }).click()
  await expect(fileMenu).toBeVisible()
  await expect(fileMenu).toHaveAttribute('data-surface-motion', 'popup')
  await expect(fileMenu).not.toHaveAttribute('data-items-arriving')
  await page.keyboard.press('ArrowRight')
  await expect(editMenu).toBeVisible()
  await expect(editMenu).not.toHaveAttribute('data-items-arriving')
  await expect(editMenu.getByRole('menuitem', { name: /Undo/ })).toHaveCSS('opacity', '1')
  await waitFrames(page, 4)
  expect(await readArrivals(page)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(editMenu).toBeHidden()

  // A menu opened from one button a few times a session is the other case.
  await stage.getByTestId('menus-section').getByRole('button', { name: 'Sort' }).click()
  await expect.poll(async () => (await readArrivals(page)).length).toBeGreaterThan(1)
  expect((await readArrivals(page)).slice(0, 2).map((row) => row.delay)).toEqual([0, 16])
  await page.keyboard.press('Escape')

  assertNoErrors()
})

test('TitleBar, Toolbar family, Menubar, ToolbarMenu, ToolbarSplitButton and SelectionToolbar behavior, resizing and RTL', async ({
  page,
}) => {
  const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar')
  const telemetry = stage.getByTestId('toolbar-menubar-telemetry')

  const titleBarSection = stage.getByTestId('titlebar-section')
  const toolbarSection = stage.getByTestId('toolbar-section')
  const menubarSection = stage.getByTestId('menubar-section')
  const menusSection = stage.getByTestId('menus-section')
  const selectionSection = stage.getByTestId('selection-section')

  await test.step('TitleBar hosts ToolbarBrand, ToolbarTitle, ToolbarSpacer and WindowControls with drag attrs and maximize toggle', async () => {
    const titleBar = titleBarSection.locator('[data-slot="title-bar"]')
    await expect(titleBar).toBeVisible()
    await expect(titleBar).toHaveAttribute('data-tauri-drag-region', '')
    await expect(titleBar.locator('[data-slot="toolbar-brand-mark"]')).toHaveText('A')
    await expect(titleBar.locator('[data-slot="toolbar-brand-name"]')).toHaveText('Atlas')
    await expect(titleBar.locator('[data-slot="toolbar-title"]')).toHaveText('Studio workspace')
    await expect(titleBar.locator('[data-slot="toolbar-spacer"]')).toHaveAttribute('data-tauri-drag-region', '')

    const windowControls = titleBar.locator('[data-slot="window-controls"]')
    const minimizeBtn = windowControls.getByRole('button', { name: 'Minimize', exact: true })
    const maximizeBtn = windowControls.getByRole('button', { name: 'Maximize', exact: true })
    const closeBtn = windowControls.getByRole('button', { name: 'Close', exact: true })

    await expect(minimizeBtn).toHaveAttribute('data-window-control', 'minimize')
    await expect(maximizeBtn).toHaveAttribute('data-window-control', 'maximize')
    await expect(closeBtn).toHaveAttribute('data-window-control', 'close')

    await minimizeBtn.click()
    await expect(telemetry).toContainText('window:minimize')

    await maximizeBtn.click()
    await expect(telemetry).toContainText('window:maximize')
    await expect(telemetry).toContainText('max:true')
    const restoreBtn = windowControls.getByRole('button', { name: 'Restore', exact: true })
    await expect(restoreBtn).toHaveAttribute('data-window-control', 'restore')

    await restoreBtn.click()
    await expect(telemetry).toContainText('window:restore')
    await expect(telemetry).toContainText('max:false')
    await expect(maximizeBtn).toBeVisible()

    await closeBtn.click()
    await expect(telemetry).toContainText('window:close')

    // Leave window maximized so state persistence across responsive sweep is observable.
    await maximizeBtn.click()
    await expect(restoreBtn).toBeVisible()
    await expect(telemetry).toContainText('max:true')
  })

  const navBar = toolbarSection.getByRole('toolbar', { name: 'Workspace navigation' })
  const actionsBar = toolbarSection.getByRole('toolbar', { name: 'Message actions' })
  const boldBtn = actionsBar.getByRole('button', { name: 'Bold', exact: true })
  const pinBtn = actionsBar.getByRole('button', { name: 'Pin', exact: true })

  await test.step('Toolbar family supports ToolbarTabs click & arrows, ToolbarSearch typing/clear/Escape, ToolbarButton states and ToolbarPager boundaries', async () => {
    // ToolbarTabs & ToolbarTab: click switching and roving arrow-key + Enter activation.
    const tabsGroup = navBar.getByRole('group', { name: 'Workspace views' })
    const inboxTab = tabsGroup.getByRole('button', { name: 'Inbox', exact: true })
    const draftsTab = tabsGroup.getByRole('button', { name: 'Drafts', exact: true })
    const sentTab = tabsGroup.getByRole('button', { name: 'Sent', exact: true })

    await expect(inboxTab).toHaveAttribute('aria-current', 'page')
    await expect(draftsTab).not.toHaveAttribute('aria-current', 'page')

    await sentTab.click()
    await expect(sentTab).toHaveAttribute('aria-current', 'page')
    await expect(inboxTab).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('tab:sent')

    await sentTab.focus()
    await expect(sentTab).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(draftsTab).toBeFocused()
    // Moving focus does not switch the current view until Enter or Space confirms it.
    await expect(sentTab).toHaveAttribute('aria-current', 'page')
    await page.keyboard.press('Enter')
    await expect(draftsTab).toHaveAttribute('aria-current', 'page')
    await expect(sentTab).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('tab:drafts')

    await page.keyboard.press('Home')
    await expect(inboxTab).toBeFocused()
    await page.keyboard.press('End')
    const searchTrigger = navBar.getByRole('button', { name: 'Filter messages', exact: true })
    await expect(searchTrigger).toBeFocused()
    await expect(navBar.locator('[tabindex="0"]')).toHaveCount(1)

    // ToolbarSearch: click opens & focuses searchbox, arrow keys stay in input, clear empties in place, Escape closes & restores focus.
    await expect(searchTrigger).toHaveAttribute('aria-expanded', 'false')
    await searchTrigger.click()
    const searchInput = navBar.getByRole('searchbox', { name: 'Filter messages' })
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeFocused()

    await searchInput.fill('roadmap')
    await expect(telemetry).toContainText('search:roadmap')
    const clearSearchBtn = navBar.getByRole('button', { name: 'Clear the search', exact: true })
    await expect(clearSearchBtn).toBeVisible()

    // Field navigation keys stay inside SearchField rather than roving to sibling toolbar tabs.
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Home')
    await expect(searchInput).toBeFocused()

    await clearSearchBtn.click()
    await expect(searchInput).toHaveValue('')
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeFocused()
    await expect(telemetry).toContainText('search:empty')

    await searchInput.fill('urgent')
    await expect(telemetry).toContainText('search:urgent')
    await page.keyboard.press('Escape')
    await expect(searchInput).toBeHidden()
    await expect(searchTrigger).toBeVisible()
    await expect(searchTrigger).toBeFocused()
    await expect(telemetry).toContainText('search:empty')

    // ToolbarGroup, ToolbarSeparator, ToolbarSpacer, ToolbarButton click/pressed/disabled/roving keys, and ToolbarPager boundaries.
    await expect(actionsBar.getByRole('group', { name: 'Formatting' })).toBeVisible()
    await expect(actionsBar.getByRole('separator')).toHaveCount(1)
    await expect(actionsBar.locator('[data-slot="toolbar-spacer"]')).toHaveCount(1)

    const replyBtn = actionsBar.getByRole('button', { name: 'Reply', exact: true })
    const deleteBtn = actionsBar.getByRole('button', { name: 'Delete message', exact: true })
    const sendBtn = actionsBar.getByRole('button', { name: 'Send message', exact: true })
    const pager = actionsBar.locator('[data-slot="toolbar-pager"]')
    const pagerCount = pager.locator('[data-slot="toolbar-pager-count"]')
    const prevBtn = pager.getByRole('button', { name: 'Previous item', exact: true })
    const nextBtn = pager.getByRole('button', { name: 'Next item', exact: true })

    await expect(boldBtn).toHaveAttribute('aria-pressed', 'false')
    await boldBtn.click()
    await expect(boldBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('bold:true')

    await expect(pinBtn).toHaveAttribute('aria-pressed', 'false')
    await pinBtn.focus()
    await page.keyboard.press('Space')
    await expect(pinBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('pin:true')

    await replyBtn.click()
    await expect(telemetry).toContainText('tb:reply')

    await expect(sendBtn).toHaveAttribute('data-variant', 'default')
    await sendBtn.click()
    await expect(telemetry).toContainText('tb:send')

    // Disabled ToolbarButton stays reachable via arrows (aria-disabled) but refuses clicks and Enter.
    await expect(deleteBtn).toBeDisabled()
    await expect(deleteBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(deleteBtn).toHaveAttribute('data-disabled', '')
    await deleteBtn.click({ force: true })
    await expect(telemetry).toContainText('tb:send')

    await boldBtn.focus()
    await page.keyboard.press('ArrowRight')
    await expect(pinBtn).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(replyBtn).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(deleteBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('tb:send')
    await page.keyboard.press('ArrowRight')
    await expect(sendBtn).toBeFocused()
    await page.keyboard.press('Home')
    await expect(boldBtn).toBeFocused()
    await page.keyboard.press('End')
    await expect(nextBtn).toBeFocused()
    await expect(actionsBar.locator('[tabindex="0"]')).toHaveCount(1)

    // ToolbarPager: boundary disable at page 1 and page 4, stepping forward and back.
    await expect(pagerCount).toHaveText('1 of 4')
    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeEnabled()

    await nextBtn.click()
    await expect(pagerCount).toHaveText('2 of 4')
    await expect(prevBtn).toBeEnabled()
    await nextBtn.click()
    await expect(pagerCount).toHaveText('3 of 4')
    await nextBtn.click()
    await expect(pagerCount).toHaveText('4 of 4')
    await expect(nextBtn).toBeDisabled()
    await expect(telemetry).toContainText('page:4')

    await nextBtn.click({ force: true })
    await expect(pagerCount).toHaveText('4 of 4')

    await prevBtn.click()
    await prevBtn.click()
    await expect(pagerCount).toHaveText('2 of 4')
    await expect(prevBtn).toBeEnabled()
    await expect(nextBtn).toBeEnabled()
    await expect(telemetry).toContainText('page:2')
  })

  const menubar = menubarSection.getByRole('menubar', { name: 'Editor menu' })
  const fileTrigger = menubar.getByRole('menuitem', { name: 'File', exact: true })
  const editTrigger = menubar.getByRole('menuitem', { name: 'Edit', exact: true })
  const viewTrigger = menubar.getByRole('menuitem', { name: 'View', exact: true })
  const fileMenu = page.getByRole('menu', { name: 'File' })
  const editMenu = page.getByRole('menu', { name: 'Edit' })
  const viewMenu = page.getByRole('menu', { name: 'View' })

  await test.step('Menubar switches open menus with ArrowRight/ArrowLeft, activates via ArrowDown/Enter, handles shortcuts, disabled items, submenu, checkbox/radio and Escape', async () => {
    await expect(menubar.locator('[tabindex="0"]')).toHaveCount(1)
    await expect(fileTrigger).toHaveAttribute('tabindex', '0')

    // Click opens File menu; shortcut renders and disabled item ignores activation.
    await fileTrigger.click()
    await expect(fileMenu).toBeVisible()
    await expect(fileMenu).toBeFocused()
    await expect(fileMenu.locator('[data-slot="dropdown-menu-shortcut"]')).toHaveText(['Ctrl N'])

    const revertItem = fileMenu.getByRole('menuitem', { name: 'Revert' })
    await expect(revertItem).toHaveAttribute('aria-disabled', 'true')
    await revertItem.click({ force: true })
    await expect(fileMenu).toBeVisible()
    await expect(telemetry).toContainText('menu:none')

    // ArrowRight switches seamlessly File -> Edit -> View; ArrowLeft returns View -> Edit; ArrowDown skips disabled Redo; Enter activates Duplicate.
    await page.keyboard.press('ArrowRight')
    await expect(fileMenu).toBeHidden()
    await expect(editMenu).toBeVisible()
    await expect(editMenu).toBeFocused()
    await expect(editMenu.getByRole('menuitem', { name: /Undo/ })).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('ArrowRight')
    await expect(editMenu).toBeHidden()
    await expect(viewMenu).toBeVisible()
    await expect(viewMenu).toBeFocused()
    await expect(viewMenu.getByRole('menuitemcheckbox', { name: 'Show ruler' })).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('ArrowLeft')
    await expect(viewMenu).toBeHidden()
    await expect(editMenu).toBeVisible()
    await expect(editMenu).toBeFocused()
    await expect(editMenu.getByRole('menuitem', { name: /Undo/ })).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('ArrowDown')
    await expect(editMenu.getByRole('menuitem', { name: /Duplicate/ })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(editMenu).toBeHidden()
    await expect(editTrigger).toBeFocused()
    await expect(telemetry).toContainText('menu:duplicate')

    // File submenu opens and picks PDF document.
    await fileTrigger.click()
    await expect(fileMenu).toBeVisible()
    await expect(fileMenu).toBeFocused()
    await fileMenu.getByRole('menuitem', { name: 'Export as' }).click()
    const subMenu = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(subMenu).toBeVisible()
    await subMenu.getByRole('menuitem', { name: 'PDF document' }).click()
    await expect(subMenu).toBeHidden()
    await expect(fileMenu).toBeHidden()
    await expect(telemetry).toContainText('menu:export-pdf')

    // View checkbox (closeOnSelect=false), radio group, and Escape focus restoration.
    await viewTrigger.click()
    await expect(viewMenu).toBeVisible()
    await expect(viewMenu).toBeFocused()

    const rulerCheckbox = viewMenu.getByRole('menuitemcheckbox', { name: 'Show ruler' })
    await expect(rulerCheckbox).toHaveAttribute('aria-checked', 'false')
    await rulerCheckbox.click()
    await expect(viewMenu).toBeVisible()
    await expect(rulerCheckbox).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('ruler:true')

    await viewMenu.getByRole('menuitemradio', { name: '125%' }).click()
    await expect(viewMenu).toBeHidden()
    await expect(telemetry).toContainText('zoom:125')

    await viewTrigger.click()
    await expect(viewMenu).toBeVisible()
    await expect(viewMenu).toBeFocused()
    await expect(viewMenu.getByRole('menuitemradio', { name: '125%' })).toHaveAttribute('aria-checked', 'true')
    await expect(viewMenu.getByRole('menuitemradio', { name: '100%' })).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('Escape')
    await expect(viewMenu).toBeHidden()
    await expect(viewTrigger).toBeFocused()

    // The flush form (a title bar's menus) marks keyboard focus with the 2px ring of R8, inside the trigger, and the
    // arrows carry it to the next trigger: a tint alone was the hover state.
    const flush = menubarSection.getByRole('menubar', { name: 'Window menu' })
    const windowTrigger = flush.getByRole('menuitem', { name: 'Window', exact: true })
    const helpTrigger = flush.getByRole('menuitem', { name: 'Help', exact: true })
    const ringOf = (trigger: Locator) => trigger.evaluate((el) => {
      const style = getComputedStyle(el)
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`
    })
    await viewTrigger.focus()
    await page.keyboard.press('Tab')
    await expect(windowTrigger).toBeFocused()
    await expect.poll(() => ringOf(windowTrigger)).toBe('solid 2px -2px')
    await page.keyboard.press('ArrowRight')
    await expect(helpTrigger).toBeFocused()
    await expect.poll(() => ringOf(helpTrigger)).toBe('solid 2px -2px')
    expect(await ringOf(windowTrigger)).not.toContain('solid')
    const ring = await helpTrigger.evaluate((el) => {
      let ground = 'rgb(255, 255, 255)'
      for (let node = el.parentElement; node; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor
        if (!/(?:, 0\)|\/ 0\)|transparent)$/.test(color)) { ground = color; break }
      }
      return [getComputedStyle(el).outlineColor, ground]
    })
    expect(await contrastOf(page, ring[0]!, ring[1]!)).toBeGreaterThanOrEqual(3)
  })

  await test.step('AppMenu, ToolbarMenu and ToolbarSplitButton (including primaryDisabled with active secondary menu) work cleanly', async () => {
    // AppMenu: opens grouped submenus, respects disabled group, picks item, and closes on Escape.
    const appMenuBtn = menusSection.getByRole('button', { name: 'Application menu', exact: true })
    const appMenuPopup = page.getByRole('menu', { name: 'Application menu' })

    await appMenuBtn.click()
    await expect(appMenuPopup).toBeVisible()
    await expect(appMenuPopup).toBeFocused()
    await expect(appMenuPopup.getByRole('menuitem', { name: 'Share' })).toHaveAttribute('aria-disabled', 'true')
    await appMenuPopup.getByRole('menuitem', { name: 'Create' }).click()
    const appSub = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(appSub).toBeVisible()
    await appSub.getByRole('menuitem', { name: 'New folder' }).click()
    await expect(appSub).toBeHidden()
    await expect(appMenuPopup).toBeHidden()
    await expect(telemetry).toContainText('app:new-folder')

    await appMenuBtn.click()
    await expect(appMenuPopup).toBeVisible()
    await expect(appMenuPopup).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(appMenuPopup).toBeHidden()
    await expect(appMenuBtn).toBeFocused()

    // ToolbarMenu: open, pick item, and Escape close with focus return.
    const sortBtn = menusSection.getByRole('button', { name: 'Sort', exact: true })
    const sortPopup = page.getByRole('menu', { name: 'Sort' })

    await sortBtn.click()
    await expect(sortPopup).toBeVisible()
    await expect(sortPopup).toBeFocused()
    await sortPopup.getByRole('menuitem', { name: 'Newest first' }).click()
    await expect(sortPopup).toBeHidden()
    await expect(sortBtn).toBeFocused()
    await expect(telemetry).toContainText('sort:newest')

    await sortBtn.click()
    await expect(sortPopup).toBeVisible()
    await expect(sortPopup).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(sortPopup).toBeHidden()
    await expect(sortBtn).toBeFocused()

    // ToolbarSplitButton: primary click, secondary dropdown item pick, and primaryDisabled keeping secondary menu clickable.
    const splitGroup = menusSection.getByRole('group', { name: 'Export' })
    const primaryBtn = splitGroup.getByRole('button', { name: 'Export', exact: true })
    const splitMenuBtn = splitGroup.getByRole('button', { name: 'Other export formats', exact: true })
    const splitPopup = page.getByRole('menu', { name: 'Other export formats' })
    // Its line takes no room: the pair is as tall as each of its halves.
    const splitHeight = (await splitGroup.boundingBox())!.height
    expect(splitHeight).toBe((await primaryBtn.boundingBox())!.height)
    expect(splitHeight).toBe((await splitMenuBtn.boundingBox())!.height)

    await primaryBtn.click()
    await expect(telemetry).toContainText('split:primary-export')

    // The fill of the open menu leaves the line around the pair in sight.
    const splitBox = (await splitGroup.boundingBox())!
    const edge = { x: Math.round(splitBox.x + splitBox.width) - 1, y: Math.round(splitBox.y + splitBox.height / 2), width: 1, height: 4 }
    await page.mouse.move(0, 0)
    const closedEdge = await page.screenshot({ clip: edge })
    await splitMenuBtn.click()
    await expect(splitPopup).toBeVisible()
    await expect(splitPopup).toBeFocused()
    expect((await page.screenshot({ clip: edge })).equals(closedEdge)).toBe(true)
    await splitPopup.getByRole('menuitem', { name: 'Export PDF' }).click()
    await expect(splitPopup).toBeHidden()
    await expect(splitMenuBtn).toBeFocused()
    await expect(telemetry).toContainText('split:menu-pdf')

    // AGENTS.md rule: `primaryDisabled` disables only the primary action while secondary menu remains openable & clickable.
    await menusSection.getByRole('button', { name: 'Disable primary export', exact: true }).click()
    await expect(primaryBtn).toBeDisabled()
    await expect(primaryBtn).toHaveAttribute('aria-disabled', 'true')
    await primaryBtn.click({ force: true })
    await expect(telemetry).toContainText('split:menu-pdf')

    await expect(splitMenuBtn).toBeEnabled()
    await splitMenuBtn.click()
    await expect(splitPopup).toBeVisible()
    await expect(splitPopup).toBeFocused()
    await expect(splitPopup.getByRole('menuitem', { name: 'Export PDF' })).toHaveAttribute('aria-disabled', 'true')
    await splitPopup.getByRole('menuitem', { name: 'Export CSV' }).click()
    await expect(splitPopup).toBeHidden()
    await expect(splitMenuBtn).toBeFocused()
    await expect(telemetry).toContainText('split:menu-csv')
  })

  const selectionBar = selectionSection.locator('[data-slot="selection-toolbar"]')
  const alphaBtn = selectionSection.getByRole('button', { name: 'Select Alpha', exact: true })
  const betaBtn = selectionSection.getByRole('button', { name: 'Select Beta', exact: true })

  await test.step('SelectionToolbar mounts when selected count > 0, fires batch actions, clears to 0 and supports Escape focus return', async () => {
    await expect(selectionBar).toHaveCount(0)
    await expect(telemetry).toContainText('sel:0')

    await alphaBtn.click()
    await expect(selectionBar).toBeVisible()
    await expect(selectionBar.getByRole('status')).toHaveText('1 selected')
    await expect(telemetry).toContainText('sel:1')

    await betaBtn.click()
    await expect(selectionBar.getByRole('status')).toHaveText('2 selected')
    await expect(telemetry).toContainText('sel:2')

    await selectionBar.getByRole('button', { name: 'Archive selected', exact: true }).click()
    await expect(telemetry).toContainText('batch:archive:2')

    await selectionBar.getByRole('button', { name: 'Clear selection', exact: true }).click()
    await expect(selectionBar).toHaveCount(0)
    await expect(telemetry).toContainText('sel:0')
    await expect(alphaBtn).toBeFocused()

    // Escape inside SelectionToolbar clears selection and returns focus. Its actions are icon-only, so a keyboard
    // focus shows a hint: the hint takes the first Escape and leaves the selection, the next one clears.
    await alphaBtn.click()
    await expect(selectionBar).toBeVisible()
    await selectionSection.getByRole('button', { name: 'Select Gamma', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(selectionBar.getByRole('button', { name: 'Clear selection', exact: true })).toBeFocused()
    const hint = page.locator('[data-slot="tooltip-content"]')
    await expect(hint).toContainText('Clear selection')
    // The arrows and Home hand the hint on from tool to tool.
    await page.keyboard.press('ArrowRight')
    await expect(selectionBar.getByRole('button', { name: 'Archive selected', exact: true })).toBeFocused()
    await expect(hint.filter({ hasText: 'Archive selected' })).toBeVisible()
    await expect(hint).toHaveCount(1)
    await page.keyboard.press('Home')
    await expect(hint.filter({ hasText: 'Clear selection' })).toBeVisible()
    await expect(hint).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(hint).toBeHidden()
    await expect(telemetry).toContainText('sel:1')
    await page.keyboard.press('Escape')
    await expect(selectionBar).toHaveCount(0)
    await expect(telemetry).toContainText('sel:0')
    await expect(alphaBtn).toBeFocused()

    // Keep 2 items selected so SelectionToolbar is also covered by narrow resizing, RTL and auditPage sweeps.
    await alphaBtn.click()
    await betaBtn.click()
    await expect(selectionBar.getByRole('status')).toHaveText('2 selected')
  })

  await test.step('resizing across [720, 360, 240], RTL direction and responsive sweep preserve state with zero overflow or audit findings', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      if (width === 240) {
        // Under 256px toolbar width, ToolbarTitle hides gracefully while WindowControls stays cleanly in bounds.
        await expect(titleBarSection.locator('[data-slot="toolbar-title"]')).toBeHidden()
        await expect(titleBarSection.locator('[data-slot="window-controls"]')).toBeVisible()
      }
    }
    await setStageWidth(page, null)

    // Verify RTL arrow navigation reversal on Toolbar and Menubar without horizontal overflow.
    await setBenchState(page, { dir: 'rtl' })
    await expectNoHorizontalOverflow(stage)

    await boldBtn.focus()
    await expect(boldBtn).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(pinBtn).toBeFocused()

    await fileTrigger.click()
    await expect(fileMenu).toBeVisible()
    await expect(fileMenu).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(fileMenu).toBeHidden()
    await expect(editMenu).toBeVisible()
    await expect(editMenu).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(editMenu).toBeHidden()
    await expect(editTrigger).toBeFocused()

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('max:true')
        await expect(telemetry).toContainText('tab:drafts')
        await expect(telemetry).toContainText('page:2')
        await expect(telemetry).toContainText('bold:true')
        await expect(telemetry).toContainText('ruler:true')
        await expect(telemetry).toContainText('zoom:125')
        await expect(telemetry).toContainText('split:menu-csv')
        await expect(telemetry).toContainText('sel:2')
        await expect(selectionBar).toBeVisible()
      },
    })
  })

  assertNoErrors()
})

test.describe('Toolbar and menubar on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap toolbar actions, split-button menu, selection toolbar, pager, 44px touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'toolbar-menubar')
    const telemetry = stage.getByTestId('toolbar-menubar-telemetry')

    const titleBarSection = stage.getByTestId('titlebar-section')
    const toolbarSection = stage.getByTestId('toolbar-section')
    const menubarSection = stage.getByTestId('menubar-section')
    const menusSection = stage.getByTestId('menus-section')
    const selectionSection = stage.getByTestId('selection-section')

    // Tap WindowControls maximize toggle.
    await titleBarSection.getByRole('button', { name: 'Maximize', exact: true }).tap()
    await expect(titleBarSection.getByRole('button', { name: 'Restore', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('max:true')

    // Tap ToolbarTab, ToolbarSearch, ToolbarButton toggle, and ToolbarPager stepping.
    const navBar = toolbarSection.getByRole('toolbar', { name: 'Workspace navigation' })
    const draftsTab = navBar.getByRole('button', { name: 'Drafts', exact: true })
    await draftsTab.tap()
    await expect(draftsTab).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('tab:drafts')

    await navBar.getByRole('button', { name: 'Filter messages', exact: true }).tap()
    const searchInput = navBar.getByRole('searchbox', { name: 'Filter messages' })
    await expect(searchInput).toBeVisible()
    await searchInput.fill('sync')
    await expect(telemetry).toContainText('search:sync')
    await navBar.getByRole('button', { name: 'Clear the search', exact: true }).tap()
    await expect(searchInput).toHaveValue('')
    await page.keyboard.press('Escape')
    await expect(searchInput).toBeHidden()

    const actionsBar = toolbarSection.getByRole('toolbar', { name: 'Message actions' })
    const boldBtn = actionsBar.getByRole('button', { name: 'Bold', exact: true })
    await boldBtn.tap()
    await expect(boldBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('bold:true')

    const pager = actionsBar.locator('[data-slot="toolbar-pager"]')
    const pagerCount = pager.locator('[data-slot="toolbar-pager-count"]')
    const prevBtn = pager.getByRole('button', { name: 'Previous item', exact: true })
    const nextBtn = pager.getByRole('button', { name: 'Next item', exact: true })
    await expect(prevBtn).toBeDisabled()
    await nextBtn.tap()
    await expect(pagerCount).toHaveText('2 of 4')
    await expect(prevBtn).toBeEnabled()
    await prevBtn.tap()
    await expect(pagerCount).toHaveText('1 of 4')
    await expect(prevBtn).toBeDisabled()
    await nextBtn.tap()
    await expect(pagerCount).toHaveText('2 of 4')
    await expect(telemetry).toContainText('page:2')

    // Tap ToolbarSplitButton primary action, open secondary menu, then test primaryDisabled on touch.
    const splitGroup = menusSection.getByRole('group', { name: 'Export' })
    const primaryBtn = splitGroup.getByRole('button', { name: 'Export', exact: true })
    const splitMenuBtn = splitGroup.getByRole('button', { name: 'Other export formats', exact: true })
    const splitPopup = page.getByRole('menu', { name: 'Other export formats' })

    await primaryBtn.tap()
    await expect(telemetry).toContainText('split:primary-export')

    await splitMenuBtn.tap()
    await expect(splitPopup).toBeVisible()
    await expectMenuItemTouchHeight(splitPopup, 44)
    await splitPopup.getByRole('menuitem', { name: 'Export CSV' }).tap()
    await expect(splitPopup).toBeHidden()
    await expect(telemetry).toContainText('split:menu-csv')

    await menusSection.getByRole('button', { name: 'Disable primary export', exact: true }).tap()
    await expect(primaryBtn).toBeDisabled()
    await splitMenuBtn.tap()
    await expect(splitPopup).toBeVisible()
    await expectMenuItemTouchHeight(splitPopup, 44)
    await splitPopup.getByRole('menuitem', { name: 'Export JSON' }).tap()
    await expect(splitPopup).toBeHidden()
    await expect(telemetry).toContainText('split:menu-json')

    // Tap Menubar View trigger and choose radio item.
    const menubar = menubarSection.getByRole('menubar', { name: 'Editor menu' })
    await menubar.getByRole('menuitem', { name: 'View', exact: true }).tap()
    const viewMenu = page.getByRole('menu', { name: 'View' })
    await expect(viewMenu).toBeVisible()
    await expectMenuItemTouchHeight(viewMenu, 44)
    await viewMenu.getByRole('menuitemradio', { name: '125%' }).tap()
    await expect(viewMenu).toBeHidden()
    await expect(telemetry).toContainText('zoom:125')

    // Tap items to show SelectionToolbar, verify touch targets & audit with bar open, fire batch action & clear.
    const selectionBar = selectionSection.locator('[data-slot="selection-toolbar"]')
    await selectionSection.getByRole('button', { name: 'Select Alpha', exact: true }).tap()
    await selectionSection.getByRole('button', { name: 'Select Beta', exact: true }).tap()
    await expect(selectionBar).toBeVisible()
    await expect(selectionBar.getByRole('status')).toHaveText('2 selected')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await selectionBar.getByRole('button', { name: 'Archive selected', exact: true }).tap()
    await expect(telemetry).toContainText('batch:archive:2')
    await selectionBar.getByRole('button', { name: 'Clear selection', exact: true }).tap()
    await expect(selectionBar).toHaveCount(0)
    await expect(telemetry).toContainText('sel:0')

    // Keep one item selected for dark & RTL mobile audits.
    await selectionSection.getByRole('button', { name: 'Select Alpha', exact: true }).tap()
    await expect(selectionBar).toBeVisible()

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
