// Schedule controls, inline notices and chart details must fit their narrow previews.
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
  await page.goto('/?theme=blue-clean&view=assemblies#schedule')
  const schedule = page.getByRole('region', { name: 'Team schedule' })
  const header = schedule.locator('[data-slot="schedule-header"]')
  await expect(header.getByRole('button', { name: 'New event' })).toBeVisible()
  await expect.poll(() => clippedButtons(header)).toEqual([])

  const agenda = header.getByRole('button', { name: 'Agenda' })
  await agenda.tap()
  await expect(agenda).toHaveAttribute('aria-pressed', 'true')
  await header.getByRole('button', { name: 'New event' }).tap()
  await expect(schedule.getByRole('button', { name: /New event 1/ })).toBeVisible()

  // Timeline: a row for each team, the row of events that name none, and today in sight after the row names.
  const timeline = header.getByRole('button', { name: 'Timeline' })
  await timeline.tap()
  await expect(timeline).toHaveAttribute('aria-pressed', 'true')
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

test('toast actions and chart details stay readable on a narrow phone', async ({ page }) => {
  await page.goto('/?theme=blue-clean&view=components#toasts')
  const preview = page.getByRole('region', { name: 'Live preview' })
  const undo = preview.getByRole('button', { name: 'Undo' }).first()
  await expect(undo).toBeVisible()
  await expect.poll(() => clippedButtons(preview)).toEqual([])
  await undo.tap()
  await preview.getByRole('button', { name: 'In a week' }).tap()

  await page.getByRole('button', { name: 'More examples' }).tap()
  await page.getByRole('button', { name: 'Show a notice' }).tap()
  const liveNotice = page.getByRole('status').filter({ hasText: 'Task completed' })
  await liveNotice.getByRole('button', { name: 'Undo' }).tap()
  await expect(liveNotice).toBeHidden()

  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/?view=assemblies&theme=blue-clean&scheme=light#statistical-charts')
  const revenue = page.getByRole('figure', { name: 'Ricavi mensili' })
  const chart = revenue.getByRole('application', { name: 'Ricavi mensili' })
  const tick = chart.getByText(/^16\.000\s€$/)
  await expect(tick).toBeVisible()
  const axisLabel = (await tick.boundingBox())!
  const plot = (await chart.boundingBox())!
  expect(axisLabel.x).toBeGreaterThan(plot.x)
  expect(axisLabel.y).toBeGreaterThan(plot.y)
  await expect(chart.getByText('Obiettivo del semestre')).toBeVisible()
  await expect(revenue.getByRole('listitem')).toHaveText(['Ricavi effettivi', 'Previsione'])
  const colors = await chart.locator('.recharts-line-curve').evaluateAll((paths) => paths.map((path) => getComputedStyle(path).stroke))
  expect(new Set(colors).size).toBe(2)

  await chart.focus()
  await chart.press('ArrowRight')
  const details = revenue.getByRole('status')
  await expect(details).toContainText(/Feb.*Ricavi effettivi.*10\.840,00\s€.*Previsione/)
  await chart.press('Escape')
  await expect(details).toBeHidden()
  await expect(chart).toBeFocused()

  const donut = page.getByRole('figure', { name: 'Ripartizione di giugno' })
  await expect(donut.getByText(/^16\.000\s€$/)).toBeVisible()
  await expect(donut.getByRole('listitem')).toHaveText(['Vendite dirette', 'Abbonamenti', 'Partner'])
})

test('all layout pattern choices fit in the chapter on a narrow phone', async ({ page }) => {
  await page.goto('/?theme=blue-clean&view=layouts')
  const pattern = page.locator('#patterns').getByRole('group', { name: 'Pattern', exact: true })
  const documents = pattern.getByRole('button', { name: 'Documents' })
  await expect(documents).toBeVisible()
  await expect.poll(() => pattern.evaluate((node) => {
    const bounds = node.closest('main')!.getBoundingClientRect()
    const rect = node.getBoundingClientRect()
    return rect.left >= bounds.left - 0.5 && rect.right <= bounds.right + 0.5
  })).toBe(true)
  await expect.poll(() => clippedButtons(pattern)).toEqual([])
  await documents.tap()
  await expect(documents).toHaveAttribute('aria-pressed', 'true')
})
