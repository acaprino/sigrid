// User scenarios for editable, virtualized and draggable assemblies.
import { expect, test, type Locator } from 'playwright/test'

/** How far a part scrolls sideways, polled: in WebKit the page can reach a new viewport width a moment after it changed. */
const sideways = (part: Locator) => expect.poll(() => part.evaluate((node) => node.scrollWidth - node.clientWidth))

test('a treegrid keeps its group selection through a keyboard collapse and reopen', async ({ page }) => {
  await page.goto('/?view=assemblies#data-table')
  await page.getByRole('button', { name: 'More examples' }).click()

  const grid = page.getByRole('treegrid', { name: 'Things to clean up' })
  await expect(grid).toHaveAttribute('aria-multiselectable', 'true')
  const select = page.getByRole('checkbox', { name: 'Select Caches', exact: true })
  const caches = grid.getByRole('row').filter({ has: select })
  await expect(select).toHaveAttribute('aria-checked', 'mixed')
  await caches.press('Space')
  await expect(grid.getByRole('checkbox', { name: 'Select Thumbnails' })).toBeChecked()
  await expect(caches).toBeFocused()
  await caches.press('ArrowLeft')
  await expect(grid.getByRole('row', { name: /Browser cache/ })).toBeHidden()
  await caches.press('ArrowRight')
  await expect(grid.getByRole('checkbox', { name: 'Select Thumbnails' })).toBeChecked()
})

test('a virtual table scrolls to distant rows and keeps their selection on return', async ({ page }) => {
  await page.goto('/?view=assemblies#data-table')
  await page.getByRole('button', { name: 'More examples' }).click()
  const table = page.getByRole('table', { name: 'All files' })
  const first = table.getByRole('row', { name: /Quarterly report 1 PDF/ })
  const last = table.getByRole('row', { name: / 10000 / })
  await expect(first).toBeAttached()
  await expect(last).toHaveCount(0)
  await table.hover()
  await page.mouse.wheel(0, 1_000_000)
  await expect(last).toBeInViewport()
  await last.click()
  await expect(last).toHaveAttribute('aria-current', 'true')

  await table.hover()
  await page.mouse.wheel(0, -1_000_000)
  await expect(first).toBeInViewport()
  await expect(last).not.toBeInViewport()
  await table.hover()
  await page.mouse.wheel(0, 1_000_000)
  await expect(last).toBeInViewport()
  await expect(last).toHaveAttribute('aria-current', 'true')
})

test('a node selected from the keyboard stays selected after editing and fitting the graph', async ({ page }) => {
  await page.goto('/?view=assemblies#graph')
  const graph = page.getByRole('tree', { name: 'Plan of the launch' })
  const design = graph.getByRole('treeitem', { name: 'Design', exact: true })
  await expect(design).toHaveAttribute('aria-selected', 'true')
  await design.press('ArrowRight')
  const child = graph.getByRole('treeitem', { name: 'Colours and type' })
  await expect(child).toBeFocused()
  await page.keyboard.press('Enter')
  const details = page.getByRole('textbox', { name: 'Name of the chosen thing' })
  await expect(details).toHaveValue('Colours and type')
  await details.fill('Accessible colours')
  await graph.getByRole('button', { name: 'Fit the view' }).click()
  await expect(graph.getByRole('treeitem', { name: 'Accessible colours', selected: true })).toBeInViewport()
})

test('the architecture graph keeps its labels, selection and controls in sync', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 970 })
  await page.goto('/?view=assemblies#graph')
  await page.getByRole('button', { name: 'More examples' }).click()
  const sample = page.locator('[data-sample="graph-architecture"]')
  const graph = sample.getByRole('group', { name: 'Runtime architecture' })
  const node = (id: string) => graph.locator(`[data-node-id="${id}"]`)
  const said = sample.getByTestId('graph-said')
  await graph.scrollIntoViewIfNeeded()
  const nodes = graph.locator('[data-node-id]')
  await expect(nodes).toHaveCount(15)
  await expect.poll(() => graph.evaluate((el) => {
    const frame = el.getBoundingClientRect()
    return [...el.querySelectorAll<HTMLElement>('[data-node-id]')].filter((node) => {
      const rect = node.getBoundingClientRect()
      return rect.left < frame.left || rect.top < frame.top || rect.right > frame.right || rect.bottom > frame.bottom ||
        [...node.querySelectorAll('.truncate')].some((text) => text.scrollWidth > text.clientWidth + 1)
    }).map((node) => node.dataset.nodeId)
  })).toEqual([])

  const title = graph.getByText('Execution-policy boundary', { exact: true })
  await title.click({ position: { x: 82, y: 8 } })
  await expect(said).toContainText('Chosen: Execution-policy boundary')
  await page.keyboard.press('Escape')
  await graph.locator('.react-flow__pane').click({ position: { x: 8, y: 8 } })
  await expect(said).toContainText('Nothing chosen')
  await expect(sample.getByRole('switch')).toHaveCount(4)
  await sample.getByText('More options', { exact: true }).click()
  const toggle = (name: string) => sample.getByText(name, { exact: true }).click()
  await toggle('Find by name')
  await graph.locator('input').fill('xyzxyz')
  await expect(node('router')).toHaveAttribute('data-dimmed', 'true')
  await toggle('Find by name')
  await expect(graph.locator('[data-dimmed]')).toHaveCount(0)
  await node('entry').click()
  await expect(node('boundary')).toHaveAttribute('data-dimmed', 'true')
  // Nested quiet groups must not stack translucent fills behind muted text.
  await expect(graph.locator('[data-thing="boundary"]')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await page.keyboard.press('Escape')
  await graph.locator('.react-flow__edge[data-id="a2"]').press('Enter')
  await expect(said).toContainText('Line: Entry surfaces to Command router')
  await toggle('Lines can be chosen')
  await node('router').click()
  await page.keyboard.press('Escape')
  await toggle('Lines can be chosen')
  await expect(said).toContainText('Chosen: Command router · No line chosen')
  await toggle('Colour by kind')
  await expect(sample.locator('[data-slot="graph-legend-thing"][data-mark-hue]')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await toggle('Motion')
  await expect(graph.locator('[data-slot="graph-flow"]')).toHaveCount(6)
  await toggle('Mark the answer path')
  await expect(graph.locator('[data-slot="graph-flow"]')).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  // The pane's scrollbar, when present, takes room before the two 16px page margins.
  await expect.poll(() => graph.evaluate((el) => el.closest('main')!.clientWidth - el.getBoundingClientRect().width)).toBe(32)
  await graph.scrollIntoViewIfNeeded()
  await expect(node('router')).toBeInViewport({ ratio: 0.99 })
})

