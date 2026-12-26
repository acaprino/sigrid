// Per-component Playwright E2E suite for `DateField`, `DateTimeField`, `DateRangeField` and `Calendar`
// (behavior, interaction, Italian localization, short-window scrolling, mobile focus reveal, Sheet Escape layering, resizing & adaptivity).
import { expect, test, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  pointerLooks,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

/** The calendar of the field that is open: the bench draws an inline one, with the same role and name, on the page too. */
const popupCalendar = (page: Page) => page.getByRole('application', { name: 'Calendar' }).and(page.locator('[data-slot="date-field-content"]'))

test('DateField follows the popup preset and keeps month changes inside the same control', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'date-field', { motion: 'premium' })
  const trigger = stage.getByRole('button', { name: 'Due date', exact: true })
  const popup = popupCalendar(page)
  await trigger.click()
  await expect(popup).toHaveCSS('transition-property', 'opacity, translate, scale')
  await expect(popup).toHaveCSS('transition-duration', '0.19s, 0.19s, 0.19s')
  await expect(popup.locator('[data-reveal="label"]')).toHaveCount(0)
  await popup.getByRole('button', { name: 'Next month' }).click()
  const month = popup.locator('[data-reveal="label"]:visible')
  await expect(month).toHaveText('December 2026')
  await expect(month).toHaveCSS('transition-property', 'opacity, translate')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await setBenchState(page, { motion: 'calm' })
  await trigger.click()
  await expect(popup).toHaveCSS('transition-duration', '0.14s, 0.14s, 0.14s')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(popup).not.toHaveAttribute('data-surface-motion')
  await expect(popup).toBeVisible()
  assertNoErrors()
})

