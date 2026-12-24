// Per-component Playwright E2E suite for `SlideToConfirm` (slider ARIA & keyboard End/Enter/Space/Arrow/Home,
// refusal recoil vs commit, real pointer & touch partial/full drag, async busy/refuse/reject/resolve,
// destructive & disabled variants, RTL geometry & drag, container resizing & mobile touch targets).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectThreeLooks,
  expectTouchTargets,
  getInteractionEvents,
  openBench,
  pointerLooks,
  setBenchState,
  setStageWidth,
  touchSwipe,
  waitFrames,
} from '../helpers/component-contract'
import { FINGER_MOVES_IN_CHROMIUM_ONLY } from '../helpers/engines'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Resolves the track, thumb slider, label and confirmed checkmark inside a section container. */
function slideParts(section: Locator, name: string) {
  const track = section.locator('[data-slot="slide-confirm"]')
  const slider = section.getByRole('slider', { name, exact: true })
  const label = track.locator('[data-slot="slide-confirm-label"]')
  const check = track.locator('[data-slot="slide-confirm-check"]')
  return { track, slider, label, check }
}

test('SlideToConfirm keyboard, pointer drag, async, variants, RTL, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'slide-to-confirm')
  const telemetry = stage.getByTestId('slide-telemetry')

  const ticketSection = stage.getByTestId('ticket-section')
  const ticket = slideParts(ticketSection, 'Slide to confirm')

  const dragSection = stage.getByTestId('drag-section')
  const drag = slideParts(dragSection, 'Slide to dispatch')

  const asyncSection = stage.getByTestId('async-section')
  const asyncSlide = slideParts(asyncSection, 'Slide to submit order')

  const destructive = slideParts(stage.getByTestId('destructive-slot'), 'Slide to purge')
  const disabled = slideParts(stage.getByTestId('disabled-slot'), 'Slide locked')

  await test.step('exposes slider ARIA, steps with arrows, rejects on false return with recoil, and commits on true return', async () => {
    await expect(ticket.track).toHaveAttribute('data-state', 'idle')
    await expect(ticket.slider).toHaveAttribute('aria-valuemin', '0')
    await expect(ticket.slider).toHaveAttribute('aria-valuemax', '100')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(ticket.slider).toHaveAttribute('aria-roledescription', 'slide to confirm')
    await expect(ticket.label).toHaveText('Slide to confirm')

    // ArrowRight steps forward by 25% and emits keyboard detent; Home/Escape/ArrowLeft resets cleanly.
    const restBox = await requireBox(ticket.slider)
    await clearInteractionEvents(page)
    await ticket.slider.focus()
    await expect(ticket.slider).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '25')
    const steppedBox = await requireBox(ticket.slider)
    expect(steppedBox.x).toBeGreaterThan(restBox.x + 10)
    const stepEvents = await getInteractionEvents(page)
    expect(stepEvents.some((e) => e.kind === 'detent' && e.source === 'keyboard')).toBe(true)

    await page.keyboard.press('ArrowRight')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '50')
    const halfway = await requireBox(ticket.slider)
    const prompt = await requireBox(ticket.label.locator('span'))
    expect(prompt.x + prompt.width).toBeLessThan(halfway.x)
    // Taking hold midway through keyboard input continues from the displayed value.
    await page.mouse.move(halfway.x + halfway.width / 2, halfway.y + halfway.height / 2)
    await page.mouse.down()
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '50')
    await page.mouse.move(halfway.x + halfway.width / 2 + 20, halfway.y + halfway.height / 2)
    expect((await requireBox(ticket.slider)).x).toBeCloseTo(halfway.x + 20, 0)
    await page.keyboard.press('Home')
    await page.mouse.up()
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '0')

    await page.keyboard.press('ArrowRight')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '25')
    await page.keyboard.press('Escape')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '0')

    // Keyboard End when onConfirm returns false emits reject, triggers recoil, does NOT confirm, and resets thumb.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(ticket.track).toHaveAttribute('data-motion', '')
    await clearInteractionEvents(page)
    await ticket.slider.focus()
    await page.keyboard.press('End')

    await expect(ticket.track).toHaveAttribute('data-reject', '')
    await expect(ticket.track).not.toHaveAttribute('data-state', 'confirmed')
    await expect(ticket.track).toHaveAttribute('data-state', 'idle')
    await expect(ticket.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(telemetry).toContainText('ticket:false ticketCalls:1')
    const rejectEvents = await getInteractionEvents(page)
    expect(rejectEvents.at(-1)).toMatchObject({
      kind: 'reject',
      tone: 'reject',
      source: 'keyboard',
      label: 'Slide to confirm',
    })
    await expect(ticket.track).not.toHaveAttribute('data-reject', '')
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // Keyboard End when onConfirm returns true sets data-state="confirmed", renders 'Ticket confirmed', and emits commit.
    await ticketSection.getByRole('button', { name: 'Toggle ticket approval', exact: true }).click()
    await expect(telemetry).toContainText('allow:true')

    await clearInteractionEvents(page)
    await ticket.slider.focus()
    await page.keyboard.press('End')

    await expect(ticket.track).toHaveAttribute('data-state', 'confirmed')
    await expect(ticket.label).toContainText('Ticket confirmed')
    await expect(ticket.check).toBeVisible()
    await expect(ticket.slider).toHaveCount(0)
    await expect(telemetry).toContainText('ticket:true ticketCalls:2')
    const commitEvents = await getInteractionEvents(page)
    expect(commitEvents.some((e) => e.kind === 'start' && e.source === 'keyboard')).toBe(true)
    expect(commitEvents.at(-1)).toMatchObject({
      kind: 'commit',
      tone: 'commit',
      source: 'keyboard',
      label: 'Slide to confirm',
    })
  })

  await test.step('real pointer drag releases cleanly below threshold and commits across full track', async () => {
    const trackBox = await requireBox(drag.track)
    const startThumb = await requireBox(drag.slider)
    const thumbCenterX = startThumb.x + startThumb.width / 2
    const thumbCenterY = startThumb.y + startThumb.height / 2
    const maxTravel = trackBox.width - 8 - startThumb.width

    // The thumb answers the pointer, and a finger or a button that has not moved yet; the locked one does not.
    for (const [name, slide] of [['default', drag], ['destructive', destructive]] as const) expectThreeLooks(await pointerLooks(slide.slider), name)
    const locked = await pointerLooks(disabled.slider)
    expect(locked.press).toEqual(locked.rest)

    // Partial drag (~40% < 86% threshold) enters dragging state, tracks pointer, and snaps back cleanly on release.
    await page.mouse.move(thumbCenterX, thumbCenterY)
    await page.mouse.down()
    await expect(drag.track).toHaveAttribute('data-state', 'dragging')
    await expect(drag.track).toHaveAttribute('data-dragging', '')

    await page.mouse.move(thumbCenterX + maxTravel * 0.4, thumbCenterY, { steps: 8 })
    const midValue = Number(await drag.slider.getAttribute('aria-valuenow'))
    expect(midValue).toBeGreaterThanOrEqual(25)
    expect(midValue).toBeLessThan(70)
    await expect(drag.track).not.toHaveAttribute('data-armed', '')
    const midThumb = await requireBox(drag.slider)
    expect(Math.abs(midThumb.x - startThumb.x - maxTravel * 0.4)).toBeLessThanOrEqual(1)

    await page.mouse.up()
    await expect(drag.track).toHaveAttribute('data-state', 'idle')
    await expect(drag.track).not.toHaveAttribute('data-dragging', '')
    await expect(drag.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(telemetry).toContainText('drag:false dragCalls:0')
    const returnedThumb = await requireBox(drag.slider)
    expect(Math.abs(returnedThumb.x - startThumb.x)).toBeLessThanOrEqual(2)

    // Full drag across the track arms at >= 86% with a pointer detent and commits on release.
    await clearInteractionEvents(page)
    await page.mouse.move(thumbCenterX, thumbCenterY)
    await page.mouse.down()
    await page.mouse.move(thumbCenterX + maxTravel + 16, thumbCenterY, { steps: 14 })
    await expect(drag.track).toHaveAttribute('data-armed', '')
    await expect(drag.slider).toHaveAttribute('aria-valuenow', '100')
    const full = await requireBox(drag.slider)
    expect(Math.abs(full.x + full.width / 2 - thumbCenterX - maxTravel)).toBeLessThanOrEqual(1)

    await page.mouse.up()
    await expect(drag.track).toHaveAttribute('data-state', 'confirmed')
    await expect(drag.label).toContainText('Dispatched')
    await expect(drag.check).toBeVisible()
    await expect(telemetry).toContainText('drag:true dragCalls:1')

    const dragEvents = await getInteractionEvents(page)
    expect(dragEvents.some((e) => e.kind === 'detent' && e.source === 'pointer' && e.label === 'Slide to dispatch')).toBe(true)
    expect(dragEvents.at(-1)).toMatchObject({
      kind: 'commit',
      tone: 'commit',
      source: 'pointer',
      label: 'Slide to dispatch',
    })
  })

  await test.step('async onConfirm handles busy, refusal, rejection and resolution; destructive and disabled variants hold', async () => {
    const resolveBtn = asyncSection.getByRole('button', { name: 'Resolve async', exact: true })
    const refuseBtn = asyncSection.getByRole('button', { name: 'Refuse async', exact: true })
    const rejectBtn = asyncSection.getByRole('button', { name: 'Reject async', exact: true })

    // Enter triggers async busy state (`busyLabel`, `aria-busy="true"`, disabled thumb); resolving false rejects cleanly.
    await clearInteractionEvents(page)
    await asyncSlide.slider.focus()
    await page.keyboard.press('Enter')
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'busy')
    await expect(asyncSlide.label).toContainText('Submitting…')
    await expect(asyncSlide.slider).toHaveAttribute('aria-busy', 'true')
    await expect(asyncSlide.slider).toBeDisabled()
    await expect(asyncSlide.slider).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('async:false asyncCalls:1')

    // Resolve in the background without transferring focus to the bench button.
    await refuseBtn.evaluate((el: HTMLButtonElement) => el.click())
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'idle')
    await expect(asyncSlide.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(asyncSlide.slider).toBeEnabled()
    await expect(asyncSlide.slider).toBeFocused()
    await expect(asyncSlide.label).toContainText('Not confirmed')
    expect((await getInteractionEvents(page)).at(-1)?.kind).toBe('reject')

    // Space triggers async busy state; rejecting the promise resets cleanly without unhandled errors.
    await clearInteractionEvents(page)
    await page.keyboard.press('Space')
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'busy')
    await expect(telemetry).toContainText('asyncCalls:2')
    await expect(asyncSlide.label).not.toContainText('Not confirmed')

    await rejectBtn.click()
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'idle')
    await expect(asyncSlide.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(asyncSlide.slider).toBeEnabled()
    expect((await getInteractionEvents(page)).at(-1)?.kind).toBe('reject')

    // End triggers async busy state; resolving true commits with confirmedLabel.
    await clearInteractionEvents(page)
    await asyncSlide.slider.focus()
    await page.keyboard.press('End')
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'busy')
    await expect(telemetry).toContainText('asyncCalls:3')

    await resolveBtn.click()
    await expect(asyncSlide.track).toHaveAttribute('data-state', 'confirmed')
    await expect(asyncSlide.label).toContainText('Order submitted')
    await expect(telemetry).toContainText('async:true asyncCalls:3')
    expect((await getInteractionEvents(page)).at(-1)).toMatchObject({
      kind: 'commit',
      tone: 'commit',
      label: 'Slide to submit order',
    })

    // Destructive variant commits with tone="delete".
    await expect(destructive.track).toHaveAttribute('data-variant', 'destructive')
    await clearInteractionEvents(page)
    await destructive.track.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const start = await requireBox(destructive.slider)
    const track = await requireBox(destructive.track)
    const y = start.y + start.height / 2
    for (const reset of ['Escape', 'Home', 'ArrowLeft']) {
      await page.mouse.move(start.x + start.width / 2, y)
      await page.mouse.down()
      await destructive.slider.focus()
      await page.mouse.move(track.x + track.width - 30, y, { steps: 6 })
      await expect(destructive.track).toHaveAttribute('data-armed', '')
      await page.keyboard.press(reset)
      await expect(destructive.slider).toHaveAttribute('aria-valuenow', '0')
      await page.mouse.up()
      await expect(destructive.track).toHaveAttribute('data-state', 'idle')
      await expect(telemetry).toContainText('destructive:false')
    }
    expect((await getInteractionEvents(page)).some(e => e.kind === 'commit' || e.kind === 'start')).toBe(false)
    await destructive.slider.focus()
    await page.keyboard.press('End')
    await expect(destructive.track).toHaveAttribute('data-state', 'confirmed')
    await expect(destructive.label).toContainText('Purged')
    await expect(telemetry).toContainText('destructive:true')
    expect((await getInteractionEvents(page)).at(-1)).toMatchObject({
      kind: 'commit',
      tone: 'delete',
      label: 'Slide to purge',
    })

    // Disabled SlideToConfirm ignores pointer drag and keyboard input.
    await expect(disabled.track).toHaveAttribute('data-disabled', '')
    await expect(disabled.slider).toBeDisabled()
    await expect(disabled.slider).toHaveCSS('cursor', 'not-allowed')
    const disTrackBox = await requireBox(disabled.track)
    const disThumbBox = await requireBox(disabled.slider)
    await page.mouse.move(disThumbBox.x + disThumbBox.width / 2, disThumbBox.y + disThumbBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(disTrackBox.x + disTrackBox.width - 8, disThumbBox.y + disThumbBox.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect(disabled.track).toHaveAttribute('data-state', 'idle')
    await expect(disabled.slider).toHaveAttribute('aria-valuenow', '0')
    await expect(telemetry).toContainText('disabledCalls:0')
  })

  await test.step('RTL mirrors thumb rest position, leftward keyboard stepping and leftward pointer drag, and responsive sweep [720, 360, 240] preserves state', async () => {
    await dragSection.getByRole('button', { name: 'Reset drag', exact: true }).click()
    await expect(drag.track).toHaveAttribute('data-state', 'idle')

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    const rtlTrackBox = await requireBox(drag.track)
    const rtlRestThumb = await requireBox(drag.slider)
    expect(await drag.slider.locator('svg').evaluate(svg => (svg as SVGSVGElement).getScreenCTM()!.a)).toBeLessThan(0)
    expect(rtlRestThumb.x).toBeGreaterThan(rtlTrackBox.x + rtlTrackBox.width / 2)

    // In RTL, ArrowLeft advances toward confirmation and visually translates the thumb leftward inside the track.
    await drag.slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(drag.slider).toHaveAttribute('aria-valuenow', '25')
    const rtlSteppedThumb = await requireBox(drag.slider)
    expect(rtlSteppedThumb.x).toBeLessThan(rtlRestThumb.x - 10)
    expect(rtlSteppedThumb.x).toBeGreaterThanOrEqual(rtlTrackBox.x - 1)
    expect(rtlSteppedThumb.x + rtlSteppedThumb.width).toBeLessThanOrEqual(rtlTrackBox.x + rtlTrackBox.width + 1.5)

    // ArrowRight resets back to 0% in RTL.
    await page.keyboard.press('ArrowRight')
    await expect(drag.slider).toHaveAttribute('aria-valuenow', '0')
    const rtlResetThumb = await requireBox(drag.slider)
    expect(Math.abs(rtlResetThumb.x - rtlRestThumb.x)).toBeLessThanOrEqual(2)

    // Full leftward pointer drag in RTL arms and commits cleanly.
    const rtlCenterX = rtlRestThumb.x + rtlRestThumb.width / 2
    const rtlCenterY = rtlRestThumb.y + rtlRestThumb.height / 2
    const rtlTravel = rtlTrackBox.width - 8 - rtlRestThumb.width
    await page.mouse.move(rtlCenterX, rtlCenterY)
    await page.mouse.down()
    await page.mouse.move(rtlCenterX - rtlTravel - 16, rtlCenterY, { steps: 14 })
    await expect(drag.track).toHaveAttribute('data-armed', '')
    const rtlEnd = await requireBox(drag.slider)
    expect(Math.abs(rtlEnd.x + rtlEnd.width / 2 - (rtlCenterX - rtlTravel))).toBeLessThanOrEqual(1)
    await page.mouse.up()
    await expect(drag.track).toHaveAttribute('data-state', 'confirmed')
    await expect(drag.label).toContainText('Dispatched')

    // Return to LTR and reset drag so the responsive sweep exercises both idle and confirmed tracks.
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    await dragSection.getByRole('button', { name: 'Reset drag', exact: true }).click()
    await expect(drag.track).toHaveAttribute('data-state', 'idle')

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
    }
    await setStageWidth(page, null)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(ticket.track).toHaveAttribute('data-state', 'confirmed')
        await expect(ticket.label).toContainText('Ticket confirmed')
        await expect(asyncSlide.track).toHaveAttribute('data-state', 'confirmed')
        await expect(destructive.track).toHaveAttribute('data-state', 'confirmed')
        await expect(drag.track).toHaveAttribute('data-state', 'idle')
        await expect(drag.slider).toHaveAttribute('aria-valuenow', '0')
        await expect(disabled.track).toHaveAttribute('data-disabled', '')
      },
    })
  })

  assertNoErrors()
})