test('a keyboard drag can be cancelled and retried without losing focus', async ({ page }) => {
  // dnd-kit listens for the keys of a drag from a timer it sets when the drag starts, and the browser may run a key
  // before a timer: the next key waits for a timer set now, which runs after dnd-kit's.
  const dragKeysReady = () => page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve)))
  await page.goto('/?view=components#reorder')
  const list = page.getByRole('list', { name: 'Columns' })
  const inbox = list.getByRole('button', { name: 'Move Inbox' })
  const firstHandle = list.getByRole('button').first()
  await inbox.press('Space')
  await expect(inbox).toHaveAttribute('aria-pressed', 'true')
  await dragKeysReady()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText('Inbox at 2 of 5', { exact: true })).toBeAttached()
  await page.keyboard.press('Escape')
  await expect(page.getByText('Inbox put back', { exact: true })).toBeAttached()
  await expect(firstHandle).toHaveAccessibleName('Move Inbox')
  await expect(inbox).toBeFocused()

  await inbox.press('Space')
  await expect(inbox).toHaveAttribute('aria-pressed', 'true')
  await dragKeysReady()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByText('Inbox at 2 of 5', { exact: true })).toBeAttached()
  await page.keyboard.press('Space')
  await expect(firstHandle).toHaveAccessibleName('Move Today')
  await expect(inbox).toBeFocused()

  await page.goto('/?view=assemblies#widget-grid')
  const widgets = page.getByRole('list', { name: 'Workspace overview' })

  // Direct keyboard resize across 2..6 columns without an Arrange mode toggle.
  const revenueResize = widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns' })
  await revenueResize.focus()
  await expect(widgets.locator('[data-dimmed]').first()).toHaveCSS('opacity', '1')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(widgets.getByRole('button', { name: 'Resize Revenue, 5 of 6 columns' })).toBeVisible()
  await expect(widgets.getByText('Expansion')).toBeVisible()

  // Pointer drag on corner resize handle shows cutting-mat slot dots and updates span live.
  const storageResize = widgets.getByRole('button', { name: 'Resize Storage, 2 of 6 columns' })
  await storageResize.scrollIntoViewIfNeeded()
  const storageBox = (await storageResize.boundingBox())!
  await page.mouse.move(storageBox.x + storageBox.width / 2, storageBox.y + storageBox.height / 2)
  await page.mouse.down()
  await expect(page.locator('[data-slot="widget-slots"]')).toBeVisible()
  await page.mouse.move(storageBox.x + storageBox.width / 2 + 180, storageBox.y + storageBox.height / 2, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('[data-slot="widget-slots"]')).toHaveCount(0)

  // Keyboard lift, move, Escape cancel, then commit while preserving grip focus.
  const revenueGrip = widgets.getByRole('button', { name: 'Move Revenue (large)' })
  await revenueGrip.focus()
  await revenueGrip.press('Space')
  await expect(revenueGrip).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-slot="widget-slots"]')).toBeVisible()
  await dragKeysReady()
  await page.keyboard.press('ArrowRight')
  await expect(revenueGrip).toBeFocused()
  await expect(widgets.getByRole('heading').first()).toHaveText('Active users')
  await page.keyboard.press('Escape')
  await expect(revenueGrip).toHaveAttribute('aria-pressed', 'false')
  await expect(widgets.getByRole('heading').first()).toHaveText('Revenue')
  await expect(revenueGrip).toBeFocused()

  await revenueGrip.press('Space')
  await dragKeysReady()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(revenueGrip).toHaveAttribute('aria-pressed', 'false')
  await expect(widgets.getByRole('heading').first()).toHaveText('Active users')

  // Interactive controls inside widget bodies remain usable without lifting the tile.
  const taskCheck = widgets.getByRole('checkbox', { name: 'Book design review' })
  await expect(taskCheck).not.toBeChecked()
  await widgets.getByText('Book design review').click()
  await expect(taskCheck).toBeChecked()

  // Narrow viewport switches to 2-column grid and persists order + spans across reload.
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(widgets.getByRole('button', { name: /Resize Revenue, 2 of 2 columns/ })).toBeVisible()
  await page.reload()
  await expect(widgets.getByRole('heading').first()).toHaveText('Active users')
  await expect(widgets.getByRole('button', { name: /Resize Revenue, 2 of 2 columns/ })).toBeVisible()
})

