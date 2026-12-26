// Per-component Playwright E2E suite for `Card`, `Picture`, `Thumbnail`, `DescriptionList`, `SettingRow`,
// `Badge`, `Avatar`, `Logo`, `Separator`, `Dot`, `Count`, `Metric`, `FocusCard`, and `PreviewCard`
// (supersedes UI assertions from `test/card.test.tsx` and Metric/Count assertions from `test/interaction.test.tsx`).
import { expect, test, type Locator } from 'playwright/test'
import {
  baselineOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  openBench,
  setBenchState,
  setDensity,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

async function requireBox(locator: Locator) {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  return box!
}

/**
 * Verifies 44px touch hit targets across `Card` overlay actions (`::before` inset-0), `Switch` tracks
 * (`[data-slot="switch-control"]::after`), `SettingRow` controls, and expanded card controls on coarse pointers.
 */
async function expectCardAndSettingTouchTargets(container: Locator, minPx = 44): Promise<void> {
  const report = await container.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const targets = node.querySelectorAll<HTMLElement>(
      '[data-slot="card-action"], [data-slot="card-expand-trigger"], [data-slot="card-expandable"] button:not(:disabled), [data-slot="switch-control"]:not([data-disabled]), button[data-slot="setting-row"]:not(:disabled), [data-slot="setting-row"] button:not(:disabled)',
    )
    for (const el of targets) {
      if (el.closest('[inert], [aria-hidden="true"]')) continue
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      const before = getComputedStyle(el, '::before')
      const beforeW = before.content !== 'none' ? parseFloat(before.width) || 0 : 0
      const beforeH = before.content !== 'none' ? parseFloat(before.height) || 0 : 0
      const after = getComputedStyle(el, '::after')
      const afterW = after.content !== 'none' ? parseFloat(after.width) || 0 : 0
      const afterH = after.content !== 'none' ? parseFloat(after.height) || 0 : 0
      const hitW = Math.max(rect.width, beforeW, afterW)
      const hitH = Math.max(rect.height, beforeH, afterH)
      if (hitW < min - 0.5 || hitH < min - 0.5) {
        const name =
          el.closest('[data-slot="switch"]')?.querySelector('input')?.getAttribute('aria-label') ||
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.getAttribute('data-slot') ||
          el.tagName
        issues.push(`${name} (${Math.round(hitW)}x${Math.round(hitH)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Card/SettingRow controls smaller than ${minPx}px touch target`).toEqual([])
}

test('Card, Picture, Thumbnail, DescriptionList, SettingRow, displays, Metric, FocusCard and PreviewCard behavior, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'card')
  const telemetry = stage.getByTestId('card-telemetry')
  const cardsSection = stage.getByTestId('cards-section')
  const mediaSection = stage.getByTestId('media-section')
  const descriptionSection = stage.getByTestId('description-section')
  const settingRowSection = stage.getByTestId('setting-row-section')
  const displaysSection = stage.getByTestId('displays-section')
  const featuredCardsSection = stage.getByTestId('featured-cards-section')

  await test.step('Card plain, headed, interactive (button & link), and edge-to-edge media variants match anatomy and geometry', async () => {
    // Plain card: padded directly, no head/media/body slots, no `data-head`.
    const plainCard = cardsSection.getByTestId('card-plain')
    await expect(plainCard).toHaveAttribute('data-slot', 'card')
    await expect(plainCard).toHaveText('Kitchen renovation')
    await expect(plainCard.locator('[data-slot="card-head"], [data-slot="card-media"], [data-slot="card-body"]')).toHaveCount(0)
    await expect(plainCard).toHaveAttribute('class', /p-\(--card-pad\)/)
    await expect(plainCard).not.toHaveAttribute('data-head', /.*/)
    const plainPad = await plainCard.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop))
    expect(plainPad).toBeGreaterThan(0)

    // Headed card: title h2, card-description, card-end, no extra button, `data-head` present.
    const headedCard = cardsSection.getByTestId('card-headed')
    await expect(headedCard.getByRole('heading', { level: 2, name: 'Breakfast' })).toBeVisible()
    await expect(headedCard.getByText('Pancakes and yogurt')).toHaveAttribute('data-slot', 'card-description')
    await expect(headedCard.getByText('499 kcal')).toHaveAttribute('data-slot', 'card-end')
    await expect(headedCard.getByRole('button')).toHaveCount(0)
    // The amount is written on the title's line.
    expect(Math.abs((await baselineOf(headedCard.getByText('499 kcal'))) - (await baselineOf(headedCard.getByRole('heading', { name: 'Breakfast' }))))).toBeLessThan(0.75)
    await expect(headedCard).toHaveAttribute('data-head', '')
    await expect(headedCard.locator('[data-slot="card-chevron"]')).toHaveCount(0)

    // Interactive cards: clickable card is one button (its title) and linked card is one link (its title), both h3.
    const interactiveGroup = cardsSection.getByTestId('cards-interactive')
    await expect(interactiveGroup.getByRole('heading', { level: 3 })).toHaveCount(2)
    const clickableCard = cardsSection.getByTestId('card-clickable')
    const lunchButton = clickableCard.getByRole('button', { name: 'Lunch', exact: true })
    await expect(clickableCard).toHaveAttribute('data-pressed', '')
    await expect(lunchButton).toBeVisible()
    const cue = clickableCard.locator('[data-slot="card-chevron"]')
    await expect(cue).toBeVisible()
    await expect(cue).toHaveAttribute('aria-hidden', 'true')
    await expect(clickableCard.locator('[data-slot="card-end"]')).toHaveText('420 kcal')
    const cueBox = await requireBox(cue)
    await page.mouse.click(cueBox.x + cueBox.width / 2, cueBox.y + cueBox.height / 2)
    await expect(telemetry).toContainText('lunch:1')
    // Clicking the body area of the pressed card also hits the card-spanning `::before` overlay.
    await clickableCard.getByText('Pasta').click()
    await expect(telemetry).toContainText('lunch:2')

    const linkedCard = cardsSection.getByTestId('card-linked')
    const dinnerLink = linkedCard.getByRole('link', { name: 'Dinner', exact: true })
    await expect(linkedCard).toHaveAttribute('data-pressed', '')
    await expect(linkedCard.locator('[data-slot="card-chevron"]')).toBeVisible()
    await expect(linkedCard.locator('[data-icon="chevron"]')).toHaveCSS('display', 'none')
    await expect(dinnerLink).toHaveAttribute('href', '#dinner')
    await dinnerLink.click()
    await expect(page).toHaveURL(/#dinner$/)

    // Media cards: edge-to-edge picture at `top` and `start`; card has `overflow-hidden` and body holds padding.
    const mediaTop = cardsSection.getByTestId('card-media-top')
    const mediaStart = cardsSection.getByTestId('card-media-start')
    await expect(mediaTop).toHaveAttribute('data-media', 'top')
    await expect(mediaStart).toHaveAttribute('data-media', 'start')

    for (const card of [mediaTop, mediaStart]) {
      await expect(card).not.toHaveAttribute('class', /p-\(--card-pad\)/)
      await expect(card).toHaveAttribute('class', /overflow-hidden/)
      await expect(card).toHaveCSS('overflow', 'hidden')
      await expect(card).toHaveCSS('padding-top', '0px')
      const body = card.locator('[data-slot="card-body"]')
      await expect(body).toHaveAttribute('class', /p-\(--card-pad\)/)
      const bodyPad = await body.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop))
      expect(bodyPad).toBeGreaterThan(0)
      const pic = card.locator('[data-slot="picture"]')
      await expect(pic).not.toHaveAttribute('class', /rounded-md/)
    }

    const startPic = mediaStart.locator('[data-slot="picture"]')
    await expect(startPic).toHaveAttribute('class', /inset-0/)

    const topCardBox = await requireBox(mediaTop)
    const topPicBox = await requireBox(mediaTop.locator('[data-slot="picture"]'))
    expect(Math.abs(topPicBox.x - topCardBox.x)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(topPicBox.y - topCardBox.y)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(topPicBox.width - topCardBox.width)).toBeLessThanOrEqual(1.5)

    const startCardBox = await requireBox(mediaStart)
    const startPicBox = await requireBox(startPic)
    expect(Math.abs(startPicBox.x - startCardBox.x)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(startPicBox.y - startCardBox.y)).toBeLessThanOrEqual(1.5)
    expect(Math.abs(startPicBox.height - startCardBox.height)).toBeLessThanOrEqual(1.5)

    // An end wider than the head goes under the title: the title keeps a readable width and the end stays in the card.
    const wide = stage.getByTestId('card-wide-end')
    const wideTitle = await requireBox(wide.locator('[data-slot="card-title"]'))
    const wideEnd = await requireBox(wide.locator('[data-slot="card-end"]'))
    const wideCard = await requireBox(wide)
    expect(wideTitle.width).toBeGreaterThan(40)
    expect(wideTitle.height).toBeLessThan(40)
    expect(wideEnd.y).toBeGreaterThanOrEqual(wideTitle.y + wideTitle.height - 1)
    expect(wideEnd.x + wideEnd.width).toBeLessThanOrEqual(wideCard.x + wideCard.width + 0.5)
  })

  await test.step('Expandable Card toggles in place and pointer spotlight tracks Rich motion only', async () => {
    const expandableCard = cardsSection.getByTestId('card-expandable')
    const trigger = expandableCard.getByRole('button', { name: 'Mobile redesign', exact: true })
    const panel = expandableCard.locator('[data-slot="card-expandable"]')
    const chevron = expandableCard.locator('[data-slot="card-chevron"]')

    // Starts collapsed with `inert` and no spotlight while motion is off/reduced.
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toHaveAttribute('data-state', 'closed')
    await expect(panel).toHaveAttribute('inert', '')
    await expect(chevron).not.toHaveAttribute('data-expanded', /.*/)
    await expect(expandableCard).not.toHaveAttribute('data-spotlight', /.*/)

    // Under Playwright's default `reducedMotion: 'reduce'`, even `motion: 'premium'` keeps spotlight off.
    await setBenchState(page, { motion: 'premium' })
    await expect(expandableCard).not.toHaveAttribute('data-spotlight', /.*/)

    // Allowing motion under Rich (`premium`) preset enables `data-spotlight`.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(expandableCard).toHaveAttribute('data-spotlight', '')

    // Touch pointermove must not activate spotlight; real mouse pointermove activates and updates coordinates.
    await expandableCard.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const rect = await expandableCard.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, width: r.width, height: r.height }
    })

    await expandableCard.evaluate(
      (el, pt) => {
        el.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: pt.x, clientY: pt.y, bubbles: true }))
      },
      { x: Math.round(rect.left + 40), y: Math.round(rect.top + 30) },
    )
    await expect(expandableCard).not.toHaveAttribute('data-spotlight-active', /.*/)

    await page.mouse.move(Math.round(rect.left + 40), Math.round(rect.top + 30))
    await expect(expandableCard).toHaveAttribute('data-spotlight-active', '')
    const firstSpot = await expandableCard.evaluate((el) => ({
      x: parseFloat(el.style.getPropertyValue('--spotlight-x')),
      y: parseFloat(el.style.getPropertyValue('--spotlight-y')),
    }))
    expect(firstSpot.x).toBeGreaterThanOrEqual(37)
    expect(firstSpot.x).toBeLessThanOrEqual(43)
    expect(firstSpot.y).toBeGreaterThanOrEqual(27)
    expect(firstSpot.y).toBeLessThanOrEqual(33)

    // The spring follows elapsed time. Two frames cover different distances on different displays.
    await page.mouse.move(Math.round(rect.left + 110), Math.round(rect.top + 48))
    await expect.poll(() => expandableCard.evaluate((el) => Math.hypot(
      parseFloat(el.style.getPropertyValue('--spotlight-x')) - 110,
      parseFloat(el.style.getPropertyValue('--spotlight-y')) - 48,
    ))).toBeLessThan(2)

    // Pointer leave clears `data-spotlight-active`.
    await page.mouse.move(0, 0)
    await expect(expandableCard).not.toHaveAttribute('data-spotlight-active', /.*/)

    // Switching to Calm preset removes `data-spotlight` and clears spotlight CSS variables automatically.
    await setBenchState(page, { motion: 'calm' })
    await expect(expandableCard).not.toHaveAttribute('data-spotlight', /.*/)
    await expect(expandableCard).not.toHaveAttribute('data-spotlight-active', /.*/)
    const clearedSpot = await expandableCard.evaluate((el) => ({
      x: el.style.getPropertyValue('--spotlight-x'),
      y: el.style.getPropertyValue('--spotlight-y'),
    }))
    expect(clearedSpot).toEqual({ x: '', y: '' })

    // Restore default motion off & reducedMotion reduce before expanding in place.
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // Click title trigger to expand in place: removes `inert`, turns chevron, reveals interactive control.
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(panel).toHaveAttribute('data-state', 'open')
    await expect(panel).not.toHaveAttribute('inert', /.*/)
    await expect(chevron).toHaveAttribute('data-expanded', '')
    await expect(telemetry).toContainText('expanded:true expandChanges:1')

    const doneBtn = expandableCard.getByRole('button', { name: 'Mark task done', exact: true })
    await expect(doneBtn).toBeVisible()
    await doneBtn.click()
    await expect(expandableCard.getByTestId('expandable-done-status')).toHaveText('Completed: 1')
    await expect(telemetry).toContainText('taskDone:1')
  })

  await test.step('Picture placeholder, valid fit/focus, deterministic error fallback, unsafe URL guard and Thumbnail work cleanly', async () => {
    const pictureHost = mediaSection.getByTestId('picture-host')
    const picture = pictureHost.locator('[data-slot="picture"]')

    // Initial placeholder (`src={null}`): `data-state="placeholder"`, `role="img"` named "The dish", `size-20` (80px).
    await expect(picture).toHaveAttribute('data-state', 'placeholder')
    await expect(pictureHost.getByRole('img', { name: 'The dish', exact: true })).toHaveCount(1)
    await expect(picture).toHaveAttribute('class', /size-20/)
    await expect(pictureHost.locator('img')).toHaveCount(0)
    const picBox = await requireBox(picture)
    expect(Math.round(picBox.width)).toBe(80)
    expect(Math.round(picBox.height)).toBe(80)

    // Valid SVG data URL with `fit="contain"` and `focus={[-1, 72]}` -> clamped `objectPosition: '0% 72%'`.
    await mediaSection.getByRole('button', { name: 'Picture valid', exact: true }).click()
    await expect(picture).toHaveAttribute('data-state', 'image')
    const img = pictureHost.locator('img')
    await expect(img).toHaveCount(1)
    await expect(img).toHaveAttribute('alt', 'The dish')
    await expect(img).toHaveAttribute('class', /object-contain/)
    const objectPosition = await img.evaluate((el) => el.style.objectPosition)
    expect(objectPosition).toBe('0% 72%')

    // Simulated image load error falls back to placeholder without logging console network errors.
    await mediaSection.getByRole('button', { name: 'Simulate image error', exact: true }).click()
    await expect(picture).toHaveAttribute('data-state', 'placeholder')
    await expect(pictureHost.locator('img')).toHaveCount(0)
    await expect(pictureHost.getByRole('img', { name: 'The dish', exact: true })).toHaveCount(1)

    // Unsafe `javascript:alert(1)` URL renders zero `<img>` elements and stays placeholder.
    await mediaSection.getByRole('button', { name: 'Picture unsafe', exact: true }).click()
    await expect(picture).toHaveAttribute('data-state', 'placeholder')
    await expect(pictureHost.locator('img')).toHaveCount(0)

    // Switching back to valid restores the image state cleanly.
    await mediaSection.getByRole('button', { name: 'Picture valid', exact: true }).click()
    await expect(picture).toHaveAttribute('data-state', 'image')
    await expect(pictureHost.locator('img')).toHaveCount(1)

    // Thumbnail: safe base64 PNG decodes to `image`; null & unsafe URLs stay `placeholder` with zero `<img>`.
    const thumbSafe = mediaSection.getByTestId('thumbnail-safe')
    const thumbSafeRoot = thumbSafe.locator('[data-slot="thumbnail"]')
    await expect(thumbSafeRoot).toHaveAttribute('data-thumbnail', 'image')
    await expect(thumbSafe.locator('img[data-slot="thumbnail-image"]')).toHaveCount(1)
    await expect(thumbSafe.locator('img[data-slot="thumbnail-image"]')).not.toHaveAttribute('class', /\binvisible\b/)
    await expect(thumbSafe.getByRole('img', { name: 'Invoice preview', exact: true })).toHaveCount(1)
    const thumbSafeBox = await requireBox(thumbSafeRoot)
    expect(Math.round(thumbSafeBox.width)).toBe(64)
    expect(Math.round(thumbSafeBox.height)).toBe(64)

    const thumbPlaceholder = mediaSection.getByTestId('thumbnail-placeholder')
    await expect(thumbPlaceholder.locator('[data-slot="thumbnail"]')).toHaveAttribute('data-thumbnail', 'placeholder')
    await expect(thumbPlaceholder.locator('img')).toHaveCount(0)
    await expect(thumbPlaceholder.locator('[data-slot="thumbnail"] svg')).toHaveCount(1)

    const thumbUnsafe = mediaSection.getByTestId('thumbnail-unsafe')
    await expect(thumbUnsafe.locator('[data-slot="thumbnail"]')).toHaveAttribute('data-thumbnail', 'placeholder')
    await expect(thumbUnsafe.locator('img')).toHaveCount(0)
  })

  await test.step('DescriptionList values="start" vs "end" and selectable propagation work across DescriptionList, Column and Text', async () => {
    // Start-aligned DescriptionList `data-selectable` matrix + real CSS `user-select` resolution, read through
    // `-webkit-user-select`: WebKit computes the unprefixed property without inheritance, so an inherited value reads `auto`.
    const dlStart = descriptionSection.getByTestId('dl-start').locator('dl')
    await expect(dlStart).toHaveAttribute('data-values', 'start')
    const startValues = dlStart.locator('dd')
    await expect(startValues).toHaveCount(4)
    // A name and its value are written on one line, in the text's face or in the code's.
    for (const at of [0, 1, 2, 3]) {
      expect(Math.abs((await baselineOf(startValues.nth(at))) - (await baselineOf(dlStart.locator('dt').nth(at)))), `value ${at}`).toBeLessThan(0.75)
    }

    await expect(startValues.nth(0)).not.toHaveAttribute('class', /text-end/)
    await expect(startValues.nth(0)).not.toHaveAttribute('data-selectable', /.*/)
    await expect(startValues.nth(0)).toHaveCSS('-webkit-user-select', 'text')

    await expect(startValues.nth(1)).toHaveAttribute('data-selectable', '')
    await expect(startValues.nth(1)).toHaveCSS('-webkit-user-select', 'text')

    await expect(startValues.nth(2)).toHaveAttribute('data-selectable', '')
    await expect(startValues.nth(2)).toHaveCSS('-webkit-user-select', 'text')

    await expect(startValues.nth(3)).toHaveAttribute('data-selectable', 'false')
    await expect(startValues.nth(3)).toHaveCSS('-webkit-user-select', 'none')

    // End-aligned DescriptionList uses `text-end`, `tabular-nums`, and optional `description-note` column.
    const dlEnd = descriptionSection.getByTestId('dl-end').locator('dl')
    await expect(dlEnd).toHaveAttribute('data-values', 'end')
    const firstEndDd = dlEnd.locator('dd').first()
    await expect(firstEndDd).toHaveAttribute('class', /text-end/)
    await expect(firstEndDd).toHaveAttribute('class', /tabular-nums/)
    await expect(firstEndDd).toHaveCSS('font-variant-numeric', 'tabular-nums')
    await expect(dlEnd.locator('[data-slot="description-note"]')).toHaveCount(2)

    // `Column selectable` + `Text` propagation matrix.
    const selCol = descriptionSection.getByTestId('selectable-column')
    const lockedCol = descriptionSection.getByTestId('locked-column')
    await expect(selCol).toHaveAttribute('data-selectable', '')
    await expect(lockedCol).toHaveAttribute('data-selectable', 'false')

    const plainText = selCol.getByText('Plain', { exact: true })
    const copyableText = selCol.getByText('Copyable', { exact: true })
    const lockedText = selCol.getByText('Locked', { exact: true })
    const monoText = selCol.getByText('/etc/hosts', { exact: true })
    const monoLocked = selCol.getByText('LABEL', { exact: true })
    const innerLocked = lockedCol.getByText('Inner locked', { exact: true })

    await expect(plainText).not.toHaveAttribute('data-selectable', /.*/)
    await expect(plainText).toHaveCSS('-webkit-user-select', 'text')
    await expect(copyableText).toHaveAttribute('data-selectable', '')
    await expect(copyableText).toHaveCSS('-webkit-user-select', 'text')
    await expect(lockedText).toHaveAttribute('data-selectable', 'false')
    await expect(lockedText).toHaveCSS('-webkit-user-select', 'none')
    await expect(monoText).toHaveAttribute('data-selectable', '')
    await expect(monoText).toHaveCSS('-webkit-user-select', 'text')
    await expect(monoLocked).toHaveAttribute('data-selectable', 'false')
    await expect(monoLocked).toHaveCSS('-webkit-user-select', 'none')
    await expect(innerLocked).toHaveCSS('-webkit-user-select', 'none')
  })

  await test.step('SettingRow, Badge, Avatar, Logo, Separator, Dot, Count, Metric, FocusCard and PreviewCard work interactively', async () => {
    // SettingRow: Switch toggle, outline Button action, and clickable navigation row.
    const autoSaveInput = settingRowSection.getByRole('switch', { name: 'Auto-save drafts', exact: true })
    await expect(autoSaveInput).not.toBeChecked()
    await autoSaveInput.locator('..').click()
    await expect(autoSaveInput).toBeChecked()
    await expect(telemetry).toContainText('autoSave:true')

    await settingRowSection.getByRole('button', { name: 'Export now', exact: true }).click()
    await expect(telemetry).toContainText('exports:1')

    const cache = settingRowSection.getByRole('button', { name: 'Cache use 32 MB' })
    await cache.press('Enter')
    await expect(settingRowSection.getByText('12 files available offline')).toBeVisible()
    await expect(telemetry).toContainText('advanced:0')
    await settingRowSection.getByRole('button', { name: 'Cache use', exact: true }).press('Space')
    await settingRowSection.getByRole('button', { name: /Advanced storage options/ }).click()
    await expect(telemetry).toContainText('advanced:1')

    // Badges: variants and all 5 status tones.
    const badgesGroup = displaysSection.getByTestId('badges-group')
    for (const tone of ['success', 'warning', 'danger', 'info', 'spot'] as const) {
      await expect(badgesGroup.locator(`[data-slot="badge"][data-tone="${tone}"]`)).toHaveCount(1)
    }
    await expect(badgesGroup.locator('[data-slot="badge"]')).toHaveCount(8)

    // Avatars: initials fallback and size progression (md > sm > xs).
    const avatarsGroup = displaysSection.getByTestId('avatars-group')
    const adaAvatar = avatarsGroup.getByRole('img', { name: 'Ada Lovelace', exact: true })
    const graceAvatar = avatarsGroup.getByRole('img', { name: 'Grace Hopper', exact: true })
    const alanAvatar = avatarsGroup.getByRole('img', { name: 'Alan', exact: true })
    await expect(adaAvatar.locator('[data-slot="avatar-fallback"]')).toHaveText('AL')
    await expect(graceAvatar.locator('[data-slot="avatar-fallback"]')).toHaveText('GH')
    await expect(alanAvatar.locator('[data-slot="avatar-fallback"]')).toHaveText('A')
    const adaBox = await requireBox(adaAvatar)
    const graceBox = await requireBox(graceAvatar)
    const alanBox = await requireBox(alanAvatar)
    expect(adaBox.width).toBeGreaterThan(graceBox.width)
    expect(graceBox.width).toBeGreaterThan(alanBox.width)

    // Logos: loaded sizes (lg > md > sm) and deterministic fallback icon on error without console error.
    const logosGroup = displaysSection.getByTestId('logos-group')
    const smLogo = logosGroup.getByRole('img', { name: 'Acme Cloud Small', exact: true })
    const mdLogo = logosGroup.getByRole('img', { name: 'Acme Cloud Medium', exact: true })
    const lgLogo = logosGroup.getByRole('img', { name: 'Acme Cloud Large', exact: true })
    await expect(smLogo).toHaveAttribute('data-state', 'shown')
    await expect(mdLogo).toHaveAttribute('data-state', 'shown')
    await expect(lgLogo).toHaveAttribute('data-state', 'shown')
    expect((await requireBox(lgLogo)).width).toBeGreaterThan((await requireBox(mdLogo)).width)
    expect((await requireBox(mdLogo)).width).toBeGreaterThan((await requireBox(smLogo)).width)

    const fallbackLogoHost = logosGroup.getByTestId('logo-fallback-host')
    const fallbackLogo = fallbackLogoHost.locator('[data-slot="logo"]')
    await expect(fallbackLogo).toHaveAttribute('data-state', 'shown')
    await logosGroup.getByRole('button', { name: 'Break logo', exact: true }).click()
    await expect(fallbackLogo).toHaveAttribute('data-state', 'failed')
    await expect(fallbackLogo.locator('img')).toHaveCount(0)
    await expect(fallbackLogo.locator('svg')).toHaveCount(1)

    // Separators: semantic hr, decorative hr, labeled center & start, and vertical ToolbarSeparator.
    const separatorsGroup = displaysSection.getByTestId('separators-group')
    await expect(separatorsGroup.locator('hr[data-slot="separator"]')).toHaveCount(2)
    await expect(separatorsGroup.locator('hr[data-slot="separator"][aria-hidden="true"]')).toHaveCount(1)
    await expect(separatorsGroup.locator('[data-slot="separator-label"]')).toHaveCount(2)
    await expect(separatorsGroup.getByRole('separator', { name: 'Today' })).toHaveCount(1)
    await expect(separatorsGroup.getByRole('separator', { name: 'Details' })).toHaveCount(1)
    const verticalSep = separatorsGroup.locator('[data-slot="toolbar-separator"]')
    await expect(verticalSep).toHaveAttribute('role', 'separator')
    await expect(verticalSep).toHaveAttribute('aria-orientation', 'vertical')

    // Dots: 6 tones paired with labels, aria-hidden, 8x8px, distinct status fills.
    const dotsGroup = displaysSection.getByTestId('dots-group')
    const dots = dotsGroup.locator('[data-slot="dot"]')
    await expect(dots).toHaveCount(6)
    const neutralDotBg = await dots.nth(0).evaluate((el) => getComputedStyle(el).backgroundColor)
    const successDotBg = await dots.nth(2).evaluate((el) => getComputedStyle(el).backgroundColor)
    const dangerDotBg = await dots.nth(4).evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(successDotBg).not.toBe(neutralDotBg)
    expect(dangerDotBg).not.toBe(successDotBg)

    // Count: `showZero` renders `'0'` visibly; hidden-zero renders nothing; incrementing updates count & plural label.
    const countGroup = displaysSection.getByTestId('count-group')
    const showZeroCount = countGroup.getByTestId('count-show-zero').locator('[data-slot="count"]')
    await expect(showZeroCount).toBeVisible()
    await expect(showZeroCount).toHaveText('0 items')
    await expect(countGroup.getByTestId('count-hide-zero').locator('[data-slot="count"]')).toHaveCount(0)

    await countGroup.getByRole('button', { name: 'Increment count', exact: true }).click()
    await expect(showZeroCount).toHaveText('1 item')
    await countGroup.getByRole('button', { name: 'Increment count', exact: true }).click()
    await expect(showZeroCount).toHaveText('2 items')
    await expect(telemetry).toContainText('count:2')

    // Metric: formatted `€1000` -> `€2500` immediately with motion off, and interpolates cleanly under Rich motion.
    const metricGroup = displaysSection.getByTestId('metric-group')
    const metricSection = metricGroup.locator('[data-slot="metric"]')
    const metricCount = metricSection.locator('[data-slot="count"]')
    const delta = metricSection.locator('[data-slot="metric-delta"]')
    await expect(metricCount).toHaveText('€1000')
    // A label cut by a narrow card opens in place with the keyboard, and shows the whole of it under the pointer.
    const metricLabel = metricSection.locator('[data-slot="metric-label"]')
    const labelText = (await metricLabel.textContent())!
    await expect(metricLabel).toHaveAttribute('title', labelText)
    await expect(metricLabel).not.toHaveAttribute('tabindex', '0')
    await metricLabel.evaluate((el) => { el.textContent = 'Durchschnittlicher Bestellwert der wiederkehrenden Kundschaft '.repeat(8) })
    await expect(metricLabel).toHaveAttribute('tabindex', '0')
    await metricLabel.focus()
    await expect(metricLabel).toHaveCSS('white-space', 'normal')
    expect(await metricLabel.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
    await metricLabel.blur()
    await metricLabel.evaluate((el, text) => { el.textContent = text }, labelText)
    await expect(metricLabel).not.toHaveAttribute('tabindex', '0')
    await expect(metricCount).toHaveCSS('font-variant-numeric', 'tabular-nums')
    expect(await metricSection.evaluate((el) => el.closest('[data-slot="card"]') === null)).toBe(true)
    // A chip like any other: the change has the corners the theme gives a Badge.
    const chipCorner = await badgesGroup.locator('[data-slot="badge"]').first().evaluate((el) => getComputedStyle(el).borderRadius)
    await expect(delta).toHaveCSS('border-radius', chipCorner)

    await metricGroup.getByRole('button', { name: 'Bump revenue', exact: true }).click()
    await expect(metricCount).toHaveText('€2500')
    await expect(delta).toContainText('+25%')
    await expect(delta.locator('[data-slot="sliding-digits"]')).toHaveCount(0)
    await expect(telemetry).toContainText('revenue:2500')

    // Exercise live `interpolate` under Rich motion and confirm exact target settlement, then restore motion off.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await expect(delta.locator('[data-slot="sliding-digits"]')).toHaveText('25%')
    await metricGroup.getByRole('button', { name: 'Reset revenue', exact: true }).click()
    await expect(delta).toContainText('+12%')
    await expect(delta.locator('[data-digit]')).toHaveCount(2)
    await expect(metricCount).toHaveText('€1000', { timeout: 2000 })
    await metricGroup.getByRole('button', { name: 'Bump revenue', exact: true }).click()
    await expect(metricCount).toHaveText('€2500', { timeout: 2000 })
    await setBenchState(page, { motion: 'off' })
    await expect(delta.locator('[data-slot="sliding-digits"]')).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // FocusCard: outside any outer `Card` (R4), interactive primary + outline actions update live.
    const focusCard = featuredCardsSection.locator('[data-slot="focus-card"]')
    expect(await focusCard.evaluate((el) => el.closest('[data-slot="card"]') === null)).toBe(true)
    await expect(focusCard.locator('[data-slot="focus-card-badge"]')).toHaveText('25:00')
    // Its silk is a decoration that falls from the end side: out of the way of the pointer, of the reader and of the title.
    const silk = focusCard.locator('[data-slot="focus-card-silk"]')
    await expect(silk).toHaveAttribute('aria-hidden', 'true')
    await expect(silk).toHaveCSS('pointer-events', 'none')
    const reach = await focusCard.evaluate((el) => {
      const card = el.getBoundingClientRect()
      const end = el.querySelector('[data-slot="silk-stage-end"]')!.getBoundingClientRect()
      return { start: end.left - card.left, end: card.right - end.right, width: card.width }
    })
    expect(reach.end).toBeLessThanOrEqual(1)
    expect(reach.start).toBeGreaterThan(reach.width / 3)
    const startFocusBtn = focusCard.getByRole('button', { name: 'Start focus', exact: true })
    await startFocusBtn.click()
    const pauseFocusBtn = focusCard.getByRole('button', { name: 'Pause focus', exact: true })
    await expect(pauseFocusBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(focusCard.locator('[data-slot="focus-card-badge"]')).toHaveText('24:59')
    await expect(telemetry).toContainText('focus:running')

    await focusCard.getByRole('button', { name: 'Skip', exact: true }).click()
    await expect(telemetry).toContainText('skips:1')

    // A lead row: the title of a focus card, with the row's own control beside its first line.
    const lead = stage.getByTestId('lead-card-section')
    const leadTitle = lead.locator('[data-slot="item-row-title"]')
    const [leadSize, cardTitleSize] = await Promise.all([leadTitle, focusCard.locator('[data-slot="focus-card-title"]')].map((title) => title.evaluate((el) => getComputedStyle(el).fontSize)))
    expect(leadSize).toBe(cardTitleSize)
    const line = await leadTitle.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight))
    // At every density: the room over the words of a lead row stays 8px, or its control would leave their first line.
    for (const density of ['compact', 'large', 'normal'] as const) {
      await setDensity(page, density)
      const [tick, words] = await Promise.all([requireBox(lead.locator('[data-slot="item-row-control"] [data-slot="checkbox"]')), requireBox(leadTitle)])
      expect(Math.abs(tick.y + tick.height / 2 - (words.y + line / 2)), density).toBeLessThanOrEqual(3)
    }
    // An action drawn as its icon alone keeps its name.
    const timer = lead.getByRole('button', { name: 'Start the timer', exact: true })
    await expect(timer).toHaveText('')
    const timerBox = await requireBox(timer)
    expect(Math.abs(timerBox.width - timerBox.height)).toBeLessThanOrEqual(1)

    // PreviewCard: outside any outer `Card` (R4), inert preview stage, clickable button & link cards.
    const previewButtonCard = featuredCardsSection.getByTestId('preview-card-button')
    const previewLinkCard = featuredCardsSection.getByTestId('preview-card-link')
    expect(await previewButtonCard.evaluate((el) => el.closest('[data-slot="card"]') === null)).toBe(true)
    const previewStage = previewButtonCard.locator('[data-slot="preview-card-stage"]')
    await expect(previewStage).toHaveAttribute('aria-hidden', 'true')
    await expect(previewStage).toHaveAttribute('inert', '')
    await expect(previewStage).toHaveAttribute('data-primary-free', '')
    await expect(previewStage).toHaveAttribute('data-surface-free', '')

    await previewButtonCard.getByRole('button', { name: /Journal layout/ }).click()
    await expect(telemetry).toContainText('preview:1')
    await expect(previewLinkCard.getByRole('link', { name: /Release board/ })).toHaveAttribute('href', '#preview-board')
  })

  await test.step('resizing across [720, 360, 240], RTL geometry and light/dark audits preserve state cleanly', async () => {
    // At 240px narrow width, `SettingRow` wraps its button control below its words without overflowing.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const exportBtn = settingRowSection.getByRole('button', { name: 'Export now', exact: true })
    const exportRow = exportBtn.locator('xpath=ancestor::*[@data-slot="setting-row"]')
    const exportWords = exportRow.locator('[data-slot="setting-row-words"]')
    const wordsBox = await requireBox(exportWords)
    const btnBox = await requireBox(exportBtn)
    expect(btnBox.y).toBeGreaterThanOrEqual(wordsBox.y + wordsBox.height - 2)
    await setStageWidth(page, null)

    // In RTL, `Card mediaSide="start"` places the picture flush against the card's right edge.
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await expect(cardsSection.getByTestId('card-linked').locator('[data-slot="card-chevron"]')).toHaveCSS('rotate', '180deg')
    await expect(cardsSection.getByTestId('card-expandable').locator('[data-slot="card-chevron"]')).toHaveCSS('rotate', '90deg')
    await expect(settingRowSection.locator('button[data-slot="setting-row"] [data-icon="chevron"] svg')).toHaveCSS('rotate', '180deg')
    const mediaStart = cardsSection.getByTestId('card-media-start')
    const rtlCardBox = await requireBox(mediaStart)
    const rtlPicBox = await requireBox(mediaStart.locator('[data-slot="picture"]'))
    expect(Math.abs(rtlPicBox.x + rtlPicBox.width - (rtlCardBox.x + rtlCardBox.width))).toBeLessThanOrEqual(1.5)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    // Full responsive sweep across desktop/tablet/phone viewports, [720, 360, 240], light, dark and RTL audits.
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('lunch:2')
        await expect(cardsSection.getByTestId('card-expandable').getByRole('button', { name: 'Mobile redesign', exact: true })).toHaveAttribute('aria-expanded', 'true')
        await expect(settingRowSection.getByRole('switch', { name: 'Auto-save drafts', exact: true })).toBeChecked()
        await expect(displaysSection.getByTestId('metric-group').locator('[data-slot="count"]')).toHaveText('€2500')
        await expect(featuredCardsSection.getByRole('button', { name: 'Pause focus', exact: true })).toHaveAttribute('aria-pressed', 'true')
      },
    })
  })

  assertNoErrors()
})

