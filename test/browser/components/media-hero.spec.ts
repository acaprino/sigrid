// Per-component Playwright E2E suite for `MediaHero` and the parts it is composed with on one screen: `MediaCard captionAt="below"
// done`, `ProgressSegments parts`, `Metric unit` and the quiet action of `BottomTabs`.
import { expect, test, type Locator } from 'playwright/test'
import { expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

const fill = (el: Locator) => el.evaluate((node) => getComputedStyle(node).backgroundColor)
/** A colour as painted (0 to 255, with its alpha): a computed `color-mix()` serialises its channels from 0 to 1. */
const painted = (el: Locator) => el.evaluate((node) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const pen = canvas.getContext('2d')!
  pen.fillStyle = getComputedStyle(node).backgroundColor
  pen.fillRect(0, 0, 1, 1)
  return [...pen.getImageData(0, 0, 1, 1).data] as [number, number, number, number]
})
const ink = (el: Locator) => el.evaluate((node) => getComputedStyle(node).color)

test('MediaHero keeps one height in every state, its action and Undo in one place, and the words on their own ground', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { stage, assertNoErrors } = await openBench(page, 'media-hero', { fullscreen: true, theme: 'kinetic' })
  const hero = stage.locator('[data-slot="media-hero"]')
  const heroStage = hero.locator('[data-slot="media-hero-stage"]')
  const actions = hero.locator('[data-slot="media-hero-actions"]')
  const state = (name: string) => stage.getByRole('button', { name, exact: true })
  const height = async () => (await heroStage.boundingBox())!.height

  await test.step('the picture is asked for at once, named by the title, with its credit', async () => {
    await expect(hero).toHaveAttribute('data-state', 'image')
    await expect(hero.locator('img').first()).toHaveAttribute('loading', 'eager')
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Fusilli with chicken, peppers and rocket')
    await expect(hero.locator('[data-slot="media-hero-credit"]')).toHaveText('Image made with AI')
  })

  await test.step('a hint opened over the picture keeps the colours of the theme, not those of the words there', async () => {
    // A theme written on a scope inside the page: the overlay copies its colours from the control that opened it.
    await stage.evaluate((el) => { el.dataset.theme = document.documentElement.dataset.theme })
    await hero.getByRole('button', { name: 'Open the calendar' }).hover()
    const hint = page.locator('[data-slot="tooltip-content"]').filter({ hasText: 'Open the calendar' })
    await expect(hint).toBeVisible()
    const theme = await stage.evaluate((el) => {
      const probe = el.appendChild(document.createElement('i'))
      probe.style.backgroundColor = 'var(--color-ink)'
      const colour = getComputedStyle(probe).backgroundColor
      probe.remove()
      return colour
    })
    expect(await fill(hint)).toBe(theme)
    await page.mouse.move(0, 0)
    await expect(hint).toHaveCount(0)
    await stage.evaluate((el) => { delete el.dataset.theme })
  })

  await test.step('a long name stays on three close lines, and the picture before leaves with its name', async () => {
    const before = await hero.locator('[data-slot="media-hero-picture"] img').elementHandle()
    await stage.getByRole('button', { name: /^Dinner/ }).click()
    const title = hero.getByRole('heading', { level: 1 })
    await expect(title).toHaveText(/^Potato gnocchi/)
    // The tile is gone from the list: the keyboard goes on from the name it has become, which is no Tab stop.
    await expect(title).toBeFocused()
    await expect(title).toHaveAttribute('tabindex', '-1')
    expect(await before!.evaluate((el) => el.isConnected)).toBe(false)
    expect(await title.evaluate((el) => {
      const line = parseFloat(getComputedStyle(el).lineHeight)
      return { lines: Math.round(el.getBoundingClientRect().height / line) <= 3, close: line <= parseFloat(getComputedStyle(el).fontSize) * 1.15 }
    })).toEqual({ lines: true, close: true })
    expect(await fill(hero.locator('[data-slot="media-hero-picture"] > [data-slot="picture"]')), 'the ground of a picture on its way').toBe(await fill(heroStage))
    await stage.getByRole('button', { name: /^Lunch/ }).click()
    await expect(title).toHaveText('Fusilli with chicken, peppers and rocket')
  })

  const full = await height()
  await test.step('a picture on its way, none, a broken one and a live view keep the height; only the last two differ in ground', async () => {
    const dark = await fill(heroStage)
    const solid = actions.getByRole('button', { name: /^Log ·/ })
    const pair = [await fill(solid), await ink(solid)]
    await state('pending').click()
    await expect(hero).toHaveAttribute('data-state', 'pending')
    await expect(hero.locator('[data-slot="media-hero-credit"]')).toHaveCount(0)
    expect(await height()).toBeCloseTo(full, 0)
    expect(await fill(heroStage)).toBe(dark)
    for (const name of ['empty', 'broken']) {
      await state(name).click()
      await expect(hero).toHaveAttribute('data-state', 'empty')
      await expect(hero.locator('[data-slot="media-hero-picture"]')).toHaveCount(0)
      expect(await height()).toBeCloseTo(full, 0)
      // The brand is the ground, and the solid button takes the same pair the other way round.
      expect(await fill(heroStage)).toBe(pair[0])
      expect([await ink(solid), await fill(solid)]).toEqual(pair)
      await solid.hover()
      await waitFrames(page, 12)
      expect([await ink(solid), await fill(solid)], 'under the pointer').toEqual(pair)
      await page.mouse.move(0, 0)
      await expectCleanAudit(page)
    }
    await state('media').click()
    await expect(hero).toHaveAttribute('data-state', 'image')
    await hero.locator('[data-slot="media-hero-media"]').getByRole('button').click()
    // The keyboard meets the actions of the screen before what is inside the live view.
    expect(await actions.evaluate((el) => el.compareDocumentPosition(el.ownerDocument.querySelector('[data-slot="media-hero-media"]')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy()
    await expect(hero.getByRole('button', { name: 'Turn the plate · 1' })).toBeVisible()
    await state('image').click()
  })

  await test.step('logging fills the part of the day, marks the tile and leaves Undo where the button was', async () => {
    const parts = stage.locator('[data-slot="progress-segment"]')
    const bar = stage.getByRole('progressbar', { name: 'Meals logged today' })
    const widths = await parts.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width))
    expect(widths[1]! / widths[2]!).toBeCloseTo(710 / 266, 1)
    await expect(bar).toHaveAttribute('aria-valuenow', '426')
    await expect(bar).toHaveAttribute('aria-valuemax', '2163')
    const log = actions.getByRole('button', { name: /^Log ·/ })
    const before = await log.boundingBox()
    await log.click()
    const undo = actions.getByRole('button', { name: 'Undo', exact: true })
    expect(await undo.boundingBox()).toEqual(before)
    await expect(bar).toHaveAttribute('aria-valuenow', '1136')
    await expect(stage.locator('[data-slot="metric-unit"]')).toHaveText('kcal')

    // Out of order: undo lunch, log dinner. The two filled parts are the first and the last.
    await undo.click()
    await stage.locator('[data-slot="media-card"]').filter({ hasText: 'Dinner' }).click()
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Potato gnocchi with turkey breast, tomatoes and peppers')
    await actions.getByRole('button', { name: /^Log ·/ }).click()
    expect(await parts.evaluateAll((all) => all.map((el) => el.hasAttribute('data-filled')))).toEqual([true, false, false, true])
    const breakfast = stage.getByRole('button', { name: /Breakfast/ })
    await expect(breakfast).toHaveAccessibleName(/Complete/)
    await expect(breakfast.locator('[data-slot="media-card-done"]')).toBeVisible()
  })

  await test.step('dark glass stays dark over the picture and the action of the bar is not the brand', async () => {
    const open = actions.getByRole('button', { name: 'Open', exact: true })
    const plus = stage.locator('[data-slot="bottom-tabs-action"] button')
    for (const theme of ['kinetic', 'ashfall', 'neotokyo'] as const) {
      await setBenchState(page, { theme })
      expect(await ink(open), theme).toBe('rgb(255, 255, 255)')
      const [r, g, b, a] = await painted(open)
      expect(Math.max(r, g, b), theme).toBeLessThan(60)
      expect(a, theme).toBeGreaterThan(150)
      const raised = await plus.evaluate((el) => {
        const probe = el.parentElement!.appendChild(document.createElement('i'))
        probe.style.backgroundColor = 'var(--color-raised)'
        const colour = getComputedStyle(probe).backgroundColor
        probe.remove()
        return colour
      })
      expect(await fill(plus), theme).toBe(raised)
    }
    await setBenchState(page, { theme: 'kinetic' })
    await expect(plus).toHaveAttribute('data-variant', 'outline')
  })

  await test.step('it reflows from a wide window to a small phone in both schemes and directions', async () => {
    await expectResponsiveSweep(page, stage)
    await page.setViewportSize({ width: 320, height: 640 })
    await waitFrames(page, 3)
    await expectNoHorizontalOverflow(stage)
    // The solid button is in sight without scrolling.
    const box = (await actions.boundingBox())!
    expect(box.y + box.height).toBeLessThan(640 - 52)
  })
  assertNoErrors()
})

test.describe('MediaHero on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('its controls and the tiles have the room of a finger', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'media-hero', { fullscreen: true, theme: 'kinetic' })
    const hero = stage.locator('[data-slot="media-hero"]')
    await hero.getByRole('button', { name: /^Log ·/ }).tap()
    await expect(hero.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()
    for (const patch of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'light', dir: 'rtl' }] as const) {
      await setBenchState(page, patch)
      await expectTouchTargets(hero)
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
