// Per-component Playwright E2E suite for Batch 8E (`AttachmentsSection`, `AttachmentMarks`, `AttachmentViewer`,
// `FileDrop`, `VoiceRecorder`, `TurntablePlayer`, `Dictation`, `Transcript`).
// Supersedes UI assertions from `test/voice.test.tsx`, `test/browser/assemblies.spec.ts` (TurntablePlayer &
// VoiceRecorder responsive metrics), and `test/browser/narrow-previews.spec.ts` (AttachmentsSection narrow phone flow),
// with zero external network fetches, container resizing `[720, 360, 240]`, light/dark, `dir="rtl"`, touch mobile, and `auditPage`.
import { expect, test, type Locator, type Page } from 'playwright/test'
import {
  escapeLayer,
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

function clippedButtons(container: Locator) {
  return container.evaluate((node) => {
    const bounds = node.getBoundingClientRect()
    return [...node.querySelectorAll('button')]
      .filter((button) => {
        const style = getComputedStyle(button)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        const rect = button.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return false
        return rect.left < bounds.left - 0.5 || rect.right > bounds.right + 0.5
      })
      .map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim())
  })
}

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

async function measureTurntable(player: Locator) {
  return player.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const header = node.querySelector('[data-slot="turntable-player-header"]')?.getBoundingClientRect()
    const rpm = node.querySelector('[data-slot="turntable-player-rpm"]')?.getBoundingClientRect()
    const platter = node.querySelector('[data-slot="turntable-player-platter"]')?.getBoundingClientRect()
    const controls = node.querySelector('[data-slot="turntable-player-controls"]')?.getBoundingClientRect()
    const scrubber = node.querySelector('[data-slot="turntable-player-scrubber"]')?.getBoundingClientRect()
    return {
      height: Math.round(box.height),
      platterSize: Math.round(platter?.width ?? 0),
      overflow: node.scrollWidth - node.clientWidth,
      fitsViewport: box.right <= window.innerWidth + 1,
      headerWithRpm: Boolean(header && rpm && Math.abs(header.top - rpm.top) <= 6),
      controlsAboveScrubber: Boolean(controls && scrubber && controls.bottom <= scrubber.top + 4),
      controlsRightAligned: Boolean(controls && scrubber && Math.abs(controls.right - scrubber.right) <= 4),
      controlsBelowScrubber: Boolean(controls && scrubber && controls.top >= scrubber.bottom - 2),
    }
  })
}

async function measureCompactVoiceRecorder(recorder: Locator) {
  return recorder.evaluate((node) => {
    const box = node.getBoundingClientRect()
    const discard = node.querySelector('[data-action="discard"]')?.getBoundingClientRect()
    const send = node.querySelector('[data-action="send"]')?.getBoundingClientRect()
    const wave = node.querySelector('[data-slot="voice-recorder-wave"]')?.getBoundingClientRect()
    return {
      overflow: node.scrollWidth - node.clientWidth,
      fitsViewport: box.right <= window.innerWidth + 1,
      sameRow: Boolean(discard && send && Math.abs(discard.top - send.top) <= 1),
      equalWidth: Boolean(discard && send && Math.abs(discard.width - send.width) <= 2),
      wideWave: Boolean(wave && wave.width >= 200),
      nonOverlapping: Boolean(discard && send && discard.right <= send.left + 1),
    }
  })
}

function trackExternalRequests(page: Page): string[] {
  const externalRequests: string[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return
    const { hostname, pathname } = new URL(url)
    const isLocal = hostname === '127.0.0.1' || hostname === 'localhost'
    const isMediaAsset = /\.(png|jpe?g|webp|avif|gif|wav|mp3|ogg|flac)$/i.test(pathname)
    if (!isLocal || isMediaAsset) externalRequests.push(url)
  })
  return externalRequests
}

