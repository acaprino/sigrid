// Per-component Playwright E2E suite for navigation controls: `NavList`/`NavItem`, `NavDock`, `NavStrip`,
// `PlaceSwitcher`, `Breadcrumbs`, `HistoryButtons`, `BottomTabs`/`BottomTab`, `NavPages` (superseding the
// `NavPages origin` container-expand assertion from `test/interaction.test.tsx`), `PillBar` (with the swipe of its
// pages on the pills), and `SheetPile` (keyboard navigation, resizing `[720, 360, 240]`, RTL, light/dark schemes, and 390px touch mobile adaptivity).
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  readTabLine,
  setBenchState,
  setStageWidth,
  touchSwipe,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/**
 * Verifies zero document/stage horizontal overflow while a horizontally scrollable `[data-slot="nav-strip"]`
 * stays strictly within stage bounds (allowing its internal overflow buttons to scroll cleanly inside itself).
 */
async function expectZeroNavStripOverflow(stage: Locator): Promise<void> {
  const report = await stage.evaluate((node) => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const stageOverflow = node.scrollWidth - node.clientWidth
    const stageBox = node.getBoundingClientRect()
    const strip = node.querySelector<HTMLElement>('[data-slot="nav-strip"]')
    const stripBox = strip?.getBoundingClientRect() ?? null
    const stripSpills = stripBox !== null && (stripBox.left < stageBox.left - 1.5 || stripBox.right > stageBox.right + 1.5)
    return {
      docOverflow,
      stageOverflow,
      stripSpills,
      stripScrollWidth: strip?.scrollWidth ?? 0,
      stripClientWidth: strip?.clientWidth ?? 0,
    }
  })
  expect(report.docOverflow, 'Document horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stageOverflow, 'Stage horizontal overflow').toBeLessThanOrEqual(1)
  expect(report.stripSpills, 'NavStrip container spilling outside stage').toBe(false)
}

test('Dock and strip keep independent selection marks and the folder arrow follows expansion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'nav-controls', { motion: 'premium' })
  const places = stage.getByTestId('place-navigation-section')
  await places.getByRole('button', { name: 'Show strip' }).click()
  const dock = places.getByRole('navigation', { name: 'Workspace dock' })
  const strip = places.getByRole('navigation', { name: 'Section strip' })
  const marks = places.locator('[data-slot="highlight"]')
  await expect(marks).toHaveCount(2)
  const drafts = dock.getByRole('button', { name: 'Drafts' })
  await drafts.scrollIntoViewIfNeeded()
  const before = await requireBox(drafts)
  await drafts.press('Space')
  await expect(drafts).toBeFocused()
  for (const row of [dock, strip]) {
    const active = row.getByRole('button', { name: /^Drafts/ })
    await expect(active).toHaveAttribute('aria-current', 'page')
    const mark = active.locator('[data-slot="highlight"]')
    await expect(mark).toHaveCount(1)
    await expect.poll(() => mark.evaluate((node) => {
      const box = node.getBoundingClientRect()
      const target = node.parentElement!.getBoundingClientRect()
      return Math.max(Math.abs(box.left - target.left), Math.abs(box.right - target.right))
    })).toBeLessThan(1.5)
  }
  expect(await requireBox(drafts)).toEqual(before)

  await setBenchState(page, { motion: 'calm' })
  const expand = stage.locator('[data-slot="nav-item-expand"]')
  const arrow = expand.locator(':scope > span:not([data-icon])')
  await expect(arrow).toHaveCount(1)
  await expand.click()
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => arrow.evaluate(node => {
    const transform = getComputedStyle(node).transform
    return transform === 'none' ? 0 : new DOMMatrix(transform).b
  })).toBeCloseTo(1, 2)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(marks).toHaveCount(0)
  await expect(arrow).toHaveCount(0)
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  await expect(expand.locator('[data-icon="chevron"] svg')).toHaveCSS('rotate', '90deg')
  await setBenchState(page, { motion: 'off' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await dock.getByRole('button', { name: 'Library' }).click()
  await expect(strip.getByRole('button', { name: /^Library/ })).toHaveAttribute('aria-current', 'page')
  await expect(marks).toHaveCount(0)
  assertNoErrors()
})

test.describe('PillBar on a touch screen', () => {
  // Touch input on: Chromium turns a tap into a click and a moved finger into none, as on a phone.
  test.use({ hasTouch: true })

  test('PillBar turns the page with a sideways swipe across the pills, presses no pill and keeps a tap a tap', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'nav-controls', { width: 390 })
    const telemetry = stage.getByTestId('nav-controls-telemetry')
    const section = stage.getByTestId('pill-bar-section')
    const pills = section.getByRole('navigation', { name: 'Workflow steps', exact: true })
    const inbox = pills.getByRole('button', { name: /^Inbox/ })
    const tasks = pills.getByRole('button', { name: /^Tasks/ })
    const done = pills.getByRole('button', { name: 'Done', exact: true })
    await section.scrollIntoViewIfNeeded()
    const barBefore = await requireBox(pills)

    // A tap is a press.
    await tasks.tap()
    await expect(tasks).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('pill:tasks pillReselect:0')

    await test.step('a sideways swipe across the pills turns the page and presses no pill', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      // Leftwards from the open pill: the next step opens, and the pill the finger started on is not pressed after it.
      await touchSwipe(page, tasks, -160)
      await expect(done).toHaveAttribute('aria-current', 'page')
      await waitFrames(page, 6)
      await expect(telemetry).toContainText('pill:done pillReselect:0')
      await expect(section.getByTestId('pill-bar-active')).toHaveText('Done')
      // The bar stays where it is: only the page moves.
      expect(await requireBox(pills)).toMatchObject({ x: barBefore.x, y: barBefore.y })

      // Rightwards from a pill that is not open: back one step, never to the pill under the finger.
      await touchSwipe(page, inbox, 160)
      await expect(tasks).toHaveAttribute('aria-current', 'page')
      await waitFrames(page, 6)
      await expect(telemetry).toContainText('pill:tasks pillReselect:0')
      await touchSwipe(page, tasks, 160)
      await expect(inbox).toHaveAttribute('aria-current', 'page')

      // Rightwards from the first step: nothing before it, the page gives a little and comes back, and nothing is pressed.
      await touchSwipe(page, inbox, 160)
      await waitFrames(page, 6)
      await expect(inbox).toHaveAttribute('aria-current', 'page')
      await expect(telemetry).toContainText('pill:inbox pillReselect:0')
      const inboxPage = section.getByTestId('pill-bar-page')
      await touchSwipe(page, inboxPage, -120, {
        secondFinger: true,
        onBeforeRelease: async () => { await expect(inboxPage).not.toHaveCSS('transform', 'none') },
      })
      await expect(inboxPage).toHaveCSS('transform', 'none')
      await expect(inbox).toHaveAttribute('aria-current', 'page')
    })
    assertNoErrors()
  })
})

