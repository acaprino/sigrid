// System Playwright E2E suite for `AppShell` and `ThemeShell` (`FrameShell`):
// continuous live viewport adaptation (1440 -> 960 -> 768 -> 390 -> 1440), sidebar -> rail -> BottomTabs/Drawer
// convergence, >5-place fallback, sidebarExtra drawer reachability, inspector docking, sheet frame, quiet ground,
// programmatic focus (`focusContent`, `focusCurrent`), R14 stability, light/dark/RTL and mobile audit.
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

test('a filtered sidebar keeps its working row across collapse, the rail and a mobile drawer', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  await stage.getByRole('button', { name: 'Use 6 places' }).click()
  const search = page.getByRole('searchbox', { name: 'Search the menu' })
  const report = page.getByRole('button', { name: 'Report 29', exact: true })
  await search.fill('Report')
  await report.click()
  await stage.getByRole('button', { name: 'Collapse the sidebar' }).click()
  const group = stage.locator('[data-slot="sidebar-group-trigger"]')
  await expect(group).toHaveAccessibleName('Projects · Report 29')
  await expect(report).toHaveCount(0)
  await group.press('Enter')
  const results = page.getByRole('dialog', { name: 'Projects' })
  await expect(results.getByRole('searchbox')).toBeFocused()
  await expect(report).toBeInViewport({ ratio: 0.95 })
  await results.getByRole('searchbox').press('ArrowDown')
  await expect(report).toBeFocused()
  await results.getByRole('searchbox').fill('Report 29')
  await expect(report).toBeInViewport({ ratio: 0.95 })
  await page.keyboard.press('Escape')
  await expect(group).toBeFocused()
  await stage.getByRole('button', { name: 'Expand the sidebar' }).click()
  await expect(search).toHaveValue('Report')
  await expect(report).toBeInViewport({ ratio: 0.95 })
  await search.focus()
  await page.setViewportSize({ width: 768, height: 600 })
  await expect(stage.locator('[data-slot="sidebar-search-trigger"]')).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Report')
  await report.focus()
  await page.setViewportSize({ width: 768, height: 600 })
  await expect(stage.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsed', 'true')
  await expect(group).toBeFocused()
  await expect(stage.locator('[data-slot="sidebar"] [data-slot="nav-item"]')).toHaveCount(6)
  await page.setViewportSize({ width: 390, height: 620 })
  const menu = stage.getByRole('button', { name: 'Open the menu' })
  await expect(menu).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await menu.press('Enter')
  await expect(search).toHaveValue('Report')
  await expect(report).toHaveAttribute('aria-current', 'page')
  await expect(report).toBeInViewport({ ratio: 0.95 })
  await report.focus()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.press('Enter')
  await expect(search).toHaveValue('Report')
  await report.focus()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(search).toHaveValue('Report')
  await expect(report).toBeFocused()
  await expect(report).toBeInViewport({ ratio: 0.95 })
  await page.setViewportSize({ width: 390, height: 620 })
  await menu.click()
  await report.click()
  await expect(menu).toBeFocused()
  await menu.click()
  await expect(search).toHaveValue('')
  assertNoErrors()
})