test('DateField, DateTimeField, DateRangeField and Calendar behavior, Italian words, short window, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'date-field')
  const telemetry = stage.getByTestId('date-field-telemetry')
  const dueTrigger = stage.getByRole('button', { name: 'Due date', exact: true })
  const reminderTrigger = stage.getByRole('button', { name: 'Reminder', exact: true })
  const rangeTrigger = stage.getByRole('button', { name: 'Stay dates', exact: true })

  await test.step('the button says its label and the chosen date, whatever gives the label, and no value twice', async () => {
    // A label replaces the button's own text: the date is then its description, before the requirement and the help.
    await expect(dueTrigger).toHaveAccessibleDescription('November 20, 2026 Required The day the client expects it')
    await expect(reminderTrigger).toHaveAccessibleDescription('November 21, 2026, 09:30')
    await expect(rangeTrigger).toHaveAccessibleDescription(await rangeTrigger.innerText())
    await expect(stage.getByRole('button', { name: 'Due', exact: true })).toHaveAccessibleDescription('December 3, 2026')
    await expect(stage.getByRole('button', { name: 'Review day', exact: true })).toHaveAccessibleDescription('December 10, 2026')
    // Without a label the date is the button's name, and it is not said again.
    const unlabelled = stage.getByTestId('italian-date-section').getByRole('button')
    await expect(unlabelled).toHaveAccessibleName('Nessuna data')
    await expect(unlabelled).toHaveAccessibleDescription('')
  })

  await test.step('controlled DateField supports quick picks, keyboard selection, Escape dismissal and clearing', async () => {
    await expect(dueTrigger).toContainText('November 20, 2026')
    await expect(dueTrigger).toHaveAttribute('data-slot', 'date-field')

    // Escape closes without mutating value and returns focus to trigger.
    await dueTrigger.click()
    const calendar = popupCalendar(page)
    await expect(calendar).toBeVisible()
    await expect(calendar.getByRole('button', { name: 'Friday, November 20, 2026' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(calendar).toBeHidden()
    await expect(dueTrigger).toBeFocused()
    await expect(telemetry).toContainText('due:2026-11-20')

    // Quick choice selects date, closes calendar and returns focus.
    await dueTrigger.click()
    const pickNov18 = calendar.getByRole('button', { name: 'Nov 18', exact: true })
    await expect(calendar.getByRole('button', { name: 'Nov 20', exact: true })).toHaveAttribute('aria-pressed', 'true')
    // The quick choices stand under the days, not over them.
    const lastDay = (await calendar.locator('[data-part="table-cell-trigger"][data-view="day"]').last().boundingBox())!
    expect((await pickNov18.boundingBox())!.y).toBeGreaterThanOrEqual(lastDay.y + lastDay.height)
    await pickNov18.click()
    await expect(calendar).toBeHidden()
    await expect(dueTrigger).toBeFocused()
    await expect(dueTrigger).toContainText('November 18, 2026')
    await expect(dueTrigger).toHaveAccessibleDescription(/^November 18, 2026/)
    await expect(telemetry).toContainText('due:2026-11-18')

    // Keyboard arrow + Enter selects next day.
    await dueTrigger.click()
    await expect(calendar.getByRole('button', { name: 'Wednesday, November 18, 2026' })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(calendar.getByRole('button', { name: 'Thursday, November 19, 2026' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(calendar).toBeHidden()
    await expect(dueTrigger).toBeFocused()
    await expect(dueTrigger).toContainText('November 19, 2026')
    await expect(telemetry).toContainText('due:2026-11-19')

    // Clearing sets empty placeholder, then re-selecting commits a controlled date.
    await stage.getByRole('button', { name: 'Clear due', exact: true }).click()
    await expect(dueTrigger).toContainText('No date')
    await expect(telemetry).toContainText('due:null')
    await dueTrigger.click()
    await calendar.getByRole('button', { name: 'Nov 20', exact: true }).click()
    await expect(telemetry).toContainText('due:2026-11-20')
  })

  await test.step('compact sm quiet DateField inside a Card keeps transparent border and portals popup outside the card', async () => {
    const quietCard = stage.getByTestId('quiet-date-card')
    const quietTrigger = quietCard.getByRole('button', { name: 'Due', exact: true })

    await expect(quietTrigger).toHaveAttribute('data-slot', 'date-field')
    await expect(quietTrigger).toHaveAttribute('data-variant', 'quiet')
    await expect(quietTrigger).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    const quietClass = await quietTrigger.evaluate((el) => el.className)
    expect(quietClass).toContain('h-(--control-sm)')
    expect(quietClass).toContain('border-transparent')
    expect(quietClass).not.toContain('[:where([data-controls=strong])_&]:border-input')

    const defaultBox = (await dueTrigger.boundingBox())!
    const quietBox = (await quietTrigger.boundingBox())!
    expect(quietBox.height).toBeLessThan(defaultBox.height)
    const quietLook = await pointerLooks(quietTrigger)
    expect(quietLook.press.fill).not.toBe(quietLook.hover.fill)

    await quietTrigger.click()
    const positioner = page.locator('[data-slot="date-field-positioner"]')
    await expect(positioner.getByRole('grid')).toBeVisible()
    await expect(positioner).toBeInViewport({ ratio: 1 })

    const insideCard = await quietCard.evaluate(
      (card, popup) => (popup ? card.contains(popup) : true),
      await positioner.elementHandle(),
    )
    expect(insideCard).toBe(false)

    await positioner.getByRole('button', { name: 'Friday, December 4, 2026' }).click()
    await expect(positioner).toBeHidden()
    await expect(quietTrigger).toContainText('December 4, 2026')
    await expect(telemetry).toContainText('quiet:2026-12-04')
  })

  await test.step('DateTimeField takes and removes its time on the pill and wheels, day selection, clear-on-reselect and Done return focus', async () => {
    await expect(reminderTrigger).toContainText('November 21, 2026, 09:30')
    await reminderTrigger.click()

    const calendar = popupCalendar(page)
    const wheels = calendar.getByRole('group', { name: 'Time of day' })
    const removeTime = calendar.getByRole('button', { name: 'Remove the time', exact: true })

    // A reminder with a time shows it on the pill; its wheels stay closed until the pill is pressed.
    await expect(calendar.getByRole('button', { name: 'Time: 09:30', exact: true })).toHaveAttribute('aria-expanded', 'false')
    await expect(wheels).toBeHidden()
    await expect(removeTime).toBeEnabled()

    // Removing the time falls back to 09:00: the pill shows a dash and the cross has nothing left to remove.
    await removeTime.click()
    const emptyPill = calendar.getByRole('button', { name: 'Time', exact: true })
    await expect(emptyPill).toHaveText('—')
    await expect(removeTime).toBeDisabled()
    await expect(telemetry).toContainText('reminder:2026-11-21T09:00')

    // A press on the empty pill gives a time and opens the wheels; each wheel updates the controlled value without closing.
    await emptyPill.click()
    await expect(wheels).toBeVisible()
    await expect(calendar.getByRole('button', { name: 'Time: 09:00', exact: true })).toHaveAttribute('aria-expanded', 'true')
    await wheels.getByRole('listbox', { name: 'Hours' }).getByRole('option', { name: '10', exact: true }).click()
    await expect(telemetry).toContainText('reminder:2026-11-21T10:00')
    await wheels.getByRole('listbox', { name: 'Minutes' }).getByRole('option', { name: '05', exact: true }).click()
    await expect(telemetry).toContainText('reminder:2026-11-21T10:05')
    await expect(calendar).toBeVisible()

    // A press on the pill closes the wheels and keeps the time.
    await calendar.getByRole('button', { name: 'Time: 10:05', exact: true }).click()
    await expect(wheels).toBeHidden()
    await expect(telemetry).toContainText('reminder:2026-11-21T10:05')

    // Selecting another day preserves time and keeps calendar open until Done.
    await calendar.getByRole('button', { name: 'Tuesday, November 24, 2026' }).click()
    await expect(calendar).toBeVisible()
    await expect(telemetry).toContainText('reminder:2026-11-24T10:05')

    // Pressing the already selected day clears the reminder.
    await calendar.getByRole('button', { name: 'Tuesday, November 24, 2026' }).click()
    await expect(calendar).toBeVisible()
    await expect(telemetry).toContainText('reminder:null')

    // Re-selecting a day and clicking Done commits and returns focus to trigger.
    await calendar.getByRole('button', { name: 'Saturday, November 21, 2026' }).click()
    await expect(telemetry).toContainText('reminder:2026-11-21T10:05')
    await calendar.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(calendar).toBeHidden()
    await expect(reminderTrigger).toBeFocused()
    await expect(reminderTrigger).toContainText('November 21, 2026, 10:05')
  })

  await test.step('DateRangeField shows two months on desktop, marks in-range days and normalizes reverse-order range picks', async () => {
    await expect(rangeTrigger).toContainText(/November 20.*24, 2026/)
    await rangeTrigger.click()

    const calendar = popupCalendar(page)
    await expect(calendar.locator('[data-slot="calendar"]')).toHaveAttribute('data-months', '2')
    // At its usual size the card holds every day: nothing in it scrolls sideways.
    expect(await calendar.evaluate((el) => [el, ...el.querySelectorAll('*')].filter((node) => getComputedStyle(node).overflowX === 'auto' && node.scrollWidth > node.clientWidth).length)).toBe(0)
    await expect(calendar.getByRole('grid')).toHaveCount(2)
    await expect(calendar.getByRole('button', { name: 'Friday, November 20, 2026' })).toHaveAttribute('data-selected', '')
    await expect(calendar.getByRole('button', { name: 'Sunday, November 22, 2026' })).toHaveAttribute('data-in-range', '')

    // First click keeps calendar open without committing yet.
    await calendar.getByRole('button', { name: 'Friday, November 13, 2026' }).click()
    await expect(calendar).toBeVisible()
    await expect(telemetry).toContainText('range:2026-11-20..2026-11-24')

    // Second click earlier than first normalizes start <= end and closes.
    await calendar.getByRole('button', { name: 'Tuesday, November 10, 2026' }).click()
    await expect(calendar).toBeHidden()
    await expect(rangeTrigger).toContainText(/November 10.*13, 2026/)
    await expect(telemetry).toContainText('range:2026-11-10..2026-11-13')
  })

  await test.step('inline Calendar inside a padded Card updates controlled selection', async () => {
    const inlineCard = stage.getByTestId('inline-calendar-card')
    const inlineCal = inlineCard.locator('[data-slot="calendar"]')
    await expect(inlineCal).toBeVisible()
    await expect(inlineCal.getByRole('button', { name: 'Tuesday, November 24, 2026' })).toHaveAttribute('data-selected', '')

    await inlineCal.getByRole('button', { name: 'Thursday, November 19, 2026' }).click()
    await expect(inlineCal.getByRole('button', { name: 'Thursday, November 19, 2026' })).toHaveAttribute('data-selected', '')
    await expect(telemetry).toContainText('inline:2026-11-19')

    // The focus follows the arrows here as it does in the popup: the day focused is the day Enter chooses.
    const focused = inlineCal.locator('[data-part="table-cell-trigger"]:focus')
    await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveAccessibleName(/November 20, 2026/)
    await page.keyboard.press('ArrowDown')
    await expect(focused).toHaveAccessibleName(/November 27, 2026/)
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('inline:2026-11-27')
  })

  await test.step('at 200% text the calendar keeps its title above the weekdays and clear of the arrows, and scrolls its days inside the card', async () => {
    const inlineCal = stage.locator('[data-testid="inline-calendar-card"] [data-slot="calendar"]')
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      await waitFrames(page, 2)
      const at = await inlineCal.evaluate((el) => {
        const shown = (selector: string) => [...el.querySelectorAll<HTMLElement>(selector)].filter((node) => node.getClientRects().length > 0)
        const words = document.createRange()
        words.selectNodeContents(shown('[data-part="view-trigger"]')[0]!)
        const last = shown('th')[6]!
        last.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        const title = words.getBoundingClientRect()
        const card = el.getBoundingClientRect()
        return {
          aboveWeekdays: shown('th')[0]!.getBoundingClientRect().top - title.bottom,
          beforeNext: shown('[data-part="next-trigger"]')[0]!.getBoundingClientRect().left - title.right,
          lastInside: card.right - last.getBoundingClientRect().right,
          spill: el.scrollWidth - el.clientWidth,
        }
      })
      expect(at.aboveWeekdays, `${width}px: title above the weekdays`).toBeGreaterThanOrEqual(0)
      expect(at.beforeNext, `${width}px: title clear of the next arrow`).toBeGreaterThanOrEqual(0)
      expect(at.lastInside, `${width}px: last weekday reached inside the card`).toBeGreaterThanOrEqual(0)
      expect(at.spill, `${width}px: the card holds its days`).toBeLessThanOrEqual(0)
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = '' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)
  })

  await test.step('«today» and the first month are those of the time zone a field is given', async () => {
    const zones = [['Earliest day', 'Pacific/Kiritimati'], ['Latest day', 'Etc/GMT+12'], ['Latest stay', 'Etc/GMT+12']] as const
    for (const [label, timeZone] of zones) {
      const trigger = stage.getByRole('button', { name: label, exact: true })
      await trigger.click()
      const today = popupCalendar(page).locator('[data-today]:not([data-outside-range])')
      const day = new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' }).format()
      await expect(today).toHaveAttribute('data-value', day)
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
  })

  await test.step('WordsProvider Italian section renders localized placeholder and calendar controls', async () => {
    const itSection = stage.getByTestId('italian-date-section')
    const itTrigger = itSection.getByRole('button', { name: /Nessuna data/ })
    await expect(itTrigger).toBeVisible()
    await itTrigger.click()

    const itCalendar = page.getByRole('application', { name: 'Calendario' })
    await expect(itCalendar.getByRole('grid')).toBeVisible()
    await expect(itCalendar.getByRole('button', { name: 'Mese precedente' })).toBeVisible()
    await expect(itCalendar.getByRole('button', { name: 'Mese successivo' })).toBeVisible()
    await expect(itCalendar.getByRole('button', { name: /, scegli il mese$/ })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(itCalendar).toBeHidden()
    await expect(itTrigger).toBeFocused()
  })

  await test.step('short desktop window (1000x330) keeps DateTimeField calendar inside viewport, scrolls internally with wheel and reaches Done', async () => {
    await page.setViewportSize({ width: 1000, height: 330 })
    await waitFrames(page, 2)
    await reminderTrigger.scrollIntoViewIfNeeded()
    await reminderTrigger.click()

    const calendar = popupCalendar(page)
    const main = page.getByRole('main')
    await expect(calendar).toBeInViewport({ ratio: 0.99 })

    const mainTop = await main.evaluate((element) => element.scrollTop)
    const winTop = await page.evaluate(() => window.scrollY)
    const calendarTop = await calendar.evaluate((element) => element.scrollTop)

    await calendar.hover()
    await page.mouse.wheel(0, 1000)
    await expect.poll(() => calendar.evaluate((element) => element.scrollTop)).toBeGreaterThan(calendarTop)
    await page.mouse.wheel(0, 1000)

    const done = calendar.getByRole('button', { name: 'Done', exact: true })
    await expect(done).toBeInViewport()
    expect(await main.evaluate((element) => element.scrollTop)).toBe(mainTop)
    expect(await page.evaluate(() => window.scrollY)).toBe(winTop)

    await done.click()
    await expect(calendar).toBeHidden()
    await expect(reminderTrigger).toBeFocused()

    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)
  })

  await test.step('resizing viewport and container preserves state and passes light, dark and RTL audit', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 260],
      preserveState: async () => {
        await expect(dueTrigger).toContainText('November 20, 2026')
        await expect(reminderTrigger).toContainText('November 21, 2026, 10:05')
        await expect(rangeTrigger).toContainText(/November 10.*13, 2026/)
      },
    })
  })

  assertNoErrors()
})

test.describe('DateField, DateTimeField, DateRangeField and Calendar on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('the date sheet enters from the phone edge even if Ark reports an anchor below', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const { stage, assertNoErrors } = await openBench(page, 'date-field', { motion: 'premium' })
    await stage.getByRole('button', { name: 'Due date', exact: true }).tap()
    const popup = popupCalendar(page)
    await expect(popup).toBeVisible()
    const [offset, scale, travel] = await popup.evaluate((node) => {
      const css = getComputedStyle(node)
      return ['--surface-offset', '--surface-scale-from', '--motion-travel-sheet'].map((name) => css.getPropertyValue(name).trim())
    })
    expect(offset).toBe(`0 ${travel}`)
    expect(scale).toBe('none')
    assertNoErrors()
  })

  test('inline calendar fits 390px, short phone focus stays inside card, bottom Sheet layers Escape and mobile audit passes', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'date-field')
    const telemetry = stage.getByTestId('date-field-telemetry')

    await test.step('inline Calendar inside padded Card stays inside 390px touch screen', async () => {
      const calendar = stage.locator('[data-testid="inline-calendar-card"] [data-slot="calendar"]')
      await expect(calendar).toBeVisible()
      const box = (await calendar.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(390)
      const next = calendar.getByRole('button', { name: /Next month/i })
      const nextBox = (await next.boundingBox())!
      expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(390)

      await calendar.getByRole('button', { name: 'Wednesday, November 18, 2026' }).tap()
      await expect(telemetry).toContainText('inline:2026-11-18')
    })

    await test.step('DateRangeField with months={2} collapses to 1 month on 390px touch screen', async () => {
      const rangeTrigger = stage.getByRole('button', { name: 'Stay dates', exact: true })
      await rangeTrigger.tap()
      const calendar = popupCalendar(page)
      await expect(calendar).toBeInViewport({ ratio: 0.99 })
      await expect(calendar.locator('[data-slot="calendar"]')).toHaveAttribute('data-months', '1')
      await page.keyboard.press('Escape')
      await expect(calendar).toBeHidden()
      await expect(rangeTrigger).toBeFocused()
    })

    await test.step('short phone window (390x400) keyboard ArrowDown keeps full focus outline inside date-field-content', async () => {
      await page.setViewportSize({ width: 390, height: 400 })
      await waitFrames(page, 2)

      const reminderTrigger = stage.getByRole('button', { name: 'Reminder', exact: true })
      await reminderTrigger.tap()

      const calendar = popupCalendar(page)
      const initialDay = calendar.getByRole('button', { name: 'Saturday, November 21, 2026' })
      const nextWeekDay = calendar.getByRole('button', { name: 'Saturday, November 28, 2026' })
      await expect(initialDay).toBeFocused()

      await page.keyboard.press('ArrowDown')
      await expect(nextWeekDay).toBeFocused()
      const fits = await nextWeekDay.evaluate((node) => {
        const card = node.closest('[data-slot="date-field-content"]')!
        const cardTop = card.getBoundingClientRect().top + card.clientTop
        const bounds = node.getBoundingClientRect()
        const style = getComputedStyle(node)
        const outset = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
        return style.outlineStyle === 'solid' && outset > 0
          && bounds.top - outset >= cardTop - 0.5
          && bounds.bottom + outset <= cardTop + card.clientHeight + 0.5
      })
      expect(fits).toBe(true)

      await page.keyboard.press('Escape')
      await expect(calendar).toBeHidden()
    })

    await test.step('DateField inside bottom Sheet receives taps and each Escape closes one layer', async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await waitFrames(page, 2)

      const sheetTrigger = stage.getByRole('button', { name: 'Open bottom sheet', exact: true })
      await sheetTrigger.tap()

      const sheet = page.getByRole('dialog', { name: 'Schedule sheet' })
      await expect(sheet).toBeVisible()
      const dateTrigger = sheet.getByRole('button', { name: 'Sheet due date', exact: true })
      await dateTrigger.tap()

      const calendar = popupCalendar(page)
      await expect(calendar).toBeInViewport({ ratio: 0.99 })

      // First Escape closes calendar and returns focus to trigger while keeping sheet open.
      await page.keyboard.press('Escape')
      await expect(calendar).toBeHidden()
      await expect(sheet).toBeVisible()
      await expect(dateTrigger).toBeFocused()

      // Reopening and tapping a day commits date and closes calendar.
      await dateTrigger.tap()
      await expect(calendar).toBeInViewport({ ratio: 0.99 })
      await calendar.locator('button[data-part="table-cell-trigger"][data-view="day"][data-focus]').tap()
      await expect(calendar).toBeHidden()
      await expect(dateTrigger).not.toContainText('No date')
      await expect(telemetry).not.toContainText('sheet:null')

      // A tap on the dim surface above the card is the card's own: it closes the card and reaches nothing underneath
      // (inside a modal sheet the body has no pointer events, so a positioner without its own used to let it through).
      await dateTrigger.tap()
      await expect(calendar).toBeInViewport({ ratio: 0.99 })
      const takesTap = await page.evaluate(() => document.elementFromPoint(195, 24)?.closest('[data-slot="date-field-positioner"]') !== null)
      expect(takesTap).toBe(true)
      await page.touchscreen.tap(195, 24)
      await expect(calendar).toBeHidden()
      await expect(sheet).toBeVisible()

      // Second Escape closes sheet and returns focus to sheet trigger.
      await page.keyboard.press('Escape')
      await expect(sheet).toBeHidden()
      await expect(sheetTrigger).toBeFocused()
    })

    await test.step('mobile overflow and touch audit pass in light LTR and dark RTL', async () => {
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })

      await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
      await waitFrames(page, 2)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
    })

    assertNoErrors()
  })
})