test('AttachmentsSection, AttachmentMarks, AttachmentViewer, FileDrop, Transcript, Dictation, TurntablePlayer and VoiceRecorder behavior, localization, RTL and resizing', async ({ page }) => {
  const externalRequests = trackExternalRequests(page)
  const { stage, audioRequests, assertNoErrors } = await openBench(page, 'attachments-voice')
  const telemetry = stage.getByTestId('av-telemetry')

  const attachmentsSection = stage.getByTestId('attachments-section')
  const marksSection = stage.getByTestId('attachment-marks-section')
  const viewerSection = stage.getByTestId('attachment-viewer-section')
  const fileDropSection = stage.getByTestId('file-drop-section')
  const transcriptSection = stage.getByTestId('transcript-section')
  const dictationSection = stage.getByTestId('dictation-section')
  const turntableSection = stage.getByTestId('turntable-section')
  const voiceSection = stage.getByTestId('voice-recorder-section')
  const italianSection = stage.getByTestId('italian-locale-section')

  await test.step('AttachmentsSection handles file/link attach, refusal notices, upload error preview -> image, and Retry/Remove focus return on narrow viewports', async () => {
    const list = attachmentsSection.getByRole('list', { name: 'Attachments', exact: true })
    await expect(list.getByRole('listitem')).toHaveCount(2)
    // Link href is displayed as plain text, never as a clickable `<a>`.
    await expect(list.locator('a')).toHaveCount(0)
    await expect(list).toContainText('https://example.com/specs')

    // Choosing a valid file appends it; choosing an over-limit file (> 1 MB) announces an over-limit status notice.
    const fileInput = attachmentsSection.locator('[data-slot="file-upload"] input[type="file"]')
    await fileInput.setInputFiles({
      name: 'agenda.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Meeting agenda'),
    })
    await expect(list.getByRole('listitem')).toHaveCount(3)
    await expect(list).toContainText('agenda.txt')
    await expect(telemetry).toContainText('attAttached:files:1')

    await fileInput.setInputFiles({
      name: 'archive.bin',
      mimeType: 'application/octet-stream',
      buffer: Buffer.alloc(1024 * 1024 + 64, 1),
    })
    const statusNotice = attachmentsSection.getByRole('status')
    await expect(statusNotice).toContainText('“archive.bin” is over the limit of 1 MB: it was not added.')

    // Typing an invalid URL warns; typing a bare host normalizes via `typedUrl` to https:// and adds a link item.
    const linkInput = attachmentsSection.getByRole('textbox', { name: 'Link', exact: true })
    const addLinkBtn = attachmentsSection.getByRole('button', { name: 'Add link', exact: true })
    expect((await addLinkBtn.boundingBox())!.height).toBe((await linkInput.boundingBox())!.height)
    await expect(addLinkBtn).toBeDisabled()
    await linkInput.fill('not a url')
    await expect(addLinkBtn).toBeEnabled()
    await addLinkBtn.click()
    await expect(statusNotice).toContainText('Type a web address, for example https://example.com')

    await linkInput.fill('example.com/brief')
    await addLinkBtn.click()
    await expect(linkInput).toHaveValue('')
    await expect(list).toContainText('https://example.com/brief')
    await expect(telemetry).toContainText('attAttached:link:https://example.com/brief')

    // Dropping plain text onto the upload zone displays the neutral text refusal notice.
    await attachmentsSection.locator('[data-slot="file-upload"]').evaluate((zone) => {
      const dt = new DataTransfer()
      dt.setData('text/plain', 'Plain clipboard snippet')
      zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }))
    })
    await expect(statusNotice).toContainText('Files and links are added here: text is not an attachment.')

    // Supersede `narrow-previews.spec.ts`: upload error with blurred preview -> Retry focus return + full image -> Remove focus return.
    await page.setViewportSize({ width: 320, height: 760 })
    await waitFrames(page, 2)
    await attachmentsSection.getByRole('button', { name: 'Simulate upload error', exact: true }).click()

    const cover = list.getByRole('listitem').filter({ hasText: 'Cover photo.jpg' })
    const title = cover.getByText('Cover photo.jpg', { exact: true })
    const error = cover.getByText('Upload failed', { exact: true })
    const retry = cover.getByRole('button', { name: 'Try again: Cover photo.jpg' })
    const remove = cover.getByRole('button', { name: 'Remove: Cover photo.jpg' })
    const thumbnail = cover.locator('[data-slot="thumbnail"]')
    const blurred = thumbnail.locator('[data-slot="thumbnail-preview"]')

    await expect(thumbnail).toHaveAttribute('data-thumbnail', 'preview')
    await expect(blurred).toBeVisible()
    await expect(thumbnail.locator('svg')).toHaveCount(0)
    await expect(title).toBeVisible()
    await expect(error).toBeVisible()
    expect(await title.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    const waiting = await requireBox(thumbnail)
    expect(waiting).toMatchObject({ width: 64, height: 64 })
    expect((await requireBox(retry)).y).toBeGreaterThanOrEqual(waiting.y + waiting.height)
    await expect.poll(() => clippedButtons(cover)).toEqual([])

    await retry.press('Enter')
    await expect(remove).toBeFocused()
    await expect(thumbnail).toHaveAttribute('data-thumbnail', 'image')
    await expect(thumbnail.locator('[data-slot="thumbnail-image"]')).toBeVisible()
    await expect(blurred).toHaveCount(0)
    expect(await requireBox(thumbnail)).toMatchObject({ width: waiting.width, height: waiting.height })

    await remove.press('Enter')
    await expect(cover).toHaveCount(0)
    await expect(list.getByRole('button', { name: 'Remove: Meeting notes.pdf' })).toBeFocused()

    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)
    await attachmentsSection.getByRole('button', { name: 'Reset attachments', exact: true }).click()
    await expect(list.getByRole('listitem')).toHaveCount(2)
  })

  await test.step('AttachmentMarks renders single-kind glyphs, mixed paperclip icon, hides zero counts, and updates live', async () => {
    await marksSection.scrollIntoViewIfNeeded()

    const singleFile = marksSection.getByTestId('marks-single-file').getByRole('img', { name: '1 attachment' })
    const arrayLinks = marksSection.getByTestId('marks-array-links').getByRole('img', { name: '2 attachments' })
    const singleEmail = marksSection.getByTestId('marks-single-email').getByRole('img', { name: '4 attachments' })
    const mixed = marksSection.getByTestId('marks-mixed').getByRole('img', { name: '3 attachments' })

    await expect(singleFile).toHaveText('1')
    await expect(arrayLinks).toHaveText('2')
    await expect(singleEmail).toHaveText('4')
    await expect(mixed).toHaveText('3')
    await expect(marksSection.getByTestId('marks-zero').getByRole('img')).toHaveCount(0)

    const fileSvg = await singleFile.locator('svg').innerHTML()
    const linkSvg = await arrayLinks.locator('svg').innerHTML()
    const emailSvg = await singleEmail.locator('svg').innerHTML()
    const mixedSvg = await mixed.locator('svg').innerHTML()
    expect(fileSvg).not.toBe(linkSvg)
    expect(fileSvg).not.toBe(emailSvg)
    expect(fileSvg).not.toBe(mixedSvg)
    expect(linkSvg).not.toBe(mixedSvg)

    const liveHost = marksSection.getByTestId('marks-live')
    await expect(liveHost.getByRole('img')).toHaveCount(0)
    await marksSection.getByRole('button', { name: 'Add file mark', exact: true }).click()
    await expect(liveHost.getByRole('img', { name: '1 attachment' })).toHaveText('1')
    expect(await liveHost.locator('svg').innerHTML()).toBe(fileSvg)

    await marksSection.getByRole('button', { name: 'Add link mark', exact: true }).click()
    await expect(liveHost.getByRole('img', { name: '2 attachments' })).toHaveText('2')
    expect(await liveHost.locator('svg').innerHTML()).toBe(mixedSvg)

    await marksSection.getByRole('button', { name: 'Clear marks', exact: true }).click()
    await expect(liveHost.getByRole('img')).toHaveCount(0)
  })

  await test.step('AttachmentViewer supports loading, error and ready states, lazy inline SVG pages, zoom bounds, rotation, page scroll tracking and Escape focus restore', async () => {
    await viewerSection.scrollIntoViewIfNeeded()

    // Loading state: status text shown, zoom & rotate omitted, Open original available, Escape restores focus.
    const loadingBtn = viewerSection.getByRole('button', { name: 'Open viewer loading', exact: true })
    await loadingBtn.click()
    const dialog = page.getByRole('dialog', { name: 'Quarterly report.pdf' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('status')).toHaveText('Opening the document…')
    await expect(dialog.getByRole('group', { name: 'Zoom' })).toHaveCount(0)
    await expect(dialog.getByRole('group', { name: 'Rotate' })).toHaveCount(0)
    await expect(dialog.getByRole('button', { name: 'Open the original' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(loadingBtn).toBeFocused()

    // Error state: Note alert shown with a single Open original action (not duplicated in header).
    const errorBtn = viewerSection.getByRole('button', { name: 'Open viewer error', exact: true })
    await errorBtn.click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('alert')).toContainText('This file could not be opened here.')
    const errorOpenOriginal = dialog.getByRole('button', { name: 'Open the original' })
    await expect(errorOpenOriginal).toHaveCount(1)
    await errorOpenOriginal.click()
    await expect(telemetry).toContainText('vOrig:1')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(errorBtn).toBeFocused()

    // Ready state opened from AttachmentsSection's Open action.
    const reportOpenBtn = attachmentsSection.getByRole('button', { name: 'Open: Quarterly report.pdf' })
    await reportOpenBtn.scrollIntoViewIfNeeded()
    await reportOpenBtn.click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Page 1 of 3')

    const page0 = dialog.locator('[data-page="0"]')
    const page0Img = page0.locator('img')
    await expect(page0Img).toBeVisible()
    await expect.poll(() => page0Img.evaluate((el: HTMLImageElement) => el.src.startsWith('data:image/svg+xml,'))).toBe(true)
    await expect.poll(() => page0Img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)

    // Zoom controls step through VIEWER_ZOOMS (50%..300%), resize pages, and disable at ends.
    const zoomGroup = dialog.getByRole('group', { name: 'Zoom', exact: true })
    const zoomOut = zoomGroup.getByRole('button', { name: 'Zoom out', exact: true })
    const zoomIn = zoomGroup.getByRole('button', { name: 'Zoom in', exact: true })
    const widthAt100 = (await requireBox(page0)).width
    await expect(zoomGroup).toContainText('100%')

    await zoomIn.click()
    await expect(zoomGroup).toContainText('150%')
    expect((await requireBox(page0)).width).toBeGreaterThan(widthAt100 * 1.35)
    await zoomIn.click()
    await expect(zoomGroup).toContainText('200%')
    await zoomIn.click()
    await expect(zoomGroup).toContainText('300%')
    await expect(zoomIn).toBeDisabled()

    for (let i = 0; i < 5; i += 1) await zoomOut.click()
    await expect(zoomGroup).toContainText('50%')
    await expect(zoomOut).toBeDisabled()
    expect((await requireBox(page0)).width).toBeLessThan(widthAt100 * 0.6)

    await zoomIn.click()
    await zoomIn.click()
    await expect(zoomGroup).toContainText('100%')

    // Quarter-turn rotation swaps page aspect ratio and rotates the image 90deg.
    const rotateGroup = dialog.getByRole('group', { name: 'Rotate', exact: true })
    const uprightBox = await requireBox(page0)
    expect(uprightBox.width).toBeGreaterThan(uprightBox.height)

    await rotateGroup.getByRole('button', { name: 'Rotate right', exact: true }).click()
    await expect(telemetry).toContainText('vRot:1')
    const sidewaysBox = await requireBox(page0)
    expect(sidewaysBox.height).toBeGreaterThan(sidewaysBox.width)
    expect(await page0Img.evaluate((el) => (el as HTMLElement).style.transform)).toContain('rotate(90deg)')

    await rotateGroup.getByRole('button', { name: 'Rotate left', exact: true }).click()
    await expect(telemetry).toContainText('vRot:0')
    const restoredBox = await requireBox(page0)
    expect(restoredBox.width).toBeGreaterThan(restoredBox.height)

    // Scrolling to the final page loads its inline SVG via `onNeedPage` and updates the header counter.
    const pagesRegion = dialog.getByLabel('Pages of the document', { exact: true })
    await pagesRegion.evaluate((el) => {
      el.scrollTop = el.scrollHeight
      el.dispatchEvent(new Event('scroll'))
    })
    await expect(dialog).toContainText('Page 3 of 3')
    const page2Img = dialog.locator('[data-page="2"] img')
    await expect(page2Img).toBeVisible()
    await expect.poll(() => page2Img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)

    await dialog.getByRole('button', { name: 'Open the original', exact: true }).click()
    await expect(telemetry).toContainText('vOrig:2')

    await expectCleanAudit(page)
    await escapeLayer(page, dialog)
    await expect(dialog).toBeHidden()

    // Inline presentation embeds directly in a pane (no dialog role), renders extra `tools`, supports programmatic
    // `scrollToPage` without echoing back to `onScrollPositionChange`, and reports manual scroll position.
    const inlineHost = page.getByTestId('inline-viewer-host')
    const inlineRegion = inlineHost.getByRole('region', { name: 'Inline report.pdf' })
    await inlineHost.scrollIntoViewIfNeeded()
    await expect(inlineRegion).toBeVisible()
    await expect(inlineRegion).toHaveAttribute('data-presentation', 'inline')
    await expect(inlineRegion).toContainText('Page 1 of 3')
    const syncBtn = inlineRegion.getByRole('button', { name: 'Sync', exact: true })
    await expect(syncBtn).toHaveAttribute('aria-pressed', 'true')
    await syncBtn.click()
    await expect(telemetry).toContainText('vInlineSync:false')

    await inlineHost.getByRole('button', { name: 'Jump inline viewer to page 3', exact: true }).click()
    await expect(inlineRegion).toContainText('Page 3 of 3')
    await expect(telemetry).toContainText('vInlinePage:none')

    const inlinePages = inlineRegion.getByLabel('Pages of the document', { exact: true })
    await inlinePages.evaluate((el) => {
      el.scrollTop = Math.round((el.scrollHeight - el.clientHeight) * 0.5)
      el.dispatchEvent(new Event('scroll'))
    })
    await expect(telemetry).not.toContainText('vInlinePage:none')
    await inlineHost.getByRole('button', { name: 'Jump inline viewer to top', exact: true }).click()
    await expect(inlineRegion).toContainText('Page 1 of 3')
    await expectCleanAudit(page)
  })

  await test.step('FileDrop validates accepted files, type/size/count refusals, dragover/drop states, and busy locking', async () => {
    await fileDropSection.scrollIntoViewIfNeeded()
    const dropZone = fileDropSection.locator('[data-slot="file-drop"]')
    const dropTrigger = fileDropSection.locator('[data-slot="file-drop-trigger"]')
    const dropInput = dropZone.locator('input[type="file"]')

    // Valid CSV file accepted.
    await dropInput.setInputFiles({
      name: 'q1-report.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('month,total\nJan,100\n'),
    })
    await expect(fileDropSection.getByTestId('file-drop-accepted')).toContainText('q1-report.csv')
    await expect(fileDropSection.getByRole('alert')).toHaveCount(0)
    await expect(dropZone).not.toHaveAttribute('data-invalid', 'true')

    // Wrong file type refused (`reason: 'type'`).
    await dropInput.setInputFiles({
      name: 'archive.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('PK\x03\x04'),
    })
    await expect(dropZone).toHaveAttribute('data-invalid', 'true')
    await expect(fileDropSection.getByRole('alert')).toHaveText('archive.zip is not a CSV or PDF file.')
    await expect(telemetry).toContainText('dropRefuse:type:archive.zip')

    // Oversized CSV file (> 10 KB) refused (`reason: 'size'`).
    await dropInput.setInputFiles({
      name: 'oversized.csv',
      mimeType: 'text/csv',
      buffer: Buffer.alloc(12 * 1024, 'a'),
    })
    await expect(fileDropSection.getByRole('alert')).toHaveText('oversized.csv exceeds the 10 KB limit.')
    await expect(telemetry).toContainText('dropRefuse:size:oversized.csv')

    // Dragover activates visual drop label; dragleave resets it.
    await dropZone.evaluate((el) => {
      const dt = new DataTransfer()
      dt.items.add(new File(['a,b'], 'drag.csv', { type: 'text/csv' }))
      el.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }))
    })
    await expect(dropZone).toHaveAttribute('data-drop-active', 'true')
    await expect(dropTrigger).toContainText('Drop files to import')
    await dropZone.evaluate((el) => {
      el.dispatchEvent(new DragEvent('dragleave', { bubbles: true, cancelable: true }))
    })
    await expect(dropZone).toHaveAttribute('data-drop-active', 'false')
    await expect(dropTrigger).toContainText('Drop statements here, or choose files')

    // Dropped plain text is refused with `reason: 'type'` and null file.
    await dropZone.evaluate((el) => {
      const dt = new DataTransfer()
      dt.setData('text/plain', 'not a file')
      el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }))
    })
    await expect(fileDropSection.getByRole('alert')).toHaveText('Dropped item is not a CSV or PDF file.')
    await expect(telemetry).toContainText('dropRefuse:type:Dropped item')

    // Single-file mode refuses multiple dropped files with `reason: 'count'`.
    const singleFileBtn = fileDropSection.getByRole('button', { name: 'Single file only', exact: true })
    await singleFileBtn.click()
    await dropZone.evaluate((el) => {
      const dt = new DataTransfer()
      dt.items.add(new File(['a,b'], 'one.csv', { type: 'text/csv' }))
      dt.items.add(new File(['c,d'], 'two.csv', { type: 'text/csv' }))
      el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }))
    })
    await expect(fileDropSection.getByRole('alert')).toHaveText('Only one file can be added at a time.')
    await expect(telemetry).toContainText('dropRefuse:count:')
    await singleFileBtn.click()

    // Busy state sets `data-busy`, `aria-busy`, `aria-disabled`, announces status, and keeps focus on click.
    const busyToggle = fileDropSection.getByRole('button', { name: 'Toggle drop busy', exact: true })
    await busyToggle.click()
    await expect(dropZone).toHaveAttribute('data-busy', 'true')
    await expect(dropTrigger).toHaveAttribute('aria-busy', 'true')
    await expect(dropTrigger).toHaveAttribute('aria-disabled', 'true')
    await expect(dropTrigger).toContainText('Importing statements…')
    await expect(fileDropSection.getByRole('status')).toHaveText('Importing statements…')
    await dropTrigger.click({ force: true })
    await expect(dropTrigger).toBeFocused()
    await busyToggle.click()

    // Valid PDF clears previous error and records accepted state.
    await dropInput.setInputFiles({
      name: 'invoice.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n'),
    })
    await expect(fileDropSection.getByRole('alert')).toHaveCount(0)
    await expect(fileDropSection.getByTestId('file-drop-accepted')).toContainText('invoice.pdf')
  })

  await test.step('Transcript marks aria-current, numbers unnamed speakers once per turn, seeks on stamp click, and supports read-only/empty modes', async () => {
    await transcriptSection.scrollIntoViewIfNeeded()
    const callRegion = transcriptSection.getByRole('region', { name: 'Call', exact: true })
    const rows = callRegion.getByRole('listitem')
    await expect(rows).toHaveCount(4)

    const initialCurrent = await rows.evaluateAll((items) => items.map((row) => row.getAttribute('aria-current')))
    expect(initialCurrent).toEqual([null, 'true', null, null])

    // Named speaker, unnamed speaker numbered once per turn, and second unnamed interim speaker.
    await expect(rows.nth(0)).toContainText('Maya')
    await expect(rows.nth(1).getByText('Speaker 1', { exact: true })).toBeVisible()
    await expect(rows.nth(2).getByText('Speaker 1', { exact: true })).toHaveCount(0)
    await expect(rows.nth(3).getByText('Speaker 2', { exact: true })).toBeVisible()
    await expect(rows.nth(3)).toHaveAttribute('data-interim', '')

    // Timestamp button seeks and moves `aria-current` to row 2.
    await callRegion.getByRole('button', { name: 'Go to 1:05, Speaker 1', exact: true }).click()
    await expect(telemetry).toContainText('txSeek:65:c')
    const afterSeekCurrent = await rows.evaluateAll((items) => items.map((row) => row.getAttribute('aria-current')))
    expect(afterSeekCurrent).toEqual([null, null, 'true', null])

    // Read-only transcript takes a tab stop, renders non-button timestamps, and supports empty state.
    const readonlyRegion = transcriptSection.getByRole('region', { name: 'Read-only notes', exact: true })
    await expect(readonlyRegion).toHaveAttribute('tabindex', '0')
    await expect(readonlyRegion.getByRole('button')).toHaveCount(0)
    await expect(readonlyRegion.locator('[data-slot="transcript-time"]')).toHaveText('0:10')

    const emptyToggle = transcriptSection.getByRole('button', { name: 'Toggle empty transcript', exact: true })
    await emptyToggle.click()
    await expect(readonlyRegion).toContainText('No transcript yet.')
    await emptyToggle.click()
    await expect(readonlyRegion).toContainText('Final summary.')
  })

  await test.step('Dictation toggles Dictate/Stop in place, announces settled words only, handles busy vs listening, error alert, and autoFocus', async () => {
    await dictationSection.scrollIntoViewIfNeeded()
    const field = dictationSection.getByTestId('dictation-main-host').getByRole('group', { name: 'Dictation', exact: true })
    const dictateBtn = field.getByRole('button', { name: 'Dictate', exact: true })
    await expect(dictateBtn).toBeVisible()
    await expect(field).toContainText('Speak')
    const btnBefore = await requireBox(dictateBtn)

    await dictateBtn.click()
    await expect(telemetry).toContainText('dictStart:1')
    await expect(field.getByRole('button', { name: 'Dictate', exact: true })).toHaveCount(0)

    const stopBtn = field.getByRole('button', { name: 'Stop', exact: true })
    await expect(stopBtn).toBeVisible()
    await expect(field).toHaveAttribute('data-listening', '')
    const btnWhileListening = await requireBox(stopBtn)
    expect(Math.abs(btnWhileListening.width - btnBefore.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(btnWhileListening.height - btnBefore.height)).toBeLessThanOrEqual(1)

    // Settled words live in `[aria-live="polite"]`; interim words stay `aria-hidden="true"`; elapsed clock reads `1:15`.
    await expect(field.locator('[aria-live="polite"]')).toHaveText('Send the invoice')
    const interim = field.locator('[data-slot="dictation-interim"]')
    await expect(interim).toHaveAttribute('aria-hidden', 'true')
    await expect(interim).toContainText('to Acme')
    await expect(field.getByText('1:15', { exact: true })).toBeVisible()

    // Error state renders an alert inside the card.
    const errorToggle = dictationSection.getByRole('button', { name: 'Toggle dictation error', exact: true })
    await errorToggle.click()
    await expect(field.getByRole('alert')).toContainText('The microphone stopped')

    // Listening wins over busy while listening is true.
    const busyToggle = dictationSection.getByRole('button', { name: 'Toggle dictation busy', exact: true })
    await busyToggle.click()
    await expect(field.getByText('Listening', { exact: true })).toBeVisible()
    await expect(field.getByText('Saving', { exact: true })).toHaveCount(0)

    // Stopping while busy transitions to busy Stop button (aria-busy, aria-disabled, data-busy, not data-disabled) that ignores presses.
    await stopBtn.click()
    await expect(telemetry).toContainText('dictStop:1')
    const waitingBtn = field.getByRole('button', { name: 'Stop', exact: true })
    await expect(waitingBtn).toHaveAttribute('aria-busy', 'true')
    await expect(waitingBtn).toHaveAttribute('aria-disabled', 'true')
    await expect(field.getByText('Saving', { exact: true })).toBeVisible()
    await expect(field).toHaveAttribute('data-busy', '')
    await expect(field).not.toHaveAttribute('data-disabled', /.*/)

    await waitingBtn.click({ force: true })
    await waitingBtn.focus()
    await page.keyboard.press('Enter')
    await expect(telemetry).toContainText('dictStart:1 dictStop:1')

    // Return main Dictation to calm non-error state.
    await busyToggle.click()
    await errorToggle.click()
    await expect(field.getByRole('button', { name: 'Dictate', exact: true })).toBeVisible()

    // Mounting an `autoFocus` Dictation card focuses its Dictate button immediately.
    const focusToggle = dictationSection.getByRole('button', { name: 'Mount focused dictation', exact: true })
    await focusToggle.click()
    const quickCard = dictationSection.getByTestId('dictation-autofocus-host').getByRole('group', { name: 'Quick dictation', exact: true })
    await expect(quickCard.getByRole('button', { name: 'Dictate', exact: true })).toBeFocused()
    await focusToggle.click()
    await expect(dictationSection.getByTestId('dictation-autofocus-host')).toHaveCount(0)
  })

  await test.step('TurntablePlayer toggles play/pause/RPM, seeks by keyboard/pointer/RTL/ref, wraps tracks, plays plain WAV, and adapts to 1280/390/320 console deck', async () => {
    const mainHost = turntableSection.getByTestId('turntable-main-host')
    const player = mainHost.locator('[data-slot="turntable-player"]')
    await player.scrollIntoViewIfNeeded()

    const group = mainHost.getByRole('group', { name: 'Low Tide', exact: true })
    await expect(group).toHaveAttribute('data-surface', 'raised')
    await expect(group).not.toHaveAttribute('data-playing', /.*/)
    await expect(group.getByText('Paused', { exact: true })).toBeVisible()
    await expect(group.locator('[data-slot="turntable-player-rpm"]')).toHaveText('0 rpm')

    const slider = group.getByRole('slider', { name: 'Position', exact: true })
    await expect(slider).toHaveAttribute('aria-valuemax', '192')
    await expect(slider).toHaveAttribute('aria-valuetext', '0:00 of 3:12')

    const tonearm = group.locator('[data-slot="turntable-player-tonearm"]')
    const restingArm = await tonearm.evaluate((el) => getComputedStyle(el).transform)

    // Play / pause toggle flips state, tonearm transform, and RPM readout.
    await group.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(telemetry).toContainText('ttPlay:true')
    await expect(group).toHaveAttribute('data-playing', '')
    await expect(group.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
    await expect(group.getByText('Now playing', { exact: true })).toBeVisible()
    await expect(group.locator('[data-slot="turntable-player-rpm"]')).toHaveText('33⅓ rpm')
    const playingArm = await tonearm.evaluate((el) => getComputedStyle(el).transform)
    expect(playingArm).not.toBe(restingArm)

    await group.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect(telemetry).toContainText('ttPlay:false')
    await expect(group).not.toHaveAttribute('data-playing', /.*/)
    await expect(group.locator('[data-slot="turntable-player-rpm"]')).toHaveText('0 rpm')

    // Keyboard seek moves by 30s and 5s; Previous past 3s restarts without changing track.
    await slider.focus()
    await expect(slider).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('PageUp')
    await expect(telemetry).toContainText('ttTime:30')
    await expect(slider).toHaveAttribute('aria-valuetext', '0:30 of 3:12')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuetext', '0:25 of 3:12')

    await group.getByRole('button', { name: 'Previous track', exact: true }).click()
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await expect(telemetry).toContainText('ttTrack:none')

    // At 0s, Previous wraps to the last track; Next wraps back to the first.
    await group.getByRole('button', { name: 'Previous track', exact: true }).click()
    await expect(telemetry).toContainText('ttTrack:2:t3')
    await expect(mainHost.getByRole('group', { name: 'Night Signal', exact: true })).toBeVisible()

    await mainHost.getByRole('button', { name: 'Next track', exact: true }).click()
    await expect(telemetry).toContainText('ttTrack:0:t1')
    await expect(mainHost.getByRole('group', { name: 'Low Tide', exact: true })).toBeVisible()

    // Pointer click on scrubber track seeks cleanly; RTL mirrors ArrowLeft/ArrowRight.
    const sliderBox = await requireBox(slider)
    await page.mouse.click(sliderBox.x + sliderBox.width * 0.5, sliderBox.y + sliderBox.height / 2)
    const midSecond = Number(await slider.getAttribute('aria-valuenow'))
    expect(midSecond).toBeGreaterThanOrEqual(75)
    expect(midSecond).toBeLessThanOrEqual(115)

    await setBenchState(page, { dir: 'rtl' })
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', String(midSecond + 5))
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', String(midSecond))
    await setBenchState(page, { dir: 'ltr' })

    // Imperative ref seeks, plays, and pauses.
    await turntableSection.getByRole('button', { name: 'Turntable ref seek 60s', exact: true }).click()
    await expect(telemetry).toContainText('ttTime:60')
    await expect(slider).toHaveAttribute('aria-valuenow', '60')
    await turntableSection.getByRole('button', { name: 'Turntable ref play', exact: true }).click()
    await expect(telemetry).toContainText('ttPlay:true')
    await turntableSection.getByRole('button', { name: 'Turntable ref pause', exact: true }).click()
    await expect(telemetry).toContainText('ttPlay:false')

    // Single-track plain mode omits raised surface, disables Next, and decodes the inline silent WAV cleanly.
    const plainHost = turntableSection.getByTestId('turntable-plain-host')
    const plainGroup = plainHost.getByRole('group', { name: 'Single Cut', exact: true })
    await expect(plainGroup).toHaveAttribute('data-surface', 'plain')
    await expect(plainGroup.getByRole('button', { name: 'Next track', exact: true })).toBeDisabled()
    const plainAudio = plainGroup.locator('audio')
    await expect
      .poll(() =>
        plainAudio.evaluate((el: HTMLAudioElement) => ({
          isWavData: el.src.startsWith('data:audio/wav;base64,'),
          duration: Number.isFinite(el.duration) ? Math.round(el.duration) : 0,
          error: el.error?.code ?? null,
        })),
      )
      .toEqual({ isWavData: true, duration: 16, error: null })
    await plainGroup.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(plainGroup).toHaveAttribute('data-playing', '')
    expect(await plainAudio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false)
    await plainGroup.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect(plainGroup).not.toHaveAttribute('data-playing', /.*/)
    expect(await plainAudio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true)

    // Supersede `assemblies.spec.ts`: responsive console deck metrics at 1280px, 390px, and 320px.
    await page.setViewportSize({ width: 1280, height: 840 })
    await waitFrames(page, 2)
    await player.scrollIntoViewIfNeeded()
    const wide = await measureTurntable(player)
    expect(wide.overflow).toBe(0)
    expect(wide.platterSize).toBe(128)
    expect(wide.controlsBelowScrubber).toBe(true)

    for (const [width, expectedPlatter] of [
      [390, 88],
      [320, 80],
    ] as const) {
      await page.setViewportSize({ width, height: 844 })
      await waitFrames(page, 2)
      const narrow = await measureTurntable(player)
      expect(narrow.overflow).toBe(0)
      expect(narrow.fitsViewport).toBe(true)
      expect(narrow.platterSize).toBe(expectedPlatter)
      expect(narrow.height).toBeLessThan(200)
      expect(narrow.headerWithRpm).toBe(true)
      expect(narrow.controlsAboveScrubber).toBe(true)
      expect(narrow.controlsRightAligned).toBe(true)
    }

    // Under 256px of its own the three keys no longer fit beside the platter: they go under the scrubber.
    await page.setViewportSize({ width: 240, height: 844 })
    await waitFrames(page, 2)
    const tiny = await measureTurntable(player)
    expect(tiny.overflow).toBe(0)
    expect(tiny.fitsViewport).toBe(true)
    expect(tiny.controlsBelowScrubber).toBe(true)

    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)
  })

  await test.step('VoiceRecorder records, reviews, restores focus on Discard/Send, switches stacked <-> compact at 390px and container resize, and handles controlled ref/busy/error', async () => {
    const autoHost = voiceSection.getByTestId('voice-auto-host')
    const autoRecorder = autoHost.getByRole('group', { name: 'Quick voice note', exact: true })
    await page.setViewportSize({ width: 1280, height: 840 })
    await waitFrames(page, 2)
    await autoRecorder.scrollIntoViewIfNeeded()

    await expect(autoRecorder).toHaveAttribute('data-mode', 'idle')
    await expect(autoRecorder).toHaveAttribute('data-layout', 'stacked')
    await expect(autoRecorder).toHaveAttribute('data-surface', 'raised')
    await expect(autoRecorder.getByText('Click to speak', { exact: true })).toBeVisible()

    // Idle -> Recording -> Review -> Discard restores focus to Start recording.
    await autoRecorder.getByRole('button', { name: 'Start recording', exact: true }).click()
    await expect(telemetry).toContainText('vrStart:1')
    await expect(autoRecorder).toHaveAttribute('data-mode', 'recording')
    await expect(autoRecorder.getByText('Listening…', { exact: true })).toBeVisible()

    await autoRecorder.getByRole('button', { name: 'Stop recording', exact: true }).click()
    await expect(telemetry).toContainText('vrStop:1')
    await expect(autoRecorder).toHaveAttribute('data-mode', 'review')
    await expect(autoRecorder.getByRole('button', { name: 'Play recording', exact: true })).toBeVisible()
    await expect(autoRecorder.getByRole('button', { name: 'Discard', exact: true })).toBeVisible()
    await expect(autoRecorder.getByRole('button', { name: 'Send', exact: true })).toBeVisible()
    await expect(autoRecorder.getByRole('slider', { name: 'Position', exact: true })).toBeVisible()

    await autoRecorder.getByRole('button', { name: 'Discard', exact: true }).click()
    await expect(telemetry).toContainText('vrDiscard:1')
    await expect(autoRecorder).toHaveAttribute('data-mode', 'idle')
    await expect(autoRecorder.getByRole('button', { name: 'Start recording', exact: true })).toBeFocused()

    // Container-driven auto layout switching (independent of viewport width).
    await setStageWidth(page, 360)
    await expect(autoRecorder).toHaveAttribute('data-layout', 'compact')
    await setStageWidth(page, 720)
    await expect(autoRecorder).toHaveAttribute('data-layout', 'stacked')
    await setStageWidth(page, null)

    // Supersede `assemblies.spec.ts`: 390px compact mobile layout geometry metrics in review mode.
    await page.setViewportSize({ width: 390, height: 844 })
    await waitFrames(page, 2)
    await expect(autoRecorder).toHaveAttribute('data-layout', 'compact')
    await autoRecorder.getByRole('button', { name: 'Start recording', exact: true }).click()
    await autoRecorder.getByRole('button', { name: 'Stop recording', exact: true }).click()
    await expect(autoRecorder).toHaveAttribute('data-mode', 'review')
    expect(await measureCompactVoiceRecorder(autoRecorder)).toEqual({
      overflow: 0,
      fitsViewport: true,
      sameRow: true,
      equalWidth: true,
      wideWave: true,
      nonOverlapping: true,
    })
    await autoRecorder.getByRole('button', { name: 'Discard', exact: true }).click()
    await expect(autoRecorder).toHaveAttribute('data-mode', 'idle')
    await expect(autoRecorder.getByRole('button', { name: 'Start recording', exact: true })).toBeFocused()

    await page.setViewportSize({ width: 1440, height: 900 })
    await waitFrames(page, 2)

    // Controlled `compact` + `plain` + `primary` review recorder: keyboard seek, RTL seek, ref, Send focus restore, busy & error.
    const ctrlHost = voiceSection.getByTestId('voice-controlled-host')
    const ctrlRecorder = ctrlHost.getByRole('group', { name: 'Voice memo', exact: true })
    await ctrlRecorder.scrollIntoViewIfNeeded()

    await expect(ctrlRecorder).toHaveAttribute('data-layout', 'compact')
    await expect(ctrlRecorder).toHaveAttribute('data-surface', 'plain')
    await expect(ctrlRecorder.getByText('Remember to call Marta at four.', { exact: true })).toBeVisible()
    const sendBtn = ctrlRecorder.getByRole('button', { name: 'Send', exact: true })
    await expect(sendBtn).toHaveAttribute('data-variant', 'default')

    const slider = ctrlRecorder.getByRole('slider', { name: 'Position', exact: true })
    await expect(slider).toHaveAttribute('aria-valuemax', '60')
    await slider.focus()
    await page.keyboard.press('PageUp')
    await expect(slider).toHaveAttribute('aria-valuenow', '30')
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', '25')
    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuenow', '60')
    await page.keyboard.press('Home')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')

    await setBenchState(page, { dir: 'rtl' })
    await slider.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuenow', '5')
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '0')
    await setBenchState(page, { dir: 'ltr' })

    await ctrlRecorder.getByRole('button', { name: 'Play recording', exact: true }).click()
    await expect(telemetry).toContainText('vrCtrlPlay:true')
    await expect(ctrlRecorder.getByRole('button', { name: 'Pause playback', exact: true })).toBeVisible()

    await ctrlHost.getByRole('button', { name: 'Voice ref pause', exact: true }).click()
    await expect(telemetry).toContainText('vrCtrlPlay:false')
    await expect(ctrlRecorder.getByRole('button', { name: 'Play recording', exact: true })).toBeVisible()

    await ctrlHost.getByRole('button', { name: 'Voice ref seek 12s', exact: true }).click()
    await expect(slider).toHaveAttribute('aria-valuenow', '12')

    // Send passes take metadata (`duration: 60`) and returns focus to the stationary main button.
    await sendBtn.click()
    await expect(telemetry).toContainText('vrSend:1 vrDur:60')
    await expect(ctrlRecorder.getByRole('button', { name: 'Play recording', exact: true })).toBeFocused()

    // Busy and error states lock actions cleanly without dimming the card.
    const busyErrorToggle = ctrlHost.getByRole('button', { name: 'Toggle voice busy and error', exact: true })
    await busyErrorToggle.click()
    await expect(ctrlRecorder).toHaveAttribute('data-busy', '')
    await expect(ctrlRecorder.getByRole('alert')).toContainText('Microphone disconnected')
    await expect(ctrlRecorder.locator('[data-slot="voice-recorder-caption"]')).toHaveText('Transcribing…')
    await expect(sendBtn).toBeDisabled()
    await expect(ctrlRecorder.getByRole('button', { name: 'Discard', exact: true })).toBeDisabled()
    await busyErrorToggle.click()
    await expect(sendBtn).toBeEnabled()
  })

  await test.step('Italian localization via WordsProvider translates TurntablePlayer, VoiceRecorder and Transcript cleanly', async () => {
    await italianSection.scrollIntoViewIfNeeded()
    const toggle = italianSection.getByRole('button', { name: 'Toggle Italian locale', exact: true })
    await toggle.click()

    const host = italianSection.getByTestId('italian-preview-host')
    await expect(host.getByText('In pausa', { exact: true })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Riproduci', exact: true })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Traccia precedente', exact: true })).toBeVisible()
    await expect(host.getByRole('button', { name: 'Traccia successiva', exact: true })).toBeVisible()
    await expect(host.getByRole('slider', { name: 'Posizione', exact: true }).first()).toBeVisible()

    const itRecorder = host.getByRole('group', { name: 'Registratore vocale', exact: true })
    await expect(itRecorder).toBeVisible()
    await expect(itRecorder.getByRole('button', { name: 'Riproduci registrazione', exact: true })).toBeVisible()
    await expect(itRecorder.getByRole('button', { name: 'Scarta', exact: true })).toBeVisible()
    await expect(itRecorder.getByRole('button', { name: 'Invia', exact: true })).toBeVisible()

    const itTranscript = host.getByRole('region', { name: 'Trascrizione', exact: true })
    await expect(itTranscript.getByText('Interlocutore 1', { exact: true })).toBeVisible()
    await expect(itTranscript.getByRole('button', { name: 'Vai a 0:00, Interlocutore 1', exact: true })).toBeVisible()

    await expectCleanAudit(page)
    await toggle.click()
    await expect(host).toHaveCount(0)
  })

  await test.step('container resizing [720, 360, 240], full-stage responsive sweep, light/dark, RTL and auditPage preserve state cleanly', async () => {
    const voiceAutoHost = voiceSection.getByTestId('voice-auto-host')
    // Verify narrow-capable sections stay overflow-free down to 240px container width.
    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(attachmentsSection)
      await expectNoHorizontalOverflow(marksSection)
      await expectNoHorizontalOverflow(fileDropSection)
      await expectNoHorizontalOverflow(transcriptSection)
      await expectNoHorizontalOverflow(dictationSection)
      await expectNoHorizontalOverflow(voiceAutoHost)
    }
    await setStageWidth(page, null)

    // Full-stage sweep including TurntablePlayer (244px raised min grid width) & review VoiceRecorder.
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 320],
      preserveState: async () => {
        await expect(fileDropSection.getByTestId('file-drop-accepted')).toContainText('invoice.pdf')
        await expect(transcriptSection.getByRole('region', { name: 'Call', exact: true }).getByRole('listitem').nth(2)).toHaveAttribute('aria-current', 'true')
        await expect(telemetry).toContainText('vrSend:1 vrDur:60')
      },
    })
  })

  expect(externalRequests, 'Unexpected external or media network fetches').toEqual([])
  expect(audioRequests, 'Unexpected audio file requests').toEqual([])
  assertNoErrors()
})

