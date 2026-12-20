// The same navigation from a keyboard, a held pointer and a phone, including interrupted reveals.
import { expect, test, type Page } from 'playwright/test'
import { THEME_PRESET_IDS } from '../../../src/theme-presets'
import {
  escapeLayer, expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getAudioSpy, getInteractionEvents, installAudioSpy, openBench, setBenchState, waitFrames,
} from '../helpers/component-contract'

const menu = (page: Page) => page.locator('[data-slot="fullscreen-menu"]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('FullscreenMenu selection, focus, layouts and live resizing', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'fullscreen-menu')
  const panel = menu(page)
  const opener = button(page, 'Places')
  const current = panel.locator('[aria-current="page"]')
  await expect(button(page, 'Empty')).toBeDisabled()

  await test.step('Tab stays in the dialog and skips unavailable destinations', async () => {
    await opener.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Places' })).toBeVisible()
    await expect(current).toHaveText('Drafts')
    await expect(button(page, 'Later')).toBeDisabled()
    await button(page, 'Drafts').press('Tab')
    await expect(button(page, 'Saved')).toBeFocused()
    await button(page, 'Close').press('Tab')
    await expect(panel.getByRole('button').first()).toBeFocused()
    await escapeLayer(page, panel)
    await expect(panel).toBeHidden()
    await expect(opener).toBeFocused()
    await opener.press('Space')
    await button(page, 'Saved').press('Enter')
    await expect(stage.getByText('Current saved · Repeats 0')).toBeVisible()
    await expect(opener).toBeFocused()
  })

  await test.step('big type follows title tokens, grid selection survives window and container changes', async () => {
    await button(page, 'Big type').click()
    await opener.click()
    const label = button(page, 'Saved').getByText('Saved')
    expect(await label.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(16)
    await expectCleanAudit(page)
    await button(page, 'Saved').click()
    await expect(stage.getByText('Current saved · Repeats 1')).toBeVisible()
    await button(page, 'Tile grid').click()
    await opener.click()
    await expect(current).toHaveText('Saved')
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(current).toHaveText('Saved')
        expect(await panel.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() })
      },
    })
    await setBenchState(page, { dir: 'rtl' })
    const tiles = panel.locator('[data-slot="hub-grid-item"]')
    expect((await tiles.first().boundingBox())!.x).toBeGreaterThan((await tiles.nth(1).boundingBox())!.x)
    await button(page, 'Archive').click()
    await expect(opener).toBeFocused()
    await expect(stage.getByText('Current archive · Repeats 1')).toBeVisible()
  })

  await test.step('internal visibility and Italian close button', async () => {
    await button(page, 'Pagine').click()
    await expect(current).toHaveText('Archive')
    await button(page, 'Chiudi').click()
    await expect(button(page, 'Pagine')).toBeFocused()
  })
  assertNoErrors()
})

