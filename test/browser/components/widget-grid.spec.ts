// Per-component Playwright E2E suite for `WidgetGrid` (headingLevel, clamped negative rowHeight, keyboard/pointer
// resize & reorder, Escape non-bubbling cancel, mid-drag removal & editable teardown, secondary pointerId isolation,
// pointercancel rollback, interactive tile controls & touch-press guards, RTL mirroring, Italian localization,
// desktop [720, 360, 240] narrow 2-column adaptation, responsive sweep, 390px touch mobile audit, and the cells' springs
// under Rich, Calm, motion off and a motion change mid-drag).
import { expect, test, type Locator, type Page } from 'playwright/test'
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

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

type TileFrame = { t: number; x: number; z: number; tilt: number; shadow: number; none: boolean }

/** Records the first tile's transform channels every frame until `stopTileFrames`. */
async function startTileFrames(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __tileFrames: TileFrame[]; __tileRaf: number }
    w.__tileFrames = []
    const tick = () => {
      const tile = document.querySelector<HTMLElement>('[data-slot="widget-tile"]')!
      const transform = getComputedStyle(tile).transform
      const m = new DOMMatrix(transform === 'none' ? undefined : transform)
      const shadow = tile.querySelector('[data-slot="widget-lift-shadow"]')!
      w.__tileFrames.push({
        t: performance.now(),
        x: m.m41,
        z: m.m43,
        tilt: (Math.max(Math.abs(Math.asin(Math.max(-1, Math.min(1, m.m13)))), Math.abs(Math.asin(Math.max(-1, Math.min(1, m.m23))))) * 180) / Math.PI,
        shadow: Number(getComputedStyle(shadow).opacity),
        none: transform === 'none',
      })
      w.__tileRaf = requestAnimationFrame(tick)
    }
    w.__tileRaf = requestAnimationFrame(tick)
  })
}

async function stopTileFrames(page: Page): Promise<TileFrame[]> {
  return page.evaluate(() => {
    const w = window as unknown as { __tileFrames: TileFrame[]; __tileRaf: number }
    cancelAnimationFrame(w.__tileRaf)
    return w.__tileFrames
  })
}

/** Keyboard lift then drop of Revenue, sampled: how the cell rises and settles back. */
async function liftAndDrop(page: Page, grip: Locator) {
  await grip.focus()
  await startTileFrames(page)
  await page.keyboard.press('Space')
  await page.waitForTimeout(450)
  const rise = await stopTileFrames(page)
  await startTileFrames(page)
  await page.keyboard.press('Space')
  await page.waitForTimeout(450)
  return { rise, fall: await stopTileFrames(page) }
}

