// Per-component Playwright E2E suite for `Empty`, `Note`, `SaveStatus`, `Steps`, `PermissionRequest`,
// `ChangeSummary`, `ToolCallCard`, `ToolCallGroup`, `Reasoning`, `ToolCall`, `Suggestions`, and `Calendar`
// (behavior, keyboard navigation, live status/alert announcements, container adaptivity [720, 360, 240],
// RTL layout, light/dark contrast audits, and mobile touch targets).
import { expect, test, type Locator } from 'playwright/test'
import {
  clearInteractionEvents,
  expectCleanAudit,
  expectNoHorizontalOverflow,
  expectResponsiveSweep,
  expectTouchTargets,
  getInteractionEvents,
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

/**
 * Verifies Calendar's 7-column compact touch cells and header nav buttons meet Sigrid's documented
 * `--touch-control` floor (36px) on a 390px phone screen while staying inside the viewport.
 */
async function expectCalendarTouchTargets(calendar: Locator, minPx = 36): Promise<void> {
  const report = await calendar.evaluate((node, min) => {
    const issues: string[] = []
    let checked = 0
    const buttons = node.querySelectorAll<HTMLElement>('button:not(:disabled):not([aria-disabled="true"])')
    for (const el of buttons) {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked += 1
      if (rect.width < min - 0.5 || rect.height < min - 0.5) {
        const name = el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName
        issues.push(`${name} (${Math.round(rect.width)}x${Math.round(rect.height)})`)
      }
    }
    return { checked, issues }
  }, minPx)
  expect(report.checked).toBeGreaterThan(0)
  expect(report.issues, `Calendar buttons smaller than ${minPx}px touch floor`).toEqual([])
}

test('compact steps keep distinct marks, progress and current position without color or motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  const { stage, assertNoErrors } = await openBench(page, 'feedback-status', { width: 342 })
  const steps = stage.getByRole('list', { name: 'Import overview' })
  for (const [state, icon] of [['done', 'check'], ['running', 'clock'], ['error', 'error'], ['skipped', 'minus']]) {
    await expect(steps.locator(`[data-state="${state}"] [data-icon="${icon}"] svg`)).toBeVisible()
  }
  await expect(steps.locator('[data-slot="step-dot"][data-state="upcoming"]')).toHaveCSS('border-top-style', 'solid')
  const active = stage.getByRole('list', { name: 'Release pipeline' }).locator('[aria-current="step"] [data-slot="step-dot"]')
  await expect(active).toHaveCSS('outline-style', 'solid')
  const bar = steps.getByRole('progressbar', { name: 'Parse' })
  await expect(bar).toHaveAttribute('aria-valuenow', '65')
  const track = await requireBox(bar)
  const fill = await requireBox(bar.locator('[data-slot="progress-range"]'))
  expect((fill.x + fill.width - track.x) / track.width).toBeCloseTo(0.65, 1)
  await setStageWidth(page, 720)
  await expect(bar).toBeVisible()
  await expect(steps.getByText('Parse', { exact: false })).toBeVisible()
  assertNoErrors()
})

test('ChangeSummary rows are still at first paint, a row added later fades in and a removed row goes at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The opacity of every row, sampled at each frame from the first paint on and when
  // the page changes: a row that fades is seen below 1.
  await page.addInitScript(() => {
    const seen = new Set<string>()
    ;(window as unknown as { __rowFades: Set<string> }).__rowFades = seen
    const sample = () => {
      for (const row of document.querySelectorAll<HTMLElement>('[data-slot="change-summary-row"]')) {
        if (Number(getComputedStyle(row).opacity) < 0.99) seen.add(row.querySelector('[data-slot="change-summary-label"]')?.textContent ?? '')
      }
    }
    const eachFrame = () => {
      sample()
      requestAnimationFrame(eachFrame)
    }
    requestAnimationFrame(eachFrame)
    // Also when a row is added: on a slow machine its whole fade can pass between two frames.
    new MutationObserver(sample).observe(document, { childList: true, subtree: true })
  })
  const { stage, assertNoErrors } = await openBench(page, 'feedback-status', { motion: 'premium' })
  const section = stage.getByTestId('permission-change-section')
  const rows = section.locator('[data-slot="change-summary-row"]')
  const fades = () => page.evaluate(() => [...(window as unknown as { __rowFades: Set<string> }).__rowFades])

  await expect(rows).toHaveCount(5)
  await waitFrames(page, 20)
  expect(await fades()).toEqual([])

  await section.getByRole('button', { name: 'Add change', exact: true }).click()
  await expect(rows).toHaveCount(6)
  await expect.poll(fades).toEqual(['Docs pages'])
  await expect(rows.last()).toHaveCSS('opacity', '1')

  const left = await section.getByRole('button', { name: 'Remove change', exact: true }).evaluate(async (button) => {
    ;(button as HTMLElement).click()
    await Promise.resolve()
    return document.querySelectorAll('[data-slot="change-summary-row"]').length
  })
  expect(left).toBe(5)

  // Minimal (no `row-enter`) and motion off: a row added comes at once, not one frame unseen.
  // Minimal is the bench's motion on with the `quiet` preset (its `off` also turns `MotionProvider` off).
  for (const motion of ['quiet', 'off'] as const) {
    await page.evaluate((m) => (window as unknown as { __sigridBench: { setMotion: (m: string) => void } }).__sigridBench.setMotion(m), motion)
    await waitFrames(page, 2)
    await page.evaluate(() => (window as unknown as { __rowFades: Set<string> }).__rowFades.clear())
    await section.getByRole('button', { name: 'Add change', exact: true }).click()
    await expect(rows).toHaveCount(6)
    await waitFrames(page, 10)
    expect(await fades()).toEqual([])
    expect(await rows.last().evaluate((node) => node.getAnimations().length)).toBe(0)
    await section.getByRole('button', { name: 'Remove change', exact: true }).click()
    await expect(rows).toHaveCount(5)
  }
  assertNoErrors()
})