// Read the actual browser animation during entry. A class or data attribute alone cannot prove it played.
test('FullscreenMenu entrances, interrupted motion and user settings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await installAudioSpy(page)
  const { assertNoErrors, audioRequests } = await openBench(page, 'fullscreen-menu', { motion: 'premium', sound: true })
  const panel = menu(page)
  const opener = button(page, 'Places')
  const close = async () => {
    await escapeLayer(page, panel)
    await expect(opener).toBeFocused()
  }
  const reveal = async () => {
    await opener.click({ delay: 80 })
    return panel.evaluate(el => {
      const animation = el.getAnimations().find(a => (a.effect as KeyframeEffect).getKeyframes().some(k => k['clipPath']))
      if (!animation?.effect) return null
      const effect = animation.effect as KeyframeEffect
      const duration = Number(effect.getTiming().duration)
      animation.currentTime = duration / 2
      return { duration, clip: getComputedStyle(el).clipPath, first: String(effect.getKeyframes()[0]?.['clipPath']) }
    })
  }
  const still = async () => {
    expect(await reveal()).toBeNull()
    await expect(panel).toHaveCSS('clip-path', 'none')
    await close()
  }
  await test.step('six real masks with no change to the final hit area', async () => {
    await button(page, 'Double pace').click()
    // Warm up the lazy engine, then reopen from a real held press.
    await opener.click()
    await close()
    for (const [name, shape] of [
      ['Circle reveal', 'circle('], ['Curtain drop', 'inset('], ['Blinds', 'polygon('],
      ['Push back', 'inset('], ['Liquid blob', 'path('], ['Pill expand', 'inset('],
    ] as const) {
      await button(page, name).click()
      const frame = await reveal()
      expect(frame?.clip, name).toContain(shape)
      expect(frame?.clip, name).not.toEqual(frame?.first)
      // The panel has its own Close button. Don't morph the covered trigger's geometry.
      // The normal opacity change on hover still belongs to the button.
      const icon = page.locator('[data-menu-page] button[aria-label="Places"] svg')
      expect(await icon.evaluate(el => el.getAnimations({ subtree: true }).some(a =>
        (a.effect as KeyframeEffect).getKeyframes().some(k => k['transform'] !== undefined)
      )), name).toBe(false)
      if (name === 'Pill expand') expect(frame?.first).toContain('round')
      if (name === 'Push back') {
        const pageScale = () => page.locator('[data-menu-page]').evaluate(el => getComputedStyle(el).scale)
        await expect.poll(async () => Number.parseFloat(await pageScale())).toBeLessThan(1)
        await close()
        await expect.poll(pageScale).toBe('none')
      } else {
        if (name === 'Liquid blob') await expect(panel).toHaveCSS('clip-path', 'none')
        await close()
      }
    }
  })
  await test.step('pace, speed, preset, opt-out and a live system interruption', async () => {
    const rich = await reveal()
    expect(rich!.duration).toBeGreaterThan(340)
    await close()
    await button(page, 'Slower expansion').click()
    expect((await reveal())!.duration).toBeCloseTo(rich!.duration * 1.5, -1)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(panel).toHaveCSS('clip-path', 'none')
    await expect(panel.getByText('Drafts')).toBeVisible()
    await close()
    await still()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'calm' })
    expect((await reveal())!.duration).toBeLessThan(rich!.duration)
    await close()
    await button(page, 'Disable expansion').click()
    await still()
    await setBenchState(page, { motion: 'premium' })
    await button(page, 'Local switch').click()
    await still()
    await button(page, 'Local switch').click()
    await button(page, 'Minimal').click()
    await still()
    await setBenchState(page, { motion: 'off' })
    await still()
  })
  // Navigation alone does not commit an action or make a sound.
  expect(audioRequests).toEqual([])
  expect((await getInteractionEvents(page)).filter(e => e.kind === 'commit')).toEqual([])
  expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)
  assertNoErrors()
})

test.describe('FullscreenMenu on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('touch navigation, target sizes, contrast and direction', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'fullscreen-menu')
    await button(page, 'Pill expand').tap()
    const trigger = button(page, 'Places')
    expect(await trigger.evaluate(el => parseFloat(getComputedStyle(el).borderRadius) >= el.clientHeight / 2)).toBe(true)
    await page.evaluate(() => {
      const root = document.documentElement.style
      root.setProperty('--safe-top', '32px')
      root.setProperty('--safe-left', '24px')
      root.setProperty('--safe-right', '16px')
    })
    await expectTouchTargets(stage)
    for (const [layout, scheme, dir] of [
      ['List', 'light', 'ltr'], ['Big type', 'dark', 'ltr'], ['Tile grid', 'light', 'rtl'],
    ] as const) {
      await setBenchState(page, { scheme, dir })
      await button(page, layout).tap()
      await button(page, 'Places').tap()
      await waitFrames(page, 2)
      const close = (await button(page, 'Close').boundingBox())!
      expect(close.y).toBeGreaterThanOrEqual(32)
      expect(close.x).toBeGreaterThanOrEqual(24)
      expect(close.x + close.width).toBeLessThanOrEqual(390 - 16)
      await expectTouchTargets(menu(page))
      await expectNoHorizontalOverflow(stage)
      await expectCleanAudit(page, { touch: true })
      // Andante's title face has taller glyphs than its line box. Check ink boundaries after
      // the actual theme fonts arrive, with the same menu still open and the same place selected.
      if (layout === 'Big type') {
        for (const theme of THEME_PRESET_IDS) {
          await setBenchState(page, { theme })
          await page.evaluate(async () => { await document.fonts.ready })
          await expectCleanAudit(page, { touch: true })
        }
        await setBenchState(page, { theme: 'base' })
      }
      await button(page, 'Archive').tap()
      await expect(menu(page)).toBeHidden()
      await expect(stage.getByText(/^Current archive/)).toBeVisible()
    }
    assertNoErrors()
  })
})