test('WidgetGrid keyboard/pointer resize & reorder, teardown, RTL, Italian and responsive sweep', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'widget-grid')
  const telemetry = stage.getByTestId('widget-grid-telemetry')
  const widgets = stage.getByRole('list', { name: 'Dashboard', exact: true })

  await test.step('headingLevel={2} renders h2 tile headings, invalid negative rowHeight clamps safely, and keyboard resize updates span and detail level', async () => {
    await expect(stage.locator('h1')).toHaveCount(1)
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Revenue', 'Users', 'Notes'])

    // Negative rowHeight (-12) clamps safely to MIN_ROW_HEIGHT (48px) without breaking tile headings.
    const clampBtn = stage.getByRole('button', { name: 'Clamp negative rowHeight', exact: true })
    await clampBtn.click()
    await expect(clampBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(widgets).toHaveCSS('grid-auto-rows', '48px')
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Revenue', 'Users', 'Notes'])
    const clampedTileBox = await requireBox(widgets.getByRole('listitem').first())
    expect(Math.round(clampedTileBox.height)).toBe(48)

    await clampBtn.click()
    await expect(clampBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(widgets).toHaveCSS('grid-auto-rows', '176px')

    // Keyboard resize across 2..6 columns updates span, detail level (`small` -> `medium` -> `large`) and aria-label live.
    const resize = widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })
    await expect(widgets.getByText('revenue:small', { exact: true })).toBeVisible()
    await resize.focus()
    await page.keyboard.press('ArrowRight')
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 3 of 6 columns', exact: true })).toBeAttached()
    await expect(widgets.getByText('revenue:medium', { exact: true })).toBeVisible()
    await expect(widgets.locator('[data-slot="widget-tile"]').first()).toHaveAttribute('data-span', '3')
    await expect(widgets.locator('[data-slot="widget-tile"]').first()).toHaveAttribute('data-size', 'medium')

    await page.keyboard.press('ArrowUp')
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns', exact: true })).toBeAttached()
    await page.keyboard.press('ArrowUp')
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 5 of 6 columns', exact: true })).toBeAttached()
    await expect(widgets.getByText('revenue:large', { exact: true })).toBeVisible()
    await expect(widgets.locator('[data-slot="widget-tile"]').first()).toHaveAttribute('data-span', '5')
    await expect(widgets.locator('[data-slot="widget-tile"]').first()).toHaveAttribute('data-size', 'large')
  })

  await test.step('keyboard lift, ArrowRight move and Escape cancel roll back order without bubbling to an outer Escape handler', async () => {
    const grip = widgets.getByRole('button', { name: 'Move Revenue (large)', exact: true })
    await grip.focus()
    await page.keyboard.press('Space')
    await expect(grip).toHaveAttribute('aria-pressed', 'true')
    await expect(stage.locator('[data-slot="widget-slots"]')).toBeVisible()
    await expect(widgets.locator('[data-slot="widget-tile"][data-dimmed]')).toHaveCount(2)

    await page.keyboard.press('ArrowRight')
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Users', 'Revenue', 'Notes'])
    await expect(grip).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(grip).toHaveAttribute('aria-pressed', 'false')
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Revenue', 'Users', 'Notes'])
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)
    await expect(telemetry).toContainText('outerEsc:0')

    // Confirm the outer Escape handler is live when no keyboard drag is active, proving Escape stopped propagation above.
    await page.keyboard.press('Escape')
    await expect(telemetry).toContainText('outerEsc:1')
    await stage.getByRole('button', { name: 'Reset grid', exact: true }).click()
    await expect(telemetry).toContainText('outerEsc:0')
  })

  await test.step('removing a lifted item externally and toggling editable={false} mid-drag tear down active drag and clear dimmed state', async () => {
    // Lift Revenue via keyboard, verify sibling dimming, then remove Revenue externally without blurring grip first.
    const revGrip = widgets.getByRole('button', { name: 'Move Revenue (small)', exact: true })
    await revGrip.focus()
    await page.keyboard.press('Space')
    await expect(revGrip).toHaveAttribute('aria-pressed', 'true')
    await expect(widgets.locator('[data-slot="widget-tile"][data-dimmed]')).toHaveCount(2)

    await stage.getByRole('button', { name: 'Remove Revenue', exact: true }).click()
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Users', 'Notes'])
    await expect(widgets.locator('[data-slot="widget-tile"][data-dimmed]')).toHaveCount(0)
    await expect(widgets.locator('[data-slot="widget-tile"][data-lifted]')).toHaveCount(0)
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)

    // Lift Users via keyboard, then turn editable off mid-drag: handles vanish and dimmed state clears cleanly.
    const usersGrip = widgets.getByRole('button', { name: 'Move Users (medium)', exact: true })
    await usersGrip.focus()
    await page.keyboard.press('Space')
    await expect(usersGrip).toHaveAttribute('aria-pressed', 'true')
    await expect(widgets.locator('[data-slot="widget-tile"][data-dimmed]')).toHaveCount(1)

    await stage.getByRole('button', { name: 'Toggle editable', exact: true }).click()
    await expect(widgets.getByRole('button', { name: /Move|Resize/ })).toHaveCount(0)
    await expect(widgets.locator('[data-slot="widget-tile"][data-dimmed]')).toHaveCount(0)
    await expect(widgets.locator('[data-slot="widget-tile"][data-lifted]')).toHaveCount(0)
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)

    await stage.getByRole('button', { name: 'Reset grid', exact: true }).click()
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Revenue', 'Users', 'Notes'])
  })

  await test.step('real pointer resize drag handles Escape rollback, secondary pointerId isolation, pointercancel rollback and commit', async () => {
    const firstTile = widgets.locator('[data-slot="widget-tile"]').first()
    await firstTile.scrollIntoViewIfNeeded()
    await firstTile.hover()

    const revResize = widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })
    const gridBox = await requireBox(widgets)
    const handleBox = await requireBox(revResize)
    const colW = (gridBox.width + 12) / 6
    const startX = handleBox.x + handleBox.width / 2
    const startY = handleBox.y + handleBox.height / 2

    // Real pointer resize drag -> live span update -> Escape rollback without bubbling.
    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await expect(stage.locator('[data-slot="widget-slots"]')).toBeVisible()
    await page.mouse.move(startX + colW * 2, startY, { steps: 6 })
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns', exact: true })).toBeAttached()
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })).toBeAttached()
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)
    await expect(telemetry).toContainText('outerEsc:0')

    // Real pointer resize drag ignores mismatched secondary pointerId and rolls back on matching pointercancel.
    const activePointerIdPromise = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          window.addEventListener('pointerdown', (ev) => resolve(ev.pointerId), { once: true, capture: true })
        }),
    )
    await page.mouse.move(startX, startY)
    await page.mouse.down()
    const activePointerId = await activePointerIdPromise
    await page.evaluate(
      ({ otherId, x, y }) => {
        window.dispatchEvent(new PointerEvent('pointermove', { pointerId: otherId, clientX: x, clientY: y }))
        window.dispatchEvent(new PointerEvent('pointerup', { pointerId: otherId, clientX: x, clientY: y }))
      },
      { otherId: activePointerId + 1, x: startX + colW * 3, y: startY },
    )
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })).toBeAttached()

    await page.mouse.move(startX + colW * 2, startY, { steps: 6 })
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns', exact: true })).toBeAttached()
    await page.evaluate((id) => {
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id }))
    }, activePointerId)
    await page.mouse.up()
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })).toBeAttached()
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)

    // Real pointer resize drag commits on pointerup.
    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await page.mouse.move(startX + colW * 2, startY, { steps: 6 })
    await page.mouse.up()
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 4 of 6 columns', exact: true })).toBeAttached()
    await expect(widgets.getByText('revenue:medium', { exact: true })).toBeVisible()
    await expect(stage.locator('[data-slot="widget-slots"]')).toHaveCount(0)

    await page.mouse.move(0, 0)
    await stage.getByRole('button', { name: 'Reset grid', exact: true }).click()
  })

  await test.step('interactive tile button clicks without lifting, touch press on interactive descendant does not lift, and touch press suppresses contextmenu', async () => {
    const taskBtn = widgets.getByRole('button', { name: 'Mark task', exact: true })
    const notesGrip = widgets.getByRole('button', { name: 'Move Notes (medium)', exact: true })

    // A control on the edge of the body has the room of its focus ring (4px) inside what clips it.
    const room = await taskBtn.evaluate((el) => {
      const box = el.getBoundingClientRect()
      return ['[data-slot="widget-scroll"]', '[data-slot="widget-body"]'].map((clip) => {
        const edge = el.closest(clip)!.getBoundingClientRect()
        return Math.min(box.left - edge.left, box.top - edge.top)
      })
    })
    for (const step of room) expect(step).toBeGreaterThanOrEqual(3.9)

    await taskBtn.click()
    await expect(telemetry).toContainText('tasks:1')
    await expect(notesGrip).toHaveAttribute('aria-pressed', 'false')

    // Long touch press on an interactive button inside a tile never starts card long-press lift.
    await taskBtn.evaluate((el) => {
      const box = el.getBoundingClientRect()
      el.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 40,
          isPrimary: true,
          pointerType: 'touch',
          clientX: box.left + box.width / 2,
          clientY: box.top + box.height / 2,
        }),
      )
    })
    await page.waitForTimeout(420)
    await expect(notesGrip).toHaveAttribute('aria-pressed', 'false')
    await page.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 40, pointerType: 'touch' }))
    })

    // Touch press on a tile suppresses Safari/iOS MouseEvent contextmenu.
    const firstTile = widgets.locator('[data-slot="widget-tile"]').first()
    const prevented = await firstTile.evaluate((tile) => {
      const box = tile.getBoundingClientRect()
      tile.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 41,
          isPrimary: true,
          pointerType: 'touch',
          clientX: box.left + 20,
          clientY: box.top + 20,
        }),
      )
      const ctx = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
      tile.dispatchEvent(ctx)
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 41, pointerType: 'touch' }))
      return ctx.defaultPrevented
    })
    expect(prevented).toBe(true)
  })

  await test.step('RTL mirrors horizontal resize & reorder arrows and Italian WordsProvider localizes labels', async () => {
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    expect(await widgets.evaluate((el) => getComputedStyle(el).direction)).toBe('rtl')

    // In RTL, Revenue (first tile) stands to the physical right of Users (second tile).
    const tiles = widgets.locator('[data-slot="widget-tile"]')
    const revBox = await requireBox(tiles.nth(0))
    const usersBox = await requireBox(tiles.nth(1))
    expect(revBox.x).toBeGreaterThan(usersBox.x)

    // ArrowLeft grows span and moves lifted tile forward in RTL.
    const rtlResize = widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })
    await rtlResize.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 3 of 6 columns', exact: true })).toBeAttached()

    const rtlGrip = widgets.getByRole('button', { name: 'Move Revenue (medium)', exact: true })
    await rtlGrip.focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowLeft')
    await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Users', 'Revenue', 'Notes'])
    await page.keyboard.press('Space')
    await expect(rtlGrip).toHaveAttribute('aria-pressed', 'false')

    await setBenchState(page, { dir: 'ltr' })
    await stage.getByRole('button', { name: 'Reset grid', exact: true }).click()

    // Italian localization via WordsProvider.
    const italianToggle = stage.getByRole('button', { name: 'Italian words', exact: true })
    await italianToggle.click()
    await expect(widgets.getByRole('button', { name: 'Sposta Revenue (piccolo)', exact: true })).toBeAttached()
    await expect(widgets.getByRole('button', { name: 'Ridimensiona Revenue, 2 di 6 colonne', exact: true })).toBeAttached()
    await italianToggle.click()
    await expect(widgets.getByRole('button', { name: 'Move Revenue (small)', exact: true })).toBeAttached()
  })

  await test.step('desktop [720, 360, 240] adapts cleanly to 2-column narrow grid and expectResponsiveSweep passes in light, dark and RTL', async () => {
    await widgets.getByRole('button', { name: 'Mark task', exact: true }).click()
    await expect(telemetry).toContainText('tasks:1')

    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })).toBeAttached()
    await expect(widgets.getByRole('button', { name: 'Resize Users, 4 of 6 columns', exact: true })).toBeAttached()

    for (const width of [360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(widgets.getByRole('button', { name: 'Resize Revenue, 1 of 2 columns', exact: true })).toBeAttached()
      await expect(widgets.getByRole('button', { name: 'Resize Users, 2 of 2 columns', exact: true })).toBeAttached()
    }
    await setStageWidth(page, null)
    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 2 of 6 columns', exact: true })).toBeAttached()
    await page.mouse.move(0, 0)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(widgets.getByRole('heading', { level: 2 })).toHaveText(['Revenue', 'Users', 'Notes'])
        await expect(telemetry).toContainText('tasks:1')
      },
    })
  })

  assertNoErrors()
})

