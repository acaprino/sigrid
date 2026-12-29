// Per-component Playwright E2E suite for `Schedule` (supersedes `test/schedule.test.tsx`: Month navigation intent,
// unscheduled tray, completion checkbox without event selection, HTML5 DnD across Month/Tray/Week/Timeline,
// locale-default vs explicit weekStart, Timeline meta & roving keyboard onSlotSelect, Day timed block line budgets
// and pointer resize preview/pointercancel/Escape/commit, `meta` and the answer to an invitation said by every form of
// an event however narrow, Italian locale & headingLevel={3}, desktop [720, 360, 240] + RTL + responsive sweep, and
// 390px touch mobile audit).
import { expect, test, type Locator } from 'playwright/test'
import { SCHEDULE_EVENT_TYPE } from '../../../src/assemblies/schedule-events'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

type ScheduleBenchLog = {
  nav: string[]
  dateChanges: string[]
  done: { id: string; done: boolean }[]
  selected: string[]
  moves: { id: string; start: string; end: string; allDay: boolean; row?: string | null }[]
  unschedules: string[]
  slots: { date: string; allDay: boolean; row?: string | null; startTime?: string; endTime?: string }[]
  resizes: { id: string; start: string; end: string }[]
  joins: string[]
}

async function readLog(stage: Locator): Promise<ScheduleBenchLog> {
  const raw = await stage.getByTestId('schedule-bench').getAttribute('data-log')
  expect(raw).not.toBeNull()
  return JSON.parse(raw!) as ScheduleBenchLog
}

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/**
 * Drives a complete HTML5 Drag & Drop sequence in real Chrome using a native `DataTransfer` object so tests can
 * verify `SCHEDULE_EVENT_TYPE` payload, intermediate `data-drop-target="true"` during `dragover`, and exact `clientY`.
 */
async function dispatchScheduleDrag(
  source: Locator,
  target: Locator,
  options: {
    clientY?: number
    onDragOver?: () => Promise<void>
  } = {},
): Promise<string> {
  const page = source.page()
  const srcHandle = await source.elementHandle()
  const dstHandle = await target.elementHandle()
  expect(srcHandle).not.toBeNull()
  expect(dstHandle).not.toBeNull()
  const dt = await page.evaluateHandle(() => new DataTransfer())
  try {
    const payload = await page.evaluate(
      ([src, transfer, mime]) => {
        src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: transfer }))
        return transfer.getData(mime)
      },
      [srcHandle!, dt, SCHEDULE_EVENT_TYPE] as const,
    )
    await page.evaluate(
      ([dst, transfer, y]) => {
        dst.dispatchEvent(
          new DragEvent('dragover', {
            bubbles: true,
            cancelable: true,
            dataTransfer: transfer,
            ...(y !== undefined ? { clientY: y } : {}),
          }),
        )
      },
      [dstHandle!, dt, options.clientY] as const,
    )
    if (options.onDragOver) await options.onDragOver()
    await page.evaluate(
      ([src, dst, transfer, y]) => {
        dst.dispatchEvent(
          new DragEvent('drop', {
            bubbles: true,
            cancelable: true,
            dataTransfer: transfer,
            ...(y !== undefined ? { clientY: y } : {}),
          }),
        )
        src.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: transfer }))
      },
      [srcHandle!, dstHandle!, dt, options.clientY] as const,
    )
    return payload
  } finally {
    await dt.dispose()
    await srcHandle?.dispose()
    await dstHandle?.dispose()
  }
}

/**
 * Verifies 44px touch targets on coarse-pointer viewports across visible buttons, comboboxes, and Ark Checkbox
 * controls (`[data-slot="checkbox-control"]`, excluding Ark's visually-hidden 1x1 `<input type="checkbox">`).
 */
async function expectScheduleTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [role="combobox"], [data-slot="checkbox-control"]:not([data-disabled])',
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
        const name =
          el.getAttribute('aria-label') ||
          el.closest('[data-slot="checkbox"]')?.querySelector('input')?.getAttribute('aria-label') ||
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

