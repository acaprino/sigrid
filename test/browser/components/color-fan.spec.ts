// The same paint sample can be picked on overlapping cards, by keyboard or with full-size touch controls.
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents, expectCleanAudit, expectNoHorizontalOverflow, expectResponsiveSweep, expectTouchTargets,
  getAudioSpy, getInteractionEvents, installAudioSpy, openBench, resetAudioSpy, setBenchState, waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

// A rotated sample's geometric centre can be underneath the neighbouring card.
async function exposedPoint(shade: Locator) {
  return shade.evaluate(node => {
    const box = node.getBoundingClientRect()
    for (let y = Math.floor(box.top); y < box.bottom; y += 2) {
      for (let x = Math.floor(box.left); x < box.right; x += 2) {
        if ([x - 2, x + 2].every(px => [y - 2, y + 2].every(py => document.elementFromPoint(px, py) === node))) {
          return { x, y }
        }
      }
    }
    throw new Error('No exposed patch of paint')
  })
}

const spread = (stage: Locator) => stage.evaluate(node => Number(getComputedStyle(node).getPropertyValue('--fan-spread')))

test('ColorFan previews under the pointer, commits once, cancels and preserves the shade through keyboard and layout changes', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, assertNoErrors, audioRequests } = await openBench(page, 'color-fan', { sound: true })
  const fan = stage.getByRole('group', { name: 'Paint' })
  const deck = fan.locator('[data-slot="color-fan-stage"]')
  const pin = fan.getByRole('button', { name: /colour fan/ })
  const value = stage.getByTestId('color-fan-telemetry')
  const initial = 'value:#e34432 changes:0'
  await expect(value).toHaveText(initial)
  await expect(fan.getByRole('radio', { name: 'Red, shade 3 of 5' })).toBeChecked()
  await expect(deck.locator('[data-fan-shade]')).toHaveCount(90)
  await expect(deck).toHaveAttribute('data-motion-mode', 'off')
  const origin = await pin.boundingBox()
  await pin.click()
  expect(await spread(deck)).toBe(0)
  await pin.press('Space')
  expect(await spread(deck)).toBe(1)
  await expect(pin).toBeFocused()
  expect(await pin.boundingBox()).toEqual(origin)

  const start = await exposedPoint(deck.locator('[data-fan-shade="#e34432"]'))
  const end = await exposedPoint(deck.locator('[data-fan-shade="#297abc"]'))
  const drag = async () => {
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 6 })
    await expect(pin).toBeFocused()
    await expect(fan.getByRole('status')).toContainText('#297ABC')
    await expect(value).toHaveText(initial)
  }
  await drag()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(fan.getByRole('status')).toContainText('#E34432')
  await drag()
  await page.mouse.move(1, 1)
  await page.mouse.up()
  await expect(value).toHaveText(initial)
  await expect(deck.locator('[data-preview]')).toHaveCount(0)

  await clearInteractionEvents(page)
  await drag()
  await page.mouse.up()
  await expect(value).toHaveText('value:#297abc changes:1')
  await expect(fan.getByRole('radio', { name: 'Blue, shade 3 of 5' })).toBeChecked()
  expect((await getInteractionEvents(page)).filter(e => e.kind === 'commit')).toEqual([
    expect.objectContaining({ source: 'pointer', label: 'Blue, shade 3 of 5' }),
  ])
  expect((await getAudioSpy(page)).oscillatorsStarted).toBe(0)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await resetAudioSpy(page)
  const next = fan.getByRole('button', { name: 'Next colour' })
  const nextBox = await next.boundingBox()
  await next.press('Enter')
  await expect(fan.getByRole('radio', { name: 'Slate, shade 3 of 5' })).toBeChecked()
  expect(await next.boundingBox()).toEqual(nextBox)
  await page.keyboard.press('Tab')
  await expect(fan.getByRole('radio', { checked: true })).toBeFocused()
  await page.keyboard.press('End')
  await expect(fan.getByRole('radio').last()).toBeChecked()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  const chosen = fan.getByRole('radio', { name: 'Slate, shade 2 of 5' })
  await expect(chosen).toBeChecked()
  await expect(chosen).toBeFocused()
  expect(await getInteractionEvents(page)).toContainEqual(expect.objectContaining({ kind: 'commit', source: 'keyboard', label: 'Slate, shade 2 of 5' }))
  await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
  expect(audioRequests).toEqual([])

  await expectResponsiveSweep(page, stage, {
    containerWidths: [720, 360, 240],
    preserveState: async () => {
      await expect(chosen).toBeChecked()
      await expect(chosen).toBeFocused()
    },
  })
  await setBenchState(page, { dir: 'rtl' })
  expect((await pin.boundingBox())!.x).toBeGreaterThan(origin!.x)
  expect((await deck.locator('[data-fan-shade]').last().boundingBox())!.x).toBeLessThan((await pin.boundingBox())!.x)
  await chosen.press('ArrowRight')
  await expect(fan.getByRole('radio').first()).toBeChecked()
  await setBenchState(page, { dir: 'ltr' })
  await stage.getByRole('button', { name: 'Disable deck' }).click()
  await expect(pin).toBeDisabled()
  await expect(fan.getByRole('radio').first()).toBeDisabled()
  const before = await value.innerText()
  await page.mouse.click(start.x, start.y)
  await expect(value).toHaveText(before)

  const custom = stage.getByRole('group', { name: 'Vernici' })
  await expect(stage.getByText('Nessun colore disponibile')).toBeVisible()
  await expect(custom.getByRole('radio')).toHaveCount(2)
  await expect(custom.getByRole('radio', { name: 'Alba, tonalità 2 di 2' })).toBeChecked()
  await custom.getByRole('button', { name: 'Apri la mazzetta' }).click()
  await custom.getByRole('button', { name: 'Colore precedente' }).click()
  await expect(custom.getByRole('radio', { name: 'Mare, tonalità 2 di 3' })).toBeChecked()
  await expectCleanAudit(page)
  assertNoErrors()
})