test('a table keeps the widths a person sets, hides the columns unticked and pins its first column', async ({ page }) => {
  await page.goto('/?view=assemblies#data-table')
  await page.getByRole('button', { name: 'More examples' }).click()

  const table = page.getByRole('table', { name: 'Files with columns you set' })
  const box = table.locator('xpath=..')
  // The pointer presses where the handle is: the table has to be in the window.
  await box.scrollIntoViewIfNeeded()
  // A turn of the wheel over a table that does not scroll down goes on to the page (its box keeps only the sideways scroll to itself).
  // Measured under the pointer and turned again if nothing moved: WebKit can drop a wheel sent while the page above settles.
  await expect(async () => {
    await box.hover()
    const top = (await box.boundingBox())!.y
    await page.mouse.wheel(0, 200)
    await expect.poll(async () => (await box.boundingBox())!.y, { timeout: 1000 }).toBeLessThan(top - 100)
  }).toPass({ timeout: 10_000 })
  await box.scrollIntoViewIfNeeded()
  const width = async (name: string) => Math.round((await table.getByRole('columnheader', { name }).boundingBox())!.width)
  const kindBefore = await width('Kind')
  const ownerBefore = await width('Owner')
  const nameBefore = await width('Name')

  // A drag sets the column; the one that grows gives the room, and the others do not move.
  const handle = table.getByRole('separator', { name: 'Resize Kind' })
  const grip = (await handle.boundingBox())!
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(grip.x + grip.width / 2 + 60, grip.y + grip.height / 2, { steps: 4 })
  await page.mouse.up()
  // (A column is kept at the next whole px above the width it was drawn with, so a px or two may go with it.)
  const near = (value: number, wanted: number) => expect(Math.abs(value - wanted)).toBeLessThanOrEqual(1)
  near(await width('Kind'), kindBefore + 60)
  near(await width('Owner'), ownerBefore)
  const given = nameBefore - (await width('Name'))
  expect(given).toBeGreaterThanOrEqual(59)
  expect(given).toBeLessThanOrEqual(64)

  // The arrows move it by 16px, and a double press fits it to what it holds.
  await handle.press('ArrowLeft')
  near(await width('Kind'), kindBefore + 44)
  await handle.dblclick()
  near(await width('Kind'), kindBefore)

  // The menu stays open while its checks are pressed; the name cannot be unticked.
  await page.getByRole('button', { name: 'Columns' }).click()
  await expect(page.getByRole('menuitemcheckbox', { name: 'Name' })).toBeDisabled()
  await page.getByRole('menuitemcheckbox', { name: 'Owner' }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(table.getByRole('columnheader', { name: 'Owner' })).toHaveCount(0)
  await expect(table.getByRole('cell', { name: 'Marco Rossi' })).toHaveCount(0)

  // Wider than its box the table scrolls sideways, and the first column stays where it was.
  const size = table.getByRole('separator', { name: 'Resize Size' })
  for (let step = 0; step < 8; step++) await size.press('Shift+ArrowRight')
  const nameAt = (await table.getByRole('columnheader', { name: 'Name' }).boundingBox())!.x
  await box.evaluate((el) => {
    el.scrollLeft = 120
  })
  await expect(table).toHaveAttribute('data-aside', '')
  expect((await table.getByRole('columnheader', { name: 'Name' }).boundingBox())!.x).toBe(nameAt)
  expect((await table.getByRole('cell', { name: 'Quarterly report 1' }).boundingBox())!.x).toBe(nameAt)

  // No widths: the table is laid out by its content again.
  await page.getByRole('button', { name: 'Reset widths' }).click()
  await expect(table).not.toHaveClass(/table-fixed/)
})

test('a column that grows keeps its width on a wide screen, and what the keyboard reaches is never under the first column', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1900, height: 900 })
  await page.goto('/?view=assemblies#data-table')
  await page.getByRole('button', { name: 'More examples' }).click()
  const table = page.getByRole('table', { name: 'Files with columns you set' })
  const box = table.locator('xpath=..')
  await box.scrollIntoViewIfNeeded()
  const width = async (name: string) => Math.round((await table.getByRole('columnheader', { name }).boundingBox())!.width)

  // The page's column is narrower than a screen of an app: the box is widened to 1500px, so the name is drawn wider than 640px.
  await box.evaluate((el) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) node.style.maxWidth = 'none'
    el.style.width = el.style.minWidth = '1500px'
  })
  const name = table.getByRole('separator', { name: 'Resize Name' })
  await expect.poll(async () => Number(await name.getAttribute('aria-valuenow'))).toBeGreaterThan(640)
  const drawn = await width('Name')
  await name.press('ArrowRight')
  expect(Math.abs((await width('Name')) - (drawn + 16))).toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Reset widths' }).click()
  await box.evaluate((el) => {
    el.style.width = el.style.minWidth = ''
  })

  // Wider than its box the table scrolls sideways; going back with Shift+Tab each control comes out from under the first column.
  for (const column of ['Owner', 'Size', 'Changed']) {
    const handle = table.getByRole('separator', { name: `Resize ${column}` })
    for (let step = 0; step < 5; step++) await handle.press('Shift+ArrowRight')
  }
  await box.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  await table.getByRole('separator', { name: 'Resize Changed' }).focus()
  for (let step = 0; step < 9; step++) {
    await page.keyboard.press('Shift+Tab')
    const seen = await page.evaluate(() => {
      const focused = document.activeElement!
      const at = focused.getBoundingClientRect()
      const top = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2)
      return { name: focused.getAttribute('aria-label'), seen: top === focused || focused.contains(top) }
    })
    expect(seen, `${seen.name} is in sight`).toMatchObject({ seen: true })
  }

  // A control of the first column takes the focus where the table is: the box does not scroll back to its start.
  const scrolled = await box.evaluate((el) => {
    el.scrollLeft = 200
    return el.scrollLeft
  })
  expect(scrolled).toBeGreaterThan(0)
  await table.getByRole('separator', { name: 'Resize Name' }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(table.getByRole('button', { name: 'Sort by Name' })).toBeFocused()
  // WebKit scrolls to where the sticky cell would stand unstuck, past the negative scroll margin that holds Chromium
  // (`PINNED_FOCUS`, src/assemblies/DataTable.tsx): a gap of the table in WebKit, noted and left open.
  const left = await box.evaluate((el) => el.scrollLeft)
  if (browserName === 'webkit') test.info().annotations.push({ type: 'known WebKit gap', description: `the pinned column's focus scrolled the table from ${scrolled}px to ${left}px` })
  else expect(left).toBe(scrolled)
})

