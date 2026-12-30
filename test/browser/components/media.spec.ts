// Per-component Playwright E2E suite for Sigrid's media components:
// `MediaGrid`, `MediaCard`, `MediaShelf`, `MediaStage`, `ImageCompare`, `FlipCard`,
// `CardCarousel`, `AudioPlayer`, `AvatarGroup`, `GeneratedAvatar`, and `AvatarPicker`.
// Verifies inline SVG / silent WAV zero-network loading, keyboard & pointer interactions,
// RTL mirroring, live viewport/container resizing (`[720, 360, 240]`), touch targets, and `auditPage`.
import { expect, test, type Locator } from 'playwright/test'
import {
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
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

/** Reads the resolved CSS Grid track count on `MediaGrid`'s `<ul data-slot="grid">`. */
async function gridColumnCount(gridList: Locator): Promise<number> {
  return gridList.evaluate((el) => {
    const raw = getComputedStyle(el).gridTemplateColumns.trim()
    if (!raw || raw === 'none') return 0
    return raw.split(/\s+/).length
  })
}

/** Checks that visible slider touch tracks (`ImageCompare` and `AudioPlayer`) meet the 44px touch target floor. */
async function expectSliderTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    for (const el of node.querySelectorAll<HTMLElement>('[role="slider"]')) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.width < min - 0.5 || rect.height < min - 0.5) {
        issues.push(`${el.getAttribute('aria-label') ?? 'slider'} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Slider controls smaller than ${minPx}px touch target`).toEqual([])
}