test('a sidebar that shrinks or widens lays the page out once and slides the work area to its place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true, motion: 'premium' })
  const shell = stage.locator('[data-slot="app-shell"]').first()
  const sidebar = stage.locator('[data-slot="sidebar"]')
  const work = stage.locator('[data-slot="app-shell-work"]').first()
  // Inside a frame the width does not ease: easing it laid out the whole page at each frame.
  await expect(sidebar).toHaveAttribute('data-sidebar-motion', 'slide')
  await expect(sidebar).not.toHaveCSS('transition-property', 'width')
  const wide = (await sidebar.boundingBox())?.width ?? 0

  // One toggle, read in the page as soon as React has committed it, with the slide held where it starts.
  const toggle = (name: string) =>
    page.evaluate(async (label) => {
      const frame = document.querySelector<HTMLElement>('[data-slot="app-shell"]')
      const side = frame?.querySelector<HTMLElement>('[data-slot="sidebar"]')
      const area = frame?.querySelector<HTMLElement>('[data-slot="app-shell-work"]')
      const button = Array.from(document.querySelectorAll('button')).find((el) => el.getAttribute('aria-label') === label)
      if (!frame || !side || !area || !button) throw new Error('the frame is not there')
      button.click()
      await new Promise((done) => setTimeout(done, 0))
      const slide = area.getAnimations().find((animation) => animation instanceof Animation && !(animation instanceof CSSTransition))
      slide?.pause()
      // A busy machine can let the slide run for some frames before it is held, so it is put back at its start.
      if (slide) slide.currentTime = 0
      const at = {
        sliding: slide !== undefined,
        sidebar: side.getBoundingClientRect().width,
        offset: new DOMMatrixReadOnly(getComputedStyle(area).translate === 'none' ? '' : `translate(${getComputedStyle(area).translate.split(' ')[0]})`).m41,
        fill: getComputedStyle(side, '::after').inlineSize,
        sheet: getComputedStyle(area).boxShadow,
        marked: [side.hasAttribute('data-sidebar-slide'), area.hasAttribute('data-sidebar-slide')],
        root: frame.style.getPropertyValue('--sidebar-width'),
      }
      slide?.finish()
      return at
    }, name)

  const shrunk = await toggle('Collapse the sidebar')
  await expect(sidebar).toHaveAttribute('data-collapsed', 'true')
  const narrow = (await sidebar.boundingBox())?.width ?? 0
  expect(narrow).toBeLessThan(wide)
  // The sidebar is on its rail at once, and the work area starts where it was: as far from its place as the sidebar shrank.
  expect(shrunk.sliding).toBe(true)
  expect(shrunk.sidebar).toBe(narrow)
  expect(shrunk.offset).toBeCloseTo(wide - narrow, 0)
  // The sidebar's own surface fills the room between its rail and the work area.
  expect(shrunk.marked).toEqual([true, false])
  expect(shrunk.fill).toBe(`${Math.round(wide - narrow)}px`)
  // The frame's root is not written: a custom property there styles every element of the app again.
  expect(shrunk.root).toBe('')

  const widened = await toggle('Expand the sidebar')
  await expect(sidebar).not.toHaveAttribute('data-collapsed', 'true')
  expect(widened.sliding).toBe(true)
  expect(widened.sidebar).toBe(wide)
  expect(widened.offset).toBeCloseTo(narrow - wide, 0)
  expect(widened.marked[0]).toBe(false)
  expect(widened.root).toBe('')

  // Once the slide is over nothing of it is left on the page.
  await expect(sidebar).not.toHaveAttribute('data-sidebar-slide', '')
  await expect(work).not.toHaveAttribute('data-sidebar-slide', '')
  await expect(work).toHaveCSS('translate', 'none')
  await expect(shell).not.toHaveAttribute('style', /--sidebar-width/)
  await expectNoHorizontalOverflow(shell)
  assertNoErrors()
})

test('keyboard focus follows the same destination into bottom tabs without changing the current page', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  const inbox = stage.getByRole('button', { name: /Inbox/ })
  await inbox.focus()
  await page.setViewportSize({ width: 390, height: 760 })
  await expect(stage.locator('[data-slot="bottom-tabs"]')).toBeVisible()
  await expect(inbox).toBeFocused()
  await expect(stage.getByRole('button', { name: /Today/ })).toHaveAttribute('aria-current', 'page')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(stage.locator('[data-slot="sidebar"]')).toBeVisible()
  await expect(inbox).toBeFocused()
  const draft = stage.getByRole('textbox', { name: 'Notes draft' })
  await draft.focus()
  await page.setViewportSize({ width: 768, height: 700 })
  await expect(stage.locator('[data-slot="sidebar"]')).toHaveAttribute('data-collapsed', 'true')
  await expect(draft).toBeFocused()
  await page.setViewportSize({ width: 390, height: 760 })
  await expect(stage.locator('[data-slot="bottom-tabs"]')).toBeVisible()
  await expect(draft).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  const search = stage.getByRole('searchbox', { name: 'Search the menu' })
  await search.fill('Today')
  await stage.getByRole('button', { name: 'Collapse the sidebar' }).click()
  await inbox.click()
  await stage.getByRole('button', { name: 'Expand the sidebar' }).click()
  await expect(search).toHaveValue('')
  await expect(inbox).toHaveAttribute('aria-current', 'page')
  await search.fill('Inbox')
  await page.setViewportSize({ width: 390, height: 760 })
  await stage.locator('[data-slot="bottom-tabs"]').getByRole('button', { name: /Today/ }).click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(search).toHaveValue('')
  await expect(stage.getByRole('button', { name: /Today/ })).toHaveAttribute('aria-current', 'page')
  assertNoErrors()
})

