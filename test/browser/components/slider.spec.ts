// Per-component Playwright E2E suite for `Slider` (controlled single-thumb keyboard navigation including
// ArrowRight/ArrowLeft/ArrowUp/ArrowDown/PageUp/PageDown/Home/End, RTL visual fill & arrow direction,
// pointer track click and drag, disabled guard, detent bridge + Web Audio cue & feedback={false} silence,
// custom colors, container resize thumb alignment, and mobile touch targets).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getAudioSpy,
  getInteractionEvents,
  installAudioSpy,
  openBench,
  readPointerLooks,
  resetAudioSpy,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

/** Resolves a `Slider`'s `[role="slider"]` thumb alongside its root, control, track and filled range slots. */
function sliderParts(container: Locator, name: string) {
  const thumb = container.getByRole('slider', { name, exact: true })
  const root = thumb.locator('xpath=ancestor::*[@data-slot="slider"][1]')
  const control = root.locator('[data-slot="slider-control"]')
  const track = root.locator('[data-slot="slider-track"]')
  const range = root.locator('[data-slot="slider-range"]')
  return { thumb, root, control, track, range }
}

test('Slider keeps the drag value legible with or without the grip movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'slider', { motion: 'premium' })
  const { thumb } = sliderParts(stage, 'Output volume')
  const bubble = page.locator('[data-slot="slider-value-bubble"]')
  for (const mode of ['premium', 'calm', 'quiet', 'off', 'reduce'] as const) {
    if (mode === 'reduce') await page.emulateMedia({ reducedMotion: 'reduce' })
    await setBenchState(page, { motion: mode === 'reduce' ? 'premium' : mode })
    await thumb.hover()
    await expect(bubble).toHaveCount(0)
    await page.mouse.down()
    await expect(thumb).toHaveAttribute('data-dragging', '')
    await expect(bubble).toHaveText('40%')
    await expect(bubble).toHaveAttribute('aria-hidden', 'true')
    await expect(bubble).toHaveCSS('pointer-events', 'none')
    await expect(bubble).toHaveCSS('transition-duration', '0s')
    await expect(thumb).toHaveCSS('scale', mode === 'premium' || mode === 'calm' ? '1.12' : /^(none|1)$/)
    await page.mouse.up()
    await expect(bubble).toHaveCount(0)
    await expect(thumb).toHaveCSS('scale', 'none')
  }
  for (const name of ['Target temperature', 'Locked gain']) {
    await sliderParts(stage, name).thumb.hover()
    await page.mouse.down()
    await waitFrames(page)
    await expect(bubble).toHaveCount(0)
    await page.mouse.up()
  }
  await test.step('a narrow local portal keeps the plain value over its thumb while scrolling', async () => {
    await setStageWidth(page, 240)
    const quiet = sliderParts(stage, 'Silent slider')
    const layer = stage.getByTestId('slider-layer')
    await quiet.thumb.hover()
    await page.mouse.down()
    await expect(layer.getByText('50', { exact: true })).toBeVisible()
    await page.evaluate(() => window.scrollBy(0, 40))
    await waitFrames(page)
    const bounds = (await layer.boundingBox())!
    const tip = (await bubble.boundingBox())!
    const grip = (await quiet.thumb.boundingBox())!
    expect(tip.y).toBeGreaterThanOrEqual(bounds.y)
    expect(tip.y + tip.height).toBeLessThan(grip.y)
    expect(Math.abs(tip.x + tip.width / 2 - grip.x - grip.width / 2)).toBeLessThan(1)
    // A short host can fit the readout above with a smaller gap, but has no room below.
    await layer.evaluate((element, top) => { element.style.top = top + 'px' }, grip.y - bounds.y - tip.height - 2)
    await waitFrames(page)
    const short = (await layer.boundingBox())!
    const above = (await bubble.boundingBox())!
    expect(above.y).toBeGreaterThanOrEqual(short.y)
    expect(above.y + above.height).toBeLessThanOrEqual(grip.y)
    // With space only below, the readout switches sides.
    await quiet.root.evaluate(element => { element.style.transform = 'translateY(-36px)' })
    await layer.evaluate(element => { element.style.removeProperty('top') })
    await waitFrames(page)
    const below = (await bubble.boundingBox())!
    const moved = (await quiet.thumb.boundingBox())!
    expect(below.y).toBeGreaterThanOrEqual(moved.y + moved.height)
    expect(below.y + below.height).toBeLessThanOrEqual(bounds.y + bounds.height)
    await page.mouse.up()
    await expect(bubble).toHaveCount(0)
  })
  assertNoErrors()
})

