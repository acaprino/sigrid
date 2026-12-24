// Per-component Playwright E2E suite for `RotaryDial`, `RulerSlider`, `WheelPicker`, `Rating`,
// `LevelMeter`, and `Waveform` (ARIA contracts, keyboard navigation, pointer/wheel/drag interactions,
// disabled guards, reduced-motion vs live-motion bars/waves, RTL geometry & arrow reversal,
// container resize [720, 360, 240] bar-density adaptation, responsive sweep, and mobile touch targets).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getInteractionEvents,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Resolves a `RulerSlider`'s thumb slider alongside its ruler wrapper, ticks and inner Slider slots. */
function rulerParts(container: Locator, name: string) {
  const thumb = container.getByRole('slider', { name, exact: true })
  const sliderRoot = thumb.locator('xpath=ancestor::*[@data-slot="slider"][1]')
  const root = thumb.locator('xpath=ancestor::*[@data-slot="ruler-slider"][1]')
  const control = sliderRoot.locator('[data-slot="slider-control"]')
  const track = sliderRoot.locator('[data-slot="slider-track"]')
  const range = sliderRoot.locator('[data-slot="slider-range"]')
  return { root, sliderRoot, thumb, control, track, range }
}

/** Verifies the inner slider thumb stays contained inside its track at the expected fractional value. */
async function expectRulerThumbAligned(
  parts: ReturnType<typeof rulerParts>,
  expected: { value: number; min: number; max: number; rtl?: boolean },
): Promise<void> {
  const trackBox = await requireBox(parts.track)
  const thumbBox = await requireBox(parts.thumb)

  expect(thumbBox.x).toBeGreaterThanOrEqual(trackBox.x - 1.5)
  expect(thumbBox.x + thumbBox.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 1.5)

  const ratio = (expected.value - expected.min) / (expected.max - expected.min)
  const travel = trackBox.width - thumbBox.width
  const expectedCenterX = expected.rtl
    ? trackBox.x + trackBox.width - thumbBox.width / 2 - ratio * travel
    : trackBox.x + thumbBox.width / 2 + ratio * travel
  const actualCenterX = thumbBox.x + thumbBox.width / 2
  expect(Math.abs(actualCenterX - expectedCenterX)).toBeLessThanOrEqual(4)
}

/** Reads the calculated bar count from a `Waveform` SVG's `viewBox="0 0 <count> <height>"`. */
async function readWaveformBarCount(waveform: Locator): Promise<number> {
  const raw = await waveform.getAttribute('viewBox')
  expect(raw).not.toBeNull()
  const parts = (raw ?? '').trim().split(/\s+/).map(Number)
  expect(parts).toHaveLength(4)
  return parts[2] ?? 0
}

/**
 * Verifies 44px coarse-pointer touch targets across all custom tactile controls not matched by the
 * default button/option selector (`RotaryDial`, `RulerSlider` control & thumb, `Rating` slider, `WheelPicker`).
 */
async function expectTactileTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0

    const measure = (el: HTMLElement, fallbackName: string) => {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') return
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      checked += 1
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, afterW)
      const hitH = Math.max(rect.height, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const label = el.getAttribute('aria-label') ?? fallbackName
        issues.push(`${label} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }

    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="rotary-dial"]:not([aria-disabled="true"])')) {
      measure(el, 'rotary-dial')
    }
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="slider-control"]:not([data-disabled])')) {
      measure(el, 'slider-control')
    }
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]:not([data-disabled])')) {
      measure(el, 'slider-thumb')
    }
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="rating"] [role="slider"]:not([aria-disabled="true"])')) {
      measure(el, 'rating-slider')
    }
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="wheel-picker"] [role="listbox"]:not([aria-disabled="true"])')) {
      measure(el, 'wheel-listbox')
    }
    for (const el of node.querySelectorAll<HTMLElement>('[data-slot="wheel-picker"] [role="option"]:not(:disabled)')) {
      measure(el, 'wheel-option')
    }

    return { checked, issues }
  }, minPx)

  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Tactile controls smaller than ${minPx}px touch target`).toEqual([])
}