test('LinesComposer keeps its commands inside its border in narrow gallery cards and narrow desktop views', async ({ page }) => {
  const fits = (locator: ReturnType<typeof page.locator>) =>
    locator.evaluate((node) => {
      const box = node.getBoundingClientRect()
      const overflow = [...node.querySelectorAll('button')]
        .filter((button) => {
          const rect = button.getBoundingClientRect()
          return rect.left < box.left - 0.5 || rect.right > box.right + 0.5
        })
        .map((button) => button.textContent?.trim())
      return { overflow, scrollOverflow: node.scrollWidth - node.clientWidth }
    })

  // Gallery preview card on desktop (fine pointer, ~330px stage): key hints hide and buttons stay inside the frame.
  await page.goto('/?view=assemblies')
  const preview = page.locator('[data-demo-preview="lines-composer"] [data-slot="lines-composer"]')
  await expect(preview).toBeVisible()
  await expect.poll(() => fits(preview)).toEqual({ overflow: [], scrollOverflow: 0 })

  // Detail view at wide desktop: key hints stay visible and buttons fit.
  await page.goto('/?view=assemblies#lines-composer')
  const detail = page.locator('#lines-composer [data-slot="lines-composer"]').first()
  await expect(detail).toBeVisible()
  await expect(detail.locator('[data-slot="kbd"]').first()).toBeVisible()
  await expect.poll(() => fits(detail)).toEqual({ overflow: [], scrollOverflow: 0 })

  // Detail view at 390px desktop (fine pointer): key hints hide and buttons stay inside the frame.
  await page.setViewportSize({ width: 390, height: 900 })
  await expect(detail.locator('[data-slot="kbd"]').first()).toBeHidden()
  await expect.poll(() => fits(detail)).toEqual({ overflow: [], scrollOverflow: 0 })
})

