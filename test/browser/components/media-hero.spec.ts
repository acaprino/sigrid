// Per-component Playwright E2E suite for `MediaHero` and the parts it is composed with on one screen: `MediaCard captionAt="below"
// done`, `ProgressSegments parts`, `Metric unit` and the quiet action of `BottomTabs`.
import { expect, test, type Locator } from 'playwright/test'
import { expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets, openBench, setBenchState, waitFrames } from '../helpers/component-contract'

const fill = (el: Locator) => el.evaluate((node) => getComputedStyle(node).backgroundColor)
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
      await expectCleanAudit(page)
    }
    await state('media').click()
    await expect(hero).toHaveAttribute('data-state', 'image')
    await hero.locator('[data-slot="media-hero-media"]').getByRole('button').click()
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
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Salmon with polenta and green beans')
    await actions.getByRole('button', { name: /^Log ·/ }).click()
    expect(await parts.evaluateAll((all) => all.map((el) => el.hasAttribute('data-filled')))).toEqual([true, false, false, true])
    const breakfast = stage.getByRole('button', { name: /Breakfast/ })
    await expect(breakfast).toHaveAccessibleName(/Complete/)
    await expect(breakfast.locator('[data-slot="media-card-done"]')).toBeVisible()
  })

  await test.step('dark glass stays dark over the picture and the action of the bar is not the brand', async () => {
    const open = actions.getByRole('button', { name: 'Open', exact: true })
    for (const theme of ['kinetic', 'ashfall', 'neotokyo'] as const) {
      await setBenchState(page, { theme })
      expect(await ink(open), theme).toBe('rgb(255, 255, 255)')
      const [r] = (await fill(open)).match(/[\d.]+/g)!.map(Number)
      expect(r, theme).toBeLessThan(60)
    }
    await setBenchState(page, { theme: 'kinetic' })
    const plus = stage.locator('[data-slot="bottom-tabs-action"] button')
    expect(await fill(plus)).not.toBe(await stage.evaluate((el) => getComputedStyle(el).getPropertyValue('--color-primary')))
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
