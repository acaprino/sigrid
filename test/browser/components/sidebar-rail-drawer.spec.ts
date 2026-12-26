// Per-component Playwright E2E suite for `DrawerButton`, `MorphIcon`, `Drawer`, `Sidebar`, `SidebarGroup`,
// `SidebarRow`, `SidebarAccount`, `Rail`, `Panel`, `StatusBar`, and `StatusCell` (supersedes the
// `DrawerButton` + `MorphIcon` toggle test in `test/interaction.test.tsx`, plus modal focus trap & restoration,
// sidebar search/collapse/resize/account menu, icon rail tooltips & keyboard nav, panel filtering, status bar
// overflow/live updates, resizing [720, 360, 240], RTL, and mobile touch adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  pressWithoutMotion,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** The fill of a navigation row where it is drawn: on the surface it shares with its controls, or on the row itself. */
const rowFill = (row: HTMLElement | SVGElement) => getComputedStyle(row.closest('[data-slot="nav-item-surface"]') ?? row).backgroundColor

// Record the selection from `pointerup` (taken before the click commits), then on every frame: the fill of the row
// chosen and of the row left, the marks in the navigation and whether the hover tint shows.
async function trackSelection(nav: Locator, chosen: Locator, left: Locator) {
  const rows = { to: await chosen.elementHandle(), from: await left.elementHandle() }
  const trace = await nav.evaluateHandle((el, { to, from }) => {
    const fill = (row: Element) => getComputedStyle(row.closest('[data-slot="nav-item-surface"]') ?? row).backgroundColor
    const frames: { to: string; from: string; marks: number; hover: boolean }[] = []
    let frame: number
    const tick = () => {
      const hover = el.querySelector('[data-slot="hover-highlight"]')
      frames.push({
        to: fill(to),
        from: fill(from),
        marks: el.querySelectorAll('[data-slot="highlight"]').length,
        hover: hover?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ?? false,
      })
      frame = requestAnimationFrame(tick)
    }
    el.addEventListener('pointerup', tick, { once: true })
    return () => {
      cancelAnimationFrame(frame)
      return frames
    }
  }, rows)
  return async () => {
    const frames = await trace.evaluate((stop) => stop())
    await Promise.all([trace.dispose(), rows.to.dispose(), rows.from.dispose()])
    return frames
  }
}

test('Sidebar follows the resize handle directly and restores the rail transition after release', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const eased: string[] = []
    ;(window as unknown as { __eased: string[] }).__eased = eased
    document.addEventListener('transitionrun', (event) => {
      const el = event.target as HTMLElement
      if (event.propertyName === 'opacity' && el.matches('[data-slot="nav-item-label"], [data-slot="sidebar-group-heading"], [data-slot="sidebar-header"]')) eased.push(el.dataset['slot']!)
    })
  })
  const eased = async () => { await waitFrames(page, 3); return page.evaluate(() => (window as unknown as { __eased: string[] }).__eased.splice(0)) }
  const { stage, assertNoErrors } = await openBench(page, 'sidebar-rail-drawer', { motion: 'premium' })
  const host = stage.getByTestId('sidebar-host')
  const sidebar = host.locator('[data-slot="sidebar"]')
  // The names are in place on first paint and when a search brings them back. They ease in only as the column widens.
  expect(await eased(), 'first paint').toEqual([])
  const search = sidebar.getByRole('searchbox')
  await search.fill('zz')
  await search.fill('')
  await expect(sidebar.getByRole('button', { name: /^Tasks\b/ })).toBeVisible()
  expect(await eased(), 'a search cleared').toEqual([])
  await sidebar.getByRole('button', { name: 'Collapse the sidebar' }).click()
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true')
  await eased()
  await sidebar.getByRole('button', { name: 'Expand the sidebar' }).click()
  await expect.poll(eased).toContain('nav-item-label')
  await expect(sidebar).not.toHaveAttribute('data-sidebar-expanding')
  const handle = host.getByRole('separator', { name: 'Resize the sidebar' })
  await expect(sidebar).toHaveCSS('transition-property', 'width')
  await handle.scrollIntoViewIfNeeded()
  const box = await requireBox(handle)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 32, y)
  await expect(handle).toHaveAttribute('data-dragging', '')
  await expect(sidebar).toHaveCSS('transition-duration', '0s')
  expect((await requireBox(sidebar)).width).toBe(Number(await handle.getAttribute('aria-valuenow')))
  await page.mouse.up()
  await expect(sidebar).toHaveCSS('transition-property', 'width')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(sidebar).toHaveCSS('transition-duration', '0s')
  assertNoErrors()
})