test('BottomTabs draw the line at their top edge as at rest with motion on, land it under the new place and hide it under the pill mark', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'nav-controls', { motion: 'off', theme: 'neotokyo' })
  const section = stage.getByTestId('bottom-tabs-section')
  const nav = section.getByRole('navigation', { name: 'Primary destinations', exact: true })
  const home = nav.getByRole('button', { name: 'Home', exact: true })
  const tasks = nav.getByRole('button', { name: 'Tasks', exact: true })
  const still = await readTabLine(home)
  expect(still.shown).toBe(true)
  expect(still.top).toBe('0px')

  // The same line (edge, thickness, colour, glow) with motion on, then it goes from Home to Tasks.
  await setBenchState(page, { motion: 'premium' })
  const mark = (tab: Locator) => tab.locator('[data-slot="highlight"]')
  await expect(mark(home)).toHaveCount(1)
  expect(await readTabLine(home)).toEqual(still)
  const from = await mark(home).evaluate((node) => node.getBoundingClientRect().left)
  await tasks.click()
  await expect(mark(tasks)).toHaveCount(1)
  const to = await tasks.evaluate((node) => node.getBoundingClientRect().left + parseFloat(getComputedStyle(node.querySelector('[data-slot="highlight"]')!).left))
  expect(to).toBeGreaterThan(from + 20)
  await expect.poll(async () => Math.abs((await mark(tasks).evaluate((node) => node.getBoundingClientRect().left)) - to)).toBeLessThan(0.01)

  // The pill mark hides the line, the sliding one too.
  await section.getByRole('button', { name: 'Toggle pill mark', exact: true }).click()
  await expect(nav).toHaveAttribute('data-tabs-mark', 'pill')
  expect((await readTabLine(tasks)).shown).toBe(false)
  assertNoErrors()
})

test('NavPages settles a cancelled edge swipe and clears it immediately with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'nav-controls', { motion: 'premium' })
  const pages = stage.locator('[data-slot="nav-pages"]')
  await pages.getByRole('button', { name: 'Open Detail', exact: true }).click()
  const surface = pages.locator('[data-slot="nav-pages-surface"]')
  const cancel = () => pages.evaluate(node => {
    const panel = node.querySelector<HTMLElement>('[data-slot="nav-pages-surface"]')!
    const left = node.getBoundingClientRect().left
    const send = (type: string, x: number) => node.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: left + x,
    }))
    send('pointerdown', 2)
    send('pointermove', 26)
    const shift = panel.getBoundingClientRect().left - left
    send('pointercancel', 26)
    return { shift, state: panel.getAttribute('data-swiping'), transition: getComputedStyle(panel).transitionProperty }
  })
  expect(await cancel()).toMatchObject({ shift: 24, state: 'settle', transition: 'transform' })
  // The settle ends first: a transition still running when reduced motion turns on runs to its end (in WebKit, as CSS
  // Transitions has it) and would still be moving the surface under the next swipe.
  await expect.poll(() => surface.evaluate((node) => getComputedStyle(node).transform)).toBe('none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // Let WebKit deliver the media query change before starting the next gesture.
  await waitFrames(page, 2)
  await expect(surface).not.toHaveAttribute('data-swiping')
  expect(await cancel()).toMatchObject({ shift: 24, state: null })
  await expect(pages.locator('[data-slot="nav-pages-title"]')).toHaveText('Detail')
  assertNoErrors()
})

