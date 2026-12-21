// System Playwright E2E suite for Sigrid's Motion System:
// MotionChoice opt-in folding, presets (`quiet`/`calm`/`premium`), `data-motion` and `movementPlays` timing vars,
// EaseCurveChoice 5 SVG curves + keyboard navigation + Custom/Reset + `animated=false` & reduced-motion stillness,
// Attention single-pass light inside Card and around Button, HoverFollow pointer tracking, resizing & mobile touch audit.
import { expect, test, type Locator, type Page } from 'playwright/test'
import { MOTION_EASE_NAMES } from '../../../src/index'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

/** Resolves Ark's hidden switch input alongside its clickable `<label data-slot="switch">`. */
function switchControl(container: Locator, name: string) {
  const input = container.getByRole('switch', { name, exact: true })
  return { input, root: input.locator('..') }
}

/**
 * Watches `circle[r="6"]` (EaseCurveChoice's preview halo) during an action and returns every
 * non-zero `opacity` value written while the action runs. Stays empty when preview motion is suppressed.
 */
async function watchHaloOpacityDuring(
  page: Page,
  stageBtn: Locator,
  action: () => Promise<void>,
): Promise<string[]> {
  await stageBtn.evaluate((el) => {
    const halo = el.querySelector('circle[r="6"]')
    const seen: string[] = []
    ;(window as unknown as { __sigridHaloSeen?: string[] }).__sigridHaloSeen = seen
    if (!halo) return
    const obs = new MutationObserver(() => {
      const opacity = halo.getAttribute('opacity')
      if (opacity && opacity !== '0') seen.push(opacity)
    })
    obs.observe(halo, { attributes: true, attributeFilter: ['opacity'] })
    ;(window as unknown as { __sigridHaloObs?: MutationObserver }).__sigridHaloObs = obs
  })

  await action()
  await waitFrames(page, 3)

  return stageBtn.evaluate((el) => {
    const win = window as unknown as {
      __sigridHaloObs?: MutationObserver
      __sigridHaloSeen?: string[]
    }
    win.__sigridHaloObs?.disconnect()
    delete win.__sigridHaloObs
    const halo = el.querySelector('circle[r="6"]')
    const current = halo?.getAttribute('opacity')
    const seen = [...(win.__sigridHaloSeen ?? [])]
    if (current && current !== '0') seen.push(current)
    delete win.__sigridHaloSeen
    return seen
  })
}