test('ColorFan reverses a moving hinge and settles immediately with reduced or disabled motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'color-fan', { motion: 'calm' })
  const fan = stage.getByRole('group', { name: 'Paint' })
  const deck = fan.locator('[data-slot="color-fan-stage"]')
  const pin = fan.getByRole('button', { name: /colour fan/ })
  const label = await fan.getByRole('status').textContent()
  for (const motion of ['calm', 'premium'] as const) {
    await setBenchState(page, { motion })
    await expect(deck).toHaveAttribute('data-motion-mode', 'on')
    const reversed = await pin.evaluate(async button => {
      if (!(button instanceof HTMLButtonElement)) throw new Error('Missing hinge button')
      const stage = button.parentElement!.querySelector<HTMLElement>('[data-slot="color-fan-stage"]')!
      button.click()
      for (let i = 0; i < 30; i++) {
        await new Promise(requestAnimationFrame)
        const current = Number(stage.style.getPropertyValue('--fan-spread'))
        if (current > 0 && current < 1) {
          button.click()
          return true
        }
      }
      return false
    })
    expect(reversed).toBe(true)
    await expect(pin).toHaveAttribute('aria-expanded', 'true')
    await expect.poll(() => spread(deck)).toBe(1)
  }

  // Catch a real moving card before the next frame and hold the pointer still over its centre.
  await pin.click()
  await expect.poll(() => spread(deck)).toBe(0)
  const frozen = await deck.evaluate(async node => {
    node.parentElement!.querySelector('button')!.click()
    for (let frame = 0; frame < 60; frame++) {
      await new Promise(requestAnimationFrame)
      const current = Number(getComputedStyle(node).getPropertyValue('--fan-spread'))
      if (current <= 0 || current >= 1) continue
      const box = node.querySelector('[data-fan-shade="#e34432"]')!.getBoundingClientRect()
      const init = { pointerId: 55, button: 0, isPrimary: true, bubbles: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 }
      const hit = document.elementFromPoint(init.clientX, init.clientY)!
      hit.dispatchEvent(new PointerEvent('pointerdown', init))
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const held = Number(getComputedStyle(node).getPropertyValue('--fan-spread'))
      hit.dispatchEvent(new PointerEvent('pointerup', init))
      return held === current
    }
    return false
  })
  expect(frozen).toBe(true)
  await expect.poll(() => spread(deck)).toBe(1)
  const custom = stage.getByRole('group', { name: 'Vernici' })
  await expect(custom.locator('[data-slot="color-fan-stage"]')).toHaveAttribute('data-motion-mode', 'off')
  await pin.click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(deck).toHaveAttribute('data-motion-mode', 'off')
  expect(await spread(deck)).toBe(0)
  await pin.click()
  expect(await spread(deck)).toBe(1)
  await expect(fan.getByRole('status')).toHaveText(label!)
  await expectCleanAudit(page)
  assertNoErrors()
})