test.describe('WidgetGrid on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('narrow 2-column grid, tile button tap, Italian toggle, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'widget-grid')
    const telemetry = stage.getByTestId('widget-grid-telemetry')
    const widgets = stage.getByRole('list', { name: 'Dashboard', exact: true })

    await expect(widgets.getByRole('button', { name: 'Resize Revenue, 1 of 2 columns', exact: true })).toBeVisible()
    await expect(widgets.getByRole('button', { name: 'Resize Users, 2 of 2 columns', exact: true })).toBeVisible()

    // Tapping the interactive button inside Notes updates state without lifting the tile.
    await widgets.getByRole('button', { name: 'Mark task', exact: true }).tap()
    await expect(telemetry).toContainText('tasks:1')
    await expect(widgets.getByRole('button', { name: 'Move Notes (medium)', exact: true })).toHaveAttribute('aria-pressed', 'false')

    // Italian localization works in narrow 2-column mobile layout too.
    const italianToggle = stage.getByRole('button', { name: 'Italian words', exact: true })
    await italianToggle.tap()
    await expect(widgets.getByRole('button', { name: 'Sposta Revenue (piccolo)', exact: true })).toBeVisible()
    await expect(widgets.getByRole('button', { name: 'Ridimensiona Revenue, 1 di 2 colonne', exact: true })).toBeVisible()
    await italianToggle.tap()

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