test('a folded secondary column hands focus to its own drawer beside the rail', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  await stage.getByRole('button', { name: 'Frame: spaces' }).click()
  await stage.getByRole('button', { name: 'Kitchen renovation' }).focus()
  await page.setViewportSize({ width: 768, height: 800 })
  const trigger = stage.getByRole('button', { name: 'Workspace projects' })
  await expect(trigger).toBeFocused()
  await trigger.press('Enter')
  // The drawer first puts focus in search. Move to the project after that handoff.
  await expect(page.getByRole('dialog').getByRole('searchbox')).toBeFocused()
  const project = page.getByRole('button', { name: 'Kitchen renovation' })
  await project.focus()
  await expect(project).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(project).toBeFocused()
  assertNoErrors()
})

test('the drawer keeps the scrolled part of a long sidebar even when the active row is above it', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  await stage.getByRole('button', { name: 'Use 6 places' }).click()
  const list = stage.locator('[data-slot="sidebar-nav"]')
  await list.evaluate(node => { node.scrollTop = 320 })
  await waitFrames(page, 2)
  await page.setViewportSize({ width: 390, height: 620 })
  await stage.getByRole('button', { name: 'Open the menu' }).click()
  const drawer = page.locator('[data-slot="drawer-nav"]')
  await expect.poll(() => drawer.evaluate(node => node.scrollTop)).toBeCloseTo(320, -1)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect.poll(() => list.evaluate(node => node.scrollTop)).toBeCloseTo(320, -1)
  assertNoErrors()
})