test('Navigation controls behavior, keyboard nav, NavPages origin FLIP, resizing, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'nav-controls')
  const telemetry = stage.getByTestId('nav-controls-telemetry')

  const navListSection = stage.getByTestId('nav-list-section')
  const navList = navListSection.getByRole('navigation', { name: 'Workspace navigation', exact: true })
  const navInbox = navList.getByRole('button', { name: /^Inbox/ })
  const navProjects = navList.getByRole('button', { name: /^Projects/ })
  const navProjectsExpand = navList.locator('[data-slot="nav-item-expand"]')
  const navNorth = navList.getByRole('button', { name: /^North studio/ })
  const navActivity = navList.getByRole('button', { name: /^Activity/ })
  const navArchive = navList.getByRole('button', { name: 'Archive', exact: true })

  const placeSection = stage.getByTestId('place-navigation-section')
  const placeSwitcher = placeSection.getByRole('group', { name: 'Workspace switcher', exact: true })
  const switcherTrigger = placeSwitcher.locator('[data-slot="toolbar-menu"]')
  const stripToggle = placeSection.getByRole('button', { name: /^(Show|Hide) strip$/ })
  const navDock = placeSection.getByRole('navigation', { name: 'Workspace dock', exact: true })
  const dockReview = navDock.getByRole('button', { name: 'Review', exact: true })
  const dockDrafts = navDock.getByRole('button', { name: 'Drafts', exact: true })
  const dockLibrary = navDock.getByRole('button', { name: 'Library', exact: true })
  const dockArchive = navDock.getByRole('button', { name: 'Archive', exact: true })

  const trailSection = stage.getByTestId('trail-section')
  const historyGroup = trailSection.getByRole('group', { name: 'Visit history', exact: true })
  const backBtn = historyGroup.getByRole('button', { name: 'Back', exact: true })
  const forwardBtn = historyGroup.getByRole('button', { name: 'Forward', exact: true })
  const historyMenuBtn = historyGroup.getByRole('button', { name: 'Visit history', exact: true })
  const breadcrumbsNav = trailSection.getByRole('navigation', { name: 'Folder path', exact: true })

  const bottomTabsSection = stage.getByTestId('bottom-tabs-section')
  const bottomNav = bottomTabsSection.getByRole('navigation', { name: 'Primary destinations', exact: true })
  const btHome = bottomNav.getByRole('button', { name: 'Home', exact: true })
  const btTasks = bottomNav.getByRole('button', { name: 'Tasks', exact: true })
  const btSettings = bottomNav.getByRole('button', { name: 'Settings', exact: true })
  const btAction = bottomNav.getByRole('button', { name: 'Quick add', exact: true })

  const navPagesSection = stage.getByTestId('nav-pages-section')
  const navPagesRoot = navPagesSection.locator('[data-slot="nav-pages"]')
  const navSurface = navPagesRoot.locator('[data-slot="nav-pages-surface"]')
  const navTitle = navPagesRoot.locator('[data-slot="nav-pages-title"]')
  const navBack = navPagesRoot.locator('[data-slot="nav-pages-back"]')
  const navTrail = navPagesRoot.locator('[data-slot="nav-pages-trail"]')
  const growTrigger = navPagesSection.getByRole('button', { name: 'Open growing page', exact: true })

  const pillBarSection = stage.getByTestId('pill-bar-section')
  const pillNav = pillBarSection.getByRole('navigation', { name: 'Workflow steps', exact: true })
  const pillInbox = pillNav.getByRole('button', { name: /^Inbox/ })
  const pillTasks = pillNav.getByRole('button', { name: /^Tasks/ })
  const pillDone = pillNav.getByRole('button', { name: 'Done', exact: true })
  const pillAction = pillNav.getByRole('button', { name: 'More steps', exact: true })

  const sheetPileSection = stage.getByTestId('sheet-pile-section')
  const sheetPile = sheetPileSection.locator('[data-slot="sheet-pile"]')
  const sheetPage = sheetPile.locator('[data-slot="sheet-pile-page"]')
  const sheetHeadsNav = sheetPile.getByRole('navigation', { name: 'Flow sheets', exact: true })

  await test.step('NavList & NavItem handle aria-current="page", icons, counts, badges, expandable children, disabled guard and keyboard nav', async () => {
    await expect(navList).toHaveAttribute('data-slot', 'nav-list')
    await expect(navList.getByRole('list')).toBeVisible()

    // Initial active item carries `aria-current="page"`, icon slot and unread count.
    await expect(navInbox).toHaveAttribute('aria-current', 'page')
    await expect(navInbox.locator('[data-slot="nav-item-icon"] svg')).toBeVisible()
    await expect(navInbox.locator('[data-slot="count"]')).toContainText('4')
    await expect(navActivity.locator('[data-slot="badge"]')).toHaveText('New')
    await expect(navProjectsExpand).toHaveAttribute('aria-expanded', 'false')
    await expect(navNorth).toHaveCount(0)

    // Clicking another row transfers `aria-current="page"` cleanly.
    await navActivity.click()
    await expect(navActivity).toHaveAttribute('aria-current', 'page')
    await expect(navInbox).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('nav:activity')

    // Disabled item rejects forced clicks and stays non-current.
    await expect(navArchive).toBeDisabled()
    await navArchive.click({ force: true })
    await expect(navActivity).toHaveAttribute('aria-current', 'page')
    await expect(navArchive).not.toHaveAttribute('aria-current', 'page')

    // Keyboard navigation: focus + Enter/Space activates rows and toggles expandable child.
    await navInbox.focus()
    await expect(navInbox).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(navInbox).toHaveAttribute('aria-current', 'page')

    await page.keyboard.press('Tab')
    await expect(navProjects).toBeFocused()
    await page.keyboard.press('Space')
    await expect(navProjects).toHaveAttribute('aria-current', 'page')

    await page.keyboard.press('Tab')
    await expect(navProjectsExpand).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(navProjectsExpand).toHaveAttribute('aria-expanded', 'true')
    await expect(navNorth).toBeVisible()
    await expect(navNorth.locator('[data-slot="badge"]')).toHaveText('Beta')

    await page.keyboard.press('Tab')
    await expect(navNorth).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(navNorth).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('nav:north navExp:true')

    // Tabbing past Activity skips disabled Archive cleanly.
    await navActivity.focus()
    await page.keyboard.press('Tab')
    await expect(navArchive).not.toBeFocused()
  })

  await test.step('NavDock, PlaceSwitcher and NavStrip stay synchronized with roving keyboard nav, Escape focus restore and narrow strip scrolling', async () => {
    // NavDock starts with Review active (`tabIndex="0"`) and Archive `aria-disabled="true"`.
    await expect(navDock).toHaveAttribute('data-slot', 'nav-dock')
    await expect(dockReview).toHaveAttribute('aria-current', 'page')
    await expect(dockReview).toHaveAttribute('tabindex', '0')
    await expect(dockDrafts).toHaveAttribute('tabindex', '-1')
    await expect(dockArchive).toHaveAttribute('aria-disabled', 'true')

    // Clicking disabled Archive leaves Review selected.
    await dockArchive.click({ force: true })
    await expect(dockReview).toHaveAttribute('aria-current', 'page')

    // A place that is not the current one answers a held press with a deeper fill than the pointer's (R5).
    const dockFill = () => dockDrafts.evaluate((el) => getComputedStyle(el).backgroundColor)
    const dockDraftsBox = (await dockDrafts.boundingBox())!
    await page.mouse.move(dockDraftsBox.x + dockDraftsBox.width / 2, dockDraftsBox.y + dockDraftsBox.height / 2)
    await waitFrames(page, 2)
    const dockHover = await dockFill()
    await page.mouse.down()
    await expect.poll(dockFill).not.toBe(dockHover)
    // Released away from the place: nothing is chosen.
    await page.mouse.move(0, 0)
    await page.mouse.up()
    await expect(dockReview).toHaveAttribute('aria-current', 'page')

    // Clicking Drafts updates active state and syncs PlaceSwitcher; reselecting fires `onReselect`.
    await dockDrafts.click()
    await expect(dockDrafts).toHaveAttribute('aria-current', 'page')
    await expect(dockReview).not.toHaveAttribute('aria-current', 'page')
    await expect(switcherTrigger).toHaveAttribute('aria-label', 'Drafts')
    await expect(telemetry).toContainText('place:drafts placeReselect:0')

    await dockDrafts.click()
    await expect(telemetry).toContainText('place:drafts placeReselect:1')

    // Roving keyboard nav on NavDock: ArrowRight, Enter, Home, End (disabled reachable but ignored), blur restores tabIndex to active page.
    await dockDrafts.focus()
    await page.keyboard.press('ArrowRight')
    await expect(dockLibrary).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dockLibrary).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('place:library')

    await page.keyboard.press('Home')
    await expect(dockReview).toBeFocused()
    await page.keyboard.press('End')
    await expect(dockArchive).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dockLibrary).toHaveAttribute('aria-current', 'page')

    await switcherTrigger.focus()
    await expect(dockLibrary).toHaveAttribute('tabindex', '0')
    await expect(dockArchive).toHaveAttribute('tabindex', '-1')

    // The trigger is filled at rest, and a step deeper under the pointer.
    const switcherFill = () => switcherTrigger.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.mouse.move(0, 0)
    const switcherRest = await switcherFill()
    await switcherTrigger.hover()
    const alpha = (color: string) => Number(/[\d.]+(?=\)$)/.exec(color)![0])
    expect(alpha(await switcherFill()) - alpha(switcherRest)).toBeCloseTo(0.03, 2)

    // PlaceSwitcher opens dropdown menu, closes on Escape restoring focus, and switches place cleanly.
    await switcherTrigger.click()
    const switcherMenu = page.getByRole('menu')
    await expect(switcherMenu).toBeVisible()
    await expect(switcherMenu.getByRole('menuitem', { name: 'Library', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(switcherMenu.getByRole('menuitem', { name: 'Archive', exact: true })).toHaveAttribute('data-disabled', '')
    await expect(switcherMenu.getByRole('menuitem', { name: /^Review/ })).toContainText('2')

    await page.keyboard.press('Escape')
    await expect(switcherMenu).toBeHidden()
    await expect(switcherTrigger).toBeFocused()

    await switcherTrigger.click()
    await expect(switcherMenu).toBeVisible()
    await switcherMenu.getByRole('menuitem', { name: /^Review/ }).click()
    await expect(switcherMenu).toBeHidden()
    await expect(switcherTrigger).toHaveAttribute('aria-label', 'Review')
    await expect(dockReview).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('place:review')

    // NavStrip: mount horizontal strip with descriptions & counts, test selection, keyboard roving, narrow resize & RTL.
    await stripToggle.click()
    const navStrip = placeSection.getByRole('navigation', { name: 'Section strip', exact: true })
    await expect(navStrip).toHaveAttribute('data-slot', 'nav-strip')
    const stripReview = navStrip.getByRole('button', { name: /^Review/ })
    const stripDrafts = navStrip.getByRole('button', { name: /^Drafts/ })
    const stripLibrary = navStrip.getByRole('button', { name: /^Library/ })

    await expect(stripReview).toHaveAttribute('aria-current', 'page')
    await expect(stripReview).toContainText('Needs approval')
    await expect(stripReview.locator('[data-slot="count"]')).toContainText('2')

    await stripDrafts.click()
    await expect(stripDrafts).toHaveAttribute('aria-current', 'page')
    await expect(dockDrafts).toHaveAttribute('aria-current', 'page')

    await stripDrafts.focus()
    await page.keyboard.press('ArrowRight')
    await expect(stripLibrary).toBeFocused()
    await page.keyboard.press('Space')
    await expect(stripLibrary).toHaveAttribute('aria-current', 'page')
    await expect(dockLibrary).toHaveAttribute('aria-current', 'page')

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectZeroNavStripOverflow(stage)
      if (width <= 360) {
        const scrollable = await navStrip.evaluate((el) => el.scrollWidth > el.clientWidth)
        expect(scrollable, `NavStrip should scroll horizontally at ${width}px`).toBe(true)
      }
    }
    // Audit at realistic narrow width (360px): a 240px stage squeezes a 5-slot BottomTabs below its 48px center action.
    await setStageWidth(page, 360)
    await expectCleanAudit(page)

    // In RTL, ArrowLeft moves forward along NavStrip without overflowing.
    await setBenchState(page, { dir: 'rtl' })
    await setStageWidth(page, null)
    await stripReview.click()
    await expect(stripReview).toHaveAttribute('aria-current', 'page')
    await stripReview.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(stripDrafts).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(stripDrafts).toHaveAttribute('aria-current', 'page')

    await setBenchState(page, { dir: 'ltr' })
    await stripToggle.click()
    await expect(navStrip).toHaveCount(0)
  })

  await test.step('Breadcrumbs & HistoryButtons keep trail navigation, overflow truncation, focus recovery and Back/Forward stack synced', async () => {
    await expect(breadcrumbsNav).toHaveAttribute('data-slot', 'breadcrumbs')
    await expect(historyGroup).toHaveAttribute('data-slot', 'history-buttons')

    const currentCrumb = breadcrumbsNav.locator('[aria-current="page"]')
    await expect(currentCrumb).toHaveText('Print')
    await expect(breadcrumbsNav.getByRole('button', { name: 'Parent folders', exact: true })).toBeVisible()
    await expect(backBtn).toBeEnabled()
    await expect(forwardBtn).toBeDisabled()
    await expect(forwardBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(telemetry).toContainText('trail:Print hist:5/5')

    // Clicking a visible ancestor updates the trail, appends history, and moves focus onto the new current page crumb.
    await breadcrumbsNav.getByRole('button', { name: 'Artwork', exact: true }).click()
    await expect(currentCrumb).toHaveText('Artwork')
    await expect(currentCrumb).toBeFocused()
    await expect(telemetry).toContainText('trail:Artwork hist:6/6')
    await expect(forwardBtn).toBeDisabled()

    // Picking a collapsed ancestor from the overflow menu shrinks the trail cleanly.
    const moreParentsBtn = breadcrumbsNav.getByRole('button', { name: 'Parent folders', exact: true })
    await moreParentsBtn.click()
    const parentsMenu = page.getByRole('menu')
    await expect(parentsMenu).toBeVisible()
    await parentsMenu.getByRole('menuitem', { name: 'Projects', exact: true }).click()
    await expect(parentsMenu).toBeHidden()
    await expect(currentCrumb).toHaveText('Projects')
    await expect(moreParentsBtn).toHaveCount(0)
    await expect(telemetry).toContainText('trail:Projects hist:7/7')

    // Back moves to Artwork and enables Forward; Forward returns to Projects and disables Forward again.
    await backBtn.click()
    await expect(currentCrumb).toHaveText('Artwork')
    await expect(telemetry).toContainText('trail:Artwork hist:6/7')
    await expect(backBtn).toBeEnabled()
    await expect(forwardBtn).toBeEnabled()

    await forwardBtn.click()
    await expect(currentCrumb).toHaveText('Projects')
    await expect(telemetry).toContainText('trail:Projects hist:7/7')
    await expect(forwardBtn).toBeDisabled()

    // Jumping to the first entry via HistoryButtons menu disables Back and enables Forward.
    await historyMenuBtn.click()
    const historyMenu = page.getByRole('menu')
    await expect(historyMenu).toBeVisible()
    await expect(historyMenu.locator('[aria-current="page"]')).toContainText('Projects')
    await historyMenu.getByRole('menuitem', { name: 'Files', exact: true }).first().click()
    await expect(historyMenu).toBeHidden()
    await expect(currentCrumb).toHaveText('Files')
    await expect(telemetry).toContainText('trail:Files hist:1/7')
    await expect(backBtn).toBeDisabled()
    await expect(backBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(forwardBtn).toBeEnabled()

    // Jump back to Print (5 / 7) so collapsed breadcrumbs are exercised during narrow truncation checks.
    await historyMenuBtn.click()
    await expect(historyMenu).toBeVisible()
    await historyMenu.getByRole('menuitem', { name: 'Print', exact: true }).first().click()
    await expect(currentCrumb).toHaveText('Print')
    await expect(backBtn).toBeEnabled()
    await expect(forwardBtn).toBeEnabled()
    await expect(telemetry).toContainText('trail:Print hist:5/7')

    // Narrow truncation keeps Breadcrumbs inside [360, 240] with zero horizontal overflow.
    for (const width of [360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(breadcrumbsNav.getByRole('button', { name: 'Parent folders', exact: true })).toBeVisible()
    }
    await setStageWidth(page, null)
  })

  await test.step('BottomTabs & BottomTab switch places, support center action, pill mark and roving keyboard nav', async () => {
    await expect(bottomNav).toHaveAttribute('data-slot', 'bottom-tabs')
    await expect(bottomNav).toHaveAttribute('data-has-action', '')
    await expect(btHome).toHaveAttribute('aria-current', 'page')

    await btTasks.click()
    await expect(btTasks).toHaveAttribute('aria-current', 'page')
    await expect(btHome).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('bottom:tasks')

    await btTasks.focus()
    await page.keyboard.press('ArrowRight')
    await expect(btSettings).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(btSettings).toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('bottom:settings')

    // Center action fires handler and toggles `aria-expanded`.
    await expect(btAction).toHaveAttribute('aria-expanded', 'false')
    await btAction.click()
    await expect(btAction).toHaveAttribute('aria-expanded', 'true')
    await expect(telemetry).toContainText('bottomAct:1 bottomOpen:true')
    await btAction.click()
    await expect(btAction).toHaveAttribute('aria-expanded', 'false')
    await expect(telemetry).toContainText('bottomAct:2 bottomOpen:false')

    // Pill active-mark variant renders cleanly under auditPage.
    await bottomTabsSection.getByRole('button', { name: 'Toggle pill mark', exact: true }).click()
    await expect(bottomNav).toHaveAttribute('data-tabs-mark', 'pill')
    await expectCleanAudit(page)
  })

  await test.step('NavPages origin FLIP sets data-expand-origin under premium motion and Back/trail/Alt+ArrowLeft pop cleanly', async () => {
    await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
    await expect(navTitle).toHaveText('Home')
    await expect(navBack).toHaveCount(0)
    await expect(navTrail).toHaveCount(0)
    expect(await navSurface.getAttribute('data-expand-origin')).toBeNull()

    // Parity with `test/interaction.test.tsx`: pushing Home -> Detail with `origin={triggerEl}` + `animated`
    // under `reducedMotion: 'no-preference'` and `motion: 'premium'` marks `nav-pages-surface` with `data-expand-origin`.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    try {
      await growTrigger.click()
      await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
      await expect(navTitle).toHaveText('Detail')
      await expect(navTitle).toBeFocused()
      await expect(navSurface).toHaveAttribute('data-expand-origin', '')
      await expect(navBack).toBeVisible()
      await expect(navBack).toHaveAttribute('aria-label', 'Back to Home')
      await expect(telemetry).toContainText('pages:root>detail')

      await navBack.click()
      await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
      await expect(navTitle).toHaveText('Home')
      await expect(navTitle).toBeFocused()
      expect(await navSurface.getAttribute('data-expand-origin')).toBeNull()
      await expect(navPagesSection.getByRole('button', { name: 'Open Detail', exact: true })).toBeVisible()
      await expect(telemetry).toContainText('pages:root ')
    } finally {
      await setBenchState(page, { motion: 'off' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }

    // Multi-level drill-down, Alt+ArrowLeft keyboard back, and trail jump back to Home.
    await navPagesSection.getByRole('button', { name: 'Open Detail', exact: true }).click()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
    await navPagesSection.getByRole('button', { name: 'Open Specs', exact: true }).click()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '3')
    await expect(navTitle).toHaveText('Specs')
    await expect(navTrail.getByRole('button', { name: 'Home', exact: true })).toBeVisible()
    await expect(navTrail.getByRole('button', { name: 'Detail', exact: true })).toBeVisible()

    await page.keyboard.press('Alt+ArrowLeft')
    await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
    await expect(navTitle).toHaveText('Detail')
    await expect(navTitle).toBeFocused()

    await navTrail.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
    await expect(navTitle).toHaveText('Home')
    await expect(navTitle).toBeFocused()
  })

  await test.step('PillBar switches pills, toggles trailing action and hides icons under 280px; SheetPile switches, focuses, closes and styles all three tones', async () => {
    // PillBar switching, reselect, trailing action and narrow container query.
    await expect(pillNav).toHaveAttribute('data-slot', 'pill-bar')
    await expect(pillNav).toHaveAttribute('data-in-shell', 'true')
    await expect(pillInbox).toHaveAttribute('aria-current', 'page')
    await expect(pillInbox.locator('[data-slot="count"]')).toContainText('4')

    await pillTasks.click()
    await expect(pillTasks).toHaveAttribute('aria-current', 'page')
    await expect(pillInbox).not.toHaveAttribute('aria-current', 'page')
    await expect(pillBarSection.getByTestId('pill-bar-active')).toHaveText('Tasks')
    await expect(telemetry).toContainText('pill:tasks pillReselect:0')

    await pillTasks.click()
    await expect(telemetry).toContainText('pill:tasks pillReselect:1')

    await pillAction.click()
    await expect(pillAction).toHaveAttribute('aria-current', 'page')
    await expect(pillTasks).not.toHaveAttribute('aria-current', 'page')
    await expect(pillBarSection.getByTestId('pill-bar-active')).toHaveText('More options')
    await expect(telemetry).toContainText('pill:more')

    await pillDone.click()
    await expect(pillDone).toHaveAttribute('aria-current', 'page')
    await expect(pillAction).not.toHaveAttribute('aria-current', 'page')
    await expect(telemetry).toContainText('pill:done')

    // Below 280px container width, PillBar hides pill icons so labels remain legible without overflow.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const iconDisplayAt240 = await pillInbox.locator('svg').evaluate((el) => getComputedStyle(el).display)
    expect(iconDisplayAt240).toBe('none')
    await setStageWidth(page, null)
    const iconDisplayWide = await pillInbox.locator('svg').evaluate((el) => getComputedStyle(el).display)
    expect(iconDisplayWide).not.toBe('none')

    // SheetPile: initial active region, keyboard Enter/Space switching with focus transfer, close & all 3 SheetPileTones.
    await expect(sheetPile.getByRole('region', { name: 'Capture', exact: true })).toBeVisible()
    const todayHead = sheetHeadsNav.getByRole('button', { name: /^Today/ })
    const waitingHead = sheetHeadsNav.getByRole('button', { name: /^Waiting/ })
    await expect(todayHead).toHaveAttribute('data-tone', 'soft')
    await expect(waitingHead).toHaveAttribute('data-tone', 'accent')
    await expect(waitingHead).toHaveAttribute('data-last', '')

    await todayHead.focus()
    await expect(todayHead).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(sheetPile.getByRole('region', { name: 'Today', exact: true })).toBeVisible()
    await expect(sheetPage).toBeFocused()
    await expect(telemetry).toContainText('sheet:today')

    const captureHead = sheetHeadsNav.getByRole('button', { name: /^Capture/ })
    await expect(captureHead).toHaveAttribute('data-tone', 'paper')

    await waitingHead.focus()
    await page.keyboard.press('Space')
    await expect(sheetPile.getByRole('region', { name: 'Waiting', exact: true })).toBeVisible()
    await expect(sheetPage).toBeFocused()
    await expect(telemetry).toContainText('sheet:waiting')

    // Closing the active sheet parks all three heads at the foot with distinct background fills per tone.
    await sheetPage.getByRole('button', { name: 'Close sheet', exact: true }).click()
    await expect(telemetry).toContainText('sheet:closed')
    expect(await sheetPage.getAttribute('role')).toBeNull()
    await expect(sheetPage).toContainText('All sheets parked')

    const allHeads = sheetHeadsNav.locator('[data-slot="sheet-pile-head"]')
    await expect(allHeads).toHaveCount(3)
    const paperHead = sheetHeadsNav.locator('[data-slot="sheet-pile-head"][data-tone="paper"]')
    const softHead = sheetHeadsNav.locator('[data-slot="sheet-pile-head"][data-tone="soft"]')
    const accentHead = sheetHeadsNav.locator('[data-slot="sheet-pile-head"][data-tone="accent"]')
    await expect(paperHead).toBeVisible()
    await expect(softHead).toBeVisible()
    await expect(accentHead).toHaveAttribute('data-last', '')

    const [paperBg, softBg, accentBg] = await Promise.all([
      paperHead.evaluate((el) => getComputedStyle(el).backgroundColor),
      softHead.evaluate((el) => getComputedStyle(el).backgroundColor),
      accentHead.evaluate((el) => getComputedStyle(el).backgroundColor),
    ])
    expect(paperBg).not.toBe(softBg)
    expect(softBg).not.toBe(accentBg)
    expect(paperBg).not.toBe(accentBg)

    // A press on a head is seen on each tone while it is held, with motion off too.
    for (const head of [paperHead, softHead, accentHead]) {
      await head.scrollIntoViewIfNeeded()
      const at = (await head.boundingBox())!
      const wash = () => head.evaluate((el) => getComputedStyle(el).backgroundImage)
      await page.mouse.move(at.x + 24, at.y + 16)
      expect(await wash()).toBe('none')
      await page.mouse.down()
      expect(await wash()).toContain('linear-gradient')
      await page.mouse.move(0, 0)
      await page.mouse.up()
    }

    // Re-open Today so responsive sweep verifies an active open sheet.
    await softHead.click()
    await expect(sheetPile.getByRole('region', { name: 'Today', exact: true })).toBeVisible()
  })

  await test.step('RTL direction mirrors NavDock & NavPages back navigation, and expectResponsiveSweep preserves state across [720, 360, 240]', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)

    // NavDock reverses visual order in RTL and moves forward with ArrowLeft.
    const rtlReviewBox = await requireBox(dockReview)
    const rtlLibraryBox = await requireBox(dockLibrary)
    expect(rtlReviewBox.x).toBeGreaterThan(rtlLibraryBox.x)
    await dockDrafts.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(dockLibrary).toBeFocused()

    // NavPages mirrors back icon via `[dir="rtl"]` and pops with Alt+ArrowRight in RTL.
    await navPagesSection.getByRole('button', { name: 'Open Detail', exact: true }).click()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
    const backIconScale = await navBack.locator('[data-icon]').evaluate((el) => getComputedStyle(el).scale)
    expect(backIconScale, 'NavPages back icon should mirror under RTL').toMatch(/^-1(\s+1)?$/)
    await page.keyboard.press('Alt+ArrowRight')
    await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
    await expect(navTitle).toHaveText('Home')

    await setBenchState(page, { dir: 'ltr' })
    await waitFrames(page, 2)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(navNorth).toHaveAttribute('aria-current', 'page')
        await expect(dockDrafts).toHaveAttribute('aria-current', 'page')
        await expect(breadcrumbsNav.locator('[aria-current="page"]')).toHaveText('Print')
        await expect(btSettings).toHaveAttribute('aria-current', 'page')
        await expect(pillDone).toHaveAttribute('aria-current', 'page')
        await expect(sheetPile.getByRole('region', { name: 'Today', exact: true })).toBeVisible()
      },
    })
  })

  assertNoErrors()
})

