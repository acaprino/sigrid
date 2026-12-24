// Per-component Playwright E2E suite for `DropdownMenu*` and `ContextMenu` (pointer & keyboard open/navigation,
// disabled item skipping, header/label/separator/shortcut, checkbox & radio groups, submenu, Escape & outside click,
// `animated` popup surface motion & bottom-edge flip, ContextMenu right-click/Shift+F10/edge clamping, resize & touch).
import { expect, test, type Locator } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  pointerLooks,
  readArrivals,
  setBenchState,
  setStageWidth,
  waitFrames,
  watchArrivals,
} from '../helpers/component-contract'

/** Verifies every enabled menu item inside an open menu meets the 44px touch height minimum on coarse pointers. */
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

test('DropdownMenu and ContextMenu behavior, animated popup flip, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'dropdown-menu')
  const telemetry = stage.getByTestId('dropdown-menu-telemetry')
  const trigger = stage.getByRole('button', { name: 'Workspace menu', exact: true })
  const menu = page.getByRole('menu', { name: 'Ada Lovelace' })

  await test.step('opens via Enter, Space, ArrowDown and click; skips disabled items; activates item; closes on Escape and outside click', async () => {
    await expect(trigger).toHaveAttribute('data-state', 'closed')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')

    // Enter opens menu, focuses it, highlights first enabled item; Escape closes and returns focus to trigger.
    await trigger.focus()
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(menu).toBeVisible()
    await expect(menu).toBeFocused()
    await expect(trigger).toHaveAttribute('data-state', 'open')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(menu.getByRole('menuitem', { name: /Rename/ })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('data-state', 'closed')

    // While its layer is open the trigger keeps the fill of the pointer, wherever the pointer is.
    for (const theme of ['base', 'lume', 'ashfall', 'neotokyo']) {
      await setBenchState(page, { theme })
      await page.mouse.move(0, 0)
      const fill = () => trigger.evaluate((el) => getComputedStyle(el).backgroundColor)
      const closed = await fill()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(menu).toBeVisible()
      expect(await fill(), theme).not.toBe(closed)
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
      await expect.poll(fill, { message: theme }).toBe(closed)
    }
    await setBenchState(page, { theme: 'base' })

    // Space also opens menu with first enabled item highlighted; Escape closes and restores focus.
    await page.keyboard.press('Space')
    await expect(menu).toBeVisible()
    await expect(menu).toBeFocused()
    await expect(menu.getByRole('menuitem', { name: /Rename/ })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()

    // The highlight is the keyboard cursor: in dark it is seen on the card, in the base and in every theme named here
    // (Neotokyo tints its menus). A destructive row answers the press too, and its words still read.
    await setBenchState(page, { scheme: 'dark' })
    for (const theme of ['base', 'ashfall', 'neotokyo', 'andante']) {
      await setBenchState(page, { theme })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const highlighted = menu.locator('[data-highlighted]')
      await expect(highlighted).toHaveText(/Rename/)
      const card = await menu.evaluate((el) => getComputedStyle(el).backgroundColor)
      const fill = await highlighted.evaluate((el) => getComputedStyle(el).backgroundColor)
      expect(await contrastOf(page, fill, card), `${theme}: the highlighted row on its card`).toBeGreaterThan(1.12)
      const remove = await pointerLooks(menu.getByRole('menuitem', { name: 'Delete' }))
      expect(remove.press.fill).not.toBe(remove.hover.fill)
      expect((await contrastOf(page, remove.press.ink, card)) / (await contrastOf(page, remove.press.fill, card)), `${theme}: Delete while pressed`).toBeGreaterThanOrEqual(4.5)
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
    }
    await setBenchState(page, { scheme: 'light', theme: 'base' })
    await trigger.focus()

    // ArrowDown opens menu; ArrowDown/ArrowUp skip disabled "Archive"; Enter activates item and returns focus.
    await page.keyboard.press('ArrowDown')
    await expect(menu).toBeVisible()
    await expect(menu).toBeFocused()
    const renameItem = menu.getByRole('menuitem', { name: /Rename/ })
    const archiveItem = menu.getByRole('menuitem', { name: 'Archive' })
    const duplicateItem = menu.getByRole('menuitem', { name: /Duplicate/ })

    await expect(renameItem).toHaveAttribute('data-highlighted', '')
    await expect(archiveItem).toHaveAttribute('aria-disabled', 'true')
    await expect(archiveItem).toHaveAttribute('data-disabled', '')

    await page.keyboard.press('ArrowDown')
    await expect(duplicateItem).toHaveAttribute('data-highlighted', '')
    await expect(archiveItem).not.toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('ArrowUp')
    await expect(renameItem).toHaveAttribute('data-highlighted', '')

    await page.keyboard.press('Enter')
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(telemetry).toContainText('action:rename')

    // Click opens menu; Header names & describes the menu, labels/separators/shortcuts render, disabled ignores click, outside click closes.
    await trigger.click()
    await expect(menu).toBeVisible()

    const headerTitle = menu.locator('[data-slot="dropdown-menu-header-title"]')
    await expect(headerTitle).toHaveText('Ada Lovelace')
    await expect(menu).toHaveAttribute('aria-labelledby', (await headerTitle.getAttribute('id'))!)
    const describedIds = (await menu.getAttribute('aria-describedby'))!.split(' ')
    const describedLines = await Promise.all(describedIds.map((id) => page.locator(`[id="${id}"]`).textContent()))
    expect(describedLines).toEqual(['@ada', 'ada@sigrid.test'])

    await expect(menu.locator('[data-slot="dropdown-menu-label"]')).toHaveText(['Actions', 'View', 'Sort by'])
    // A group without a label part of its own does not point at one.
    await expect(menu.locator('[data-slot="dropdown-menu-radio-group"]')).not.toHaveAttribute('aria-labelledby')
    await expect(menu.getByRole('separator')).toHaveCount(5)
    await expect(menu.locator('[data-slot="dropdown-menu-shortcut"]')).toHaveText(['F2', 'Ctrl D'])
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute('data-variant', 'destructive')
    // Open menu passes auditPage (including `group-align` and `spacing` across header, labels, items, checkboxes and radios).
    await expectCleanAudit(page)

    await archiveItem.click({ force: true })
    await expect(menu).toBeVisible()
    await expect(telemetry).toContainText('action:rename')

    // Outside click dismisses the open menu cleanly.
    await stage.getByRole('heading', { level: 1, name: 'Dropdown menu bench' }).click()
    await expect(menu).toBeHidden()
  })

  await test.step('checkbox items toggle, radio group switches, and nested submenu opens via pointer and keyboard', async () => {
    await trigger.click()
    await expect(menu).toBeVisible()

    // An icon before the words of a checkbox or radio row sits as in an action row: as wide, as far from its word,
    // centred on it, and every word of those rows starts on one line.
    const rows = await menu.evaluate((node) => {
      const measure = (item: Element) => {
        const icon = item.querySelector('[data-icon]')!.getBoundingClientRect()
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT)
        let text = walker.nextNode()
        while (text && !text.textContent?.trim()) text = walker.nextNode()
        const range = document.createRange()
        range.selectNodeContents(text!)
        const word = range.getBoundingClientRect()
        const offCentre = Math.abs((icon.top + icon.bottom) / 2 - (word.top + word.bottom) / 2)
        return { width: icon.width, gap: word.left - icon.right, offCentre, start: word.left }
      }
      const actions = [...node.querySelectorAll('[role="menuitem"]')]
      const action = measure(actions.find((item) => item.textContent?.includes('Rename'))!)
      const marked = [...node.querySelectorAll('[role="menuitemcheckbox"], [role="menuitemradio"]')].map(measure)
      return { action, marked }
    })
    expect(rows.marked).toHaveLength(5)
    for (const row of rows.marked) {
      expect(Math.abs(row.width - rows.action.width)).toBeLessThan(0.5)
      expect(Math.abs(row.gap - rows.action.gap)).toBeLessThan(0.5)
      expect(row.gap).toBeGreaterThan(4)
      expect(row.offCentre).toBeLessThan(1.5)
      expect(Math.abs(row.start - rows.marked[0]!.start)).toBeLessThan(0.5)
    }

    const gridItem = menu.getByRole('menuitemcheckbox', { name: 'Show grid' })
    const guidesItem = menu.getByRole('menuitemcheckbox', { name: 'Show guides' })
    await expect(gridItem).toHaveAttribute('aria-checked', 'false')
    await expect(gridItem).toHaveAttribute('data-state', 'unchecked')
    await expect(guidesItem).toHaveAttribute('aria-checked', 'true')
    await expect(guidesItem).toHaveAttribute('data-state', 'checked')

    // `closeOnSelect={false}` toggles checkboxes in place without dismissing the menu.
    await gridItem.click()
    await expect(menu).toBeVisible()
    await expect(gridItem).toHaveAttribute('aria-checked', 'true')
    await expect(gridItem).toHaveAttribute('data-state', 'checked')
    await expect(gridItem.locator('[data-slot="dropdown-menu-indicator"]')).toBeVisible()
    await expect(telemetry).toContainText('grid:true')

    await guidesItem.click()
    await expect(guidesItem).toHaveAttribute('aria-checked', 'false')
    await expect(telemetry).toContainText('guides:false')

    // Radio group switches active sort option and closes on select; reopening preserves selection.
    const updatedRadio = menu.getByRole('menuitemradio', { name: 'Last updated' })
    const nameRadio = menu.getByRole('menuitemradio', { name: 'Name' })
    await expect(updatedRadio).toHaveAttribute('aria-checked', 'true')
    await expect(nameRadio).toHaveAttribute('aria-checked', 'false')

    await nameRadio.click()
    await expect(menu).toBeHidden()
    await expect(telemetry).toContainText('sort:name')

    await trigger.click()
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute('aria-checked', 'true')
    await expect(menu.getByRole('menuitemradio', { name: 'Last updated' })).toHaveAttribute('aria-checked', 'false')

    // Pointer submenu open & pick.
    const subTrigger = menu.getByRole('menuitem', { name: 'Export as' })
    await subTrigger.click()
    const subMenu = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(subMenu).toBeVisible()
    await subMenu.getByRole('menuitem', { name: 'CSV table' }).click()
    await expect(subMenu).toBeHidden()
    await expect(menu).toBeHidden()
    await expect(telemetry).toContainText('action:export-csv')

    // Keyboard submenu navigation (End -> ArrowUp to Export as -> ArrowRight opens submenu -> Enter picks first item).
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await expect(menu).toBeVisible()
    await expect(menu).toBeFocused()
    await page.keyboard.press('End')
    await expect(menu.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowUp')
    await expect(subTrigger).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowRight')
    await expect(subMenu).toBeVisible()
    await expect(subMenu).toBeFocused()
    await expect(subMenu.getByRole('menuitem', { name: 'PDF document' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(subMenu).toBeHidden()
    await expect(menu).toBeHidden()
    await expect(telemetry).toContainText('action:export-pdf')
  })

  await test.step('animated DropdownMenuContent exposes popup surface motion under Rich and Calm and flips above near bottom viewport edge', async () => {
    const animTrigger = stage.getByRole('button', { name: 'Animated actions', exact: true })
    const animMenu = page.getByRole('menu', { name: 'Animated actions' })

    // Under Playwright's default `reducedMotion: 'reduce'`, popup surface motion stays off.
    await animTrigger.click()
    await expect(animMenu).toBeVisible()
    await expect(animMenu).not.toHaveAttribute('data-surface-motion', /.+/)
    await expect(animMenu).not.toHaveAttribute('data-anchor-side', /.+/)
    await page.keyboard.press('Escape')
    await expect(animMenu).toBeHidden()

    // With reduced motion off under Rich (`premium`) and Calm (`calm`), `data-surface-motion="popup"` and `data-anchor-side="bottom"` activate.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })

    const triggerBoxBelow = (await animTrigger.boundingBox())!
    await animTrigger.click()
    await expect(animMenu).toBeVisible()
    await expect(animMenu).toHaveAttribute('data-surface-motion', 'popup')
    await expect(animMenu).toHaveAttribute('data-anchor-side', 'bottom')
    await expect(animMenu).toHaveAttribute('data-side', 'bottom')
    await expect(animMenu).toHaveAttribute('data-placement', /^bottom/)
    // The popup arrives from its anchor: its box is where it rests only once the movement has ended.
    await expect.poll(async () => (await animMenu.boundingBox())!.y).toBeGreaterThanOrEqual(triggerBoxBelow.y + triggerBoxBelow.height - 1)
    await page.keyboard.press('Escape')
    await expect(animMenu).toBeHidden()

    await setBenchState(page, { motion: 'calm' })
    await animTrigger.click()
    await expect(animMenu).toBeVisible()
    await expect(animMenu).toHaveAttribute('data-surface-motion', 'popup')
    await expect(animMenu).toHaveAttribute('data-anchor-side', 'bottom')
    await expect(animMenu).toHaveAttribute('data-side', 'bottom')
    await page.keyboard.press('Escape')
    await expect(animMenu).toBeHidden()

    // Shrink viewport height so the trigger sits near the bottom edge with room above: collision resolution flips `data-side` to `"top"`.
    await setBenchState(page, { motion: 'premium' })
    const tightHeight = Math.max(320, Math.round(triggerBoxBelow.y + triggerBoxBelow.height + 24))
    await page.setViewportSize({ width: 1440, height: tightHeight })
    await waitFrames(page, 2)

    const triggerBoxFlip = (await animTrigger.boundingBox())!
    await animTrigger.click()
    await expect(animMenu).toBeVisible()
    await expect(animMenu).toHaveAttribute('data-surface-motion', 'popup')
    await expect(animMenu).toHaveAttribute('data-anchor-side', 'bottom')
    await expect(animMenu).toHaveAttribute('data-side', 'top')
    await expect(animMenu).toHaveAttribute('data-placement', /^top/)
    await expect(async () => {
      const flippedBox = (await animMenu.boundingBox())!
      expect(flippedBox.y).toBeGreaterThanOrEqual(0)
      expect(flippedBox.y + flippedBox.height).toBeLessThanOrEqual(triggerBoxFlip.y + 2)
    }).toPass()
    await expect(animMenu).toBeInViewport({ ratio: 1 })

    await animMenu.getByRole('menuitem', { name: 'Pin item' }).click()
    await expect(animMenu).toBeHidden()
    await expect(telemetry).toContainText('animated:pin')

    await page.setViewportSize({ width: 1440, height: 900 })
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
  })

  await test.step('ContextMenu opens via right-click and Shift+F10, renders heading/disabled/submenu/separator and clamps inside viewport edges', async () => {
    const target = stage.getByTestId('context-menu-target')
    const inspectBtn = target.getByRole('button', { name: 'Inspect file' })
    const ctxMenu = page.getByRole('menu', { name: 'Document actions' })

    // Right-click opens menu with heading, disabled item, submenu and separator.
    await target.click({ button: 'right' })
    await expect(ctxMenu).toBeVisible()
    await expect(ctxMenu).toBeFocused()
    await expect(ctxMenu.locator('[data-slot="dropdown-menu-label"]')).toHaveText(['Document'])
    await expect(ctxMenu.getByRole('separator')).toHaveCount(1)

    const lockItem = ctxMenu.getByRole('menuitem', { name: 'Lock version' })
    await expect(lockItem).toHaveAttribute('aria-disabled', 'true')
    await expect(lockItem).toHaveAttribute('data-disabled', '')
    await lockItem.click({ force: true })
    await expect(ctxMenu).toBeVisible()

    // Open submenu and pick entry.
    await ctxMenu.getByRole('menuitem', { name: 'Move to' }).click()
    const subMenu = page.locator('[data-slot="dropdown-menu-sub-content"]')
    await expect(subMenu).toBeVisible()
    await subMenu.getByRole('menuitem', { name: 'Shared folder' }).click()
    await expect(ctxMenu).toBeHidden()
    await expect(telemetry).toContainText('context:move-shared')

    // Shift+F10 opens from focused child, ArrowDown skips disabled item, Escape restores focus to opener.
    await inspectBtn.focus()
    await expect(inspectBtn).toBeFocused()
    await page.keyboard.press('Shift+F10')
    await expect(ctxMenu).toBeVisible()
    await expect(ctxMenu).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(ctxMenu.getByRole('menuitem', { name: /Rename file/ })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowDown')
    await expect(ctxMenu.getByRole('menuitem', { name: 'Move to' })).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Escape')
    await expect(ctxMenu).toBeHidden()
    await expect(inspectBtn).toBeFocused()

    // Shift+F10 + ArrowDown + Enter activates item cleanly.
    await page.keyboard.press('Shift+F10')
    await expect(ctxMenu).toBeVisible()
    await expect(ctxMenu).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(ctxMenu).toBeHidden()
    await expect(telemetry).toContainText('context:rename-file')

    // Right-click near trailing right edge keeps popup completely inside viewport with zero overflow.
    const targetBox = (await target.boundingBox())!
    await target.click({ button: 'right', position: { x: Math.max(8, Math.round(targetBox.width - 8)), y: 16 } })
    await expect(ctxMenu).toBeVisible()
    const rightEdgeBox = (await ctxMenu.boundingBox())!
    expect(rightEdgeBox.x).toBeGreaterThanOrEqual(0)
    expect(rightEdgeBox.x + rightEdgeBox.width).toBeLessThanOrEqual(1440 + 1)
    await expectNoHorizontalOverflow(stage)
    await page.keyboard.press('Escape')
    await expect(ctxMenu).toBeHidden()

    // Right-click near bottom-right viewport corner flips vertically and horizontally without overflow.
    const edgeHeight = Math.max(300, Math.round(targetBox.y + targetBox.height + 16))
    await page.setViewportSize({ width: 1440, height: edgeHeight })
    await waitFrames(page, 2)
    const lowBox = (await target.boundingBox())!
    await target.click({
      button: 'right',
      position: { x: Math.max(8, Math.round(lowBox.width - 8)), y: Math.max(8, Math.round(lowBox.height - 8)) },
    })
    await expect(ctxMenu).toBeVisible()
    const cornerBox = (await ctxMenu.boundingBox())!
    expect(cornerBox.x).toBeGreaterThanOrEqual(0)
    expect(cornerBox.x + cornerBox.width).toBeLessThanOrEqual(1440 + 1)
    expect(cornerBox.y).toBeGreaterThanOrEqual(0)
    expect(cornerBox.y + cornerBox.height).toBeLessThanOrEqual(edgeHeight + 1)
    await page.keyboard.press('Escape')
    await expect(ctxMenu).toBeHidden()
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  await test.step('resizing across [720, 360, 240], RTL direction and responsive sweep keep menus inside viewport with zero errors', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await trigger.click()
      await expect(menu).toBeVisible()
      await expect(menu).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
    }
    await setStageWidth(page, null)

    // Verify RTL alignment & dir propagation on open menu.
    await setBenchState(page, { dir: 'rtl' })
    await trigger.click()
    await expect(menu).toBeVisible()
    await expect(menu).toHaveAttribute('dir', 'rtl')
    // The arrow of a submenu points where it opens.
    await expect(menu.locator('[data-slot="dropdown-menu-sub-trigger"] > svg:last-child').first()).toHaveCSS('scale', '-1 1')
    await expect(menu).toBeInViewport()
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('grid:true')
        await expect(telemetry).toContainText('sort:name')
        await expect(telemetry).toContainText('context:rename-file')
      },
    })
  })

  assertNoErrors()
})

test('DropdownMenu items arrive in sequence across groups, later ones with the sixth, and a submenu stays still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'dropdown-menu', { motion: 'premium' })
  const trigger = stage.getByRole('button', { name: 'Workspace menu', exact: true })
  const menu = page.getByRole('menu', { name: 'Ada Lovelace' })

  await watchArrivals(page)
  await trigger.click()
  await expect(menu).toBeVisible()
  await expect.poll(async () => (await readArrivals(page)).length).toBe(10)
  const arrivals = await readArrivals(page)
  // Items, checkbox items and radio items are numbered together in reading order, whatever group holds them.
  expect(arrivals.map((row) => row.delay)).toEqual([0, 16, 32, 48, 64, 80, 96, 96, 96, 96])
  expect(arrivals.slice(0, 6).map((row) => row.text)).toEqual([
    expect.stringContaining('Rename'),
    expect.stringContaining('Archive'),
    expect.stringContaining('Duplicate'),
    'Show grid',
    'Show guides',
    'Last updated',
  ])
  expect(new Set(arrivals.map((row) => row.duration))).toEqual(new Set([140]))
  await expect(menu).not.toHaveAttribute('data-items-arriving')
  await expect(menu.locator('[style*="--i"]')).toHaveCount(0)

  // A submenu opens under a sweep of the pointer: its surface moves, its items do not.
  await watchArrivals(page)
  await menu.getByRole('menuitem', { name: 'Export as' }).click()
  const subMenu = page.locator('[data-slot="dropdown-menu-sub-content"]')
  await expect(subMenu).toBeVisible()
  await expect(subMenu).toHaveAttribute('data-surface-motion', 'popup')
  await expect(subMenu).not.toHaveAttribute('data-items-arriving')
  await expect(subMenu.getByRole('menuitem', { name: 'CSV table' })).toHaveCSS('opacity', '1')
  await waitFrames(page, 4)
  expect(await readArrivals(page)).toEqual([])

  // Opened again, the menu is a new list and plays the same arrival; keys act on it at once.
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await watchArrivals(page)
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(menu.locator('[data-highlighted]')).toHaveCount(1)
  await expect.poll(async () => (await readArrivals(page)).length).toBe(10)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()

  assertNoErrors()
})

test.describe('DropdownMenu on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap open & selection, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'dropdown-menu')
    const telemetry = stage.getByTestId('dropdown-menu-telemetry')
    const trigger = stage.getByRole('button', { name: 'Workspace menu', exact: true })
    const menu = page.getByRole('menu', { name: 'Ada Lovelace' })

    await trigger.tap()
    await expect(menu).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await expectNoHorizontalOverflow(menu)
    await expectMenuItemTouchHeight(menu, 44)
    // Keyboard shortcut hints stay hidden on coarse-pointer narrow viewports.
    await expect(menu.locator('[data-slot="dropdown-menu-shortcut"]').first()).toBeHidden()

    await menu.getByRole('menuitem', { name: /Duplicate/ }).tap()
    await expect(menu).toBeHidden()
    await expect(telemetry).toContainText('action:duplicate')

    const animTrigger = stage.getByRole('button', { name: 'Animated actions', exact: true })
    await animTrigger.tap()
    const animMenu = page.getByRole('menu', { name: 'Animated actions' })
    await expect(animMenu).toBeVisible()
    await expectMenuItemTouchHeight(animMenu, 44)
    await animMenu.getByRole('menuitem', { name: 'Pin item' }).tap()
    await expect(animMenu).toBeHidden()
    await expect(telemetry).toContainText('animated:pin')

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