test('tool cards show a stopwatch during execution and a clock while waiting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  const { stage, assertNoErrors } = await openBench(page, 'feedback-status')
  const pending = stage.getByTestId('pending-tools')
  await expect(pending.getByRole('button')).toHaveAccessibleName('Pending')
  await expect(pending.getByRole('button').locator('[data-icon="clock"]')).toBeVisible()
  await expect(pending.getByRole('status')).toHaveText('Pending')
  const group = stage.getByTestId('tool-call-group-wrap')
  const head = group.locator('[data-slot="tool-call-group-head"]')
  await expect(head.locator('[data-icon="timer"]')).toBeVisible()
  await head.click()
  await expect(group.locator('[data-status="running"] [data-slot="tool-call-card-status"] [data-icon="timer"]')).toBeVisible()
  await expect(group.locator('[data-status="pending"] [data-slot="tool-call-card-status"] [data-icon="clock"]')).toBeVisible()
  await group.getByRole('button', { name: 'Toggle running tool' }).click()
  await expect(head.locator('[data-icon="clock"]')).toBeVisible()
  await expect(head).toContainText('Pending')
  await expect(head).toContainText('1 failed')
  await expect(group.locator('[data-slot="tool-call-group"] > [role="status"]')).toHaveText('Pending, 1 failed')
  await group.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(head).toContainText('Used 4 tools')
  await expect(head.locator('[data-icon="clock"]')).toHaveCount(0)
  assertNoErrors()
})

