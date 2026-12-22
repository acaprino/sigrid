// Per-component Playwright E2E suite for `Progress`, `ProgressRing`, `ProgressSegments`, `Skeleton` and `Loading`
// (supersedes `test/progress-ring.test.tsx` in a real browser and verifies linear bars, segmented steps,
// geometry-preserving skeletons, delayed/non-blocking `Loading`, responsive sweeps, RTL, dark mode and touch mobile).
import { expect, test, type Locator } from 'playwright/test'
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

async function readDashArray(range: Locator): Promise<[number, number]> {
  const raw = await range.getAttribute('stroke-dasharray')
  expect(raw).not.toBeNull()
  const parts = (raw ?? '').trim().split(/\s+/).map(Number)
  expect(parts).toHaveLength(2)
  return [parts[0] ?? Number.NaN, parts[1] ?? Number.NaN]
}

test('indeterminate ring shows a static clock instead of an empty zero value', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  const { stage, assertNoErrors } = await openBench(page, 'progress', { width: 342 })
  const rings = stage.getByTestId('ring-section')
  await rings.getByRole('button', { name: 'Indeterminate' }).click()
  const clock = rings.locator('[data-icon="clock"] svg')
  await expect(clock).toBeVisible()
  await expect(clock).toHaveCSS('animation-name', 'none')
  await expect(rings.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'In progress')
  await rings.getByRole('button', { name: 'Zero 0%' }).click()
  await expect(clock).toHaveCount(0)
  assertNoErrors()
})