test('Sidebar navigation paints hover, press and selection in one frame across base and quiet chrome, while ItemList suppresses quiet-chrome CSS hover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'sidebar-rail-drawer', { motion: 'premium' })
  const sidebarSection = stage.getByTestId('sidebar-section')
  const panelStatusSection = stage.getByTestId('panel-status-section')
  const sidebar = sidebarSection.locator('[data-slot="sidebar"]')
  const nav = sidebar.locator('[data-slot="sidebar-nav"]')
  const inboxItem = sidebar.getByRole('button', { name: /^Inbox\b/ })
  const tasksItem = sidebar.getByRole('button', { name: /^Tasks\b/ })
  const projectsItem = sidebar.getByRole('button', { name: 'Projects', exact: true })
  const archiveItem = sidebar.getByRole('button', { name: 'Archive', exact: true })

  await nav.scrollIntoViewIfNeeded()
  await expect(nav).not.toHaveAttribute('data-hover-follow', '')
  await expect(nav.locator('[data-slot="hover-highlight"]')).toHaveCount(0)
  await expect(nav.locator('[data-slot="highlight"]')).toHaveCount(0)

  for (const theme of ['base', 'kinetic', 'lume', 'ashfall'] as const) {
    await setBenchState(page, { theme, motion: 'premium' })
    const selectedFill = await inboxItem.evaluate(rowFill)
    expect(selectedFill).not.toBe('rgba(0, 0, 0, 0)')

    // Hovering unselected rows (including unified action surfaces) paints the row's own tint immediately.
    for (const [hovered, resting] of [[tasksItem, archiveItem], [archiveItem, tasksItem], [projectsItem, archiveItem]] as const) {
      const box = await requireBox(hovered)
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      const hoverFill = await hovered.evaluate(rowFill)
      expect(hoverFill, `${theme}: hovered row paints its own tint at once`).not.toBe('rgba(0, 0, 0, 0)')
      const ground = await sidebar.evaluate((el) => {
        for (let at: Element | null = el; at; at = at.parentElement) {
          const color = getComputedStyle(at).backgroundColor
          if (!/(?:, 0\)|\/ 0\)|transparent)$/.test(color)) return color
        }
        return 'white'
      })
      expect(await contrastOf(page, selectedFill, ground), `${theme}: hovered tint stays lighter than selection`).toBeGreaterThan(await contrastOf(page, hoverFill, ground))
      expect(await resting.evaluate(rowFill), `${theme}: unhovered row stays clear`).toBe('rgba(0, 0, 0, 0)')
      await expect(nav.locator('[data-slot="hover-highlight"]')).toHaveCount(0)
    }

    // Held clicks across groups and on rows with controls paint press immediately and full selection from frame 1.
    await inboxItem.hover()
    let left = inboxItem
    for (const target of [archiveItem, inboxItem, projectsItem, inboxItem]) {
      const to = await requireBox(target)
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2)
      await page.mouse.down()
      await page.waitForTimeout(50)
      expect(await target.evaluate(rowFill)).not.toBe(selectedFill)
      expect(await left.evaluate(rowFill)).toBe(selectedFill)
      const stop = await trackSelection(nav, target, left)
      await page.mouse.up()
      await expect(target).toHaveAttribute('aria-current', 'page')
      await waitFrames(page, 2)
      const frames = (await stop()).slice(1)
      expect(frames.length).toBeGreaterThan(0)
      for (const frame of frames) {
        expect(frame.to, `${theme}: chosen row has its whole tint from the first frame`).toBe(selectedFill)
        expect(frame.from, `${theme}: row left loses its tint in that frame`).not.toBe(selectedFill)
        expect(frame.marks, `${theme}: no mark travels between the rows`).toBe(0)
        expect(frame.hover, `${theme}: no hover-highlight mounts in navigation`).toBe(false)
      }
      left = target
    }
  }

  // Under quiet chrome (`ashfall`), `ItemList`'s HoverFollow suppresses CSS `:hover` on `ItemRow` so the two never double up.
  const itemList = panelStatusSection.locator('[data-slot="item-list"]')
  const unselectedJob = itemList.locator('[data-slot="item-row"]:not([aria-current="true"])').first()
  await itemList.scrollIntoViewIfNeeded()
  await expect(itemList).toHaveAttribute('data-hover-follow', '')
  // The scroll that brought the list into view lands a frame later and sends the highlight away under a still pointer:
  // the pointer enters the row again until the highlight is there.
  await expect(async () => {
    const jobBox = await requireBox(unselectedJob)
    await page.mouse.move(jobBox.x + jobBox.width / 2, jobBox.y - 40)
    await page.mouse.move(jobBox.x + jobBox.width / 2, jobBox.y + jobBox.height / 2)
    await expect(itemList.locator('[data-slot="hover-highlight"]')).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 10_000 })
  expect(await unselectedJob.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
  assertNoErrors()
})