test.describe('Card and surface components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, touch spotlight off, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'card')
    const telemetry = stage.getByTestId('card-telemetry')
    const cardsSection = stage.getByTestId('cards-section')
    const mediaSection = stage.getByTestId('media-section')
    const settingRowSection = stage.getByTestId('setting-row-section')
    const displaysSection = stage.getByTestId('displays-section')
    const featuredCardsSection = stage.getByTestId('featured-cards-section')

    await expect(cardsSection.getByTestId('card-clickable').locator('[data-slot="card-chevron"]')).toBeVisible()
    // Enable Rich motion briefly to verify pointer spotlight stays OFF on coarse touch interactions.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    const expandableCard = cardsSection.getByTestId('card-expandable')
    await expect(expandableCard).toHaveAttribute('data-spotlight', '')

    await expandableCard.scrollIntoViewIfNeeded()
    await waitFrames(page, 2)
    const touchRect = await expandableCard.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top }
    })
    await expandableCard.evaluate(
      (el, pt) => {
        el.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: pt.x, clientY: pt.y, bubbles: true }))
      },
      { x: Math.round(touchRect.left + 32), y: Math.round(touchRect.top + 24) },
    )
    await expect(expandableCard).not.toHaveAttribute('data-spotlight-active', /.*/)

    // Tap expandable card trigger -> expands cleanly without turning on touch spotlight.
    const expandTrigger = expandableCard.getByRole('button', { name: 'Mobile redesign', exact: true })
    await expandTrigger.tap()
    await expect(expandTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(expandableCard).not.toHaveAttribute('data-spotlight-active', /.*/)
    await expandableCard.getByRole('button', { name: 'Mark task done', exact: true }).tap()
    await expect(telemetry).toContainText('taskDone:1')

    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // Tap interactive Card, SettingRow Switch/Button/Row, FocusCard, and PreviewCard.
    await cardsSection.getByTestId('card-clickable').getByRole('button', { name: 'Lunch', exact: true }).tap()
    await expect(telemetry).toContainText('lunch:1')

    const autoSaveInput = settingRowSection.getByRole('switch', { name: 'Auto-save drafts', exact: true })
    await autoSaveInput.locator('..').tap()
    await expect(autoSaveInput).toBeChecked()

    await settingRowSection.getByRole('button', { name: 'Export now', exact: true }).tap()
    await expect(telemetry).toContainText('exports:1')

    await settingRowSection.getByRole('button', { name: /Advanced storage options/ }).tap()
    await expect(telemetry).toContainText('advanced:1')

    await featuredCardsSection.getByRole('button', { name: 'Start focus', exact: true }).tap()
    await expect(telemetry).toContainText('focus:running')

    await featuredCardsSection.getByTestId('preview-card-button').getByRole('button', { name: /Journal layout/ }).tap()
    await expect(telemetry).toContainText('preview:1')

    // Verify 44px touch targets, zero overflow, and clean mobile audit in light, dark, and RTL.
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(mediaSection, 44)
    await expectTouchTargets(displaysSection, 44)
    await expectTouchTargets(featuredCardsSection, 44)
    await expectCardAndSettingTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(mediaSection, 44)
    await expectTouchTargets(displaysSection, 44)
    await expectTouchTargets(featuredCardsSection, 44)
    await expectCardAndSettingTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