test('Empty, Note, SaveStatus, Steps, PermissionRequest, ChangeSummary, ToolCallCard, ToolCallGroup, Reasoning, ToolCall, Suggestions and Calendar behavior, resizing and adaptivity', async ({ page }) => {
  const { stage, assertNoErrors } = await openBench(page, 'feedback-status')
  const telemetry = stage.getByTestId('feedback-telemetry')

  const emptyNoteSection = stage.getByTestId('empty-note-section')
  const saveStatusSection = stage.getByTestId('save-status-section')
  const stepsSection = stage.getByTestId('steps-section')
  const stepsHorizontalWrap = stepsSection.getByTestId('steps-horizontal-wrap')
  const stepsVerticalWrap = stepsSection.getByTestId('steps-vertical-wrap')
  const permissionChangeSection = stage.getByTestId('permission-change-section')
  const agentToolsSection = stage.getByTestId('agent-tools-section')
  const calendarSection = stage.getByTestId('calendar-section')

  await test.step('Empty renders icon, title, description, interactive primary action; Note renders all 4 tones with live roles and contrast in light and dark', async () => {
    const empty = emptyNoteSection.locator('[data-slot="empty"]')
    await expect(empty.locator('[data-slot="empty-icon"]')).toHaveAttribute('aria-hidden', 'true')
    await expect(empty.locator('[data-slot="empty-icon"] svg')).toHaveCount(1)
    await expect(empty.locator('[data-slot="empty-title"]')).toHaveText('No audit reports yet')
    await expect(empty.locator('[data-slot="empty-description"]')).toContainText('Run a workspace scan')

    const createBtn = empty.getByRole('button', { name: 'Create report', exact: true })
    const scope = empty.getByText('Projects and Archives')
    await expect(scope).toBeVisible()
    await expect(empty.locator('[data-slot="disclosure-heading"]')).toContainText('2 folders')
    await setStageWidth(page, 240)
    await expect(scope).toBeHidden()
    await expect(createBtn).toBeVisible()
    const reveal = empty.getByRole('button', { name: 'Scan scope 2 folders' })
    await reveal.press('Enter')
    await expect(scope).toBeVisible()
    await expect(reveal).toHaveAccessibleName('Scan scope 2 folders')
    await setStageWidth(page, null)
    await expect(createBtn).toHaveAttribute('data-variant', 'default')
    await createBtn.click()
    await expect(telemetry).toContainText('empty:1')

    // All 5 exact NoteTone variants (`info`, `progress`, `success`, `warning`, `error`).
    const noteInfo = emptyNoteSection.getByTestId('note-info')
    const noteProgress = emptyNoteSection.getByTestId('note-progress')
    const noteSuccess = emptyNoteSection.getByTestId('note-success')
    const noteWarning = emptyNoteSection.getByTestId('note-warning')
    const noteError = emptyNoteSection.getByTestId('note-error')

    await expect(noteInfo).toHaveAttribute('data-tone', 'info')
    await expect(noteInfo).not.toHaveAttribute('role', 'alert')
    await expect(noteInfo.locator('[data-slot="note-title"]')).toContainText('Information:')
    await expect(noteInfo.locator('[data-slot="note-description"]')).toContainText('Search indexes rebuild')

    const services = noteInfo.getByRole('button', { name: 'Affected services' })
    await expect(noteInfo.getByText('Full-text search')).toBeHidden()
    await services.press('Enter')
    await expect(noteInfo.getByText('Full-text search')).toBeVisible()
    await services.press('Space')
    await expect(noteSuccess.locator('[data-slot="disclosure"]')).toHaveCount(0)
    await expect(noteSuccess).toHaveAttribute('data-tone', 'success')
    await expect(noteSuccess).not.toHaveAttribute('role', 'alert')
    await expect(noteSuccess.locator('[data-slot="note-title"]')).toContainText('Success:')

    // Work in progress has its own mark, word and fill, and no live role; the same note says the result when it ends.
    await expect(noteProgress).toHaveAttribute('data-tone', 'progress')
    await expect(noteProgress).not.toHaveAttribute('role', 'alert')
    await expect(noteProgress.locator('[data-slot="note-title"]')).toContainText('In progress:')
    await expect(noteProgress.locator('[data-slot="note-icon"] [data-icon]')).toHaveAttribute('data-icon', 'clock')
    await expect(noteInfo.locator('[data-slot="note-icon"] [data-icon]')).toHaveAttribute('data-icon', 'info')

    // `announce={false}` suppresses `role="alert"` on static warning facts.
    await expect(noteWarning).toHaveAttribute('data-tone', 'warning')
    await expect(noteWarning).not.toHaveAttribute('role', 'alert')
    await expect(noteWarning.locator('[data-slot="note-title"]')).toContainText('Warning:')

    // Error note announces with `role="alert"`, renders items list and fires optional action button.
    await expect(noteError).toHaveAttribute('data-tone', 'error')
    await expect(noteError).toHaveAttribute('role', 'alert')
    await expect(noteError.locator('[data-slot="note-title"]')).toContainText('Error:')
    await expect(noteError.locator('[data-slot="note-items"] li')).toHaveCount(2)
    await noteError.getByRole('button', { name: 'Retry sync', exact: true }).click()
    await expect(telemetry).toContainText('note:1')

    // Distinct status surfaces in light and dark schemes, both passing `auditPage` contrast checks.
    const lightInfoBg = await noteInfo.evaluate((el) => getComputedStyle(el).backgroundColor)
    const lightProgressBg = await noteProgress.evaluate((el) => getComputedStyle(el).backgroundColor)
    const lightSuccessBg = await noteSuccess.evaluate((el) => getComputedStyle(el).backgroundColor)
    const lightWarningBg = await noteWarning.evaluate((el) => getComputedStyle(el).backgroundColor)
    const lightErrorBg = await noteError.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(new Set([lightInfoBg, lightProgressBg, lightSuccessBg, lightWarningBg, lightErrorBg]).size).toBe(5)

    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'dark' })
    const darkErrorBg = await noteError.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(darkErrorBg).not.toBe(lightErrorBg)
    const darkInfoBg = await noteInfo.evaluate((el) => getComputedStyle(el).backgroundColor)
    const darkProgressBg = await noteProgress.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(darkProgressBg).not.toBe(darkInfoBg)
    await expectCleanAudit(page)
    await setBenchState(page, { scheme: 'light' })

    // The end of the work is told to the interaction bridge once (the app's sounds answer it); its start is not.
    const told = async () => (await getInteractionEvents(page)).filter((event) => event.source === 'program').map((event) => `${event.kind}:${event.label}`)
    await clearInteractionEvents(page)
    await noteProgress.getByRole('button', { name: 'Finish sending', exact: true }).click()
    await expect(telemetry).toContainText('job:success')
    await expect(noteProgress).toHaveAttribute('data-tone', 'success')
    await expect(noteProgress.locator('[data-slot="note-title"]')).toContainText('Success:')
    expect(await noteProgress.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(lightSuccessBg)
    await expect.poll(told).toEqual(['commit:Weekly report sent'])
    await noteProgress.getByRole('button', { name: 'Send again', exact: true }).click()
    await expect(noteProgress).toHaveAttribute('data-tone', 'progress')
    expect(await told()).toEqual(['commit:Weekly report sent'])
  })

  await test.step('SaveStatus cycles all states (saved, saving, unsaved, failed, custom offline label) and Retry recovers focus to status live region', async () => {
    const saveRoot = saveStatusSection.locator('[data-slot="save-status"]')
    const liveStatus = saveRoot.getByRole('status')

    await expect(liveStatus).toHaveAttribute('aria-atomic', 'true')
    await expect(liveStatus).toHaveText('Saved')
    await expect(saveRoot.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0)

    await saveStatusSection.getByRole('button', { name: 'Saving', exact: true }).click()
    await expect(liveStatus).toHaveText('Saving…')
    await expect(telemetry).toContainText('save:saving')

    await saveStatusSection.getByRole('button', { name: 'Unsaved', exact: true }).click()
    await expect(liveStatus).toHaveText('Unsaved changes')
    await expect(telemetry).toContainText('save:unsaved')

    await saveStatusSection.getByRole('button', { name: 'Offline', exact: true }).click()
    await expect(liveStatus).toHaveText('Offline · saved locally')
    await expect(telemetry).toContainText('save:offline')

    await saveStatusSection.getByRole('button', { name: 'Failed', exact: true }).click()
    await expect(liveStatus).toHaveText('Could not save')
    await expect(liveStatus).toHaveAttribute('class', /text-destructive/)
    const retryBtn = saveRoot.getByRole('button', { name: 'Retry', exact: true })
    const details = saveRoot.getByRole('button', { name: 'Failure details' })
    await details.press('Enter')
    await expect(saveRoot.getByText('The server is offline.')).toBeVisible()
    await details.click()
    await expect(saveRoot.getByText('The server is offline.')).toBeHidden()
    await expect(retryBtn).toBeVisible()

    // Clicking Retry invokes `onRetry`, recovers to `Saved`, removes Retry, and restores focus to `role="status"`.
    await retryBtn.focus()
    await retryBtn.click()
    await expect(telemetry).toContainText('save:saved saveRetries:1')
    await expect(liveStatus).toHaveText('Saved')
    await expect(liveStatus).toBeFocused()
    await expect(retryBtn).toHaveCount(0)
    await expect(details).toHaveCount(0)
  })

  await test.step('Steps horizontal & vertical orientations cover done/current/upcoming/running/error/skipped/disabled, navigation and retry', async () => {
    const hList = stepsHorizontalWrap.locator('ol[data-slot="steps"]')
    await expect(hList).toHaveAttribute('data-orientation', 'horizontal')
    const hItems = hList.locator('[data-slot="step"]')
    await expect(hItems).toHaveCount(4)

    await expect(hItems.nth(0)).toHaveAttribute('data-state', 'done')
    await expect(hItems.nth(1)).toHaveAttribute('data-state', 'current')
    await expect(hItems.nth(1)).toHaveAttribute('aria-current', 'step')
    await expect(hItems.nth(2)).toHaveAttribute('data-state', 'upcoming')
    await expect(hItems.nth(3)).toHaveAttribute('data-state', 'upcoming')

    // Stepping forward via Next step advances `aria-current="step"` and lights connector lines.
    const nextStepBtn = stepsHorizontalWrap.getByRole('button', { name: 'Next step', exact: true })
    const prevStepBtn = stepsHorizontalWrap.getByRole('button', { name: 'Previous step', exact: true })
    await nextStepBtn.click()
    await expect(hItems.nth(2)).toHaveAttribute('aria-current', 'step')
    await expect(hItems.nth(1)).toHaveAttribute('data-state', 'done')
    await expect(hItems.nth(1).locator('[data-slot="step-line"]')).toHaveAttribute('data-lit', '')
    await expect(telemetry).toContainText('hStep:2')

    // Clicking a completed step jumps directly back to it.
    await hList.getByRole('button', { name: /^Scope/ }).click()
    await expect(hItems.nth(0)).toHaveAttribute('aria-current', 'step')
    await expect(prevStepBtn).toBeDisabled()
    await expect(telemetry).toContainText('hStep:0')

    // Step forward once to leave horizontal path at step 1 (`Verify`).
    await nextStepBtn.click()
    await expect(hItems.nth(1)).toHaveAttribute('aria-current', 'step')
    await expect(telemetry).toContainText('hStep:1')

    // Vertical Steps: done (with meta), running (with progress bar), error (with Retry from here), skipped, disabled (with reason).
    const vList = stepsVerticalWrap.locator('ol[data-slot="steps"]')
    await expect(vList).toHaveAttribute('data-orientation', 'vertical')
    const vItems = vList.locator('[data-slot="step"]')
    await expect(vItems).toHaveCount(5)

    await expect(vItems.nth(0)).toHaveAttribute('data-state', 'done')
    await expect(vItems.nth(0).locator('[data-slot="step-meta"]')).toHaveText('12 s')
    await expect(vItems.nth(1)).toHaveAttribute('data-state', 'running')
    await expect(vItems.nth(1).locator('[data-slot="step-progress"] [role="progressbar"]')).toHaveAttribute('aria-valuenow', '65')
    await expect(vItems.nth(2)).toHaveAttribute('data-state', 'error')
    await expect(vItems.nth(2)).toHaveAttribute('aria-current', 'step')
    await expect(vItems.nth(3)).toHaveAttribute('data-state', 'skipped')
    await expect(vItems.nth(4)).toHaveAttribute('data-disabled', '')
    await expect(vItems.nth(4).locator('[data-slot="step-reason"]')).toHaveText('Resolve validation first')
    await expect(vItems.nth(4).locator('button[data-slot="step-name"]')).toHaveCount(0)

    // Clicking completed vertical step selects it; clicking `Retry from here` clears error and unlocks disabled step.
    await vList.getByRole('button', { name: /^Upload/ }).click()
    await expect(vItems.nth(0)).toHaveAttribute('aria-current', 'step')
    await expect(telemetry).toContainText('vStep:0')

    await vList.getByRole('button', { name: 'Retry from here', exact: true }).click()
    await expect(telemetry).toContainText('vStep:4 stepRetries:1')
    await expect(vItems.nth(2)).toHaveAttribute('data-state', 'done')
    await expect(vList.getByRole('button', { name: 'Retry from here', exact: true })).toHaveCount(0)
    await expect(vItems.nth(4)).toHaveAttribute('aria-current', 'step')
    await expect(vItems.nth(4)).not.toHaveAttribute('data-disabled', '')
  })

  await test.step('PermissionRequest switches scope and handles Allow, Change and Deny; ChangeSummary renders all 4 tones and tabular figures', async () => {
    const permCard = permissionChangeSection.locator('[data-slot="permission-request"]')
    await expect(permCard).toHaveAttribute('data-state', 'asking')
    await expect(permCard.locator('[data-slot="permission-request-items"] > li')).toHaveCount(2)
    await expect(permCard.locator('[data-slot="note"][data-tone="warning"]')).toBeVisible()

    // Select `This session` scope then Allow -> collapses into decided status line and focuses card.
    const sessionScope = permCard.getByRole('button', { name: 'This session', exact: true })
    await sessionScope.click()
    await expect(sessionScope).toHaveAttribute('aria-pressed', 'true')
    await expect(telemetry).toContainText('permScope:session')

    await permCard.getByRole('button', { name: 'Allow', exact: true }).click()
    await expect(permCard).toHaveAttribute('data-state', 'allowed')
    await expect(permCard.getByRole('status')).toHaveText('Allowed (session)')
    await expect(permCard).toBeFocused()
    await expect(telemetry).toContainText('perm:allowed permEvents:1')

    // Change returns to asking state; switch to `Always` and Deny.
    await permCard.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(permCard).toHaveAttribute('data-state', 'asking')
    await permCard.getByRole('button', { name: 'Always', exact: true }).click()
    await expect(telemetry).toContainText('permScope:always')
    await permCard.getByRole('button', { name: 'Deny', exact: true }).click()
    await expect(permCard).toHaveAttribute('data-state', 'denied')
    await expect(permCard.getByRole('status')).toHaveText('Denied (always)')
    await expect(telemetry).toContainText('perm:denied permEvents:2')

    // Return to asking state so `PermissionRequest` is tested at full richness during responsive & RTL sweep.
    await permCard.getByRole('button', { name: 'Change', exact: true }).click()
    await expect(permCard).toHaveAttribute('data-state', 'asking')

    // ChangeSummary: all 4 tones (`good`, `bad`, `warning`, `neutral`), explicit up/down/flat icons, tabular figures.
    const summary = permissionChangeSection.locator('[data-slot="change-summary"]')
    await expect(summary).toHaveAttribute('aria-label', 'Release impact')
    await expect(summary.locator('[data-slot="change-summary-period"]')).toHaveText('Since v0.0.40')
    const rows = summary.locator('[data-slot="change-summary-row"]')
    await expect(rows).toHaveCount(5)
    await expect(rows.nth(0)).toHaveAttribute('data-tone', 'good')
    await expect(rows.nth(1)).toHaveAttribute('data-tone', 'good')
    await expect(rows.nth(2)).toHaveAttribute('data-tone', 'bad')
    await expect(rows.nth(3)).toHaveAttribute('data-tone', 'warning')
    await expect(rows.nth(4)).toHaveAttribute('data-tone', 'neutral')

    await expect(rows.nth(0).locator('[data-slot="change-summary-text"]')).toHaveCSS('font-variant-numeric', 'tabular-nums')
    await expect(rows.nth(0).locator('[data-slot="change-summary-trend"] [data-icon="moveUp"]')).toHaveCount(1)
    await expect(rows.nth(1).locator('[data-slot="change-summary-trend"] [data-icon="moveDown"]')).toHaveCount(1)
    await expect(rows.nth(2).locator('[data-slot="change-summary-trend"] [data-icon="moveUp"]')).toHaveCount(1)
    await expect(rows.nth(3).locator('[data-slot="change-summary-trend"] [data-icon="alert"]')).toHaveCount(1)
    await expect(rows.nth(4).locator('[data-slot="change-summary-trend"] [data-icon="minus"]')).toHaveCount(1)
  })

  await test.step('ToolCallCard, ToolCallGroup, Reasoning, ToolCall and Suggestions toggle details, recover errors and fire callbacks', async () => {
    // Standalone ToolCallCard expand/collapse with tokenized JSON arguments & result.
    const standaloneWrap = agentToolsSection.getByTestId('standalone-tool-card')
    const standaloneCard = standaloneWrap.locator('[data-slot="tool-call-card"]')
    const standaloneHead = standaloneCard.locator('[data-slot="tool-call-card-head"]')
    const standaloneBody = standaloneCard.locator('[data-slot="tool-call-card-body"]')

    const cardSummary = standaloneCard.locator('[data-slot="tool-call-card-summary"]')
    await expect(cardSummary).toHaveText('3 matches')
    await expect(standaloneCard).toHaveAttribute('data-status', 'success')
    await expect(standaloneHead).toHaveAttribute('aria-expanded', 'false')
    await expect(standaloneBody).toBeHidden()

    await standaloneHead.click()
    await expect(standaloneHead).toHaveAttribute('aria-expanded', 'true')
    await expect(standaloneBody).toBeVisible()
    await expect(cardSummary).toHaveCount(0)
    await expect(standaloneBody).toContainText('"query"')
    await expect(standaloneBody).toContainText('"steps rtl"')
    await expect(standaloneBody).toContainText('"count"')

    await standaloneHead.click()
    await expect(standaloneHead).toHaveAttribute('aria-expanded', 'false')
    await expect(standaloneBody).toBeHidden()

    // ToolCallGroup summarizing running, success, error (auto-open + Retry), and pending ToolCallCards.
    const groupWrap = agentToolsSection.getByTestId('tool-call-group-wrap')
    const group = groupWrap.locator('[data-slot="tool-call-group"]')
    const groupHead = group.locator('[data-slot="tool-call-group-head"]')
    await expect(group).toHaveAttribute('data-running', '')
    await expect(groupHead).toContainText('Using tools…')
    await expect(groupHead).toContainText('1 failed')

    await groupHead.click()
    await expect(groupHead).toHaveAttribute('aria-expanded', 'true')
    const cards = group.locator('[data-slot="tool-call-card"]')
    await expect(cards).toHaveCount(4)
    await expect(cards.nth(0)).toHaveAttribute('data-status', 'success')
    await expect(cards.nth(1)).toHaveAttribute('data-status', 'running')
    await expect(cards.nth(2)).toHaveAttribute('data-status', 'error')
    await expect(cards.nth(3)).toHaveAttribute('data-status', 'pending')

    // Running card expands to show `Waiting for result…`; error card auto-opened with error details & Retry.
    await cards.nth(1).locator('[data-slot="tool-call-card-head"]').click()
    await expect(cards.nth(1).locator('[data-slot="tool-call-card-body"]')).toContainText('Waiting for result…')

    await expect(cards.nth(2).locator('[data-slot="tool-call-card-head"]')).toHaveAttribute('aria-expanded', 'true')
    await expect(cards.nth(2).locator('[data-slot="tool-call-card-error"]')).toContainText('Exit code 1: selector mismatch')
    await cards.nth(2).getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(telemetry).toContainText('toolRetries:1')
    await expect(cards.nth(2)).toHaveAttribute('data-status', 'success')
    await expect(cards.nth(2).locator('[data-slot="tool-call-card-head"]')).toHaveAttribute('aria-expanded', 'false')
    await expect(group.locator('[data-slot="tool-call-group-failed"]')).toHaveCount(0)

    // Finishing the running tool transitions group summary from `Using tools…` to `Used 4 tools`.
    await groupWrap.getByRole('button', { name: 'Toggle running tool', exact: true }).click()
    await expect(group).not.toHaveAttribute('data-running', '')
    await expect(groupHead).toContainText('Used 4 tools')
    await expect(telemetry).toContainText('scan:success')

    // Reasoning streaming -> auto-close on done -> manual expand/collapse; plus pre-done Reasoning & ToolCall rows.
    const reasoningStreaming = agentToolsSection.getByTestId('reasoning-streaming')
    const streamingTrigger = reasoningStreaming.locator('[data-slot="disclosure-row"]')
    const streamingPanel = reasoningStreaming.locator('[data-slot="disclosure-panel"]')
    await expect(reasoningStreaming.locator('[data-slot="reasoning"]')).toHaveAttribute('data-busy', '')
    await expect(streamingTrigger).toContainText('Thinking')
    await expect(streamingTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(streamingPanel).toBeVisible()

    await agentToolsSection.getByRole('button', { name: 'Toggle reasoning busy', exact: true }).click()
    await expect(reasoningStreaming.locator('[data-slot="reasoning"]')).not.toHaveAttribute('data-busy', '')
    await expect(streamingTrigger).toContainText('Thought for 4 s')
    await expect(streamingTrigger).toHaveAttribute('aria-expanded', 'false')
    await expect(streamingPanel).toBeHidden()
    await expect(telemetry).toContainText('reasoning:done')

    // Manual toggle re-opens finished Reasoning block.
    await streamingTrigger.click()
    await expect(streamingTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(streamingPanel).toBeVisible()

    const reasoningDone = agentToolsSection.getByTestId('reasoning-done')
    const doneTrigger = reasoningDone.locator('[data-slot="disclosure-row"]')
    await expect(doneTrigger).toContainText('Thought for 6 s')
    await expect(doneTrigger).toHaveAttribute('aria-expanded', 'false')
    await doneTrigger.click()
    await expect(doneTrigger).toHaveAttribute('aria-expanded', 'true')
    await expect(reasoningDone.locator('[data-slot="reasoning-text"]')).toContainText('logical margins in RTL mode')

    // ToolCall expandable, static non-expandable, and error rows.
    const tcExpand = agentToolsSection.getByTestId('tool-call-expandable')
    const tcExpandBtn = tcExpand.locator('[data-slot="disclosure-row"]')
    await expect(tcExpandBtn).toHaveAttribute('aria-expanded', 'false')
    await tcExpandBtn.click()
    await expect(tcExpandBtn).toHaveAttribute('aria-expanded', 'true')
    await expect(tcExpand.locator('[data-slot="tool-call-panel"]')).toContainText('257 lines read')

    const tcStatic = agentToolsSection.getByTestId('tool-call-static')
    await expect(tcStatic.locator('[data-slot="tool-call-row"]')).toBeVisible()
    await expect(tcStatic.getByRole('button')).toHaveCount(0)

    const tcError = agentToolsSection.getByTestId('tool-call-error')
    await tcError.locator('[data-slot="disclosure-row"]').click()
    await expect(tcError.locator('[data-slot="tool-call-panel"]')).toContainText('motion.css:612')

    // Suggestions chips fire `onSelect` and update telemetry.
    const suggestionsGroup = agentToolsSection.getByRole('group', { name: 'Suggestions', exact: true })
    await suggestionsGroup.getByRole('button', { name: 'Summarize findings', exact: true }).click()
    await expect(telemetry).toContainText('suggestion:summarize(1)')
    await suggestionsGroup.getByRole('button', { name: 'Export compliance report as JSON', exact: true }).click()
    await expect(telemetry).toContainText('suggestion:export(2)')
  })

  await test.step('Calendar supports click and keyboard navigation (ArrowRight, ArrowDown, Enter), month navigation and min/max/unavailable date guards', async () => {
    const calendar = calendarSection.locator('[data-slot="calendar"]')
    await expect(calendar).toBeVisible()

    const rangeBtn = calendar.getByRole('button', { name: /choose the month/ })
    const prevMonthBtn = calendar.getByRole('button', { name: 'Previous month', exact: true })
    const nextMonthBtn = calendar.getByRole('button', { name: 'Next month', exact: true })

    await expect(rangeBtn).toHaveText('May 2026')
    await expect(calendar.getByRole('button', { name: 'Friday, May 15, 2026' })).toHaveAttribute('data-selected', '')

    // Unavailable date inside May (`2026-05-18`) is `aria-disabled="true"` and rejects selection.
    const unavailableDay = calendar.getByRole('button', { name: 'Monday, May 18, 2026' })
    await expect(unavailableDay).toHaveAttribute('aria-disabled', 'true')
    await expect(unavailableDay).toHaveAttribute('data-unavailable', '')
    await expect(unavailableDay).toHaveCSS('pointer-events', 'none')
    await unavailableDay.click({ force: true })
    await expect(telemetry).toContainText('cal:2026-05-15')

    // Click selects May 19, then keyboard `ArrowRight` -> `ArrowDown` -> `Enter` selects May 27.
    const may19 = calendar.getByRole('button', { name: 'Tuesday, May 19, 2026' })
    await may19.click()
    await expect(may19).toHaveAttribute('data-selected', '')
    await expect(telemetry).toContainText('cal:2026-05-19')

    await may19.focus()
    await expect(may19).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(calendar.getByRole('button', { name: 'Wednesday, May 20, 2026' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(calendar.getByRole('button', { name: 'Wednesday, May 27, 2026' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(calendar.getByRole('button', { name: 'Wednesday, May 27, 2026' })).toHaveAttribute('data-selected', '')
    await expect(telemetry).toContainText('cal:2026-05-27')

    // The title opens the months from the keyboard, and a month brings the focus back to its days.
    await rangeBtn.focus()
    await page.keyboard.press('Enter')
    const inView = () => calendar.evaluate((el) => (el.contains(document.activeElement) ? document.activeElement!.getAttribute('data-view') : 'outside'))
    await expect(calendar.locator('[data-part="table-cell-trigger"][data-view="month"]:focus')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect.poll(inView).toBe('day')
    await expect(rangeBtn).toHaveText('May 2026')

    // Prev month -> April 2026: dates before `min` (`2026-04-10`) are disabled; April 15 is selectable.
    await prevMonthBtn.click()
    await expect(rangeBtn).toHaveText('April 2026')
    const beforeMin = calendar.getByRole('button', { name: 'Sunday, April 5, 2026' })
    await expect(beforeMin).toHaveAttribute('aria-disabled', 'true')
    await beforeMin.click({ force: true })
    await expect(telemetry).toContainText('cal:2026-05-27')
    await calendar.getByRole('button', { name: 'Wednesday, April 15, 2026' }).click()
    await expect(telemetry).toContainText('cal:2026-04-15')

    // Next month twice -> June 2026: dates after `max` (`2026-06-20`) are disabled; June 15 is selectable.
    await nextMonthBtn.click()
    await expect(rangeBtn).toHaveText('May 2026')
    await nextMonthBtn.click()
    await expect(rangeBtn).toHaveText('June 2026')
    const afterMax = calendar.getByRole('button', { name: 'Thursday, June 25, 2026' })
    await expect(afterMax).toHaveAttribute('aria-disabled', 'true')
    await afterMax.click({ force: true })
    await expect(telemetry).toContainText('cal:2026-04-15')
    await calendar.getByRole('button', { name: 'Monday, June 15, 2026' }).click()
    await expect(telemetry).toContainText('cal:2026-06-15')
  })

  await test.step('resizing across [720, 360, 240], RTL geometry and responsive sweep preserve state cleanly', async () => {
    const hStepsSummary = stepsHorizontalWrap.locator('[data-slot="steps-summary"]')
    const firstChangeRow = permissionChangeSection.locator('[data-slot="change-summary-row"]').first()
    const firstChangeLabel = firstChangeRow.locator('[data-slot="change-summary-label"]')
    const firstChangeValue = firstChangeRow.locator('[data-slot="change-summary-change"]')
    const suggestionButtons = agentToolsSection.getByTestId('suggestions-wrap').getByRole('button')

    // At 720px: horizontal Steps shows inline labels (summary hidden), ChangeSummary uses 2 columns.
    await setStageWidth(page, 720)
    await expectNoHorizontalOverflow(stage)
    await expect(hStepsSummary).toBeHidden()
    const wideLabelBox = await requireBox(firstChangeLabel)
    const wideValBox = await requireBox(firstChangeValue)
    expect(wideValBox.x).toBeGreaterThan(wideLabelBox.x + 20)

    // At 360px: horizontal Steps collapses to compact dots + summary (`Step 2 of 4`), ChangeSummary stacks to 1 column.
    await setStageWidth(page, 360)
    await expectNoHorizontalOverflow(stage)
    await expect(hStepsSummary).toBeVisible()
    await expect(hStepsSummary).toContainText('Step 2 of 4')
    await expect(hStepsSummary.locator('[data-slot="steps-summary-name"]')).toHaveText('Verify')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await setBenchState(page, { motion: 'calm' })
    await expect(hStepsSummary.locator('[data-slot="sliding-digits"]')).toHaveText('2')
    await stepsHorizontalWrap.getByRole('button', { name: 'Next step', exact: true }).click()
    await expect(hStepsSummary).toContainText('Step 3 of 4')
    await expect(hStepsSummary.locator('[data-digit]')).toHaveAttribute('data-digit', '2')
    await stepsHorizontalWrap.getByRole('button', { name: 'Previous step', exact: true }).click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(hStepsSummary.locator('[data-slot="sliding-digits"]')).toHaveCount(0)
    await setBenchState(page, { motion: 'off' })
    const narrowLabelBox = await requireBox(firstChangeLabel)
    const narrowValBox = await requireBox(firstChangeValue)
    expect(narrowValBox.y).toBeGreaterThanOrEqual(narrowLabelBox.y + narrowLabelBox.height - 1)

    // At 240px: Steps summary, ChangeSummary, Suggestions (wrapping cleanly) and Calendar all fit with zero overflow.
    await setStageWidth(page, 240)
    await expectNoHorizontalOverflow(stage)
    const stageBox240 = await requireBox(stage)
    const firstChipBox = await requireBox(suggestionButtons.first())
    const lastChipBox = await requireBox(suggestionButtons.last())
    expect(lastChipBox.y).toBeGreaterThan(firstChipBox.y + 10)
    expect(lastChipBox.x + lastChipBox.width).toBeLessThanOrEqual(stageBox240.x + stageBox240.width + 1.5)
    await setStageWidth(page, null)

    // RTL geometry: horizontal Steps items, Calendar header triggers, and Calendar weekday columns reverse right-to-left.
    await setBenchState(page, { scheme: 'light', dir: 'rtl' })
    const hSteps = stepsHorizontalWrap.locator('[data-slot="step"]')
    const rtlStep0 = await requireBox(hSteps.nth(0))
    const rtlStep3 = await requireBox(hSteps.nth(3))
    expect(rtlStep0.x).toBeGreaterThan(rtlStep3.x)

    const calendar = calendarSection.locator('[data-slot="calendar"]')
    const rtlPrevBox = await requireBox(calendar.getByRole('button', { name: 'Previous month', exact: true }))
    const rtlTitleBox = await requireBox(calendar.getByRole('button', { name: /choose the month/ }))
    const rtlNextBox = await requireBox(calendar.getByRole('button', { name: 'Next month', exact: true }))
    expect(rtlPrevBox.x).toBeGreaterThan(rtlTitleBox.x)
    expect(rtlTitleBox.x).toBeGreaterThan(rtlNextBox.x)

    const headers = calendar.locator('th')
    const rtlFirstCol = await requireBox(headers.nth(0))
    const rtlLastCol = await requireBox(headers.nth(6))
    expect(rtlFirstCol.x).toBeGreaterThan(rtlLastCol.x)
    await setBenchState(page, { scheme: 'light', dir: 'ltr' })

    // Full responsive sweep across desktop/tablet/phone viewports, [720, 360, 240], light, dark and RTL audits.
    await expectResponsiveSweep(page, stage, {
      containerWidths: [720, 360, 240],
      preserveState: async () => {
        await expect(telemetry).toContainText('empty:1')
        await expect(telemetry).toContainText('note:1')
        await expect(telemetry).toContainText('save:saved saveRetries:1')
        await expect(telemetry).toContainText('hStep:1 vStep:4 stepRetries:1')
        await expect(telemetry).toContainText('permScope:always perm:asking permEvents:2')
        await expect(telemetry).toContainText('toolRetries:1 scan:success reasoning:done')
        await expect(telemetry).toContainText('suggestion:export(2)')
        await expect(telemetry).toContainText('cal:2026-06-15')
      },
    })
  })

  assertNoErrors()
})

test.describe('Feedback and status components on touch mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('tap interactions, 44px touch targets, zero overflow and mobile audit pass in light, dark and RTL', async ({ page }) => {
    const { stage, assertNoErrors } = await openBench(page, 'feedback-status')
    const telemetry = stage.getByTestId('feedback-telemetry')

    const emptyNoteSection = stage.getByTestId('empty-note-section')
    const saveStatusSection = stage.getByTestId('save-status-section')
    const stepsSection = stage.getByTestId('steps-section')
    const stepsControls = stepsSection.getByTestId('steps-controls')
    const stepsVerticalWrap = stepsSection.getByTestId('steps-vertical-wrap')
    const permissionChangeSection = stage.getByTestId('permission-change-section')
    const agentToolsSection = stage.getByTestId('agent-tools-section')
    const calendarSection = stage.getByTestId('calendar-section')

    // Tap Empty primary action and Note retry action.
    await emptyNoteSection.getByRole('button', { name: 'Create report', exact: true }).tap()
    await expect(telemetry).toContainText('empty:1')
    await emptyNoteSection.getByRole('button', { name: 'Retry sync', exact: true }).tap()
    await expect(telemetry).toContainText('note:1')

    // Switch SaveStatus to Failed and tap Retry.
    await saveStatusSection.getByRole('button', { name: 'Failed', exact: true }).tap()
    await saveStatusSection.locator('[data-slot="save-status"]').getByRole('button', { name: 'Retry', exact: true }).tap()
    await expect(telemetry).toContainText('save:saved saveRetries:1')

    // Horizontal Steps collapses to summary on 390px; tap Next step & vertical Steps retry.
    await expect(stepsSection.locator('[data-slot="steps-summary"]')).toBeVisible()
    await stepsControls.getByRole('button', { name: 'Next step', exact: true }).tap()
    await expect(telemetry).toContainText('hStep:2')
    await stepsVerticalWrap.getByRole('button', { name: 'Retry from here', exact: true }).tap()
    await expect(telemetry).toContainText('stepRetries:1')

    // Verify 44px touch targets in PermissionRequest asking state (scopes + Allow/Deny), then tap scope + Allow.
    const permCard = permissionChangeSection.locator('[data-slot="permission-request"]')
    await expectTouchTargets(permissionChangeSection, 44)
    await permCard.getByRole('button', { name: 'This session', exact: true }).tap()
    await permCard.getByRole('button', { name: 'Allow', exact: true }).tap()
    await expect(permCard).toHaveAttribute('data-state', 'allowed')
    await expect(telemetry).toContainText('permScope:session perm:allowed permEvents:1')

    // Tap standalone ToolCallCard to expand JSON details, plus tap a Suggestion chip.
    const standaloneHead = agentToolsSection.getByTestId('standalone-tool-card').locator('[data-slot="tool-call-card-head"]')
    await standaloneHead.tap()
    await expect(standaloneHead).toHaveAttribute('aria-expanded', 'true')
    await expect(agentToolsSection.getByTestId('standalone-tool-card').locator('[data-slot="tool-call-card-body"]')).toBeVisible()

    await agentToolsSection.getByRole('button', { name: 'Summarize findings', exact: true }).tap()
    await expect(telemetry).toContainText('suggestion:summarize(1)')

    // Tap Calendar day selection and verify Calendar fits 390px cleanly.
    const calendar = calendarSection.locator('[data-slot="calendar"]')
    const calBox = await requireBox(calendar)
    expect(calBox.x).toBeGreaterThanOrEqual(0)
    expect(calBox.x + calBox.width).toBeLessThanOrEqual(390)
    await calendar.getByRole('button', { name: 'Wednesday, May 20, 2026' }).tap()
    await expect(telemetry).toContainText('cal:2026-05-20')

    // Verify 44px touch targets across all control sections, Calendar compact touch floor (>= 36px), zero overflow, and clean mobile audit.
    const checkAllTouchTargets = async () => {
      await expectTouchTargets(emptyNoteSection, 44)
      await expectTouchTargets(saveStatusSection, 44)
      await expectTouchTargets(stepsControls, 44)
      await expectTouchTargets(stepsVerticalWrap, 44)
      await expectTouchTargets(permissionChangeSection, 44)
      await expectTouchTargets(agentToolsSection, 44)
      await expectCalendarTouchTargets(calendar, 36)
    }

    await expectNoHorizontalOverflow(stage)
    await checkAllTouchTargets()
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'ltr' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await expectCleanAudit(page, { touch: true })

    await setBenchState(page, { scheme: 'dark', dir: 'rtl' })
    await waitFrames(page, 2)
    await expectNoHorizontalOverflow(stage)
    await checkAllTouchTargets()
    await expectCleanAudit(page, { touch: true })

    assertNoErrors()
  })
})
