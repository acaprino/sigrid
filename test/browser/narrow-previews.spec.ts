// Schedule controls, document workflows, attachments, inline notices and chart details must fit their narrow previews.
// The parts are drawn on the showcase's own neutral shell: a theme is chosen only by its chapter (`?view=theme-<id>`),
// and the shell no longer reads `?theme=`.
import { expect, test, type Locator } from 'playwright/test'

test.use({ viewport: { width: 320, height: 760 }, isMobile: true, hasTouch: true })

function clippedButtons(container: Locator) {
  return container.evaluate((node) => {
    const bounds = node.getBoundingClientRect()
    return [...node.querySelectorAll('button')]
      .filter((button) => {
        const rect = button.getBoundingClientRect()
        return rect.left < bounds.left - 0.5 || rect.right > bounds.right + 0.5
      })
      .map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim())
  })
}

test('all schedule views and the new event action are reachable on a narrow phone', async ({ page }) => {
  await page.goto('/?view=assemblies#schedule')
  const schedule = page.getByRole('region', { name: 'Team schedule' })
  const header = schedule.locator('[data-slot="schedule-header"]')
  await expect(header.getByRole('button', { name: 'New event' })).toBeVisible()
  await expect.poll(() => clippedButtons(header)).toEqual([])

  // Narrow, the five views are a menu on the row of the action, and the hours keep their room under the header.
  const views = header.getByRole('combobox', { name: 'Calendar view' })
  const chooseView = async (name: string) => {
    await views.tap()
    await page.getByRole('option', { name }).tap()
    await expect(views).toHaveText(name)
  }
  const viewBox = (await views.boundingBox())!
  const actionBox = (await header.getByRole('button', { name: 'New event' }).boundingBox())!
  expect(Math.abs(viewBox.y + viewBox.height / 2 - (actionBox.y + actionBox.height / 2))).toBeLessThan(2)
  expect((await schedule.locator('[data-slot="schedule-time-scroll"]').boundingBox())!.height).toBeGreaterThanOrEqual(160)
  // An existing all-day event must leave its date's add button reachable.
  const addAllDay = schedule.locator('[data-slot="schedule-all-day-cell"]').first().getByRole('button')
  await addAllDay.tap({ trial: true })
  expect((await addAllDay.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  const done = schedule.locator('[data-slot="schedule-event-done"]').first()
  const checkBox = await done.boundingBox()
  expect(Math.min(checkBox!.width, checkBox!.height)).toBeGreaterThanOrEqual(44)
  const check = done.getByRole('checkbox')
  const initiallyDone = await check.isChecked()
  await done.tap({ position: { x: 4, y: 4 } })
  await expect(check).toBeChecked({ checked: !initiallyDone })
  await check.press('Space')
  await expect(check).toBeChecked({ checked: initiallyDone })
  const handle = schedule.locator('[data-slot="schedule-resize-handle"]').first()
  const duration = Number(await handle.getAttribute('aria-valuenow'))
  expect(duration).toBeGreaterThan(0)
  await handle.press('ArrowDown')
  await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(duration)
  await handle.press('ArrowUp')
  await expect(handle).toHaveAttribute('aria-valuenow', String(duration))
  await chooseView('Agenda')
  await header.getByRole('button', { name: 'New event' }).tap()
  await expect(schedule.getByRole('button', { name: /New event 1/ })).toBeVisible()

  // Timeline: a row for each team, the row of events that name none, and today in sight after the row names.
  await chooseView('Timeline')
  await expect.poll(() => clippedButtons(header)).toEqual([])
  const grid = schedule.getByRole('grid', { name: 'December 2026' })
  await expect(grid.getByRole('rowheader')).toHaveText(['Product', 'Design', 'Engineering', 'Unassigned'])
  const engineering = grid.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Engineering' }) })
  await expect(engineering.getByRole('button', { name: /v2\.4 release window/ })).toBeVisible()
  // A bar a day wide keeps only its dot, and its title stays its name.
  await expect(engineering.getByRole('button', { name: 'Daily standup' })).toBeVisible()
  const todayHeader = grid.locator('[data-slot="schedule-timeline-day"][data-today]')
  await expect(todayHeader).toBeInViewport({ ratio: 0.9 })
  await engineering.getByRole('button', { name: /v2\.4 release window/ }).tap()
  await expect(engineering.getByRole('button', { name: /v2\.4 release window/ })).toHaveAttribute('aria-pressed', 'true')
})

test('the document desk keeps work and focus through touch and keyboard navigation', async ({ page }) => {
  await test.step('search a document on the phone and inspect a source', async () => {
    await page.goto('/?view=assemblies#document-assistant')
    const desk = page.locator('[data-slot="document-assistant"]')
    await desk.getByText('Delivery note').tap()
    const draft = desk.getByRole('textbox')
    await draft.fill('budget')
    await page.getByRole('textbox', { name: 'Additional notes' }).fill('Another budget')
    await expect(draft).toHaveValue('budget')
    await expect(desk.getByRole('checkbox', { name: /Delivery note/ })).not.toBeChecked()
    await expect(desk.getByRole('checkbox', { name: /My notes/ })).not.toBeChecked()
    await desk.getByRole('button', { name: 'Search passages' }).tap()
    await expect(draft).toBeFocused()
    await expect(draft).toBeInViewport()
    const answer = desk.locator('[data-slot="cited-answer"]')
    await expect(answer).toContainText('€4,800')
    await expect(answer).not.toContainText('€320')
    const cite = answer.getByRole('button', { name: /Citation.*Print estimate/ })
    await cite.tap()
    const preview = page.getByRole('dialog', { name: /Print estimate/ })
    await expect(preview).toContainText('including proofs')
    await page.keyboard.press('Escape')
    await expect(preview).toBeHidden()
    await expect.poll(() => clippedButtons(answer)).toEqual([])
  })

  await test.step('review a correction, then withdraw it', async () => {
    await page.goto('/?view=assemblies#revision-review')
    const review = page.locator('[data-slot="revision-review"]')
    await review.getByRole('button', { name: 'Accept' }).first().tap()
    await expect(review.getByText(/Our first edition/)).toContainText('16 May')
    await review.getByRole('button', { name: 'Undo' }).tap()
    await expect(review.getByText(/Our first edition/)).toContainText('14 May')
    await expect.poll(() => clippedButtons(review)).toEqual([])
  })

  await test.step('keep verification still and name it for its field', async () => {
    await page.goto('/?view=assemblies#extraction-review')
    const row = page.locator('[data-slot="extraction-field"]').nth(1)
    const verify = row.getByRole('checkbox', { name: 'Verify Shipping budget' })
    const label = row.locator('[data-slot="checkbox-label"]')
    await label.scrollIntoViewIfNeeded()
    const position = () => label.evaluate(el => {
      const field = el.closest('[data-slot="extraction-field"]')!.getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return [box.left - field.left, box.top - field.top]
    })
    const before = await position()
    await label.tap()
    await expect(verify).toBeChecked()
    await row.getByRole('textbox').fill('€320')
    await expect(verify).not.toBeChecked()
    await expect(row.getByText('Corrected')).toBeVisible()
    expect(await position()).toEqual(before)
  })

  await test.step('keep touch targets separate and return focus from actions at their limits', async () => {
    await page.goto('/?view=components#document-search')
    const prev = (await page.getByRole('button', { name: 'Previous match' }).boundingBox())!
    const next = (await page.getByRole('button', { name: 'Next match' }).boundingBox())!
    expect(next.x - prev.x).toBeGreaterThanOrEqual(44)
    await page.goto('/?view=components#response-branches')
    await page.getByRole('button', { name: 'Next version' }).press('Enter')
    await expect(page.getByRole('button', { name: 'Previous version' })).toBeFocused()
    await page.goto('/?view=components&scheme=dark#model-selector')
    await page.getByRole('radio', { name: /Reader/ }).press('ArrowDown')
    await expect(page.getByRole('button', { name: 'Deep', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Compact context' }).press('Enter')
    await expect(page.getByRole('meter')).toBeFocused()
  })

  await test.step('switch among all four screens without storing private edits in the editor', async () => {
    await page.goto('/builder.html?starter=document-desk')
    await page.waitForFunction(() => localStorage.getItem('sigrid-app-editor-1')?.includes('Document desk'))
    await page.goto('/run.html?host=web&screen=sources')
    const visit = (label: string) => page.getByText(label, { exact: true }).last().tap()
    await page.getByText('Delivery note', { exact: true }).tap()
    await page.getByRole('button', { name: 'Search passages' }).tap()
    await page.getByRole('textbox').fill('Next search')
    await visit('Fields')
    const copies = page.getByRole('textbox', { name: 'Copies' })
    await copies.fill('917')
    await page.locator('[data-slot="checkbox-label"]').first().tap()
    await visit('Revisions')
    await page.getByRole('button', { name: 'Accept' }).first().tap()
    await visit('Privacy')
    await page.getByRole('textbox').first().fill('Private draft')
    await visit('Sources')
    await expect(page.getByRole('textbox')).toHaveValue('Next search')
    await expect(page.locator('[data-slot="cited-answer"]')).toContainText('€4,800')
    await expect(page.getByRole('checkbox', { name: /Delivery note/ })).not.toBeChecked()
    await visit('Fields')
    await expect(copies).toHaveValue('917')
    await expect(page.getByRole('checkbox', { name: 'Verify Copies' })).toBeChecked()
    await visit('Revisions')
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
    await visit('Privacy')
    await expect(page.getByRole('textbox').first()).toHaveValue('Private draft')
    expect(await page.evaluate(() => localStorage.getItem('sigrid-app-editor-1'))).not.toContain('Private draft')
  })
})

test('attachments, toast actions and chart details stay readable on a narrow phone', async ({ page }) => {
  await page.goto('/?view=assemblies#attachments')
  await page.getByRole('button', { name: 'Simulate upload error' }).tap()
  const attachments = page.getByRole('list', { name: 'Attachments', exact: true })
  const cover = attachments.getByRole('listitem').filter({ hasText: 'Cover photo.jpg' })
  const title = cover.getByText('Cover photo.jpg', { exact: true })
  const error = cover.getByText('Upload failed', { exact: true })
  const retry = cover.getByRole('button', { name: 'Try again: Cover photo.jpg' })
  const remove = cover.getByRole('button', { name: 'Remove: Cover photo.jpg' })
  const thumbnail = cover.locator('[data-slot="thumbnail"]')
  const blurred = thumbnail.locator('[data-slot="thumbnail-preview"]')
  await expect(thumbnail).toHaveAttribute('data-thumbnail', 'preview')
  await expect(blurred).toBeVisible()
  await expect(thumbnail.locator('svg')).toHaveCount(0)
  await expect(title).toBeVisible()
  await expect(error).toBeVisible()
  expect(await title.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  const waiting = (await thumbnail.boundingBox())!
  expect(waiting).toMatchObject({ width: 64, height: 64 })
  expect((await retry.boundingBox())!.y).toBeGreaterThanOrEqual(waiting.y + waiting.height)
  await expect.poll(() => clippedButtons(cover)).toEqual([])

  await retry.press('Enter')
  await expect(remove).toBeFocused()
  await expect(thumbnail).toHaveAttribute('data-thumbnail', 'image')
  await expect(thumbnail.locator('[data-slot="thumbnail-image"]')).toBeVisible()
  await expect(blurred).toHaveCount(0)
  expect(await thumbnail.boundingBox()).toMatchObject({ width: waiting.width, height: waiting.height })
  await remove.press('Enter')
  await expect(cover).toHaveCount(0)
  await expect(attachments.getByRole('button', { name: 'Remove: Meeting notes.pdf' })).toBeFocused()

  await page.goto('/?view=components#toasts')
  const preview = page.getByRole('region', { name: 'Live preview' })
  const undo = preview.getByRole('button', { name: 'Undo' }).first()
  await expect(undo).toBeVisible()
  await expect.poll(() => clippedButtons(preview)).toEqual([])
  await undo.tap()
  await preview.getByRole('button', { name: 'In a week' }).tap()

  await page.getByRole('button', { name: 'More examples' }).tap()
  const stack = page.getByRole('status', { name: 'Notices' }).filter({ hasText: 'Changes saved' })
  const olderNotices = stack.getByRole('button', { name: 'Older notices' })
  const undoArchive = stack.getByRole('button', { name: 'Undo archive' })
  await expect(olderNotices).toHaveAttribute('aria-expanded', 'false')
  await expect(undoArchive).toHaveCount(0)
  await olderNotices.tap()
  await expect(olderNotices).toHaveAttribute('aria-expanded', 'true')
  await undoArchive.focus()
  await undoArchive.press('Escape')
  await expect(olderNotices).toBeFocused()
  await expect(olderNotices).toHaveAttribute('aria-expanded', 'false')
  await expect(undoArchive).toHaveCount(0)

  await page.getByRole('button', { name: 'Show a notice' }).tap()
  const liveNotice = page.getByRole('status').filter({ hasText: 'Task completed' })
  await liveNotice.getByRole('button', { name: 'Undo' }).tap()
  await expect(liveNotice).toBeHidden()

  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/?view=assemblies&scheme=light#statistical-charts')
  const revenue = page.getByRole('figure', { name: 'Monthly revenue' })
  const chart = revenue.getByRole('application', { name: 'Monthly revenue' })
  const tick = chart.getByText(/^€16,000$/)
  await expect(tick).toBeVisible()
  const axisLabel = (await tick.boundingBox())!
  const plot = (await chart.boundingBox())!
  expect(axisLabel.x).toBeGreaterThan(plot.x)
  expect(axisLabel.y).toBeGreaterThan(plot.y)
  await expect(chart.getByText('Half-year target')).toBeVisible()
  await expect(revenue.getByRole('listitem')).toHaveText(['Actual revenue', 'Forecast'])
  const colors = await chart.locator('.recharts-line-curve').evaluateAll((paths) => paths.map((path) => getComputedStyle(path).stroke))
  expect(new Set(colors).size).toBe(2)

  await chart.focus()
  await chart.press('ArrowRight')
  const details = revenue.getByRole('status')
  await expect(details).toContainText(/Feb.*Actual revenue.*€10,840\.00.*Forecast/)
  await chart.press('Escape')
  await expect(details).toBeHidden()
  await expect(chart).toBeFocused()

  const donut = page.getByRole('figure', { name: 'June by channel' })
  await expect(donut.getByText(/^€16,000$/)).toBeVisible()
  await expect(donut.getByRole('listitem')).toHaveText(['Direct sales', 'Subscriptions', 'Partners'])
})

test('all layout pattern choices fit in the chapter on a narrow phone', async ({ page }) => {
  await page.goto('/?view=layouts')
  await expect(page.getByRole('heading', { name: 'Layout patterns', exact: true })).toHaveCSS('text-wrap-style', 'balance')
  const pattern = page.locator('#patterns').getByRole('radiogroup', { name: 'Pattern', exact: true })
  const documents = pattern.getByRole('radio', { name: /^Documents/ })
  await expect(documents).toBeVisible()
  await expect.poll(() => pattern.evaluate((node) => {
    const bounds = node.closest('main')!.getBoundingClientRect()
    const rect = node.getBoundingClientRect()
    return rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5
  })).toBe(true)
  await expect.poll(() => clippedButtons(pattern)).toEqual([])
  await documents.tap()
  await expect(documents).toHaveAttribute('aria-checked', 'true')

  await page.goto('/?view=layouts#sidebar-controls')
  const jump = page.getByRole('combobox', { name: /Jump within/ })
  await expect(jump).toBeInViewport({ ratio: 1 })
  await jump.tap()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.goto('/?view=layouts#nav-pages')
  const stack = page.locator('[data-sample="nav-pages"]')
  await stack.getByRole('button', { name: 'Notifications' }).tap()
  const trail = stack.locator('[data-slot="nav-pages-trail"] button').first()
  expect((await trail.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await trail.tap()
  await expect(stack.getByRole('button', { name: 'Notifications' })).toBeVisible()

  await page.goto('/?view=assemblies#heatmap')
  const day = page.locator('button[data-slot="heatmap-cell"]').first()
  await expect.poll(() => day.evaluate((el) => {
    const area = getComputedStyle(el, '::after')
    return Math.min(parseFloat(area.width), parseFloat(area.height))
  })).toBeGreaterThanOrEqual(44)

  await page.goto('/?view=assemblies#swipe-deck')
  const card = page.locator('[data-slot="swipe-deck-card"]').first()
  await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const initial = await card.getAttribute('aria-label')
  await expect(card).toHaveCSS('touch-action', /pinch-zoom/)
  // Start a real drag past the decision threshold, then add a second finger outside the card.
  const rect = (await card.boundingBox())!
  const x = rect.x + rect.width / 2
  const y = rect.y + rect.height / 2
  const input = await page.context().newCDPSession(page)
  const finger = { x: x + 110, y, id: 1 }
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
  await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger] })
  await expect(card).toHaveAttribute('data-toward', 'right')
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger, { x: 10, y, id: 2 }] })
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await input.detach()
  await expect(card).toHaveAttribute('aria-label', initial!)
  await expect(card).toHaveCSS('translate', 'none')
  await card.press('ArrowRight')
  await expect(card).not.toHaveAttribute('aria-label', initial!)
})