test('With motion AttachmentsSection asks for a thumbnail once, also when its rows become Motion\'s', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The chunk is held until a row with a thumbnail to fetch is drawn without Motion.
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route(/motion-impl/, async (route) => {
    await held
    await route.continue()
  })
  const opening = openBench(page, 'attachments-voice', { motion: 'premium' })
  const stage = page.locator('[data-bench-stage]')
  const telemetry = stage.getByTestId('av-telemetry')
  await stage.getByTestId('attachments-section').getByRole('button', { name: 'Simulate upload error', exact: true }).click()
  await expect(telemetry).toContainText('thumbNeed:1 thumbAsk:1 ')
  release()
  const { assertNoErrors } = await opening
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => /motion-impl/.test(entry.name)))
  await page.waitForTimeout(400)
  await expect(telemetry).toContainText('thumbNeed:1 thumbAsk:1 ')
  assertNoErrors()
})

test('With motion AttachmentsSection brings a confirmed batch in one after the other, holds a removed row\'s room and keeps the list while its last row leaves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { stage, assertNoErrors } = await openBench(page, 'attachments-voice', { motion: 'premium' })
  const section = stage.getByTestId('attachments-section')
  const list = section.getByRole('list', { name: 'Attachments', exact: true })
  const leaving = section.locator('ul > li[data-slot="item-exit"]')
  const row = (title: string) => list.locator(':scope > li').filter({ hasText: title })
  await section.scrollIntoViewIfNeeded()

  /** Samples the list every frame until no row is leaving: the batch rows' opacity and offset, and the leaving row. */
  const watch = () =>
    section.evaluate(
      (node) =>
        new Promise<{ batch: { opacity: number; y: number }[][]; steady: number[]; heldRoom: boolean; leftmost: number; ms: number }>((done) => {
          const start = performance.now()
          const out = { batch: [] as { opacity: number; y: number }[][], steady: [] as number[], heldRoom: false, leftmost: Infinity, ms: 0 }
          const offset = (el: Element) => {
            const style = getComputedStyle(el)
            const moved = style.translate === 'none' ? 0 : Number.parseFloat(style.translate.split(' ')[1] ?? '0') || 0
            return moved + (style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m42)
          }
          const frame = () => {
            const rows = [...(node.querySelector('ul')?.children ?? [])] as HTMLElement[]
            out.batch.push(rows.filter((li) => /batch-/.test(li.textContent ?? '') && li.dataset.slot !== 'item-exit').map((li) => ({ opacity: Number(getComputedStyle(li).opacity), y: offset(li) })))
            const kept = rows.find((li) => /Design specs/.test(li.textContent ?? '') && li.dataset.slot !== 'item-exit')
            if (kept) out.steady.push(Number(getComputedStyle(kept).opacity))
            const exit = rows.find((li) => li.dataset.slot === 'item-exit')
            const inner = exit?.firstElementChild
            if (exit && inner) {
              out.leftmost = Math.min(out.leftmost, inner.getBoundingClientRect().left - exit.getBoundingClientRect().left)
              if (Number(getComputedStyle(inner).opacity) === 0 && exit.getBoundingClientRect().height > 30) out.heldRoom = true
            }
            const elapsed = performance.now() - start
            if ((exit || elapsed < 400) && elapsed < 3000) requestAnimationFrame(frame)
            else done({ ...out, ms: elapsed })
          }
          requestAnimationFrame(frame)
        }),
    )

  await test.step('the rows there at load are still; a batch of files arrives one after the other, rising into place', async () => {
    await expect(list.locator(':scope > li[style]')).toHaveCount(0)
    const watching = watch()
    await section.locator('[data-slot="file-upload"] input[type="file"]').setInputFiles(
      ['batch-a.txt', 'batch-b.txt', 'batch-c.txt'].map((name) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(name) })),
    )
    const { batch, steady } = await watching
    const frames = batch.filter((frame) => frame.length === 3)
    expect(frames[0]![0]!.opacity, 'the first row of the batch starts faded').toBeLessThan(1)
    expect(frames[0]![0]!.y, 'and below its place').toBeGreaterThan(0)
    expect(frames.some(([first, , third]) => third!.opacity < first!.opacity), 'the later rows come after the first').toBe(true)
    expect(steady.every((opacity) => opacity === 1), 'the rows already there stay still').toBe(true)
    await expect(row('batch-c.txt')).toHaveCSS('opacity', '1')
  })

  await test.step('a removed attachment leaves inert, holds its empty room, then closes up and focus goes to the next row', async () => {
    const below = await requireBox(row('Design specs'))
    const watching = watch()
    await section.getByRole('button', { name: 'Remove: Quarterly report.pdf', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await expect(leaving).toHaveAttribute('inert', '')
    await expect(leaving).toHaveAttribute('aria-hidden', 'true')
    await expect(list.getByRole('button', { name: 'Open: Design specs', exact: true })).toBeFocused()
    const { heldRoom, leftmost, ms } = await watching
    expect(heldRoom, 'the faded row kept its room for the pause').toBe(true)
    expect(leftmost, 'its words leave toward the left').toBeLessThan(-4)
    expect(ms, 'leave, pause and close take their time').toBeGreaterThan(300)
    await expect(leaving).toHaveCount(0)
    expect((await requireBox(row('Design specs'))).y).toBeLessThan(below.y - 30)
  })

  await test.step('the list stays while its last row leaves, then goes', async () => {
    for (const title of ['batch-a.txt', 'batch-b.txt', 'batch-c.txt']) {
      await section.getByRole('button', { name: `Remove: ${title}`, exact: true }).click()
    }
    await expect(leaving).toHaveCount(0)
    await section.getByRole('button', { name: 'Remove: Design specs', exact: true }).click()
    await expect(leaving).toHaveCount(1)
    await expect(section.locator('ul')).toHaveCount(1)
    await expect(section.locator('ul')).toHaveCount(0)
    await expect(section.getByRole('button', { name: /^Add a file/ })).toBeFocused()
  })
  await assertNoErrors()
})