test('DrawerButton, MorphIcon, Drawer, Sidebar, Rail, Panel and StatusBar behavior, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'sidebar-rail-drawer')
  const telemetry = stage.getByTestId('nav-bench-telemetry')

  const drawerSection = stage.getByTestId('drawer-section')
  const sidebarSection = stage.getByTestId('sidebar-section')
  const railSection = stage.getByTestId('rail-section')
  const panelStatusSection = stage.getByTestId('panel-status-section')

  await test.step('DrawerButton and MorphIcon toggle aria-expanded and data-active, follow motion gating, and Drawer traps focus & restores it on Escape', async () => {
    // Use CSS selector for the toolbar container so the locator remains resolvable while the modal Drawer marks the page `aria-hidden="true"`.
    const drawerToolbar = drawerSection.locator('[data-slot="toolbar"]').first()
    const drawerBtn = drawerToolbar.locator('[data-slot="button"]').first()
    const drawerMorph = drawerBtn.locator('[data-slot="morph-icon"]')
    const standaloneMorph = drawerSection.getByTestId('morph-standalone-wrap').locator('[data-slot="morph-icon"][data-name="plus"]')

    // Initial resting state: accessible name "Open the menu", aria-expanded="false", both MorphIcons inactive & still.
    await expect(drawerToolbar.getByRole('button', { name: 'Open the menu', exact: true })).toHaveCount(1)
    await expect(drawerBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(drawerMorph).toHaveAttribute('data-name', 'menu')
    await expect(drawerMorph).not.toHaveAttribute('data-active', '')
    await expect(drawerMorph).not.toHaveAttribute('data-morph-motion', '')
    await expect(standaloneMorph).not.toHaveAttribute('data-active', '')
    await expect(standaloneMorph).not.toHaveAttribute('data-morph-motion', '')

    // Enable motion (`premium` + `no-preference`) to verify `icon-morph` registry gating alongside active toggle.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    try {
      // First paint keeps `data-morph-motion` off until the first state transition.
      await expect(drawerMorph).not.toHaveAttribute('data-morph-motion', '')
      await expect(standaloneMorph).not.toHaveAttribute('data-morph-motion', '')

      await drawerBtn.click({ delay: 80 })

      // Active state flips `aria-expanded="true"`, `data-active=""` and `data-morph-motion=""` on both MorphIcons.
      await expect(drawerBtn).toHaveAttribute('aria-expanded', 'true')
      await expect(drawerBtn).toHaveAttribute('aria-label', 'Close')
      await expect(drawerMorph).toHaveAttribute('data-active', '')
      await expect(drawerMorph).toHaveAttribute('data-morph-motion', '')
      await expect(standaloneMorph).toHaveAttribute('data-active', '')
      await expect(standaloneMorph).toHaveAttribute('data-morph-motion', '')
      await expect(telemetry).toContainText('drawer:true')

      // Modal Drawer opens with sidebar navigation, search, header SidebarRow and footer SidebarAccount.
      const drawerDialog = page.getByRole('dialog', { name: 'Workspace drawer' })
      await expect(drawerDialog).toBeVisible()
      await expect(drawerDialog.locator('[data-slot="drawer"]')).toBeVisible()
      // Behind the modal, the menu lines settle immediately. The visible toggle still morphs elsewhere.
      await expect(drawerMorph.locator('[data-line="top"]')).toHaveCSS('transition-duration', '0s')
      await expect(drawerDialog.locator('[data-slot="drawer-header"] [data-slot="sidebar-row"]')).toContainText('Workspace menu')
      await expect(drawerDialog.locator('[data-slot="sidebar-account-name"]')).toHaveText('Elena Rossi')
      await expect(drawerDialog.getByRole('button', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page')

      // Reduced motion turns `data-morph-motion` off while keeping `data-active` intact.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(drawerMorph).toHaveAttribute('data-active', '')
      await expect(drawerMorph).not.toHaveAttribute('data-morph-motion', '')
      await expect(standaloneMorph).toHaveAttribute('data-active', '')
      await expect(standaloneMorph).not.toHaveAttribute('data-morph-motion', '')

      // Modal focus trap: repeated Tab presses stay strictly inside the open Drawer dialog.
      const drawerSearch = drawerDialog.getByRole('searchbox', { name: 'Search the menu' })
      await drawerSearch.focus()
      for (let i = 0; i < 8; i += 1) {
        await page.keyboard.press('Tab')
        const inside = await drawerDialog.evaluate((node) => node.contains(document.activeElement))
        expect(inside, `Tab step ${i + 1} escaped modal Drawer`).toBe(true)
      }

      // Drawer search filters rows and displays empty status when nothing matches.
      await drawerSearch.fill('Projects')
      await expect(drawerDialog.getByRole('button', { name: 'Projects', exact: true })).toBeVisible()
      await expect(drawerDialog.getByRole('button', { name: /Inbox/ })).toBeHidden()
      await drawerSearch.fill('no-such-destination')
      await expect(drawerDialog.locator('[data-slot="drawer-empty"]')).toHaveAttribute('role', 'status')
      await expect(drawerDialog.locator('[data-slot="drawer-empty"]')).toContainText('No results')

      // Words that do not fit their SidebarRow open in place to be read, and fold when the focus leaves them.
      const words = 'No network: what you write waits here until the connection is back.'
      const status = drawerDialog.locator('[data-slot="drawer-footer"] [data-slot="sidebar-row-body"]')
      const fits = () => status.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
      await expect(status).toHaveText(words)
      await expect(status).toHaveAttribute('title', words)
      expect(await fits(), 'cut at rest').toBe(false)
      await expect(status).toHaveAttribute('tabindex', '0')
      const oneLine = (await requireBox(status)).height
      await status.focus()
      expect(await fits(), 'read whole').toBe(true)
      expect((await requireBox(status)).height).toBeGreaterThan(oneLine * 1.5)
      await page.keyboard.press('Tab')
      await expect(status).toHaveCSS('white-space', 'nowrap')
      expect((await requireBox(status)).height).toBe(oneLine)
      // Words that fit add no Tab stop.
      await expect(drawerDialog.locator('[data-slot="drawer-header"] [data-slot="sidebar-row-body"]')).not.toHaveAttribute('tabindex')

      // Move focus off the search input so Escape tests Drawer's own close & search-reset behavior (not native input clear).
      await drawerDialog.getByRole('button', { name: 'Elena Rossi', exact: true }).focus()
      await page.keyboard.press('Escape')
      await expect(drawerDialog).toBeHidden()
      await expect(drawerBtn).toHaveAttribute('aria-expanded', 'false')
      await expect(drawerBtn).toHaveAttribute('aria-label', 'Open the menu')
      await expect(drawerMorph).not.toHaveAttribute('data-active', '')
      await expect(standaloneMorph).not.toHaveAttribute('data-active', '')
      await expect(drawerBtn).toBeFocused()
      await expect(telemetry).toContainText('drawer:false')

      // Re-opening Drawer resets previous search query; choosing a NavItem updates place and closes Drawer cleanly.
      await page.keyboard.press('Enter')
      await expect(drawerDialog).toBeVisible()
      await expect(drawerDialog.getByRole('searchbox', { name: 'Search the menu' })).toHaveValue('')
      await expectCleanAudit(page)

      await drawerDialog.getByRole('button', { name: 'Projects', exact: true }).click()
      await expect(drawerDialog).toBeHidden()
      await expect(telemetry).toContainText('drawer:false drawerPlace:projects')
      await expect(drawerBtn).toHaveAttribute('aria-expanded', 'false')
      await expect(drawerBtn).toBeFocused()

      await setBenchState(page, { motion: 'off' })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await pressWithoutMotion(drawerBtn)
      await expect(drawerDialog).toBeVisible()
      await expect(drawerMorph.locator('[data-line="mid"]')).toHaveCSS('opacity', '0')
      await page.keyboard.press('Escape')
      await expect(drawerBtn).toBeFocused()
      await expect(drawerMorph.locator('[data-line="mid"]')).toHaveCSS('opacity', '1')
    } finally {
      await setBenchState(page, { motion: 'off' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
  })

  await test.step('Sidebar, SidebarGroup, SidebarRow, NavItem with Count/expand, search, SidebarAccount menu, collapse and resize work', async () => {
    const sidebar = sidebarSection.locator('[data-slot="sidebar"]')
    await expect(sidebar).toBeVisible()
    await expect(sidebar).not.toHaveAttribute('data-collapsed', 'true')

    // Header SidebarRow renders label and independent trailing action button.
    const headerRow = sidebar.locator('[data-slot="sidebar-header"] [data-slot="sidebar-row"]')
    await expect(headerRow).toContainText('Studio Venti')
    // The headings of two groups have one height, whether or not the group folds.
    const headings = await sidebar.locator('[data-slot="sidebar-group-heading"]').evaluateAll((all) => all.map((el) => [el.tagName, el.getBoundingClientRect().height]))
    expect(new Set(headings.map(([tag]) => tag))).toEqual(new Set(['DIV', 'BUTTON']))
    expect(new Set(headings.map(([, height]) => height)).size).toBe(1)
    // A name cut by a narrow column shows the whole of it under the pointer.
    await expect(sidebar.getByRole('button', { name: /^Inbox\b/ }).locator('[data-slot="nav-item-label"]')).toHaveAttribute('title', 'Inbox')
    await headerRow.getByRole('button', { name: 'New workspace item', exact: true }).click()
    await expect(telemetry).toContainText('rowActions:1')

    // Actionable Count badge on Inbox updates dynamically when decremented.
    const inboxItem = sidebar.getByRole('button', { name: /^Inbox\b/ })
    const tasksItem = sidebar.getByRole('button', { name: /^Tasks\b/ })
    const projectsItem = sidebar.getByRole('button', { name: 'Projects', exact: true })

    // Unified 0px vertical axis: header WorkspaceSwitcher icon, SearchField magnifier, SidebarGroup leading mark,
    // NavItem icon, and SidebarAccount avatar all share one inline-start edge while the selection pill bleeds outward.
    const inboxIconBox = await requireBox(inboxItem.locator('[data-slot="nav-item-icon"]'))
    const inboxRowBox = await requireBox(inboxItem)
    const headerIconBox = await requireBox(headerRow.locator('[data-slot="workspace-switcher-icon"]'))
    const searchMagBox = await requireBox(sidebar.locator(':scope > [data-slot="search-field"] > svg'))
    const groupIconBox = await requireBox(sidebar.locator('[data-slot="sidebar-group-icon"]').first())
    const accountAvatarBox = await requireBox(sidebar.locator('[data-slot="sidebar-account"] [data-slot="avatar"]'))
    expect(Math.abs(headerIconBox.x - inboxIconBox.x)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(searchMagBox.x - inboxIconBox.x)).toBeLessThanOrEqual(0.5)
    // The words typed start where the names of the rows do.
    const typedAt = await sidebar.getByRole('searchbox', { name: 'Search the menu' }).evaluate((el) =>
      el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).borderLeftWidth) + parseFloat(getComputedStyle(el).paddingLeft))
    const inboxNameAt = await inboxItem.evaluate((el) => {
      const range = document.createRange()
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) => (node.textContent === 'Inbox' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)).nextNode()!
      range.selectNodeContents(text)
      return range.getBoundingClientRect().left
    })
    expect(Math.abs(typedAt - inboxNameAt)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(groupIconBox.x - inboxIconBox.x)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(accountAvatarBox.x - inboxIconBox.x)).toBeLessThanOrEqual(0.5)
    expect(inboxIconBox.x - inboxRowBox.x).toBeCloseTo(10, 0)

    // SidebarRow wrapping WorkspaceSwitcher sheds duplicate outer padding so height matches 36px and trailing actions align vertically.
    const headerRowBox = await requireBox(headerRow)
    const headerEndBox = await requireBox(headerRow.getByRole('button', { name: 'New workspace item', exact: true }))
    const groupEndBox = await requireBox(sidebar.getByRole('button', { name: 'Add to library', exact: true }))
    const accountEndBox = await requireBox(sidebar.getByRole('button', { name: 'Account alerts', exact: true }))
    expect(headerRowBox.height).toBeCloseTo(36, 0)
    expect(Math.abs((headerEndBox.x + headerEndBox.width) - (groupEndBox.x + groupEndBox.width))).toBeLessThanOrEqual(0.5)
    // The button that shrinks the sidebar is at the end of the account's row, after its alerts, never on a row
    // of its own under the account (owner's rule of 2026-12-21). It ends where the other rows' actions end.
    const footToggle = sidebar.locator('[data-slot="sidebar-collapse"]')
    await expect(footToggle).toHaveCount(1)
    const footToggleBox = await requireBox(footToggle)
    const accountRowBox = await requireBox(sidebar.getByRole('button', { name: 'Elena Rossi', exact: true }))
    expect(Math.abs((footToggleBox.y + footToggleBox.height / 2) - (accountRowBox.y + accountRowBox.height / 2))).toBeLessThanOrEqual(1)
    expect(accountEndBox.x + accountEndBox.width).toBeLessThanOrEqual(footToggleBox.x + 0.5)
    expect(Math.abs((headerEndBox.x + headerEndBox.width) - (footToggleBox.x + footToggleBox.width))).toBeLessThanOrEqual(0.5)

    await expect(inboxItem).toHaveAttribute('aria-current', 'page')
    await expect(inboxItem.locator('[data-slot="count"]')).toContainText('5')
    await sidebarSection.getByRole('button', { name: 'Clear one unread', exact: true }).click()
    await expect(inboxItem.locator('[data-slot="count"]')).toContainText('4')
    await expect(telemetry).toContainText('inboxCount:4')

    // Selecting rows updates `aria-current="page"` and `data-current` on unified action/expand rows.
    await tasksItem.click()
    await expect(tasksItem).toHaveAttribute('aria-current', 'page')
    await expect(inboxItem).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:tasks')

    await projectsItem.click()
    await expect(projectsItem).toHaveAttribute('aria-current', 'page')
    await expect(tasksItem).not.toHaveAttribute('aria-current', 'page')
    const projectsSurface = projectsItem.locator('..')
    await expect(projectsSurface).toHaveAttribute('data-slot', 'nav-item-surface')
    await expect(projectsSurface).toHaveAttribute('data-current', '')

    // Expanding nested NavItem reveals level-1 child without switching active place.
    const expandProjects = sidebar.getByRole('button', { name: 'Open Projects', exact: true })
    await expect(expandProjects).toHaveAttribute('aria-expanded', 'false')
    await expandProjects.click()
    const collapseProjects = sidebar.getByRole('button', { name: 'Close Projects', exact: true })
    await expect(collapseProjects).toHaveAttribute('aria-expanded', 'true')
    const roadmapItem = sidebar.getByRole('button', { name: 'Roadmap', exact: true })
    await expect(roadmapItem).toBeVisible()
    await roadmapItem.click()
    await expect(roadmapItem).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:roadmap')

    // Collapsible SidebarGroup toggles `aria-expanded` & list visibility, while group action fires independently.
    const libraryHeading = sidebar.getByRole('button', { name: 'Library', exact: true })
    const libraryControls = await libraryHeading.getAttribute('aria-controls')
    expect(libraryControls).toBeTruthy()
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'true')
    await expect(sidebar.getByRole('button', { name: 'Specs', exact: true })).toBeVisible()

    await sidebar.getByRole('button', { name: 'Add to library', exact: true }).click()
    await expect(telemetry).toContainText('rowActions:2')
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'true')

    await libraryHeading.click()
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'false')
    await expect(sidebar.getByRole('button', { name: 'Specs', exact: true })).toBeHidden()

    await libraryHeading.focus()
    await page.keyboard.press('Space')
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'true')
    await expect(sidebar.getByRole('button', { name: 'Specs', exact: true })).toBeVisible()

    // Keyboard navigation: Tab through sidebar rows and activate via Enter and Space.
    await inboxItem.focus()
    await expect(inboxItem).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(tasksItem).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(tasksItem).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:tasks')

    await page.keyboard.press('Tab')
    await expect(projectsItem).toBeFocused()
    await page.keyboard.press('Space')
    await expect(projectsItem).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:projects')

    await sidebar.getByRole('button', { name: 'Specs', exact: true }).focus()
    await page.keyboard.press('Space')
    await expect(sidebar.getByRole('button', { name: 'Specs', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:specs')

    // Inset Sidebar search filters rows, hides empty groups, shows empty status, and clears cleanly.
    const sidebarSearch = sidebar.getByRole('searchbox', { name: 'Search the menu' })
    await sidebarSearch.fill('Archive')
    await expect(sidebar.getByRole('button', { name: 'Archive', exact: true })).toBeVisible()
    await expect(tasksItem).toBeHidden()
    await sidebarSearch.fill('unmatched-filter')
    await expect(sidebar.locator('[data-slot="sidebar-empty"]')).toHaveAttribute('role', 'status')
    await expect(sidebar.locator('[data-slot="sidebar-empty"]')).toContainText('No results')
    await sidebar.getByRole('button', { name: 'Clear the search', exact: true }).click()
    await expect(sidebarSearch).toHaveValue('')
    await sidebar.locator('[data-slot="nav-item-expand"]').click()
    await expect(roadmapItem).toHaveCount(0)
    await sidebarSearch.fill('roadmap')
    await expect(roadmapItem).toBeVisible()
    // Filtering down to a level-1 child alone still passes group-align against the column's true level-0 axis.
    await expectCleanAudit(page)
    await roadmapItem.click()
    await sidebarSearch.fill('')
    await expect(roadmapItem).toBeVisible()
    await sidebar.getByRole('button', { name: 'Specs', exact: true }).click()
    await libraryHeading.click()
    await expect(sidebar.locator('[data-slot="sidebar-group-current"]')).toHaveText('Specs')
    await sidebarSearch.fill('archive')
    await expect(sidebar.locator('[data-slot="sidebar-group-heading"][aria-expanded]')).toHaveCount(0)
    await sidebarSearch.fill('')
    await expect(sidebar.locator('[data-slot="sidebar-group-current"]')).toHaveText('Specs')
    await expect(tasksItem).toBeVisible()

    // SidebarAccount displays two lines, independent trailing alerts button, and opens DropdownMenu on click.
    const accountBtn = sidebar.getByRole('button', { name: 'Elena Rossi', exact: true })
    await expect(sidebar.locator('[data-slot="sidebar-account-name"]')).toHaveText('Elena Rossi')
    await expect(sidebar.locator('[data-slot="sidebar-account-description"]')).toHaveText('elena@studio.example')
    expect(await accountBtn.getAttribute('aria-describedby')).toBeTruthy()

    await sidebar.getByRole('button', { name: 'Account alerts', exact: true }).click()
    await expect(telemetry).toContainText('accountAlerts:1')
    await expect(page.getByRole('menu')).toHaveCount(0)

    await accountBtn.click()
    const accountMenu = page.getByRole('menu', { name: 'Elena Rossi' })
    await expect(accountMenu).toBeVisible()
    await expect(accountBtn).toHaveAttribute('data-state', 'open')
    await accountMenu.getByRole('menuitem', { name: 'Preferences' }).click()
    await expect(accountMenu).toBeHidden()
    await expect(telemetry).toContainText('accountAction:preferences')

    // Collapse button shrinks Sidebar to rail (hiding SidebarRow and collapsing SidebarAccount to avatar-only), then expands back.
    const expandedWidth = (await requireBox(sidebar)).width
    const collapseBtn = sidebar.getByRole('button', { name: 'Collapse the sidebar', exact: true })
    await expect(collapseBtn).toHaveAttribute('aria-expanded', 'true')
    await collapseBtn.click()

    await expect(sidebar).toHaveAttribute('data-collapsed', 'true')
    await expect(telemetry).toContainText('sidebarCollapsed:true')
    const railWidth = (await requireBox(sidebar)).width
    expect(railWidth).toBeLessThan(expandedWidth / 2)
    await expect(sidebar.locator('[data-slot="sidebar-row"]')).toHaveCount(0)
    await expect(sidebar.locator('[data-slot="sidebar-account-description"]')).toHaveCount(0)
    await expect(sidebar.getByRole('button', { name: 'Elena Rossi', exact: true })).toBeVisible()

    const expandBtn = sidebar.getByRole('button', { name: 'Expand the sidebar', exact: true })
    // On the rail the button is under the avatar.
    const railAvatarBox = await requireBox(sidebar.getByRole('button', { name: 'Elena Rossi', exact: true }))
    const railToggleBox = await requireBox(expandBtn)
    expect(railToggleBox.y).toBeGreaterThanOrEqual(railAvatarBox.y + railAvatarBox.height - 0.5)
    const workspace = sidebar.locator('[data-slot="workspace-switcher"]')
    await workspace.press('Enter')
    await expect(page.getByRole('menuitemradio', { name: 'Guest' })).toHaveAttribute('aria-disabled', 'true')
    await page.getByRole('menuitemradio', { name: 'Personal' }).click()
    await expect(workspace).toHaveAccessibleName('Workspace · Personal')
    await expect(inboxItem.locator('[data-slot="nav-item-indicator"]')).toBeVisible()
    await expect(inboxItem).toHaveAccessibleName('Inbox')
    await expect(inboxItem).toHaveAccessibleDescription('4 unread messages')
    await expect(tasksItem.locator('[data-slot="nav-item-indicator"]')).toHaveCount(0)
    const library = sidebar.locator('[data-slot="sidebar-group-trigger"]')
    await expect(library).toHaveAccessibleName('Library · Specs')
    await library.click()
    const panel = page.getByRole('dialog', { name: 'Library' })
    await panel.getByRole('searchbox').fill('arch')
    await panel.getByRole('searchbox').press('ArrowDown')
    await expect(panel.getByRole('button', { name: 'Archive' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(library).toHaveAccessibleName('Library · Archive')
    await expect(panel).toBeHidden()
    const find = sidebar.locator('[data-slot="sidebar-search-trigger"]')
    await find.click()
    const searchPanel = page.getByRole('dialog', { name: 'Search the menu' })
    await searchPanel.getByRole('searchbox').fill('spec')
    await searchPanel.getByRole('searchbox').press('Enter')
    await expect(library).toHaveAccessibleName('Library · Specs')
    await expect(searchPanel).toBeHidden()
    await expect(expandBtn).toHaveAttribute('aria-expanded', 'false')
    await expandBtn.click()
    await expect(sidebar).not.toHaveAttribute('data-collapsed', 'true')
    await expect(telemetry).toContainText('sidebarCollapsed:false')
    await expect(workspace).toHaveAccessibleName('Workspace · Personal')
    await expect(sidebar.getByRole('button', { name: 'Specs' })).toHaveAttribute('aria-current', 'page')
    await expect(sidebar.locator('[data-slot="sidebar-row"]')).toHaveCount(1)
    await expect(sidebar.locator('[data-slot="sidebar-account-description"]')).toHaveText('elena@studio.example')

    // From the keyboard the button keeps the focus through both forms: it is the same element beside the account and on the rail.
    await collapseBtn.focus()
    await page.keyboard.press('Enter')
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true')
    await expect(expandBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(sidebar).not.toHaveAttribute('data-collapsed', 'true')
    await expect(collapseBtn).toBeFocused()

    // Keyboard resize handle widens the docked sidebar and double-click resets it to defaultWidth (196px).
    const resizeHandle = sidebarSection.getByRole('separator', { name: 'Resize the sidebar' })
    const initialVal = Number(await resizeHandle.getAttribute('aria-valuenow'))
    await resizeHandle.focus()
    await page.keyboard.press('ArrowRight')
    const widenedVal = Number(await resizeHandle.getAttribute('aria-valuenow'))
    expect(widenedVal).toBeGreaterThan(initialVal)
    await resizeHandle.dblclick()
    await expect(resizeHandle).toHaveAttribute('aria-valuenow', String(initialVal))
    expect(Math.abs((await requireBox(sidebar)).width - initialVal)).toBeLessThanOrEqual(2)
  })

  await test.step('Rail switches active place, exposes accessible names & tooltips, supports Tab/Enter/Space and footer avatar', async () => {
    const rail = railSection.locator('[data-slot="rail"]')
    await expect(rail).toBeVisible()
    const railBox = await requireBox(rail)
    expect(railBox.width).toBeLessThanOrEqual(64)

    const homeBtn = rail.getByRole('button', { name: 'Home', exact: true })
    const activityBtn = rail.getByRole('button', { name: 'Activity', exact: true })
    const threadsBtn = rail.getByRole('button', { name: 'Threads', exact: true })
    const settingsBtn = rail.getByRole('button', { name: 'Settings', exact: true })

    // Labels are visually sr-only while keeping full accessible names and active marker on current item.
    await expect(homeBtn).toHaveAttribute('aria-current', 'page')
    await expect(homeBtn.locator('[data-slot="nav-item-label"]')).toHaveClass(/\bsr-only\b/)
    const activeBg = await homeBtn.evaluate((el) => getComputedStyle(el).backgroundColor)
    const inactiveBg = await activityBtn.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(activeBg).not.toBe(inactiveBg)

    // Pointer click switches active place (and closes any hover tooltip via `closeOnClick`).
    await activityBtn.click()
    await expect(activityBtn).toHaveAttribute('aria-current', 'page')
    await expect(homeBtn).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('railPlace:activity')
    await expect(railSection.getByTestId('rail-summary')).toContainText('Active space: Activity')

    // Park pointer away, then Tab across rail items: focus opens tooltip immediately, Enter/Space activate items.
    await page.mouse.move(0, 0)
    await page.keyboard.press('Tab')
    await expect(threadsBtn).toBeFocused()
    const threadsTooltip = page.locator('[data-slot="tooltip-content"]', { hasText: 'Threads' })
    await expect(threadsTooltip).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(threadsBtn).toHaveAttribute('aria-current', 'page')
    await expect(activityBtn).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('railPlace:threads')

    await page.keyboard.press('Tab')
    await expect(settingsBtn).toBeFocused()
    const settingsTooltip = page.locator('[data-slot="tooltip-content"]', { hasText: 'Settings' })
    await expect(settingsTooltip).toBeVisible()
    await page.keyboard.press('Space')
    await expect(settingsBtn).toHaveAttribute('aria-current', 'page')
    await expect(threadsBtn).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('railPlace:settings')
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-slot="tooltip-content"]')).toHaveCount(0)

    // Rail footer SidebarAccount stays avatar-only with accessible name and fires onClick.
    const railAccount = rail.getByRole('button', { name: 'Marco Bianchi', exact: true })
    await expect(railAccount).toBeVisible()
    await railAccount.click()
    await expect(telemetry).toContainText('accountAction:rail-account')
    await page.mouse.move(0, 0)
  })

  await test.step('Panel structured regions, StatusBar interactive/live/progress cells and narrow-width wrapping work', async () => {
    const panel = panelStatusSection.getByRole('region', { name: 'Release queue' })
    await expect(panel).toHaveAttribute('data-slot', 'panel')
    await expect(panel.locator('[data-slot="panel-header"]')).toBeVisible()
    await expect(panel.locator('[data-slot="panel-tools"]')).toBeVisible()
    await expect(panel.locator('[data-slot="panel-body"]')).toBeVisible()
    await expect(panel.locator('[data-slot="panel-footer"]')).toBeVisible()
    await expect(panel.locator('[data-slot="panel-subtitle"]')).toHaveText('3 items · all')

    // Header action button filters queue items and updates subtitle.
    const failingToggle = panel.getByRole('button', { name: 'Failing only', exact: true })
    const panelActions = panel.locator('[data-slot="panel-actions"]')
    await expect(panelActions).toHaveCSS('opacity', '0')
    await failingToggle.focus()
    await expect(panelActions).toHaveCSS('opacity', '1')
    await panel.getByRole('button', { name: 'Build source' }).press('Enter')
    // First in the body that scrolls, the row keeps its whole focus ring inside it.
    expect(await panel.getByRole('button', { name: 'Build source' }).evaluate((el) => {
      const { outlineOffset, outlineStyle, outlineWidth } = getComputedStyle(el)
      return outlineStyle === 'solid' && el.getBoundingClientRect().top - parseFloat(outlineOffset) - parseFloat(outlineWidth) >= el.closest('[data-slot="panel-body"]')!.getBoundingClientRect().top
    })).toBe(true)
    await expect(panel.getByText('Main branch')).toBeVisible()
    await expect(panelActions).toHaveCSS('opacity', '0')
    await expect(failingToggle).toHaveAttribute('aria-pressed', 'false')
    await failingToggle.click()
    await expect(failingToggle).toHaveAttribute('aria-pressed', 'true')
    await expect(panel.locator('[data-slot="panel-subtitle"]')).toHaveText('1 item · failing')
    await expect(panel.getByRole('button', { name: /Verify contrast/ })).toBeVisible()
    await expect(panel.getByRole('button', { name: /Build assets/ })).toHaveCount(0)

    // Tools Reset restores full queue, SearchField filters live, and primary footer button fires.
    await panel.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(panel.locator('[data-slot="panel-subtitle"]')).toHaveText('3 items · all')
    await panel.getByRole('searchbox', { name: 'Filter queue' }).fill('Sign')
    await expect(panel.locator('[data-slot="panel-subtitle"]')).toHaveText('1 item · all')
    await panel.getByRole('button', { name: 'Clear', exact: true }).click()
    await expect(panel.locator('[data-slot="panel-subtitle"]')).toHaveText('3 items · all')

    const applyBtn = panel.getByRole('button', { name: 'Apply queue', exact: true })
    await expect(applyBtn).toHaveAttribute('data-variant', 'default')
    await applyBtn.click()
    await expect(telemetry).toContainText('panelApplies:1')

    // StatusBar renders interactive button cell, live status text, inline Progress, warning tone and end mono cell.
    const statusBar = panelStatusSection.locator('[data-slot="status-bar"]')
    const cells = statusBar.locator('[data-slot="status-cell"]')
    await expect(cells).toHaveCount(5)

    const liveStatus = statusBar.getByRole('status')
    const syncProgressBar = statusBar.getByRole('progressbar', { name: 'Sync progress' })
    await expect(liveStatus).toHaveText('Connected')
    await expect(syncProgressBar).toHaveAttribute('aria-valuenow', '40')
    await expect(syncProgressBar).toHaveAttribute('aria-valuetext', '40%')

    const syncBtn = statusBar.getByRole('button', { name: 'Sync', exact: true })
    // The bar clips above and below: a control of a cell draws its 2px ring inside itself, whole.
    await syncBtn.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(syncBtn).toBeFocused()
    await expect(syncBtn).toHaveCSS('outline-style', 'solid')
    await expect(syncBtn).toHaveCSS('outline-offset', '-2px')
    await syncBtn.click()
    await expect(liveStatus).toHaveText('Syncing')
    await expect(syncProgressBar).toHaveAttribute('aria-valuenow', '70')
    await expect(telemetry).toContainText('statusSyncs:1 syncProgress:70')

    await syncBtn.click()
    await expect(liveStatus).toHaveText('Synced')
    await expect(syncProgressBar).toHaveAttribute('aria-valuenow', '100')
    await expect(syncProgressBar).toHaveAttribute('aria-valuetext', 'Complete')
    await expect(telemetry).toContainText('statusSyncs:2 syncProgress:100')

    await expect(cells.nth(3)).toHaveAttribute('data-tone', 'warning')
    await expect(cells.nth(4)).toHaveText('v0.0.41')
    await expect(cells.nth(4)).toHaveClass(/\bfont-mono\b/)

    // Narrow container widths [720, 360, 240]: zero overflow, Panel wraps cleanly, StatusBar stays contained.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      const stageBox = await requireBox(stage)
      const statusBox = await requireBox(statusBar)
      expect(statusBox.x).toBeGreaterThanOrEqual(stageBox.x - 1.5)
      expect(statusBox.x + statusBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      if (width === 240) {
        const scrollsInternally = await statusBar.evaluate((el) => el.scrollWidth > el.clientWidth)
        expect(scrollsInternally).toBe(true)
      }
    }
    await setStageWidth(page, null)
  })

  await test.step('RTL mirrors Drawer placement and responsive sweep [720, 360, 240] preserves state across light, dark and RTL', async () => {
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })

    const drawerBtn = drawerSection.getByRole('toolbar', { name: 'Drawer controls' }).locator('[data-slot="button"]').first()
    await drawerBtn.click()
    const rtlDrawer = page.getByRole('dialog', { name: 'Workspace drawer' })
    await expect(rtlDrawer).toBeVisible()
    const rtlBox = await requireBox(rtlDrawer)
    expect(Math.abs(rtlBox.x + rtlBox.width - 1440)).toBeLessThanOrEqual(1.5)
    const rtlRowIcon = await requireBox(rtlDrawer.locator('[data-slot="nav-item-icon"]').first())
    const rtlHeaderIcon = await requireBox(rtlDrawer.locator('[data-slot="drawer-header"] svg').first())
    const rtlSearchMag = await requireBox(rtlDrawer.locator('[data-slot="drawer"] > [data-slot="search-field"] > svg'))
    expect(Math.abs(rtlHeaderIcon.x + rtlHeaderIcon.width - (rtlRowIcon.x + rtlRowIcon.width))).toBeLessThanOrEqual(0.5)
    expect(Math.abs(rtlSearchMag.x + rtlSearchMag.width - (rtlRowIcon.x + rtlRowIcon.width))).toBeLessThanOrEqual(0.5)
    await expectNoHorizontalOverflow(rtlDrawer)
    await expectCleanAudit(page)

    await page.keyboard.press('Escape')
    await expect(rtlDrawer).toBeHidden()
    await expect(drawerBtn).toBeFocused()

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('drawerPlace:projects')
        await expect(telemetry).toContainText('sidebarPlace:specs')
        await expect(telemetry).toContainText('railPlace:settings')
        await expect(telemetry).toContainText('statusSyncs:2')
      },
    })
  })

  await test.step('A bar of its own colours (brera, light) keeps its ghost buttons and its focus ring 3:1 on the bar', async () => {
    await setBenchState(page, { theme: 'brera', scheme: 'light', dir: 'ltr' })
    await expect(page.locator('html')).toHaveAttribute('data-sidebar', 'own')
    for (const host of ['sidebar', 'rail']) {
      const bar = stage.locator(`[data-slot="${host}"]`).first()
      const ground = await bar.evaluate((el) => getComputedStyle(el).backgroundColor)
      const ghosts = bar.locator('[data-slot="button"][data-variant="ghost"]')
      expect(await ghosts.count()).toBeGreaterThan(0)
      for (const ghost of await ghosts.all()) {
        if (!(await ghost.isVisible())) continue
        const ink = await ghost.evaluate((el) => getComputedStyle(el).color)
        expect(await contrastOf(page, ink, ground), await ghost.getAttribute('aria-label') ?? host).toBeGreaterThanOrEqual(3)
        await ghost.hover()
        const hovered = await ghost.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor])
        // The hover fill is a wash of the bar's ink over the bar: the glyph is read over that wash.
        const washOverBar = await contrastOf(page, hovered[1]!, ground)
        expect(await contrastOf(page, hovered[0]!, ground) / washOverBar, 'hovered ghost').toBeGreaterThanOrEqual(3)
      }
      await page.mouse.move(0, 0)
      // Keyboard focus on a row of the bar: the ring is the bar's own accent, 3:1 on the bar and on the current row.
      const row = bar.locator('[data-slot="nav-item"]').first()
      await row.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const ring = await bar.evaluate((el) => {
        const focused = el.contains(document.activeElement) ? document.activeElement! : el
        return { color: getComputedStyle(focused).outlineColor, style: getComputedStyle(focused).outlineStyle }
      })
      expect(ring.style).toBe('solid')
      expect(await contrastOf(page, ring.color, ground), `${host} ring`).toBeGreaterThanOrEqual(3)
    }
    // The search field of the bar focuses with a text-grade ring on its own focused fill (Margin's amber was 2.96:1).
    await setBenchState(page, { theme: 'margin', scheme: 'light' })
    const search = stage.locator('[data-slot="sidebar"] input[type="search"]').first()
    await search.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    const field = await search.evaluate((el) => {
      let ground = 'rgb(255, 255, 255)'
      for (let node: Element | null = el.closest('[data-slot="sidebar"]'); node; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor
        if (!/(?:, 0\)|\/ 0\)|transparent)$/.test(color)) { ground = color; break }
      }
      return { ring: getComputedStyle(el).outlineColor, fill: getComputedStyle(el).backgroundColor, ground, focused: el === document.activeElement }
    })
    if (field.focused) expect(await contrastOf(page, field.ring, field.ground)).toBeGreaterThanOrEqual(3)
    await setBenchState(page, { theme: 'base', scheme: 'light' })
  })

  assertNoErrors()
})

