// Per-component Playwright E2E suite for `DayStrip`, `PageHead` (inside `AppShell titleBar` and standalone bare),
// and `DescriptionList` second-figure `note` column (supersedes `test/day-strip.test.tsx`, plus live `[720, 360, 240]`
// resizing, 7-day horizontal scroll reveal, RTL visual/arrow reversal, light/dark sweep, and touch mobile audit).
import { expect, test } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('DayStrip, PageHead and DescriptionList note column behavior, keyboard navigation, RTL and resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'day-strip', { fullscreen: true })
  const telemetry = stage.getByTestId('day-strip-telemetry')

  await test.step('PageHead serves as AppShell title bar with single h1 and slots, and bare PageHead renders title only', async () => {
    const head = stage.locator('[data-slot="title-bar"]')
    await expect(head).toHaveCount(1)
    expect(await head.evaluate((el) => el.tagName)).toBe('HEADER')
    await expect(head).toHaveAttribute('data-head', 'page')
    await expect(stage.locator('h1')).toHaveCount(1)
    await expect(stage.getByRole('heading', { level: 1, name: 'Weekly plan', exact: true })).toBeVisible()
    await expect(head.locator('[data-slot="page-head-description"]')).toHaveText('2 – 8 November')
    await expect(head.locator('[data-slot="page-head-start"]')).toHaveText('Back')
    await expect(head.locator('[data-slot="page-head-end"]')).toHaveText('Add')
    await expect(head.locator('[data-slot="day-strip"]')).toBeVisible()

    // A clipped page title can be read even when the app also targets it on navigation.
    const title = head.locator('[data-slot="page-head-title"]')
    await expect(title).toHaveAttribute('tabindex', '-1')
    await setStageWidth(page, 360)
    await title.evaluate(el => { el.textContent = 'Piano_di_allenamento_settimanale_da_confermare.pdf' })
    await expect(title).toHaveAttribute('tabindex', '0')
    await head.getByRole('button', { name: 'Back', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(title).toBeFocused()
    await expect(title).toHaveCSS('white-space', 'normal')
    expect(await title.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
    await page.keyboard.press('Tab')
    await expect(head.getByRole('button', { name: 'Add', exact: true })).toBeFocused()
    await title.evaluate(el => { el.textContent = 'Weekly plan' })
    await setStageWidth(page, null)
    await expect(title).toHaveAttribute('tabindex', '-1')

    // Start and end actions work interactively.
    await head.getByRole('button', { name: 'Back', exact: true }).click()
    await head.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(telemetry).toContainText('back:1 add:1')

    // Standalone bare `<PageHead title="Today" />` renders none of description, start or end, and keeps a single h1.
    await stage.getByRole('button', { name: 'Show bare PageHead', exact: true }).click()
    const bareHead = stage.locator('[data-slot="title-bar"]')
    await expect(bareHead).toHaveCount(1)
    expect(await bareHead.evaluate((el) => el.tagName)).toBe('HEADER')
    await expect(bareHead).toHaveAttribute('data-head', 'page')
    await expect(stage.locator('h1')).toHaveCount(1)
    await expect(stage.getByRole('heading', { level: 1, name: 'Today', exact: true })).toBeVisible()
    await expect(
      bareHead.locator('[data-slot="page-head-description"], [data-slot="page-head-start"], [data-slot="page-head-end"]'),
    ).toHaveCount(0)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)

    await stage.getByRole('button', { name: 'Back to weekly plan', exact: true }).click()
    await expect(stage.getByRole('heading', { level: 1, name: 'Weekly plan', exact: true })).toBeVisible()
  })

  await test.step('DayStrip exposes radiogroup semantics, roving tabindex, accessible names, today dot, disabled skip, wrapping arrows and value="none"', async () => {
    const group = stage.getByRole('radiogroup', { name: 'Day', exact: true })
    await expect(group).toHaveAttribute('data-slot', 'day-strip')
    const days = group.getByRole('radio')
    await expect(days).toHaveCount(4)

    expect(await days.evaluateAll((els) => els.map((el) => el.getAttribute('aria-checked')))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ])
    expect(await days.evaluateAll((els) => els.map((el) => (el as HTMLElement).tabIndex))).toEqual([0, -1, -1, -1])

    // Accessible names: explicit `name` on Mon, label + note on Tue, single-line text on Thu.
    await expect(group.getByRole('radio', { name: 'Monday, 2,079 kcal', exact: true })).toHaveAttribute('data-value', 'mon')
    await expect(group.getByRole('radio', { name: /^Tue\s*1,869$/ })).toHaveAttribute('data-value', 'tue')
    await expect(days.nth(0).locator('[data-slot="day-strip-today"]')).toHaveCount(1)
    await expect(days.nth(1).locator('[data-slot="day-strip-today"]')).toHaveCount(0)
    await expect(days.nth(2).locator('[data-slot="day-strip-today"]')).toHaveCount(0)
    await expect(days.nth(3).locator('[data-slot="day-strip-today"]')).toHaveCount(0)
    await expect(days.nth(3)).toHaveText('Thu')
    await expect(days.nth(3).locator('[data-slot="day-strip-note"]')).toHaveCount(0)

    // Disabled day ignores clicks.
    await expect(days.nth(2)).toBeDisabled()
    await days.nth(2).click({ force: true })
    await expect(days.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(2)).toHaveAttribute('aria-checked', 'false')

    // Click chooses Tue and moves roving tabIndex; ArrowRight skips disabled Wed and focuses Thu.
    await days.nth(1).click()
    await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
    expect(await days.nth(1).evaluate((el) => (el as HTMLElement).tabIndex)).toBe(0)
    expect(await days.nth(0).evaluate((el) => (el as HTMLElement).tabIndex)).toBe(-1)

    await days.nth(1).focus()
    await page.keyboard.press('ArrowRight')
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(3)).toBeFocused()

    // Wrapping forward from last -> first, backward from first -> last, plus Home and End.
    await page.keyboard.press('ArrowRight')
    await expect(days.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(0)).toBeFocused()

    await page.keyboard.press('ArrowLeft')
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(3)).toBeFocused()

    await page.keyboard.press('Home')
    await expect(days.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(0)).toBeFocused()

    await page.keyboard.press('End')
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(3)).toBeFocused()

    // `value="none"`: no radio checked, first enabled day gets `tabIndex=0`.
    const unselectedGroup = stage.getByRole('radiogroup', { name: 'Unselected day', exact: true })
    const unselectedDays = unselectedGroup.getByRole('radio')
    expect(await unselectedDays.evaluateAll((els) => els.map((el) => el.getAttribute('aria-checked')))).toEqual([
      'false',
      'false',
      'false',
      'false',
    ])
    expect(await unselectedDays.evaluateAll((els) => els.map((el) => (el as HTMLElement).tabIndex))).toEqual([
      0, -1, -1, -1,
    ])
  })

  await test.step('DescriptionList renders a shared second-figure note column only for values="end" when any item provides note', async () => {
    const endWithNote = stage.getByTestId('desc-end-with-note')
    const endNoNote = stage.getByTestId('desc-end-no-note')
    const startWithNote = stage.getByTestId('desc-start-with-note')

    const noteCells = endWithNote.locator('[data-slot="description-note"]')
    await expect(noteCells).toHaveCount(2)
    await expect(noteCells.nth(0)).toHaveText('99')
    await expect(noteCells.nth(1)).toHaveText('')
    await expect(endWithNote.locator('dl')).toHaveAttribute('data-values', 'end')
    await expect(endWithNote.locator('dl')).toHaveClass(/grid-cols-\[minmax\(0,1fr\)_auto_auto\]/)

    // Value column aligns Banana (100 g) and Almonds (15 g) on the same trailing edge, with note column after it.
    const [val1Box, val2Box, note1Box] = await Promise.all([
      endWithNote.locator('dd').nth(0).boundingBox(),
      endWithNote.locator('dd').nth(2).boundingBox(),
      noteCells.nth(0).boundingBox(),
    ])
    expect(Math.abs(val1Box!.x + val1Box!.width - (val2Box!.x + val2Box!.width))).toBeLessThanOrEqual(1.5)
    expect(note1Box!.x).toBeGreaterThanOrEqual(val1Box!.x + val1Box!.width)

    await expect(endNoNote.locator('[data-slot="description-note"]')).toHaveCount(0)
    await expect(endNoNote.locator('dl')).toHaveAttribute('data-values', 'end')
    await expect(endNoNote.locator('dl')).toHaveClass(/grid-cols-\[minmax\(0,1fr\)_auto\]/)
    await expect(endNoNote.locator('dl')).not.toHaveClass(/grid-cols-\[minmax\(0,1fr\)_auto_auto\]/)

    await expect(startWithNote.locator('[data-slot="description-note"]')).toHaveCount(0)
    await expect(startWithNote.locator('dl')).toHaveAttribute('data-values', 'start')
  })

  await test.step('RTL reverses visual order and arrow keys, [720, 360, 240] resize and 7-day scroll reveal work, and responsive sweep preserves state', async () => {
    const group = stage.getByRole('radiogroup', { name: 'Day', exact: true })
    const days = group.getByRole('radio')

    // RTL visual order and arrow direction reversal (ArrowLeft advances, ArrowRight retreats, skipping disabled Wed).
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    const rtlBoxes = await Promise.all([
      days.nth(0).boundingBox(),
      days.nth(1).boundingBox(),
      days.nth(2).boundingBox(),
      days.nth(3).boundingBox(),
    ])
    expect(rtlBoxes[0]!.x).toBeGreaterThan(rtlBoxes[1]!.x)
    expect(rtlBoxes[1]!.x).toBeGreaterThan(rtlBoxes[2]!.x)
    expect(rtlBoxes[2]!.x).toBeGreaterThan(rtlBoxes[3]!.x)

    await days.nth(0).click()
    await days.nth(0).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(1)).toBeFocused()

    await page.keyboard.press('ArrowLeft')
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(3)).toBeFocused()

    await page.keyboard.press('ArrowLeft')
    await expect(days.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(0)).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(3)).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
    await expect(days.nth(1)).toBeFocused()

    await setBenchState(page, { dir: 'ltr' })

    // Verify 7-day strip scrolls horizontally at 240px and brings the chosen day into sight cleanly.
    const fullWeekToggle = stage.getByRole('button', { name: 'Full week strip', exact: true })
    await fullWeekToggle.click()
    const fullWeekGroup = stage.getByRole('radiogroup', { name: 'Full week', exact: true })
    await setStageWidth(page, 240)
    expect(await fullWeekGroup.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    await stage.getByRole('button', { name: 'Select Sunday', exact: true }).click()
    await expect.poll(() => fullWeekGroup.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await setStageWidth(page, null)
    await fullWeekToggle.click()
    await expect(stage.getByTestId('full-week-section')).toHaveCount(0)

    // Explicit [720, 360, 240] resize check on the active bench state.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
        await expect(telemetry).toContainText('day:tue')
        await expect(stage.getByTestId('desc-end-with-note').locator('[data-slot="description-note"]')).toHaveCount(2)
      },
    })
  })

  assertNoErrors()
})

test.describe('DayStrip, PageHead and DescriptionList on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap selection, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'day-strip', { fullscreen: true })
    const telemetry = stage.getByTestId('day-strip-telemetry')
    const group = stage.getByRole('radiogroup', { name: 'Day', exact: true })
    const days = group.getByRole('radio')

    await days.nth(1).tap()
    await expect(days.nth(1)).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('day:tue')

    await days.nth(3).tap()
    await expect(days.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('day:thu')

    const head = stage.locator('[data-slot="title-bar"]')
    await head.getByRole('button', { name: 'Back', exact: true }).tap()
    await head.getByRole('button', { name: 'Add', exact: true }).tap()
    await expect(telemetry).toContainText('back:1 add:1')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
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
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