test('With motion off AttachmentsSection adds a batch and removes a row at once', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'attachments-voice', { motion: 'off' })
  const section = stage.getByTestId('attachments-section')
  const list = section.getByRole('list', { name: 'Attachments', exact: true })
  await section.locator('[data-slot="file-upload"] input[type="file"]').setInputFiles(
    ['batch-a.txt', 'batch-b.txt'].map((name) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(name) })),
  )
  await expect(list.locator(':scope > li').filter({ hasText: 'batch-b.txt' })).toHaveCSS('opacity', '1')
  await expect(list.locator(':scope > li[style]')).toHaveCount(0)
  await section.getByRole('button', { name: 'Remove: Quarterly report.pdf', exact: true }).click()
  await expect(section.locator('ul > li[data-slot="item-exit"]')).toHaveCount(0)
  await expect(list.locator(':scope > li').filter({ hasText: 'Quarterly report.pdf' })).toHaveCount(0)
  await assertNoErrors()
})

test.describe('Attachments and voice components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('touch taps, 44px hit targets, compact layouts, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const externalRequests = trackExternalRequests(page)
    const { stage, audioRequests, assertNoErrors } = await openBench(page, 'attachments-voice')
    const telemetry = stage.getByTestId('av-telemetry')

    const attachmentsSection = stage.getByTestId('attachments-section')
    const marksSection = stage.getByTestId('attachment-marks-section')
    const viewerSection = stage.getByTestId('attachment-viewer-section')
    const fileDropSection = stage.getByTestId('file-drop-section')
    const transcriptSection = stage.getByTestId('transcript-section')
    const dictationSection = stage.getByTestId('dictation-section')
    const turntableSection = stage.getByTestId('turntable-section')
    const voiceSection = stage.getByTestId('voice-recorder-section')

    // AttachmentsSection: tap Simulate upload error -> verify preview & stacked actions -> Retry -> Remove focus return.
    await attachmentsSection.getByRole('button', { name: 'Simulate upload error', exact: true }).tap()
    const list = attachmentsSection.getByRole('list', { name: 'Attachments', exact: true })
    const cover = list.getByRole('listitem').filter({ hasText: 'Cover photo.jpg' })
    const retry = cover.getByRole('button', { name: 'Try again: Cover photo.jpg' })
    const remove = cover.getByRole('button', { name: 'Remove: Cover photo.jpg' })
    const thumbnail = cover.locator('[data-slot="thumbnail"]')
    await expect(thumbnail).toHaveAttribute('data-thumbnail', 'preview')
    const thumbBox = await requireBox(thumbnail)
    expect(thumbBox).toMatchObject({ width: 64, height: 64 })
    expect((await requireBox(retry)).y).toBeGreaterThanOrEqual(thumbBox.y + thumbBox.height)
    await expect.poll(() => clippedButtons(cover)).toEqual([])

    await retry.press('Enter')
    await expect(remove).toBeFocused()
    await expect(thumbnail).toHaveAttribute('data-thumbnail', 'image')
    await remove.press('Enter')
    await expect(cover).toHaveCount(0)
    await expect(list.getByRole('button', { name: 'Remove: Meeting notes.pdf' })).toBeFocused()

    // AttachmentMarks: tap to add file + link marks.
    await marksSection.scrollIntoViewIfNeeded()
    await marksSection.getByRole('button', { name: 'Add file mark', exact: true }).tap()
    await marksSection.getByRole('button', { name: 'Add link mark', exact: true }).tap()
    await expect(marksSection.getByTestId('marks-live').getByRole('img', { name: '2 attachments' })).toHaveText('2')

    // AttachmentViewer: tap open, zoom, rotate, audit open sheet with touch targets, tap Close.
    await viewerSection.scrollIntoViewIfNeeded()
    await viewerSection.getByRole('button', { name: 'Open viewer ready', exact: true }).tap()
    const viewerDialog = page.getByRole('dialog', { name: 'Quarterly report.pdf' })
    await expect(viewerDialog).toBeVisible()
    await viewerDialog.getByRole('button', { name: 'Zoom in', exact: true }).tap()
    await expect(viewerDialog.getByRole('group', { name: 'Zoom', exact: true })).toContainText('150%')
    await viewerDialog.getByRole('button', { name: 'Rotate right', exact: true }).tap()
    await expect(telemetry).toContainText('vRot:1')
    await expectNoHorizontalOverflow(viewerDialog)
    await expectTouchTargets(viewerDialog, 44)
    await expectCleanAudit(page, { touch: true })
    await viewerDialog.getByRole('button', { name: 'Close', exact: true }).tap()
    await expect(viewerDialog).toBeHidden()

    // FileDrop: valid selection and type refusal then recovery.
    await fileDropSection.scrollIntoViewIfNeeded()
    const dropInput = fileDropSection.locator('[data-slot="file-drop"] input[type="file"]')
    await dropInput.setInputFiles({
      name: 'bad.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('PK'),
    })
    await expect(fileDropSection.getByRole('alert')).toContainText('not a CSV or PDF')
    await dropInput.setInputFiles({
      name: 'mobile.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('a,b\n1,2'),
    })
    await expect(fileDropSection.getByRole('alert')).toHaveCount(0)
    await expect(fileDropSection.getByTestId('file-drop-accepted')).toContainText('mobile.csv')

    // Transcript: tap seek stamp.
    await transcriptSection.scrollIntoViewIfNeeded()
    const callRegion = transcriptSection.getByRole('region', { name: 'Call', exact: true })
    await callRegion.getByRole('button', { name: 'Go to 1:05, Speaker 1', exact: true }).tap()
    await expect(callRegion.getByRole('listitem').nth(2)).toHaveAttribute('aria-current', 'true')

    // Dictation: tap Dictate -> Stop.
    await dictationSection.scrollIntoViewIfNeeded()
    const dictGroup = dictationSection.getByTestId('dictation-main-host').getByRole('group', { name: 'Dictation', exact: true })
    await dictGroup.getByRole('button', { name: 'Dictate', exact: true }).tap()
    await expect(dictGroup).toHaveAttribute('data-listening', '')
    await expect(dictGroup.getByText('1:15', { exact: true })).toBeVisible()
    await dictGroup.getByRole('button', { name: 'Stop', exact: true }).tap()
    await expect(dictGroup).not.toHaveAttribute('data-listening', /.*/)

    // TurntablePlayer: verify 390px console deck metrics and tap Play/Pause/Next.
    const mainDeck = turntableSection.getByTestId('turntable-main-host').locator('[data-slot="turntable-player"]')
    await mainDeck.scrollIntoViewIfNeeded()
    const deckMetrics = await measureTurntable(mainDeck)
    expect(deckMetrics.overflow).toBe(0)
    expect(deckMetrics.fitsViewport).toBe(true)
    expect(deckMetrics.platterSize).toBe(88)
    expect(deckMetrics.height).toBeLessThan(200)
    expect(deckMetrics.headerWithRpm).toBe(true)
    expect(deckMetrics.controlsAboveScrubber).toBe(true)
    expect(deckMetrics.controlsRightAligned).toBe(true)

    await mainDeck.getByRole('button', { name: 'Play', exact: true }).tap()
    await expect(mainDeck).toHaveAttribute('data-playing', '')
    await mainDeck.getByRole('button', { name: 'Pause', exact: true }).tap()
    await expect(mainDeck).not.toHaveAttribute('data-playing', /.*/)
    await mainDeck.getByRole('button', { name: 'Next track', exact: true }).tap()
    await expect(turntableSection.getByTestId('turntable-main-host').getByRole('group', { name: 'Static Bloom', exact: true })).toBeVisible()

    // VoiceRecorder: verify compact mobile layout, touch idle copy (`Tap to speak`), record/review metrics, and Discard.
    const autoRecorder = voiceSection.getByTestId('voice-auto-host').getByRole('group', { name: 'Quick voice note', exact: true })
    await autoRecorder.scrollIntoViewIfNeeded()
    await expect(autoRecorder).toHaveAttribute('data-layout', 'compact')
    await expect(autoRecorder.getByText('Tap to speak', { exact: true })).toBeVisible()
    await autoRecorder.getByRole('button', { name: 'Start recording', exact: true }).tap()
    await autoRecorder.getByRole('button', { name: 'Stop recording', exact: true }).tap()
    await expect(autoRecorder).toHaveAttribute('data-mode', 'review')
    expect(await measureCompactVoiceRecorder(autoRecorder)).toEqual({
      overflow: 0,
      fitsViewport: true,
      sameRow: true,
      equalWidth: true,
      wideWave: true,
      nonOverlapping: true,
    })
    await autoRecorder.getByRole('button', { name: 'Discard', exact: true }).tap()
    await expect(autoRecorder).toHaveAttribute('data-mode', 'idle')

    // Move focus off controls before auditing touch targets & contrast in light, dark, light RTL, and dark RTL.
    await stage.getByRole('heading', { level: 1 }).tap()
    await waitFrames(page, 2)

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectSliderTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectSliderTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectSliderTouchTargets(stage, 44)
    await expectCleanAudit(page, { touch: true })

    expect(externalRequests, 'Unexpected external or media network fetches').toEqual([])
    expect(audioRequests, 'Unexpected audio file requests').toEqual([])
    assertNoErrors()
  })
})
