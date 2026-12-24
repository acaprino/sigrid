// E2E suite for `NumberField`: steps, hold, limits, typing, locale, form wiring, RTL, sizes and touch.
import { expect, test, type Page } from 'playwright/test'
import {
  clearInteractionEvents, expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getInteractionEvents, openBench, pointerLooks, setBenchState, waitFrames,
} from '../helpers/component-contract'

const box = async (page: Page, id: string) => (await page.locator(id).boundingBox())!

test('NumberField steps, types, clamps and keeps its place', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'number-field')
  const telemetry = stage.getByTestId('number-telemetry')
  const guests = stage.getByRole('spinbutton', { name: 'Guests', exact: true })
  const more = stage.getByRole('button', { name: 'Increase Guests' })
  const less = stage.getByRole('button', { name: 'Decrease Guests' })

  await test.step('the buttons step once a press and turn off at the limits', async () => {
    await expect(less).toBeDisabled()
    // At its limit a step is still under the pointer, and does not light up.
    const atLimit = await pointerLooks(less)
    expect(atLimit.hover).toEqual(atLimit.rest)
    const fill = () => more.evaluate((el) => getComputedStyle(el).backgroundColor)
    const rest = await fill()
    await more.hover()
    await expect.poll(fill).not.toBe(rest)
    await clearInteractionEvents(page)
    await more.click()
    await expect(guests).toHaveValue('3')
    await expect(telemetry).toContainText('guests:3 changes:1')
    expect((await getInteractionEvents(page)).filter((event) => event.kind === 'detent')).toHaveLength(1)
    await less.click()
    await expect(guests).toHaveValue('2')
    await expect(less).toBeDisabled()
    await less.click({ force: true })
    await expect(telemetry).toContainText('guests:2 changes:2')
  })

  await test.step('holding goes on to the limit and stops there', async () => {
    await more.hover()
    await page.mouse.down()
    await expect(guests).toHaveValue('12')
    await expect(more).toBeDisabled()
    await page.mouse.up()
    await expect(telemetry).toContainText('guests:12')
    await less.click()
    await expect(guests).toHaveValue('11')
  })

  await test.step('a press without a pointer steps too', async () => {
    await less.evaluate((node: HTMLButtonElement) => node.click())
    await expect(guests).toHaveValue('10')
  })

  await test.step('releasing or leaving the button ends a hold, with no extra step after it', async () => {
    const copies = stage.getByRole('spinbutton', { name: 'Copies' })
    const fewer = stage.getByRole('button', { name: 'Decrease Copies' })
    for (const end of ['release', 'leave'] as const) {
      const start = await copies.inputValue()
      await fewer.hover()
      await page.mouse.down()
      await expect(copies).not.toHaveValue(start)
      if (end === 'release') await page.mouse.up()
      else await page.mouse.move(0, 0)
      await waitFrames(page)
      const settled = await copies.inputValue()
      await page.waitForTimeout(300)
      await expect(copies).toHaveValue(settled)
      if (end === 'leave') await page.mouse.up()
    }
    await copies.fill('998')
    await copies.blur()
  })

  await test.step('the keyboard steps, jumps to the limits and has one tab stop', async () => {
    await guests.focus()
    await page.keyboard.press('ArrowDown')
    await expect(guests).toHaveValue('9')
    await page.keyboard.press('Alt+ArrowUp')
    await expect(guests).toHaveValue('10')
    await page.keyboard.press('Home')
    await expect(guests).toHaveValue('2')
    await page.keyboard.press('Shift+ArrowUp')
    await expect(guests).toHaveValue('12')
    await page.keyboard.press('Home')
    await page.keyboard.press('End')
    await expect(guests).toHaveValue('12')
    await page.keyboard.press('Tab')
    await expect(stage.getByRole('button', { name: 'Set five' })).toBeFocused()
  })

  await test.step('typed numbers reach the app only inside the limits', async () => {
    await guests.fill('')
    await expect(telemetry).toContainText('guests:12')
    await expect(guests).not.toHaveAttribute('aria-invalid', 'true')
    await guests.blur()
    await expect(guests).toHaveValue('12')

    await guests.focus()
    await guests.selectText()
    await page.keyboard.type('1')
    await expect(guests).toHaveValue('1')
    await expect(telemetry).toContainText('guests:12')
    await guests.blur()
    await expect(guests).toHaveValue('2')
    await expect(telemetry).toContainText('guests:2 ')

    await guests.focus()
    await guests.selectText()
    await page.keyboard.type('4.5x')
    await expect(guests).toHaveValue('45')
    await expect(telemetry).toContainText('guests:4 ')
    await page.keyboard.press('Enter')
    await expect(guests).toHaveValue('12')
    await expect(telemetry).toContainText('guests:12')
  })

  await test.step('a value set by the app replaces an unfinished text', async () => {
    await guests.fill('')
    await stage.getByRole('button', { name: 'Set five' }).evaluate((node: HTMLButtonElement) => node.click())
    await expect(guests).toHaveValue('5')
  })

  await test.step('the form names it, describes it and marks it invalid', async () => {
    await expect(guests).toHaveAccessibleDescription('From 2 to 12.')
    await stage.getByRole('button', { name: 'Toggle error' }).click()
    await expect(guests).toHaveAccessibleDescription('The table is taken.')
    await expect(guests).toHaveAttribute('aria-invalid', 'true')
    await stage.getByRole('button', { name: 'Toggle error' }).click()
    await expect(guests).not.toHaveAttribute('aria-invalid', 'true')
  })

  await test.step('decimals, words and grouping follow the language', async () => {
    const litri = stage.getByRole('spinbutton', { name: 'Litri' })
    await expect(litri).toHaveValue('1,5')
    for (let i = 0; i < 3; i += 1) await stage.getByRole('button', { name: 'Aumenta Litri' }).click()
    await expect(litri).toHaveValue('1,8')
    await expect(telemetry).toContainText('litres:1.8 ')
    await litri.fill('2,7')
    await expect(telemetry).toContainText('litres:2.7 ')
    const copies = stage.getByRole('spinbutton', { name: 'Copies' })
    await stage.getByRole('button', { name: 'Increase Copies' }).click({ clickCount: 2 })
    await expect(copies).toHaveValue('1,000')
    await expect(telemetry).toContainText('copies:1000')
    expect(await copies.evaluate((node: HTMLInputElement) => node.scrollWidth <= node.clientWidth)).toBe(true)
  })

  await test.step('off, nothing answers', async () => {
    await expect(stage.getByRole('spinbutton', { name: 'Locked' })).toBeDisabled()
    await expect(stage.getByRole('spinbutton', { name: 'Locked' })).toHaveCSS('cursor', 'not-allowed')
    await expect(stage.getByRole('button', { name: 'Increase Locked' })).toBeDisabled()
  })

  await test.step('the buttons stay still while the number grows, and swap sides in RTL', async () => {
    const id = `[id="${await more.getAttribute('id')}"]`
    const lessId = `[id="${await less.getAttribute('id')}"]`
    await guests.fill('9')
    const before = await box(page, id)
    await more.click()
    await expect(guests).toHaveValue('10')
    expect(await box(page, id)).toEqual(before)
    expect((await box(page, lessId)).x).toBeLessThan(before.x)
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page)
    expect((await box(page, lessId)).x).toBeGreaterThan((await box(page, id)).x)
    await setBenchState(page, { dir: 'ltr' })
  })

  await expectResponsiveSweep(page, stage, {
    containerWidths: [720, 360, 240],
    preserveState: async () => { await expect(guests).toHaveValue('10') },
  })
  assertNoErrors()
})

test.describe('NumberField on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('taps step without opening the keyboard, with 44px targets in both schemes and directions', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'number-field')
    const water = stage.getByRole('spinbutton', { name: 'Glasses of water' })
    await stage.getByRole('button', { name: 'Increase Glasses of water' }).tap()
    await expect(water).toHaveValue('4')
    await stage.getByRole('button', { name: 'Decrease Glasses of water' }).tap()
    await expect(water).toHaveValue('3')
    await waitFrames(page)
    await expect(water).not.toBeFocused()
    await expect(water).toHaveAttribute('inputmode', 'numeric')

    for (const state of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'dark', dir: 'rtl' }] as const) {
      await setBenchState(page, state)
      await waitFrames(page)
      await expectNoHorizontalOverflow(stage)
      await expectTouchTargets(stage, 44)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