test('Schedule navigation, unscheduled tray, done checkbox, HTML5 DnD, weekStart, timeline, day resize, locale and resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'schedule', { fullscreen: true })
  const schedule = stage.locator('[data-slot="schedule"]')
  const viewsGroup = schedule.getByRole('group', { name: 'Calendar view', exact: true })

  await test.step('Month view calls onNavigate without mutating controlled date, renders unscheduled tray, and completes Review without selecting', async () => {
    await expect(schedule.getByRole('heading', { name: 'December 2026', level: 2, exact: true })).toBeVisible()

    // Header arrows and Today report navigation intent without changing controlled date or calling onDateChange.
    await schedule.getByRole('button', { name: 'Previous month', exact: true }).click()
    await schedule.getByRole('button', { name: 'Next month', exact: true }).click()
    await schedule.getByRole('button', { name: 'Today', exact: true }).click()
    await expect(
      schedule.locator('[data-slot="schedule-month"]').getByRole('button', { name: 'Tuesday, December 1, 2026', exact: true }),
    ).toHaveText('Dec 1')

    const navLog = await readLog(stage)
    expect(navLog.nav).toEqual(['previous', 'next', 'today'])
    expect(navLog.dateChanges).toEqual([])
    await expect(schedule.getByRole('heading', { name: 'December 2026', level: 2, exact: true })).toBeVisible()

    // A day answers the pointer and the press, today and a day of another month as the others do.
    for (const day of ['[aria-current="date"]', '.text-ink-mute', '.font-medium']) {
      const button = schedule.locator(`[data-slot="schedule-month"] button.rounded-full${day}`).first()
      const fill = () => button.evaluate((el) => getComputedStyle(el).backgroundColor)
      const rest = await fill()
      await button.hover()
      const hover = await fill()
      await page.mouse.down()
      const press = await fill()
      await page.mouse.move(0, 0)
      await page.mouse.up()
      expect(new Set([rest, hover, press]).size, `${day}: rest, hover and press`).toBe(3)
    }
    // What can be dragged shows the hand (a schedule only to read keeps the arrow).
    await expect(schedule.locator('[draggable="true"]').first()).toHaveCSS('cursor', 'grab')

    // Unscheduled tray under the view lists Draft budget.
    const tray = schedule.getByRole('group', { name: 'No date', exact: true })
    await expect(tray.getByRole('button', { name: 'Draft budget', exact: true })).toBeVisible()

    // Ticking Complete Review fires onEventDoneChange(review, true) without selecting Review.
    const completeReviewInput = schedule.getByRole('checkbox', { name: 'Complete Review', exact: true })
    await expect(completeReviewInput).not.toBeChecked()
    await completeReviewInput.locator('..').click()
    await expect(completeReviewInput).toBeChecked()

    const doneLog = await readLog(stage)
    expect(doneLog.done).toEqual([{ id: 'review', done: true }])
    expect(doneLog.selected).toEqual([])
  })

  await test.step('Month view HTML5 DnD schedules tray item onto day, unschedules dated event onto tray with drop target mark, and ignores tray->tray drop', async () => {
    const tray = schedule.getByRole('group', { name: 'No date', exact: true })
    const trayItem = tray.getByRole('button', { name: 'Draft budget', exact: true })
    const day10 = schedule.locator('[data-slot="schedule-month-day"][data-date="2026-12-10"]')

    // Tray item dropped onto Month day 2026-12-10 schedules it all-day.
    const movedId = await dispatchScheduleDrag(trayItem, day10, {
      onDragOver: async () => {
        await expect(day10).toHaveAttribute('data-drop-target', 'true')
      },
    })
    expect(movedId).toBe('draft')
    await expect(day10).not.toHaveAttribute('data-drop-target', 'true')
    expect((await readLog(stage)).moves).toEqual([
      { id: 'draft', start: '2026-12-10', end: '2026-12-10', allDay: true },
    ])

    // Dated Review dropped onto tray marks tray as drop target and fires onEventUnschedule without calling onEventMove.
    const reviewBtn = schedule.getByRole('button', { name: 'Review', exact: true })
    const unschedId = await dispatchScheduleDrag(reviewBtn, tray, {
      onDragOver: async () => {
        await expect(tray).toHaveAttribute('data-drop-target', 'true')
      },
    })
    expect(unschedId).toBe('review')
    await expect(tray).not.toHaveAttribute('data-drop-target', 'true')
    const afterUnsched = await readLog(stage)
    expect(afterUnsched.unschedules).toEqual(['review'])
    expect(afterUnsched.moves).toHaveLength(1)

    // Tray item dropped back onto tray is a no-op.
    await dispatchScheduleDrag(trayItem, tray)
    const afterSelfDrop = await readLog(stage)
    expect(afterSelfDrop.unschedules).toHaveLength(1)
    expect(afterSelfDrop.moves).toHaveLength(1)
  })

  await test.step('Week view drops tray item on 2026-12-04 hourly slot and respects default Sunday vs explicit Monday weekStart', async () => {
    await viewsGroup.getByRole('button', { name: 'Week', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'week')

    const tray = schedule.getByRole('group', { name: 'No date', exact: true })
    const trayItem = tray.getByRole('button', { name: 'Draft budget', exact: true })
    const colDec4 = schedule.locator('[data-slot="schedule-day-column"][data-date="2026-12-04"]')
    const colTop = await colDec4.evaluate((el) => el.getBoundingClientRect().top)

    await dispatchScheduleDrag(trayItem, colDec4, { clientY: colTop })
    const weekLog = await readLog(stage)
    expect(weekLog.moves.at(-1)).toEqual({
      id: 'draft',
      start: '2026-12-04T00:00',
      end: '2026-12-04T01:00',
      allDay: false,
    })

    // Locale en-US starts week on Sunday (2026-11-29); weekStart={1} shifts first column to Monday (2026-11-30).
    const firstColumn = schedule.locator('[data-slot="schedule-day-column"]').first()
    await expect(firstColumn).toHaveAttribute('data-date', '2026-11-29')
    const mondayBtn = stage.getByRole('button', { name: 'Monday start', exact: true })
    await mondayBtn.click()
    await expect(firstColumn).toHaveAttribute('data-date', '2026-11-30')
    await mondayBtn.click()
    await expect(firstColumn).toHaveAttribute('data-date', '2026-11-29')

    // Workweek 5d filters Week view to the 5 Mon–Fri columns (2026-11-30 .. 2026-12-04).
    const workweekBtn = stage.getByRole('button', { name: 'Workweek 5d', exact: true })
    await workweekBtn.click()
    await expect(schedule.locator('[data-slot="schedule-day-column"]')).toHaveCount(5)
    await expect(schedule.locator('[data-slot="schedule-day-column"]').first()).toHaveAttribute('data-date', '2026-11-30')
    await expect(schedule.locator('[data-slot="schedule-day-column"]').last()).toHaveAttribute('data-date', '2026-12-04')
    await workweekBtn.click()
    await expect(schedule.locator('[data-slot="schedule-day-column"]')).toHaveCount(7)

    // Year view renders 12 mini-months and drills month header -> Month view and day cell -> Day view.
    await viewsGroup.getByRole('button', { name: 'Year', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'year')
    await expect(schedule.locator('[data-slot="schedule-year-month"]')).toHaveCount(12)
    await expect(schedule.getByRole('button', { name: 'Previous year', exact: true })).toBeVisible()
    await expect(schedule.getByRole('button', { name: 'Next year', exact: true })).toBeVisible()
    await schedule.locator('[data-slot="schedule-year-month-trigger"]', { hasText: 'December' }).click()
    await expect(schedule).toHaveAttribute('data-view', 'month')
    await viewsGroup.getByRole('button', { name: 'Year', exact: true }).click()
    await schedule.locator('[data-slot="schedule-year-day"][data-date="2026-12-03"]').click()
    await expect(schedule).toHaveAttribute('data-view', 'day')
  })

  await test.step('Timeline view renders bar meta, roving keyboard onSlotSelect (including RTL arrow reversal), and tray drop onto row cell', async () => {
    await viewsGroup.getByRole('button', { name: 'Timeline', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'timeline')

    // Bar displays and announces title with meta (`Offsite, Harbour house`).
    const offsiteBar = schedule.getByRole('button', { name: 'Offsite, Harbour house', exact: true })
    await expect(offsiteBar).toBeVisible()
    await expect(offsiteBar.getByText('Harbour house', { exact: true })).toBeVisible()

    // A bar a day wide writes its title beside itself, up to the next bar, and a press on those words opens the event.
    const reviewBar = schedule.getByRole('button', { name: 'Review', exact: true })
    const beside = reviewBar.locator('[data-slot="schedule-span-bar-beside"]')
    await expect(beside).toBeVisible()
    await expect(beside).toHaveText('Review')
    await expect(reviewBar.locator('[data-slot="schedule-span-bar-title"]')).toBeHidden()
    const besideBox = (await beside.boundingBox())!
    const reviewBox = (await reviewBar.boundingBox())!
    expect(besideBox.x).toBeGreaterThanOrEqual(reviewBox.x + reviewBox.width - 1)
    await beside.click()
    expect((await readLog(stage)).selected.at(-1)).toBe('review')
    await expect(offsiteBar.locator('[data-slot="schedule-span-bar-beside"]')).toBeHidden()

    // Roving keyboard navigation across timeline cells and Enter / Space activation of onSlotSelect.
    const currentCell = schedule.locator('[data-slot="schedule-timeline-cell"][tabindex="0"]')
    await expect(currentCell).toHaveAttribute('data-date', '2026-12-03')
    await currentCell.focus()
    await page.keyboard.press('ArrowRight')
    await expect(currentCell).toHaveAttribute('data-date', '2026-12-04')
    await expect(currentCell).toBeFocused()

    await page.keyboard.press('Enter')
    expect((await readLog(stage)).slots).toEqual([{ date: '2026-12-04', allDay: true, row: 'team' }])
    await page.keyboard.press('Space')
    expect((await readLog(stage)).slots).toHaveLength(2)

    // Dropping tray item onto row `team`, date `2026-12-20` includes `row: 'team'`.
    const tray = schedule.getByRole('group', { name: 'No date', exact: true })
    const trayItem = tray.getByRole('button', { name: 'Draft budget', exact: true })
    const targetCell = schedule.locator(
      '[data-slot="schedule-timeline-row"][data-row="team"] [data-slot="schedule-timeline-cell"][data-date="2026-12-20"]',
    )
    await dispatchScheduleDrag(trayItem, targetCell, {
      onDragOver: async () => {
        await expect(targetCell).toHaveAttribute('data-drop-target', 'true')
      },
    })
    await expect(targetCell).not.toHaveAttribute('data-drop-target', 'true')
    expect((await readLog(stage)).moves.at(-1)).toEqual({
      id: 'draft',
      start: '2026-12-20',
      end: '2026-12-20',
      allDay: true,
      row: 'team',
    })

    // RTL reverses Timeline horizontal arrow navigation (ArrowLeft advances to 2026-12-05).
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await currentCell.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(currentCell).toHaveAttribute('data-date', '2026-12-05')
    await expect(currentCell).toBeFocused()
    await setBenchState(page, { dir: 'ltr' })
  })

  await test.step('WordsProvider it-IT localizes heading to dicembre 2026 and explicit locale + headingLevel={3} renders h3 December 2026', async () => {
    await viewsGroup.getByRole('button', { name: 'Month', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'month')

    const italianBtn = stage.getByRole('button', { name: 'Italian locale', exact: true })
    const h3Btn = stage.getByRole('button', { name: 'Heading h3', exact: true })

    await italianBtn.click()
    await expect(schedule.getByRole('heading', { name: /dicembre 2026/i, level: 2 })).toBeVisible()

    // Explicit `locale="en-US"` overrides `WordsProvider locale="it-IT"` and `headingLevel={3}` renders an h3.
    await h3Btn.click()
    await expect(schedule.getByRole('heading', { name: 'December 2026', level: 3, exact: true })).toBeVisible()

    await h3Btn.click()
    await italianBtn.click()
    await expect(schedule.getByRole('heading', { name: 'December 2026', level: 2, exact: true })).toBeVisible()
  })

  await test.step('Day view timed blocks expose data-lines [1,2,2,3], render meta, and pointer resize handles pointercancel/Escape rollback and pointerup commit', async () => {
    const timedBtn = stage.getByRole('button', { name: 'Timed day', exact: true })
    await timedBtn.click()
    await expect(schedule).toHaveAttribute('data-view', 'day')
    await expect(schedule.getByRole('button', { name: 'Today', exact: true })).toBeDisabled()
    await expect(schedule.getByRole('button', { name: 'Previous day', exact: true })).toBeVisible()
    await expect(schedule.getByRole('button', { name: 'Next day', exact: true })).toBeVisible()

    const blocks = schedule.locator('[data-slot="schedule-time-block"]')
    await expect(blocks).toHaveCount(4)
    expect(await blocks.evaluateAll((els) => els.map((el) => el.getAttribute('data-lines')))).toEqual([
      '1',
      '2',
      '2',
      '3',
    ])
    await expect(blocks.nth(1)).toContainText('Room 2')
    await expect(blocks.nth(2)).toContainText('Lab A')
    await expect(blocks.nth(3)).toContainText('Quiet')
    await expect(blocks.nth(3).locator('[data-slot="avatar-group"]')).toBeVisible()
    await blocks.nth(3).locator('[data-slot="schedule-event-join"]').click()
    expect((await readLog(stage)).joins).toEqual(['t90'])

    // Opt-in Day panel inspects the upcoming event (Deep work at 13:00 when nowMinutes=12:30) with participants & join.
    const dayPanelBtn = stage.getByRole('button', { name: 'Day panel', exact: true })
    await dayPanelBtn.click()
    const panel = schedule.locator('[data-slot="schedule-day-panel"]')
    await expect(panel).toBeVisible()
    await expect(panel).toContainText('Up next')
    await expect(panel).toContainText('Deep work')
    await expect(panel).toContainText('Participants (2)')
    await expect(panel).toContainText('Ada Lovelace')
    await panel.locator('[data-slot="schedule-event-join"]').click()
    expect((await readLog(stage)).joins).toEqual(['t90', 't90'])
    await dayPanelBtn.click()
    await expect(panel).toBeHidden()

    const handle = blocks.nth(0).getByRole('separator')
    await expect(handle).toHaveAttribute('aria-valuenow', '30')
    const handleBox = await requireBox(handle)
    const hx = handleBox.x + handleBox.width / 2
    const hy = handleBox.y + handleBox.height / 2

    // Preview resize -> pointercancel rollback -> trailing pointerup must never commit cancelled edit.
    const activePointerIdPromise = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          window.addEventListener('pointerdown', (ev) => resolve(ev.pointerId), { once: true, capture: true })
        }),
    )
    await page.mouse.move(hx, hy)
    await page.mouse.down()
    const activePointerId = await activePointerIdPromise
    await page.mouse.move(hx, hy + 56, { steps: 4 })
    await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(30)
    await page.evaluate((id) => {
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id }))
    }, activePointerId)
    await page.mouse.up()
    await expect(handle).toHaveAttribute('aria-valuenow', '30')
    expect((await readLog(stage)).resizes).toHaveLength(0)

    // Preview resize -> Escape rollback does not commit.
    await page.mouse.move(hx, hy)
    await page.mouse.down()
    await page.mouse.move(hx, hy + 56, { steps: 4 })
    await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(30)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(handle).toHaveAttribute('aria-valuenow', '30')
    expect((await readLog(stage)).resizes).toHaveLength(0)

    // Preview resize -> pointerup commits onEventResize once.
    await page.mouse.move(hx, hy)
    await page.mouse.down()
    await page.mouse.move(hx, hy + 56, { steps: 4 })
    await expect.poll(async () => Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(30)
    await page.mouse.up()

    const resizeLog = await readLog(stage)
    expect(resizeLog.resizes).toHaveLength(1)
    expect(resizeLog.resizes[0]).toEqual({
      id: 't30',
      start: '2026-12-03T09:00',
      end: '2026-12-03T10:30',
    })
    await expect(handle).toHaveAttribute('aria-valuenow', '90')

    await stage.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'month')
  })

  await test.step('every form of an event says its meta and the answer to an invitation, drawn where there is room and always in its text', async () => {
    const WAITING = '[data-slot="schedule-event-response"] [data-icon="waiting"]'
    await stage.getByRole('button', { name: 'Invitations', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'week')
    const blockOf = (title: string) => schedule.locator('[data-slot="schedule-time-block-trigger"]', { hasText: title })
    const drawnWidth = async (inside: Locator, text: string) => (await requireBox(inside.getByText(text, { exact: true }))).width

    // Half an hour in a Week column: no room for the words, and a mark of its own shape for each answer.
    for (const [title, said, icon] of [
      ['Stand-up', 'Zoom', null],
      ['Vendor demo', 'Maybe', 'help'],
      ['Budget call', 'Not answered · Room 2', 'waiting'],
      ['Hiring panel', 'Declined · Lab A', 'close'],
    ] as const) {
      const block = blockOf(title)
      await expect(block).toHaveAccessibleName(new RegExp(`^${title}.*${said}`))
      expect(await drawnWidth(block, said), `${title}: the words are only heard`).toBeLessThanOrEqual(1)
      await expect(block.locator('[data-slot="schedule-event-response"]')).toHaveCount(icon ? 1 : 0)
      if (!icon) continue
      const mark = await requireBox(block.locator(`[data-slot="schedule-event-response"] [data-icon="${icon}"] svg`))
      const box = await requireBox(block)
      expect(mark.width, `${title}: its mark`).toBeGreaterThanOrEqual(14)
      expect(mark.x + mark.width).toBeLessThanOrEqual(box.x + box.width)
    }
    await expect(blockOf('Hiring panel').getByText('Hiring panel', { exact: true })).toHaveCSS('text-decoration-line', 'line-through')
    // The join link takes the second line of an hour, not its detail.
    await expect(blockOf('Critique')).toHaveAccessibleName(/^Critique.*Studio B/)
    await expect(schedule.locator('[data-slot="schedule-span-bar"]')).toHaveAccessibleName(/^Trade fair.*Not answered · Milan/)

    // With the width of Day view the same blocks draw the words.
    await viewsGroup.getByRole('button', { name: 'Day', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'day')
    expect(await drawnWidth(blockOf('Budget call'), 'Not answered · Room 2')).toBeGreaterThan(40)
    expect(await drawnWidth(blockOf('Critique'), 'Studio B')).toBeGreaterThan(20)

    // Month: a row says them all, its mark in sight.
    await viewsGroup.getByRole('button', { name: 'Month', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'month')
    const row = schedule.locator('[data-slot="schedule-event-item"]', { hasText: 'Budget call' })
    await expect(row).toHaveAccessibleName(/Budget call.*Not answered · Room 2/)
    await expect(row.locator(WAITING)).toBeVisible()
    await expect(schedule.locator('[data-slot="schedule-span-bar"]')).toHaveAccessibleName(/^Trade fair.*Not answered · Milan/)

    // Timeline: a bar a day wide has its mark beside it, with its title.
    await viewsGroup.getByRole('button', { name: 'Timeline', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'timeline')
    const fair = schedule.getByRole('button', { name: 'Trade fair, Not answered · Milan', exact: true })
    await expect(fair.locator('[data-slot="schedule-span-bar-beside"]').locator(WAITING)).toBeVisible()

    // Agenda: a row wide enough draws the words, a narrow one keeps them for a screen reader.
    await viewsGroup.getByRole('button', { name: 'Agenda', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'agenda')
    expect(await drawnWidth(row, 'Not answered · Room 2')).toBeGreaterThan(40)
    await setStageWidth(page, 360)
    expect(await drawnWidth(row, 'Not answered · Room 2')).toBeLessThanOrEqual(1)
    await expect(row).toHaveAccessibleName(/Budget call.*Not answered · Room 2/)
    await expect(row.locator(WAITING)).toBeVisible()
    await expectNoHorizontalOverflow(stage)
    await setStageWidth(page, null)

    await stage.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(schedule).toHaveAttribute('data-view', 'month')
  })

  await test.step('desktop [720, 360, 240] narrow compact adaptation, RTL layout mirroring, and expectResponsiveSweep pass', async () => {
    // RTL mirrors Month weekday column order physically (Sunday at the right edge).
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    const headers = schedule.locator('[role="columnheader"]')
    const firstColBox = await requireBox(headers.first())
    const lastColBox = await requireBox(headers.last())
    expect(firstColBox.x).toBeGreaterThan(lastColBox.x)
    await setBenchState(page, { dir: 'ltr' })

    // Wide 720px stays full desktop Month; 360px & 240px switch to compact dot grid + Select view menu + folded tray.
    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    await expect(schedule).not.toHaveAttribute('data-compact', /.*/)

    for (const width of [360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(schedule).toHaveAttribute('data-compact', 'true')
      await expect(schedule.getByRole('combobox', { name: 'Calendar view', exact: true })).toBeVisible()
      await expect(
        schedule.locator('[data-slot="schedule-unscheduled"]').getByRole('button', { name: /No date/ }),
      ).toHaveAttribute('aria-expanded', 'false')
    }
    await setStageWidth(page, null)
    await expect(schedule).not.toHaveAttribute('data-compact', /.*/)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(schedule.getByRole('heading', { name: 'December 2026', exact: true })).toBeVisible()
      },
    })
  })

  assertNoErrors()
})

test.describe('Schedule on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('compact Month dot grid, event completion, folded tray expand, view menu, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'schedule', { fullscreen: true })
    const schedule = stage.locator('[data-slot="schedule"]')

    await expect(schedule).toHaveAttribute('data-compact', 'true')
    const viewMenu = schedule.getByRole('combobox', { name: 'Calendar view', exact: true })
    await expect(viewMenu).toBeVisible()

    // Tap December 8, 2026 in the compact dot grid to reveal Review, then tap Complete Review without selecting it.
    await schedule.getByRole('button', { name: 'Tuesday, December 8, 2026', exact: true }).tap()
    const reviewDone = schedule.getByRole('checkbox', { name: 'Complete Review', exact: true })
    await expect(reviewDone).not.toBeChecked()
    await schedule.locator('[data-slot="schedule-event-done"]').first().tap()
    await expect(reviewDone).toBeChecked()
    const afterDone = await readLog(stage)
    expect(afterDone.done).toEqual([{ id: 'review', done: true }])
    expect(afterDone.selected).toEqual([])

    // Folded unscheduled tray expands on tap to show Draft budget.
    const trayToggle = schedule.locator('[data-slot="schedule-unscheduled"]').getByRole('button', { name: /No date/ })
    await expect(trayToggle).toHaveAttribute('aria-expanded', 'false')
    await trayToggle.tap()
    await expect(trayToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(schedule.getByRole('button', { name: 'Draft budget', exact: true })).toBeVisible()

    // Switch to Week view via the compact Select menu and return to Month cleanly.
    await viewMenu.tap()
    await page.getByRole('option', { name: 'Week', exact: true }).tap()
    await expect(schedule).toHaveAttribute('data-view', 'week')
    await expect(schedule.getByRole('group', { name: 'Week', exact: true })).toBeVisible()
    await viewMenu.tap()
    await page.getByRole('option', { name: 'Month', exact: true }).tap()
    await expect(schedule).toHaveAttribute('data-view', 'month')

    await expectNoHorizontalOverflow(stage)
    await expectScheduleTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectScheduleTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