test.describe('A grouped list under a floating PillBar on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the list fades out before the bar while it has more to show, and a scroll at rest near a group settles on its start', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'nav-controls')
    const section = stage.getByTestId('floating-list-section')
    const list = section.locator('[data-slot="app-shell-content"]')
    await section.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)

    const shade = () => list.evaluate((el) => getComputedStyle(el).getPropertyValue('--shade-bottom').trim())
    const scrollTop = () => list.evaluate((el) => el.scrollTop)
    // Where each group starts, as a scroll position of the list.
    const starts = await list.evaluate((el) => {
      const top = el.getBoundingClientRect().top
      return [...el.querySelectorAll<HTMLElement>('[data-slot="item-group"]')].map((group) => Math.round(group.getBoundingClientRect().top - top + el.scrollTop))
    })
    expect(starts.length).toBe(4)
    const second = starts[1]!
    const scrollTo = async (top: number) => {
      await list.evaluate((el, value) => {
        el.scrollTop = value
      }, top)
      await waitFrames(page, 12)
    }

    await test.step('with motion reduced the list is cut, as every fading box of the toolkit is', async () => {
      await expect(list).toHaveAttribute('data-foot-fade', '')
      await expect(list).toHaveCSS('mask-image', 'none')
    })

    await test.step('a rest within half a row of a group start jumps onto it, from above and from below; far from one it stays', async () => {
      await scrollTo(second - 15)
      await expect.poll(scrollTop).toBe(second)
      await scrollTo(second + 18)
      await expect.poll(scrollTop).toBe(second)
      // The heading of the group holds the top of the list, whole.
      const gap = await list.evaluate((el) => el.querySelectorAll('[data-slot="item-group-heading"]')[1]!.getBoundingClientRect().top - el.getBoundingClientRect().top)
      expect(Math.abs(gap)).toBeLessThanOrEqual(1)
      await scrollTo(second + 80)
      await waitFrames(page, 12)
      expect(await scrollTop()).toBe(second + 80)
      // At the top nothing pulls the list down, even when a group would start within reach.
      await list.evaluate((el) => {
        el.style.paddingTop = '16px'
      })
      await scrollTo(0)
      await waitFrames(page, 12)
      expect(await scrollTop()).toBe(0)
      await list.evaluate((el) => {
        el.style.paddingTop = ''
      })
    })

    await test.step('a finger that drags the list and lets go near a group start is settled too', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      await scrollTo(second + 70)
      const box = await requireBox(list)
      const x = box.x + box.width / 2
      const y = box.y + 80
      const cdp = await page.context().newCDPSession(page)
      try {
        // Drag down slowly by 70px, of which the browser keeps the first 15px to tell a tap from a scroll: no fling,
        // and the list rests about 15px past the start of the group.
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
        for (let i = 1; i <= 14; i += 1) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 5, id: 1 }] })
          await waitFrames(page, 2)
        }
        await waitFrames(page, 20)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } finally {
        await cdp.detach()
      }
      await expect.poll(scrollTop).toBe(second)
    })

    await test.step('with motion on the list glides onto the group, and fades before the bar until its last row', async () => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await scrollTo(0)
      await expect(list).not.toHaveCSS('mask-image', 'none')
      expect(await shade()).toBe('28px')
      await list.evaluate((el, value) => {
        el.scrollTop = value
      }, second - 20)
      await expect.poll(scrollTop).toBe(second)
      await scrollTo(100_000)
      expect(await shade()).toBe('0px')
      // A shell whose content does not scroll has nothing under its bar: no fade.
      const still = stage.getByTestId('pill-bar-section').locator('[data-slot="app-shell-content"]')
      await expect(still).toHaveAttribute('data-foot-fade', '')
      expect(await still.evaluate((el) => getComputedStyle(el).getPropertyValue('--shade-bottom').trim())).toBe('0px')
      await page.emulateMedia({ reducedMotion: 'reduce' })
    })
    assertNoErrors()
  })

  test('an engine without scrollend settles the list once the scroll has been still', async ({ page }) => {
    await page.addInitScript(() => {
      for (const owner of [window, Window.prototype, HTMLElement.prototype, Document.prototype]) delete (owner as { onscrollend?: unknown }).onscrollend
    })
    const { stage, assertNoErrors } = await openBench(page, 'nav-controls')
    expect(await page.evaluate(() => 'onscrollend' in window)).toBe(false)
    const list = stage.getByTestId('floating-list-section').locator('[data-slot="app-shell-content"]')
    const second = await list.evaluate((el) => Math.round(el.querySelectorAll('[data-slot="item-group"]')[1]!.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop))
    await list.evaluate((el, value) => {
      el.scrollTop = value
    }, second - 15)
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(second)
    assertNoErrors()
  })
})