test('ColorFan brings the chosen family forward without moving the pin or delaying the value', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'color-fan', { motion: 'premium' })
  const fan = stage.getByRole('group', { name: 'Paint' })
  const deck = fan.locator('[data-slot="color-fan-stage"]')
  const pin = fan.getByRole('button', { name: 'Close colour fan' })
  const current = deck.locator('[data-slot="color-fan-card"][data-current]')
  const mark = current.locator('[data-slot="color-fan-mark"]')
  await expect(deck).toHaveAttribute('data-stagger', 'true')
  await expect(mark).toHaveCSS('transition-duration', '0s')
  const initial = await pin.boundingBox()
  await fan.getByRole('button', { name: 'Next colour' }).press('Enter')
  await expect(stage.getByTestId('color-fan-telemetry')).toContainText('changes:1')
  await expect(mark).toHaveCSS('transition-property', 'scale')
  await expect(current).toHaveCSS('scale', '1 1.05')
  expect(await pin.boundingBox()).toEqual(initial)
  await setBenchState(page, { motion: 'calm' })
  await expect(deck).not.toHaveAttribute('data-stagger')
  await expect(current).toHaveCSS('scale', '1')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(mark).toHaveCSS('transition-duration', '0s')
  await expect(current).toHaveCSS('scale', 'none')
  assertNoErrors()
})

test.describe('ColorFan on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap, drag to open, cancel and choose, with a large alternative for every shade', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'color-fan')
    const fan = stage.getByRole('group', { name: 'Paint' })
    const deck = fan.locator('[data-slot="color-fan-stage"]')
    const value = stage.getByTestId('color-fan-telemetry')
    const red = deck.locator('[data-fan-shade="#e34432"]')
    await fan.getByRole('button', { name: 'Close colour fan' }).tap()
    expect(await spread(deck)).toBe(0)
    await test.step('a finger drags the fan open, cancels a preview and chooses one', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      const touch = await page.context().newCDPSession(page)
      try {
        const down = async () => touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [await exposedPoint(red)] })
        const move = async (point: { x: number; y: number }) => {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
          await waitFrames(page)
        }
        const up = async (type: 'touchCancel' | 'touchEnd') => touch.send('Input.dispatchTouchEvent', { type, touchPoints: [] })
        const folded = await exposedPoint(red)
        await down()
        await move({ x: folded.x + 100, y: folded.y })
        expect(await spread(deck)).toBeGreaterThan(0.5)
        expect(await spread(deck)).toBeLessThan(1)
        await up('touchEnd')
        await expect(fan.getByRole('button', { name: 'Close colour fan' })).toBeVisible()
        const green = await exposedPoint(deck.locator('[data-fan-shade="#78a271"]'))
        for (const end of ['touchCancel', 'touchEnd'] as const) {
          await down()
          await move(green)
          await expect(fan.getByRole('status')).toContainText('#78A271')
          await expect(value).toHaveText('value:#e34432 changes:0')
          // Hold the preview before lifting. A one-frame fling suppresses Chrome's next synthetic click.
          await waitFrames(page, 10)
          await up(end)
          await expect(deck.locator('[data-preview]')).toHaveCount(0)
        }
      } finally {
        await touch.detach()
      }
      await expect(value).toHaveText('value:#78a271 changes:1')
    })
    // Where no finger could move, the fan opens with its button; then two choices more by tapping.
    if (browserName !== 'chromium') await fan.getByRole('button', { name: 'Open colour fan' }).tap()
    await expect.poll(() => spread(deck)).toBe(1)
    const changes = Number(/changes:(\d+)/.exec(await value.innerText())![1])
    await fan.locator('[data-slot="radio-group-item"]').first().tap()
    await expect(fan.getByRole('radio').first()).toBeChecked()
    const point = await exposedPoint(red)
    await page.touchscreen.tap(point.x, point.y)
    await expect(value).toHaveText(`value:#e34432 changes:${changes + 2}`)
    for (const [scheme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['dark', 'rtl'], ['light', 'rtl']] as const) {
      await setBenchState(page, { scheme, dir })
      await expectNoHorizontalOverflow(stage)
      await expectTouchTargets(stage)
      const sizes = await fan.locator('[data-slot="radio-group-item"]').evaluateAll(items =>
        items.map(item => Math.min(item.getBoundingClientRect().width, item.getBoundingClientRect().height)))
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44)
      await expectCleanAudit(page, { touch: true })
    }
    assertNoErrors()
  })
})