test('Motion system covers MotionChoice, EaseCurveChoice, Attention, HoverFollow and responsive adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'motion-system')
  const telemetry = stage.getByTestId('motion-telemetry')
  const motionSection = stage.getByTestId('motion-choice-section')
  const easeSection = stage.getByTestId('ease-curve-section')
  const attentionSection = stage.getByTestId('attention-section')
  const hoverSection = stage.getByTestId('hover-follow-section')

  const animationsSwitch = switchControl(motionSection, 'Animations')
  const sharedFold = motionSection.getByRole('button', { name: /Presets, easing and pace/ })
  const attentionCard = attentionSection.getByTestId('attention-card')
  const attentionWrap = attentionSection.locator('[data-slot="attention"]')
  const cardLight = attentionCard.locator('[data-slot="attention-light"]')
  const buttonLight = attentionWrap.locator('[data-slot="attention-light"]')

  await test.step('MotionChoice starts disabled, hides folded controls, toggles data-motion and updates preset movementPlays behavior', async () => {
    // Initially off: no `data-motion` attribute on root, folded controls hidden, and Attention is quiet on first render.
    await expect(animationsSwitch.input).not.toBeChecked()
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', '')
    await expect(sharedFold).toHaveCount(0)
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)

    // Under Playwright's default `reducedMotion: 'reduce'`, turning Animations on shows the reduced-motion notice.
    await animationsSwitch.root.click()
    await expect(animationsSwitch.input).toBeChecked()
    await expect(page.locator('html')).toHaveAttribute('data-motion', '')
    await expect(motionSection.locator('[data-slot="motion-choice-reduced"]')).toBeVisible()

    // Folded controls appear collapsed (`aria-expanded="false"`) and expand on click.
    await expect(sharedFold).toBeVisible()
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'false')
    await sharedFold.click()
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'true')

    // Clearing reduced-motion hides the paused notice while keeping motion enabled.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(motionSection.locator('[data-slot="motion-choice-reduced"]')).toHaveCount(0)

    const minimalRadio = motionSection.getByRole('radio', { name: /^Minimal\b/ })
    const calmRadio = motionSection.getByRole('radio', { name: /^Calm\b/ })
    const richRadio = motionSection.getByRole('radio', { name: /^Rich\b/ })

    // Switching to `quiet` (Minimal): only essential movements (like `press`) play; `popup` and `attention` drop to 0ms.
    await minimalRadio.click()
    await expect(minimalRadio).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('preset:quiet')
    await expect(telemetry).toContainText('press:true popup:false attention:false')
    const quietVars = await page.evaluate(() => {
      const style = document.documentElement.style
      return {
        press: style.getPropertyValue('--motion-t-press'),
        popup: style.getPropertyValue('--motion-t-popup'),
        attention: style.getPropertyValue('--motion-t-attention'),
      }
    })
    expect(quietVars.press).not.toBe('0ms')
    expect(quietVars.popup).toBe('0ms')
    expect(quietVars.attention).toBe('0ms')

    // Switching to `calm`: `popup` plays, while rich-only `attention` stays off (0ms).
    await calmRadio.click()
    await expect(calmRadio).toHaveAttribute('aria-checked', 'true')
    await expect(telemetry).toContainText('preset:calm')
    await expect(telemetry).toContainText('press:true popup:true attention:false')
    const calmVars = await page.evaluate(() => {
      const style = document.documentElement.style
      return {
        popup: style.getPropertyValue('--motion-t-popup'),
        attention: style.getPropertyValue('--motion-t-attention'),
      }
    })
    expect(calmVars.popup).not.toBe('0ms')
    expect(calmVars.attention).toBe('0ms')

    // Switching to `premium` (Rich): full movements including `attention` play with non-zero timing, and the
    // backward-travelling ChoiceCards accent ring stays in z-10 inside an isolated radiogroup without scaling the card.
    await richRadio.click()
    await expect(richRadio).toHaveAttribute('aria-checked', 'true')
    const choiceStacking = await richRadio.evaluate((card) => {
      const group = card.closest('[role="radiogroup"]')
      const mark = card.querySelector('[data-slot="highlight"]')
      const cardStyle = getComputedStyle(card)
      return {
        groupIsolation: group ? getComputedStyle(group).isolation : null,
        cardIsolation: cardStyle.isolation,
        cardScale: cardStyle.scale,
        markZ: mark ? getComputedStyle(mark).zIndex : null,
      }
    })
    expect(choiceStacking).toEqual({ groupIsolation: 'isolate', cardIsolation: 'auto', cardScale: 'none', markZ: '10' })
    await expect(telemetry).toContainText('preset:premium')
    await expect(telemetry).toContainText('press:true popup:true attention:true')
    const premiumAttention = await page.evaluate(() =>
      document.documentElement.style.getPropertyValue('--motion-t-attention'),
    )
    expect(premiumAttention).not.toBe('0ms')
    expect(parseFloat(premiumAttention)).toBeGreaterThan(0)

    // Turning Animations off removes `data-motion` and hides the folded controls again; turning back on restores both.
    await animationsSwitch.root.click()
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', '')
    await expect(sharedFold).toHaveCount(0)

    await animationsSwitch.root.click()
    await expect(page.locator('html')).toHaveAttribute('data-motion', '')
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'false')
    await sharedFold.click()
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'true')
  })

  await test.step('MotionChoice holds what the person did not start by its cause: on in Rich, opt-in in Calm, held in Minimal', async () => {
    const causes = motionSection.locator('[data-slot="motion-choice-causes"]')
    const itself = switchControl(causes, 'Moves by itself')
    const pointer = switchControl(causes, 'Follows the pointer')
    const elsewhere = switchControl(causes, 'Signals from elsewhere')
    const times = () =>
      page.evaluate(() => {
        const style = document.documentElement.style
        const time = (name: string) => style.getPropertyValue(`--motion-t-${name}`)
        return { loop: time('loop'), magnetic: time('magnetic'), follow: time('hover-follow'), cue: time('cue'), attention: time('attention'), popup: time('popup') }
      })

    // Rich plays all three. Each switch holds every movement of its cause and nothing else.
    await expect(itself.input).toBeChecked()
    await expect(pointer.input).toBeChecked()
    await expect(elsewhere.input).toBeChecked()
    await itself.root.click()
    await expect(itself.input).not.toBeChecked()
    await pointer.root.click()
    await expect(pointer.input).not.toBeChecked()
    await elsewhere.root.click()
    await expect(elsewhere.input).not.toBeChecked()
    await expect(telemetry).toContainText('popup:true attention:false')
    const held = await times()
    expect([held.loop, held.magnetic, held.follow, held.cue, held.attention]).toEqual(['0ms', '0ms', '0ms', '0ms', '0ms'])
    expect(held.popup).not.toBe('0ms')

    // Turned back on, each cause plays again.
    await itself.root.click()
    await pointer.root.click()
    await elsewhere.root.click()
    await expect(elsewhere.input).toBeChecked()
    await expect(telemetry).toContainText('attention:true')
    const back = await times()
    for (const value of [back.loop, back.magnetic, back.follow, back.cue, back.attention]) expect(value).not.toBe('0ms')

    // Calm leaves what moves by itself at rest until the person asks for it; Minimal holds the three, switches disabled.
    await motionSection.getByRole('radio', { name: /^Calm\b/ }).click()
    await expect(itself.input).not.toBeChecked()
    expect((await times()).loop).toBe('0ms')
    await itself.root.click()
    await expect(itself.input).toBeChecked()
    expect((await times()).loop).not.toBe('0ms')

    await motionSection.getByRole('radio', { name: /^Minimal\b/ }).click()
    for (const cause of [itself, pointer, elsewhere]) {
      await expect(cause.input).not.toBeChecked()
      await expect(cause.input).toBeDisabled()
    }
    expect((await times()).loop).toBe('0ms')

    await motionSection.getByRole('radio', { name: /^Rich\b/ }).click()
    await expect(telemetry).toContainText('preset:premium')
    await expect(itself.input).toBeChecked()
  })

  await test.step('EaseCurveChoice renders all 5 SVG curves, supports ArrowRight/Custom/Reset, and stays still when animated=false or reduced motion is active', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    const radios = easeSection.locator('[role="radiogroup"] [role="radio"]')
    const stageBtn = easeSection.locator('[data-slot="ease-curve-stage"]')
    const halo = stageBtn.locator('circle[r="6"]')
    const curveAnimatedSwitch = switchControl(easeSection, 'Animate curve preview')

    await expect(radios).toHaveCount(MOTION_EASE_NAMES.length)
    await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(easeSection.getByText('From Rich', { exact: true })).toBeVisible()
    await expect(stageBtn).toHaveAttribute('aria-label', /Replay /)
    await expect(stageBtn).not.toHaveAttribute('aria-disabled', 'true')

    // Every curve tile plus the interactive stage renders a cubic-Bézier SVG path.
    const svgPathCount = await easeSection.locator('svg path[d*=" C "]').count()
    expect(svgPathCount).toBeGreaterThanOrEqual(MOTION_EASE_NAMES.length + 1)

    // Still at rest on initial render.
    await expect(halo).toHaveAttribute('opacity', '0')

    // Keyboard ArrowRight selects `ease-in-out`, shows its control points + `Custom` + `Reset`, and plays one preview.
    const arrowSeen = await watchHaloOpacityDuring(page, stageBtn, async () => {
      await radios.nth(0).focus()
      await page.keyboard.press('ArrowRight')
    })
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true')
    await expect(easeSection.getByText('0.42, 0, 0.58, 1', { exact: true })).toBeVisible()
    await expect(easeSection.getByText('Custom', { exact: true })).toBeVisible()
    expect(arrowSeen.length).toBeGreaterThan(0)
    await expect(halo).toHaveAttribute('opacity', '0', { timeout: 2000 })

    // Clicking Reset restores the default curve (`From Rich`) and hides Custom/Reset.
    const resetBtn = easeSection.getByRole('button', { name: 'Reset', exact: true })
    await resetBtn.click()
    await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'true')
    await expect(easeSection.getByText('From Rich', { exact: true })).toBeVisible()
    await expect(easeSection.getByText('Custom', { exact: true })).toHaveCount(0)
    await expect(halo).toHaveAttribute('opacity', '0', { timeout: 2000 })

    // With `animated=false`, selecting a curve or clicking the stage updates state while staying completely still.
    await curveAnimatedSwitch.root.click()
    await expect(curveAnimatedSwitch.input).not.toBeChecked()
    await expect(stageBtn).toHaveAttribute('aria-disabled', 'true')

    const stillWhenOff = await watchHaloOpacityDuring(page, stageBtn, async () => {
      await easeSection.getByRole('radio', { name: 'ease-out', exact: true }).click()
      await stageBtn.click({ force: true })
    })
    await expect(easeSection.getByText('0, 0, 0.58, 1', { exact: true })).toBeVisible()
    expect(stillWhenOff).toEqual([])
    await expect(halo).toHaveAttribute('opacity', '0')

    // Re-enabling `animated=true` while `prefers-reduced-motion: reduce` is active still respects stillness.
    await curveAnimatedSwitch.root.click()
    await expect(curveAnimatedSwitch.input).toBeChecked()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(stageBtn).toHaveAttribute('aria-disabled', 'true')

    const stillWhenReduced = await watchHaloOpacityDuring(page, stageBtn, async () => {
      await easeSection.getByRole('radio', { name: 'ease-in', exact: true }).click()
      await stageBtn.click({ force: true })
    })
    await expect(easeSection.getByText('0.42, 0, 1, 1', { exact: true })).toBeVisible()
    expect(stillWhenReduced).toEqual([])
    await expect(halo).toHaveAttribute('opacity', '0')

    // Restore default curve and normal motion for subsequent steps.
    await easeSection.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(easeSection.getByText('From Rich', { exact: true })).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(stageBtn).not.toHaveAttribute('aria-disabled', 'true')
  })

  await test.step('Attention stays quiet on first render, passes once in premium mode inside Card and around Button, and stays off under calm or animated=false', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    const triggerBtn = attentionSection.getByTestId('trigger-attention')
    const allowAttentionSwitch = switchControl(attentionSection, 'Allow attention pass')
    const calmRadio = motionSection.getByRole('radio', { name: /^Calm\b/ })
    const richRadio = motionSection.getByRole('radio', { name: /^Rich\b/ })

    // Still quiet before the first trigger increment even in Rich mode.
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)

    // Incrementing trigger in `premium` plays one light pass in both Card (`toward="end"`) and wrapped Button (`toward="start"`), then clears without looping.
    await triggerBtn.click()
    await expect(telemetry).toContainText('trigger:1')
    await expect(cardLight).toHaveCount(1)
    await expect(cardLight).toHaveAttribute('aria-hidden', 'true')
    await expect(cardLight).toHaveAttribute('data-toward', 'end')
    await expect(buttonLight).toHaveCount(1)
    await expect(buttonLight).toHaveAttribute('aria-hidden', 'true')
    await expect(buttonLight).toHaveAttribute('data-toward', 'start')

    // Single pass finishes and removes the light node cleanly.
    await expect(cardLight).toHaveCount(0, { timeout: 3000 })
    await expect(buttonLight).toHaveCount(0, { timeout: 3000 })
    await waitFrames(page, 3)
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)

    // Under `calm`, incrementing trigger keeps both Attention instances off.
    await calmRadio.click()
    await expect(telemetry).toContainText('preset:calm')
    await triggerBtn.click()
    await expect(telemetry).toContainText('trigger:2')
    await waitFrames(page, 3)
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)

    // Back in `premium`, explicit `animated=false` keeps both Attention instances off.
    await richRadio.click()
    await expect(telemetry).toContainText('preset:premium')
    await allowAttentionSwitch.root.click()
    await expect(allowAttentionSwitch.input).not.toBeChecked()
    await triggerBtn.click()
    await expect(telemetry).toContainText('trigger:3')
    await waitFrames(page, 3)
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)

    // Restore `animated` inheritance and verify `prefers-reduced-motion: reduce` also suppresses the pass.
    await allowAttentionSwitch.root.click()
    await expect(allowAttentionSwitch.input).toBeChecked()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await triggerBtn.click()
    await expect(telemetry).toContainText('trigger:4')
    await waitFrames(page, 3)
    await expect(cardLight).toHaveCount(0)
    await expect(buttonLight).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })

  await test.step('HoverFollow renders list items, glides cleanly across hovered rows, clears on leave, and respects reduced motion', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    const hoverList = hoverSection.getByTestId('hover-follow-list')
    const rows = hoverList.locator('[data-hover-row]')
    const highlight = hoverList.locator('[data-slot="hover-highlight"]')

    await expect(rows).toHaveCount(4)
    await expect(hoverList).toHaveAttribute('data-hover-follow', '')
    await expect(highlight).toHaveCount(0)

    // Moving pointer onto the first row shows the shared hover highlight aligned with row 0.
    await hoverList.scrollIntoViewIfNeeded()
    const row0 = rows.nth(0)
    const row2 = rows.nth(2)
    const row0Box = (await row0.boundingBox())!
    await page.mouse.move(row0Box.x + row0Box.width / 2, row0Box.y + row0Box.height / 2)
    await expect(highlight).toHaveCount(1)
    await expect.poll(async () => {
      const box = await highlight.boundingBox()
      return box ? Math.abs(box.y - row0Box.y) : Number.POSITIVE_INFINITY
    }).toBeLessThanOrEqual(2)

    // Moving pointer to row 2 glides swiftly (~90 ms follow spring, not a 350 ms surface spring) without overshooting past it.
    const row1 = rows.nth(1)
    const row3 = rows.nth(3)
    const row1Box = (await row1.boundingBox())!
    const row2Box = (await row2.boundingBox())!
    const row3Box = (await row3.boundingBox())!
    await hoverList.evaluate((el) => {
      const tops: number[] = []
      const times: number[] = []
      let t0: number | null = null
      let active = true
      ;(window as unknown as { __stopHover?: () => { tops: number[]; times: number[] } }).__stopHover = () => ((active = false), { tops, times })
      el.addEventListener('pointerover', () => { if (t0 === null) t0 = performance.now() }, { once: true })
      const tick = () => {
        if (t0 !== null) {
          const hh = el.querySelector('[data-slot="hover-highlight"]')
          if (hh) {
            tops.push(hh.getBoundingClientRect().top)
            times.push(performance.now() - t0)
          }
        }
        if (active) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    await page.mouse.move(row2Box.x + row2Box.width / 2, row2Box.y + row2Box.height / 2)
    await expect.poll(async () => {
      const box = await highlight.boundingBox()
      return box ? Math.abs(box.y - row2Box.y) : Number.POSITIVE_INFINITY
    }).toBeLessThanOrEqual(2)
    await waitFrames(page, 2)
    const { tops: hoverTops, times: hoverTimes } = await page.evaluate(() => (window as unknown as { __stopHover: () => { tops: number[]; times: number[] } }).__stopHover())
    expect(Math.max(...hoverTops)).toBeLessThanOrEqual(row2Box.y + 1.5)
    const settledIdx = hoverTops.findIndex((top) => Math.abs(top - row2Box.y) <= 2)
    expect(settledIdx).toBeGreaterThanOrEqual(0)
    expect(hoverTimes[settledIdx]!, 'Rich hover-follow settles quickly on the follow spring').toBeLessThanOrEqual(220)

    // Sweeping slowly across the inter-row gap (`gap-1`) between row 0 and row 1 must not dip opacity or drop the highlight.
    await page.mouse.move(row0Box.x + row0Box.width / 2, row0Box.y + row0Box.height / 2)
    await expect.poll(async () => Math.abs(((await highlight.boundingBox())?.y ?? -999) - row0Box.y)).toBeLessThanOrEqual(1.5)
    await hoverList.evaluate((el) => {
      const opacities: number[] = []
      let active = true
      ;(window as unknown as { __stopGap?: () => number[] }).__stopGap = () => ((active = false), opacities)
      const tick = () => {
        const hh = el.querySelector('[data-slot="hover-highlight"]')
        opacities.push(hh ? Number(getComputedStyle(hh).opacity) : 0)
        if (active) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    const gapYMid = (row0Box.y + row0Box.height + row1Box.y) / 2
    const centerX = row0Box.x + row0Box.width / 2
    await page.mouse.move(centerX, row0Box.y + row0Box.height - 1)
    await waitFrames(page, 1)
    await page.mouse.move(centerX, gapYMid)
    await waitFrames(page, 2)
    await page.mouse.move(centerX, row1Box.y + 4)
    await expect.poll(async () => Math.abs(((await highlight.boundingBox())?.y ?? -999) - row1Box.y)).toBeLessThanOrEqual(1.5)
    const gapOpacities = await page.evaluate(() => (window as unknown as { __stopGap: () => number[] }).__stopGap())
    expect(Math.min(...gapOpacities), 'Crossing the inter-row gap keeps solid opacity without flicker').toBeGreaterThanOrEqual(0.99)

    // Reversing pointer direction mid-glide starts from the visible position without stepping backward.
    for (const [home, away] of [[row1Box, row3Box], [row3Box, row0Box]] as const) {
      await page.mouse.move(centerX, home.y + home.height / 2)
      await expect.poll(async () => Math.abs(((await highlight.boundingBox())?.y ?? -999) - home.y)).toBeLessThanOrEqual(1.5)
      await page.mouse.move(centerX, away.y + away.height / 2)
      await waitFrames(page, 2)
      await hoverList.evaluate((el) => {
        const tops: number[] = []
        let active = true
        ;(window as unknown as { __stopRev?: () => number[] }).__stopRev = () => ((active = false), tops)
        const tick = () => {
          const hh = el.querySelector('[data-slot="hover-highlight"]')
          if (hh) tops.push(hh.getBoundingClientRect().top)
          if (active) requestAnimationFrame(tick)
        }
        el.addEventListener('pointerover', tick, { once: true })
      })
      await page.mouse.move(centerX, home.y + home.height / 2)
      await expect.poll(async () => Math.abs(((await highlight.boundingBox())?.y ?? -999) - home.y)).toBeLessThanOrEqual(1.5)
      const returning = await page.evaluate(() => (window as unknown as { __stopRev: () => number[] }).__stopRev())
      if (returning.length > 0) {
        let closest = Math.abs(returning[0]! - home.y)
        for (const top of returning) {
          const distance = Math.abs(top - home.y)
          expect(distance).toBeLessThanOrEqual(closest + 1.5)
          closest = Math.min(closest, distance)
        }
      }
    }

    // Clicking a row selects it cleanly while pointer tracking is active.
    await row2.getByRole('button').click()
    await expect(row2.getByRole('button')).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('row:list')

    // Leaving the list clears the hover highlight cleanly.
    await page.mouse.move(0, 0)
    await expect(highlight).toHaveCount(0)

    // Under `prefers-reduced-motion: reduce`, HoverFollow removes `data-hover-follow` and draws nothing on hover.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(hoverList).not.toHaveAttribute('data-hover-follow', '')
    await page.mouse.move(row0Box.x + row0Box.width / 2, row0Box.y + row0Box.height / 2)
    await waitFrames(page, 2)
    await expect(highlight).toHaveCount(0)
    await page.mouse.move(0, 0)
  })

  await test.step('Motion Primitives SlidingDigits and TextMorph animate under motion, preserve exact textContent, and stay static under reduced motion', async () => {
    const primitivesSection = stage.getByTestId('motion-primitives-section')
    const slidingHost = primitivesSection.getByTestId('sliding-digits-value')
    const slidingCount = slidingHost.locator('[data-slot="count"]')
    const morphHost = primitivesSection.getByTestId('morph-text-value')
    const morphNode = morphHost.locator('[data-slot="motion-text"]')

    // Under reduced motion both stay plain static text without sliding rollers or morph spans.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(slidingCount).toHaveText('128')
    await expect(slidingCount).not.toHaveAttribute('data-sliding', '')
    await expect(morphNode).toHaveText('Continue')
    await expect(morphNode).not.toHaveAttribute('data-motion-kind', 'morph')

    // With motion allowed, SlidingDigits mounts rollers while preserving exact textContent (`128` -> `141`)
    // and MotionText mounts character morphing with unbroken sr-only phrase (`Continue` -> `Confirm`).
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(slidingCount).toHaveAttribute('data-sliding', '')
    await expect(slidingCount.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(3)
    await expect(slidingCount).toHaveText('128')

    await primitivesSection.getByTestId('step-sliding-digits').click()
    await expect(slidingCount).toHaveText('141')
    await expect(slidingCount.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(3)

    await expect(morphNode).toHaveAttribute('data-motion-kind', 'morph')
    await expect(morphNode.locator('.sr-only')).toHaveText('Continue')
    await primitivesSection.getByTestId('toggle-morph-text').click()
    await expect(morphNode.locator('.sr-only')).toHaveText('Confirm')

    // Restoring reduced motion collapses both back to static DOM.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(slidingCount).not.toHaveAttribute('data-sliding', '')
    await expect(slidingCount).toHaveText('141')
    await expect(morphNode).not.toHaveAttribute('data-motion-kind', 'morph')
    await expect(morphNode).toHaveText('Confirm')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })

  await test.step('Motion system adapts cleanly across viewports, narrow containers, light/dark and RTL', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 420, 320],
      preserveState: async () => {
        await expect(telemetry).toContainText('enabled:true')
        await expect(telemetry).toContainText('preset:premium')
        await expect(telemetry).toContainText('row:list')
      },
    })
  })

  assertNoErrors()
})

test.describe('Motion system on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch interactions and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'motion-system')
    const telemetry = stage.getByTestId('motion-telemetry')
    const motionSection = stage.getByTestId('motion-choice-section')
    const easeSection = stage.getByTestId('ease-curve-section')
    const attentionSection = stage.getByTestId('attention-section')
    const hoverSection = stage.getByTestId('hover-follow-section')

    // Tap to enable motion, expand folded controls, pick a curve, trigger attention and select a list item.
    const animationsSwitch = switchControl(motionSection, 'Animations')
    await animationsSwitch.root.tap()
    await expect(telemetry).toContainText('enabled:true')

    const sharedFold = motionSection.getByRole('button', { name: /Presets, easing and pace/ })
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'false')
    await sharedFold.tap()
    await expect(sharedFold).toHaveAttribute('aria-expanded', 'true')

    await easeSection.getByRole('radio', { name: 'ease-in-out', exact: true }).tap()
    await expect(easeSection.getByText('0.42, 0, 0.58, 1', { exact: true })).toBeVisible()
    await expect(easeSection.getByText('Custom', { exact: true })).toBeVisible()
    await easeSection.getByRole('button', { name: 'Reset', exact: true }).tap()
    await expect(easeSection.getByText('From Rich', { exact: true })).toBeVisible()

    await attentionSection.getByTestId('trigger-attention').tap()
    await expect(telemetry).toContainText('trigger:1')

    const secondRowBtn = hoverSection.locator('[data-hover-row]').nth(1).getByRole('button')
    await secondRowBtn.tap()
    await expect(secondRowBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(hoverSection.locator('[data-slot="hover-highlight"]')).toHaveCount(0)

    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