test.describe('Navigation controls on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch taps on NavList, BottomTabs, PlaceSwitcher, PillBar, NavPages and SheetPile pass 44px touch targets, zero overflow and mobile audit in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'nav-controls')
    const telemetry = stage.getByTestId('nav-controls-telemetry')

    const navList = stage.getByTestId('nav-list-section').getByRole('navigation', { name: 'Workspace navigation', exact: true })
    const placeSection = stage.getByTestId('place-navigation-section')
    const switcherTrigger = placeSection.getByRole('group', { name: 'Workspace switcher', exact: true }).locator('[data-slot="toolbar-menu"]')
    const navDock = placeSection.getByRole('navigation', { name: 'Workspace dock', exact: true })
    const bottomNav = stage.getByTestId('bottom-tabs-section').getByRole('navigation', { name: 'Primary destinations', exact: true })
    const navPagesSection = stage.getByTestId('nav-pages-section')
    const navPagesRoot = navPagesSection.locator('[data-slot="nav-pages"]')
    const pillNav = stage.getByTestId('pill-bar-section').getByRole('navigation', { name: 'Workflow steps', exact: true })
    const sheetPile = stage.getByTestId('sheet-pile-section').locator('[data-slot="sheet-pile"]')

    // Tap NavList row and expand Projects child.
    await navList.getByRole('button', { name: /^Activity/ }).tap()
    await expect(navList.getByRole('button', { name: /^Activity/ })).toHaveAttribute('aria-current', 'page')
    await navList.locator('[data-slot="nav-item-expand"]').tap()
    const northRow = navList.getByRole('button', { name: /^North studio/ })
    await expect(northRow).toBeVisible()
    await northRow.tap()
    await expect(northRow).toHaveAttribute('aria-current', 'page')

    // Tap BottomTabs destination and center action.
    const mobileTasksTab = bottomNav.getByRole('button', { name: 'Tasks', exact: true })
    await mobileTasksTab.tap()
    await expect(mobileTasksTab).toHaveAttribute('aria-current', 'page')
    const mobileQuickAdd = bottomNav.getByRole('button', { name: 'Quick add', exact: true })
    await mobileQuickAdd.tap()
    await expect(mobileQuickAdd).toHaveAttribute('aria-expanded', 'true')
    await expect(telemetry).toContainText('bottom:tasks bottomAct:1 bottomOpen:true')

    // Tap PlaceSwitcher to open dropdown and pick Drafts.
    await switcherTrigger.tap()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await menu.getByRole('menuitem', { name: 'Drafts', exact: true }).tap()
    await expect(menu).toBeHidden()
    await expect(switcherTrigger).toHaveAttribute('aria-label', 'Drafts')
    await expect(navDock.getByRole('button', { name: 'Drafts', exact: true })).toHaveAttribute('aria-current', 'page')

    // Tap PillBar step and trailing action.
    const mobilePillTasks = pillNav.getByRole('button', { name: /^Tasks/ })
    await mobilePillTasks.tap()
    await expect(mobilePillTasks).toHaveAttribute('aria-current', 'page')
    const mobilePillMore = pillNav.getByRole('button', { name: 'More steps', exact: true })
    await mobilePillMore.tap()
    await expect(mobilePillMore).toHaveAttribute('aria-current', 'page')

    // Tap NavPages push and Back button.
    await navPagesSection.getByRole('button', { name: 'Open Detail', exact: true }).tap()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
    await expect(navPagesRoot.locator('[data-slot="nav-pages-title"]')).toHaveText('Detail')
    await navPagesRoot.locator('[data-slot="nav-pages-back"]').tap()
    await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
    await expect(navPagesRoot.locator('[data-slot="nav-pages-title"]')).toHaveText('Home')

    await test.step('a finger navigates back from the header and the scrollable page', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      // Both the header and the inner scroll container must hand an edge swipe to the stack.
      for (const slot of ['nav-pages-title', 'nav-pages-page']) {
        await navPagesSection.getByRole('button', { name: 'Open Detail', exact: true }).tap()
        await expect(navPagesRoot).toHaveAttribute('data-depth', '2')
        await touchSwipe(page, navPagesRoot.locator('[data-slot="' + slot + '"]'), 120, { inset: 4 })
        await expect(navPagesRoot).toHaveAttribute('data-depth', '1')
      }
    })

    // Tap SheetPile head to raise Today.
    await sheetPile.getByRole('navigation', { name: 'Flow sheets', exact: true }).getByRole('button', { name: /^Today/ }).tap()
    await expect(sheetPile.getByRole('region', { name: 'Today', exact: true })).toBeVisible()

    // Verify 44px touch targets, zero overflow, and clean mobile audit in light, dark and RTL.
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