test('ProgressRing, Progress, ProgressSegments, Skeleton and Loading behavior, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'progress')
  const telemetry = stage.getByTestId('progress-telemetry')
  const ringSection = stage.getByTestId('ring-section')
  const linearSection = stage.getByTestId('linear-section')
  const segmentsSection = stage.getByTestId('segments-section')
  const skeletonSection = stage.getByTestId('skeleton-section')

  await test.step('ProgressRing renders exact lg single-ring geometry, round-cap math, caption, ARIA and all preset states', async () => {
    const ringRoot = ringSection.locator('[data-slot="progress-ring"]')
    const svg = ringRoot.locator('svg:not([data-glyph])')
    const track = ringRoot.locator('[data-slot="progress-ring-track"]')
    const range = ringRoot.locator('[data-slot="progress-ring-range"]')

    // Initial lg state: 192x192 single ring (track + range only), exact dash/offset/cap math, caption and progressbar ARIA.
    await expect(ringRoot).toHaveAttribute('data-size', 'lg')
    await expect(ringRoot).toHaveAttribute('data-state', 'active')
    await expect(svg).toHaveAttribute('viewBox', '0 0 192 192')
    await expect(svg.locator('circle')).toHaveCount(2)
    await expect(track).toHaveAttribute('class', /stroke-ink\/10/)
    await expect(range).toHaveAttribute('stroke-dashoffset', '-7')
    await expect(range).toHaveAttribute('stroke-linecap', 'round')

    const [lgDash, lgGap] = await readDashArray(range)
    const lgCircumference = 2 * Math.PI * 87
    expect(lgGap).toBeCloseTo(lgCircumference, 3)
    expect(lgDash).toBeCloseTo((18.4 / 30) * lgCircumference - 14, 3)

    const lgSvgBox = await requireBox(svg)
    expect(Math.round(lgSvgBox.width)).toBe(192)
    expect(Math.round(lgSvgBox.height)).toBe(192)

    await expect(ringRoot.locator('[data-slot="progress-ring-value"]')).toHaveText('18.4')
    await expect(ringRoot.locator('[data-slot="progress-ring-caption"]')).toHaveText('km of 30 this week')
    await expect(ringRoot.locator('[data-slot="progress-ring-tip"]')).toHaveCount(1)

    const weeklyBar = ringSection.getByRole('progressbar', { name: 'Distance this week' })
    await expect(weeklyBar).toHaveAttribute('aria-valuemin', '0')
    await expect(weeklyBar).toHaveAttribute('aria-valuemax', '30')
    await expect(weeklyBar).toHaveAttribute('aria-valuenow', '18.4')
    await expect(weeklyBar).toHaveAttribute('aria-valuetext', '61%')

    // Zero clamps to an empty butt-capped arc with dash 0 and no tip marker.
    await ringSection.getByRole('button', { name: 'Zero 0%', exact: true }).click()
    await expect(ringRoot).toHaveAttribute('data-size', 'md')
    await expect(svg).toHaveAttribute('viewBox', '0 0 64 64')
    await expect(svg.locator('circle')).toHaveCount(2)
    await expect(track).toHaveAttribute('class', /stroke-ink\/10/)
    await expect(range).toHaveAttribute('stroke-dashoffset', '-2.5')
    await expect(range).toHaveAttribute('stroke-linecap', 'butt')
    const [zeroDash, mdGap] = await readDashArray(range)
    const mdCircumference = 2 * Math.PI * 28.5
    expect(zeroDash).toBe(0)
    expect(mdGap).toBeCloseTo(mdCircumference, 3)
    await expect(ringRoot.locator('[data-slot="progress-ring-tip"]')).toHaveCount(0)
    const uploadBar = ringSection.getByRole('progressbar', { name: 'Upload' })
    await expect(uploadBar).toHaveAttribute('aria-valuenow', '0')
    await expect(uploadBar).toHaveAttribute('aria-valuetext', '0%')

    // Tiny positive fraction (0.5 / 100) switches to round cap and clamps to a 0.01 bead.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'calm' })
    await expect(ringRoot.locator('[data-slot="sliding-digits"]')).toHaveText('0%')
    await ringSection.getByRole('button', { name: 'Tiny 0.5%', exact: true }).click()
    await expect(ringRoot.locator('[data-slot="progress-ring-value"]')).toHaveText('1%')
    await expect(ringRoot.locator('[data-digit]')).toHaveAttribute('data-digit', '0')
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(range).toHaveAttribute('stroke-linecap', 'round')
    const [tinyDash] = await readDashArray(range)
    expect(tinyDash).toBeCloseTo(0.01, 4)
    await expect(uploadBar).toHaveAttribute('aria-valuenow', '0.5')
    await expect(uploadBar).toHaveAttribute('aria-valuemax', '100')
    await expect(ringRoot.locator('[data-slot="progress-ring-tip"]')).toHaveCount(1)

    // Complete (value=100, size="sm") closes full circumference and uses the success track tint.
    await ringSection.getByRole('button', { name: 'Done 100%', exact: true }).click()
    await expect(ringRoot).toHaveAttribute('data-size', 'sm')
    await expect(ringRoot).toHaveAttribute('data-state', 'complete')
    await expect(svg).toHaveAttribute('viewBox', '0 0 40 40')
    await expect(svg.locator('circle')).toHaveCount(2)
    await expect(range).toHaveAttribute('stroke-dashoffset', '-1.5')
    await expect(range).toHaveAttribute('stroke-linecap', 'round')
    const [completeDash, smGap] = await readDashArray(range)
    const smCircumference = 2 * Math.PI * 17.5
    expect(completeDash).toBeCloseTo(smCircumference, 3)
    expect(smGap).toBeCloseTo(smCircumference, 3)
    await expect(track).toHaveAttribute('class', /stroke-success\/15/)
    await expect(range).toHaveAttribute('class', /stroke-success/)
    await expect(uploadBar).toHaveAttribute('aria-valuenow', '100')
    await expect(uploadBar).toHaveAttribute('aria-valuetext', 'Complete')
    await expect(ringRoot.locator('[data-slot="progress-text"]')).toHaveText('Complete')
    const smSvgBox = await requireBox(svg)
    expect(Math.round(smSvgBox.width)).toBe(40)
    expect(Math.round(smSvgBox.height)).toBe(40)
    const completeStrokeColor = await range.evaluate((el) => getComputedStyle(el).stroke)

    // Error state keeps current progress value, switches to destructive track/stroke tints and shows "Failed".
    await ringSection.getByRole('button', { name: 'Error 40%', exact: true }).click()
    await expect(ringRoot).toHaveAttribute('data-state', 'error')
    await expect(track).toHaveAttribute('class', /stroke-destructive\/15/)
    await expect(range).toHaveAttribute('class', /stroke-destructive/)
    await expect(uploadBar).toHaveAttribute('aria-valuenow', '40')
    await expect(uploadBar).toHaveAttribute('aria-valuetext', 'Failed')
    await expect(ringRoot.locator('[data-slot="progress-text"]')).toHaveText('Failed')
    const errorStrokeColor = await range.evaluate((el) => getComputedStyle(el).stroke)
    expect(errorStrokeColor).not.toBe(completeStrokeColor)

    // Indeterminate (value={null}) removes aria-valuenow, uses neutral ink/10 track, empty butt range and "In progress".
    await ringSection.getByRole('button', { name: 'Indeterminate', exact: true }).click()
    await expect(ringRoot).toHaveAttribute('data-state', 'indeterminate')
    await expect(track).toHaveAttribute('class', /stroke-ink\/10/)
    await expect(range).toHaveAttribute('stroke-linecap', 'butt')
    const [indetDash] = await readDashArray(range)
    expect(indetDash).toBe(0)
    await expect(uploadBar).not.toHaveAttribute('aria-valuenow', /.+/)
    await expect(uploadBar).toHaveAttribute('aria-valuetext', 'In progress')
    await expect(ringRoot.locator('[data-slot="progress-text"]')).toHaveText('In progress')

    // Restore large hero ring for downstream layout and responsive sweep checks.
    await ringSection.getByRole('button', { name: 'Weekly 18.4/30', exact: true }).click()
    await expect(ringRoot).toHaveAttribute('data-size', 'lg')
    await expect(telemetry).toContainText('ring:weekly-lg')
  })

  await test.step('linear Progress updates determinate percentage live and renders non-looping indeterminate bar', async () => {
    const syncBar = linearSection.getByRole('progressbar', { name: 'File sync' })
    const syncRoot = syncBar.locator('..')
    const syncRange = syncBar.locator('[data-slot="progress-range"]')
    const syncText = syncRoot.locator('[data-slot="progress-text"]')

    await expect(syncBar).toHaveAttribute('aria-valuemin', '0')
    await expect(syncBar).toHaveAttribute('aria-valuemax', '100')
    await expect(syncBar).toHaveAttribute('aria-valuenow', '35')
    await expect(syncBar).toHaveAttribute('aria-valuetext', '35%')
    await expect(syncRoot).toHaveAttribute('data-state', 'active')
    await expect(syncText).toHaveText('35%')

    const trackBox = await requireBox(syncBar)
    const rangeAt35 = await requireBox(syncRange)
    const fillAt35 = rangeAt35.x + rangeAt35.width - trackBox.x
    expect(fillAt35 / trackBox.width).toBeCloseTo(0.35, 1)

    // Advance live: 35 -> 60 -> 85 -> 100 (Complete).
    const advanceBtn = linearSection.getByRole('button', { name: 'Advance +25%', exact: true })
    await advanceBtn.click()
    await expect(syncBar).toHaveAttribute('aria-valuenow', '60')
    await expect(syncText).toHaveText('60%')
    const rangeAt60 = await requireBox(syncRange)
    expect(rangeAt60.x + rangeAt60.width).toBeGreaterThan(rangeAt35.x + rangeAt35.width)

    await advanceBtn.click()
    await expect(syncBar).toHaveAttribute('aria-valuenow', '85')
    await expect(syncText).toHaveText('85%')

    await advanceBtn.click()
    await expect(syncBar).toHaveAttribute('aria-valuenow', '100')
    await expect(syncBar).toHaveAttribute('aria-valuetext', 'Complete')
    await expect(syncRoot).toHaveAttribute('data-state', 'complete')
    await expect(syncText).toHaveText('Complete')
    await expect(syncRange).toHaveAttribute('class', /bg-success/)
    const rangeAt100 = await requireBox(syncRange)
    expect(Math.abs(rangeAt100.x - trackBox.x)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(rangeAt100.width - trackBox.width)).toBeLessThanOrEqual(1.5)

    // Error state displays destructive range and "Failed" label with error icon.
    await linearSection.getByRole('button', { name: 'Fail sync', exact: true }).click()
    await expect(syncRoot).toHaveAttribute('data-state', 'error')
    await expect(syncBar).toHaveAttribute('aria-valuetext', 'Failed')
    await expect(syncText).toHaveText('Failed')
    await expect(syncText.locator('svg')).toHaveCount(1)
    await expect(syncRange).toHaveAttribute('class', /bg-destructive/)

    // Reset to 0%, then advance twice to 50% for RTL and responsive sweep checks.
    await linearSection.getByRole('button', { name: 'Reset sync', exact: true }).click()
    await expect(syncBar).toHaveAttribute('aria-valuenow', '0')
    await expect(syncRoot).toHaveAttribute('data-state', 'active')
    await expect(syncText).toHaveText('0%')

    const digits = syncText.locator('[data-slot="sliding-digit"]')
    await setBenchState(page, { motion: 'premium', dir: 'rtl' })
    await expect(digits).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(digits).toHaveText(['0'])
    // Keep custom words and the ring's custom figure intact even with motion enabled.
    await expect(segmentsSection.locator('[data-slot="sliding-digits"]')).toHaveCount(0)
    await expect(ringSection.locator('[data-slot="sliding-digits"]')).toHaveCount(0)
    await advanceBtn.click()
    await expect(syncBar).toHaveAttribute('aria-valuetext', '25%')
    await expect(syncText.locator('[data-digit]')).toHaveAttribute('data-digit', '0')
    await advanceBtn.click()
    await expect(syncBar).toHaveAttribute('aria-valuenow', '50')
    await expect(syncBar).toHaveAttribute('aria-valuetext', '50%')
    await expect(syncText).toHaveText('50%')
    await expect(digits).toHaveText(['5', '0'])
    const unitsX = (await requireBox(digits.last())).x
    expect((await requireBox(digits.first())).x).toBeLessThan(unitsX)
    expect((await requireBox(syncText.getByText('%', { exact: true }))).x).toBeGreaterThan(unitsX)
    await setBenchState(page, { motion: 'off', dir: 'ltr' })
    await expect(digits).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // Indeterminate sm bar has no aria-valuenow, reads "In progress", is shorter than md and has no looping animation.
    const indetBar = linearSection.getByRole('progressbar', { name: 'Background indexing' })
    const indetRoot = indetBar.locator('..')
    const indetRange = indetBar.locator('[data-slot="progress-range"]')
    await expect(indetRoot).toHaveAttribute('data-state', 'indeterminate')
    await expect(indetBar).not.toHaveAttribute('aria-valuenow', /.+/)
    await expect(indetBar).toHaveAttribute('aria-valuetext', 'In progress')
    await expect(indetRoot.locator('[data-slot="progress-text"]')).toHaveText('In progress')
    const indetBox = await requireBox(indetBar)
    expect(indetBox.height).toBeLessThan(trackBox.height)
    const indetAnimation = await indetRange.evaluate((el) => getComputedStyle(el).animationName)
    expect(indetAnimation).toBe('none')
  })

  await test.step('ProgressSegments parts count past the 24 blocks drawn and fill the row whatever their scale', async () => {
    const bar = stage.getByRole('progressbar', { name: 'Chapters read' })
    const blocks = bar.locator('[data-slot="progress-segment"]')
    await expect(blocks).toHaveCount(24)
    await expect(bar.locator('..')).toHaveAttribute('data-state', 'active')
    expect(Number(await bar.getAttribute('aria-valuenow')) / Number(await bar.getAttribute('aria-valuemax'))).toBeCloseTo(0.8, 5)
    await expect(blocks.last()).not.toHaveAttribute('data-filled')
    const row = await requireBox(bar)
    const last = await requireBox(blocks.last())
    expect(last.x + last.width).toBeCloseTo(row.x + row.width, 0)
    expect(last.width / (await requireBox(blocks.first())).width).toBeCloseTo(7, 0)
  })

  await test.step('ProgressSegments steps through completed, error and reset states', async () => {
    const segBar = segmentsSection.getByRole('progressbar', { name: 'Onboarding steps' })
    const segRoot = segBar.locator('..')
    const segments = segBar.locator('[data-slot="progress-segment"]')
    const filledSegments = segBar.locator('[data-slot="progress-segment"][data-filled]')
    const segText = segRoot.locator('[data-slot="progress-text"]')
    const nextBtn = segmentsSection.getByRole('button', { name: 'Next step', exact: true })
    const prevBtn = segmentsSection.getByRole('button', { name: 'Previous step', exact: true })

    await expect(segments).toHaveCount(5)
    await expect(filledSegments).toHaveCount(2)
    await expect(segBar).toHaveAttribute('aria-valuemin', '0')
    await expect(segBar).toHaveAttribute('aria-valuemax', '5')
    await expect(segBar).toHaveAttribute('aria-valuenow', '2')
    await expect(segBar).toHaveAttribute('aria-valuetext', '2 of 5 steps')
    await expect(segRoot).toHaveAttribute('data-state', 'active')
    await expect(segText).toHaveText('2 of 5 steps')

    const filledBg = await segments.nth(0).evaluate((el) => getComputedStyle(el).backgroundColor)
    const emptyBg = await segments.nth(4).evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(filledBg).not.toBe(emptyBg)

    // Step forward from 2 -> 3 -> 4 -> 5 (Complete).
    await nextBtn.click()
    await expect(filledSegments).toHaveCount(3)
    await expect(segBar).toHaveAttribute('aria-valuenow', '3')
    await expect(segText).toHaveText('3 of 5 steps')

    await nextBtn.click()
    await nextBtn.click()
    await expect(filledSegments).toHaveCount(5)
    await expect(segBar).toHaveAttribute('aria-valuenow', '5')
    await expect(segBar).toHaveAttribute('aria-valuetext', 'Complete')
    await expect(segRoot).toHaveAttribute('data-state', 'complete')
    await expect(segText).toHaveText('Complete')
    await expect(segments.nth(4)).toHaveAttribute('class', /bg-success/)
    await expect(nextBtn).toBeDisabled()

    // Step back from 5 -> 4.
    await prevBtn.click()
    await expect(filledSegments).toHaveCount(4)
    await expect(segBar).toHaveAttribute('aria-valuenow', '4')
    await expect(segRoot).toHaveAttribute('data-state', 'active')
    await expect(segText).toHaveText('4 of 5 steps')

    // Error state tints filled blocks destructive and shows error icon + "Failed".
    await segmentsSection.getByRole('button', { name: 'Fail steps', exact: true }).click()
    await expect(segRoot).toHaveAttribute('data-state', 'error')
    await expect(segBar).toHaveAttribute('aria-valuetext', 'Failed')
    await expect(segText).toHaveText('Failed')
    await expect(segText.locator('svg')).toHaveCount(1)
    await expect(segments.nth(0)).toHaveAttribute('class', /bg-destructive/)

    // Reset to 0 disables Previous step, then step to 3 for responsive sweep persistence.
    await segmentsSection.getByRole('button', { name: 'Reset steps', exact: true }).click()
    await expect(filledSegments).toHaveCount(0)
    await expect(segBar).toHaveAttribute('aria-valuenow', '0')
    await expect(prevBtn).toBeDisabled()

    await nextBtn.click()
    await nextBtn.click()
    await nextBtn.click()
    await expect(filledSegments).toHaveCount(3)
    await expect(segBar).toHaveAttribute('aria-valuenow', '3')
  })

  await test.step('Skeleton and Loading preserve geometry, respect anti-flash delay, stay non-blocking and expose accessible status', async () => {
    const feedCard = skeletonSection.getByTestId('feed-card')
    const delayedCard = skeletonSection.getByTestId('delayed-card')

    // Immediate Loading shows still Skeleton shapes and exposes its accessible status right away.
    const feedLoadingEl = feedCard.locator('[data-slot="loading"]')
    const feedStatus = feedCard.getByRole('status')
    await expect(feedLoadingEl).toHaveAttribute('aria-busy', 'true')
    await expect(feedLoadingEl).toHaveAttribute('aria-hidden', 'true')
    await expect(feedLoadingEl).toHaveAttribute('data-shown', 'true')
    await expect(feedLoadingEl).toHaveCSS('visibility', 'visible')
    await expect(feedStatus).toHaveText('Loading activity feed')

    const roundSkel = feedCard.locator('[data-slot="skeleton"][data-shape="round"]')
    const lineWrappers = feedCard.locator('[data-slot="skeleton-line"]')
    const barSkels = feedCard.locator('[data-slot="skeleton"][data-shape="bar"]')
    await expect(roundSkel).toHaveAttribute('aria-hidden', 'true')
    await expect(lineWrappers).toHaveCount(2)
    await expect(barSkels).toHaveCount(2)

    const roundBox = await requireBox(roundSkel)
    expect(Math.round(roundBox.width)).toBe(36)
    expect(Math.round(roundBox.height)).toBe(36)
    const roundAnim = await roundSkel.evaluate((el) => getComputedStyle(el).animationName)
    expect(roundAnim).toBe('none')

    const barBox = await requireBox(barSkels.first())
    expect(Math.round(barBox.height)).toBe(12)
    const barAnim = await barSkels.first().evaluate((el) => getComputedStyle(el).animationName)
    expect(barAnim).toBe('none')

    // Replacing Loading + Skeleton with real content preserves card height and width without layout jump.
    const feedLoadingBox = await requireBox(feedCard)
    await skeletonSection.getByRole('button', { name: 'Toggle feed loading', exact: true }).click()
    await expect(feedCard.getByTestId('feed-loaded')).toBeVisible()
    await expect(feedLoadingEl).toHaveCount(0)
    await expect(feedStatus).toHaveCount(0)
    const feedLoadedBox = await requireBox(feedCard)
    expect(Math.abs(feedLoadedBox.height - feedLoadingBox.height)).toBeLessThanOrEqual(2)
    expect(Math.abs(feedLoadedBox.width - feedLoadingBox.width)).toBeLessThanOrEqual(1)

    // Delayed Loading (without `immediate`) reserves space invisibly under 300ms without flashing status, then appears.
    await skeletonSection.getByRole('button', { name: 'Toggle delayed load', exact: true }).click()
    const preShown = await delayedCard.evaluate((card) => {
      const loading = card.querySelector<HTMLElement>('[data-slot="loading"]')
      const status = card.querySelector<HTMLElement>('[role="status"]')
      if (!loading || !status) return null
      return {
        busy: loading.getAttribute('aria-busy'),
        hidden: loading.getAttribute('aria-hidden'),
        shown: loading.getAttribute('data-shown'),
        visibility: getComputedStyle(loading).visibility,
        height: loading.getBoundingClientRect().height,
        statusText: status.textContent ?? '',
      }
    })
    expect(preShown).not.toBeNull()
    expect(preShown!.busy).toBe('true')
    expect(preShown!.hidden).toBe('true')
    expect(preShown!.shown).toBeNull()
    expect(preShown!.visibility).toBe('hidden')
    expect(preShown!.height).toBeGreaterThan(20)
    expect(preShown!.statusText).toBe('')

    const delayedLoadingEl = delayedCard.locator('[data-slot="loading"]')
    const delayedStatus = delayedCard.getByRole('status')
    await expect(delayedLoadingEl).toHaveAttribute('data-shown', 'true', { timeout: 2000 })
    await expect(delayedLoadingEl).toHaveCSS('visibility', 'visible')
    await expect(delayedStatus).toHaveText('Loading telemetry summary')

    const shownHeight = (await requireBox(delayedLoadingEl)).height
    expect(Math.abs(shownHeight - preShown!.height)).toBeLessThanOrEqual(1)

    // Explicit-height Skeleton bar keeps 280x24 at desktop width with no animation.
    const wideSkel = delayedCard.locator('[data-slot="skeleton"][data-shape="bar"]').last()
    const wideBox = await requireBox(wideSkel)
    expect(Math.round(wideBox.width)).toBe(280)
    expect(Math.round(wideBox.height)).toBe(24)

    // Non-blocking: sibling controls remain fully interactive via pointer and keyboard while Loading is active.
    const pingBtn = skeletonSection.getByRole('button', { name: 'Ping while loading', exact: true })
    await pingBtn.click()
    await expect(telemetry).toContainText('pings:1')
    await pingBtn.focus()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('pings:2')
  })

  await test.step('resizing across [720, 360, 240], RTL direction and light/dark audits preserve state cleanly', async () => {
    const delayedCard = skeletonSection.getByTestId('delayed-card')
    const wideSkel = delayedCard.locator('[data-slot="skeleton"][data-shape="bar"]').last()
    const syncBar = linearSection.getByRole('progressbar', { name: 'File sync' })
    const syncRange = syncBar.locator('[data-slot="progress-range"]')

    // At 240px container width, fixed-width 280px Skeleton clamps via max-w-full with zero overflow.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const stageBox240 = await requireBox(stage)
    const clampedSkelBox = await requireBox(wideSkel)
    expect(clampedSkelBox.width).toBeLessThanOrEqual(stageBox240.width)
    await setStageWidth(page, null)

    // In RTL, linear Progress range fills from the right edge (shifted positively along X).
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    const rtlTrackBox = await requireBox(syncBar)
    const rtlRangeBox = await requireBox(syncRange)
    expect(rtlRangeBox.x).toBeGreaterThan(rtlTrackBox.x + rtlTrackBox.width * 0.4)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    // Full responsive sweep across desktop/tablet/phone viewports, [720, 360, 240] widths, light, dark and RTL audits.
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(ringSection.getByRole('progressbar', { name: 'Distance this week' })).toHaveAttribute('aria-valuenow', '18.4')
        await expect(syncBar).toHaveAttribute('aria-valuenow', '50')
        await expect(segmentsSection.locator('[data-slot="progress-segment"][data-filled]')).toHaveCount(3)
        await expect(delayedCard.getByRole('status')).toHaveText('Loading telemetry summary')
      },
    })
  })

  assertNoErrors()
})

