// Per-component Playwright E2E suite for the optional `@acaprino/sigrid/motion` subpath (all 33 Motion Primitives
// + `MotionEngineRoot` + `useMotionBridge`). Supersedes all runtime UI assertions from `test/motion-subpath.test.tsx`
// in real Chromium: MotionProvider configurability shell (`off`/`quiet`/`calm`/`premium`, `pace`, `bounce`, OS reduced
// motion), dynamic updates, pointer/keyboard/touch containers & overlays, focus restoration, RTL, resizing & audits.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  waitFrames,
} from '../helpers/component-contract'

/** Resolves Ark's hidden switch input alongside its clickable `<label data-slot="switch">`. */
function switchControl(container: Locator, name: string) {
  const input = container.getByRole('switch', { name, exact: true })
  return { input, root: input.locator('..') }
}

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/** Tracks any non-local HTTP/HTTPS network requests so inline SVG data URIs guarantee zero external fetches. */
function trackExternalRequests(page: Page): string[] {
  const external: string[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (/^https?:\/\//i.test(url) && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//i.test(url)) {
      external.push(url)
    }
  })
  return external
}

test('Motion Primitives subpath covers MotionProvider shell, all 33 primitives, keyboard/pointer interactions, RTL and responsive adaptivity', async ({ page }) => {
  // Three times its project's time (90 s in Chromium, 180 s in WebKit): a time written here is the same in both engines.
  test.slow()
  const externalRequests = trackExternalRequests(page)
  const { stage, assertNoErrors } = await openBench(page, 'motion-primitives')

  const shellSection = stage.getByTestId('shell-controls-section')
  const numbersTextSection = stage.getByTestId('numbers-text-section')
  const surfacesSection = stage.getByTestId('surfaces-section')
  const layoutSection = stage.getByTestId('layout-section')
  const containersSection = stage.getByTestId('containers-section')
  const overlaysSection = stage.getByTestId('overlays-section')

  const bridgeTelemetry = shellSection.getByTestId('motion-bridge-telemetry')
  const telemetry = shellSection.getByTestId('primitives-telemetry')
  const enableMotion = switchControl(shellSection, 'Enable motion')
  const bounceEffect = switchControl(shellSection, 'Bounce effect')

  const minimalBtn = shellSection.getByRole('button', { name: 'Minimal', exact: true })
  const calmBtn = shellSection.getByRole('button', { name: 'Calm', exact: true })
  const richBtn = shellSection.getByRole('button', { name: 'Rich', exact: true })

  const animatedNumber = numbersTextSection.locator('[data-slot="animated-number"]')
  const slidingNumber = numbersTextSection.locator('[data-slot="sliding-number"]')
  const textEffect = numbersTextSection.locator('[data-slot="text-effect"]')
  const textMorph = numbersTextSection.locator('[data-slot="text-morph"]')
  const textLoop = numbersTextSection.locator('[data-slot="text-loop"]')
  const textRoll = numbersTextSection.locator('[data-slot="text-roll"]')
  const textScramble = numbersTextSection.locator('[data-slot="text-scramble"]')
  const textShimmer = numbersTextSection.locator('[data-slot="text-shimmer"]')
  const textShimmerWave = numbersTextSection.locator('[data-slot="text-shimmer-wave"]')
  const spinningText = numbersTextSection.locator('[data-slot="spinning-text"]')

  const spotlightHost = surfacesSection.getByTestId('spotlight-trail-host')
  const glowHost = surfacesSection.getByTestId('glow-host')
  const cursorHost = surfacesSection.getByTestId('cursor-host')
  const magneticHost = surfacesSection.getByTestId('magnetic-host')
  const tiltHost = surfacesSection.getByTestId('tilt-host')
  const blurHost = surfacesSection.getByTestId('progressive-blur-host')

  const spotlight = surfacesSection.locator('[data-slot="motion-spotlight"]')
  const borderTrail = surfacesSection.locator('[data-slot="border-trail"]')
  const glowEffect = glowHost.locator('[data-slot="glow-effect"]')
  const motionCursor = surfacesSection.locator('[data-slot="motion-cursor"]')

  await test.step('MotionProvider animated={false} and prefers-reduced-motion render exact text and zero rich-only overlays across all 33 primitives', async () => {
    await expect(enableMotion.input).not.toBeChecked()
    await expect(bridgeTelemetry).toContainText(
      'preset:premium enabled:false rich:false blur:false stagger:false bounce:false pace:1 plays:false richPlays:false dur1:0.00',
    )

    // Exact static text for all number and text primitives.
    await expect(animatedNumber).toHaveText('42')
    await expect(slidingNumber).toHaveText('128')
    await expect(slidingNumber.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(0)
    await expect(textEffect).toHaveText('Hello world')
    await expect(textMorph).toHaveText('Saved')
    await expect(textLoop).toHaveText('First')
    await expect(textRoll).toHaveText('Roll')
    await expect(textScramble).toHaveText('Decoded')
    await expect(textShimmer).toHaveText('Shimmer')
    await expect(textShimmer).not.toHaveAttribute('data-shimmer-active', /.*/)
    await expect(textShimmerWave).toHaveText('Wave')
    await expect(textShimmerWave.locator('[data-slot="text-shimmer-wave-char"]')).toHaveCount(0)
    await expect(spinningText.locator('.sr-only')).toHaveText('SIGRID')

    // Zero rich-only overlays mount and GlowEffect stays static.
    await expect(spotlight).toHaveCount(0)
    await expect(borderTrail).toHaveCount(0)
    await expect(motionCursor).toHaveCount(0)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'static')
    await expect(magneticHost.locator('[data-slot="magnetic"]')).toBeVisible()
    await expect(tiltHost.locator('[data-slot="tilt"]')).toBeVisible()
    await expect(blurHost.locator('[data-slot="progressive-blur"]')).toBeVisible()
    await expect(blurHost.locator('[data-slot="progressive-blur-layer"]')).toHaveCount(6)

    // Layout, group, scroll, dock and carousel mount cleanly in static mode.
    const bgHost = layoutSection.getByTestId('animated-background-host')
    await expect(bgHost.getByRole('button', { name: 'One', exact: true })).toHaveAttribute('data-checked', 'true')
    await expect(bgHost.getByRole('button', { name: 'Two', exact: true })).toHaveAttribute('data-checked', 'false')
    await expect(layoutSection.locator('[data-slot="animated-group"]')).toContainText('G1')
    await expect(layoutSection.locator('[data-slot="animated-group"]')).toContainText('G2')
    await expect(layoutSection.locator('[data-slot="in-view"]')).toContainText('Visible in viewport')
    await expect(layoutSection.locator('[data-slot="transition-panel"]')).toContainText('Panel A')
    await expect(layoutSection.locator('[data-slot="transition-panel"]')).not.toContainText('Panel B')
    await expect(layoutSection.locator('[data-slot="infinite-slider"]')).toContainText('Item 1')
    await expect(layoutSection.locator('[data-slot="infinite-slider"] [aria-hidden="true"]')).toHaveCount(0)
    await expect(layoutSection.locator('[data-slot="scroll-progress"]')).toHaveCount(1)
    await expect(containersSection.locator('[data-slot="motion-dock"]')).toBeVisible()
    await expect(containersSection.locator('[data-slot="motion-carousel"]')).toContainText('Slide 1')

    // Turning `animated={true}` ON while Playwright's default `reducedMotion: 'reduce'` is active keeps everything still.
    await enableMotion.root.click()
    await expect(enableMotion.input).toBeChecked()
    await expect(bridgeTelemetry).toContainText(
      'preset:premium enabled:false rich:false blur:false stagger:false bounce:false pace:1 plays:false richPlays:false dur1:0.00',
    )
    await expect(spotlight).toHaveCount(0)
    await expect(borderTrail).toHaveCount(0)
    await expect(motionCursor).toHaveCount(0)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'static')
    await expect(textShimmer).not.toHaveAttribute('data-shimmer-active', /.*/)
  })

  await test.step('Rich mode activates Spotlight, BorderTrail, Cursor, GlowEffect, TextShimmer, Magnetic, Tilt, pace & bounce; Calm & Minimal disable rich-only overlays cleanly', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await waitFrames(page, 2)

    await expect(bridgeTelemetry).toContainText(
      'preset:premium enabled:true rich:true blur:true stagger:true bounce:true pace:1 plays:true richPlays:true dur1:1.00',
    )
    await expect(spotlight).toHaveCount(1)
    await expect(borderTrail).toHaveCount(1)
    await expect(borderTrail.locator('[data-slot="border-trail-beam"]')).toHaveCount(1)
    await expect(motionCursor).toHaveCount(1)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'rotate')
    await expect(textShimmer).toHaveAttribute('data-shimmer-active', '')
    await expect(textShimmerWave.locator('[data-slot="text-shimmer-wave-char"]')).toHaveCount(4)
    await expect(slidingNumber.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(3)
    await expect(slidingNumber).toHaveText('128')
    await expect(layoutSection.locator('[data-slot="infinite-slider"] [aria-hidden="true"]')).toHaveCount(1)

    // Spotlight pointer tracking activates on move inside host and clears on leave.
    await spotlightHost.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const spotBox = await requireBox(spotlightHost)
    await expect(spotlight).not.toHaveAttribute('data-active', /.*/)
    await page.mouse.move(spotBox.x + spotBox.width * 0.4, spotBox.y + spotBox.height * 0.5)
    await expect(spotlight).toHaveAttribute('data-active', '')
    await page.mouse.move(0, 0)
    await expect(spotlight).not.toHaveAttribute('data-active', /.*/)

    // Cursor shows custom badge and hides host cursor on enter, reports pointer movement, and restores cursor on leave.
    await cursorHost.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const curBox = await requireBox(cursorHost)
    await expect(motionCursor.getByText('Ptr', { exact: true })).toHaveCount(0)
    await page.mouse.move(curBox.x + curBox.width * 0.3, curBox.y + curBox.height * 0.5)
    await page.mouse.move(curBox.x + curBox.width * 0.65, curBox.y + curBox.height * 0.5, { steps: 3 })
    await expect(motionCursor.getByText('Ptr', { exact: true })).toBeVisible()
    await expect(cursorHost).toHaveCSS('cursor', 'none')
    await expect.poll(async () => {
      const text = (await telemetry.textContent()) ?? ''
      const m = /cursor:(\d+)/.exec(text)
      return m ? Number(m[1]) : 0
    }).toBeGreaterThan(0)
    await page.mouse.move(0, 0)
    await expect(motionCursor.getByText('Ptr', { exact: true })).toHaveCount(0)
    await expect(cursorHost).not.toHaveCSS('cursor', 'none')

    // Magnetic shifts transform toward pointer and returns to origin on leave.
    const magneticEl = magneticHost.locator('[data-slot="magnetic"]')
    await magneticEl.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const magBox = await requireBox(magneticEl)
    await page.mouse.move(magBox.x + magBox.width / 2, magBox.y + magBox.height / 2)
    await page.mouse.move(magBox.x + magBox.width / 2 + 24, magBox.y + magBox.height / 2 + 10, { steps: 3 })
    await expect.poll(async () => {
      return magneticEl.evaluate((el) => {
        const tf = getComputedStyle(el).transform
        if (!tf || tf === 'none') return 0
        const m = new DOMMatrix(tf)
        return Math.hypot(m.m41, m.m42)
      })
    }).toBeGreaterThan(1)
    await page.mouse.move(0, 0)
    await expect.poll(async () => {
      return magneticEl.evaluate((el) => {
        const tf = getComputedStyle(el).transform
        if (!tf || tf === 'none') return 0
        const m = new DOMMatrix(tf)
        return Math.hypot(m.m41, m.m42)
      })
    }).toBeLessThan(1)

    // Tilt applies 3D perspective transform on pointer move and relaxes on leave.
    const tiltEl = tiltHost.locator('[data-slot="tilt"]')
    await tiltEl.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const tiltBox = await requireBox(tiltEl)
    await page.mouse.move(tiltBox.x + tiltBox.width * 0.88, tiltBox.y + tiltBox.height * 0.12)
    await expect.poll(async () => {
      return tiltEl.evaluate((el) => getComputedStyle(el).transform)
    }).toContain('matrix3d')
    await page.mouse.move(0, 0)

    // Pace (0.5x / 2x / 1x) and bounce effect toggle live in `useMotionBridge`.
    // Return by keyboard from the tilt demo while the pointer effects are still settling.
    await shellSection.getByRole('button', { name: '0.5x', exact: true }).press('Enter')
    await expect(bridgeTelemetry).toContainText('pace:0.5 plays:true richPlays:true dur1:0.50')
    await shellSection.getByRole('button', { name: '2x', exact: true }).press('Enter')
    await expect(bridgeTelemetry).toContainText('pace:2 plays:true richPlays:true dur1:2.00')
    await shellSection.getByRole('button', { name: '1x', exact: true }).press('Enter')
    await expect(bridgeTelemetry).toContainText('pace:1 plays:true richPlays:true dur1:1.00')

    await bounceEffect.root.click()
    await expect(bounceEffect.input).not.toBeChecked()
    await expect(bridgeTelemetry).toContainText('rich:true blur:true stagger:true bounce:false pace:1 plays:true')
    await bounceEffect.root.click()
    await expect(bounceEffect.input).toBeChecked()
    await expect(bridgeTelemetry).toContainText('bounce:true')

    // Switching to Calm disables rich-only overlays immediately while keeping non-rich motion active.
    await calmBtn.click()
    await expect(calmBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(bridgeTelemetry).toContainText(
      'preset:calm enabled:true rich:false blur:false stagger:false bounce:false pace:1 plays:true richPlays:false',
    )
    await expect(spotlight).toHaveCount(0)
    await expect(borderTrail).toHaveCount(0)
    await expect(motionCursor).toHaveCount(0)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'static')
    await expect(textShimmer).not.toHaveAttribute('data-shimmer-active', /.*/)
    await expect(textShimmerWave.locator('[data-slot="text-shimmer-wave-char"]')).toHaveCount(0)
    await expect(slidingNumber.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(3)
    await expectNoHorizontalOverflow(stage)

    // Switching to Minimal keeps rich-only overlays off and collapses non-essential motion to static DOM.
    await minimalBtn.click()
    await expect(minimalBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(bridgeTelemetry).toContainText(
      'preset:quiet enabled:true rich:false blur:false stagger:false bounce:false pace:1 plays:false richPlays:false dur1:0.00',
    )
    await expect(spotlight).toHaveCount(0)
    await expect(borderTrail).toHaveCount(0)
    await expect(motionCursor).toHaveCount(0)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'static')
    await expect(textShimmer).not.toHaveAttribute('data-shimmer-active', /.*/)
    await expect(slidingNumber.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(0)
    await expect(slidingNumber).toHaveText('128')
    await expectNoHorizontalOverflow(stage)

    // Return to Rich mode for dynamic & pointer tests.
    await richBtn.click()
    await expect(richBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(bridgeTelemetry).toContainText('preset:premium enabled:true rich:true')
    await expect(spotlight).toHaveCount(1)
    await expect(borderTrail).toHaveCount(1)
    await expect(motionCursor).toHaveCount(1)
    await expect(glowEffect).toHaveAttribute('data-glow-mode', 'rotate')
    await expect(textShimmer).toHaveAttribute('data-shimmer-active', '')
  })

  await test.step('Dynamic updates exercise numbers, text effects, loop, TransitionPanel, AnimatedBackground, AnimatedGroup, InView, InfiniteSlider, ScrollProgress and ProgressiveBlur', async () => {
    // AnimatedNumber & SlidingNumber increments.
    await numbersTextSection.getByRole('button', { name: 'Add 13 to animated', exact: true }).click()
    await expect(animatedNumber).toHaveText('55', { timeout: 3000 })
    const addToSliding = numbersTextSection.getByRole('button', { name: 'Add 13 to sliding', exact: true })
    await addToSliding.click()
    await expect(slidingNumber).toHaveText('141')
    await expect(slidingNumber.locator('[data-slot="sliding-digit-roller"]')).toHaveCount(3)

    // Interrupt the first roll before it settles. A matching textContent alone can hide a wrong painted digit.
    await addToSliding.evaluate(async (button: HTMLButtonElement) => {
      button.click()
      await new Promise(requestAnimationFrame)
      button.click()
    })
    await expect(slidingNumber).toHaveText('167')
    const paintedDigits = () => slidingNumber.locator('[data-slot="sliding-digit-roller"]').evaluateAll((rollers) =>
      rollers.map((roller) => {
        const clip = roller.parentElement?.getBoundingClientRect()
        const rect = roller.getBoundingClientRect()
        return clip && rect.height > 0 && Math.abs(clip.top - rect.top) < 0.5 ? roller.textContent : ''
      }).join(''),
    )
    await expect.poll(paintedDigits).toBe('167')
    await expect(slidingNumber.locator('[data-digit]')).toHaveCount(2)

    // A hidden window draws no frame: a roll ends there without its finish event, and the count changes again while its
    // group is shut. `finish()` and the second click share one task, so no frame can deliver the event between them.
    await addToSliding.evaluate(async (button: HTMLButtonElement) => {
      const group = button.parentElement!
      button.click()
      await new Promise(requestAnimationFrame)
      for (const roll of group.getAnimations({ subtree: true })) roll.finish()
      group.style.display = 'none'
      button.click()
      await new Promise(requestAnimationFrame)
      group.style.display = ''
    })
    await expect(slidingNumber).toHaveText('193')
    await expect.poll(paintedDigits).toBe('193')

    // TextMorph, TextScramble, TextEffect, TextRoll, TextLoop.
    await numbersTextSection.getByRole('button', { name: 'Toggle text morph', exact: true }).click()
    await expect(textMorph).toHaveAttribute('aria-label', 'Published')
    await expect(textMorph).toHaveText('Published')

    const scrambleDoneBefore = await telemetry.evaluate((el) => {
      const m = /scrambleDone:(\d+)/.exec(el.textContent ?? '')
      return m ? Number(m[1]) : 0
    })
    await numbersTextSection.getByRole('button', { name: 'Toggle text scramble', exact: true }).click()
    await expect(textScramble).toHaveText('Verified', { timeout: 3000 })
    await expect.poll(async () => {
      const text = (await telemetry.textContent()) ?? ''
      const m = /scrambleDone:(\d+)/.exec(text)
      return m ? Number(m[1]) : 0
    }, { timeout: 3000 }).toBeGreaterThan(scrambleDoneBefore)

    await numbersTextSection.getByRole('button', { name: 'Toggle text effect', exact: true }).click()
    await expect(textEffect).toHaveCount(1)
    await expect(textEffect.locator('.sr-only')).toHaveText('Motion ready')
    const triggerToggle = numbersTextSection.getByRole('button', { name: 'Toggle effect trigger', exact: true })
    await triggerToggle.click()
    await expect(textEffect).toHaveCount(0)
    await triggerToggle.click()
    await expect(textEffect).toHaveCount(1)
    await expect(textEffect.locator('.sr-only')).toHaveText('Motion ready')

    await numbersTextSection.getByRole('button', { name: 'Toggle text roll', exact: true }).click()
    await expect(textRoll.locator('.sr-only')).toHaveText('Flip')
    await expect(textRoll.locator('[data-slot="text-roll-cell"]')).toHaveCount(4)

    await expect.poll(async () => {
      const text = (await telemetry.textContent()) ?? ''
      const m = /loop:(\d+)/.exec(text)
      return m ? Number(m[1]) : 0
    }, { timeout: 3000 }).toBeGreaterThanOrEqual(1)

    // AnimatedBackground tab switch.
    const bgHost = layoutSection.getByTestId('animated-background-host')
    const tabOne = bgHost.getByRole('button', { name: 'One', exact: true })
    const tabTwo = bgHost.getByRole('button', { name: 'Two', exact: true })
    await tabTwo.click()
    await expect(tabTwo).toHaveAttribute('data-checked', 'true')
    await expect(tabOne).toHaveAttribute('data-checked', 'false')
    await expect(telemetry).toContainText('bg:two')

    // TransitionPanel switching.
    const panelHost = layoutSection.getByTestId('transition-panel-host')
    await panelHost.getByRole('button', { name: 'Panel 2', exact: true }).click()
    await expect(panelHost.locator('[data-slot="transition-panel"]')).toContainText('Panel B')
    await expect(panelHost.locator('[data-slot="transition-panel"]')).not.toContainText('Panel A')
    await expect(telemetry).toContainText('panel:1')

    // AnimatedGroup dynamic child addition.
    const groupHost = layoutSection.getByTestId('animated-group-host')
    await expect(groupHost.locator('[data-slot="animated-group"]')).not.toContainText('G3')
    await groupHost.getByRole('button', { name: 'Toggle group items', exact: true }).click()
    await expect(groupHost.locator('[data-slot="animated-group"]')).toContainText('G3')
    await expect(telemetry).toContainText('group:3')

    // InView reveals cleanly when scrolled into viewport.
    const inViewEl = layoutSection.locator('[data-slot="in-view"]')
    await inViewEl.scrollIntoViewIfNeeded()
    await expect(inViewEl).toBeVisible()
    await expect.poll(async () => inViewEl.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.95)

    // InfiniteSlider renders duplicated marquee track in Rich mode and animates horizontal offset.
    const slider = layoutSection.locator('[data-slot="infinite-slider"]')
    await slider.scrollIntoViewIfNeeded()
    await expect(slider).toContainText('Item 1')
    await expect(slider.locator('[aria-hidden="true"]')).toHaveCount(1)

    // ScrollProgress advances scaleX as its scrollable container scrolls from top to bottom.
    const scrollBox = layoutSection.getByTestId('scroll-progress-box')
    const progressBar = scrollBox.locator('[data-slot="scroll-progress"]')
    await scrollBox.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const initialScaleX = await progressBar.evaluate((el) => {
      const tf = getComputedStyle(el).transform
      return !tf || tf === 'none' ? 1 : new DOMMatrix(tf).a
    })
    expect(initialScaleX).toBeLessThan(0.15)
    await scrollBox.evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    await expect.poll(async () => {
      return progressBar.evaluate((el) => {
        const tf = getComputedStyle(el).transform
        return !tf || tf === 'none' ? 0 : new DOMMatrix(tf).a
      })
    }, { timeout: 3000 }).toBeGreaterThan(0.75)

    // ProgressiveBlur preserves its 6 layered blur elements.
    await expect(blurHost.locator('[data-slot="progressive-blur-layer"]')).toHaveCount(6)
  })

  await test.step('Interactive containers work cleanly with pointer and keyboard', async () => {
    // MotionAccordion: click expand, switch item, keyboard Enter/Space toggle.
    const accHost = containersSection.getByTestId('accordion-host')
    const accA = accHost.getByRole('button', { name: 'Acc A', exact: true })
    const accB = accHost.getByRole('button', { name: 'Acc B', exact: true })
    await expect(accA).toHaveAttribute('aria-expanded', 'false')
    await expect(accHost.getByText('Body A', { exact: true })).toHaveCount(0)

    await accA.click()
    await expect(accA).toHaveAttribute('aria-expanded', 'true')
    await expect(accHost.getByText('Body A', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('acc:a')

    await accB.click()
    await expect(accB).toHaveAttribute('aria-expanded', 'true')
    await expect(accA).toHaveAttribute('aria-expanded', 'false')
    await expect(accHost.getByText('Body B', { exact: true })).toBeVisible()
    await expect(accHost.getByText('Body A', { exact: true })).toHaveCount(0)

    await accB.focus()
    await page.keyboard.press('Enter')
    await expect(accB).toHaveAttribute('aria-expanded', 'false')
    await expect(accHost.getByText('Body B', { exact: true })).toHaveCount(0)
    await page.keyboard.press('Space')
    await expect(accB).toHaveAttribute('aria-expanded', 'true')
    await expect(accHost.getByText('Body B', { exact: true })).toBeVisible()

    // MotionDisclosure: click & keyboard toggle + aria-expanded & aria-controls.
    const discHost = containersSection.getByTestId('disclosure-host')
    const discBtn = discHost.getByRole('button', { name: 'Show details', exact: true })
    await expect(discBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(discHost.getByText('Hidden details', { exact: true })).toHaveCount(0)

    await discBtn.click()
    await expect(discBtn).toHaveAttribute('aria-expanded', 'true')
    const controlsId = await discBtn.getAttribute('aria-controls')
    expect(controlsId).toBeTruthy()
    await expect(discHost.locator('[data-slot="motion-disclosure-content"]')).toHaveAttribute('id', controlsId!)
    await expect(discHost.getByText('Hidden details', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('disc:true')

    await discBtn.focus()
    await page.keyboard.press('Enter')
    await expect(discBtn).toHaveAttribute('aria-expanded', 'false')
    await expect(discHost.getByText('Hidden details', { exact: true })).toHaveCount(0)
    await page.keyboard.press('Space')
    await expect(discBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(discHost.getByText('Hidden details', { exact: true })).toBeVisible()

    // ImageComparison: inline SVG data URIs, keyboard ArrowRight/ArrowLeft/Shift/Home/End + pointer drag.
    const compHost = containersSection.getByTestId('image-comparison-host')
    const compRoot = compHost.locator('[data-slot="image-comparison"]')
    const compImgs = compHost.locator('[data-slot="image-comparison-img"]')
    const compSlider = compHost.getByRole('slider', { name: 'Compare', exact: true })

    await expect(compImgs).toHaveCount(2)
    for (let i = 0; i < 2; i += 1) {
      await expect(compImgs.nth(i)).toHaveAttribute('src', /^data:image\/svg\+xml/)
      const loaded = await compImgs.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)
      expect(loaded).toBe(true)
    }

    await expect(compSlider).toHaveAttribute('aria-valuenow', '50')
    await compSlider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '55')
    await page.keyboard.press('Shift+ArrowRight')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '65')
    await page.keyboard.press('ArrowLeft')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '60')
    await page.keyboard.press('Home')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('End')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '100')

    await compRoot.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const compBox = await requireBox(compRoot)
    const midY = compBox.y + compBox.height / 2
    await page.mouse.move(compBox.x + compBox.width * 0.25, midY)
    await page.mouse.down()
    await page.mouse.move(compBox.x + compBox.width * 0.72, midY, { steps: 6 })
    await page.mouse.up()
    const draggedPct = Number(await compSlider.getAttribute('aria-valuenow'))
    expect(draggedPct).toBeGreaterThanOrEqual(62)
    expect(draggedPct).toBeLessThanOrEqual(82)

    // MotionCarousel: Next/Prev buttons and indicator dots update active slide.
    const carouselHost = containersSection.getByTestId('carousel-host')
    const prevBtn = carouselHost.getByRole('button', { name: 'Previous slide', exact: true })
    const nextBtn = carouselHost.getByRole('button', { name: 'Next slide', exact: true })
    const dot1 = carouselHost.getByRole('button', { name: 'Go to slide 1', exact: true })
    const dot2 = carouselHost.getByRole('button', { name: 'Go to slide 2', exact: true })
    const dot3 = carouselHost.getByRole('button', { name: 'Go to slide 3', exact: true })

    await expect(prevBtn).toBeDisabled()
    await expect(nextBtn).toBeEnabled()
    await expect(dot1).toHaveAttribute('aria-current', 'true')
    await nextBtn.click()
    await expect(dot2).toHaveAttribute('aria-current', 'true')
    await expect(prevBtn).toBeEnabled()
    await expect(telemetry).toContainText('carousel:1')

    await dot3.click()
    await expect(dot3).toHaveAttribute('aria-current', 'true')
    await expect(nextBtn).toBeDisabled()
    await expect(telemetry).toContainText('carousel:2')

    await prevBtn.click()
    await expect(dot2).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('carousel:1')

    // MotionDock: hover magnification, tooltip label, keyboard focus and click.
    const dockHost = containersSection.getByTestId('dock-host')
    const searchDockBtn = dockHost.getByRole('button', { name: 'Search', exact: true })
    const inboxDockBtn = dockHost.getByRole('button', { name: 'Inbox', exact: true })
    await dockHost.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const searchDockBox = await requireBox(searchDockBtn)
    await page.mouse.move(searchDockBox.x + searchDockBox.width / 2, searchDockBox.y + searchDockBox.height / 2)
    await expect.poll(async () => (await requireBox(searchDockBtn)).width).toBeGreaterThan(48)
    await expect(dockHost.getByRole('tooltip', { name: 'Search', exact: true })).toBeVisible()

    await page.mouse.move(0, 0)
    await expect(dockHost.getByRole('tooltip', { name: 'Search', exact: true })).toHaveCount(0)
    await expect.poll(async () => (await requireBox(searchDockBtn)).width).toBeLessThanOrEqual(42)

    await inboxDockBtn.focus()
    await expect(dockHost.getByRole('tooltip', { name: 'Inbox', exact: true })).toBeVisible()
    await inboxDockBtn.click()
    await expect(telemetry).toContainText('dock:inbox')
    await stage.getByRole('heading', { level: 1 }).click()

    // ToolbarDynamic: expand/collapse via buttons and outside click.
    const dynHost = containersSection.getByTestId('toolbar-dynamic-host')
    const dynRoot = dynHost.locator('[data-slot="toolbar-dynamic"]')
    await expect(dynHost.getByRole('button', { name: 'Compact', exact: true })).toBeVisible()
    const collapsedW = (await requireBox(dynRoot)).width

    await dynHost.getByRole('button', { name: 'Compact', exact: true }).click()
    await expect(dynHost.getByText('Expanded', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('dyn:true')
    await expect.poll(async () => (await requireBox(dynRoot)).width).toBeGreaterThan(collapsedW + 40)

    await dynHost.getByRole('button', { name: 'Collapse', exact: true }).click()
    await expect(dynHost.getByRole('button', { name: 'Compact', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('dyn:false')

    await dynHost.getByRole('button', { name: 'Compact', exact: true }).click()
    await expect(dynHost.getByText('Expanded', { exact: true })).toBeVisible()
    await stage.getByRole('heading', { level: 1 }).click()
    await expect(dynHost.getByRole('button', { name: 'Compact', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('dyn:false')

    // ToolbarExpandable: open, switch item panels, toggle close, and close on outside click.
    const expHost = containersSection.getByTestId('toolbar-expandable-host')
    const noteBtn = expHost.getByRole('button', { name: 'Note', exact: true })
    const filterBtn = expHost.getByRole('button', { name: 'Filter', exact: true })
    await expect(expHost.getByText('Note body', { exact: true })).toHaveCount(0)

    await noteBtn.click()
    await expect(noteBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(expHost.getByText('Note body', { exact: true })).toBeVisible()
    await expect(telemetry).toContainText('exp:note')

    await filterBtn.click()
    await expect(filterBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(noteBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(expHost.getByText('Filter body', { exact: true })).toBeVisible()
    await expect(expHost.getByText('Note body', { exact: true })).toHaveCount(0)
    await expect(telemetry).toContainText('exp:filter')

    await filterBtn.click()
    await expect(filterBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(expHost.getByText('Filter body', { exact: true })).toHaveCount(0)
    await expect(telemetry).toContainText('exp:none')

    await noteBtn.click()
    await expect(expHost.getByText('Note body', { exact: true })).toBeVisible()
    await stage.getByRole('heading', { level: 1 }).click()
    await expect(expHost.getByText('Note body', { exact: true })).toHaveCount(0)
    await expect(telemetry).toContainText('exp:none')
  })

  await test.step('MotionDialog, MorphingDialog and MorphingPopover open, close via Close button and Escape, and restore focus to trigger', async () => {
    const motionDlgTrigger = overlaysSection.getByTestId('motion-dialog-host').locator('[data-slot="motion-dialog-trigger"]')
    const motionDlg = page.locator('[data-slot="motion-dialog-content"]')
    const morphDlgTrigger = overlaysSection.getByTestId('morphing-dialog-host').locator('[data-slot="morphing-dialog-trigger"]')
    const morphDlg = page.locator('[data-slot="morphing-dialog-content"]')
    const popoverTrigger = overlaysSection.getByTestId('morphing-popover-host').locator('[data-slot="morphing-popover-trigger"]')
    const popoverContent = page.locator('[data-slot="morphing-popover-content"]')

    const exerciseAllOverlays = async () => {
      // 1. MotionDialog: Close button + Escape focus restoration.
      await motionDlgTrigger.click()
      await expect(motionDlg).toBeVisible()
      await expect(motionDlg.getByText('Native title', { exact: true })).toBeVisible()
      await expect(motionDlg.getByText('Native desc', { exact: true })).toBeVisible()
      await expect(motionDlg.getByText('Native dialog body content.', { exact: true })).toBeVisible()
      await motionDlg.getByRole('button', { name: 'Close dialog', exact: true }).click()
      await expect(motionDlg).toHaveCount(0)
      await expect(motionDlgTrigger).toBeFocused()

      await motionDlgTrigger.click()
      await expect(motionDlg).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(motionDlg).toHaveCount(0)
      await expect(motionDlgTrigger).toBeFocused()

      // 2. MorphingDialog: inline SVG image, title/subtitle/description, Close button + Escape focus restoration.
      await morphDlgTrigger.click()
      await expect(morphDlg).toBeVisible()
      await expect(morphDlg).toHaveAttribute('role', 'dialog')
      await expect(morphDlg.getByText('Morph title', { exact: true })).toBeVisible()
      await expect(morphDlg.getByText('Morph subtitle', { exact: true })).toBeVisible()
      await expect(morphDlg.getByText('Morph desc', { exact: true })).toBeVisible()
      const morphImg = morphDlg.locator('img')
      await expect(morphImg).toHaveAttribute('src', /^data:image\/svg\+xml/)
      const imgReady = await morphImg.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)
      expect(imgReady).toBe(true)
      await morphDlg.getByRole('button', { name: 'Close dialog', exact: true }).click()
      await expect(morphDlg).toHaveCount(0)
      await expect(morphDlgTrigger).toBeFocused()

      await morphDlgTrigger.click()
      await expect(morphDlg).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(morphDlg).toHaveCount(0)
      await expect(morphDlgTrigger).toBeFocused()

      // 3. MorphingPopover: Close button + Escape focus restoration.
      await popoverTrigger.click()
      await expect(popoverContent).toBeVisible()
      await expect(popoverContent).toHaveAttribute('role', 'dialog')
      await expect(popoverTrigger).toHaveAttribute('aria-expanded', 'true')
      await expect(popoverContent.getByText('Popover body', { exact: true })).toBeVisible()
      await popoverContent.getByRole('button', { name: 'Close popover', exact: true }).click()
      await expect(popoverContent).toHaveCount(0)
      await expect(popoverTrigger).toHaveAttribute('aria-expanded', 'false')
      await expect(popoverTrigger).toBeFocused()

      await popoverTrigger.click()
      await expect(popoverContent).toBeVisible()
      await popoverContent.getByRole('button', { name: 'Close popover', exact: true }).focus()
      await page.keyboard.press('Escape')
      await expect(popoverContent).toHaveCount(0)
      await expect(popoverTrigger).toHaveAttribute('aria-expanded', 'false')
      await expect(popoverTrigger).toBeFocused()
    }

    // Exercise overlays with motion active (Rich).
    await exerciseAllOverlays()

    // Exercise overlays with MotionProvider `animated={false}` (supersedes `test/motion-subpath.test.tsx`).
    await enableMotion.root.click()
    await expect(enableMotion.input).not.toBeChecked()
    await exerciseAllOverlays()

    // Re-enable Rich motion for responsive sweep.
    await enableMotion.root.click()
    await expect(enableMotion.input).toBeChecked()
  })

  await test.step('RTL verifies ImageComparison and MotionCarousel cleanly, and responsive sweep [720, 360, 240] passes light, dark and RTL audits', async () => {
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    // ImageComparison works cleanly in RTL via keyboard and pointer drag.
    const compHost = containersSection.getByTestId('image-comparison-host')
    const compRoot = compHost.locator('[data-slot="image-comparison"]')
    const compSlider = compHost.getByRole('slider', { name: 'Compare', exact: true })
    await compSlider.focus()
    await page.keyboard.press('Home')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('ArrowRight')
    await expect(compSlider).toHaveAttribute('aria-valuenow', '5')
    await compRoot.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const rtlCompBox = await requireBox(compRoot)
    await page.mouse.click(rtlCompBox.x + rtlCompBox.width * 0.6, rtlCompBox.y + rtlCompBox.height / 2)
    const rtlPct = Number(await compSlider.getAttribute('aria-valuenow'))
    expect(rtlPct).toBeGreaterThanOrEqual(50)
    expect(rtlPct).toBeLessThanOrEqual(70)

    // MotionCarousel in RTL brings the active slide cleanly inside the visible carousel frame.
    const carouselHost = containersSection.getByTestId('carousel-host')
    const carouselFrame = carouselHost.locator('[data-slot="motion-carousel"]')
    const dot1 = carouselHost.getByRole('button', { name: 'Go to slide 1', exact: true })
    const dot2 = carouselHost.getByRole('button', { name: 'Go to slide 2', exact: true })
    const nextBtn = carouselHost.getByRole('button', { name: 'Next slide', exact: true })
    // The 8px dot is pressed with the keys: in RTL WebKit puts the page's scroll bar on the left, and a point taken from
    // a box is then off by the bar's width (12px in the headless build), past the dot.
    await dot1.press('Enter')
    await expect(dot1).toHaveAttribute('aria-current', 'true')
    await nextBtn.click()
    await expect(dot2).toHaveAttribute('aria-current', 'true')
    await expect.poll(async () => {
      const frameBox = await requireBox(carouselFrame)
      const slide2Box = await requireBox(carouselHost.locator('[data-slot="motion-carousel-item"]').nth(1))
      return slide2Box.x >= frameBox.x - 2 && slide2Box.x + slide2Box.width <= frameBox.x + frameBox.width + 2
    }, { timeout: 2500 }).toBe(true)

    await setBenchState(page, { scheme: 'light', dir: 'ltr' })
    // Return to resting static mode so auditPage evaluates settled contrast and layout (no mid-crossfade TextLoop / marquee clip frames).
    await enableMotion.root.click()
    await expect(enableMotion.input).not.toBeChecked()
    await waitFrames(page, 2)

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('num:55')
        await expect(telemetry).toContainText('slide:193')
        await expect(telemetry).toContainText('bg:two')
        await expect(telemetry).toContainText('panel:1')
        await expect(telemetry).toContainText('dock:inbox')
      },
    })
  })

  expect(externalRequests, 'Unexpected external network fetches').toEqual([])
  assertNoErrors()
})

test('local and inherited animation obey the same movement, speed and reduced-motion choices', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'motion-primitives')
  const controls = stage.getByTestId('shell-controls-section')
  const telemetry = controls.getByTestId('motion-bridge-telemetry')
  const local = stage.locator('[data-slot="text-shimmer"][data-shimmer-active]')
  const inherited = stage.locator('[data-slot="border-trail"]')
  const expectLoop = async (active: boolean) => {
    await expect(local).toHaveCount(active ? 1 : 0)
    await expect(inherited).toHaveCount(active ? 1 : 0)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await switchControl(controls, 'Enable motion').root.click()
  await expectLoop(true)
  await switchControl(controls, 'Slow continuous motion').root.click()
  await expect(telemetry).toContainText('loop:2 tween:0.5 stiffness:100 damping:10')
  await controls.getByRole('button', { name: '0.5x', exact: true }).press('Enter')
  await expect(telemetry).toContainText('loop:1 tween:0.25 stiffness:400 damping:20')
  const loop = switchControl(controls, 'Continuous motion').input
  await loop.press('Space')
  await expect(loop).not.toBeChecked()
  await expectLoop(false)
  await controls.getByRole('button', { name: 'Calm', exact: true }).click()
  await expectLoop(false)
  await loop.press('Space')
  await expect(loop).toBeChecked()
  await expectLoop(true)
  await expect(stage.locator('[data-slot="motion-spotlight"]')).toHaveCount(0)
  await controls.getByRole('button', { name: 'Minimal', exact: true }).click()
  await expectLoop(false)
  await controls.getByRole('button', { name: 'Rich', exact: true }).click()
  await expectLoop(true)
  for (const reducedMotion of ['reduce', 'no-preference', 'reduce'] as const) {
    await page.emulateMedia({ reducedMotion })
    await expectLoop(reducedMotion === 'no-preference')
  }
  assertNoErrors()
})

test.describe('Motion Primitives on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const externalRequests = trackExternalRequests(page)
    const { stage, assertNoErrors } = await openBench(page, 'motion-primitives')

    const telemetry = stage.getByTestId('primitives-telemetry')
    const containersSection = stage.getByTestId('containers-section')
    const overlaysSection = stage.getByTestId('overlays-section')

    // Tap MotionAccordion
    const accHost = containersSection.getByTestId('accordion-host')
    const accA = accHost.getByRole('button', { name: 'Acc A', exact: true })
    await accA.tap()
    await expect(accA).toHaveAttribute('aria-expanded', 'true')
    await expect(accHost.getByText('Body A', { exact: true })).toBeVisible()
    await accA.tap()
    await expect(accA).toHaveAttribute('aria-expanded', 'false')

    // Tap MotionDisclosure
    const discHost = containersSection.getByTestId('disclosure-host')
    const discBtn = discHost.getByRole('button', { name: 'Show details', exact: true })
    await discBtn.tap()
    await expect(discBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(discHost.getByText('Hidden details', { exact: true })).toBeVisible()

    // Tap ToolbarExpandable
    const expHost = containersSection.getByTestId('toolbar-expandable-host')
    const noteBtn = expHost.getByRole('button', { name: 'Note', exact: true })
    const filterBtn = expHost.getByRole('button', { name: 'Filter', exact: true })
    await noteBtn.tap()
    await expect(expHost.getByText('Note body', { exact: true })).toBeVisible()
    await filterBtn.tap()
    await expect(expHost.getByText('Filter body', { exact: true })).toBeVisible()
    await filterBtn.tap()
    await expect(expHost.getByText('Filter body', { exact: true })).toHaveCount(0)

    // Tap MotionCarousel
    const carouselHost = containersSection.getByTestId('carousel-host')
    await carouselHost.getByRole('button', { name: 'Next slide', exact: true }).tap()
    await expect(carouselHost.getByRole('button', { name: 'Go to slide 2', exact: true })).toHaveAttribute('aria-current', 'true')
    await expect(telemetry).toContainText('carousel:1')
    await carouselHost.getByRole('button', { name: 'Go to slide 1', exact: true }).tap()
    await expect(carouselHost.getByRole('button', { name: 'Go to slide 1', exact: true })).toHaveAttribute('aria-current', 'true')

    // Tap MorphingDialog open & close
    const morphTrigger = overlaysSection.getByTestId('morphing-dialog-host').locator('[data-slot="morphing-dialog-trigger"]')
    const morphDlg = page.locator('[data-slot="morphing-dialog-content"]')
    await morphTrigger.tap()
    await expect(morphDlg).toBeVisible()
    await expect(morphDlg.getByText('Morph title', { exact: true })).toBeVisible()
    await expect(morphDlg.getByText('Morph desc', { exact: true })).toBeVisible()
    await expectNoHorizontalOverflow(morphDlg)
    await morphDlg.getByRole('button', { name: 'Close dialog', exact: true }).tap()
    await expect(morphDlg).toHaveCount(0)

    // Tap MorphingPopover open & close
    const popoverTrigger = overlaysSection.getByTestId('morphing-popover-host').locator('[data-slot="morphing-popover-trigger"]')
    const popoverContent = page.locator('[data-slot="morphing-popover-content"]')
    await popoverTrigger.tap()
    await expect(popoverContent).toBeVisible()
    await expect(popoverContent.getByText('Popover body', { exact: true })).toBeVisible()
    await expectNoHorizontalOverflow(popoverContent)
    await popoverContent.getByRole('button', { name: 'Close popover', exact: true }).tap()
    await expect(popoverContent).toHaveCount(0)

    // Move focus off controls before mobile touch-target and audit sweeps.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    // Light LTR mobile checks
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    // Dark LTR mobile checks
    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    // Light RTL mobile checks
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    // Dark RTL mobile checks
    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    expect(externalRequests, 'Unexpected external network fetches').toEqual([])
    assertNoErrors()
  })
})
