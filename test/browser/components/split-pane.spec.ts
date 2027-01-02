// Per-component Playwright E2E suite for `SplitPane`, `ContentSplit`, `MultiPane`, `CoverLayout` and `ReadingLayout`:
// SplitPane pointer drag, keyboard arrows/Shift/Home/End clamping, double-click reset, narrow collapse & RTL;
// ContentSplit desktop list/detail -> narrow single-pane state preservation; MultiPane 3 -> 2 -> 1 column
// adaptation + keyboard resize + narrow Sheet drawer; CoverLayout wide card vs narrow panel framing;
// ReadingLayout wide beside TOC/Infobox vs narrow folded Disclosure & stacked aside; desktop sweep & mobile touch.
import { expect, test } from 'playwright/test'
import {
  escapeLayer,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('SplitPane, ContentSplit, MultiPane, CoverLayout and ReadingLayout behavior, resizing and RTL', async ({ page, browserName }) => {
  const { stage, assertNoErrors } = await openBench(page, 'split-pane')
  const telemetry = stage.getByTestId('split-pane-telemetry')

  const splitSection = stage.getByTestId('split-pane-section')
  const splitPane = splitSection.locator('[data-slot="split-pane"]')
  const splitStart = splitPane.locator('[data-slot="split-pane-start"]')
  const splitEnd = splitPane.locator('[data-slot="split-pane-end"]')
  const splitDivider = splitPane.getByRole('separator', { name: 'Resize sessions', exact: true })

  const contentSection = stage.getByTestId('content-split-section')
  const contentSplit = contentSection.locator('[data-slot="content-split"]')
  const contentAside = contentSplit.locator('[data-slot="content-split-aside"]')
  const contentMain = contentSplit.locator('[data-slot="content-split-main"]')

  const multiSection = stage.getByTestId('multi-pane-section')
  const multiPane = multiSection.locator('[data-slot="multi-pane"]')

  const coverSection = stage.getByTestId('cover-layout-section')
  const coverLayout = coverSection.locator('[data-slot="cover-layout"]')
  const coverPanel = coverLayout.locator('[data-slot="cover-layout-panel"]')

  const readingSection = stage.getByTestId('reading-layout-section')
  const readingLayout = readingSection.locator('[data-slot="reading-layout"]')

  await test.step('SplitPane pointer drag, keyboard Arrow/Shift/Home/End clamping, double-click reset and narrow collapse work', async () => {
    await expect(splitPane).toHaveAttribute('data-panes', '2')
    await expect(splitStart).toBeVisible()
    await expect(splitEnd).toBeVisible()
    await expect(splitDivider).toHaveAttribute('aria-orientation', 'vertical')
    await expect(splitDivider).toHaveAttribute('aria-valuemin', '160')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')

    // Real pointer drag right widens the start pane live (`data-dragging`) and commits once on release.
    await splitDivider.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const beforeStart = (await splitStart.boundingBox())!
    const beforeEnd = (await splitEnd.boundingBox())!
    const divBox = (await splitDivider.boundingBox())!
    const cx = divBox.x + divBox.width / 2
    const cy = divBox.y + divBox.height / 2

    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + 80, cy, { steps: 6 })
    await expect(splitDivider).toHaveAttribute('data-dragging', '')
    const draggedValue = Number(await splitDivider.getAttribute('aria-valuenow'))
    expect(Math.abs(draggedValue - 340)).toBeLessThanOrEqual(2)
    await page.mouse.up()
    await expect(splitDivider).not.toHaveAttribute('data-dragging', '')

    const afterStart = (await splitStart.boundingBox())!
    const afterEnd = (await splitEnd.boundingBox())!
    expect(afterStart.width).toBeGreaterThan(beforeStart.width + 70)
    expect(afterEnd.width).toBeLessThan(beforeEnd.width - 70)
    await expect(telemetry).toContainText(`splitSize:${draggedValue}`)

    // Double-click resets back to defaultSize (260) and emits `onSizeChange(null)`.
    await splitDivider.dblclick()
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')
    await expect(telemetry).toContainText('splitSize:default')

    // Keyboard resizing: ArrowRight (+16), Shift+ArrowRight (+64), ArrowLeft (-16), Home (minStart), End (max).
    await splitDivider.focus()
    await expect(splitDivider).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '276')
    await expect(telemetry).toContainText('splitSize:276')

    await page.keyboard.press('Shift+ArrowRight')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '340')
    const widenedBox = (await splitStart.boundingBox())!
    expect(Math.round(widenedBox.width)).toBeGreaterThanOrEqual(338)

    await page.keyboard.press('ArrowLeft')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '324')

    await page.keyboard.press('Home')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '160')
    await page.keyboard.press('ArrowLeft')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '160')
    const minBox = (await splitStart.boundingBox())!
    expect(Math.round(minBox.width)).toBeLessThanOrEqual(162)

    const maxBound = Math.round(Number(await splitDivider.getAttribute('aria-valuemax')))
    expect(maxBound).toBeGreaterThan(500)
    await page.keyboard.press('End')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', String(maxBound))
    await page.keyboard.press('ArrowRight')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', String(maxBound))
    const maxBox = (await splitStart.boundingBox())!
    expect(Math.abs(maxBox.width - maxBound)).toBeLessThanOrEqual(2)

    await splitDivider.dblclick()
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')

    // Narrow widths [720, 360, 240]: 2 panes at 720px; collapses to 1 pane at 360px & 240px with pane switching.
    await setStageWidth(page, 720)
    await expect(splitPane).toHaveAttribute('data-panes', '2')
    await expect(splitDivider).toBeVisible()
    await expectNoHorizontalOverflow(stage)

    await setStageWidth(page, 360)
    await expect(splitPane).toHaveAttribute('data-panes', '1')
    await expect(splitDivider).toHaveCount(0)
    await expect(splitStart).toBeVisible()
    await expect(splitEnd).toBeHidden()
    await splitStart.getByRole('button', { name: /Design critique/ }).click()
    await expect(splitPane).toHaveAttribute('data-show', 'end')
    await expect(splitEnd).toBeVisible()
    await expect(splitStart).toBeHidden()
    await expect(splitEnd.getByRole('heading', { level: 3, name: 'Design critique' })).toBeVisible()
    await expectNoHorizontalOverflow(stage)

    await setStageWidth(page, 240)
    await expect(splitPane).toHaveAttribute('data-panes', '1')
    await expect(splitEnd).toBeVisible()
    await expectNoHorizontalOverflow(stage)

    await setStageWidth(page, null)
    await expect(splitPane).toHaveAttribute('data-panes', '2')
    await expect(splitStart).toBeVisible()
    await expect(splitEnd).toBeVisible()
  })

  await test.step('a stacked editor resizes vertically in either reading direction and resets on double press', async () => {
    const stack = stage.getByTestId('split-stack')
    const handle = stack.getByRole('separator', { name: 'Resize editor' })
    const editor = stack.getByRole('region', { name: 'Editor' })
    await expect(handle).toHaveAttribute('aria-orientation', 'horizontal')
    for (const dir of ['rtl', 'ltr'] as const) {
      await setBenchState(page, { dir })
      await handle.press('ArrowDown')
      await expect(editor).toHaveCSS('height', '160px')
      await handle.press('Shift+ArrowUp')
      await expect(editor).toHaveCSS('height', '96px')
      await handle.press('End')
      await expect(stack.getByRole('region', { name: 'Results' })).toHaveCSS('height', '80px')
      await handle.dblclick()
      await expect(editor).toHaveCSS('height', '144px')
    }
    const box = (await handle.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 36)
    await page.mouse.up()
    await expect(editor).toHaveCSS('height', '180px')
  })

  await test.step('ContentSplit pairs list and detail on desktop and preserves selection across narrow single-pane mode', async () => {
    await expect(contentSplit).toHaveAttribute('data-panes', '2')
    await expect(contentAside).toBeVisible()
    await expect(contentMain).toBeVisible()

    const asideBox = (await contentAside.boundingBox())!
    const mainBox = (await contentMain.boundingBox())!
    expect(asideBox.x + asideBox.width).toBeLessThanOrEqual(mainBox.x + 1.5)

    // Selecting an item updates the detail pane cleanly.
    const checklistRow = contentAside.getByRole('button', { name: /Release checklist/ })
    await checklistRow.click()
    await expect(checklistRow).toHaveAttribute('aria-current', 'true')
    await expect(contentMain.getByRole('heading', { level: 3, name: 'Release checklist' })).toBeVisible()
    await expect(telemetry).toContainText('message:checklist')

    // Shrinking container to 360px adapts to single-pane detail view while preserving selected item.
    await setStageWidth(page, 360)
    await expect(contentSplit).toHaveAttribute('data-panes', '1')
    await expect(contentSplit).toHaveAttribute('data-show', 'main')
    await expect(contentMain).toBeVisible()
    await expect(contentAside).toBeHidden()
    await expect(contentMain.getByRole('heading', { level: 3, name: 'Release checklist' })).toBeVisible()
    await expectNoHorizontalOverflow(stage)

    // Navigating back to the list preserves selection, and picking another item updates detail.
    await contentMain.getByRole('button', { name: 'Messages' }).click()
    await expect(contentSplit).toHaveAttribute('data-show', 'aside')
    await expect(contentAside).toBeVisible()
    await expect(contentMain).toBeHidden()
    await expect(checklistRow).toHaveAttribute('aria-current', 'true')

    const floorplanRow = contentAside.getByRole('button', { name: /Studio floorplan/ })
    await floorplanRow.click()
    await expect(contentSplit).toHaveAttribute('data-show', 'main')
    await expect(contentMain.getByRole('heading', { level: 3, name: 'Studio floorplan' })).toBeVisible()
    await expect(telemetry).toContainText('message:floorplan')

    // Widening back to desktop restores side-by-side layout with the preserved selection.
    await setStageWidth(page, null)
    await expect(contentSplit).toHaveAttribute('data-panes', '2')
    await expect(contentAside).toBeVisible()
    await expect(contentMain).toBeVisible()
    await expect(floorplanRow).toHaveAttribute('aria-current', 'true')
    await expect(contentMain.getByRole('heading', { level: 3, name: 'Studio floorplan' })).toBeVisible()
  })

  await test.step('MultiPane adapts across wide (1280px+), medium (768px) and narrow (390px) viewports with drawer & resize', async () => {
    // Wide desktop (1440px & 1280px): all 3 columns docked side by side.
    await expect(multiPane).toHaveAttribute('data-visible-columns', '3')
    await expect(multiPane.locator('[data-slot="multi-pane-column"][aria-label="Places"]')).toBeVisible()
    await expect(multiPane.locator('[data-slot="multi-pane-column"][aria-label="Queue"]')).toBeVisible()
    await expect(multiPane.locator('[data-slot="multi-pane-column"][aria-label="Workspace"]')).toBeVisible()

    // Keyboard resize on Places column divider works and updates telemetry.
    const placesSplitter = multiPane.getByRole('separator', { name: 'Resize Places' })
    await expect(placesSplitter).toHaveAttribute('aria-valuenow', '220')
    await placesSplitter.focus()
    await page.keyboard.press('ArrowRight')
    await expect(placesSplitter).toHaveAttribute('aria-valuenow', '236')
    await expect(telemetry).toContainText('multiPlacesW:236')
    await placesSplitter.dblclick()
    await expect(placesSplitter).toHaveAttribute('aria-valuenow', '220')

    await page.setViewportSize({ width: 1280, height: 900 })
    await waitFrames(page, 3)
    await expect(multiPane).toHaveAttribute('data-visible-columns', '3')
    await expectNoHorizontalOverflow(stage)

    // Medium viewport (768px): lower-priority Places tucks away, keeping Queue + Workspace side by side.
    await page.setViewportSize({ width: 768, height: 1024 })
    await waitFrames(page, 3)
    await expect(multiPane).toHaveAttribute('data-visible-columns', '2')
    await expect(multiPane.locator('[data-column-id="places"]')).toHaveAttribute('data-column-form', 'hidden')
    await expect(multiPane.locator('[data-column-id="queue"]')).toHaveAttribute('data-column-form', 'full')
    await expect(multiPane.locator('[data-column-id="work"]')).toHaveAttribute('data-column-form', 'full')
    await expectNoHorizontalOverflow(stage)

    // Narrow viewport (390px): only active Workspace column remains docked; tucked Places opens cleanly in a Sheet drawer.
    await page.setViewportSize({ width: 390, height: 844 })
    await waitFrames(page, 3)
    await expect(multiPane).toHaveAttribute('data-visible-columns', '1')
    await expect(multiPane.locator('[data-column-id="queue"]')).toHaveAttribute('data-column-form', 'hidden')
    await expectNoHorizontalOverflow(stage)

    const placesDrawerBtn = multiPane.getByRole('button', { name: 'Places', exact: true })
    await placesDrawerBtn.click()
    const placesSheet = page.getByRole('dialog', { name: 'Places' })
    await expect(placesSheet).toBeVisible()
    await placesSheet.getByRole('button', { name: 'Archive', exact: true }).click()
    await expect(placesSheet).toBeHidden()
    await expect(telemetry).toContainText('multiPlace:archive')

    // Reopen drawer and dismiss via Escape restoring focus cleanly.
    await placesDrawerBtn.click()
    await expect(placesSheet).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(placesSheet).toBeHidden()
    await expect(placesDrawerBtn).toBeFocused()

    // Queue shares the page with the work. Its first stop exposes the chosen task and no hidden controls.
    const queue = multiPane.getByRole('button', { name: 'Queue', exact: true })
    await queue.press('Enter')
    const bottom = page.getByRole('dialog')
    await expect(bottom).toHaveAttribute('aria-modal', 'false')
    const checkHeight = (fraction: number) => expect.poll(async () => {
      const height = page.viewportSize()!.height
      return Math.abs(height - (await bottom.boundingBox())!.y - height * fraction)
    }).toBeLessThan(2)
    await checkHeight(0.45)
    const task = bottom.getByRole('button', { name: /Verify column priority/ })
    await task.press('Enter')
    await checkHeight(0.15)
    await expect(bottom.getByRole('heading', { name: 'Verify column priority' })).toBeFocused()
    await expect(task).toBeHidden()
    const expand = bottom.getByRole('button', { name: 'Expand Queue' })
    await page.keyboard.press('Tab')
    await expect(expand).toBeFocused()
    await expand.press('Enter')
    await checkHeight(0.45)
    await expect(task).toBeInViewport()
    await expand.press('Space')
    await checkHeight(0.85)
    await expect(bottom.getByRole('heading', { name: 'Verify column priority' })).toBeFocused()
    await bottom.getByRole('button', { name: 'Collapse Queue' }).press('Enter')
    await checkHeight(0.45)
    await escapeLayer(page, bottom)
    await expect(queue).toBeFocused()

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const motion of ['premium', 'calm', 'quiet', 'off'] as const) {
      await setBenchState(page, { motion })
      await queue.click()
      await checkHeight(0.45)
      const handle = (await bottom.locator('[data-slot="sheet-handle"]').boundingBox())!
      const x = handle.x + handle.width / 2
      const y = handle.y + handle.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.waitForTimeout(80)
      await page.mouse.move(x, y - 290, { steps: 8 })
      await expect(bottom).toHaveAttribute('data-dragging', '')
      await page.mouse.up()
      await checkHeight(0.85)
      await escapeLayer(page, bottom)
      await expect(queue).toBeFocused()
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await queue.click()
    await checkHeight(0.45)
    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 3)
    await expect(multiPane).toHaveAttribute('data-visible-columns', '3')
    await expect(bottom).toBeHidden()
    const queueRegion = multiPane.getByRole('region', { name: 'Queue' }).first()
    await expect(queueRegion).toBeFocused()
    await expect(queueRegion.getByRole('button', { name: /Verify column priority/ })).toHaveAttribute('aria-current', 'true')
  })

  await test.step('CoverLayout framing and ReadingLayout wide beside vs narrow folded TOC/aside adaptation work', async () => {
    // CoverLayout: hero name, title, head actions, picture alt, and wide card panel (<= 384px, 4 rounded corners).
    await expect(coverLayout).toHaveAttribute('data-ink', 'light')
    await expect(coverLayout.getByRole('img', { name: 'Layered horizon backdrop' })).toHaveCount(1)
    await expect(coverLayout.getByRole('heading', { level: 3, name: 'Walk a quiet path.' })).toBeVisible()

    // Over the picture the focus ring is the picture's own ink (the scheme's ring vanished on the dark photograph);
    // in the panel it stays the scheme's.
    const coverSkip = coverLayout.getByRole('button', { name: 'Skip', exact: true })
    await coverSkip.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(coverSkip).toBeFocused()
    await expect(coverSkip).toHaveCSS('outline-style', 'solid')
    const pictureInk = await coverLayout.locator('[data-slot="cover-layout-name"]').evaluate((el) => getComputedStyle(el).color)
    await expect(coverSkip).toHaveCSS('outline-color', pictureInk)
    const coverStart = coverPanel.getByRole('button', { name: 'Get started', exact: true })
    await coverStart.focus()
    expect(await coverStart.evaluate((el) => getComputedStyle(el).outlineColor)).not.toBe(pictureInk)

    const wideCoverBox = (await coverLayout.boundingBox())!
    const widePanelBox = (await coverPanel.boundingBox())!
    expect(widePanelBox.width).toBeLessThanOrEqual(386)
    expect(widePanelBox.width).toBeLessThan(wideCoverBox.width - 100)
    await expect(coverPanel).toHaveCSS('border-bottom-left-radius', '22px')
    // Without shadows (forced colours) the panel over the picture keeps a line around it.
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(coverPanel).toHaveCSS('border-top-width', '1px')
    await page.emulateMedia({ forcedColors: 'none' })

    await coverPanel.getByRole('button', { name: 'Get started', exact: true }).click()
    await expect(telemetry).toContainText('coverStatus:started')
    await coverLayout.getByRole('button', { name: 'Skip', exact: true }).click()
    await expect(telemetry).toContainText('coverStatus:skipped')

    // Fallback plain ground when picture is absent and dark ink toggle pass clean audit.
    await coverSection.getByRole('button', { name: 'Hide cover picture', exact: true }).click()
    await expect(coverLayout.getByRole('img')).toHaveCount(0)
    await expectCleanAudit(page)
    await coverSection.getByRole('button', { name: 'Switch cover ink', exact: true }).click()
    await expect(coverLayout).toHaveAttribute('data-ink', 'dark')
    await expectCleanAudit(page)
    await coverSection.getByRole('button', { name: 'Switch cover ink', exact: true }).click()
    await coverSection.getByRole('button', { name: 'Show cover picture', exact: true }).click()

    // CoverLayout dissolve and sheet surfaces: wide split into two side-by-side columns and pass clean audit.
    await coverSection.getByRole('button', { name: 'Cycle cover surface', exact: true }).click()
    await expect(coverLayout).toHaveAttribute('data-surface', 'dissolve')
    await expect(coverLayout.locator('[data-slot="cover-layout-media"]')).toHaveAttribute('data-state', 'image')
    await expect(coverLayout.locator('[data-slot="cover-layout-body"]')).toBeVisible()
    const dissolveMediaBox = (await coverLayout.locator('[data-slot="cover-layout-media"]').boundingBox())!
    const dissolveBodyBox = (await coverLayout.locator('[data-slot="cover-layout-body"]').boundingBox())!
    expect(dissolveBodyBox.x).toBeGreaterThanOrEqual(dissolveMediaBox.x + dissolveMediaBox.width - 2)
    await expectCleanAudit(page)

    await coverSection.getByRole('button', { name: 'Cycle cover surface', exact: true }).click()
    await expect(coverLayout).toHaveAttribute('data-surface', 'sheet')
    await expect(coverLayout.locator('[data-slot="cover-layout-media"] img')).toBeVisible()
    await expect(coverPanel).toBeVisible()
    const sheetMediaBox = (await coverLayout.locator('[data-slot="cover-layout-media"]').boundingBox())!
    const sheetPanelBox = (await coverPanel.boundingBox())!
    expect(sheetPanelBox.x).toBeGreaterThanOrEqual(sheetMediaBox.x + sheetMediaBox.width - 2)
    await expectCleanAudit(page)

    // Restore default cover surface before narrow check below.
    await coverSection.getByRole('button', { name: 'Cycle cover surface', exact: true }).click()
    await expect(coverLayout).toHaveAttribute('data-surface', 'cover')

    // ReadingLayout on wide desktop (1440px >= 840px): data-beside active, comfortable measure, aside beside article, no folded disclosure.
    await expect(readingLayout).toHaveAttribute('data-beside', '')
    await expect(telemetry).toContainText('readingBeside:true')
    await expect(readingLayout.locator('[data-slot="reading-index"]')).toHaveCount(0)

    const article = readingLayout.getByRole('article')
    const aside = readingLayout.getByRole('complementary', { name: 'About this guide' })
    const readingBox = (await readingLayout.boundingBox())!
    const articleBox = (await article.boundingBox())!
    const asideBox = (await aside.boundingBox())!
    expect(articleBox.width).toBeLessThan(readingBox.width - 200)
    expect(asideBox.x).toBeGreaterThanOrEqual(articleBox.x + articleBox.width - 2)
    await expect(aside.getByRole('navigation', { name: 'On this page' })).toBeVisible()
    await expect(aside.getByRole('region', { name: 'Page info', exact: true })).toBeVisible()

    // Narrow width (360px < 576px for CoverLayout, < 840px for ReadingLayout):
    // Cover panel stretches full width with flat bottom corners; ReadingLayout folds TOC into Disclosure and stacks aside below text.
    await setStageWidth(page, 360)
    await expectNoHorizontalOverflow(stage)

    const narrowCoverBox = (await coverLayout.boundingBox())!
    const narrowPanelBox = (await coverPanel.boundingBox())!
    expect(Math.abs(narrowPanelBox.width - narrowCoverBox.width)).toBeLessThanOrEqual(2)
    await expect(coverPanel).toHaveCSS('border-bottom-left-radius', '0px')

    await expect(readingLayout).not.toHaveAttribute('data-beside', '')
    await expect(telemetry).toContainText('readingBeside:false')
    const foldedIndex = readingLayout.locator('[data-slot="reading-index"]')
    await expect(foldedIndex).toBeVisible()
    const tocTrigger = foldedIndex.getByRole('button', { name: 'On this page' })
    await expect(tocTrigger).toHaveAttribute('aria-expanded', 'false')
    await tocTrigger.click()
    await expect(tocTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(foldedIndex.getByRole('link', { name: 'Line measure' })).toBeVisible()
    await tocTrigger.click()
    await expect(tocTrigger).toHaveAttribute('aria-expanded', 'false')

    const textBox = (await readingLayout.locator('[data-slot="reading-text"]').boundingBox())!
    const stackedAsideBox = (await readingLayout.getByRole('complementary', { name: 'About this guide' }).boundingBox())!
    expect(stackedAsideBox.y).toBeGreaterThanOrEqual(textBox.y + textBox.height - 2)

    await readingLayout.getByRole('button', { name: /Cover guide/ }).click()
    await expect(telemetry).toContainText('readingTurns:1')

    await setStageWidth(page, null)
    await expect(readingLayout).toHaveAttribute('data-beside', '')
  })

  await test.step('RTL reverses SplitPane drag/arrow directions and reading geometry, and responsive sweep passes cleanly', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 3)
    await expectNoHorizontalOverflow(stage)

    // In RTL, SplitPane start sits to the right of end, ArrowLeft widens start, ArrowRight narrows start.
    const rtlStartBox = (await splitStart.boundingBox())!
    const rtlEndBox = (await splitEnd.boundingBox())!
    expect(rtlStartBox.x).toBeGreaterThan(rtlEndBox.x)

    await splitDivider.focus()
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')
    await page.keyboard.press('ArrowLeft')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '276')
    await page.keyboard.press('ArrowRight')
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')

    // In RTL, pointer drag LEFT widens the right-side start pane; drag RIGHT narrows it.
    await splitDivider.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const beforeDragStart = (await splitStart.boundingBox())!
    const rtlDivBox = (await splitDivider.boundingBox())!
    const cx = rtlDivBox.x + rtlDivBox.width / 2
    const cy = rtlDivBox.y + rtlDivBox.height / 2

    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx - 60, cy, { steps: 6 })
    await expect(splitDivider).toHaveAttribute('data-dragging', '')
    const rtlDragged = Number(await splitDivider.getAttribute('aria-valuenow'))
    expect(Math.abs(rtlDragged - 320)).toBeLessThanOrEqual(2)
    await page.mouse.up()
    await expect(splitDivider).not.toHaveAttribute('data-dragging', '')
    const afterDragStart = (await splitStart.boundingBox())!
    expect(afterDragStart.width).toBeGreaterThan(beforeDragStart.width + 50)

    // In RTL WebKit puts the page's scroll bar on the left, and the divider's box is then off by the bar's width (12px
    // in the headless build) from the point that reaches it: its double press is sent to the divider, not to its box.
    if (browserName === 'webkit') await splitDivider.dispatchEvent('dblclick')
    else await splitDivider.dblclick()
    await expect(splitDivider).toHaveAttribute('aria-valuenow', '260')

    // In RTL wide ReadingLayout, aside sits on the inline-end (left) side of the article.
    const rtlArticleBox = (await readingLayout.getByRole('article').boundingBox())!
    const rtlAsideBox = (await readingLayout.getByRole('complementary', { name: 'About this guide' }).boundingBox())!
    expect(rtlAsideBox.x + rtlAsideBox.width).toBeLessThanOrEqual(rtlArticleBox.x + 2)

    await setBenchState(page, { dir: 'ltr' })

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('message:floorplan')
        await expect(telemetry).toContainText('multiPlace:archive')
      },
    })
  })

  assertNoErrors()
})