test('MediaGrid, MediaCard, MediaShelf, MediaStage, ImageCompare, FlipCard, CardCarousel, AudioPlayer and Avatars behavior, RTL and resizing', async ({ page }) => {
  const externalRequests: string[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return
    const { hostname, pathname } = new URL(url)
    const isLocal = hostname === '127.0.0.1' || hostname === 'localhost'
    const isMediaAsset = /\.(png|jpe?g|webp|avif|gif|wav|mp3|ogg|flac)$/i.test(pathname)
    if (!isLocal || isMediaAsset) externalRequests.push(url)
  })

  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'media')
  const telemetry = stage.getByTestId('media-telemetry')

  const collectionSection = stage.getByTestId('media-collection-section')
  const compareSection = stage.getByTestId('image-compare-section')
  const flipSection = stage.getByTestId('flip-card-section')
  const carouselSection = stage.getByTestId('carousel-section')
  const audioSection = stage.getByTestId('audio-section')
  const avatarSection = stage.getByTestId('avatar-section')

  await test.step('MediaGrid, MediaCard, MediaShelf and MediaStage use inline SVGs, handle selection/layouts/scrolling, and reflow across [720, 360, 240]', async () => {
    // Every `<img>` in the bench uses an inline SVG data URI (zero external URLs).
    const allImageSrcs = await stage.locator('img').evaluateAll((imgs) =>
      imgs.map((el) => (el as HTMLImageElement).src),
    )
    expect(allImageSrcs.length).toBeGreaterThan(0)
    for (const src of allImageSrcs) {
      expect(src.startsWith('data:image/svg+xml,')).toBe(true)
    }

    const mediaGrid = collectionSection.locator('[data-slot="media-grid"]')
    const gridList = mediaGrid.locator('> [data-slot="grid"]')
    const cards = mediaGrid.locator('[data-slot="media-card"]')
    await expect(cards).toHaveCount(6)

    // Verify cards render title + description metadata and loaded inline SVG imagery.
    await expect(cards.nth(0)).toContainText('Hebrides')
    await expect(cards.nth(0)).toContainText('Walking guide')
    await expect.poll(() => cards.nth(0).locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)

    // A light picture under its caption keeps the edge of any other picture; the ring of the keyboard replaces it.
    const outline = (host: Locator) => host.evaluate((el) => {
      const { content, outlineStyle, outlineWidth } = getComputedStyle(el, '::after')
      return content === 'none' || outlineStyle === 'none' ? '0px' : outlineWidth
    })
    expect(await outline(cards.nth(0))).toBe('1px')
    expect(await outline(collectionSection.locator('[data-slot="media-stage"] > :has(> [data-slot="picture"])'))).toBe('1px')
    await cards.nth(1).focus()
    await page.keyboard.press('Shift+Tab')
    await expect(cards.nth(0)).toBeFocused()
    expect(await outline(cards.nth(0))).toBe('0px')

    // Clicking a MediaCard selects it and updates badge, metadata readout, and telemetry.
    const faroeCard = mediaGrid.getByRole('button', { name: /Faroe/ })
    await faroeCard.click()
    await expect(collectionSection.getByTestId('media-selected-badge')).toHaveText('Faroe')
    await expect(collectionSection.getByTestId('media-selected-meta')).toHaveText('Sea cliffs')
    await expect(telemetry).toContainText('media:c2 mediaClicks:1')

    // Layout modes: list (1 column), mosaic (2-column feature span), masonry (1px auto-rows), and grid.
    await collectionSection.getByRole('button', { name: 'List', exact: true }).click()
    await expect(mediaGrid).toHaveAttribute('data-layout', 'list')
    expect(await gridColumnCount(gridList)).toBe(1)

    await collectionSection.getByRole('button', { name: 'Mosaic', exact: true }).click()
    await expect(mediaGrid).toHaveAttribute('data-layout', 'mosaic')
    await expect(gridList.locator('> li').first()).toHaveAttribute('data-span', '2')

    await collectionSection.getByRole('button', { name: 'Masonry', exact: true }).click()
    await expect(mediaGrid).toHaveAttribute('data-layout', 'masonry')
    await expect(gridList).toHaveCSS('grid-auto-rows', '1px')

    await collectionSection.getByRole('button', { name: 'Grid', exact: true }).click()
    await expect(mediaGrid).toHaveAttribute('data-layout', 'grid')

    // Responsive column count across [720, 360, 240] reflows cleanly without overflow.
    const counts: number[] = []
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      counts.push(await gridColumnCount(gridList))
    }
    expect(counts[0]).toBe(4)
    expect(counts[1]).toBe(2)
    expect(counts[2]).toBe(1)
    await setStageWidth(page, null)

    // MediaShelf: horizontal scrollable strip with edge button disabling and LTR/RTL paging.
    const shelf = collectionSection.locator('[data-slot="media-shelf"]')
    await shelf.scrollIntoViewIfNeeded()
    const shelfList = shelf.getByRole('list', { name: 'Field shelf' })
    const shelfPrev = shelf.getByRole('button', { name: 'Previous card' })
    const shelfNext = shelf.getByRole('button', { name: 'Next card' })

    const shelfMetrics = await shelfList.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollLeft: el.scrollLeft,
    }))
    expect(shelfMetrics.scrollWidth).toBeGreaterThan(shelfMetrics.clientWidth)
    await expect(shelfPrev).toBeDisabled()
    await expect(shelfNext).toBeEnabled()

    await shelfNext.click()
    await expect.poll(() => shelfList.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(0)
    await expect(shelfPrev).toBeEnabled()

    await shelfPrev.click()
    await expect.poll(() => shelfList.evaluate((el) => Math.abs(el.scrollLeft))).toBeLessThanOrEqual(1)
    await expect(shelfPrev).toBeDisabled()

    // RTL paging on MediaShelf scrolls in the opposite physical direction cleanly.
    await setBenchState(page, { dir: 'rtl' })
    await shelfNext.click()
    await expect.poll(() => shelfList.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(0)
    await expect(shelfPrev).toBeEnabled()
    await shelfPrev.click()
    await expect.poll(() => shelfList.evaluate((el) => Math.abs(el.scrollLeft))).toBeLessThanOrEqual(1)
    await setBenchState(page, { dir: 'ltr' })

    // MediaStage: hero showcase with inline SVG, title, caption, top tools, and footer actions.
    const mediaStage = collectionSection.locator('[data-slot="media-stage"]')
    await mediaStage.scrollIntoViewIfNeeded()
    await expect(mediaStage).toHaveAttribute('aria-label', 'Hebrides')
    await expect(mediaStage.getByTestId('media-stage-caption')).toHaveText('Walking guide')
    await expect.poll(() => mediaStage.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)

    await mediaStage.getByRole('button', { name: 'Inspect', exact: true }).click()
    await expect(telemetry).toContainText('inspects:1')

    await mediaStage.getByRole('button', { name: 'Next scene', exact: true }).click()
    await expect(mediaStage).toHaveAttribute('aria-label', 'Faroe')
    await expect(mediaStage.getByTestId('media-stage-caption')).toHaveText('Sea cliffs')
    await expect(telemetry).toContainText('stage:c2')
  })

  await test.step('ImageCompare slider supports keyboard keys, real pointer drag, RTL mirroring, and resizing [720, 360, 240]', async () => {
    const compareRoot = compareSection.locator('[data-slot="image-compare"]')
    const slider = compareRoot.getByRole('slider', { name: 'Compare daylight' })
    const divider = slider.locator('> span[aria-hidden="true"]')
    await slider.scrollIntoViewIfNeeded()

    await expect(slider).toHaveAttribute('aria-valuemin', '0')
    await expect(slider).toHaveAttribute('aria-valuemax', '100')
    await expect(slider).toHaveAttribute('aria-valuenow', '50')
    await expect(slider).toHaveAttribute('aria-valuetext', '50%')
    await expect(compareRoot).toContainText('Morning · 50%')
    await expect(compareRoot).toContainText('Sunset · 50%')

    // Without shadows (forced colours) the handle over the picture keeps a line around it.
    await page.emulateMedia({ forcedColors: 'active' })
    await expect(compareRoot.locator('[data-slot="image-compare-handle"]')).toHaveCSS('border-top-width', '1px')
    await page.emulateMedia({ forcedColors: 'none' })

    // Keyboard navigation in LTR (step = 5).
    await slider.focus()
    await expect(slider).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '55')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', '50')
    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', '100')
    await page.keyboard.press('Home')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '5')

    // Real pointer drag across container updates split percentage and `--split` CSS variable.
    const boxLtr = await requireBox(slider)
    const midY = boxLtr.y + boxLtr.height / 2
    await page.mouse.move(boxLtr.x + boxLtr.width * 0.2, midY)
    await page.mouse.down()
    await page.mouse.move(boxLtr.x + boxLtr.width * 0.8, midY, { steps: 10 })
    await page.mouse.up()

    const draggedHigh = Number(await slider.getAttribute('aria-valuenow'))
    expect(draggedHigh).toBeGreaterThanOrEqual(70)
    expect(draggedHigh).toBeLessThanOrEqual(90)
    await expect(telemetry).toContainText(`compare:${draggedHigh}`)
    const splitVar = await slider.locator('> div').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--split').trim())
    expect(splitVar).toBe(`${draggedHigh}%`)

    await page.mouse.move(boxLtr.x + boxLtr.width * 0.8, midY)
    await page.mouse.down()
    await page.mouse.move(boxLtr.x + boxLtr.width * 0.25, midY, { steps: 10 })
    await page.mouse.up()
    const draggedLow = Number(await slider.getAttribute('aria-valuenow'))
    expect(draggedLow).toBeGreaterThanOrEqual(15)
    expect(draggedLow).toBeLessThanOrEqual(35)

    // RTL direction mirrors keyboard arrows and divider inline-start placement.
    await setBenchState(page, { dir: 'rtl' })
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', String(draggedLow + 5))
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', String(draggedLow))

    // Dragging toward the left edge in RTL increases the split percentage (inline-start is on the right).
    await slider.scrollIntoViewIfNeeded()
    const boxRtl = await requireBox(slider)
    const midYRtl = boxRtl.y + boxRtl.height / 2
    await page.mouse.move(boxRtl.x + boxRtl.width * 0.75, midYRtl)
    await page.mouse.down()
    await page.mouse.move(boxRtl.x + boxRtl.width * 0.2, midYRtl, { steps: 10 })
    await page.mouse.up()
    const rtlHigh = Number(await slider.getAttribute('aria-valuenow'))
    expect(rtlHigh).toBeGreaterThanOrEqual(70)
    const dividerRtl = await requireBox(divider)
    expect(dividerRtl.x).toBeLessThan(boxRtl.x + boxRtl.width * 0.35)

    // Restoring LTR moves the same ~80% divider back to the right half.
    await setBenchState(page, { dir: 'ltr' })
    const boxRestored = await requireBox(slider)
    const dividerLtr = await requireBox(divider)
    expect(dividerLtr.x).toBeGreaterThan(boxRestored.x + boxRestored.width * 0.65)

    // Resizing container across [720, 360, 240] preserves compare value cleanly.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(slider).toHaveAttribute('aria-valuenow', String(rtlHigh))
    }
    await setStageWidth(page, null)
  })

  await test.step('FlipCard toggles via click, Enter and Space, updates aria-pressed/inert, and exposes back-face controls', async () => {
    const flipRoot = flipSection.locator('[data-slot="flip-card"]')
    const flipBtn = flipRoot.getByRole('button', { name: 'Flip study card', exact: true })
    const flipBody = flipRoot.locator('> div').first()
    const frontFace = flipBody.locator('> div').nth(0)
    const backFace = flipBody.locator('> div').nth(1)
    await flipRoot.scrollIntoViewIfNeeded()

    // Initial unflipped state: front active, back inert & hidden from accessible tree.
    await expect(flipBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(frontFace).toHaveAttribute('aria-hidden', 'false')
    await expect(frontFace).not.toHaveAttribute('inert', '')
    await expect(backFace).toHaveAttribute('aria-hidden', 'true')
    await expect(backFace).toHaveAttribute('inert', '')
    await expect(flipRoot.getByRole('button', { name: /Remembered/ })).toHaveCount(0)

    await flipRoot.getByRole('button', { name: 'Hint (0)', exact: true }).click()
    await expect(flipRoot.getByRole('button', { name: 'Hint (1)', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('front:1')

    // Click flips to back face; front becomes inert and back interactive button becomes reachable.
    await flipBtn.click()
    await expect(flipBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('flipped:true')
    await expect(frontFace).toHaveAttribute('aria-hidden', 'true')
    await expect(frontFace).toHaveAttribute('inert', '')
    await expect(backFace).toHaveAttribute('aria-hidden', 'false')
    await expect(backFace).not.toHaveAttribute('inert', '')
    const bodyTransform = await flipBody.evaluate((el) => (el as HTMLElement).style.transform)
    expect(bodyTransform).toContain('rotateY(180deg)')

    const backBtn = flipRoot.getByRole('button', { name: 'Remembered (0)', exact: true })
    await expect(backBtn).toBeVisible()
    await backBtn.click()
    await expect(flipRoot.getByRole('button', { name: 'Remembered (1)', exact: true })).toBeVisible()
    await expect(telemetry).toContainText('back:1')

    // Keyboard Enter flips back to front; Space flips to back again.
    await flipBtn.focus()
    await expect(flipBtn).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(flipBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('flipped:false')
    await expect(flipRoot.getByRole('button', { name: /Remembered/ })).toHaveCount(0)

    await page.keyboard.press('Space')
    await expect(flipBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('flipped:true')
    await flipRoot.getByRole('button', { name: 'Remembered (1)', exact: true }).click()
    await expect(telemetry).toContainText('back:2')
  })

  await test.step('CardCarousel supports fan looping, stack disabled bounds, neighbour click, keyboard arrows, RTL and [720, 360, 240] resize', async () => {
    const fanCarousel = carouselSection.getByTestId('carousel-fan-host').locator('[data-slot="card-carousel"]')
    const fanPrev = fanCarousel.getByRole('button', { name: 'Previous card', exact: true })
    const fanNext = fanCarousel.getByRole('button', { name: 'Next card', exact: true })
    const fanCount = fanCarousel.locator('[data-slot="card-carousel-count"]')
    const fanStatus = fanCarousel.locator('[data-slot="card-carousel-status"]')
    const fanActive = fanCarousel.locator('[data-slot="card-carousel-card"][data-position="active"]')
    await fanCarousel.scrollIntoViewIfNeeded()

    await expect(fanCarousel).toHaveAttribute('role', 'region')
    await expect(fanCarousel).toHaveAttribute('aria-roledescription', 'carousel')
    await expect(fanCarousel).toHaveAttribute('data-layout', 'fan')
    await expect(fanCount).toHaveText('1 of 4')
    await expect(fanCarousel.locator('[data-slot="card-carousel-card"]')).toHaveCount(3)

    // Next/Previous navigation and wrap-around looping.
    await fanNext.click()
    await expect(fanCount).toHaveText('2 of 4')
    await expect(fanStatus).toHaveText('2 of 4: West')
    await expect(telemetry).toContainText('fan:1')

    await fanPrev.click()
    await expect(fanCount).toHaveText('1 of 4')
    await fanPrev.click()
    await expect(fanCount).toHaveText('4 of 4')
    await expect(fanStatus).toHaveText('4 of 4: Peak')
    await fanNext.click()
    await expect(fanCount).toHaveText('1 of 4')

    // Clicking the exposed peeking strip of the next card advances the deck.
    const nextPeekBox = await requireBox(fanCarousel.locator('[data-slot="card-carousel-card"][data-position="next"]'))
    const activePeekBox = await requireBox(fanActive)
    expect(nextPeekBox.x + nextPeekBox.width).toBeGreaterThan(activePeekBox.x + activePeekBox.width + 8)
    await page.mouse.click(
      (activePeekBox.x + activePeekBox.width + nextPeekBox.x + nextPeekBox.width) / 2,
      nextPeekBox.y + nextPeekBox.height / 2,
    )
    await expect(fanCount).toHaveText('2 of 4')

    // Keyboard ArrowRight/ArrowLeft/Home/End on the focused active card preserve focus.
    await fanActive.focus()
    await expect(fanActive).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(fanCount).toHaveText('3 of 4')
    await expect(fanActive).toBeFocused()
    await page.keyboard.press('End')
    await expect(fanCount).toHaveText('4 of 4')
    await page.keyboard.press('Home')
    await expect(fanCount).toHaveText('1 of 4')
    await page.keyboard.press('ArrowLeft')
    await expect(fanCount).toHaveText('4 of 4')
    await page.keyboard.press('Home')
    await expect(fanCount).toHaveText('1 of 4')

    // LTR vs RTL: `--carousel-dir`, peeking neighbour card geometry, control order, and keyboard arrows all mirror.
    const ltrDirVar = await fanCarousel.evaluate((el) => getComputedStyle(el).getPropertyValue('--carousel-dir').trim())
    expect(ltrDirVar).toBe('1')
    const prevCardLtr = await requireBox(fanCarousel.locator('[data-position="prev"]'))
    const activeCardLtr = await requireBox(fanActive)
    const nextCardLtr = await requireBox(fanCarousel.locator('[data-position="next"]'))
    expect(prevCardLtr.x).toBeLessThan(activeCardLtr.x)
    expect(activeCardLtr.x).toBeLessThan(nextCardLtr.x)

    await setBenchState(page, { dir: 'rtl' })
    const rtlDirVar = await fanCarousel.evaluate((el) => getComputedStyle(el).getPropertyValue('--carousel-dir').trim())
    expect(rtlDirVar).toBe('-1')
    const prevCardRtl = await requireBox(fanCarousel.locator('[data-position="prev"]'))
    const activeCardRtl = await requireBox(fanActive)
    const nextCardRtl = await requireBox(fanCarousel.locator('[data-position="next"]'))
    expect(prevCardRtl.x).toBeGreaterThan(activeCardRtl.x)
    expect(activeCardRtl.x).toBeGreaterThan(nextCardRtl.x)

    const prevBtnRtl = await requireBox(fanPrev)
    const nextBtnRtl = await requireBox(fanNext)
    expect(prevBtnRtl.x).toBeGreaterThan(nextBtnRtl.x)

    await fanActive.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(fanCount).toHaveText('2 of 4')
    await page.keyboard.press('ArrowRight')
    await expect(fanCount).toHaveText('1 of 4')
    await setBenchState(page, { dir: 'ltr' })

    // Move fan deck to card 2 so non-default state is verified across the responsive sweep.
    await fanNext.click()
    await expect(fanCount).toHaveText('2 of 4')

    // Non-looping stack carousel: disabled edge buttons and decreasing layered card count.
    const stackCarousel = carouselSection.getByTestId('carousel-stack-host').locator('[data-slot="card-carousel"]')
    const stackPrev = stackCarousel.getByRole('button', { name: 'Previous card', exact: true })
    const stackNext = stackCarousel.getByRole('button', { name: 'Next card', exact: true })
    const stackCount = stackCarousel.locator('[data-slot="card-carousel-count"]')
    const stackActive = stackCarousel.locator('[data-slot="card-carousel-card"][data-position="active"]')
    await stackCarousel.scrollIntoViewIfNeeded()

    await expect(stackCarousel).toHaveAttribute('data-layout', 'stack')
    await expect(stackCount).toHaveText('1 of 3')
    await expect(stackPrev).toBeDisabled()
    await expect(stackNext).toBeEnabled()
    await expect(stackCarousel.locator('[data-slot="card-carousel-card"]')).toHaveCount(3)

    await stackNext.click()
    await expect(stackCount).toHaveText('2 of 3')
    await expect(stackPrev).toBeEnabled()
    await expect(stackNext).toBeEnabled()
    await expect(stackCarousel.locator('[data-slot="card-carousel-card"]')).toHaveCount(2)

    await stackNext.click()
    await expect(stackCount).toHaveText('3 of 3')
    await expect(stackPrev).toBeEnabled()
    await expect(stackNext).toBeDisabled()
    await expect(stackCarousel.locator('[data-slot="card-carousel-card"]')).toHaveCount(1)

    await stackActive.focus()
    await page.keyboard.press('ArrowRight')
    await expect(stackCount).toHaveText('3 of 3')
    await page.keyboard.press('Home')
    await expect(stackCount).toHaveText('1 of 3')
    await expect(stackPrev).toBeDisabled()
    await stackNext.click()
    await expect(stackCount).toHaveText('2 of 3')

    // Resizing container across [720, 360, 240] keeps both carousels cleanly bounded with state intact.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(fanActive).toBeVisible()
      await expect(stackActive).toBeVisible()
      await expect(fanCount).toHaveText('2 of 4')
      await expect(stackCount).toHaveText('2 of 3')
    }
    await setStageWidth(page, null)
  })

  await test.step('AudioPlayer loads silent WAV data URI cleanly, plays/pauses, cycles playback rate, seeks via keyboard/pointer/RTL, and adapts to [720, 360, 240]', async () => {
    const waveHost = audioSection.getByTestId('audio-waveform-host')
    const player = waveHost.locator('[data-slot="audio-player"]')
    const audioEl = player.locator('audio')
    const playBtn = player.locator('[data-slot="audio-player-button"]')
    const rateBtn = player.locator('[data-slot="audio-player-rate"]')
    const track = player.locator('[data-slot="audio-player-track"]')
    const timeReadout = player.locator('[data-slot="audio-player-time"]')
    await player.scrollIntoViewIfNeeded()

    // Real `<audio>` loads the inline silent WAV without errors or network requests.
    await expect
      .poll(() =>
        audioEl.evaluate((el: HTMLAudioElement) => ({
          isWavData: el.src.startsWith('data:audio/wav;base64,'),
          duration: Number.isFinite(el.duration) ? Math.round(el.duration) : 0,
          error: el.error?.code ?? null,
        })),
      )
      .toEqual({ isWavData: true, duration: 36, error: null })

    await expect(timeReadout).toContainText('0:00')
    await expect(timeReadout).toContainText('0:36')

    // Play / pause toggle updates button label, `data-playing`, telemetry, and native `audio.paused`.
    await expect(playBtn).toHaveAttribute('aria-label', 'Play')
    // A triangle is heavier at its base: it stands 1px towards its point, and the pause bars on the middle.
    // Playback replaces the SVG. Read both rectangles together from the stable button.
    const glyphShift = () => playBtn.evaluate((el) => {
      const [glyph, box] = [el.querySelector('svg')!.getBoundingClientRect(), el.getBoundingClientRect()]
      return glyph.x + glyph.width / 2 - box.x - box.width / 2
    })
    expect(await glyphShift()).toBeCloseTo(1, 1)
    await playBtn.click()
    await expect(player).toHaveAttribute('data-playing', '')
    await expect(playBtn).toHaveAttribute('aria-label', 'Pause')
    expect(await glyphShift()).toBeCloseTo(0, 1)
    await expect(telemetry).toContainText('play:true')
    expect(await audioEl.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false)

    await playBtn.click()
    await expect(player).not.toHaveAttribute('data-playing', '')
    await expect(playBtn).toHaveAttribute('aria-label', 'Play')
    await expect(telemetry).toContainText('play:false')
    expect(await audioEl.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true)

    // Playback rate cycles 1× -> 1.25× -> 1.5× -> 2× -> 1× and syncs `audio.playbackRate`.
    await expect(rateBtn).toHaveAttribute('aria-label', 'Speed 1×')
    const rateBox = await requireBox(rateBtn)
    for (const [label, expectedRate] of [
      ['Speed 1.25×', 1.25],
      ['Speed 1.5×', 1.5],
      ['Speed 2×', 2],
      ['Speed 1×', 1],
    ] as const) {
      await rateBtn.click()
      await expect(rateBtn).toHaveAttribute('aria-label', label)
      expect(await audioEl.evaluate((el: HTMLAudioElement) => el.playbackRate)).toBe(expectedRate)
      // Pressed again and again, it stays under the pointer.
      const nowBox = await requireBox(rateBtn)
      expect(nowBox.x).toBeCloseTo(rateBox.x, 0)
      expect(nowBox.width).toBeCloseTo(rateBox.width, 0)
    }

    // Keyboard seeking on the waveform slider (`role="slider"`).
    await track.focus()
    await expect(track).toBeFocused()
    await page.keyboard.press('Home')
    await expect(track).toHaveAttribute('aria-valuenow', '0')
    await page.keyboard.press('ArrowRight')
    await expect(track).toHaveAttribute('aria-valuenow', '5')
    await expect(timeReadout).toContainText('0:05')
    await page.keyboard.press('PageUp')
    await expect(track).toHaveAttribute('aria-valuenow', '35')
    await expect(timeReadout).toContainText('0:35')
    await page.keyboard.press('ArrowLeft')
    await expect(track).toHaveAttribute('aria-valuenow', '30')
    await page.keyboard.press('End')
    await expect(track).toHaveAttribute('aria-valuenow', '36')
    await page.keyboard.press('Home')
    await expect(track).toHaveAttribute('aria-valuenow', '0')

    // Pointer click scrubbing on the waveform track seeks to mid-recording and highlights played bars.
    await track.scrollIntoViewIfNeeded()
    const trackBox = await requireBox(track)
    await page.mouse.click(trackBox.x + trackBox.width * 0.5, trackBox.y + trackBox.height / 2)
    const midPos = Number(await track.getAttribute('aria-valuenow'))
    expect(midPos).toBeGreaterThanOrEqual(14)
    expect(midPos).toBeLessThanOrEqual(22)
    await expect(player.locator('[data-slot="waveform-bars"][data-on]')).toHaveCount(1)

    // RTL keyboard seeking mirrors ArrowLeft (+5s) and ArrowRight (-5s).
    await setBenchState(page, { dir: 'rtl' })
    await track.focus()
    await page.keyboard.press('ArrowLeft')
    const afterRtlLeft = Number(await track.getAttribute('aria-valuenow'))
    expect(afterRtlLeft).toBeCloseTo(midPos + 5, 0)
    await page.keyboard.press('ArrowRight')
    const afterRtlRight = Number(await track.getAttribute('aria-valuenow'))
    expect(afterRtlRight).toBeCloseTo(midPos, 0)
    await setBenchState(page, { dir: 'ltr' })

    // Record variant renders inline SVG artwork, disc slider, and responds to keyboard seek & speed cycle.
    const recordPlayer = audioSection.getByTestId('audio-record-host').locator('[data-slot="audio-player"]')
    await recordPlayer.scrollIntoViewIfNeeded()
    await expect(recordPlayer).toHaveAttribute('data-variant', 'record')
    await expect
      .poll(() => recordPlayer.locator('audio').evaluate((el: HTMLAudioElement) => Math.round(el.duration || 0)))
      .toBe(36)
    await expect.poll(() => recordPlayer.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
    const recordTrack = recordPlayer.locator('[data-slot="audio-player-track"]')
    await recordTrack.focus()
    await page.keyboard.press('ArrowRight')
    await expect(recordTrack).toHaveAttribute('aria-valuenow', '5')
    await recordPlayer.locator('[data-slot="audio-player-rate"]').click()
    await expect(recordPlayer.locator('[data-slot="audio-player-rate"]')).toHaveAttribute('aria-label', 'Speed 1.25×')

    // The hint of the play button lies over the foot of the record, which is pressed anywhere on it. A pointer that goes
    // up there is after the record: the hint gives way.
    await recordPlayer.locator('[data-slot="audio-player-button"]').hover()
    const playHint = page.locator('[data-slot="tooltip-content"]').filter({ hasText: 'Play' })
    await expect(playHint).toBeVisible()
    const recordBox = await requireBox(recordTrack)
    const foot = { x: recordBox.x + recordBox.width / 2, y: recordBox.y + recordBox.height - 8 }
    // The hint is visible one step before it has its place.
    await expect.poll(async () => {
      const over = await playHint.boundingBox()
      return over !== null && over.y < foot.y && over.y + over.height > foot.y
    }).toBe(true)
    await page.mouse.move(foot.x, foot.y, { steps: 8 })
    await expect(playHint).toHaveCount(0)
    await page.mouse.move(0, 0)

    // Narrow container widths [720, 360, 240] resize the waveform cleanly without clipping controls.
    const waveSvg = player.locator('[data-slot="waveform"]')
    const widths: number[] = []
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      await expect(playBtn).toBeVisible()
      await expect(rateBtn).toBeVisible()
      widths.push((await requireBox(waveSvg)).width)
    }
    expect(widths[0]!).toBeGreaterThan(widths[1]!)
    expect(widths[1]!).toBeGreaterThan(widths[2]!)
    await setStageWidth(page, null)
  })

  await test.step('AvatarGroup, GeneratedAvatar and AvatarPicker render overflow badges, deterministic SVG art, and commit selections', async () => {
    await avatarSection.scrollIntoViewIfNeeded()

    // AvatarGroup: stacked avatars + `+N` overflow badge vs no-overflow group.
    const coreTeam = avatarSection.getByRole('group', { name: 'Core team', exact: true })
    await expect(coreTeam.locator('[data-slot="avatar"]')).toHaveCount(3)
    const overflowBadge = coreTeam.locator('[data-slot="avatar-overflow"]')
    await expect(overflowBadge).toBeVisible()
    await expect(overflowBadge).toContainText('+3')
    await expect(overflowBadge).toContainText('3 more')
    await expect(coreTeam.locator('[data-slot="avatar"]').nth(2).locator('[data-slot="avatar-fallback"]')).toHaveText('AT')
    await expect.poll(() => coreTeam.locator('img').first().evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)

    const smallSquad = avatarSection.getByRole('group', { name: 'Small squad', exact: true })
    await expect(smallSquad.locator('[data-slot="avatar"]')).toHaveCount(3)
    await expect(smallSquad.locator('[data-slot="avatar-overflow"]')).toHaveCount(0)

    // GeneratedAvatar: deterministic SVG artwork for identical seeds, distinct artwork for different seeds.
    const primaryAvatar = avatarSection.getByTestId('generated-avatar-primary')
    const matchAvatar = avatarSection.getByTestId('generated-avatar-match')
    const otherAvatar = avatarSection.getByTestId('generated-avatar-other')

    const primaryBox = await requireBox(primaryAvatar.locator('[role="img"]'))
    expect(primaryBox.width).toBeGreaterThan(40)
    expect(primaryBox.height).toBeGreaterThan(40)

    const primarySvg1 = await primaryAvatar.locator('svg').innerHTML()
    const matchSvg1 = await matchAvatar.locator('svg').innerHTML()
    const otherSvg = await otherAvatar.locator('svg').innerHTML()
    expect(primarySvg1.length).toBeGreaterThan(100)
    expect(primarySvg1).toBe(matchSvg1)
    expect(primarySvg1).not.toBe(otherSvg)

    await avatarSection.getByRole('button', { name: 'Switch seed', exact: true }).click()
    await expect(telemetry).toContainText('seed:linus:4')
    const primarySvg2 = await primaryAvatar.locator('svg').innerHTML()
    const matchSvg2 = await matchAvatar.locator('svg').innerHTML()
    expect(primarySvg2).toBe(matchSvg2)
    expect(primarySvg2).not.toBe(primarySvg1)

    // AvatarPicker: preset slots, keyboard roving focus, shuffle, coin tap, name validation, and commit.
    const pickerHost = avatarSection.getByTestId('avatar-picker-host')
    const picker = pickerHost.locator('[data-slot="avatar-picker"]')
    const toolbar = picker.getByRole('toolbar', { name: 'Avatar options' })
    const slotButtons = toolbar.getByRole('button')
    const nameInput = picker.getByRole('textbox', { name: 'Display name' })
    const shuffleBtn = picker.getByRole('button', { name: 'Shuffle avatar' })
    const submitBtn = picker.getByRole('button', { name: 'Save portrait' })
    const hiddenInput = picker.locator('input[name="profileAvatar"]')
    await picker.scrollIntoViewIfNeeded()

    await expect(slotButtons).toHaveCount(5)
    await expect(slotButtons.nth(0)).toHaveAttribute('aria-pressed', 'true')
    await expect(nameInput).toHaveValue('Ada')
    await expect(picker).toContainText('No. 000')
    await expect(hiddenInput).toHaveValue('ada:0')

    // Clicking slot 2 updates pressed state, variant number, hidden seed, and telemetry.
    await slotButtons.nth(1).click()
    await expect(slotButtons.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(slotButtons.nth(0)).toHaveAttribute('aria-pressed', 'false')
    await expect(picker).toContainText('No. 007')
    await expect(hiddenInput).toHaveValue('ada:7')
    await expect(telemetry).toContainText('picker:ada:7 pv:7')

    // Roving keyboard navigation in the slot toolbar selects slot 3 (variant 14).
    await slotButtons.nth(1).focus()
    await page.keyboard.press('ArrowRight')
    await expect(slotButtons.nth(2)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(slotButtons.nth(2)).toHaveAttribute('aria-pressed', 'true')
    await expect(picker).toContainText('No. 014')
    await expect(hiddenInput).toHaveValue('ada:14')

    // Shuffle advances variant by 5..8 deterministically under reduced motion.
    await shuffleBtn.click()
    const afterShuffleSeed = await hiddenInput.inputValue()
    const shuffledVariant = Number(afterShuffleSeed.split(':')[1])
    expect(shuffledVariant).toBeGreaterThanOrEqual(19)
    expect(shuffledVariant).toBeLessThanOrEqual(22)

    // Clicking the coin advances variant by 1.
    await picker.locator('[role="img"]').click()
    const expectedVariant = shuffledVariant + 1
    await expect(hiddenInput).toHaveValue(`ada:${expectedVariant}`)

    // Short display name (< 2 chars) disables submission; valid name re-enables and commits selection.
    await nameInput.fill('A')
    await expect(submitBtn).toBeDisabled()
    await nameInput.fill('Grace Hopper')
    await expect(submitBtn).toBeEnabled()
    const finalSeed = `grace hopper:${expectedVariant}`
    await expect(hiddenInput).toHaveValue(finalSeed)

    await submitBtn.click()
    await expect(pickerHost.getByTestId('picker-committed')).toHaveText(`Committed: Grace Hopper|${finalSeed}`)
    await expect(telemetry).toContainText(`committed:Grace Hopper|${finalSeed}`)
  })

  await test.step('responsive sweep across viewports, container widths [720, 360, 240], light, dark and RTL preserves state and passes auditPage', async () => {
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(collectionSection.getByTestId('media-selected-badge')).toHaveText('Faroe')
        await expect(flipSection.getByRole('button', { name: 'Flip study card' })).toHaveAttribute('aria-pressed', 'true')
        await expect(carouselSection.getByTestId('carousel-fan-host').locator('[data-slot="card-carousel-count"]')).toHaveText('2 of 4')
        await expect(carouselSection.getByTestId('carousel-stack-host').locator('[data-slot="card-carousel-count"]')).toHaveText('2 of 3')
        await expect(avatarSection.getByTestId('picker-committed')).toContainText('Grace Hopper')
      },
    })
  })

  expect(externalRequests, 'Unexpected external or media network fetches').toEqual([])
  expect(audioRequests, 'Unexpected audio file requests').toEqual([])
  assertNoErrors()
})

test.describe('Media components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch taps, 44px hit targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page, browserName }) => {
    const { stage, audioRequests, assertNoErrors } = await openBench(page, 'media')
    const telemetry = stage.getByTestId('media-telemetry')

    // Tap MediaCard in MediaGrid.
    const mediaGrid = stage.getByTestId('media-collection-section').locator('[data-slot="media-grid"]')
    await mediaGrid.getByRole('button', { name: /Faroe/ }).tap()
    await expect(stage.getByTestId('media-selected-badge')).toHaveText('Faroe')
    await expect(telemetry).toContainText('media:c2 mediaClicks:1')

    // Tap MediaShelf Next button.
    const shelf = stage.getByTestId('media-collection-section').locator('[data-slot="media-shelf"]')
    await shelf.scrollIntoViewIfNeeded()
    await shelf.getByRole('button', { name: 'Next card' }).tap()
    await expect.poll(() => shelf.getByRole('list', { name: 'Field shelf' }).evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(0)

    // Tap MediaStage Next scene button.
    const mediaStage = stage.getByTestId('media-collection-section').locator('[data-slot="media-stage"]')
    await mediaStage.scrollIntoViewIfNeeded()
    await mediaStage.getByRole('button', { name: 'Next scene', exact: true }).tap()
    await expect(mediaStage).toHaveAttribute('aria-label', 'Faroe')

    // Tap FlipCard trigger and then tap the revealed back-face button.
    const flipRoot = stage.getByTestId('flip-card-section').locator('[data-slot="flip-card"]')
    await flipRoot.scrollIntoViewIfNeeded()
    await flipRoot.getByRole('button', { name: 'Flip study card' }).tap()
    await expect(flipRoot.getByRole('button', { name: 'Flip study card' })).toHaveAttribute('aria-pressed', 'true')
    await flipRoot.getByRole('button', { name: 'Remembered (0)', exact: true }).tap()
    await expect(telemetry).toContainText('back:1')

    // Tap CardCarousel Next button.
    const fanCarousel = stage.getByTestId('carousel-fan-host').locator('[data-slot="card-carousel"]')
    await fanCarousel.scrollIntoViewIfNeeded()
    await test.step('a swipe starting on a card heading moves the carousel', async (step) => {
      step.skip(browserName !== 'chromium', FINGER_MOVES_IN_CHROMIUM_ONLY)
      const active = fanCarousel.locator('[data-position="active"]')
      await touchSwipe(page, active.getByRole('heading', { name: 'Nord' }), 120)
      await expect(active).toHaveAttribute('aria-label', '4 of 4: Peak')
      await touchSwipe(page, active.getByRole('heading', { name: 'Peak' }), -120)
      await expect(active).toHaveAttribute('aria-label', '1 of 4: Nord')
    })

    await fanCarousel.getByRole('button', { name: 'Next card', exact: true }).tap()
    await expect(fanCarousel.locator('[data-slot="card-carousel-count"]')).toHaveText('2 of 4')

    // Tap AudioPlayer Play, Pause, and Speed controls.
    const player = stage.getByTestId('audio-waveform-host').locator('[data-slot="audio-player"]')
    await player.scrollIntoViewIfNeeded()
    await expect
      .poll(() => player.locator('audio').evaluate((el: HTMLAudioElement) => Math.round(el.duration || 0)))
      .toBe(36)
    const playBtn = player.locator('[data-slot="audio-player-button"]')
    await playBtn.tap()
    await expect(player).toHaveAttribute('data-playing', '')
    await playBtn.tap()
    await expect(player).not.toHaveAttribute('data-playing', '')
    await player.locator('[data-slot="audio-player-rate"]').tap()
    await expect(player.locator('[data-slot="audio-player-rate"]')).toHaveAttribute('aria-label', 'Speed 1.25×')

    // Tap AvatarPicker option slot, shuffle, and confirm commit.
    const pickerHost = stage.getByTestId('avatar-picker-host')
    const picker = pickerHost.locator('[data-slot="avatar-picker"]')
    await picker.scrollIntoViewIfNeeded()
    const slotButtons = picker.getByRole('toolbar', { name: 'Avatar options' }).getByRole('button')
    await slotButtons.nth(1).tap()
    await expect(slotButtons.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await picker.getByRole('button', { name: 'Shuffle avatar' }).tap()
    await picker.getByRole('button', { name: 'Save portrait' }).tap()
    await expect(pickerHost.getByTestId('picker-committed')).toContainText('Committed: Ada|ada:')

    // Verify 44px touch targets, zero overflow, and clean mobile audit in light, dark, and dark RTL.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectSliderTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectSliderTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    expect(audioRequests).toEqual([])
    assertNoErrors()
  })
})

/** Samples the second cell of the gallery every frame after `act`: where it is drawn, its width and its inline transform. */
async function watchCell(gallery: Locator, act: () => Promise<void>) {
  const before = await gallery.evaluate((ul) => {
    const box = ul.children[1]!.getBoundingClientRect()
    return { left: box.left, top: box.top }
  })
  const watching = gallery.evaluate(
    (ul) =>
      new Promise<{ left: number; top: number; width: number }[]>((done) => {
        const frames: { left: number; top: number; width: number }[] = []
        const start = performance.now()
        const frame = () => {
          const box = ul.children[1]!.getBoundingClientRect()
          frames.push({ left: box.left, top: box.top, width: box.width })
          if (performance.now() - start < 900) requestAnimationFrame(frame)
          else done(frames)
        }
        requestAnimationFrame(frame)
      }),
  )
  await act()
  const frames = await watching
  const after = await gallery.evaluate((ul) => {
    const cell = ul.children[1] as HTMLElement
    const box = cell.getBoundingClientRect()
    return { left: box.left, top: box.top, width: box.width, transform: getComputedStyle(cell).transform }
  })
  return { before, frames, after }
}

test('With motion a MediaGrid cell glides from its old place to its new one when the layout changes, its size at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'media', { motion: 'premium', width: 1000 })
  await page.waitForLoadState('networkidle')
  const section = stage.getByTestId('media-collection-section')
  const gallery = section.getByRole('list', { name: 'Island gallery', exact: true })
  await section.scrollIntoViewIfNeeded()
  await expect(gallery.locator(':scope > li[style]')).toHaveCount(0)

  const { before, frames, after } = await watchCell(gallery, () => section.getByRole('button', { name: 'List', exact: true }).click())
  const moved = frames.filter((f) => Math.abs(f.left - before.left) > 1 || Math.abs(f.top - before.top) > 1)
  const firstMoved = moved[0]!
  expect(Math.abs(after.left - before.left) + Math.abs(after.top - before.top), 'the cell has a new place in the list').toBeGreaterThan(40)
  expect(firstMoved.width, 'the size changes at once').toBeCloseTo(after.width, 0)
  const between = moved.filter((f) => Math.abs(f.left - after.left) > 2 || Math.abs(f.top - after.top) > 2)
  expect(between.length, 'the cell is drawn between its two places for a few frames').toBeGreaterThan(2)
  // It goes from the old place toward the new one, never beyond it.
  for (const f of between) {
    expect(Math.min(before.left, after.left) - 1).toBeLessThanOrEqual(f.left)
    expect(f.left).toBeLessThanOrEqual(Math.max(before.left, after.left) + 1)
    expect(Math.min(before.top, after.top) - 1).toBeLessThanOrEqual(f.top)
    expect(f.top).toBeLessThanOrEqual(Math.max(before.top, after.top) + 1)
  }
  expect(after.transform === 'none' || after.transform === 'matrix(1, 0, 0, 1, 0, 0)', 'the cell settles with no offset').toBe(true)
  assertNoErrors()
})

test('Without motion a MediaGrid cell takes its new place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'media', { width: 1000 })
  const section = stage.getByTestId('media-collection-section')
  const gallery = section.getByRole('list', { name: 'Island gallery', exact: true })
  await section.scrollIntoViewIfNeeded()
  const { before, frames, after } = await watchCell(gallery, () => section.getByRole('button', { name: 'List', exact: true }).click())
  const moved = frames.filter((f) => Math.abs(f.left - before.left) > 1 || Math.abs(f.top - before.top) > 1)
  expect(moved.length).toBeGreaterThan(0)
  expect(moved.every((f) => Math.abs(f.left - after.left) < 1 && Math.abs(f.top - after.top) < 1), 'no frame between the two places').toBe(true)
  await expect(gallery.locator(':scope > li[style]')).toHaveCount(0)
  assertNoErrors()
})