/**
 * Verifies 44px coarse-pointer touch targets across every enabled slider control (`pointer-coarse:min-h-11`),
 * slider thumb (`pointer-coarse:after:-inset-3` around the 20px thumb = 44x44px), and enabled button.
 */
async function expectSliderTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0

    for (const control of node.querySelectorAll<HTMLElement>('[data-slot="slider-control"]:not([data-disabled])')) {
      const rect = control.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.width < min - 0.5 || rect.height < min - 0.5) {
        issues.push(`slider-control (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }

    for (const thumb of node.querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]:not([data-disabled])')) {
      const rect = thumb.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const after = getComputedStyle(thumb, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const label = thumb.closest('[data-slot="slider"]')?.querySelector('label')?.textContent?.trim() ?? 'slider-thumb'
        issues.push(`${label} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }

    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Slider controls smaller than ${minPx}px touch target`).toEqual([])
}

/** Verifies the slider thumb stays horizontally contained and vertically centered on its track. */
async function expectThumbAlignedInTrack(
  parts: ReturnType<typeof sliderParts>,
  expected: { value: number; min: number; max: number; rtl?: boolean },
): Promise<void> {
  const trackBox = (await parts.track.boundingBox())!
  const thumbBox = (await parts.thumb.boundingBox())!

  expect(thumbBox.x).toBeGreaterThanOrEqual(trackBox.x - 1.5)
  expect(thumbBox.x + thumbBox.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 1.5)

  const trackCenterY = trackBox.y + trackBox.height / 2
  const thumbCenterY = thumbBox.y + thumbBox.height / 2
  expect(Math.abs(thumbCenterY - trackCenterY)).toBeLessThanOrEqual(2.5)

  const ratio = (expected.value - expected.min) / (expected.max - expected.min)
  const travel = trackBox.width - thumbBox.width
  const expectedCenterX = expected.rtl
    ? trackBox.x + trackBox.width - thumbBox.width / 2 - ratio * travel
    : trackBox.x + thumbBox.width / 2 + ratio * travel
  const actualCenterX = thumbBox.x + thumbBox.width / 2
  expect(Math.abs(actualCenterX - expectedCenterX)).toBeLessThanOrEqual(3.5)
}

test('Slider keyboard, pointer drag, RTL direction, disabled guard, detent cue, accents and resize alignment', async ({ page }) => {
  await installAudioSpy(page)
  // Let the first real key start Web Audio. A late cold start deliberately discards its first cue.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'slider', {
    sound: true,
  })
  const telemetry = stage.getByTestId('slider-telemetry')

  const vol = sliderParts(stage, 'Output volume')
  const temp = sliderParts(stage, 'Target temperature')
  const locked = sliderParts(stage, 'Locked gain')
  const quiet = sliderParts(stage, 'Silent slider')
  const defaultAccent = sliderParts(stage, 'Default accent slider')
  const redAccent = sliderParts(stage, 'Red accent slider')
  const tealAccent = sliderParts(stage, 'Teal hex accent slider')

  await test.step('ARIA contract, keyboard ArrowRight/ArrowLeft/ArrowUp/ArrowDown/PageUp/PageDown/Home/End and stepped bounds work', async () => {
    await expect(vol.root).toHaveAttribute('data-slot', 'slider')
    await expect(vol.thumb).toHaveAttribute('aria-valuemin', '0')
    await expect(vol.thumb).toHaveAttribute('aria-valuemax', '100')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')
    await expect(vol.thumb).toHaveAttribute('aria-valuetext', '40%')
    await expect(vol.thumb).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(vol.thumb).toHaveAttribute('tabindex', '0')
    await expect(telemetry).toContainText('volume:40 changes:0')

    await vol.thumb.focus()
    await expect(vol.thumb).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '41')
    await expect(vol.thumb).toHaveAttribute('aria-valuetext', '41%')
    await expect(page.locator('[data-slot="slider-value-bubble"]')).toHaveCount(0)
    await expect(stage.getByTestId('volume-readout')).toHaveText('41%')
    await expect(telemetry).toContainText('volume:41')

    await page.keyboard.press('ArrowLeft')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')

    // ArrowUp / ArrowDown also increment / decrement via Sigrid's vertical() handler.
    await page.keyboard.press('ArrowUp')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '41')
    await page.keyboard.press('ArrowDown')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')

    // PageUp / PageDown step by 10x `step` (10), Home / End jump to min / max.
    await page.keyboard.press('PageUp')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '50')
    await page.keyboard.press('PageDown')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')

    await page.keyboard.press('End')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '100')
    await expect(vol.thumb).toHaveAttribute('aria-valuetext', '100%')
    await page.keyboard.press('ArrowRight')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '100')

    await page.keyboard.press('Home')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '0')
    await expect(vol.thumb).toHaveAttribute('aria-valuetext', '0%')
    await page.keyboard.press('ArrowLeft')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '0')

    // Controlled external reset restores 40%.
    await stage.getByRole('button', { name: 'Reset volume', exact: true }).click()
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')
    await expect(telemetry).toContainText('volume:40')

    // Stepped negative-min slider (`min=-20`, `max=40`, `step=5`, `formatValue`).
    await expect(temp.thumb).toHaveAttribute('aria-valuemin', '-20')
    await expect(temp.thumb).toHaveAttribute('aria-valuemax', '40')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '10')
    await expect(temp.thumb).toHaveAttribute('aria-valuetext', '10 °C')

    await temp.thumb.focus()
    await page.keyboard.press('ArrowRight')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '15')
    await expect(temp.thumb).toHaveAttribute('aria-valuetext', '15 °C')
    await expect(telemetry).toContainText('temp:15')

    await page.keyboard.press('ArrowLeft')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '10')

    await page.keyboard.press('PageUp')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '30')
    await page.keyboard.press('PageDown')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '-20')
    await page.keyboard.press('Home')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '-20')
    await page.keyboard.press('End')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '40')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(temp.thumb).toHaveAttribute('aria-valuenow', '25')
    await expect(telemetry).toContainText('temp:25')
  })

  await test.step('pointer track click jumps value and pointer drag tracks smoothly across the track', async () => {
    await vol.control.scrollIntoViewIfNeeded()
    const trackBox = (await vol.track.boundingBox())!

    // Click near 75% along the track to jump from 40 into the upper quarter.
    await page.mouse.click(trackBox.x + trackBox.width * 0.75, trackBox.y + trackBox.height / 2)
    await expect.poll(async () => Number(await vol.thumb.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(65)
    await expect.poll(async () => Number(await vol.thumb.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(85)
    const afterClick = Number(await vol.thumb.getAttribute('aria-valuenow'))
    await expect(telemetry).toContainText(`volume:${afterClick}`)
    await expect(stage.getByTestId('volume-readout')).toHaveText(`${afterClick}%`)

    // Dragged from the track, the thumb under the pointer has the edge of a thumb that is held, not of a hovered one.
    const thumbEdge = () => vol.thumb.evaluate((el) => getComputedStyle(el).borderTopColor)
    await page.mouse.move(trackBox.x + trackBox.width * 0.5, trackBox.y + trackBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(trackBox.x + trackBox.width * 0.55, trackBox.y + trackBox.height / 2, { steps: 4 })
    await waitFrames(page, 2)
    const draggedEdge = await thumbEdge()
    await page.mouse.up()
    await waitFrames(page, 2)
    expect(await thumbEdge()).not.toBe(draggedEdge)

    // Grab the thumb and drag back near 20% along the track.
    const thumbBox = (await vol.thumb.boundingBox())!
    const dragY = thumbBox.y + thumbBox.height / 2
    await page.mouse.move(thumbBox.x + thumbBox.width / 2, dragY)
    await page.mouse.down()
    await expect(vol.thumb).toHaveAttribute('data-dragging', '')
    expect(await thumbEdge()).toBe(draggedEdge)
    await page.mouse.move(trackBox.x + trackBox.width * 0.2, dragY, { steps: 12 })
    const bubble = page.locator('[data-slot="slider-value-bubble"]')
    await expect(bubble).toHaveText((await vol.thumb.getAttribute('aria-valuetext'))!)
    const tip = (await bubble.boundingBox())!
    const grip = (await vol.thumb.boundingBox())!
    expect(tip.y + tip.height).toBeLessThan(grip.y)
    expect(Math.abs(tip.x + tip.width / 2 - grip.x - grip.width / 2)).toBeLessThan(1)
    await page.mouse.up()
    await expect(bubble).toHaveCount(0)
    await expect(vol.thumb).not.toHaveAttribute('data-dragging', '')

    const afterDrag = Number(await vol.thumb.getAttribute('aria-valuenow'))
    expect(afterDrag).toBeGreaterThanOrEqual(10)
    expect(afterDrag).toBeLessThanOrEqual(30)
    await expect(telemetry).toContainText(`volume:${afterDrag}`)
    await expect(vol.thumb).toHaveAttribute('aria-valuetext', `${afterDrag}%`)
  })

  await test.step('disabled slider rejects pointer/keyboard input and is skipped by Tab; custom color accents paint distinct fills', async () => {
    await expect(locked.root).toHaveAttribute('data-disabled', '')
    await expect(locked.thumb).toHaveAttribute('aria-disabled', 'true')
    await expect(locked.thumb).toHaveAttribute('data-disabled', '')
    await expect(locked.thumb).toHaveAttribute('aria-valuenow', '60')
    expect(await locked.thumb.getAttribute('tabindex')).toBeNull()

    const lockedTrackBox = (await locked.track.boundingBox())!
    await page.mouse.click(lockedTrackBox.x + lockedTrackBox.width * 0.2, lockedTrackBox.y + lockedTrackBox.height / 2)
    await expect(locked.thumb).toHaveAttribute('aria-valuenow', '60')
    await expect(telemetry).toContainText('disabled:0')

    await locked.thumb.evaluate((el: HTMLElement) => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      el.focus()
    })
    await expect(locked.thumb).not.toBeFocused()
    const lockedLook = await readPointerLooks(page, locked.thumb)
    expect(lockedLook.hover).toEqual(lockedLook.rest)
    expect(lockedLook.press).toEqual(lockedLook.rest)
    await page.keyboard.press('ArrowRight')
    await expect(locked.thumb).toHaveAttribute('aria-valuenow', '60')
    await expect(telemetry).toContainText('disabled:0')

    // Tabbing forward from `Target temperature` skips `Locked gain` and focuses `Silent slider`.
    await temp.thumb.focus()
    await expect(temp.thumb).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(quiet.thumb).toBeFocused()

    // Custom `color` accents (`hue` and custom hex) paint distinct range fills and thumb borders.
    await expect(defaultAccent.root).not.toHaveAttribute('data-own-color', /.+/)
    await expect(redAccent.root).toHaveAttribute('data-own-color', 'hue')
    await expect(redAccent.root).toHaveAttribute('data-hue', 'red')
    await expect(tealAccent.root).toHaveAttribute('data-own-color', 'given')

    const defaultBg = await defaultAccent.range.evaluate((el) => getComputedStyle(el).backgroundColor)
    const redBg = await redAccent.range.evaluate((el) => getComputedStyle(el).backgroundColor)
    const tealBg = await tealAccent.range.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(redBg).not.toBe(defaultBg)
    expect(tealBg).not.toBe(defaultBg)
    expect(redBg).not.toBe(tealBg)
  })

  await test.step('detent bridge events and Web Audio synthesis fire on active slider and stay silent when feedback={false}', async () => {
    await clearInteractionEvents(page)
    await resetAudioSpy(page)
    await page.waitForTimeout(50)

    await vol.thumb.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await getAudioSpy(page)).oscillatorsStarted).toBeGreaterThan(0)
    const keyEvents = await getInteractionEvents(page)
    expect(
      keyEvents.some(
        (e) => e.kind === 'detent' && e.tone === 'detent' && e.source === 'keyboard' && e.label === 'Output volume',
      ),
    ).toBe(true)

    // `feedback={false}` suppresses detent events and audio even when the value changes.
    await clearInteractionEvents(page)
    const beforeQuiet = (await getAudioSpy(page)).oscillatorsStarted
    await page.waitForTimeout(50)
    await quiet.thumb.focus()
    await page.keyboard.press('ArrowRight')
    await expect(quiet.thumb).toHaveAttribute('aria-valuenow', '60')
    await expect(telemetry).toContainText('quiet:60')
    await waitFrames(page, 2)
    expect((await getInteractionEvents(page)).filter((e) => e.kind === 'detent')).toEqual([])
    expect((await getAudioSpy(page)).oscillatorsStarted).toBe(beforeQuiet)

    expect(audioRequests).toEqual([])
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('dir="rtl" reverses visual fill, thumb position and horizontal arrows while preserving ArrowUp/ArrowDown semantics', async () => {
    // Move `Output volume` to 20% so LTR vs RTL side is clearly asymmetric.
    await vol.thumb.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('PageUp')
    await page.keyboard.press('PageUp')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '20')

    const ltrTrack = (await vol.track.boundingBox())!
    const ltrThumb = (await vol.thumb.boundingBox())!
    const ltrRange = (await vol.range.boundingBox())!
    expect(ltrThumb.x + ltrThumb.width / 2).toBeLessThan(ltrTrack.x + ltrTrack.width / 2)
    expect(Math.abs(ltrRange.x - ltrTrack.x)).toBeLessThanOrEqual(2)

    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expect(vol.root).toHaveAttribute('dir', 'rtl')
    await expect(vol.thumb).toHaveAttribute('dir', 'rtl')

    const rtlTrack = (await vol.track.boundingBox())!
    const rtlThumb = (await vol.thumb.boundingBox())!
    const rtlRange = (await vol.range.boundingBox())!
    expect(rtlThumb.x + rtlThumb.width / 2).toBeGreaterThan(rtlTrack.x + rtlTrack.width / 2)
    expect(Math.abs(rtlRange.x + rtlRange.width - (rtlTrack.x + rtlTrack.width))).toBeLessThanOrEqual(2)
    await expectThumbAlignedInTrack(vol, { value: 20, min: 0, max: 100, rtl: true })

    // In RTL, ArrowLeft increases value (moving thumb further left) and ArrowRight decreases value.
    await vol.thumb.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '21')
    const afterLeftThumb = (await vol.thumb.boundingBox())!
    expect(afterLeftThumb.x).toBeLessThan(rtlThumb.x)

    await page.keyboard.press('ArrowRight')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '20')

    // ArrowUp still increments and ArrowDown still decrements in RTL via `vertical()`.
    await page.keyboard.press('ArrowUp')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '21')
    await page.keyboard.press('ArrowDown')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '20')

    // End jumps to max (left edge in RTL); Home jumps to min (right edge in RTL).
    await page.keyboard.press('End')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '100')
    await expectThumbAlignedInTrack(vol, { value: 100, min: 0, max: 100, rtl: true })
    await page.keyboard.press('Home')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '0')
    await expectThumbAlignedInTrack(vol, { value: 0, min: 0, max: 100, rtl: true })

    await setBenchState(page, { dir: 'ltr' })
    await waitFrames(page, 2)

    // Leave volume at a non-default 70% for the resize and responsive sweep checks.
    await vol.thumb.focus()
    for (let i = 0; i < 7; i += 1) await page.keyboard.press('PageUp')
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '70')
    await expect(telemetry).toContainText('volume:70')
  })

  await test.step('resizing container widths [720, 360, 240] keeps thumb aligned inside track and preserves values across responsive sweep', async () => {
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expectThumbAlignedInTrack(vol, { value: 70, min: 0, max: 100 })
      await expectThumbAlignedInTrack(temp, { value: 25, min: -20, max: 40 })
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(vol.thumb).toHaveAttribute('aria-valuenow', '70')
        await expect(vol.thumb).toHaveAttribute('aria-valuetext', '70%')
        await expect(temp.thumb).toHaveAttribute('aria-valuenow', '25')
        await expect(quiet.thumb).toHaveAttribute('aria-valuenow', '60')
        await expect(telemetry).toContainText('volume:70')
        await expect(telemetry).toContainText('temp:25')
      },
    })
  })

  expect(audioRequests).toEqual([])
  assertNoErrors()
})

test.describe('Slider on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch track tap, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'slider')
    const telemetry = stage.getByTestId('slider-telemetry')

    const vol = sliderParts(stage, 'Output volume')
    const temp = sliderParts(stage, 'Target temperature')

    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')
    const volControlBox = (await vol.control.boundingBox())!
    expect(volControlBox.height).toBeGreaterThanOrEqual(44)
    await vol.control.tap({
      position: { x: Math.round(volControlBox.width * 0.8), y: Math.round(volControlBox.height / 2) },
    })
    await expect.poll(async () => Number(await vol.thumb.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(70)
    const tappedVol = Number(await vol.thumb.getAttribute('aria-valuenow'))
    await expect(telemetry).toContainText(`volume:${tappedVol}`)

    const tempControlBox = (await temp.control.boundingBox())!
    await temp.control.tap({
      position: { x: Math.round(tempControlBox.width * 0.2), y: Math.round(tempControlBox.height / 2) },
    })
    await expect.poll(async () => Number(await temp.thumb.getAttribute('aria-valuenow'))).toBeLessThan(10)
    const tappedTemp = Number(await temp.thumb.getAttribute('aria-valuenow'))
    expect(Math.abs(tappedTemp % 5)).toBe(0)
    await expect(telemetry).toContainText(`temp:${tappedTemp}`)

    await stage.getByRole('button', { name: 'Reset volume', exact: true }).tap()
    await expect(vol.thumb).toHaveAttribute('aria-valuenow', '40')
    await expect(telemetry).toContainText('volume:40')

    await expectNoHorizontalOverflow(stage)
    await expectSliderTouchTargets(stage, 44)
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
    await test.step('the value clears a finger at both RTL bounds and disappears on cancellation', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      await vol.control.scrollIntoViewIfNeeded()
      const box = (await vol.control.boundingBox())!
      const y = box.y + box.height / 2
      const bubble = page.locator('[data-slot="slider-value-bubble"]')
      const touch = await page.context().newCDPSession(page)
      try {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y }] })
        await expect(bubble).toBeVisible()
        for (const [x, text] of [[box.x, '100%'], [box.x + box.width, '0%']] as const) {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
          await expect(bubble).toHaveText(text)
          await expect(bubble).toBeInViewport({ ratio: 1 })
          const tip = (await bubble.boundingBox())!
          expect(tip.y + tip.height).toBeLessThan(box.y)
        }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
        await expect(bubble).toHaveCount(0)
      } finally {
        await touch.detach()
      }
    })
    await expectNoHorizontalOverflow(stage)
    await expectSliderTouchTargets(stage, 44)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