test('ThemeShell and AppShell adapt continuously across desktop, tablet and phone without losing draft state', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  const telemetry = stage.getByTestId('shell-telemetry')
  const draft = stage.getByRole('textbox', { name: 'Notes draft' })

  await test.step('desktop workspace frame docks sidebar, sidebarExtra and inspector, and switches places cleanly', async () => {
    const shell = stage.locator('[data-slot="app-shell"]')
    await expect(shell).toBeVisible()
    await expect(stage.locator('[data-slot="sidebar"]')).toBeVisible()

    // Open docked desktop inspector via titlebar tool button.
    await stage.getByRole('button', { name: 'Show inspector' }).click()
    await expect(stage.locator('[data-slot="inspector"]')).toBeVisible()

    const inspector = stage.locator('[data-slot="inspector"]')
    await expect(inspector.getByText('Local project')).toBeHidden()
    await inspector.getByRole('button', { name: 'Workspace source' }).press('Enter')
    await expect(inspector.getByText('Local project')).toBeVisible()

    // Select a place & pick sidebarExtra item + edit draft text.
    await stage.locator('[data-slot="sidebar"]').getByRole('button', { name: /Inbox/ }).click()
    await expect(telemetry).toContainText('place:inbox')
    await stage.locator('[data-slot="sidebar"]').getByRole('button', { name: 'Kitchen renovation' }).click()
    await expect(telemetry).toContainText('extra:project:kitchen')
    await draft.fill('Survives every shell transition')
    await expectCleanAudit(page)
  })

  await test.step('live resize 1440 -> 960 -> 768 -> 390 -> 1440 adapts navigation and inspector without losing draft or place', async () => {
    for (const vp of [
      { width: 960, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp)
      await waitFrames(page, 3)
      await expect(draft).toHaveValue('Survives every shell transition')
      await expect(telemetry).toContainText('place:inbox')
    }

    // At 390px, an open Inspector adapts into a modal dialog sheet; dismissing it restores interactive BottomTabs.
    const mobileInspector = page.getByRole('dialog', { name: 'Details' })
    await expect(mobileInspector).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(mobileInspector).toBeHidden()
    await expectNoHorizontalOverflow(stage)

    // At 390px (4 places), ThemeShell converges to BottomTabs + PageHead and keeps sidebarExtra in Drawer.
    const bottomTabs = stage.locator('[data-slot="bottom-tabs"]')
    await expect(bottomTabs).toBeVisible()
    await expect(bottomTabs.getByRole('button', { name: /Inbox/ })).toHaveAttribute('aria-current', 'page')
    await expect(stage.locator('[data-slot="sidebar"]')).toHaveCount(0)

    // R14: switching place on narrow phone keeps BottomTabs fixed at the same vertical position.
    const tabsBefore = (await bottomTabs.boundingBox())!
    await bottomTabs.getByRole('button', { name: /Projects/ }).click()
    await expect(telemetry).toContainText('place:projects')
    const tabsAfter = (await bottomTabs.boundingBox())!
    expect(Math.abs(tabsAfter.y - tabsBefore.y)).toBeLessThanOrEqual(1)

    // sidebarExtra remains reachable via DrawerButton -> Drawer on narrow viewport, and Escape closes it cleanly.
    const drawerBtn = stage.getByRole('button', { name: 'Workspace projects' })
    await drawerBtn.click()
    const drawer = page.locator('[data-slot="drawer"]')
    await expect(drawer).toBeVisible()
    await drawer.getByRole('button', { name: 'Kitchen renovation' }).click()
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()

    // Above 5 places on narrow phone, BottomTabs yields to Drawer navigation.
    await stage.getByRole('button', { name: 'Use 6 places' }).click()
    await waitFrames(page, 2)
    await expect(stage.locator('[data-slot="bottom-tabs"]')).toHaveCount(0)
    await expectNoHorizontalOverflow(stage)
    await stage.getByRole('button', { name: 'Use 4 places' }).click()

    // Resize back to 1440px: docked sidebar returns with the exact same draft and active place.
    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 3)
    await expect(stage.locator('[data-slot="sidebar"]')).toBeVisible()
    await expect(draft).toHaveValue('Survives every shell transition')
    await expect(telemetry).toContainText('place:projects')
  })

  await test.step('Workbench keeps the selected tab and the draft across the full collection, rail and drawer', async () => {
    await stage.getByRole('button', { name: 'Frame: workbench' }).click()
    const title = stage.locator('[data-slot="title-bar"]')
    const sidebar = stage.locator('[data-slot="sidebar"]')
    const rail = stage.locator('[data-slot="rail"]')
    const tab = stage.getByRole('tab', { name: 'Field notes' })
    await title.getByRole('tab', { name: 'Field notes' }).click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(stage.getByText('Saved locally')).toBeVisible()
    await title.getByRole('button', { name: /collapse the sidebar/i }).click()
    await expect(sidebar).toBeHidden()
    await rail.getByRole('button', { name: 'Projects', exact: true }).click()
    await expect(sidebar).toBeVisible()
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await page.setViewportSize({ width: 768, height: 900 })
    await expect(rail).toBeVisible()
    await expect(sidebar).toBeHidden()
    await title.getByRole('button', { name: 'Workspace projects' }).click()
    await expect(page.getByText('Kitchen renovation')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(rail).toBeHidden()
    await expect(stage.locator('[data-slot="app-shell-tabs"]').getByRole('tab', { name: 'Field notes' })).toHaveAttribute('aria-selected', 'true')
    await expect(stage.getByText('Saved locally')).toBeHidden()
    await expectNoHorizontalOverflow(stage)
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(sidebar).toBeVisible()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(draft).toHaveValue('Survives every shell transition')
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await expectCleanAudit(page)
  })

  await test.step('switching structural frames (suite, hud, workstation, feed, focus) preserves state and passes audit', async () => {
    for (const id of ['suite', 'hud', 'workstation', 'feed', 'focus', 'workspace'] as const) {
      await stage.getByRole('button', { name: `Frame: ${id}`, exact: true }).click()
      await waitFrames(page, 2)
      await expect(telemetry).toContainText(`frame:${id}`)
      await expect(draft).toHaveValue('Survives every shell transition')
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page)
    }

    // Dark + RTL on desktop workspace shell.
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
  })

  await test.step('direct AppShell supports sheet frame, quiet ground, focusContent without ring and focusCurrent', async () => {
    await stage.getByRole('button', { name: 'Switch to AppShell' }).click()
    const shell = stage.locator('[data-slot="app-shell"]')
    const main = stage.getByRole('main', { name: 'Tasks' })
    await expect(shell).toHaveAttribute('data-frame', 'line')
    await expect(main).not.toHaveAttribute('data-ground', 'quiet')

    await stage.getByRole('button', { name: 'Toggle sheet frame' }).click()
    await expect(shell).toHaveAttribute('data-frame', 'sheet')
    await stage.getByRole('button', { name: 'Toggle quiet ground' }).click()
    await expect(main).toHaveAttribute('data-ground', 'quiet')
    // What draws a ground of its own inside the content takes the content's.
    expect(await main.evaluate((el) => getComputedStyle(el.querySelector('[data-slot="item-row-swipe-fg"]')!).backgroundColor === getComputedStyle(el).backgroundColor)).toBe(true)

    // focusContent moves focus to <main> without drawing a full-viewport outline.
    await stage.getByRole('button', { name: 'Focus content' }).click()
    await expect(telemetry).toContainText('focus:content:true')
    await expect(main).toBeFocused()
    await expect(main).toHaveCSS('outline-style', 'none')

    // focusCurrent moves focus to the first actionable row of the list.
    await stage.getByRole('button', { name: 'Focus current row' }).click()
    await expect(telemetry).toContainText('focus:current:true')
    await expect(stage.getByRole('button', { name: 'Call the bank' })).toBeFocused()

    await expectCleanAudit(page)
  })

  assertNoErrors()
})