test.describe('SlideToConfirm on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch drag partial/full confirmation, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, assertNoErrors } = await openBench(page, 'slide-to-confirm')
    const telemetry = stage.getByTestId('slide-telemetry')

    const ticket = slideParts(stage.getByTestId('ticket-section'), 'Slide to confirm')
    const drag = slideParts(stage.getByTestId('drag-section'), 'Slide to dispatch')

    await expect(ticket.slider).toHaveCSS('touch-action', 'none')
    await expect(drag.slider).toHaveCSS('touch-action', 'none')

    await test.step('a finger drags the thumb part way, then all the way across', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      // Real single-finger partial touch drag (< 86% threshold) snaps back to 0 without confirming.
      const trackBox = await requireBox(drag.track)
      const thumbBox = await requireBox(drag.slider)
      const maxTravel = trackBox.width - 8 - thumbBox.width

      await touchSwipe(page, drag.slider, maxTravel * 0.4, {
        steps: 8,
        onBeforeRelease: async () => {
          await expect(drag.track).toHaveAttribute('data-state', 'dragging')
          await expect(drag.track).not.toHaveAttribute('data-armed', '')
        },
      })
      await expect(drag.track).toHaveAttribute('data-state', 'idle')
      await expect(drag.slider).toHaveAttribute('aria-valuenow', '0')
      await expect(telemetry).toContainText('drag:false dragCalls:0')

      // A second finger on the track, away from the captured thumb, must cancel an armed drag.
      await touchSwipe(page, drag.slider, maxTravel * 0.94, {
        secondFinger: true,
        onBeforeRelease: async () => { await expect(drag.track).toHaveAttribute('data-armed', '') },
      })
      await expect(drag.slider).toHaveAttribute('aria-valuenow', '0')
      await expect(telemetry).toContainText('drag:false dragCalls:0')

      // Real single-finger full touch drag across the track arms and confirms cleanly.
      await touchSwipe(page, drag.slider, maxTravel + 16, {
        steps: 14,
        onBeforeRelease: async () => {
          await expect(drag.track).toHaveAttribute('data-armed', '')
        },
      })
      await expect(drag.track).toHaveAttribute('data-state', 'confirmed')
      await expect(drag.label).toContainText('Dispatched')
      await expect(telemetry).toContainText('drag:true dragCalls:1')
    })

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