test.describe('WidgetGrid springs follow the motion shell', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })

  test('Rich lifts, tilts, throws and settles on springs; Calm settles without overshoot; motion off and a change mid-drag put cells in place at once', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'widget-grid', { motion: 'premium' })
    const widgets = stage.getByRole('list', { name: 'Dashboard', exact: true })
    const grip = widgets.getByRole('button', { name: 'Move Revenue (small)', exact: true })

    await test.step('Rich: the lift rises along Z through the in-between frames, with the shadow, and drops back home', async () => {
      const { rise, fall } = await liftAndDrop(page, grip)
      expect(rise.some((f) => f.z > 1 && f.z < 17)).toBe(true)
      expect(rise.at(-1)!.z).toBeCloseTo(18, 0)
      expect(rise.at(-1)!.shadow).toBeGreaterThan(0.95)
      expect(fall.some((f) => f.z > 1 && f.z < 17)).toBe(true)
      expect(fall.at(-1)!.none).toBe(true)
    })

    await test.step('Rich: a pointer drag leans the cell within 7°, the throw springs it home and it comes to rest', async () => {
      const box = await requireBox(grip)
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.waitForTimeout(100)
      await startTileFrames(page)
      for (let i = 1; i <= 6; i++) {
        await page.mouse.move(x - i * 14, y + i * 6)
        await page.waitForTimeout(16)
      }
      await page.mouse.up()
      await page.waitForTimeout(1000)
      const frames = await stopTileFrames(page)
      const tilts = frames.map((f) => f.tilt)
      expect(Math.max(...tilts)).toBeGreaterThan(0.5)
      expect(Math.max(...tilts)).toBeLessThanOrEqual(7.01)
      const drop = frames.findIndex((f, i) => i > 0 && Math.abs(f.x) < Math.abs(frames[i - 1]!.x) - 0.5)
      expect(drop).toBeGreaterThan(0)
      expect(frames.slice(drop).some((f) => Math.abs(f.x) > 1 && Math.abs(f.x) < 80)).toBe(true)
      expect(frames.at(-1)!.none).toBe(true)
    })

    await test.step('Rich: a steady drag leans the cell as far as the former engine did, and the lean fades once the pointer rests', async () => {
      const box = await requireBox(grip)
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.waitForTimeout(300)
      await page.evaluate(() => {
        const w = window as unknown as { __moves: [number, number][]; __movesOff: AbortController }
        w.__moves = []
        w.__movesOff = new AbortController()
        window.addEventListener('pointermove', (e) => w.__moves.push([performance.now(), e.clientX]), { capture: true, signal: w.__movesOff.signal })
      })
      await startTileFrames(page)
      // Leftward, out of the grid: nothing reflows under the pointer. Pace the moves 16 ms apart (Chromium hands one over
      // every other frame, WebKit nearly one a frame) across >400 ms so the tilt spring (k=284, d=21, ~380 ms settle)
      // reaches steady drag rather than ringing down from a 50 ms burst.
      for (let i = 1; i <= 24; i++) {
        await page.mouse.move(x - i * 4.5, y)
        await page.waitForTimeout(16)
      }
      const frames = await stopTileFrames(page)
      const moves = await page.evaluate(() => {
        const w = window as unknown as { __moves: [number, number][]; __movesOff: AbortController }
        w.__movesOff.abort()
        return w.__moves
      })
      // The former engine, replayed over the moves and the frames as they came: each move pulled the velocity 35% of the
      // way to its own, and each frame (at most 50 ms of it) went by in steps of 1/120 s, in which the tilt sprang (k 260,
      // ζ 0.6) toward 9° for each px/ms (clamped at 7°) and the velocity faded by e^-10 a second (pace 1). Its tilt
      // followed the lean on a spring as the cell's does, so a move that comes a frame late on a busy runner lowers both
      // alike, where the bare lean, without the spring, drops at once and leaves the cell's tilt above it. Sampled during
      // the active drag window so post-move CDP stalls do not mix ringdown.
      const former = new Map<TileFrame, number>()
      let speed = 0
      let tilt = 0
      let spin = 0
      let last = moves[0]!
      let lastFrame: number | undefined
      const events = [...moves.slice(1).map(([t, clientX]) => ({ t, clientX })), ...frames.map((frame) => ({ t: frame.t, frame }))]
      for (const event of events.sort((a, b) => a.t - b.t)) {
        if ('clientX' in event) {
          speed += (Math.abs(event.clientX - last[1]) / Math.max(1, event.t - last[0]) - speed) * 0.35
          last = [event.t, event.clientX]
          continue
        }
        for (let left = lastFrame === undefined ? 0 : Math.min(50, event.t - lastFrame) / 1000; left > 0; left -= 1 / 120) {
          const dt = Math.min(1 / 120, left)
          spin += (260 * (Math.min(7, 9 * speed) - tilt) - 2 * 0.6 * Math.sqrt(260) * spin) * dt
          tilt += spin * dt
          speed *= Math.exp(-10 * dt)
        }
        lastFrame = event.t
        former.set(event.frame, tilt)
      }
      const active = frames.filter((f) => f.t <= last[0] + 16)
      const sample = active.length >= 4 ? active : frames
      const late = sample.slice(Math.floor(sample.length / 2))
      const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
      // The cell is two frames behind: its spring starts a frame after the lean moves, and a frame is read here before
      // Motion draws it. Against its own frame it seems to lean further whenever a busy runner slows the moves.
      const shown = (f: TileFrame) => former.get(frames[Math.max(0, frames.indexOf(f) - 2)]!)!
      const ratio = mean(late.map((f) => f.tilt)) / mean(late.map(shown))
      expect(ratio).toBeGreaterThan(0.85)
      expect(ratio).toBeLessThan(1.15)
      await page.waitForTimeout(700)
      await startTileFrames(page)
      await waitFrames(page, 2)
      const rested = (await stopTileFrames(page)).at(-1)!
      expect(rested.tilt).toBeLessThan(0.1)
      expect(rested.z).toBeCloseTo(18, 0)
      await page.mouse.up()
      await page.waitForTimeout(1000)
      await startTileFrames(page)
      await waitFrames(page, 2)
      expect((await stopTileFrames(page)).every((f) => f.none)).toBe(true)
    })

    await test.step('Calm: the lift is a short critically damped spring, without overshoot', async () => {
      await setBenchState(page, { motion: 'calm' })
      await waitFrames(page, 2)
      const { rise, fall } = await liftAndDrop(page, grip)
      expect(rise.some((f) => f.z > 1 && f.z < 17)).toBe(true)
      expect(Math.max(...rise.map((f) => f.z))).toBeLessThanOrEqual(18.01)
      expect(rise.at(-1)!.z).toBeCloseTo(18, 0)
      expect(Math.min(...fall.map((f) => f.z))).toBeGreaterThanOrEqual(-0.01)
      expect(fall.at(-1)!.none).toBe(true)
    })

    await test.step('motion off: the cell is lifted and dropped at once, with no frame in between', async () => {
      await setBenchState(page, { motion: 'off' })
      await waitFrames(page, 2)
      const { rise, fall } = await liftAndDrop(page, grip)
      expect(rise.filter((f) => f.z > 0.01).every((f) => Math.abs(f.z - 18) < 0.01)).toBe(true)
      expect(rise.at(-1)!.shadow).toBe(1)
      // Until the key lands the cell is still up; from then on it is home, with nothing in between.
      expect(fall.every((f) => f.none || Math.abs(f.z - 18) < 0.01)).toBe(true)
      expect(fall.at(-1)!.none).toBe(true)
    })

    await test.step('turning motion off mid-drag keeps the held cell lifted under the pointer and level', async () => {
      await setBenchState(page, { motion: 'premium' })
      await waitFrames(page, 2)
      const box = await requireBox(grip)
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      for (let i = 1; i <= 4; i++) {
        await page.mouse.move(x - i * 10, y + i * 5)
        await page.waitForTimeout(16)
      }
      await setBenchState(page, { motion: 'off' })
      await waitFrames(page, 2)
      await startTileFrames(page)
      await waitFrames(page, 3)
      const held = (await stopTileFrames(page)).at(-1)!
      expect(held.z).toBeCloseTo(18, 1)
      expect(held.tilt).toBeLessThan(0.01)
      expect(held.x).toBeCloseTo(-40, 0)
      await page.mouse.up()
      await waitFrames(page, 2)
      await startTileFrames(page)
      await waitFrames(page, 2)
      expect((await stopTileFrames(page)).every((f) => f.none)).toBe(true)
    })

    assertNoErrors()
  })
})