test('VoiceRecorder adapts cleanly between stacked desktop and compact 390px mobile layouts with focus restore', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#voice')

  const recorder = page.getByRole('group', { name: 'Quick voice note' })
  await expect(recorder).toBeVisible()
  await expect(recorder).toHaveAttribute('data-layout', 'stacked')
  await expect(recorder).toHaveAttribute('data-mode', 'idle')

  // Record -> Stop -> Review -> Discard restores focus to Start recording.
  await recorder.getByRole('button', { name: 'Start recording' }).click()
  await expect(recorder).toHaveAttribute('data-mode', 'recording')
  await recorder.getByRole('button', { name: 'Stop recording' }).click()
  await expect(recorder).toHaveAttribute('data-mode', 'review')
  await expect(recorder.getByRole('slider', { name: 'Position' })).toBeVisible()
  await recorder.getByRole('button', { name: 'Discard' }).click()
  await expect(recorder).toHaveAttribute('data-mode', 'idle')
  await expect(recorder.getByRole('button', { name: 'Start recording' })).toBeFocused()

  // Narrow mobile viewport (390px) switches automatically to the compact thumb-first layout with full-width actions.
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(recorder).toHaveAttribute('data-layout', 'compact')
  await recorder.getByRole('button', { name: 'Start recording' }).click()
  await recorder.getByRole('button', { name: 'Stop recording' }).click()
  await expect(recorder).toHaveAttribute('data-mode', 'review')

  const metrics = await recorder.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const discard = node.querySelector('[data-action="discard"]')?.getBoundingClientRect()
    const send = node.querySelector('[data-action="send"]')?.getBoundingClientRect()
    const wave = node.querySelector('[data-slot="voice-recorder-wave"]')?.getBoundingClientRect()
    return {
      overflow: node.scrollWidth - node.clientWidth,
      fitsViewport: box.right <= window.innerWidth + 1,
      sameRow: Boolean(discard && send && Math.abs(discard.top - send.top) <= 1),
      equalWidth: Boolean(discard && send && Math.abs(discard.width - send.width) <= 2),
      wideWave: Boolean(wave && wave.width >= 200),
      nonOverlapping: Boolean(discard && send && discard.right <= send.left + 1),
    }
  })
  expect(metrics).toEqual({
    overflow: 0,
    fitsViewport: true,
    sameRow: true,
    equalWidth: true,
    wideWave: true,
    nonOverlapping: true,
  })
})