test('at any text size the window keeps its own buttons, the tools fold before them and a count stays in its button', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
  await stage.getByRole('button', { name: 'Switch to a desktop window' }).click()
  await page.setViewportSize({ width: 1100, height: 700 })
  const tools = stage.getByRole('toolbar', { name: 'Page tools' })
  const close = stage.getByRole('button', { name: 'Close' })
  const telemetry = stage.getByTestId('shell-telemetry')
  const text = async (percent: number) => {
    await page.evaluate((size) => { document.documentElement.style.fontSize = size }, percent === 100 ? '' : `${percent}%`)
    await waitFrames(page, 4)
  }
  /** What of the row is out of the window, or lies over the window's buttons; the tools that cannot be pressed. */
  const row = () => stage.locator('[data-slot="title-bar"]').evaluate((bar) => {
    const controls = bar.querySelector('[data-slot="window-controls"]')!.getBoundingClientRect()
    const actions = bar.querySelector('[data-slot="app-shell-top-actions"]')!
    const tools = Array.from(actions.querySelectorAll<HTMLElement>('button, input')).filter((el) => el.checkVisibility() && el.getBoundingClientRect().width > 0)
    return {
      controlsInside: controls.right <= innerWidth + 0.5 && controls.left > 0,
      overControls: tools.filter((el) => el.getBoundingClientRect().right > controls.left + 0.5).length,
      covered: tools.filter((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        const hit = document.elementFromPoint(x + width - 2, y + height / 2)
        return !(hit && (el.contains(hit) || hit.parentElement?.closest('[data-slot="toolbar-search"]')?.contains(el)))
      }).map((el) => el.getAttribute('aria-label')),
    }
  })
  const fits = { controlsInside: true, overControls: 0, covered: [] }
  const places = () => tools.locator('button:visible, input:visible').evaluateAll((all) => all.map((el) => [el.getAttribute('aria-label') ?? el.textContent, Math.round(el.getBoundingClientRect().x)]))

  for (const form of ['items of the bar', 'a group of the page'] as const) {
    await test.step(`tools as ${form}: 100, 170 and 200% text at 1100px and down to the rail, and back`, async () => {
      if (form === 'a group of the page') await stage.getByRole('button', { name: 'Tools in a group' }).click()
      const wide = await places()
      expect(await row()).toEqual(fits)
      for (const percent of [170, 200]) {
        await text(percent)
        const large = await places()
        for (const width of [1100, 700, 860]) {
          await page.setViewportSize({ width, height: 700 })
          await waitFrames(page, 4)
          expect.soft(await row(), `${percent}% at ${width}px`).toEqual(fits)
        }
        // The window widens again: what the tools gave comes back, at the same text size.
        await page.setViewportSize({ width: 1100, height: 700 })
        await expect.poll(places, `${percent}% back at 1100px`).toEqual(large)
      }
      await close.click()
      await expect(telemetry).toContainText('pressed:close')
      // With the room back, every tool is again as it was and where it was.
      await text(100)
      await expect.poll(places).toEqual(wide)
    })
  }

  await test.step('the count of a button by the account never lies over the button beside it', async () => {
    const bell = stage.getByRole('button', { name: '12 notices' })
    const pin = stage.getByRole('button', { name: 'Keep on top' })
    for (const percent of [100, 170, 200]) {
      await text(percent)
      const [count, button, next] = await Promise.all([bell.locator('[data-slot="count"]'), bell, pin].map((el) => el.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect)))
      expect.soft(count!.right, `${percent}%: the count is inside its button`).toBeLessThanOrEqual(button!.right + 0.5)
      expect.soft(button!.right, `${percent}%: the buttons stand side by side`).toBeLessThanOrEqual(next!.left + 0.5)
    }
    await text(100)
  })
  assertNoErrors()
})

