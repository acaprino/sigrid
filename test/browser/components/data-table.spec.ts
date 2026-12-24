// Per-component Playwright E2E suite for `DataTable`, `DataTableColumnsMenu` (@acaprino/sigrid/table)
// and primitive `Table` (@acaprino/sigrid/primitives): supersedes all UI assertions from
// `test/data-table-columns.test.tsx`, plus real pointer drag/cancel, FLIP sorting, live column toggling,
// pinned sticky scrolling, responsive resizing across [720, 360, 240], RTL and 390px touch mobile audits.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  getInteractionEvents,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

type RowAnimateCall = {
  rowId: string
  fromTransform: string
  toTransform: string
  duration: number
}

/**
 * Observes `Element.prototype.animate` on `DataTable` body rows before page load without disabling
 * real Web Animations, letting us verify FLIP `translateY` glides deterministically.
 */
async function installRowAnimateSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const calls: RowAnimateCall[] = []
    ;(window as unknown as { __sigridRowAnimCalls?: RowAnimateCall[] }).__sigridRowAnimCalls = calls
    const proto = Element.prototype
    const origAnimate = proto.animate
    if (typeof origAnimate === 'function') {
      proto.animate = function (
        this: Element,
        keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
        options?: number | KeyframeAnimationOptions,
      ) {
        if (this.matches?.('tr[data-slot="table-row"][data-row-id]')) {
          const frames = Array.isArray(keyframes) ? keyframes : []
          const first = (frames[0] ?? {}) as { transform?: unknown }
          const last = (frames[frames.length - 1] ?? {}) as { transform?: unknown }
          const duration = typeof options === 'number' ? options : Number(options?.duration ?? 0)
          calls.push({
            rowId: this.getAttribute('data-row-id') ?? '',
            fromTransform: String(first.transform ?? ''),
            toTransform: String(last.transform ?? ''),
            duration,
          })
        }
        return origAnimate.call(this, keyframes, options)
      }
    }
  })
}

async function getRowAnimateCalls(page: Page): Promise<RowAnimateCall[]> {
  return page.evaluate(() => {
    const calls = (window as unknown as { __sigridRowAnimCalls?: RowAnimateCall[] }).__sigridRowAnimCalls
    if (!calls) throw new Error('Call installRowAnimateSpy(page) before openBench(page, ...)')
    return [...calls]
  })
}

async function clearRowAnimateCalls(page: Page): Promise<void> {
  await page.evaluate(() => {
    const calls = (window as unknown as { __sigridRowAnimCalls?: RowAnimateCall[] }).__sigridRowAnimCalls
    if (calls) calls.length = 0
  })
}

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

async function center(locator: Locator) {
  const { x, y, width, height } = await requireBox(locator)
  return { x: x + width / 2, y: y + height / 2 }
}

/** Resolves Ark's visually hidden `<input type="checkbox">` alongside its clickable `<label data-slot="checkbox">`. */
function checkboxParts(container: Locator, name: string) {
  const input = container.getByRole('checkbox', { name, exact: true })
  const root = input.locator('..')
  return { input, root }
}

/** Reads the visible body row IDs in DOM order for a `DataTable`. */
async function rowOrder(table: Locator): Promise<string[]> {
  return table.locator('tbody tr[data-row-id]').evaluateAll((rows) =>
    rows.map((row) => row.getAttribute('data-row-id') ?? ''),
  )
}

/**
 * Verifies 44px touch targets on coarse-pointer viewports across every enabled button (including
 * `DataTable` sort buttons and toolbar buttons) and enabled `[data-slot="checkbox-control"]` boxes.
 */
