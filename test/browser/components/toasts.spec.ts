// Per-component Playwright E2E suite for `Toasts` and `PortalContainerProvider` (inline preview, AppShell + outer
// modal Dialog portal isolation, scoped PortalContainerProvider `--toasts-room` lifecycle, error priority & eviction,
// undo + key hint, quick-choice actions, timer/progress pause on hover & focus, a notice's own `deadline`, stacking
// variants, swipe, RTL & touch).
import { expect, test, type Locator, type Page } from 'playwright/test'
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

// The bars of Windows take room from what they scroll, and Playwright hides them: here they show, as in the program.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test('Toasts portals, modal isolation, live region, timers, stacking, swipe, RTL and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'toasts')
  const telemetry = stage.getByTestId('toasts-telemetry')
  const inlineSection = stage.getByTestId('inline-section')
  const scopedHost = stage.getByTestId('scoped-portal-host')
  const bodyNoticePortal = page.locator('body > [data-sigrid-portal="notice"] [data-toasts]')

  await test.step('covers overlay-portals parity: inline preview, AppShell portal outside shell, outer modal Dialog coexistence, and scoped PortalContainerProvider --toasts-room', async () => {
    // Inline `<Toasts inline>` renders in flow inside the bench, not in a body notice portal.
    const inlineRegion = inlineSection.locator('[data-toasts]')
    await expect(inlineRegion).toBeVisible()
    await expect(inlineRegion).toHaveAttribute('role', 'status')
    await expect(inlineRegion).toHaveAttribute('aria-label', 'Notices')
    await expect(inlineRegion).toHaveAttribute('aria-relevant', 'additions text')
    await expect(inlineRegion.getByText('Inline preview notice')).toBeVisible()
    await expect(bodyNoticePortal).toHaveCount(0)

    await inlineRegion.getByRole('button', { name: 'Undo inline' }).click()
    await expect(telemetry).toContainText('inlineUndo:1')

    // Portaled `<Toasts>` inside `<AppShell desktop>` mounts at `body > [data-sigrid-portal="notice"] [data-toasts]` outside `app-shell`.
    await stage.getByRole('button', { name: 'Mount AppShell' }).click()
    await expect(stage.locator('[data-slot="app-shell"]')).toBeVisible()
    await expect(bodyNoticePortal).toHaveCount(1)
    await expect(bodyNoticePortal.getByText('Task archived')).toBeVisible()
    const insideShell = await bodyNoticePortal.evaluate((el) => el.closest('[data-slot="app-shell"]') !== null)
    expect(insideShell).toBe(false)

    // Opening an outer modal Dialog does not wrap the notice portal in `aria-hidden="true"` or block clicks on Undo.
    await stage.getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'Project' })
    await expect(dialog).toBeVisible()
    await waitFrames(page, 3)

    const hiddenByModal = await bodyNoticePortal.evaluate((el) => el.closest('[aria-hidden="true"]') !== null)
    expect(hiddenByModal).toBe(false)

    await bodyNoticePortal.getByRole('button', { name: 'Undo archive' }).click()
    await expect(telemetry).toContainText('shellUndo:1')
    await expect(dialog).toBeVisible()

    // Close modal dialog and unmount AppShell cleanly.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await stage.getByRole('button', { name: 'Unmount AppShell' }).click()
    await expect(stage.locator('[data-slot="app-shell"]')).toHaveCount(0)
    await expect(bodyNoticePortal).toHaveCount(0)

    // `<PortalContainerProvider container={host}>` mounts scoped Toasts inside host, sets `--toasts-room`, and clears it on unmount.
    await stage.getByRole('button', { name: 'Mount scoped' }).click()
    const scopedToasts = scopedHost.locator('[data-sigrid-portal="notice"] [data-toasts]')
    await expect(scopedToasts).toBeVisible()
    await expect(scopedHost.getByText('Scoped preview notice')).toBeVisible()
    await expect
      .poll(() => scopedHost.evaluate((el) => el.style.getPropertyValue('--toasts-room').trim()))
      .toMatch(/^[1-9]\d*px$/)

    await stage.getByRole('button', { name: 'Unmount scoped' }).click()
    await expect(scopedHost.getByText('Scoped preview notice')).toHaveCount(0)
    await expect
      .poll(() => scopedHost.evaluate((el) => el.style.getPropertyValue('--toasts-room').trim()))
      .toBe('')
  })

  await test.step('portaled Toasts handle plain, undo + hint, error, quick actions, dismiss button, swipe-to-dismiss, Escape guard and error-preserving max eviction', async () => {
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add undo' }).click()
    await stage.getByRole('button', { name: 'Add error' }).click()
    await stage.getByRole('button', { name: 'Add actions' }).click()

    await expect(bodyNoticePortal).toBeVisible()
    await expect(bodyNoticePortal).toHaveAttribute('role', 'status')
    await expect(bodyNoticePortal).toHaveAttribute('aria-label', 'Notices')
    await expect(bodyNoticePortal).toHaveAttribute('aria-relevant', 'additions text')

    // Plain, undo, error and quick-choice notices all render simultaneously in column mode.
    await expect(bodyNoticePortal.getByText('Draft saved 1')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Folder moved 2')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Sync failed 3')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Note filed 4')).toBeVisible()

    // Undo button exposes `aria-keyshortcuts="Z"`, shows fine-pointer key hint, and triggers callback.
    const undoBtn = bodyNoticePortal.getByRole('button', { name: 'Undo move' })
    await expect(undoBtn).toHaveAttribute('aria-keyshortcuts', 'Z')
    const hint = bodyNoticePortal.locator('[data-slot="toast-hint"]')
    await expect(hint).toBeVisible()
    await expect(hint).toHaveText('Z')
    await undoBtn.click()
    await expect(telemetry).toContainText('undo:1')

    // Error notice renders the semantic error icon and screen-reader "Error:" prefix.
    const errorNotice = bodyNoticePortal.locator('[data-toast-id="error-3"]')
    await expect(errorNotice.locator('[data-slot="toast-error"]')).toBeVisible()
    await expect(errorNotice).toContainText('Error:')

    // Quick-choice actions group exposes `role="group"` and toggles `aria-pressed`.
    const priorityGroup = bodyNoticePortal.getByRole('group', { name: 'Priority' })
    const urgentBtn = priorityGroup.getByRole('button', { name: 'Urgent' })
    const laterBtn = priorityGroup.getByRole('button', { name: 'Later' })
    await expect(urgentBtn).toHaveAttribute('aria-pressed', 'false')
    await urgentBtn.click()
    await expect(urgentBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('tag:urgent')
    await laterBtn.click()
    await expect(laterBtn).toHaveAttribute('aria-pressed', 'true')
    await expect(urgentBtn).toHaveAttribute('aria-pressed', 'false')
    await expect(telemetry).toContainText('tag:later')

    // Escape does not dismiss notices in column mode.
    await page.keyboard.press('Escape')
    await waitFrames(page, 2)
    await expect(bodyNoticePortal.getByText('Draft saved 1')).toBeVisible()

    // Close button dismisses its notice immediately.
    // The cross is the icon pack's, in a square button: never a typed character that changes with the font.
    const closeDraft = bodyNoticePortal.getByRole('button', { name: 'Close the notice: Draft saved 1' })
    await expect(closeDraft.locator('svg')).toHaveCount(1)
    await expect(closeDraft).toHaveText('')
    const closeDraftBox = (await closeDraft.boundingBox())!
    expect(Math.abs(closeDraftBox.width - closeDraftBox.height)).toBeLessThanOrEqual(0.5)
    await closeDraft.click()
    await expect(bodyNoticePortal.getByText('Draft saved 1')).toBeHidden()
    await expect(telemetry).toContainText('dismissed:plain-1')

    // Horizontal swipe past 72px threshold dismisses a notice.
    await waitFrames(page, 2)
    const swipeTitle = bodyNoticePortal.locator('[data-toast-id="undo-2"]').getByText('Folder moved 2')
    const box = (await swipeTitle.boundingBox())!
    await page.mouse.move(box.x + 10, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect(bodyNoticePortal.getByText('Folder moved 2')).toBeHidden()
    await expect(telemetry).toContainText('undo-2')

    // Exceeding `max={3}` evicts the oldest plain notice first while keeping an error notice intact.
    await stage.getByRole('button', { name: 'Clear all' }).click()
    await expect(bodyNoticePortal).toHaveCount(0)
    await stage.getByRole('button', { name: 'Cap max 3' }).click()
    await stage.getByRole('button', { name: 'Add error' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()

    await expect(bodyNoticePortal.getByText('Sync failed 5')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Draft saved 6')).toBeHidden()
    await expect(bodyNoticePortal.getByText('Draft saved 7')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Draft saved 8')).toBeVisible()
    await expect(telemetry).toContainText('plain-6')

    await stage.getByRole('button', { name: 'Cap max 3' }).click()
    await stage.getByRole('button', { name: 'Clear all' }).click()
    await expect(bodyNoticePortal).toHaveCount(0)
  })

  await test.step('timed countdown animates under motion, pauses on hover and focus, never times out errors, and auto-dismisses', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await stage.getByRole('button', { name: 'Animated' }).click()
    await stage.getByRole('button', { name: 'Timer: 6s' }).click()

    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add error' }).click()
    await page.mouse.move(5, 5)
    await waitFrames(page, 2)

    const timedNotice = bodyNoticePortal.locator('[data-toast-id="plain-9"]')
    const errorNotice = bodyNoticePortal.locator('[data-toast-id="error-10"]')
    const progressBar = timedNotice.locator('[data-slot="toast-progress"]')

    // Plain timed notice keeps the room of its seconds and runs a CSS progress animation; error notice has neither.
    const seconds = timedNotice.locator('[data-slot="toast-timer"]')
    const barShare = () => progressBar.evaluate((bar) => bar.getBoundingClientRect().width / (bar.parentElement as HTMLElement).getBoundingClientRect().width)
    await expect(seconds).toHaveCount(1)
    await expect(progressBar).toBeVisible()
    await expect(progressBar).toHaveCSS('animation-name', 'toast-countdown')
    await expect(progressBar).toHaveCSS('animation-play-state', 'running')
    await expect(errorNotice.locator('[data-slot="toast-timer"]')).toHaveCount(0)
    await expect(errorNotice.locator('[data-slot="toast-progress"]')).toHaveCount(0)

    // Pointer hover pauses both the column timer and the CSS progress bar; leaving resumes. Held, the time starts
    // over: the bar waits whole, as the seconds do, and no number is drawn beside a bar that does not run.
    await expect.poll(barShare).toBeLessThan(0.95)
    await timedNotice.hover()
    await expect(bodyNoticePortal).toHaveAttribute('data-paused', 'true')
    await expect(progressBar).toHaveAttribute('data-paused', 'true')
    await expect(progressBar).toHaveCSS('animation-play-state', 'paused')
    await expect.poll(barShare).toBeGreaterThan(0.99)
    await expect(seconds).toHaveText('')

    // A notice with a `deadline` keeps the time of its limit: under the held column its seconds and its bar go on while
    // the column's own wait, and it ends at the limit without the column being left.
    await stage.getByRole('button', { name: 'Add deadline' }).click()
    const limitedNotice = bodyNoticePortal.locator('[data-toast-id="deadline-1"]')
    const limitedBar = limitedNotice.locator('[data-slot="toast-progress"]')
    await timedNotice.hover()
    await expect(bodyNoticePortal).toHaveAttribute('data-paused', 'true')
    await expect(limitedNotice.locator('[data-slot="toast-timer"]')).toHaveText(/^[123]$/)
    await expect(limitedBar).not.toHaveAttribute('data-paused', /.+/)
    await expect(limitedBar).toHaveCSS('animation-play-state', 'running')
    await expect(progressBar).toHaveCSS('animation-play-state', 'paused')
    await expect(limitedNotice).toBeHidden({ timeout: 5000 })
    await expect(telemetry).toContainText('deadline-1')
    await expect(timedNotice).toBeVisible()
    await timedNotice.hover()
    await expect(progressBar).toHaveCSS('animation-play-state', 'paused')

    await page.mouse.move(5, 5)
    await expect(bodyNoticePortal).not.toHaveAttribute('data-paused', /.+/)
    await expect(progressBar).toHaveCSS('animation-play-state', 'running')
    // Of six seconds the first is told by the bar alone; the number comes for the last five, and the buttons beside
    // its room do not move when it does.
    const closeTimed = timedNotice.getByRole('button', { name: 'Close the notice: Draft saved 9' })
    const closeAt = await closeTimed.boundingBox()
    await expect(seconds).toHaveText(/^[1-5]$/)
    expect(await closeTimed.boundingBox()).toEqual(closeAt)

    // Keyboard focus on a control inside the notice pauses countdown; blurring outside resumes.
    await closeTimed.focus()
    await expect(bodyNoticePortal).toHaveAttribute('data-paused', 'true')
    await expect(progressBar).toHaveCSS('animation-play-state', 'paused')
    await expect(seconds).toHaveText('')

    await stage.getByRole('button', { name: 'Clear all' }).focus()
    await expect(bodyNoticePortal).not.toHaveAttribute('data-paused', /.+/)
    await expect(progressBar).toHaveCSS('animation-play-state', 'running')

    // Auto-dismiss fires cleanly once a short `durationMs` elapses.
    await stage.getByRole('button', { name: 'Clear all' }).click()
    await stage.getByRole('button', { name: 'Timer: 700ms' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await expect(bodyNoticePortal.getByText('Draft saved 11')).toBeVisible()
    await page.mouse.move(5, 5)
    await expect(bodyNoticePortal.getByText('Draft saved 11')).toBeHidden({ timeout: 3000 })
    await expect(telemetry).toContainText('plain-11')

    await stage.getByRole('button', { name: 'Timer: off' }).click()
    await stage.getByRole('button', { name: 'Animated' }).click()
    await stage.getByRole('button', { name: 'Clear all' }).click()
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  await test.step('a notice that stands for several things lists them at rest and from its arrow', async () => {
    await stage.getByRole('button', { name: 'Add details' }).click()
    await page.mouse.move(5, 5)
    const notice = bodyNoticePortal.locator('[data-toast-id="details-1"]')
    const arrow = notice.getByRole('button', { name: 'Details of the notice' })
    const lines = notice.locator('[data-slot="toast-details"] li')
    await expect(notice).toContainText('Archived: 7 messages')
    await expect(arrow).toHaveAttribute('aria-expanded', 'false')
    await expect(lines).toHaveCount(0)
    const closed = (await notice.boundingBox())!

    // The mouse at rest on the notice lists them: five show and the others scroll. The notice grows upwards: its foot
    // and its buttons stay under the pointer.
    await notice.hover()
    await expect(arrow).toHaveAttribute('aria-expanded', 'true')
    await expect(lines).toHaveCount(7)
    const list = notice.locator('[data-slot="toast-details"]')
    const scroll = await list.evaluate((el) => ({ shown: el.clientHeight, all: el.scrollHeight, row: el.querySelector('li')!.getBoundingClientRect().height }))
    expect(scroll.all).toBeGreaterThan(scroll.shown)
    expect(Math.floor(scroll.shown / scroll.row)).toBe(5)
    const open = (await notice.boundingBox())!
    expect(open.y + open.height).toBe(closed.y + closed.height)
    expect(open.height).toBeGreaterThan(closed.height)
    expect(open.y).toBeGreaterThanOrEqual(0)
    await expect(notice.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()

    // A line takes back its own thing alone: the others stay listed, under the same pointer, and the time of the
    // column is not held by the button that was pressed.
    const undone = Number(/ undo:(\d+)/.exec((await telemetry.textContent()) ?? '')?.[1])
    await notice.getByRole('button', { name: 'Undo: Lunch on Friday' }).click()
    await expect(telemetry).toContainText(` undo:${undone + 1} `)
    await expect(notice).toContainText('Archived: 6 messages')
    await expect(lines).toHaveCount(6)
    await expect(notice.getByText('Lunch on Friday')).toHaveCount(0)
    await expect(notice.getByRole('button', { name: 'Undo: Quarterly report' })).toBeVisible()
    expect(await page.evaluate(() => document.activeElement?.closest('[data-toast-id]'))).toBeNull()

    // It leaves with the mouse.
    await page.mouse.move(5, 5)
    await expect(lines).toHaveCount(0)
    expect(await notice.boundingBox()).toEqual(closed)

    // From the keyboard the arrow opens and closes the list, with no mouse on the notice.
    await arrow.focus()
    await page.keyboard.press('Enter')
    await expect(arrow).toHaveAttribute('aria-expanded', 'true')
    await expect(lines).toHaveCount(6)
    await notice.getByRole('button', { name: 'Undo: Quarterly report' }).focus()
    await page.keyboard.press('Enter')
    await expect(lines).toHaveCount(5)
    await expect(notice).toContainText('Archived: 5 messages')
    await arrow.focus()
    await page.keyboard.press('Enter')
    await expect(arrow).toHaveAttribute('aria-expanded', 'false')
    await expect(lines).toHaveCount(0)
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await stage.getByRole('button', { name: 'Clear all' }).click()
  })

  await test.step('stack variants collapse older cards with disclosure button, expand on click, and collapse on Escape', async () => {
    await stage.getByRole('button', { name: 'Mode: stack-up' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await stage.getByRole('button', { name: 'Add plain' }).click()
    await page.mouse.move(5, 5)
    await waitFrames(page, 2)

    await expect(bodyNoticePortal).toHaveAttribute('data-toast-stack', 'stack-up')
    await expect(bodyNoticePortal).toHaveAttribute('data-toast-layers', '2')

    const disclosure = bodyNoticePortal.locator('[data-toast-stack-toggle]')
    const olderNotice = bodyNoticePortal.locator('[data-toast-id="plain-12"]')
    await expect(disclosure).toBeVisible()
    await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    await expect(disclosure).toContainText('+2')
    // The count stands above the pile, out of every notice: the front one is as tall as it will be in the open list.
    const front = bodyNoticePortal.locator('[data-part="root"][data-index="0"]')
    await expect(bodyNoticePortal.locator('[data-part="root"] [data-toast-stack-toggle]')).toHaveCount(0)
    const frontClosed = (await front.boundingBox())!
    const countClosed = (await disclosure.boundingBox())!
    expect(countClosed.y + countClosed.height).toBeLessThanOrEqual(frontClosed.y)
    await expect(olderNotice).toHaveCSS('pointer-events', 'none')
    await expect(olderNotice).toHaveCSS('opacity', '0')
    await expect(olderNotice.locator('[aria-hidden="true"][inert]')).toHaveCount(1)

    // Activating disclosure via keyboard expands the stack without mouse hover, revealing older notices interactively.
    await disclosure.focus()
    await page.keyboard.press('Enter')
    await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    await expect(bodyNoticePortal).not.toHaveAttribute('data-toast-layers', /.+/)
    await expect(olderNotice).toHaveCSS('pointer-events', 'auto')
    await expect(olderNotice).toHaveCSS('opacity', '1')
    await expect(olderNotice.locator('[inert]')).toHaveCount(0)
    await expect(bodyNoticePortal.getByText('Draft saved 12')).toBeVisible()
    // Open, the count is above the oldest notice and the front one has kept its place and its size.
    expect(await front.boundingBox()).toEqual(frontClosed)
    const oldestOpen = (await olderNotice.boundingBox())!
    const countOpen = (await disclosure.boundingBox())!
    expect(countOpen.y + countOpen.height).toBeLessThanOrEqual(oldestOpen.y)

    // Pressing Escape collapses the expanded stack without dismissing notices.
    await page.keyboard.press('Escape')
    await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    await expect(bodyNoticePortal).toHaveAttribute('data-toast-layers', '2')

    // A pointer that only crosses the pile (60 ms on it) holds nothing open: the pile opens when the pointer rests.
    const openedByCrossing = await bodyNoticePortal.evaluate((region) => new Promise<boolean>((done) => {
      let opened = false
      const watch = new MutationObserver(() => {
        if (!region.hasAttribute('data-toast-layers')) opened = true
      })
      watch.observe(region, { attributes: true, attributeFilter: ['data-toast-layers'] })
      region.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }))
      setTimeout(() => region.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse' })), 60)
      setTimeout(() => {
        watch.disconnect()
        done(opened)
      }, 400)
    }))
    expect(openedByCrossing).toBe(false)
    await expect(disclosure).toHaveAttribute('aria-expanded', 'false')

    // Resting on the region expands the stack, and clicking disclosure while hovered explicitly collapses it.
    await bodyNoticePortal.hover()
    await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    await disclosure.click()
    await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    await page.mouse.move(5, 5)

    // With motion, a notice that arrives on the pile covers the front one only once it is in: at every frame one of
    // the two is fully drawn, and the page never shows through both.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'premium' })
    await stage.getByRole('button', { name: 'Animated' }).click()
    await expect(bodyNoticePortal.getByText('Draft saved 14')).toBeVisible()
    await waitFrames(page, 4)
    const leastDrawn = bodyNoticePortal.evaluate((region) => new Promise<number>((done) => {
      let least = 1
      const from = performance.now()
      const read = () => {
        const drawn = [...region.querySelectorAll<HTMLElement>('[data-part="root"]')]
          .filter((card) => card.dataset.index === '0' || card.dataset.index === '1')
          .map((card) => Number(getComputedStyle(card).opacity))
        least = Math.min(least, Math.max(...drawn))
        if (performance.now() - from < 700) requestAnimationFrame(read)
        else done(least)
      }
      requestAnimationFrame(read)
    }))
    await stage.getByRole('button', { name: 'Add plain' }).click()
    expect(await leastDrawn).toBeGreaterThan(0.9)
    await expect(disclosure).toContainText('+3')
    await page.mouse.move(5, 5)
    await stage.getByRole('button', { name: 'Animated' }).click()
    await setBenchState(page, { motion: 'off' })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    // `stack-down` and `stack-flat` render cleanly without overflow.
    for (const variant of ['stack-down', 'stack-flat'] as const) {
      await stage.getByRole('button', { name: `Mode: ${variant}` }).click()
      await waitFrames(page, 2)
      await expect(bodyNoticePortal).toHaveAttribute('data-toast-stack', variant)
      await expectNoHorizontalOverflow(stage)
    }

    await stage.getByRole('button', { name: 'Mode: column' }).click()
    await stage.getByRole('button', { name: 'Clear all' }).click()
    await expect(bodyNoticePortal).toHaveCount(0)
  })

  await test.step('in forced colours the region draws an outline only while it has the keyboard focus', async () => {
    await page.emulateMedia({ forcedColors: 'active' })
    const region = inlineSection.locator('[data-toasts]')
    await expect(region).toHaveCSS('outline-style', 'none')
    // The ring follows the keyboard: WebKit draws none on a focus moved after a click, whatever other key came between.
    await page.keyboard.press('Tab')
    await region.focus()
    await expect(region).toHaveCSS('outline-style', 'solid')
    await region.blur()
    await expect(region).toHaveCSS('outline-style', 'none')
    await page.emulateMedia({ forcedColors: 'none' })
  })

  await test.step('narrow widths [720, 360, 240], RTL direction and full responsive audit stay clean without overflow', async () => {
    await stage.getByRole('button', { name: 'Add long inline' }).click()
    const longInline = inlineSection.locator('[data-toast-id="inline-long"]')
    await expect(longInline).toBeVisible()

    for (const width of [720, 360, 240]) {
      await setStageWidth(page, width)
      await expectNoHorizontalOverflow(stage)
      if (width === 240) {
        const stageBox = (await stage.boundingBox())!
        const noticeBox = (await longInline.boundingBox())!
        expect(noticeBox.height).toBeGreaterThan(60)
        expect(noticeBox.x + noticeBox.width).toBeLessThanOrEqual(stageBox.x + stageBox.width + 1.5)
      }
    }
    await setStageWidth(page, null)

    // RTL flips inline and portaled notice internal alignment (`ps-4`/`pe-2`, `ms-auto`) without overflow.
    // Note: `src/styles/theme/motion.css:1281` uses `:dir(rtl)` which LightningCSS lowers to `:lang(...)`,
    // so `toast-progress` `transform-origin` under `<html dir="rtl" lang="en">` is tracked separately.
    await stage.getByRole('button', { name: 'Add undo' }).click()
    await setBenchState(page, { dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)

    const inlineSample = inlineSection.locator('[data-toast-id="sample"]')
    await expect(inlineSample).toHaveCSS('direction', 'rtl')
    const sampleTextBox = (await inlineSample.getByText('Inline preview notice').boundingBox())!
    const sampleUndoBox = (await inlineSample.getByRole('button', { name: 'Undo inline' }).boundingBox())!
    expect(sampleTextBox.x).toBeGreaterThan(sampleUndoBox.x)
    await expect(bodyNoticePortal).toHaveCSS('direction', 'rtl')

    await setBenchState(page, { dir: 'ltr' })
    await stage.getByRole('button', { name: 'Clear all' }).click()

    // A column taller than the window scrolls to its oldest notice. Closing one from the keyboard keeps the focus in it.
    // The bar that comes with it takes the padding at the end and leaves the notices as wide as they were. When it made
    // them narrower, a text that then wrapped changed the heights, the bar went, the text unwrapped and the bar came
    // back, without an end: the page froze until React stopped it with an error.
    const place = () => bodyNoticePortal.evaluate((region) => {
      const frames: HTMLElement[] = []
      for (let el = region.parentElement!; el !== document.body; el = el.parentElement!) frames.push(el)
      const scroller = frames.find((el) => getComputedStyle(el).overflowY === 'auto')!
      const frame = frames.find((el) => getComputedStyle(el).position === 'fixed')!.getBoundingClientRect()
      const notices = region.getBoundingClientRect()
      return { scrolls: scroller.scrollHeight > scroller.clientHeight, before: notices.left - frame.left, after: frame.right - notices.right }
    })
    for (const [width, dir] of [[1440, 'ltr'], [390, 'rtl'], [390, 'ltr']] as const) {
      await stage.getByRole('button', { name: 'Clear all' }).click()
      await setBenchState(page, { dir })
      await page.setViewportSize({ width, height: 900 })
      for (let i = 0; i < 2; i++) await stage.getByRole('button', { name: 'Add error' }).click()
      await page.setViewportSize({ width, height: 400 })
      await expect.poll(place).toEqual({ scrolls: false, before: 16, after: 16 })
      for (let i = 0; i < 8; i++) await stage.getByRole('button', { name: 'Add error' }).evaluate((button: HTMLElement) => button.click())
      await expect.poll(async () => (await place()).scrolls).toBe(true)
      expect(await place()).toEqual({ scrolls: true, before: 16, after: 16 })
    }
    const closers = bodyNoticePortal.getByRole('button', { name: /^Close the notice/ })
    await expect(closers).toHaveCount(10)
    await closers.last().scrollIntoViewIfNeeded()
    await expect(closers.last()).toBeInViewport({ ratio: 1 })
    await closers.last().focus()
    await page.keyboard.press('Enter')
    await expect(closers).toHaveCount(9)
    await expect(bodyNoticePortal).toBeFocused()
    await page.setViewportSize({ width: 1440, height: 900 })
    await stage.getByRole('button', { name: 'Clear all' }).click()

    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(inlineSection.getByText('Inline preview notice')).toBeVisible()
      },
    })
  })

  assertNoErrors()
})

test.describe('Toasts on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap actions, hidden fine-pointer key hint, 44px touch targets and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'toasts')
    const telemetry = stage.getByTestId('toasts-telemetry')
    const inlineSection = stage.getByTestId('inline-section')
    const scopedHost = stage.getByTestId('scoped-portal-host')
    const bodyNoticePortal = page.locator('body > [data-sigrid-portal="notice"] [data-toasts]')

    // Inline notice tap works and respects 44px touch targets.
    await inlineSection.getByRole('button', { name: 'Undo inline' }).tap()
    await expect(telemetry).toContainText('inlineUndo:1')

    // Portaled undo & error notices adapt to 390px, hide keyboard key hint on coarse pointer, and respond to taps.
    await stage.getByRole('button', { name: 'Add undo' }).tap()
    await stage.getByRole('button', { name: 'Add error' }).tap()
    await expect(bodyNoticePortal.getByText('Folder moved 1')).toBeVisible()
    await expect(bodyNoticePortal.getByText('Sync failed 2')).toBeVisible()
    await expect(bodyNoticePortal.locator('[data-slot="toast-hint"]')).toBeHidden()

    await bodyNoticePortal.getByRole('button', { name: 'Undo move' }).tap()
    await expect(telemetry).toContainText('undo:1')

    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectTouchTargets(bodyNoticePortal, 44)
    await expectCleanAudit(page, { touch: true })

    // Dismissing the undo notice via close button tap leaves the error notice cleanly visible.
    await bodyNoticePortal.getByRole('button', { name: 'Close the notice: Folder moved 1' }).tap()
    await expect(bodyNoticePortal.getByText('Folder moved 1')).toBeHidden()

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectTouchTargets(stage, 44)
    await expectTouchTargets(bodyNoticePortal, 44)
    await expectCleanAudit(page, { touch: true })

    // Scoped PortalContainerProvider sets and cleans up `--toasts-room` on touch mobile too.
    await stage.getByRole('button', { name: 'Clear all' }).tap()
    await stage.getByRole('button', { name: 'Mount scoped' }).tap()
    await expect(scopedHost.getByText('Scoped preview notice')).toBeVisible()
    await expect
      .poll(() => scopedHost.evaluate((el) => el.style.getPropertyValue('--toasts-room').trim()))
      .toMatch(/^[1-9]\d*px$/)
    await stage.getByRole('button', { name: 'Unmount scoped' }).tap()
    await expect
      .poll(() => scopedHost.evaluate((el) => el.style.getPropertyValue('--toasts-room').trim()))
      .toBe('')

    assertNoErrors()
  })
})

// An error notice stays until it is closed: the buttons of a `Panel`'s foot and of a centred `Dialog`'s foot must stay
// clear of the stack (`--toasts-room`, above the frame's own foot `--bottom-bar-room`), and nothing moves without notices.
type Rect = { x: number; y: number; width: number; height: number }
const meets = (a: Rect, b: Rect) =>
  a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5

async function rectsOf(buttons: Locator): Promise<Rect[]> {
  const out: Rect[] = []
  for (const button of await buttons.all()) {
    const box = await button.boundingBox()
    expect(box).not.toBeNull()
    out.push(box!)
  }
  return out
}

async function expectClearOfNotices(page: Page, buttons: Locator) {
  const stack = page.locator('body > [data-sigrid-portal="notice"] [data-toasts]')
  await expect(stack.locator('[data-toast-id]').first()).toBeVisible()
  await waitFrames(page, 2)
  const notices = await rectsOf(stack.locator('[data-toast-id]'))
  const rects = await rectsOf(buttons)
  expect(rects.length).toBeGreaterThan(0)
  for (const rect of rects) for (const notice of notices) expect(meets(rect, notice), `button ${JSON.stringify(rect)} under notice ${JSON.stringify(notice)}`).toBe(false)
}

async function checkFootsClear(page: Page, press: (target: Locator) => Promise<void>) {
  const { stage, assertNoErrors } = await openBench(page, 'toasts-footers', { fullscreen: true })
  const telemetry = stage.getByTestId('toasts-footers-telemetry')
  const panelFoot = stage.locator('[data-slot="panel-footer"]').getByRole('button')
  for (const state of [{ scheme: 'light', dir: 'ltr' }, { scheme: 'dark', dir: 'ltr' }, { scheme: 'light', dir: 'rtl' }] as const) {
    await setBenchState(page, state)
    await waitFrames(page, 2)
    const resting = await rectsOf(panelFoot)

    // The panel's foot, under an error notice.
    await press(stage.getByRole('button', { name: 'Show error', exact: true }))
    await expect(telemetry).toContainText('notices:1')
    await expectClearOfNotices(page, panelFoot)
    await press(stage.getByRole('button', { name: 'Leave the room', exact: true }))
    await expect(telemetry).toContainText('left:')
    await press(stage.getByRole('button', { name: 'Clear notices', exact: true }))
    await expect(telemetry).toContainText('notices:0')
    await waitFrames(page, 2)
    expect(await rectsOf(panelFoot)).toEqual(resting)

    // The centred dialog's foot: an error told while it is open.
    await press(stage.getByRole('button', { name: 'Open receipt', exact: true }))
    const dialog = page.getByRole('dialog', { name: 'Receipt' })
    await expect(dialog).toBeVisible()
    const dialogFoot = dialog.locator('[data-slot="dialog-footer"]').getByRole('button')
    await press(dialog.getByRole('button', { name: 'Show error', exact: true }))
    await expectClearOfNotices(page, dialogFoot)
    await press(dialog.locator('[data-slot="dialog-footer"]').getByRole('button', { name: 'Close', exact: true }))
    await expect(dialog).toBeHidden()
    await press(stage.getByRole('button', { name: 'Clear notices', exact: true }))
    await expect(telemetry).toContainText('notices:0')

    // The side sheet's foot, which already kept clear of the stack, now also above the frame's own foot.
    await press(stage.getByRole('button', { name: 'Open details', exact: true }))
    const sheet = page.getByRole('dialog', { name: 'Details' })
    await expect(sheet).toBeVisible()
    const sheetFoot = sheet.locator('[data-slot="sheet-footer"]').getByRole('button')
    await press(sheet.getByRole('button', { name: 'Show error', exact: true }))
    await expectClearOfNotices(page, sheetFoot)
    // A sheet that covers a narrow window covers the frame's foot too: the stack stands on the bottom of the window
    // (16px from it), not over a bar that is out of sight, and goes back above the bar when the sheet closes.
    const view = page.viewportSize()!
    const noticeGap = async () => {
      const box = (await page.locator('body > [data-sigrid-portal="notice"] [data-toasts] [data-toast-id]').last().boundingBox())!
      return view.height - (box.y + box.height)
    }
    if (view.width < 640) await expect.poll(noticeGap).toBeLessThanOrEqual(17)
    await press(sheet.getByRole('button', { name: 'Done', exact: true }))
    if (view.width < 640) await expect.poll(noticeGap).toBeGreaterThan(17)
    await expect(sheet).toBeHidden()
    await press(stage.getByRole('button', { name: 'Clear notices', exact: true }))
    await expect(telemetry).toContainText('notices:0')
  }
  assertNoErrors()
}

test('Notices keep clear of the buttons of a Panel foot, a centred Dialog foot and a sheet foot at 1440px', async ({ page }) => {
  await checkFootsClear(page, (target) => target.click())
})

test.describe('Notices over footers on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('Notices keep clear of the buttons of a Panel foot, a centred Dialog foot and a sheet foot at 390px', async ({ page }) => {
    await checkFootsClear(page, (target) => target.tap())
  })
})