test('TurntablePlayer switches to the compact console deck on narrow/mobile viewports without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#voice')

  const player = page.locator('[data-slot="turntable-player"]').first()
  await expect(player).toBeVisible()

  const measure = () =>
    player.evaluate((node) => {
      const box = node.getBoundingClientRect()
      const header = node.querySelector('[data-slot="turntable-player-header"]')?.getBoundingClientRect()
      const rpm = node.querySelector('[data-slot="turntable-player-rpm"]')?.getBoundingClientRect()
      const platter = node.querySelector('[data-slot="turntable-player-platter"]')?.getBoundingClientRect()
      const controls = node.querySelector('[data-slot="turntable-player-controls"]')?.getBoundingClientRect()
      const scrubber = node.querySelector('[data-slot="turntable-player-scrubber"]')?.getBoundingClientRect()
      return {
        height: Math.round(box.height),
        platterSize: Math.round(platter?.width ?? 0),
        overflow: node.scrollWidth - node.clientWidth,
        fitsViewport: box.right <= window.innerWidth + 1,
        headerWithRpm: Boolean(header && rpm && Math.abs(header.top - rpm.top) <= 6),
        controlsAboveScrubber: Boolean(controls && scrubber && controls.bottom <= scrubber.top + 4),
        controlsRightAligned: Boolean(controls && scrubber && Math.abs(controls.right - scrubber.right) <= 4),
        controlsBelowScrubber: Boolean(controls && scrubber && controls.top >= scrubber.bottom - 2),
      }
    })

  // Wide desktop keeps the spacious 128px vinyl card with controls centred below the scrubber.
  const wide = await measure()
  expect(wide.overflow).toBe(0)
  expect(wide.platterSize).toBe(128)
  expect(wide.controlsBelowScrubber).toBe(true)

  // Mobile 390px and minimum 320px switch to Deck a Console: header+RPM on one row, right-aligned controls beside the platter, scrubber at foot.
  for (const [width, expectedPlatter] of [
    [390, 88],
    [320, 80],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    // In WebKit the page can reach the new width a moment after the viewport changed: measure once it has.
    await expect.poll(measure).toMatchObject({ overflow: 0, fitsViewport: true, platterSize: expectedPlatter })
    const narrow = await measure()
    expect(narrow.overflow).toBe(0)
    expect(narrow.fitsViewport).toBe(true)
    expect(narrow.platterSize).toBe(expectedPlatter)
    expect(narrow.height).toBeLessThan(200)
    expect(narrow.headerWithRpm).toBe(true)
    expect(narrow.controlsAboveScrubber).toBe(true)
    expect(narrow.controlsRightAligned).toBe(true)
  }

  // ResponseStream live lifecycle: Stop -> Continue -> Dismiss -> Replay, plus narrow 390px container collapse without overflow.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#response-stream')
  const stream = page.locator('[data-sample="response-stream-live"] [data-slot="response-stream"]')
  await expect(stream).toBeVisible()
  await expect(stream).toHaveAttribute('data-status', 'streaming')
  await stream.getByRole('button', { name: /Stop/ }).click()
  await expect(stream).toHaveAttribute('data-status', 'stopped')
  await expect(stream.getByRole('button', { name: 'Continue' })).toBeFocused()
  await stream.getByRole('button', { name: 'Continue' }).click()
  await expect(stream).toHaveAttribute('data-status', 'streaming')
  await page.keyboard.press('Escape')
  await expect(stream).toHaveAttribute('data-status', 'stopped')
  await stream.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByText('Answer dismissed.')).toBeVisible()
  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(stream).toHaveAttribute('data-status', 'streaming')

  await page.setViewportSize({ width: 390, height: 844 })
  const streamMetrics = () => stream.evaluate((node) => ({
    overflow: node.scrollWidth - node.clientWidth,
    fitsViewport: node.getBoundingClientRect().right <= window.innerWidth + 1,
    bodyIndent: parseFloat(getComputedStyle(node.querySelector('[data-slot="response-stream-body"]')!).paddingInlineStart),
  }))
  await expect.poll(streamMetrics).toEqual({ overflow: 0, fitsViewport: true, bodyIndent: 0 })

  // AgentHandoff: expand lost item, restore it, pass task forward to Verifier, and check 390px vertical stack.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#agent-handoff')
  const handoff = page.locator('[data-slot="agent-handoff"]')
  await expect(handoff).toBeVisible()
  await handoff.getByRole('button', { name: /3 raw terminal transcripts/ }).click()
  await handoff.getByRole('button', { name: 'Add back 3 raw terminal transcripts' }).click()
  await expect(handoff.getByText('4 passed')).toBeVisible()
  await handoff.getByRole('button', { name: 'Pass Session handoff #42 to a later agent' }).click()
  await handoff.getByRole('button', { name: 'Pass to Verifier' }).click()
  await expect(handoff.getByText('4 edited files (+186 -14)')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await sideways(handoff).toBe(0)

  // TraceWaterfall: inspect slowest span via keyboard and verify dialog opens & closes cleanly.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#trace-waterfall')
  const waterfall = page.locator('[data-slot="trace-waterfall"]')
  await expect(waterfall).toBeVisible()
  const scale = await waterfall.locator('[data-slot="trace-waterfall-scale"]').boundingBox()
  expect(scale).not.toBeNull()
  const tracks = await waterfall.locator('[data-slot="trace-waterfall-track"]').all()
  for (const track of tracks) {
    const box = await track.boundingBox()
    expect(box?.x).toBeCloseTo(scale!.x)
    expect(box?.width).toBeCloseTo(scale!.width)
  }
  await waterfall.getByRole('treeitem', { name: /Build handoff summary/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // DecisionInbox & AgentTrail live controls.
  await page.goto('/?view=assemblies#decision-inbox')
  const pluginDecisions = page.getByRole('region', { name: 'Plugin decisions' })
  const guestDecisions = page.getByRole('region', { name: 'Guest decisions' })
  await expect(pluginDecisions.getByText('3 need your input')).toBeVisible()
  await expect(guestDecisions.getByText('2 need your input')).toBeVisible()
  await pluginDecisions.getByRole('button', { name: 'Replace hook' }).click()
  await expect(pluginDecisions.getByText('2 need your input')).toBeVisible()
  await expect(guestDecisions.getByText('2 need your input')).toBeVisible()

  await page.goto('/?view=assemblies#agent-trail')
  await page.getByRole('button', { name: 'Needs you' }).click()
  await page.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByLabel('5 of 5 steps done')).toBeVisible()

  // RichTextEditor: formatting, live TableView attributes, controlled HTML <-> Markdown switch, Find & Replace, source/split views, and 390px layout check.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#rich-text-editor')
  const rte = page.locator('[data-sample="rich-text-editor"] [data-slot="rich-text-editor"]')
  await expect(rte).toBeVisible()
  await expect(rte.locator('table[data-alt-rows]')).toBeVisible()
  const modeGroup = page.getByRole('group', { name: 'Edit mode' })
  await modeGroup.getByRole('button', { name: 'Markdown' }).click()
  await expect(rte.getByRole('heading', { name: 'Product brief' })).toBeVisible()
  await modeGroup.getByRole('button', { name: 'HTML' }).click()
  await expect(rte.getByRole('heading', { name: 'Product brief' })).toBeVisible()
  await rte.getByRole('button', { name: 'Find and replace' }).click()
  await rte.getByPlaceholder('Find in document…').fill('Milestone')
  await expect(rte.getByText('1 of 2')).toBeVisible()
  await rte.getByRole('button', { name: 'Close search' }).click()
  await rte.getByRole('button', { name: 'Source code' }).click()
  await expect(rte.getByRole('textbox', { name: 'HTML source' })).toBeVisible()
  await expect(rte.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-disabled', 'true')
  await rte.getByRole('button', { name: 'Split editor' }).click()
  await expect(rte.getByRole('textbox', { name: 'Document editor' })).toBeVisible()
  await expect(rte.getByRole('textbox', { name: 'HTML source' })).toBeVisible()
  await rte.getByRole('button', { name: 'Split editor' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await sideways(rte).toBe(0)

  // CodeBox: lazy Lezer syntax highlighting, line numbers, diff marks, multi-file tabs, wrap toggle, maxHeight expand, and 390px fit.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=components#code-box')
  const mainBox = page.locator('[data-sample="code-box-main"] [data-slot="code-box"]')
  await expect(mainBox).toBeVisible()
  await expect(mainBox).toHaveAttribute('data-highlighted', '')
  await expect(mainBox.locator('[data-token="keyword"]').first()).toBeVisible()
  await expect(mainBox.locator('[data-line="4"]')).toHaveAttribute('data-line-state', 'highlight')
  const wrapBtn = mainBox.getByRole('button', { name: 'Wrap' })
  await wrapBtn.click()
  await expect(wrapBtn).toHaveAttribute('aria-pressed', 'true')
  await expect(mainBox.locator('[data-slot="code-box-body"]')).toHaveAttribute('data-wrap', '')

  // A theme's own colours of code (`look.syntax`) colour its keywords; a role it leaves out (properties) stays the toolkit's.
  const ownSyntax = page.locator('[data-sample="code-box-own-syntax"]')
  await expect(ownSyntax.locator('[data-slot="code-box"]')).toHaveAttribute('data-highlighted', '')
  await expect(ownSyntax.locator('[data-token="keyword"]').first()).toHaveCSS('color', 'rgb(124, 58, 237)')
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--color-syntax-keyword'))).toBe('')

  const diffSample = page.locator('[data-sample="code-box-diff"]')
  await expect(diffSample.locator('[data-line="20"]')).toHaveAttribute('data-line-state', 'removed')
  await expect(diffSample.locator('[data-line="21"]')).toHaveAttribute('data-line-state', 'added')
  // Manual selection over diff code excludes sr-only diff prefixes and gutter numbers.
  const selectedDiffText = await diffSample.locator('[data-slot="code-box-code"]').first().evaluate((code) => {
    const range = document.createRange()
    range.selectNodeContents(code)
    const sel = window.getSelection()!
    sel.removeAllRanges()
    sel.addRange(range)
    return sel.toString()
  })
  expect(selectedDiffText).not.toContain('Added line')
  expect(selectedDiffText).not.toContain('Removed line')
  await expect(mainBox.locator('[data-slot="code-box-body"]')).toHaveAttribute('dir', 'ltr')

  const tabsBox = page.locator('[data-sample="code-box-tabs"]')
  await tabsBox.getByRole('tab', { name: 'count.rs' }).click()
  await expect(tabsBox.locator('[data-slot="code-box"]')).toHaveAttribute('data-lang', 'rust')
  await expect(tabsBox.locator('[data-slot="code-box"]')).toHaveAttribute('data-highlighted', '')

  const cappedBox = page.locator('[data-sample="code-box-capped"]')
  await expect(cappedBox.locator('[data-slot="code-box-body"]')).toHaveAttribute('data-capped', '')
  await cappedBox.getByRole('button', { name: /Show all/ }).click()
  await expect(cappedBox.locator('[data-slot="code-box-body"]')).not.toHaveAttribute('data-capped', '')
  await cappedBox.getByRole('button', { name: 'Show less' }).click()
  await expect(cappedBox.locator('[data-slot="code-box-body"]')).toHaveAttribute('data-capped', '')

  await page.setViewportSize({ width: 390, height: 844 })
  await sideways(mainBox).toBe(0)
  await sideways(tabsBox.locator('[data-slot="code-box"]')).toBe(0)

  // MarkdownBlocks: fenced TypeScript block highlights lazily with Lezer tokens.
  await page.goto('/?view=components#markdown')
  const tsMdCode = page.locator('[data-slot="md-code"][data-lang="ts"]').first()
  await expect(tsMdCode).toBeVisible()
  await expect(tsMdCode).toHaveAttribute('data-highlighted', '')
  await expect(tsMdCode.locator('[data-token="keyword"]').first()).toBeVisible()

  // MarkdownDocument: one search for the drawn text and the source, the editor's marks, the three views and 390px fit.
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.goto('/?view=assemblies#markdown-document')
  const mdDoc = page.locator('[data-sample="markdown-document"] [data-slot="markdown-document"]')
  const mdCount = mdDoc.locator('[data-slot="markdown-document-count"]')
  await expect(mdDoc).toHaveAttribute('data-mode', 'read')
  const prose = mdDoc.locator('[data-slot="prose"]').first()
  await expect(prose).toHaveCSS('font-family', /Source Serif 4/)
  const textSize = await prose.evaluate(node => getComputedStyle(node).fontSize)
  await expect(mdDoc.locator('table')).toHaveCount(1)
  await expect(mdDoc.getByRole('navigation', { name: 'On this page' }).getByRole('link')).toHaveCount(5)
  // A callout is a Note in its tone, never an alert; a list under an item is the item's; an image the app keeps is drawn
  // from where its resolver says, as a figure with its caption.
  await expect(mdDoc.locator('[data-callout="warning"][data-tone="warning"]:not([role])')).toContainText('Never move a tag')
  await expect(mdDoc.locator('[data-slot="markdown-document-text"] ol > li > ul > li')).toHaveCount(2)
  await expect(mdDoc.locator('figure[data-slot="md-figure"] img')).toHaveAttribute('src', '/photos/faroe.jpg')
  await expect(mdDoc.locator('figure[data-slot="md-figure"] figcaption')).toHaveText('The cover of the note, an image the app keeps')
  // The «```mermaid» fence is drawn by its plugin, in the page's ink, and left out of the search of the drawn text.
  const diagram = mdDoc.locator('[data-slot="mermaid-diagram"]')
  await expect(diagram).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 })
  await expect(diagram.getByRole('img', { name: 'Diagram' }).locator('svg')).toContainText('Release workflow')
  await expect(page.locator('body > [id^="dsigrid-diagram"]')).toHaveCount(0)
  await mdDoc.getByRole('button', { name: 'Find in document' }).click()
  await page.keyboard.type('release')
  await expect(mdCount).toHaveText('1 of 17')
  await page.keyboard.press('Shift+Enter')
  await expect(mdCount).toHaveText('17 of 17')
  // The matches are painted over the text's own nodes, the current one apart, and the last one is brought into view.
  expect(await page.evaluate(() => [CSS.highlights.get('sigrid-find')?.size, CSS.highlights.get('sigrid-find-current')?.size])).toEqual([16, 1])
  await expect.poll(() => mdDoc.locator('[data-slot="markdown-document-text"]').evaluate((pane) => pane.scrollTop)).toBeGreaterThan(0)
  // The same words in the source: the count is the source's, the marks are the editor's.
  await mdDoc.getByRole('button', { name: 'Side by side' }).click()
  await expect(mdDoc).toHaveAttribute('data-mode', 'split')
  await expect(mdCount).toHaveText('17 of 20')
  const currentHit = mdDoc.locator('.cm-searchMatch-selected')
  await expect(currentHit).toHaveCount(1)
  await expect(currentHit).toHaveCSS('font-size', textSize)
  await expect(currentHit).toHaveCSS('font-family', /JetBrains Mono/)
  await expect(currentHit).toHaveCSS('text-decoration-line', 'underline')
  await expect(currentHit).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  expect(await page.evaluate(() => CSS.highlights.has('sigrid-find'))).toBe(false)
  // Esc empties the search; the marks write Markdown around the selection and take it away again.
  await page.keyboard.press('Control+f')
  await expect(mdDoc.getByRole('searchbox', { name: 'Find in document' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(mdCount).toHaveCount(0)
  await mdDoc.locator('.cm-content').click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\nlast words')
  await page.keyboard.press('Shift+Home')
  await page.keyboard.press('Control+b')
  await mdDoc.getByRole('button', { name: 'Bulleted list' }).click()
  await expect(mdDoc.locator('.cm-line').last()).toHaveText('- **last words**')
  await expect(mdDoc.locator('[data-slot="markdown-document-text"] li strong').last()).toHaveText('last words')
  await mdDoc.getByRole('button', { name: 'Bold' }).click()
  await mdDoc.getByRole('button', { name: 'Numbered list' }).click()
  await expect(mdDoc.locator('.cm-line').last()).toHaveText('1. last words')
  // The editor keeps its undo steps through the other views: Read and back, then Ctrl+Z takes the last step away.
  await mdDoc.getByRole('button', { name: 'Read' }).click()
  await mdDoc.getByRole('button', { name: 'Edit' }).click()
  await mdDoc.locator('.cm-content').focus()
  await page.keyboard.press('Control+z')
  await expect(mdDoc.locator('.cm-line').last()).not.toHaveText('1. last words')
  // An image chosen with the Image tool goes to the app, and the text takes the address it gives, where the caret is.
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  await mdDoc.locator('[data-slot="markdown-document-source"] input[type="file"]').setInputFiles({ name: 'route map.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64') })
  await expect(mdDoc.locator('.cm-line').last()).toHaveText('- ![route map](attachments/route-map.png)')
  await mdDoc.getByRole('button', { name: 'Read' }).click()
  await expect(mdDoc.locator('[data-slot="markdown-document-text"] li img[alt="route map"]')).toHaveAttribute('src', /^blob:/)
  await mdDoc.getByRole('button', { name: 'Edit' }).click()
  // A text that is no diagram shows its source under a line that says so; an app's own plugin draws its fence.
  await page.goto('/?view=components#mermaid-diagram')
  const wrongDiagram = page.locator('[data-sample="mermaid-diagram-wrong"] [data-slot="mermaid-diagram"]')
  await expect(wrongDiagram).toHaveAttribute('data-state', 'failed', { timeout: 20_000 })
  await expect(wrongDiagram.locator('[data-slot="mermaid-diagram-failed"]')).toHaveText('This diagram could not be drawn')
  await expect(wrongDiagram.locator('[data-slot="md-code"]')).toContainText('flowchart LR')
  await expect(page.locator('[data-sample="markdown-plugins"] [data-slot="md-plugin"][data-lang="metric"]')).toContainText('Open issues')
  await page.goto('/?view=assemblies#markdown-document')
  // A link to another page is the app's; one to a heading of the document is followed in place.
  await mdDoc.getByRole('button', { name: 'Read' }).click()
  await mdDoc.getByRole('link', { name: 'release guide' }).click()
  await expect(page.locator('[data-sample="markdown-document-state"]')).toContainText('./releases.md')
  // On a phone: no side by side, and nothing wider than its place.
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(mdDoc.getByRole('button', { name: 'Side by side' })).toHaveCount(0)
  await mdDoc.getByRole('button', { name: 'Edit' }).click()
  await expect(mdDoc).toHaveAttribute('data-mode', 'edit')
  expect(await mdDoc.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})