test('RotaryDial, RulerSlider, WheelPicker, Rating, LevelMeter and Waveform behavior, RTL, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'tactile-controls')
  const telemetry = stage.getByTestId('tactile-telemetry')

  const dialSection = stage.getByTestId('rotary-dial-section')
  const dial = dialSection.getByRole('slider', { name: 'Filter cutoff', exact: true })
  const disabledDial = dialSection.getByRole('slider', { name: 'Locked drive', exact: true })

  const rulerSection = stage.getByTestId('ruler-slider-section')
  const ruler = rulerParts(rulerSection, 'Focal length')
  const disabledRuler = rulerParts(rulerSection, 'Locked exposure')

  const wheelSection = stage.getByTestId('wheel-picker-section')
  const wheelListbox = wheelSection.getByRole('listbox', { name: 'Lens preset', exact: true })
  const disabledWheelListbox = wheelSection.getByRole('listbox', { name: 'Locked aperture', exact: true })

  const ratingSection = stage.getByTestId('rating-section')
  const activeRatingWrap = ratingSection.getByTestId('active-rating-wrap')
  const rating = activeRatingWrap.getByRole('slider', { name: 'Guide rating', exact: true })
  const disabledRating = ratingSection.getByRole('slider', { name: 'Locked rating', exact: true })

  const meterWaveSection = stage.getByTestId('meter-waveform-section')
  const micMeter = meterWaveSection.getByRole('meter', { name: 'Microphone level', exact: true })
  const monitorMeter = meterWaveSection.getByRole('meter', { name: 'Monitor bus level', exact: true })
  const staticWave = meterWaveSection.getByRole('img', { name: 'Session recording', exact: true })
  const neutralWave = meterWaveSection.getByRole('img', { name: 'Reference tone', exact: true })
  const liveWave = meterWaveSection.getByRole('img', { name: 'Live input stream', exact: true })

  await test.step('a mouse press focuses the dial and the rating without the ring of the keyboard, which the first key brings', async () => {
    // On a page where nothing has the focus yet: a focus written by a script would count as the keyboard's.
    for (const control of [rating, dial]) {
      await page.reload()
      await expect(control).toBeVisible()
      const before = await control.getAttribute('aria-valuenow')
      await control.scrollIntoViewIfNeeded()
      const at = await requireBox(control)
      await page.mouse.click(at.x + at.width * 0.7, at.y + at.height * 0.35)
      await expect(control).toBeFocused()
      await expect(control).toHaveCSS('outline-style', 'none')
      await page.keyboard.press('ArrowLeft')
      await expect(control).toHaveCSS('outline-style', 'solid')
      expect(await control.getAttribute('aria-valuenow')).not.toBe(before)
    }
    await page.reload()
    await expect(dial).toHaveAttribute('aria-valuenow', '40')
  })

  await test.step('RotaryDial exposes slider ARIA, steps with all keyboard keys, tracks rim pointer drag, and blocks disabled input', async () => {
    await expect(dial).toHaveAttribute('data-slot', 'rotary-dial')
    await expect(dial).toHaveAttribute('aria-valuemin', '0')
    await expect(dial).toHaveAttribute('aria-valuemax', '100')
    await expect(dial).toHaveAttribute('aria-valuenow', '40')
    await expect(dial).toHaveAttribute('aria-valuetext', '40%')
    await expect(dial).toHaveAttribute('aria-disabled', 'false')
    await expect(dial).toHaveAttribute('tabindex', '0')
    await expect(dial).toContainText('40%')

    await clearInteractionEvents(page)
    await dial.focus()
    await expect(dial).toBeFocused()

    // ArrowRight/Up increment by step (2), ArrowLeft/Down decrement by step (2).
    await page.keyboard.press('ArrowRight')
    await expect(dial).toHaveAttribute('aria-valuenow', '42')
    await expect(dial).toHaveAttribute('aria-valuetext', '42%')
    await expect(dialSection.getByTestId('dial-readout')).toHaveText('42%')

    await page.keyboard.press('ArrowUp')
    await expect(dial).toHaveAttribute('aria-valuenow', '44')
    await page.keyboard.press('ArrowLeft')
    await expect(dial).toHaveAttribute('aria-valuenow', '42')
    await page.keyboard.press('ArrowDown')
    await expect(dial).toHaveAttribute('aria-valuenow', '40')

    // PageUp / PageDown step by 10x step (20); End / Home jump to max / min and clamp cleanly.
    await page.keyboard.press('PageUp')
    await expect(dial).toHaveAttribute('aria-valuenow', '60')
    await page.keyboard.press('PageDown')
    await expect(dial).toHaveAttribute('aria-valuenow', '40')

    const needle = dial.locator('svg path').last()
    await page.keyboard.press('End')
    await expect(dial).toHaveAttribute('aria-valuenow', '100')
    await expect(dial).toHaveAttribute('aria-valuetext', '100%')
    await expect(needle).toHaveAttribute('transform', 'rotate(135 50 50)')
    await page.keyboard.press('ArrowRight')
    await expect(dial).toHaveAttribute('aria-valuenow', '100')

    await page.keyboard.press('Home')
    await expect(dial).toHaveAttribute('aria-valuenow', '0')
    await expect(dial).toHaveAttribute('aria-valuetext', '0%')
    await expect(needle).toHaveAttribute('transform', 'rotate(-135 50 50)')
    await page.keyboard.press('ArrowLeft')
    await expect(dial).toHaveAttribute('aria-valuenow', '0')

    const dialEvents = await getInteractionEvents(page)
    expect(dialEvents.some((e) => e.kind === 'detent' && e.source === 'keyboard' && e.label === 'Filter cutoff')).toBe(true)

    // Real pointer drag clockwise around the rim (9 o'clock -> 12 o'clock -> 3 o'clock).
    await dial.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const dialBox = await requireBox(dial)
    const cx = dialBox.x + dialBox.width / 2
    const cy = dialBox.y + dialBox.height / 2
    const radius = dialBox.width * 0.4

    await page.mouse.move(cx - radius, cy)
    await page.mouse.down()
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(10)
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(24)

    await page.mouse.move(cx, cy - radius, { steps: 8 })
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(42)
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(58)

    await page.mouse.move(cx + radius, cy, { steps: 8 })
    await page.mouse.up()
    const draggedDial = Number(await dial.getAttribute('aria-valuenow'))
    expect(draggedDial).toBeGreaterThanOrEqual(76)
    expect(draggedDial).toBeLessThanOrEqual(92)
    await expect(telemetry).toContainText(`dial:${draggedDial}`)

    // Moving after pointer release does not change value.
    await page.mouse.move(cx - radius, cy, { steps: 4 })
    await expect(dial).toHaveAttribute('aria-valuenow', String(draggedDial))

    // Disabled RotaryDial rejects rim drag, keyboard input, and is skipped by Tab.
    await expect(disabledDial).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledDial).toHaveAttribute('tabindex', '-1')
    await expect(disabledDial).toHaveAttribute('aria-valuenow', '65')
    await expect(disabledDial).toHaveAttribute('aria-valuetext', '65%')
    await expect(disabledDial).toHaveAttribute('class', /opacity-50/)

    await disabledDial.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const disBox = await requireBox(disabledDial)
    const disR = disBox.width * 0.4
    await page.mouse.move(disBox.x + disBox.width / 2 - disR, disBox.y + disBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(disBox.x + disBox.width / 2 + disR, disBox.y + disBox.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect(disabledDial).toHaveAttribute('aria-valuenow', '65')
    await expect(telemetry).toContainText('dialDis:0')

    await disabledDial.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('End')
    await expect(disabledDial).toHaveAttribute('aria-valuenow', '65')
    await expect(telemetry).toContainText('dialDis:0')

    // Tab from active dial moves to Reset dial, then skips disabled dial and lands on RulerSlider.
    await dial.focus()
    await page.keyboard.press('Tab')
    await expect(dialSection.getByRole('button', { name: 'Reset dial', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(ruler.thumb).toBeFocused()
    await dialSection.getByRole('button', { name: 'Reset dial', exact: true }).click()
    await expect(dial).toHaveAttribute('aria-valuenow', '40')
  })

  await test.step('RulerSlider exposes slider ARIA, renders division ticks, handles keyboard stepping, pointer drag and disabled guard', async () => {
    await expect(ruler.root).toHaveAttribute('data-slot', 'ruler-slider')
    await expect(ruler.thumb).toHaveAttribute('aria-valuemin', '0')
    await expect(ruler.thumb).toHaveAttribute('aria-valuemax', '200')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '80')
    await expect(ruler.thumb).toHaveAttribute('aria-valuetext', '80 mm')
    await expect(ruler.root).toContainText('Focal length')
    await expect(ruler.root).toContainText('80 mm')

    // `divisions={20}` draws 21 ticks (5 major `h-4` ticks and 16 minor `h-2` ticks).
    const tickBar = ruler.root.locator('> div').nth(1)
    await expect(tickBar.locator('span')).toHaveCount(21)
    await expect(tickBar.locator('span.h-4')).toHaveCount(5)
    await expect(tickBar.locator('span.h-2')).toHaveCount(16)

    // Keyboard stepping (step=5, largeStep=50) and Home/End bounds.
    await ruler.thumb.focus()
    await expect(ruler.thumb).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '85')
    await expect(ruler.thumb).toHaveAttribute('aria-valuetext', '85 mm')
    await expect(ruler.root).toContainText('85 mm')

    await page.keyboard.press('ArrowUp')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '90')
    await page.keyboard.press('ArrowLeft')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '85')
    await page.keyboard.press('ArrowDown')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '80')

    await page.keyboard.press('PageUp')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '150')
    await page.keyboard.press('PageDown')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '100')

    await page.keyboard.press('End')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '200')
    await page.keyboard.press('ArrowRight')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '200')

    await page.keyboard.press('Home')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('ArrowLeft')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '0')

    // Real pointer click and horizontal drag across ticks.
    await ruler.control.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const trackBox = await requireBox(ruler.track)
    await page.mouse.click(trackBox.x + trackBox.width * 0.75, trackBox.y + trackBox.height / 2)
    await expect.poll(async () => Number(await ruler.thumb.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(135)
    await expect.poll(async () => Number(await ruler.thumb.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(165)

    const thumbBox = await requireBox(ruler.thumb)
    const dragY = thumbBox.y + thumbBox.height / 2
    await page.mouse.move(thumbBox.x + thumbBox.width / 2, dragY)
    await page.mouse.down()
    await expect(ruler.thumb).toHaveAttribute('data-dragging', '')
    await page.mouse.move(trackBox.x + trackBox.width * 0.25, dragY, { steps: 12 })
    await page.mouse.up()
    await expect(ruler.thumb).not.toHaveAttribute('data-dragging', '')

    const afterDrag = Number(await ruler.thumb.getAttribute('aria-valuenow'))
    expect(afterDrag).toBeGreaterThanOrEqual(35)
    expect(afterDrag).toBeLessThanOrEqual(65)
    expect(afterDrag % 5).toBe(0)
    await expect(telemetry).toContainText(`ruler:${afterDrag}`)

    // Disabled RulerSlider rejects click and keyboard input.
    await expect(disabledRuler.sliderRoot).toHaveAttribute('data-disabled', '')
    await expect(disabledRuler.thumb).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledRuler.thumb).toHaveAttribute('aria-valuenow', '60')
    expect(await disabledRuler.thumb.getAttribute('tabindex')).toBeNull()

    const disTrackBox = await requireBox(disabledRuler.track)
    await page.mouse.click(disTrackBox.x + disTrackBox.width * 0.2, disTrackBox.y + disTrackBox.height / 2)
    await expect(disabledRuler.thumb).toHaveAttribute('aria-valuenow', '60')
    await expect(telemetry).toContainText('rulerDis:0')

    // Position Focal length at an exact asymmetric 50 mm (25%) for RTL and resize alignment checks.
    await ruler.thumb.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('PageUp')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '50')
    await expect(telemetry).toContainText('ruler:50')
  })

  await test.step('WheelPicker selects via click, keyboard arrows/Home/End and mouse wheel scroll, and blocks disabled picker', async () => {
    const options = wheelListbox.getByRole('option')
    await expect(options).toHaveCount(7)
    await expect(wheelListbox).toHaveAttribute('aria-disabled', 'false')
    await expect(wheelListbox).toHaveAttribute('tabindex', '0')

    const opt50 = wheelListbox.getByRole('option', { name: '50 mm', exact: true })
    const opt85 = wheelListbox.getByRole('option', { name: '85 mm', exact: true })
    await expect(opt50).toHaveAttribute('aria-selected', 'true')
    const id50 = await opt50.getAttribute('id')
    expect(id50).toBeTruthy()
    await expect(wheelListbox).toHaveAttribute('aria-activedescendant', id50!)

    // A press on a neighbour is seen while it is held, with motion off too; it chooses only when it ends there.
    const pressed = await pointerLooks(opt85)
    expect(pressed.press.fill).not.toBe(pressed.hover.fill)
    await expect(opt50).toHaveAttribute('aria-selected', 'true')

    // Click visible neighbour option (`85 mm`).
    await opt85.click()
    await expect(opt85).toHaveAttribute('aria-selected', 'true')
    await expect(opt50).toHaveAttribute('aria-selected', 'false')
    const id85 = await opt85.getAttribute('id')
    await expect(wheelListbox).toHaveAttribute('aria-activedescendant', id85!)
    await expect(wheelListbox).toBeFocused()
    await expect(wheelSection.getByTestId('wheel-readout')).toHaveText('85mm')
    await expect(telemetry).toContainText('wheel:85mm')

    // Keyboard stepping: ArrowDown, ArrowUp, End, Home.
    await page.keyboard.press('ArrowDown')
    await expect(wheelListbox.getByRole('option', { name: '135 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowUp')
    await expect(opt85).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('End')
    await expect(wheelListbox.getByRole('option', { name: '200 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(wheelListbox.getByRole('option', { name: '200 mm', exact: true })).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('Home')
    await expect(wheelListbox.getByRole('option', { name: '14 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowUp')
    await expect(wheelListbox.getByRole('option', { name: '14 mm', exact: true })).toHaveAttribute('aria-selected', 'true')

    // Move to `24 mm` (index 1), then wheel-scroll downward and upward to verify debounced scroll snapping.
    await page.keyboard.press('ArrowDown')
    await expect(wheelListbox.getByRole('option', { name: '24 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await waitFrames(page, 2)

    await wheelListbox.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const wheelBox = await requireBox(wheelListbox)
    const wheelLabels = ['14 mm', '24 mm', '35 mm', '50 mm', '85 mm', '135 mm', '200 mm']

    await page.mouse.move(wheelBox.x + wheelBox.width / 2, wheelBox.y + wheelBox.height / 2)
    await page.mouse.wheel(0, 132)
    await expect
      .poll(async () => {
        const active = (await wheelListbox.locator('[aria-selected="true"]').textContent())?.trim() ?? ''
        return wheelLabels.indexOf(active)
      })
      .toBeGreaterThan(1)
    const afterWheelDownLabel = ((await wheelListbox.locator('[aria-selected="true"]').textContent()) ?? '').trim()
    const afterWheelDownIdx = wheelLabels.indexOf(afterWheelDownLabel)
    await expect(telemetry).toContainText(`wheel:${afterWheelDownLabel.replace(/\s+/g, '')}`)
    await waitFrames(page, 2)

    await page.mouse.wheel(0, -132)
    await expect
      .poll(async () => {
        const active = (await wheelListbox.locator('[aria-selected="true"]').textContent())?.trim() ?? ''
        return wheelLabels.indexOf(active)
      })
      .toBeLessThan(afterWheelDownIdx)

    // Disabled WheelPicker locks scrolling, disables all option buttons, and ignores forced click/keyboard.
    await expect(disabledWheelListbox).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledWheelListbox).toHaveAttribute('tabindex', '-1')
    await expect(disabledWheelListbox).toHaveAttribute('class', /overflow-hidden/)
    await expect(disabledWheelListbox).toHaveAttribute('class', /opacity-50/)
    const disabledOptions = disabledWheelListbox.getByRole('option')
    await expect(disabledOptions).toHaveCount(5)
    for (let i = 0; i < 5; i += 1) {
      await expect(disabledOptions.nth(i)).toBeDisabled()
      await expect(disabledOptions.nth(i)).toHaveCSS('cursor', 'not-allowed')
    }
    await expect(disabledWheelListbox.getByRole('option', { name: 'f/2.8', exact: true })).toHaveAttribute('aria-selected', 'true')

    await disabledWheelListbox.getByRole('option', { name: 'f/4.0', exact: true }).click({ force: true })
    await disabledWheelListbox.focus()
    await page.keyboard.press('ArrowDown')
    await expect(disabledWheelListbox.getByRole('option', { name: 'f/2.8', exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('wheelDis:0')
  })

  await test.step('Rating supports half-step preview, pointer click, keyboard arrows/clear-to-zero and disabled guard', async () => {
    const ratingRoot = activeRatingWrap.locator('[data-slot="rating"]')
    const ratingValueLabel = ratingRoot.locator('> span').last()
    const fourthStarFill = rating.locator('> span').nth(3).locator('> span:not([data-icon])')

    await expect(rating).toHaveAttribute('aria-valuemin', '0')
    await expect(rating).toHaveAttribute('aria-valuemax', '5')
    await expect(rating).toHaveAttribute('aria-valuenow', '3.5')
    await expect(rating).toHaveAttribute('aria-valuetext', '3.5')
    await expect(rating).toHaveAttribute('aria-disabled', 'false')
    await expect(ratingValueLabel).toHaveText('3.5 / 5')

    // 4th star is half-filled from the left in LTR (`clip-path: inset(0px 50% 0px 0px)`).
    const initialClip = await fourthStarFill.evaluate((el) => getComputedStyle(el).clipPath)
    expect(initialClip).toMatch(/^inset\(0(px)? 50% 0(px)? 0(px)?\)$/)

    // Hover preview updates readout visually without mutating `aria-valuenow`, then reverts on leave.
    await rating.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const ratingBox = await requireBox(rating)
    const midY = ratingBox.y + ratingBox.height / 2

    await page.mouse.move(ratingBox.x + ratingBox.width * 0.92, midY)
    await expect(ratingValueLabel).toHaveText('5 / 5')
    await expect(rating).toHaveAttribute('aria-valuenow', '3.5')
    await page.mouse.move(Math.max(1, ratingBox.x - 12), Math.max(1, ratingBox.y - 12))
    await expect(ratingValueLabel).toHaveText('3.5 / 5')

    // Pointer click selects half-step (left half of 2nd star -> 1.5) and whole-step (right half of 4th star -> 4).
    await page.mouse.click(ratingBox.x + ratingBox.width * 0.25, midY)
    await expect(rating).toHaveAttribute('aria-valuenow', '1.5')
    await expect(ratingValueLabel).toHaveText('1.5 / 5')
    await expect(telemetry).toContainText('rating:1.5')

    await page.mouse.click(ratingBox.x + ratingBox.width * 0.75, midY)
    await expect(rating).toHaveAttribute('aria-valuenow', '4')
    await expect(ratingValueLabel).toHaveText('4 / 5')

    // Keyboard stepping (`ArrowRight`, `ArrowUp`, `ArrowLeft`, `ArrowDown`, `Home` clears to 0, `End` -> 5).
    await rating.focus()
    await page.keyboard.press('ArrowRight')
    await expect(rating).toHaveAttribute('aria-valuenow', '4.5')
    await page.keyboard.press('ArrowUp')
    await expect(rating).toHaveAttribute('aria-valuenow', '5')
    await page.keyboard.press('ArrowLeft')
    await expect(rating).toHaveAttribute('aria-valuenow', '4.5')
    await page.keyboard.press('ArrowDown')
    await expect(rating).toHaveAttribute('aria-valuenow', '4')

    await page.keyboard.press('Home')
    await expect(rating).toHaveAttribute('aria-valuenow', '0')
    await expect(ratingValueLabel).toHaveText('0 / 5')
    await expect(telemetry).toContainText('rating:0')

    await page.keyboard.press('End')
    await expect(rating).toHaveAttribute('aria-valuenow', '5')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(rating).toHaveAttribute('aria-valuenow', '3.5')
    await expect(telemetry).toContainText('rating:3.5')

    // Disabled Rating rejects pointer clicks and keyboard input.
    await expect(disabledRating).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledRating).toHaveAttribute('tabindex', '-1')
    await expect(disabledRating).toHaveAttribute('aria-valuenow', '4')
    await expect(disabledRating).toHaveAttribute('class', /opacity-50/)

    const disRatingBox = await requireBox(disabledRating)
    await page.mouse.click(disRatingBox.x + disRatingBox.width * 0.15, disRatingBox.y + disRatingBox.height / 2)
    await disabledRating.focus()
    await page.keyboard.press('Home')
    await expect(disabledRating).toHaveAttribute('aria-valuenow', '4')
    await expect(telemetry).toContainText('ratingDis:0')
  })

  await test.step('LevelMeter and Waveform update reactively, reflect peak clipping, respect reduced-motion vs live-motion and custom colours', async () => {
    const micBars = micMeter.locator('[data-slot="level-bar"]')
    await expect(micMeter).toHaveAttribute('data-slot', 'level-meter')
    await expect(micMeter).toHaveAttribute('aria-valuemin', '0')
    await expect(micMeter).toHaveAttribute('aria-valuemax', '100')
    await expect(micMeter).toHaveAttribute('aria-valuenow', '14')
    await expect(micBars).toHaveCount(6)
    // Under Playwright's default `reducedMotion: 'reduce'`, LevelMeter rests at half height (`scale-y-50`).
    await expect(micMeter).not.toHaveAttribute('data-live')
    await expect(micBars.last()).toHaveAttribute('class', /scale-y-50/)

    const defaultMeterColor = await micBars.first().evaluate((el) => getComputedStyle(el).backgroundColor)
    await expect(monitorMeter).toHaveAttribute('data-own-color', 'hue')
    await expect(monitorMeter).toHaveAttribute('data-hue', 'emerald')
    const emeraldMeterColor = await monitorMeter.locator('[data-slot="level-bar"]').first().evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(emeraldMeterColor).not.toBe(defaultMeterColor)

    // Reactive level transitions: Quiet -> Nominal (71) -> Peak clipping (clamps 1.25 -> 100, red hue).
    await meterWaveSection.getByRole('button', { name: 'Nominal', exact: true }).click()
    await expect(micMeter).toHaveAttribute('aria-valuenow', '71')
    await expect(meterWaveSection.getByTestId('meter-status')).toHaveText('Nominal · 71%')

    await meterWaveSection.getByRole('button', { name: 'Peak clipping', exact: true }).click()
    await expect(micMeter).toHaveAttribute('aria-valuenow', '100')
    await expect(micMeter).toHaveAttribute('data-own-color', 'hue')
    await expect(micMeter).toHaveAttribute('data-hue', 'red')
    await expect(meterWaveSection.getByTestId('meter-status')).toHaveText('Peak clipping · 100%')
    const peakMeterColor = await micBars.last().evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(peakMeterColor).not.toBe(defaultMeterColor)
    expect(peakMeterColor).not.toBe(emeraldMeterColor)

    // Static Waveform progress updates between 40%, 0%, 100% and back to 40%.
    await expect(staticWave).toHaveAttribute('data-slot', 'waveform')
    await expect(staticWave).toHaveAttribute('height', '32')
    await expect(staticWave.locator('path[data-slot="waveform-bars"][data-on]')).toHaveCount(1)
    await expect(staticWave.locator('path[data-slot="waveform-rest"]')).toHaveCount(1)

    await meterWaveSection.getByRole('button', { name: 'Start (0%)', exact: true }).click()
    await expect(staticWave.locator('path[data-slot="waveform-bars"][data-on]')).toHaveCount(0)
    await expect(staticWave.locator('path[data-slot="waveform-rest"]')).toHaveCount(1)

    await meterWaveSection.getByRole('button', { name: 'End (100%)', exact: true }).click()
    await expect(staticWave.locator('path[data-slot="waveform-bars"][data-on]')).toHaveCount(1)
    await expect(staticWave.locator('path[data-slot="waveform-rest"]')).toHaveCount(0)

    await meterWaveSection.getByRole('button', { name: 'Mid (40%)', exact: true }).click()
    await expect(staticWave.locator('path[data-slot="waveform-bars"][data-on]')).toHaveCount(1)
    await expect(staticWave.locator('path[data-slot="waveform-rest"]')).toHaveCount(1)

    // Neutral large static Waveform renders neutral `waveform-bars` without `data-on`.
    await expect(neutralWave).toHaveAttribute('height', '48')
    await expect(neutralWave.locator('path[data-slot="waveform-bars"]:not([data-on])')).toHaveCount(1)
    await expect(neutralWave.locator('path[data-slot="waveform-bars"][data-on]')).toHaveCount(0)

    // Live Waveform rests as dots under `reducedMotion: 'reduce'`.
    await expect(liveWave).toHaveAttribute('height', '20')
    await expect(liveWave).toHaveAttribute('data-own-color', 'hue')
    await expect(liveWave).toHaveAttribute('data-hue', 'violet')
    await expect(liveWave).not.toHaveAttribute('data-live')
    await expect(liveWave.locator('path[data-slot="waveform-bars"]')).toHaveCount(0)
    await expect(liveWave.locator('path[data-slot="waveform-rest"]')).toHaveCount(1)

    // Allowing motion activates live heights on `LevelMeter` and live fading trails on `Waveform`.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await waitFrames(page, 2)

    await expect(micMeter).toHaveAttribute('data-live', 'true')
    await expect(micBars.last()).toHaveAttribute('class', /scale-y-100/)
    await expect(micBars.first()).toHaveAttribute('class', /scale-y-62/)

    await expect(liveWave).toHaveAttribute('data-live', '')
    await expect(liveWave.locator('path[data-slot="waveform-bars"][stroke-opacity="0.35"]')).toHaveCount(1)
    await expect(liveWave.locator('path[data-slot="waveform-bars"][stroke-opacity="0.65"]')).toHaveCount(1)
    const activeLivePath = liveWave.locator('path[data-slot="waveform-bars"][data-on]:not([stroke-opacity])')
    await expect(activeLivePath).toHaveCount(1)
    const pathBeforePush = await activeLivePath.getAttribute('d')

    await meterWaveSection.getByRole('button', { name: 'Push live sample', exact: true }).click()
    await expect(telemetry).toContainText('liveLen:364')
    await expect.poll(async () => activeLivePath.getAttribute('d')).not.toBe(pathBeforePush)

    // Returning to `reducedMotion: 'reduce'` stills both live components cleanly.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await waitFrames(page, 2)
    await expect(micMeter).not.toHaveAttribute('data-live')
    await expect(micBars.last()).toHaveAttribute('class', /scale-y-50/)
    await expect(liveWave).not.toHaveAttribute('data-live')
    await expect(liveWave.locator('path[data-slot="waveform-bars"]')).toHaveCount(0)
  })

  await test.step('RTL reverses RotaryDial rim/arrows, RulerSlider fill/arrows/bounds, WheelPicker horizontal arrows and Rating star order/clip', async () => {
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)

    // 1. RotaryDial RTL: SVG mirrors horizontally (`rtl:-scale-x-100` sets CSS `scale: -1 1`), ArrowLeft increments, left rim sets high value.
    const dialSvgMirror = await dial.locator('svg').evaluate((el) => {
      const style = getComputedStyle(el)
      return `${style.scale} ${style.transform}`
    })
    expect(dialSvgMirror).toContain('-1')

    await dial.focus()
    await expect(dial).toHaveAttribute('aria-valuenow', '40')
    await page.keyboard.press('ArrowLeft')
    await expect(dial).toHaveAttribute('aria-valuenow', '42')
    await page.keyboard.press('ArrowRight')
    await expect(dial).toHaveAttribute('aria-valuenow', '40')
    await page.keyboard.press('ArrowUp')
    await expect(dial).toHaveAttribute('aria-valuenow', '42')
    await page.keyboard.press('ArrowDown')
    await expect(dial).toHaveAttribute('aria-valuenow', '40')

    await dial.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const rtlDialBox = await requireBox(dial)
    const rtlCx = rtlDialBox.x + rtlDialBox.width / 2
    const rtlCy = rtlDialBox.y + rtlDialBox.height / 2
    const rtlR = rtlDialBox.width * 0.4
    // In RTL, 9 o'clock (left rim) maps to high sweep (~84%) and 3 o'clock (right rim) maps to low sweep (~16%).
    await page.mouse.click(rtlCx - rtlR, rtlCy)
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(76)
    await page.mouse.click(rtlCx + rtlR, rtlCy)
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(24)

    // 2. RulerSlider RTL: right-aligned fill, ArrowLeft increments leftward, min/max footer reverses.
    await expect(ruler.sliderRoot).toHaveAttribute('dir', 'rtl')
    await expect(ruler.thumb).toHaveAttribute('dir', 'rtl')
    const rtlTrackBox = await requireBox(ruler.track)
    const rtlThumbBefore = await requireBox(ruler.thumb)
    const rtlRangeBox = await requireBox(ruler.range)
    expect(rtlThumbBefore.x + rtlThumbBefore.width / 2).toBeGreaterThan(rtlTrackBox.x + rtlTrackBox.width / 2)
    expect(Math.abs(rtlRangeBox.x + rtlRangeBox.width - (rtlTrackBox.x + rtlTrackBox.width))).toBeLessThanOrEqual(2)
    await expectRulerThumbAligned(ruler, { value: 50, min: 0, max: 200, rtl: true })

    await ruler.thumb.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '55')
    const rtlThumbAfterLeft = await requireBox(ruler.thumb)
    expect(rtlThumbAfterLeft.x).toBeLessThan(rtlThumbBefore.x)
    await page.keyboard.press('ArrowRight')
    await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '50')

    const rulerFooter = ruler.root.locator('> div').last()
    const rtlMinBox = await requireBox(rulerFooter.locator('span').first())
    const rtlMaxBox = await requireBox(rulerFooter.locator('span').last())
    expect(rtlMinBox.x).toBeGreaterThan(rtlMaxBox.x)

    // 3. WheelPicker RTL: ArrowLeft advances, ArrowRight goes back, ArrowDown/Up preserve vertical list order.
    await wheelListbox.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(wheelListbox.getByRole('option', { name: '50 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowLeft')
    await expect(wheelListbox.getByRole('option', { name: '85 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(wheelListbox.getByRole('option', { name: '50 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(wheelListbox.getByRole('option', { name: '85 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowUp')
    await expect(wheelListbox.getByRole('option', { name: '50 mm', exact: true })).toHaveAttribute('aria-selected', 'true')

    // 4. Rating RTL: star 0 is right of star 4, 4th star clips from the left (`inset(0 0 0 50%)`), ArrowLeft increments, left click gives high rating.
    const stars = rating.locator('> span')
    const rtlStar0 = await requireBox(stars.nth(0))
    const rtlStar4 = await requireBox(stars.nth(4))
    expect(rtlStar0.x).toBeGreaterThan(rtlStar4.x)

    const rtlFourthClip = await stars.nth(3).locator('> span:not([data-icon])').evaluate((el) => getComputedStyle(el).clipPath)
    expect(rtlFourthClip).toMatch(/^inset\(0(px)? 0(px)? 0(px)? 50%\)$/)

    await rating.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(rating).toHaveAttribute('aria-valuenow', '4')
    await page.keyboard.press('ArrowRight')
    await expect(rating).toHaveAttribute('aria-valuenow', '3.5')

    await rating.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const rtlRatingBox = await requireBox(rating)
    const rtlRatingY = rtlRatingBox.y + rtlRatingBox.height / 2
    await page.mouse.click(rtlRatingBox.x + rtlRatingBox.width * 0.15, rtlRatingY)
    await expect.poll(async () => Number(await rating.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(4)
    await page.mouse.click(rtlRatingBox.x + rtlRatingBox.width * 0.85, rtlRatingY)
    await expect.poll(async () => Number(await rating.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(1.5)

    // Restore LTR and set known non-default values before the resize and responsive sweep checks.
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await waitFrames(page, 2)

    await dial.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('PageUp')
    await page.keyboard.press('PageUp')
    await page.keyboard.press('PageUp')
    await expect(dial).toHaveAttribute('aria-valuenow', '60')

    await wheelListbox.getByRole('option', { name: '85 mm', exact: true }).click()
    await expect(telemetry).toContainText('wheel:85mm')

    await rating.focus()
    await page.keyboard.press('Home')
    for (let i = 0; i < 7; i += 1) await page.keyboard.press('ArrowRight')
    await expect(rating).toHaveAttribute('aria-valuenow', '3.5')
  })

  await test.step('resizing across [720, 360, 240] adapts Waveform bar density, keeps RulerSlider/LevelMeter aligned and preserves state through responsive sweep', async () => {
    const waveCounts: number[] = []
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)

      const stageBox = await requireBox(stage)
      await expectRulerThumbAligned(ruler, { value: 50, min: 0, max: 200 })

      const meterBox = await requireBox(micMeter)
      expect(meterBox.x + meterBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)

      for (const wave of [staticWave, neutralWave, liveWave]) {
        const waveBox = await requireBox(wave)
        expect(waveBox.width).toBeGreaterThan(0)
        expect(waveBox.width).toBeLessThanOrEqual(stageBox.width + 1.5)
      }
      waveCounts.push(await readWaveformBarCount(staticWave))
    }
    await setStageWidth(page, null)

    // ResizeObserver shrinks Waveform bar density monotonically as container narrows (`720 > 360 > 240`).
    expect(waveCounts[0]!).toBeGreaterThan(waveCounts[1]!)
    expect(waveCounts[1]!).toBeGreaterThan(waveCounts[2]!)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(dial).toHaveAttribute('aria-valuenow', '60')
        await expect(ruler.thumb).toHaveAttribute('aria-valuenow', '50')
        await expect(wheelListbox.getByRole('option', { name: '85 mm', exact: true })).toHaveAttribute('aria-selected', 'true')
        await expect(rating).toHaveAttribute('aria-valuenow', '3.5')
        await expect(micMeter).toHaveAttribute('aria-valuenow', '100')
        await expect(telemetry).toContainText('dial:60')
        await expect(telemetry).toContainText('ruler:50')
        await expect(telemetry).toContainText('wheel:85mm')
        await expect(telemetry).toContainText('rating:3.5')
        await expect(telemetry).toContainText('meter:peak')
        await expect(telemetry).toContainText('waveProg:40')
        await expect(telemetry).toContainText('liveLen:364')
      },
    })
  })

  assertNoErrors()
})

test.describe('Tactile controls on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch interactions on RotaryDial, RulerSlider, WheelPicker and Rating, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'tactile-controls')
    const telemetry = stage.getByTestId('tactile-telemetry')

    const dial = stage.getByRole('slider', { name: 'Filter cutoff', exact: true })
    const ruler = rulerParts(stage, 'Focal length')
    const wheelListbox = stage.getByRole('listbox', { name: 'Lens preset', exact: true })
    const rating = stage.getByRole('slider', { name: 'Guide rating', exact: true })
    const micMeter = stage.getByRole('meter', { name: 'Microphone level', exact: true })

    // 1. RotaryDial rim touch tap (3 o'clock -> ~84%).
    await expect(dial).toHaveCSS('touch-action', 'none')
    await dial.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const dialBox = await requireBox(dial)
    expect(dialBox.width).toBeGreaterThanOrEqual(44)
    expect(dialBox.height).toBeGreaterThanOrEqual(44)
    await dial.tap({
      position: { x: Math.round(dialBox.width * 0.85), y: Math.round(dialBox.height * 0.5) },
    })
    await expect.poll(async () => Number(await dial.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(76)
    const tappedDial = Number(await dial.getAttribute('aria-valuenow'))
    await expect(telemetry).toContainText(`dial:${tappedDial}`)

    // 2. RulerSlider touch tap on control (80% -> >= 140 mm, multiple of 5).
    await ruler.control.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const rulerControlBox = await requireBox(ruler.control)
    expect(rulerControlBox.height).toBeGreaterThanOrEqual(44)
    await ruler.control.tap({
      position: { x: Math.round(rulerControlBox.width * 0.8), y: Math.round(rulerControlBox.height / 2) },
    })
    await expect.poll(async () => Number(await ruler.thumb.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(140)
    const tappedRuler = Number(await ruler.thumb.getAttribute('aria-valuenow'))
    expect(tappedRuler % 5).toBe(0)
    await expect(telemetry).toContainText(`ruler:${tappedRuler}`)

    // 3. WheelPicker touch tap on visible neighbour option (`85 mm`).
    const opt85 = wheelListbox.getByRole('option', { name: '85 mm', exact: true })
    await opt85.tap()
    await expect(opt85).toHaveAttribute('aria-selected', 'true')
    await expect(telemetry).toContainText('wheel:85mm')

    // 4. Rating touch tap near the right end selects 5 / 5.
    await rating.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await waitFrames(page, 2)
    const ratingBox = await requireBox(rating)
    expect(ratingBox.height).toBeGreaterThanOrEqual(44)
    await rating.tap({
      position: { x: Math.round(ratingBox.width * 0.92), y: Math.round(ratingBox.height / 2) },
    })
    await expect(rating).toHaveAttribute('aria-valuenow', '5')
    await expect(telemetry).toContainText('rating:5')

    // 5. LevelMeter & Waveform preset button taps.
    await stage.getByRole('button', { name: 'Peak clipping', exact: true }).tap()
    await expect(micMeter).toHaveAttribute('aria-valuenow', '100')
    await stage.getByRole('button', { name: 'End (100%)', exact: true }).tap()
    await expect(telemetry).toContainText('waveProg:100')

    // Verify 44px touch targets, zero overflow, and clean mobile audit across light, dark, and RTL.
    await expectNoHorizontalOverflow(stage)
    await expectTactileTouchTargets(stage, 44)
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
    await expectTactileTouchTargets(stage, 44)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
