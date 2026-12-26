// Per-component Playwright E2E suite for `EmojiPicker` (popover + inline, flexible Emoji & Sigrid Icon sets,
// search/categories/skin tones/icon colours, 2D keyboard navigation, Web Audio cues, live resizing, RTL, and auditPage).
import { expect, test } from 'playwright/test'
import {
  contrastOf,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  getAudioSpy,
  installAudioSpy,
  openBench,
  resetAudioSpy,
  setBenchState,
  setStageWidth,
  waitFrames,
} from '../helpers/component-contract'

test('EmojiPicker behavior, flexible emoji/icon sets, keyboard, sound, resizing and adaptivity', async ({ page }) => {
  await installAudioSpy(page)
  const { stage, assertNoErrors, audioRequests } = await openBench(page, 'emoji-picker', { sound: true })
  await setBenchState(page, { sound: { enabled: true, respectReducedMotion: false } })
  const telemetry = stage.getByTestId('emoji-picker-telemetry')
  const trigger = stage.getByRole('button', { name: 'Symbol mark', exact: true })
  const popup = page.locator('[data-slot="emoji-picker-content"]')

  await test.step('the button says its label and the mark chosen, whatever gives the label', async () => {
    await expect(trigger).toHaveAccessibleDescription('Rocket')
    const folder = stage.getByRole('button', { name: 'Folder mark', exact: true })
    await expect(folder).toHaveAccessibleDescription('Choose an emoji')
  })

  await test.step('opens popover, auto-focuses search, filters bilingual terms, handles empty state, and commits via keyboard', async () => {
    await trigger.click()
    await expect(popup).toBeVisible()
    const search = popup.getByRole('combobox')
    await expect(search).toBeFocused()

    // Virtualized grid mounts only the visible viewport + overscan rows (not all 372 emojis)
    const mountedOptions = await popup.locator('[data-slot="emoji-picker-emoji"]').count()
    expect(mountedOptions).toBeGreaterThan(20)
    expect(mountedOptions).toBeLessThan(160)

    // Search Italian keyword + natural phrase + 1-edit typo -> finds matching emoji/icon
    await search.fill('fuoco')
    const fireOption = popup.getByRole('option', { name: 'Fire', exact: true })
    await expect(fireOption).toBeVisible()
    // The cell under the pointer or the arrows is as visible in dark as the highlighted row of a menu.
    await setBenchState(page, { scheme: 'dark' })
    await fireOption.hover()
    await waitFrames(page, 2)
    const [cell, sheet] = await Promise.all([fireOption, popup].map((part) => part.evaluate((el) => getComputedStyle(el).backgroundColor)))
    expect(await contrastOf(page, cell!, sheet!)).toBeGreaterThan(1.1)
    await setBenchState(page, { scheme: 'light' })

    await search.fill('fuco')
    await expect(fireOption).toBeVisible()

    await search.fill('mettere da parte i soldi')
    await expect(popup.getByRole('option', { name: 'Piggy bank', exact: true })).toBeVisible()

    await search.fill('qualcosa per festeggiare')
    await expect(popup.getByRole('option', { name: 'Party popper' }).first()).toBeVisible()

    // Empty state on unmatched query + live count announcement
    await search.fill('zzznomatch')
    await expect(popup.getByText('Nothing found')).toBeVisible()

    // Clear search button restores items and returns focus to search
    await popup.getByRole('button', { name: 'Clear search' }).click()
    await expect(search).toHaveValue('')
    await expect(search).toBeFocused()

    // ArrowDown enters grid, Enter commits first item and closes popover returning focus
    await resetAudioSpy(page)
    await search.fill(':rocket:')
    await search.press('ArrowDown')
    await search.press('Enter')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(telemetry).toContainText('count:1')

    // Real procedural Web Audio cue fired on pick with zero static audio file requests
    const audio = await getAudioSpy(page)
    expect(audio.oscillatorsStarted + audio.buffersStarted).toBeGreaterThan(0)
    expect(audioRequests).toEqual([])
  })

  await test.step('switches flexibly between Emojis and Sigrid Icons sets, picks an icon and colour, and supports Shift+Enter keep-open', async () => {
    await trigger.click()
    await expect(popup).toBeVisible()

    // Switch from Emojis tab to Icons tab via WAI-ARIA keyboard ArrowRight on tablist
    const emojisTab = popup.getByRole('tab', { name: 'Emojis', exact: true })
    const iconsTab = popup.getByRole('tab', { name: 'Icons', exact: true })
    await emojisTab.focus()
    await emojisTab.press('ArrowRight')
    await expect(iconsTab).toHaveAttribute('aria-selected', 'true')
    await expect(iconsTab).toBeFocused()

    // Search inside Sigrid Icon set and verify icon colour picker renders
    const search = popup.getByRole('combobox')
    await search.fill('folder')
    await expect(search).toHaveValue('folder')
    const folderOption = popup.getByRole('option', { name: 'Folder', exact: true })
    await expect(folderOption).toBeVisible()
    await expect(folderOption).toHaveAttribute('data-kind', 'icon')

    // Change icon colour via footer colour dropdown without dismissing outer popover
    const colorBtn = popup.getByRole('button', { name: 'Icon colour' })
    await expect(colorBtn).toBeVisible()
    await colorBtn.click()
    const menuItems = page.getByRole('menuitemradio')
    await expect(menuItems.first()).toBeVisible()
    await menuItems.nth(1).click()
    await expect(menuItems.first()).toBeHidden()
    await expect(popup).toBeVisible()

    // Shift+Enter selects without closing the popover
    await page.mouse.move(0, 0)
    await search.focus()
    await search.press('ArrowDown')
    await search.press('Shift+Enter')
    await expect(popup).toBeVisible()
    await expect(telemetry).toContainText('mark:folder')

    // Escape closes popover and returns focus to trigger
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  await test.step('skin tone dropdown updates emoji glyph without closing popover and category tabs jump cleanly', async () => {
    await trigger.click()
    await expect(popup).toBeVisible()

    // Switch back to Emojis tab
    await popup.getByRole('tab', { name: 'Emojis', exact: true }).click()

    // Select skin tone Medium (index 3) via dropdown menu; first verify Escape closes ONLY the dropdown menu
    const toneBtn = popup.locator('[data-slot="emoji-picker-skin-tone"]')
    await toneBtn.click()
    await expect(page.getByRole('menuitemradio').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menuitemradio').first()).toBeHidden()
    await expect(popup).toBeVisible()

    await toneBtn.click()
    await page.getByRole('menuitemradio', { name: /Medium$/ }).click()
    await expect(popup).toBeVisible()
    await expect(toneBtn).toHaveAttribute('aria-label', 'Skin tone: Medium')

    // Jump to Objects category tab WHILE a search query is active -> clears search AND scrolls to Objects
    const search = popup.getByRole('combobox')
    await search.fill('fuoco')
    const objectsTab = popup.getByRole('tab', { name: 'Objects', exact: true })
    await objectsTab.click()
    await expect(search).toHaveValue('')
    await expect(objectsTab).toHaveAttribute('aria-selected', 'true')
    const scrolledTop = await popup.locator('[data-slot="emoji-picker-list"]').evaluate((el) => el.scrollTop)
    expect(scrolledTop).toBeGreaterThan(0)

    // The icon alone does not say its category: the arrows show the name of the tab they reach.
    await page.mouse.move(5, 5)
    await objectsTab.focus()
    await page.keyboard.press('Home')
    const firstTab = popup.locator('[data-slot="emoji-picker-category"]').first()
    await expect(firstTab).toBeFocused()
    await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText((await firstTab.getAttribute('aria-label'))!)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
    await expect(popup).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
  })

  await test.step('nested Dialog + EmojiPicker Escape closes layers strictly LIFO (picker first, then dialog)', async () => {
    await stage.getByRole('button', { name: 'Open dialog with picker' }).click()
    const dialog = page.getByRole('dialog', { name: 'Dialog picker test' })
    await expect(dialog).toBeVisible()

    await dialog.getByRole('button', { name: 'Dialog emoji picker' }).click()
    await expect(popup).toBeVisible()

    // First Escape closes ONLY the EmojiPicker popover, leaving Dialog open
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()
    await expect(dialog).toBeVisible()

    // Second Escape closes the Dialog
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  await test.step('returnFocus, portal escape from overflow:hidden, custom workspace items, disabled/invalid, and async retry work cleanly', async () => {
    // Custom workspace set + returnFocus to Composer field
    const composer = stage.getByRole('textbox', { name: 'Composer field' })
    await stage.getByRole('button', { name: 'Insert symbol' }).click()
    await expect(popup).toBeVisible()
    await popup.getByRole('option', { name: 'Ship it', exact: true }).click()
    await expect(popup).toBeHidden()
    await expect(composer).toHaveValue(':shipit:')
    await expect(composer).toBeFocused()

    // Portal escapes overflow:hidden container
    await stage.getByRole('button', { name: 'Clipped host picker' }).click()
    await expect(popup).toBeVisible()
    const inHost = await stage
      .getByTestId('overflow-box')
      .evaluate((host, el) => host.contains(el), await popup.elementHandle())
    expect(inHost).toBe(false)
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()

    // Async loadData fails on first open and recovers cleanly on Retry
    await stage.getByRole('button', { name: 'Async retry picker' }).click()
    await expect(popup).toBeVisible()
    await expect(popup.getByText('Could not load symbols')).toBeVisible()
    await popup.getByRole('button', { name: 'Retry' }).click()
    await expect(popup.getByRole('option', { name: 'Fire', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()

    // Pluggable async `search` prop (e.g. potion-8M / external embeddings) resolves cleanly
    await stage.getByRole('button', { name: 'Custom semantic search picker' }).click()
    await expect(popup).toBeVisible()
    await popup.getByRole('combobox').fill('vector-rocket')
    await expect(popup.getByRole('option', { name: 'Rocket', exact: true }).first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(popup).toBeHidden()

    // Disabled and invalid states
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()
    await expect(trigger).toHaveAttribute('aria-invalid', 'true')
    await stage.getByRole('button', { name: 'Toggle invalid' }).click()

    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(trigger).toBeDisabled()
    await stage.getByRole('button', { name: 'Toggle disabled' }).click()
    await expect(trigger).toBeEnabled()
  })

  await test.step('offline EmojiProvider packs render Fluent Flat, tintable High Contrast mask, 64px Fluent 3D WebP, Noto, and Blobmoji', async () => {
    const inlinePanel = stage.locator('[data-slot="emoji-picker-panel"]').first()

    // Fluent Flat SVG
    await stage.getByRole('button', { name: 'Pack: fluent-flat', exact: true }).click()
    await expect(telemetry).toContainText('pack:fluent-flat')
    const flatImg = inlinePanel.locator('[data-slot="emoji-picker-asset"][data-emoji-pack="fluent-flat"]').first()
    await expect(flatImg).toBeVisible()
    expect(await flatImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)

    // Fluent High Contrast monochrome tintable mask + footer colour picker enabled + skin-tone fallback stays monochrome
    await stage.getByRole('button', { name: 'Pack: fluent-hc', exact: true }).click()
    await expect(telemetry).toContainText('pack:fluent-hc')
    const hcMask = inlinePanel.locator('[data-slot="emoji-picker-mask"][data-emoji-pack="fluent-hc"]').first()
    await expect(hcMask).toBeVisible()
    await expect(inlinePanel.getByRole('button', { name: 'Icon colour' })).toBeVisible()
    const inlineSearch = inlinePanel.getByRole('combobox')
    await inlineSearch.fill('thumbs_up')
    await expect(inlinePanel.locator('[data-slot="emoji-picker-mask"][data-emoji-pack="fluent-hc"]').first()).toBeVisible()
    await inlineSearch.fill('')

    // Fluent 3D 64px WebP
    await stage.getByRole('button', { name: 'Pack: fluent-3d', exact: true }).click()
    await expect(telemetry).toContainText('pack:fluent-3d')
    const webpImg = inlinePanel.locator('[data-slot="emoji-picker-asset"][data-emoji-pack="fluent-3d"]').first()
    await expect(webpImg).toBeVisible()
    expect(await webpImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth === 64)).toBe(true)

    // Noto SVG (including cleaned 1f680 Rocket) + Blobmoji SVG (including cleaned 1f4af Hundred Points)
    await stage.getByRole('button', { name: 'Pack: noto', exact: true }).click()
    await expect(telemetry).toContainText('pack:noto')
    await inlineSearch.fill(':rocket:')
    const notoRocket = inlinePanel.locator('[data-slot="emoji-picker-asset"][data-emoji-pack="noto"]').first()
    await expect(notoRocket).toBeVisible()
    expect(await notoRocket.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)

    await stage.getByRole('button', { name: 'Pack: blobmoji', exact: true }).click()
    await expect(telemetry).toContainText('pack:blobmoji')
    await inlineSearch.fill(':100:')
    const blob100 = inlinePanel.locator('[data-slot="emoji-picker-asset"][data-emoji-pack="blobmoji"]').first()
    await expect(blob100).toBeVisible()
    expect(await blob100.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
    await inlineSearch.fill('')

    // Switch back to Fluent Flat for responsive/audit checks
    await stage.getByRole('button', { name: 'Pack: fluent-flat', exact: true }).click()
    await expect(telemetry).toContainText('pack:fluent-flat')
  })

  await test.step('live container resizing clamps columns cleanly without horizontal overflow and restores on expansion', async () => {
    const inlinePanel = stage.locator('[data-slot="emoji-picker-panel"]').first()
    await setStageWidth(page, 240)
    await waitFrames(page, 3)
    await expectNoHorizontalOverflow(stage)
    const narrowCols = await inlinePanel.evaluate((el) => getComputedStyle(el).getPropertyValue('--emoji-picker-columns').trim())
    expect(Number(narrowCols)).toBeLessThan(8)

    await setStageWidth(page, 420)
    await waitFrames(page, 3)
    await expectNoHorizontalOverflow(stage)
    const wideCols = await inlinePanel.evaluate((el) => getComputedStyle(el).getPropertyValue('--emoji-picker-columns').trim())
    expect(Number(wideCols)).toBe(8)
  })

  await test.step('passes RTL mirroring, responsive sweep (390px/1440px, light/dark), and Sigrid auditPage', async () => {
    await setStageWidth(page, null)
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page)

    await setBenchState(page, { dir: 'ltr' })
    await expectResponsiveSweep(page, stage)
    assertNoErrors()
  })
})