test.describe('Sidebar, Rail, Drawer, Panel and StatusBar on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tapping DrawerButton, Drawer nav, SidebarRow, Sidebar, Rail and StatusBar passes 44px touch targets and mobile audit in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'sidebar-rail-drawer')
    const telemetry = stage.getByTestId('nav-bench-telemetry')

    const drawerSection = stage.getByTestId('drawer-section')
    const sidebarSection = stage.getByTestId('sidebar-section')
    const railSection = stage.getByTestId('rail-section')
    const panelStatusSection = stage.getByTestId('panel-status-section')

    // Tap DrawerButton -> open modal Drawer -> audit touch targets -> select item -> auto-close.
    const drawerBtn = drawerSection.locator('[data-slot="toolbar"] [data-slot="button"]').first()
    const drawerMorph = drawerBtn.locator('[data-slot="morph-icon"]')
    await expect(drawerBtn).toHaveAttribute('aria-expanded', 'false')

    await drawerBtn.tap()
    await expect(drawerBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(drawerMorph).toHaveAttribute('data-active', '')

    const drawerDialog = page.getByRole('dialog', { name: 'Workspace drawer' })
    await expect(drawerDialog).toBeVisible()
    await expect(drawerDialog).toBeInViewport({ ratio: 0.99 })
    await expectNoHorizontalOverflow(drawerDialog)
    await expectTouchTargets(drawerDialog, 44)
    await expectCleanAudit(page, { touch: true })

    // A tap on words that are cut opens them in place.
    const status = drawerDialog.locator('[data-slot="drawer-footer"] [data-slot="sidebar-row-body"]')
    expect(await status.evaluate((el) => el.scrollWidth > el.clientWidth), 'cut at rest').toBe(true)
    await status.tap()
    await expect.poll(() => status.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight), { message: 'read whole' }).toBe(true)
    await expectNoHorizontalOverflow(drawerDialog)
    await expectCleanAudit(page, { touch: true })

    await drawerDialog.getByRole('button', { name: /^Today\b/ }).tap()
    await expect(drawerDialog).toBeHidden()
    await expect(drawerBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(telemetry).toContainText('drawer:false drawerPlace:today')

    // Tap SidebarRow action, Sidebar NavItem, collapsible SidebarGroup and SidebarAccount menu.
    const sidebar = sidebarSection.locator('[data-slot="sidebar"]')
    await sidebar.locator('[data-slot="sidebar-header"] [data-slot="sidebar-row"]').getByRole('button', { name: 'New workspace item', exact: true }).tap()
    await expect(telemetry).toContainText('rowActions:1')

    const tasksItem = sidebar.getByRole('button', { name: /^Tasks\b/ })
    await tasksItem.tap()
    await expect(tasksItem).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('sidebarPlace:tasks')

    const libraryHeading = sidebar.getByRole('button', { name: 'Library', exact: true })
    await libraryHeading.tap()
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'false')
    await libraryHeading.tap()
    await expect(libraryHeading).toHaveAttribute('aria-expanded', 'true')

    await sidebar.getByRole('button', { name: 'Elena Rossi', exact: true }).tap()
    const accountMenu = page.getByRole('menu', { name: 'Elena Rossi' })
    await expect(accountMenu).toBeVisible()
    await accountMenu.getByRole('menuitem', { name: 'Profile' }).tap()
    await expect(accountMenu).toBeHidden()
    await expect(telemetry).toContainText('accountAction:profile')

    await sidebar.getByRole('button', { name: 'Collapse the sidebar' }).tap()
    await expectTouchTargets(sidebar, 44)
    await sidebar.locator('[data-slot="sidebar-group-trigger"]').tap()
    const library = page.getByRole('dialog', { name: 'Library' })
    await expectTouchTargets(library, 44)
    await library.getByRole('button', { name: 'Specs', exact: true }).tap()
    await expect(library).toBeHidden()
    await expect(sidebar.locator('[data-slot="sidebar-group-trigger"]')).toHaveAccessibleName('Library · Specs')
    await sidebar.getByRole('button', { name: 'Expand the sidebar' }).tap()

    // Tap Rail items and verify active state switches cleanly on touch.
    const rail = railSection.locator('[data-slot="rail"]')
    const activityRailItem = rail.getByRole('button', { name: 'Activity', exact: true })
    await activityRailItem.tap()
    await expect(activityRailItem).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('railPlace:activity')

    // Tap StatusBar interactive Sync cell on touch.
    const statusBar = panelStatusSection.locator('[data-slot="status-bar"]')
    await statusBar.getByRole('button', { name: 'Sync', exact: true }).tap()
    await expect(telemetry).toContainText('statusSyncs:1 syncProgress:70')

    // Light LTR audit & 44px touch targets.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    // Dark LTR audit.
    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    // Dark RTL audit (including open Drawer docking cleanly at visual right edge).
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await drawerBtn.tap()
    await expect(drawerDialog).toBeVisible()
    // On touch devices, opening a navigation drawer focuses the active place rather than popping the OS virtual keyboard on search.
    await expect(drawerDialog.getByRole('searchbox', { name: 'Search the menu' })).not.toBeFocused()
    await expect(drawerDialog.locator('[aria-current="page"]')).toBeFocused()
    const rtlDrawerBox = await requireBox(drawerDialog)
    expect(Math.abs(rtlDrawerBox.x + rtlDrawerBox.width - 390)).toBeLessThanOrEqual(1.5)
    await expectNoHorizontalOverflow(drawerDialog)
    await expectTouchTargets(drawerDialog, 44)
    await expectCleanAudit(page, { touch: true })
    await drawerDialog.getByRole('button', { name: 'Projects', exact: true }).tap()
    await expect(drawerDialog).toBeHidden()

    // Light RTL audit.
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