test('ThemeShell passes contrast and group-align on solid dark sidebars (brera) across bar and frameless sidebar headers', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true, theme: 'brera' })
  await expect(stage.locator('[data-slot="sidebar"]')).toBeVisible()
  await expect(stage.locator('[data-slot="sidebar-header"]')).toContainText('All accounts')
  await expectCleanAudit(page)

  await stage.getByRole('button', { name: 'Frame: suite' }).click()
  await expect(stage.locator('[data-slot="sidebar-header"]')).toContainText('All accounts')
  await expectCleanAudit(page)

  await stage.getByRole('button', { name: 'Frame: feed' }).click()
  await expect(stage.locator('[data-slot="theme-shell-frameless-head"]')).toBeVisible()
  await expectCleanAudit(page)

  await stage.getByRole('button', { name: 'Frame: spaces' }).click()
  await expect(stage.locator('[data-slot="rail-sidebar"]')).toBeVisible()
  await expectCleanAudit(page)

  assertNoErrors()
})

test.describe('ThemeShell on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('mobile phone shell converges to BottomTabs + PageHead and passes light, dark and RTL touch audit', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
    const bottomTabs = stage.locator('[data-slot="bottom-tabs"]')
    await expect(bottomTabs).toBeVisible()

    await bottomTabs.getByRole('button', { name: /Inbox/ }).tap()
    await expect(stage.getByTestId('shell-telemetry')).toContainText('place:inbox')

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
  test('compact density tightens the rows and the foot with a finger and keeps the bars and what is pressed', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'app-shell', { fullscreen: true })
    const measured = (density: 'normal' | 'compact') =>
      page.evaluate((id) => {
        const el = document.createElement('div')
        el.dataset['density'] = id
        el.innerHTML = '<i style="display:block;height:var(--titlebar-height)"></i><i style="display:block;height:var(--foot-pad)"></i><i style="display:block;height:var(--row-height)"></i><i style="display:block;height:var(--row-lines-pad)"></i>'
        document.body.append(el)
        const heights = [...el.children].map((part) => part.getBoundingClientRect().height)
        el.remove()
        return heights
      }, density)
    expect(await measured('normal')).toEqual([52, 12, 44, 10])
    expect(await measured('compact')).toEqual([52, 8, 44, 4])

    await page.evaluate(() => {
      document.documentElement.setAttribute('data-density', 'compact')
      document.documentElement.setAttribute('data-status-strip', 'tall')
    })
    await waitFrames(page, 2)
    for (const row of await stage.locator('[data-slot="item-row"]').all()) {
      if (await row.isVisible()) expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })
    assertNoErrors()
  })
})
