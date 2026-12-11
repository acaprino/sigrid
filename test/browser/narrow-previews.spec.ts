// Schedule controls, attachments, inline notices and chart details must fit their narrow previews.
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
})