test.describe('SplitPane and layouts on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('narrow single-pane navigation, drawer, folded reading index, 44px touch targets and audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'split-pane')
    const telemetry = stage.getByTestId('split-pane-telemetry')

    const splitPane = stage.getByTestId('split-pane-section').locator('[data-slot="split-pane"]')
    const contentSplit = stage.locator('[data-slot="content-split"]')
    const multiPane = stage.locator('[data-slot="multi-pane"]')
    const readingLayout = stage.locator('[data-slot="reading-layout"]')

    // On 390x844 touch mobile, SplitPane, ContentSplit, MultiPane and ReadingLayout all adapt to single-column/narrow mode.
    await expect(splitPane).toHaveAttribute('data-panes', '1')
    await expect(contentSplit).toHaveAttribute('data-panes', '1')
    await expect(multiPane).toHaveAttribute('data-visible-columns', '1')
    await expect(readingLayout).not.toHaveAttribute('data-beside', '')

    // Tap item in ContentSplit list -> detail view preserves selection; tap back returns to list.
    await contentSplit.getByRole('button', { name: /Release checklist/ }).tap()
    await expect(contentSplit).toHaveAttribute('data-show', 'main')
    await expect(telemetry).toContainText('message:checklist')
    await contentSplit.getByRole('button', { name: 'Messages' }).tap()
    await expect(contentSplit).toHaveAttribute('data-show', 'aside')

    // Tap MultiPane drawer opener -> Sheet opens cleanly and closes on tap selection.
    await multiPane.getByRole('button', { name: 'Places', exact: true }).tap()
    const sheet = page.getByRole('dialog', { name: 'Places' })
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'Archive', exact: true }).tap()
    await expect(sheet).toBeHidden()
    await expect(telemetry).toContainText('multiPlace:archive')

    await multiPane.getByRole('button', { name: 'Queue', exact: true }).tap()
    const bottom = page.getByRole('dialog')
    await bottom.getByRole('button', { name: /Verify column priority/ }).tap()
    await expect(bottom.getByRole('heading', { name: 'Verify column priority' })).toBeInViewport()
    await page.setViewportSize({ width: 390, height: 320 })
    const expand = bottom.getByRole('button', { name: 'Expand Queue' })
    await expect(expand).toBeInViewport({ ratio: 1 })
    await expand.tap()
    const firstTask = bottom.getByRole('button', { name: /Inspect divider drag/ })
    await expect(firstTask).toBeInViewport()
    // At 200% the wrapped header can consume the whole stop. Tab must still reach a visible row.
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await bottom.getByRole('button', { name: 'Close' }).focus()
    await page.keyboard.press('Tab')
    await expect(firstTask).toBeFocused()
    await expect(firstTask).toBeInViewport()
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await bottom.getByRole('button', { name: 'Close' }).tap()
    await expect(bottom).toBeHidden()
    await page.setViewportSize({ width: 390, height: 844 })

    // Tap folded On this page Disclosure in ReadingLayout.
    const tocBtn = readingLayout.getByRole('button', { name: 'On this page' })
    await tocBtn.tap()
    await expect(tocBtn).toHaveAttribute('aria-expanded', 'true')
    await tocBtn.tap()
    await expect(tocBtn).toHaveAttribute('aria-expanded', 'false')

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