test.describe('Progress, ProgressRing, ProgressSegments, Skeleton and Loading on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'progress')
    const ringSection = stage.getByTestId('ring-section')
    const linearSection = stage.getByTestId('linear-section')
    const segmentsSection = stage.getByTestId('segments-section')
    const skeletonSection = stage.getByTestId('skeleton-section')

    // Tap ring preset switcher to Complete 100% (sm), then back to lg weekly hero.
    await ringSection.getByRole('button', { name: 'Done 100%', exact: true }).tap()
    await expect(ringSection.locator('[data-slot="progress-ring-track"]')).toHaveAttribute('class', /stroke-success\/15/)
    await ringSection.getByRole('button', { name: 'Weekly 18.4/30', exact: true }).tap()
    await expect(ringSection.locator('[data-slot="progress-ring"] svg')).toHaveAttribute('viewBox', '0 0 192 192')

    // Tap linear progress and segmented controls.
    await linearSection.getByRole('button', { name: 'Advance +25%', exact: true }).tap()
    await expect(linearSection.getByRole('progressbar', { name: 'File sync' })).toHaveAttribute('aria-valuenow', '60')

    await segmentsSection.getByRole('button', { name: 'Next step', exact: true }).tap()
    await expect(segmentsSection.locator('[data-slot="progress-segment"][data-filled]')).toHaveCount(3)

    // Tap loading toggle and verify non-blocking sibling tap.
    await skeletonSection.getByRole('button', { name: 'Ping while loading', exact: true }).tap()
    await expect(stage.getByTestId('progress-telemetry')).toContainText('pings:1')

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

    assertNoErrors()
  })
})