async function expectTableTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [data-slot="checkbox-control"]:not([data-disabled])',
    )
    for (const el of targets) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const root = el.closest('[data-slot="checkbox"], [data-slot="checkbox-label"]')
        const name =
          root?.querySelector('input')?.getAttribute('aria-label') ||
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Controls smaller than ${minPx}px touch target`).toEqual([])
}

test('DataTable keeps range cancellation and individual checks available inside a sheet', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'data-table')
  const open = stage.getByRole('button', { name: 'Select in sheet' })
  const table = page.getByRole('table', { name: 'Sheet files' })
  const report = checkboxParts(table, 'Select Report')
  await test.step('Escape cancels the range before closing the sheet', async () => {
    await open.click()
    const first = table.locator('tbody tr').first()
    await first.focus()
    await page.keyboard.down('Shift')
    await page.keyboard.press('ArrowDown')
    await expect(report.input).toBeChecked()
    await page.keyboard.press('Escape')
    await page.keyboard.up('Shift')
    await expect(first).toBeFocused()
    await expect(report.input).not.toBeChecked()
    await page.keyboard.press('Escape')
    await expect(table).toBeHidden()
    await expect(stage.getByTestId('range-summary')).toHaveText('0 ranges, 0 selected')
  })
  await test.step('individual clicks work after the app disables ranges', async () => {
    await open.click()
    const survey = checkboxParts(table, 'Select Survey')
    await report.root.hover()
    await page.mouse.down()
    await survey.root.hover()
    await expect(survey.input).toBeChecked()
    await page.mouse.up()
    await expect(report.input).toBeChecked()
    await report.root.click()
    await expect(report.input).not.toBeChecked()
    await page.keyboard.press('Escape')
    await expect(stage.getByTestId('range-summary')).toHaveText('1 ranges, 1 selected')
  })
  assertNoErrors()
})

test('DataTable, DataTableColumnsMenu and Table behavior, resizing, RTL and adaptivity', async ({ page }) => {
  await installRowAnimateSpy(page)
  const { stage, assertNoErrors } = await openBench(page, 'data-table')
  const telemetry = stage.getByTestId('data-table-telemetry')

  const defaultSection = stage.getByTestId('default-sort-section')
  const fixedSection = stage.getByTestId('fixed-widths-section')
  const resizableSection = stage.getByTestId('resizable-section')
  const columnsMenuSection = stage.getByTestId('columns-menu-section')
  const pinnedSection = stage.getByTestId('pinned-selection-section')
  const primitiveSection = stage.getByTestId('primitive-table-section')

  const defaultTable = defaultSection.getByRole('table', { name: 'Default files', exact: true })
  const fixedTable = fixedSection.getByRole('table', { name: 'Fixed width files', exact: true })
  const resizableTable = resizableSection.getByRole('table', { name: 'Resizable files', exact: true })
  const groupedGrid = columnsMenuSection.getByRole('treegrid', { name: 'Grouped files', exact: true })
  const pinnedTable = pinnedSection.getByRole('table', { name: 'Pinned selectable files', exact: true })
  const pinnedContainer = pinnedSection.locator('[data-slot="table-container"]')
  const primitiveTable = primitiveSection.getByRole('table', { name: 'Workspace plans', exact: true })
  const primitiveContainer = primitiveSection.locator('[data-slot="table-container"]')

  // Strictly one h1 per bench page.
  await expect(stage.locator('h1')).toHaveCount(1)

  await test.step('only the contextual column recedes and a pressed command stays visible', async () => {
    const quick = defaultSection.getByRole('table', { name: 'Quick access' })
    const pin = quick.getByRole('button', { name: 'Pin Report' })
    const actions = pin.locator('..')
    await page.mouse.move(0, 0)
    await expect(actions).toHaveCSS('opacity', '0')
    await quick.getByText('Report', { exact: true }).hover()
    await expect(actions).toHaveCSS('opacity', '1')
    await page.mouse.move(0, 0)
    await pin.focus()
    await expect(actions).toHaveCSS('opacity', '1')
    await pin.press('Space')
    await defaultTable.getByRole('button', { name: 'Sort by Name' }).focus()
    await expect(actions).toHaveCSS('opacity', '1')
    await pin.press('Space')
    await defaultTable.getByRole('button', { name: 'Sort by Name' }).focus()
    await expect(actions).toHaveCSS('opacity', '0')
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(actions).toHaveCSS('opacity', '1')
    await page.emulateMedia({ forcedColors: 'none' })
  })

  await test.step('default auto layout omits colgroup and handles, and sorting cycles asc -> desc -> none with FLIP animation on and off', async () => {
    // No widths and not resizable: table is laid out by content with no `<colgroup>` and no resize separators.
    await expect(defaultTable.locator('colgroup')).toHaveCount(0)
    await expect(defaultTable.getByRole('separator')).toHaveCount(0)
    await expect(defaultTable).not.toHaveClass(/table-fixed/)

    const nameHeader = defaultTable.getByRole('columnheader', { name: /Name/ })
    const sortName = defaultTable.getByRole('button', { name: 'Sort by Name', exact: true })
    await expect(nameHeader).toHaveAttribute('aria-sort', 'none')
    expect(await rowOrder(defaultTable)).toEqual(['a', 'b', 'c'])

    // A heading that sorts says so under the pointer: a fill, and the arrow in the room kept for it.
    const sortArrow = sortName.locator(':scope > [aria-hidden="true"]')
    await page.mouse.move(0, 0)
    await sortName.blur()
    await expect(sortArrow).toBeHidden()
    const plainFill = await sortName.evaluate((el) => getComputedStyle(el).backgroundColor)
    const headingWidth = (await nameHeader.boundingBox())!.width
    await sortName.hover()
    await expect(sortArrow).toBeVisible()
    expect(await sortName.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(plainFill)
    expect((await nameHeader.boundingBox())!.width).toBe(headingWidth)
    await page.mouse.move(0, 0)

    // With motion enabled under `reducedMotion: 'no-preference'`, sorting cycles asc -> desc -> none and runs FLIP translateY animations.
    await setBenchState(page, { motion: 'calm' })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await waitFrames(page, 2)

    await clearRowAnimateCalls(page)
    await sortName.click()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(await rowOrder(defaultTable)).toEqual(['c', 'a', 'b'])
    await expect(telemetry).toContainText('sort:name:asc')
    const ascCalls = await getRowAnimateCalls(page)
    expect(ascCalls.length).toBe(3)
    expect(ascCalls.every((call) => /^translateY\(-?\d+(\.\d+)?px\)$/.test(call.fromTransform) && call.fromTransform !== 'translateY(0px)')).toBe(true)
    expect(ascCalls.every((call) => call.toTransform === 'translateY(0px)' && call.duration > 0)).toBe(true)

    // Let in-flight FLIP animations settle before measuring the next sort delta so stationary row `a` has delta 0.
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish()
    })
    await waitFrames(page, 1)

    await clearRowAnimateCalls(page)
    await sortName.click()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
    expect(await rowOrder(defaultTable)).toEqual(['b', 'a', 'c'])
    await expect(telemetry).toContainText('sort:name:desc')
    const descCalls = await getRowAnimateCalls(page)
    expect(descCalls.length).toBe(2)
    expect(descCalls.map((call) => call.rowId).sort()).toEqual(['b', 'c'])
    expect(descCalls.every((call) => call.fromTransform.includes('translateY(') && call.duration > 0)).toBe(true)

    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.finish()
    })
    await waitFrames(page, 1)

    await clearRowAnimateCalls(page)
    await sortName.click()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'none')
    expect(await rowOrder(defaultTable)).toEqual(['a', 'b', 'c'])
    await expect(telemetry).toContainText('sort:none')
    const resetCalls = await getRowAnimateCalls(page)
    expect(resetCalls.length).toBe(2)
    expect(resetCalls.map((call) => call.rowId).sort()).toEqual(['a', 'b'])

    // With `animated={false}`, rows still sort cleanly through asc -> desc while running zero FLIP animations.
    const animToggle = defaultSection.getByRole('button', { name: 'Animated sort', exact: true })
    await animToggle.click()
    await expect(animToggle).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('anim:false')

    await clearRowAnimateCalls(page)
    await sortName.click()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(await rowOrder(defaultTable)).toEqual(['c', 'a', 'b'])
    expect(await getRowAnimateCalls(page)).toEqual([])

    await sortName.click()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
    expect(await rowOrder(defaultTable)).toEqual(['b', 'a', 'c'])
    expect(await getRowAnimateCalls(page)).toEqual([])

    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
  })

  await test.step('fixed columnWidths applies table-fixed, col pixel widths and trailing filler cells', async () => {
    await expect(fixedTable).toHaveClass(/table-fixed/)
    const colWidths = await fixedTable.locator('colgroup col').evaluateAll((cols) =>
      cols.map((col) => (col as HTMLElement).style.width),
    )
    expect(colWidths).toEqual(['300px', '100px', '80px', ''])
    const tableBox = await requireBox(fixedTable)
    expect(tableBox.width).toBeGreaterThanOrEqual(480)
    // 1 header filler + 2 body row fillers.
    await expect(fixedTable.locator('[data-slot="table-filler"]')).toHaveCount(3)
  })

  await test.step('resizable columns expose clean headers, keyboard ArrowRight/Home, wide grow > 640px, double-click release, resizable:false and pointer drag/cancel', async () => {
    // Headings with resize handles are named by their column alone.
    const headerLabels = await resizableTable.getByRole('columnheader').evaluateAll((ths) =>
      ths.map((th) => th.getAttribute('aria-label')),
    )
    expect(headerLabels).toEqual(['Name', 'Kind', 'Size'])
    await expect(resizableTable.getByRole('columnheader', { name: 'Kind', exact: true })).toBeVisible()

    const nameHandle = resizableTable.getByRole('separator', { name: 'Resize Name', exact: true })
    const kindHandle = resizableTable.getByRole('separator', { name: 'Resize Kind', exact: true })
    const sizeHandle = resizableTable.getByRole('separator', { name: 'Resize Size', exact: true })

    // A growing column drawn wider than 640px widens by +16px on ArrowRight instead of clamping down to 640px.
    await expect.poll(async () => Number(await nameHandle.getAttribute('aria-valuenow'))).toBeGreaterThan(640)
    const drawnName = Number(await nameHandle.getAttribute('aria-valuenow'))
    await nameHandle.focus()
    await page.keyboard.press('ArrowRight')
    const afterWideRight = Number(await nameHandle.getAttribute('aria-valuenow'))
    expect(afterWideRight).toBeGreaterThan(640)
    expect(Math.abs(afterWideRight - (drawnName + 16))).toBeLessThanOrEqual(1)
    expect(
      await resizableTable.locator('col[data-column="name"]').evaluate((col) => (col as HTMLElement).style.width),
    ).toBe(`${afterWideRight}px`)
    await expect(resizableTable.locator('[data-slot="table-filler"]')).toHaveCount(3)

    // Double-clicking a growing column handle releases its fixed width back to auto and removes the trailing filler.
    await nameHandle.scrollIntoViewIfNeeded()
    await nameHandle.dblclick()
    const releasedNameStyle = await resizableTable
      .locator('col[data-column="name"]')
      .evaluate((col) => (col as HTMLElement).style.width)
    expect(releasedNameStyle).toBe('')
    await expect(resizableTable.locator('[data-slot="table-filler"]')).toHaveCount(0)
    await expect(telemetry).not.toContainText('name=')

    // Resetting clears all column widths back to auto layout.
    await resizableSection.getByRole('button', { name: 'Reset widths', exact: true }).click()
    await expect(resizableTable.locator('colgroup')).toHaveCount(0)
    await expect(resizableTable).not.toHaveClass(/table-fixed/)
    await waitFrames(page, 2)

    // Keyboard ArrowRight (+16px) freezes sibling non-growing columns and leaves growing Name auto; Home clamps to minWidth (64px).
    const drawnKind = Number(await kindHandle.getAttribute('aria-valuenow'))
    const drawnSize = Number(await sizeHandle.getAttribute('aria-valuenow'))
    expect(drawnKind).toBeGreaterThan(0)
    expect(drawnSize).toBeGreaterThan(0)

    await kindHandle.focus()
    await page.keyboard.press('ArrowRight')
    const kindAfterRight = Number(await kindHandle.getAttribute('aria-valuenow'))
    const sizeAfterRight = Number(await sizeHandle.getAttribute('aria-valuenow'))
    expect(Math.abs(kindAfterRight - Math.max(64, drawnKind + 16))).toBeLessThanOrEqual(1)
    expect(Math.abs(sizeAfterRight - Math.max(64, drawnSize))).toBeLessThanOrEqual(1)
    expect(
      await resizableTable.locator('col[data-column="name"]').evaluate((col) => (col as HTMLElement).style.width),
    ).toBe('')

    await page.keyboard.press('Home')
    await expect(kindHandle).toHaveAttribute('aria-valuenow', '64')
    expect(
      await resizableTable.locator('col[data-column="kind"]').evaluate((col) => (col as HTMLElement).style.width),
    ).toBe('64px')

    // Exact +16px step from an explicit integer width (64 -> 80).
    await page.keyboard.press('ArrowRight')
    await expect(kindHandle).toHaveAttribute('aria-valuenow', '80')
    expect(
      await resizableTable.locator('col[data-column="kind"]').evaluate((col) => (col as HTMLElement).style.width),
    ).toBe('80px')

    // Column with `resizable: false` omits its separator handle cleanly.
    const lockBtn = resizableSection.getByRole('button', { name: 'Lock Kind resize', exact: true })
    await lockBtn.click()
    await expect(lockBtn).toHaveAttribute('aria-pressed', 'true')
    const lockedHandles = await resizableTable.getByRole('separator').evaluateAll((els) =>
      els.map((el) => el.getAttribute('aria-label')),
    )
    expect(lockedHandles).toEqual(['Resize Name', 'Resize Size'])
    await lockBtn.click()
    await expect(lockBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(resizableTable.getByRole('separator')).toHaveCount(3)

    // Preset `{ kind: 100, size: 70 }`: real pointer drag resizes `<col>` live, `pointercancel` rolls back without firing `onColumnWidthsChange`, and a completed drag commits.
    await resizableSection.getByRole('button', { name: 'Preset widths', exact: true }).click()
    const kindCol = resizableTable.locator('col[data-column="kind"]')
    expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('100px')
    await expect(telemetry).toContainText('widths:kind=100 size=70 widthChanges:0')

    await kindHandle.scrollIntoViewIfNeeded()
    const grip = await requireBox(kindHandle)
    const startX = Math.round(grip.x + grip.width / 2)
    const startY = Math.round(grip.y + grip.height / 2)

    // Capture the real browser pointerId assigned on pointerdown so synthetic pointercancel matches active capture.
    await kindHandle.evaluate((el) => {
      el.addEventListener(
        'pointerdown',
        (event) => {
          ;(window as unknown as { __sigridLastPointerId?: number }).__sigridLastPointerId = (
            event as PointerEvent
          ).pointerId
        },
        { capture: true, once: true },
      )
    })

    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await page.mouse.move(startX + 60, startY, { steps: 4 })
    await expect(kindHandle).toHaveAttribute('data-dragging', '')
    expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('160px')
    await expect(telemetry).toContainText('widthChanges:0')

    await kindHandle.evaluate((el) => {
      const pointerId = (window as unknown as { __sigridLastPointerId?: number }).__sigridLastPointerId ?? 1
      el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, cancelable: false, pointerId, pointerType: 'mouse' }))
    })
    await page.mouse.up()
    await expect(kindHandle).not.toHaveAttribute('data-dragging', /.*/)
    expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('100px')
    await expect(telemetry).toContainText('widths:kind=100 size=70 widthChanges:0')

    // Real pointer drag released with pointerup commits `{ kind: 140, size: 70 }`.
    const grip2 = await requireBox(kindHandle)
    const dragX = Math.round(grip2.x + grip2.width / 2)
    const dragY = Math.round(grip2.y + grip2.height / 2)
    await page.mouse.move(dragX, dragY)
    await page.mouse.down()
    await page.mouse.move(dragX + 40, dragY, { steps: 4 })
    expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('140px')
    await page.mouse.up()

    await expect(kindHandle).toHaveAttribute('aria-valuenow', '140')
    expect(await kindCol.evaluate((col) => (col as HTMLElement).style.width)).toBe('140px')
    await expect(telemetry).toContainText('widths:kind=140 size=70 widthChanges:1')
  })

  await test.step('hiddenColumns, isGroupRow colspan and DataTableColumnsMenu toggle column visibility live', async () => {
    const groupCell = groupedGrid.locator('tr[data-group] td')

    // Initially `size` is hidden: no Size header/cells, group row spans the 2 visible columns.
    await expect(groupedGrid.getByRole('columnheader', { name: 'Size', exact: true })).toHaveCount(0)
    await expect(groupedGrid.getByText('40', { exact: true })).toHaveCount(0)
    await expect(groupedGrid.getByRole('columnheader', { name: 'Kind', exact: true })).toBeVisible()
    await expect(groupCell).toHaveAttribute('colspan', '2')

    // Open `DataTableColumnsMenu`: Name is checked + disabled (`hideable: false`), Kind checked, Size unchecked.
    const columnsTrigger = columnsMenuSection.getByRole('button', { name: 'Columns', exact: true })
    await columnsTrigger.click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()

    const items = menu.getByRole('menuitemcheckbox')
    const itemStates = await items.evaluateAll((els) =>
      els.map((el) => [el.textContent?.trim() ?? '', el.getAttribute('aria-checked') ?? '']),
    )
    expect(itemStates).toEqual([
      ['Name', 'true'],
      ['Kind', 'true'],
      ['Size', 'false'],
    ])
    await expect(items.nth(0)).toHaveAttribute('data-disabled', '')

    // Non-hideable Name stays checked even on forced click.
    await items.nth(0).click({ force: true })
    await expect(items.nth(0)).toHaveAttribute('aria-checked', 'true')

    // Clicking Size checks it while keeping the menu open (`closeOnSelect={false}`) and updates table + group colspan live.
    await items.nth(2).click()
    await expect(menu).toBeVisible()
    await expect(items.nth(2)).toHaveAttribute('aria-checked', 'true')
    await expect(groupedGrid.getByRole('columnheader', { name: 'Size', exact: true })).toBeVisible()
    await expect(groupedGrid.getByText('40', { exact: true })).toBeVisible()
    await expect(groupCell).toHaveAttribute('colspan', '3')

    // Clicking Kind hides Kind header and `Sheet` cell while keeping Size visible and shrinking group colspan back to 2.
    await items.nth(1).click()
    await expect(menu).toBeVisible()
    await expect(items.nth(1)).toHaveAttribute('aria-checked', 'false')
    await expect(groupedGrid.getByRole('columnheader', { name: 'Kind', exact: true })).toHaveCount(0)
    await expect(groupedGrid.getByText('Sheet', { exact: true })).toHaveCount(0)
    await expect(groupedGrid.getByRole('columnheader', { name: 'Size', exact: true })).toBeVisible()
    await expect(groupCell).toHaveAttribute('colspan', '2')
    await expect(telemetry).toContainText('hidden:kind')

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(columnsTrigger).toBeFocused()
  })

  await test.step('pinFirst keeps checkbox and first data column sticky on horizontal scroll and row selection syncs Select all', async () => {
    const firstRowCells = pinnedTable.locator('tbody tr').first().locator('td')
    await expect(firstRowCells.nth(0)).toHaveClass(/sticky/)
    await expect(firstRowCells.nth(0)).toHaveClass(/start-0/)
    await expect(firstRowCells.nth(1)).toHaveClass(/sticky/)
    await expect(firstRowCells.nth(1)).toHaveClass(/start-10\.5/)
    await expect(firstRowCells.nth(2)).not.toHaveClass(/sticky/)

    const selectAll = checkboxParts(pinnedTable, 'Select all')
    const selectReport = checkboxParts(pinnedTable, 'Select Report')
    const selectSurvey = checkboxParts(pinnedTable, 'Select Survey')
    const selectBudget = checkboxParts(pinnedTable, 'Select Budget')

    // Individual selection promotes Select all to mixed/indeterminate.
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'false')
    await selectReport.root.click()
    await expect(selectReport.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await expect(telemetry).toContainText('selected:a')

    // Select all checks every row, and clicking again clears every row.
    await selectAll.root.click()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'true')
    await expect(selectReport.input).toBeChecked()
    await expect(selectSurvey.input).toBeChecked()
    await expect(selectBudget.input).toBeChecked()
    await expect(telemetry).toContainText('selected:a b c')

    await selectAll.root.click()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'false')
    await expect(selectReport.input).not.toBeChecked()
    await expect(selectSurvey.input).not.toBeChecked()
    await expect(selectBudget.input).not.toBeChecked()
    await expect(telemetry).toContainText('selected:none')

    // Keep Survey selected to verify persistence across resizing and RTL sweep.
    await selectSurvey.root.click()
    await expect(selectSurvey.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')
    await expect(telemetry).toContainText('selected:b')

    // Space on a row ticks it, but never a row whose check is disabled: the keyboard follows the check's own guard.
    const lockBudget = pinnedSection.getByRole('button', { name: 'Lock Budget', exact: true })
    const budgetRow = pinnedTable.locator('tbody tr').nth(2)
    await lockBudget.click()
    await expect(selectBudget.input).toBeDisabled()
    await budgetRow.focus()
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('selected:b')
    await expect(selectBudget.input).not.toBeChecked()
    await lockBudget.click()
    await budgetRow.focus()
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('selected:b c')
    await page.keyboard.press('Space')
    await expect(telemetry).toContainText('selected:b')
    await expect(selectBudget.input).not.toBeChecked()

    await test.step('a range follows the displayed order, reverses in place and commits once on release', async () => {
      const summary = pinnedSection.getByTestId('range-summary')
      const sort = pinnedTable.getByRole('button', { name: 'Sort by Name' })
      await sort.click()
      expect(await rowOrder(pinnedTable)).toEqual(['c', 'a', 'b'])
      await pinnedTable.scrollIntoViewIfNeeded()
      const start = await center(selectBudget.root)
      const end = await center(selectSurvey.root)
      const drag = async () => {
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        await page.waitForTimeout(80)
        await page.mouse.move(end.x, end.y)
        await expect(selectReport.input).toBeChecked()
        await expect(selectBudget.input).toBeChecked()
        await expect(summary).toHaveText('0 ranges, 1 selected')
      }
      await drag()
      await page.mouse.move(start.x, start.y)
      await expect(selectReport.input).not.toBeChecked()
      await expect(selectSurvey.input).toBeChecked()
      await page.keyboard.press('Escape')
      await page.mouse.up()
      await expect(selectBudget.input).not.toBeChecked()
      await expect(summary).toHaveText('0 ranges, 1 selected')

      await drag()
      await selectBudget.root.evaluate((el: HTMLElement) => {
        el.addEventListener('pointermove', event => el.releasePointerCapture(event.pointerId), { once: true })
      })
      await page.mouse.move(end.x, end.y - 1)
      await page.mouse.move(start.x, start.y)
      await page.mouse.up()
      await expect(summary).toHaveText('0 ranges, 1 selected')
      await expect(selectBudget.input).not.toBeChecked()

      const toggles = async () => (await getInteractionEvents(page)).filter(e => e.tone === 'toggle' && e.label === 'Pinned selectable files')
      await drag()
      expect(await toggles()).toHaveLength(0)
      await page.mouse.up()
      await expect(summary).toHaveText('1 ranges, 3 selected')
      await expect(selectAll.input).toBeChecked()
      expect(await toggles()).toHaveLength(1)

      const rows = pinnedTable.locator('tbody tr')
      await rows.first().focus()
      await page.keyboard.down('Shift')
      await page.keyboard.press('ArrowDown')
      await expect(rows.nth(1)).toBeFocused()
      await expect(selectReport.input).not.toBeChecked()
      await expect(summary).toHaveText('1 ranges, 3 selected')
      await page.keyboard.press('Escape')
      await page.keyboard.up('Shift')
      await expect(rows.first()).toBeFocused()
      await expect(selectAll.input).toBeChecked()
      await page.keyboard.press('Shift+ArrowDown')
      await expect(summary).toHaveText('2 ranges, 1 selected')
      await expect(selectSurvey.input).toBeChecked()
      await expect(selectBudget.input).not.toBeChecked()
      await expect(selectReport.input).not.toBeChecked()

      await sort.click()
      await sort.click()
      await lockBudget.click()
      const longList = pinnedSection.getByRole('button', { name: 'Long list' })
      await longList.click()
      await rows.first().focus()
      await page.keyboard.press('Shift+End')
      await expect(pinnedTable.getByRole('row').filter({ hasText: 'File 99' })).toBeFocused()
      await expect(summary).toHaveText('3 ranges, 101 selected')
      await page.keyboard.press('Home')
      await expect(selectBudget.input).not.toBeChecked()
      await expect(selectBudget.input).toBeDisabled()
      await expect(checkboxParts(pinnedTable, 'Select File 0').input).toHaveCount(0)
      await selectAll.root.click()
      await longList.click()
      await lockBudget.click()
      await selectSurvey.root.click()
      await expect(summary).toHaveText('3 ranges, 1 selected')
    })

    // Narrow to 480px so the 802px pinned table scrolls horizontally while keeping checkbox & Name cells fixed.
    await setStageWidth(page, 480)
    await expectNoHorizontalOverflow(stage)
    await expect
      .poll(() => pinnedContainer.evaluate((el) => el.scrollWidth > el.clientWidth + 1))
      .toBe(true)

    const cell0Before = await requireBox(firstRowCells.nth(0))
    const cell1Before = await requireBox(firstRowCells.nth(1))
    const cell2Before = await requireBox(firstRowCells.nth(2))

    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = 140
    })
    await expect(pinnedTable).toHaveAttribute('data-aside', '')

    const cell0After = await requireBox(firstRowCells.nth(0))
    const cell1After = await requireBox(firstRowCells.nth(1))
    const cell2After = await requireBox(firstRowCells.nth(2))
    expect(Math.abs(cell0After.x - cell0Before.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(cell1After.x - cell1Before.x)).toBeLessThanOrEqual(1)
    expect(cell2After.x).toBeLessThan(cell2Before.x - 50)

    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = 0
    })
    await expect(pinnedTable).not.toHaveAttribute('data-aside', /.*/)
    await setStageWidth(page, null)
  })

  await test.step('standalone primitive Table renders caption, current row, numeric align="end" and scrolls cleanly across [720, 360, 240]', async () => {
    await expect(primitiveTable.locator('caption[data-slot="table-caption"]')).toHaveText(
      'Workspace plans and monthly quotas',
    )
    const teamRow = primitiveTable.getByRole('row', { name: /Team/ })
    await expect(teamRow).toHaveAttribute('aria-current', 'true')

    const monthlyHead = primitiveTable.getByRole('columnheader', { name: 'Monthly', exact: true })
    const monthlyCell = teamRow.getByRole('cell', { name: '€ 96', exact: true })
    await expect(monthlyHead).toHaveCSS('text-align', 'end')
    await expect(monthlyCell).toHaveCSS('text-align', 'end')
    await expect(monthlyCell).toHaveCSS('font-variant-numeric', /tabular-nums/)

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      if (width <= 360) {
        await expect
          .poll(() => primitiveContainer.evaluate((el) => el.scrollWidth > el.clientWidth + 1))
          .toBe(true)
        await expect(primitiveContainer).toHaveAttribute('role', 'region')
        await expect(primitiveContainer).toHaveAttribute('tabindex', '0')
        await expect(primitiveContainer).toHaveAttribute('data-shade-end', '')
        // The table scrolls sideways before a column cuts a word in two.
        expect(await primitiveTable.locator('tbody [data-slot="text"]').evaluateAll((cells) => cells.flatMap((cell) => {
          const node = cell.firstChild!
          return [...node.textContent!.matchAll(/[\p{L}\p{N}]+/gu)].filter((word) => {
            const range = document.createRange()
            range.setStart(node, word.index)
            range.setEnd(node, word.index + word[0].length)
            return range.getClientRects().length > 1
          }).map((word) => word[0])
        }))).toEqual([])
      }
    }

    // Horizontal scroll inside narrow 360px container activates start scroll shade without page overflow.
    await setStageWidth(page, 360)
    await primitiveContainer.evaluate((el) => {
      el.scrollLeft = 80
    })
    await expect(primitiveContainer).toHaveAttribute('data-shade-start', '')
    await expectNoHorizontalOverflow(stage)

    await primitiveContainer.evaluate((el) => {
      el.scrollLeft = 0
    })
    await expect(primitiveContainer).not.toHaveAttribute('data-shade-start', /.*/)
    await setStageWidth(page, null)
  })

  await test.step('RTL mirrors columns, numeric alignment and pinned sticky scrolling, and expectResponsiveSweep preserves state across [720, 360, 240]', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    // In RTL, logical start column (Name) renders to the physical right of logical end column (Size).
    const rtlNameHead = await requireBox(defaultTable.getByRole('columnheader', { name: /Name/ }))
    const rtlSizeHead = await requireBox(defaultTable.getByRole('columnheader', { name: 'Size', exact: true }))
    expect(rtlNameHead.x).toBeGreaterThan(rtlSizeHead.x)

    // Numeric `align="end"` keeps logical `text-align: end` and physically aligns text toward the left edge in RTL.
    const rtlMonthlyCell = primitiveTable.getByRole('cell', { name: '€ 96', exact: true })
    await expect(rtlMonthlyCell).toHaveCSS('text-align', 'end')
    const rtlAlignCheck = await rtlMonthlyCell.evaluate((cell) => {
      const range = document.createRange()
      range.selectNodeContents(cell)
      const textRect = range.getBoundingClientRect()
      const cellRect = cell.getBoundingClientRect()
      return { leftGap: textRect.left - cellRect.left, rightGap: cellRect.right - textRect.right }
    })
    expect(rtlAlignCheck.leftGap).toBeLessThan(rtlAlignCheck.rightGap)

    // `pinFirst` pins checkbox and Name cells on the physical right during RTL horizontal scroll.
    await setStageWidth(page, 480)
    await expectNoHorizontalOverflow(stage)
    const rtlRowCells = pinnedTable.locator('tbody tr').first().locator('td')
    const rtlCell0Before = await requireBox(rtlRowCells.nth(0))
    const rtlCell1Before = await requireBox(rtlRowCells.nth(1))
    const rtlCell2Before = await requireBox(rtlRowCells.nth(2))
    expect(rtlCell0Before.x).toBeGreaterThan(rtlCell1Before.x)

    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = -120
    })
    await expect(pinnedTable).toHaveAttribute('data-aside', '')
    const rtlCell0After = await requireBox(rtlRowCells.nth(0))
    const rtlCell1After = await requireBox(rtlRowCells.nth(1))
    const rtlCell2After = await requireBox(rtlRowCells.nth(2))
    expect(Math.abs(rtlCell0After.x - rtlCell0Before.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(rtlCell1After.x - rtlCell1Before.x)).toBeLessThanOrEqual(1)
    expect(rtlCell2After.x).toBeGreaterThan(rtlCell2Before.x + 50)

    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = 0
    })
    await setStageWidth(page, null)
    await setBenchState(page, { dir: 'ltr' })
    await waitFrames(page, 2)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(defaultTable.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending')
        await expect(telemetry).toContainText('sort:name:desc')
        await expect(telemetry).toContainText('widths:kind=140 size=70')
        await expect(groupedGrid.getByRole('columnheader', { name: 'Kind', exact: true })).toHaveCount(0)
        await expect(groupedGrid.locator('tr[data-group] td')).toHaveAttribute('colspan', '2')
        await expect(checkboxParts(pinnedTable, 'Select Survey').input).toBeChecked()
        await expect(checkboxParts(pinnedTable, 'Select all').input).toHaveAttribute('aria-checked', 'mixed')
      },
    })
  })

  assertNoErrors()
})

test.describe('DataTable and Table on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap sort, selection checkbox, DataTableColumnsMenu, horizontal scrolling, 44px touch targets and mobile audit pass in light, dark and RTL', async ({
    page,
    browserName,
  }) => {
    const { stage, assertNoErrors } = await openBench(page, 'data-table')
    const telemetry = stage.getByTestId('data-table-telemetry')

    const defaultTable = stage.getByTestId('default-sort-section').getByRole('table', { name: 'Default files', exact: true })
    const columnsSection = stage.getByTestId('columns-menu-section')
    const groupedGrid = columnsSection.getByRole('treegrid', { name: 'Grouped files', exact: true })
    const pinnedSection = stage.getByTestId('pinned-selection-section')
    const pinnedTable = pinnedSection.getByRole('table', { name: 'Pinned selectable files', exact: true })
    const pinnedContainer = pinnedSection.locator('[data-slot="table-container"]')
    const primitiveContainer = stage.getByTestId('primitive-table-section').locator('[data-slot="table-container"]')

    const pin = stage.getByRole('button', { name: 'Pin Report' })
    await expect(pin.locator('..')).toHaveCSS('opacity', '1')
    await pin.tap()
    await expect(pin).toHaveAttribute('aria-pressed', 'true')

    // Tap sort button on Default files: unsorted -> ascending -> descending.
    const sortName = defaultTable.getByRole('button', { name: 'Sort by Name', exact: true })
    const nameHeader = defaultTable.getByRole('columnheader', { name: /Name/ })
    await sortName.tap()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(await rowOrder(defaultTable)).toEqual(['c', 'a', 'b'])

    await sortName.tap()
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
    expect(await rowOrder(defaultTable)).toEqual(['b', 'a', 'c'])
    await expect(telemetry).toContainText('sort:name:desc')

    // Tap selection checkboxes on Pinned selectable files.
    const selectAll = checkboxParts(pinnedTable, 'Select all')
    const selectReport = checkboxParts(pinnedTable, 'Select Report')
    const selectSurvey = checkboxParts(pinnedTable, 'Select Survey')
    await selectReport.root.tap()
    await expect(selectReport.input).toBeChecked()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'mixed')

    await selectAll.root.tap()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'true')
    await expect(selectSurvey.input).toBeChecked()

    await selectAll.root.tap()
    await expect(selectAll.input).toHaveAttribute('aria-checked', 'false')

    await selectSurvey.root.tap()
    await expect(selectSurvey.input).toBeChecked()
    await expect(telemetry).toContainText('selected:b')

    // Tap DataTableColumnsMenu trigger and toggle Size + Kind columns live.
    await columnsSection.getByRole('button', { name: 'Columns', exact: true }).tap()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const items = menu.getByRole('menuitemcheckbox')
    await expect(items.nth(0)).toHaveAttribute('data-disabled', '')

    await items.nth(2).tap()
    await expect(groupedGrid.getByRole('columnheader', { name: 'Size', exact: true })).toBeVisible()
    await expect(groupedGrid.locator('tr[data-group] td')).toHaveAttribute('colspan', '3')

    await items.nth(1).tap()
    await expect(groupedGrid.getByRole('columnheader', { name: 'Kind', exact: true })).toHaveCount(0)
    await expect(groupedGrid.locator('tr[data-group] td')).toHaveAttribute('colspan', '2')

    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()

    await test.step('dragging a check on touch previews a range, and touch cancellation preserves the previous choice', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      await pinnedTable.scrollIntoViewIfNeeded()
      const summary = pinnedSection.getByTestId('range-summary')
      const touch = await page.context().newCDPSession(page)
      try {
        const from = await center(selectReport.root)
        const to = await center(checkboxParts(pinnedTable, 'Select Budget').root)
        for (const type of ['touchCancel', 'touchEnd'] as const) {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
          await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] })
          await expect(selectReport.input).toBeChecked()
          await expect(summary).toHaveText('0 ranges, 1 selected')
          await touch.send('Input.dispatchTouchEvent', { type, touchPoints: [] })
          if (type === 'touchCancel') await expect(selectReport.input).not.toBeChecked()
        }
      } finally {
        await touch.detach()
      }
      await expect(summary).toHaveText('1 ranges, 3 selected')
      await expect(selectAll.input).toBeChecked()
    })

    // Horizontal table scrolling on mobile keeps pinned column fixed and scrolls primitive Table inside its container.
    await expect
      .poll(() => pinnedContainer.evaluate((el) => el.scrollWidth > el.clientWidth + 1))
      .toBe(true)
    const firstRowCells = pinnedTable.locator('tbody tr').first().locator('td')
    const pin0Before = await requireBox(firstRowCells.nth(0))
    const pin1Before = await requireBox(firstRowCells.nth(1))
    const pin2Before = await requireBox(firstRowCells.nth(2))

    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = 120
    })
    await expect(pinnedTable).toHaveAttribute('data-aside', '')
    expect(Math.abs((await requireBox(firstRowCells.nth(0))).x - pin0Before.x)).toBeLessThanOrEqual(1)
    expect(Math.abs((await requireBox(firstRowCells.nth(1))).x - pin1Before.x)).toBeLessThanOrEqual(1)
    expect((await requireBox(firstRowCells.nth(2))).x).toBeLessThan(pin2Before.x - 50)
    await pinnedContainer.evaluate((el) => {
      el.scrollLeft = 0
    })

    await expect
      .poll(() => primitiveContainer.evaluate((el) => el.scrollWidth > el.clientWidth + 1))
      .toBe(true)
    await expect(primitiveContainer).toHaveAttribute('data-shade-end', '')
    await primitiveContainer.evaluate((el) => {
      el.scrollLeft = 80
    })
    await expect(primitiveContainer).toHaveAttribute('data-shade-start', '')
    await primitiveContainer.evaluate((el) => {
      el.scrollLeft = 0
    })

    // Move focus off buttons before touch target and contrast audits.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTableTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTableTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTableTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
